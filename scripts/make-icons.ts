/**
 * Draws the app icons (a dumbbell on the dark background): `npx tsx scripts/make-icons.ts`.
 * The PNGs in public/icons are committed; run this only to change the design.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BACKGROUND = "#171717";
const GREEN = "#4ade80";

/** A dumbbell inside a 100 x 100 box. */
const dumbbell = `
  <g fill="${GREEN}">
    <rect x="30" y="46" width="40" height="8" rx="2"/>
    <rect x="18" y="32" width="10" height="36" rx="3"/>
    <rect x="72" y="32" width="10" height="36" rx="3"/>
    <rect x="9" y="39" width="7" height="22" rx="2.5"/>
    <rect x="84" y="39" width="7" height="22" rx="2.5"/>
  </g>`;

/** `scale` shrinks the drawing toward the center (maskable icons keep it in the safe zone). */
const svg = (scale: number) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="${BACKGROUND}"/>
    <g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${dumbbell}</g>
  </svg>`;

const out = path.join(process.cwd(), "public", "icons");
const icons = [
  { file: "icon-192.png", size: 192, scale: 0.9 },
  { file: "icon-512.png", size: 512, scale: 0.9 },
  { file: "icon-maskable-512.png", size: 512, scale: 0.62 },
  { file: "apple-touch-icon.png", size: 180, scale: 0.8 },
];

async function main() {
  await mkdir(out, { recursive: true });
  for (const { file, size, scale } of icons) {
    const png = await sharp(Buffer.from(svg(scale)))
      .resize(size, size)
      .png()
      .toBuffer();
    await writeFile(path.join(out, file), png);
    console.log(`public/icons/${file}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
