/**
 * Catalog seed: `npm run db:seed` (exercises with photos, and foods with household measures).
 *
 * 1. Downloads the photos of the catalog exercises from the Free Exercise DB (public domain),
 *    shrinks them and saves them as WebP in public/exercises (skipped when already there).
 * 2. Writes the catalog rows (Portuguese names, instructions, tags, substitutes) to the database.
 *
 * Names and instructions live in lib/training/catalog (translated once, only for these exercises).
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CATALOG } from "../lib/training/catalog";

const RAW = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises";
const OUT_DIR = path.join(process.cwd(), "public", "exercises");
const WIDTH = 480;

async function downloadImage(sourceId: string, index: number, target: string) {
  const response = await fetch(`${RAW}/${sourceId}/${index}.jpg`);
  if (!response.ok)
    throw new Error(`Imagem não encontrada: ${sourceId}/${index} (${response.status})`);
  const jpeg = Buffer.from(await response.arrayBuffer());
  const webp = await sharp(jpeg)
    .resize({ width: WIDTH, withoutEnlargement: true })
    .webp({ quality: 72 })
    .toBuffer();
  await writeFile(target, webp);
}

async function downloadImages() {
  await mkdir(OUT_DIR, { recursive: true });
  let downloaded = 0;
  for (const e of CATALOG) {
    for (const index of [0, 1]) {
      const target = path.join(OUT_DIR, `${e.slug}-${index}.webp`);
      if (existsSync(target)) continue;
      await downloadImage(e.sourceId, index, target);
      downloaded += 1;
    }
  }
  console.log(`Imagens: ${downloaded} novas (o resto já estava em public/exercises).`);
}

async function main() {
  await downloadImages();
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL não definida: só as imagens foram preparadas.");
    return;
  }
  const { seedExerciseRows } = await import("../db/seed/exercises");
  console.log(`Catálogo: ${await seedExerciseRows()} exercícios gravados no banco.`);
  const { seedFoodRows } = await import("../db/seed/foods");
  const foods = await seedFoodRows();
  console.log(`Alimentos: ${foods.curated} do dia a dia e ${foods.others} da TACO para busca.`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Erro inesperado.");
    process.exit(1);
  });
