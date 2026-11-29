"""Builds db/seed/data/foods.json and db/seed/data/taco-all.json.

Run once (or when the curated list changes):

    pip install xlrd pandas
    python scripts/data/build_foods.py

Sources are downloaded the first time and cached in scripts/data/.cache (git-ignored):
- TACO 4th edition as JSON: https://github.com/IgorFZ/taco-br (extracted from the official PDF)
- IBGE POF 2008-2009 household measures: ftp.ibge.gov.br (tabelamedidas_bd.xls)
"""
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).parent))
from foods_curated import FOODS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(__file__).parent / ".cache"
OUT = ROOT / "db" / "seed" / "data"

TACO_URL = "https://raw.githubusercontent.com/IgorFZ/taco-br/main/data/taco4.json"
IBGE_URL = (
    "https://ftp.ibge.gov.br/Orcamentos_Familiares/Pesquisa_de_Orcamentos_Familiares_2008_2009/"
    "Tabela_de_Medidas_Referidas_para_os_Alimentos_Consumidos_no_Brasil/tabelamedidas_bd.zip"
)

TACO_GROUPS = {
    "Cereais e derivados": "carb",
    "Verduras, hortaliças e derivados": "vegetable",
    "Frutas e derivados": "fruit",
    "Gorduras e óleos": "fat",
    "Pescados e frutos do mar": "protein",
    "Carnes e derivados": "protein",
    "Leite e derivados": "dairy",
    "Ovos e derivados": "protein",
    "Leguminosas e derivados": "pulse",
}


def download(url: str, name: str) -> Path:
    CACHE.mkdir(exist_ok=True)
    target = CACHE / name
    if not target.exists():
        print("downloading", url)
        target.write_bytes(urllib.request.urlopen(url, timeout=120).read())
    return target


def load_taco() -> dict[int, dict]:
    data = json.loads(download(TACO_URL, "taco4.json").read_text(encoding="utf-8"))
    return {a["id"]: a for a in data["alimentos"]}


def load_ibge() -> pd.DataFrame:
    zip_path = download(IBGE_URL, "tabelamedidas_bd.zip")
    with zipfile.ZipFile(zip_path) as z:
        raw = z.read("tabelamedidas_bd.xls")
    df = pd.read_excel(io.BytesIO(raw), sheet_name=0, header=None).iloc[5:].copy()
    df.columns = ["cod", "alimento", "cod_prep", "prep", "cod_med", "medida", "cod_pad",
                  "medida_pad", "gramas", "fonte", "ref"]
    df = df[pd.to_numeric(df["cod"], errors="coerce").notna()].copy()
    df["cod"] = df["cod"].astype(int)
    df["gramas"] = pd.to_numeric(df["gramas"], errors="coerce")
    return df


def nutrients(taco: dict, src: tuple) -> dict:
    if src[0] == "usda":
        _, fdc, kcal, protein, carb, fat = src
        return dict(source="usda", sourceCode=str(fdc), kcal=kcal, protein=protein, carb=carb, fat=fat)
    item = taco[src[1]]
    c = item["composicao_centesimal"]
    values = (c["energia_kcal"], c["proteina_g"], c["carboidrato_g"], c["lipideos_g"])
    if values[0] is None:
        raise SystemExit(f"TACO {src[1]} ({item['descricao']}) has no energy value")
    # "Tr" / empty cells (trace or not analysed) count as zero for fat and carbohydrate.
    kcal, protein, carb, fat = (v if v is not None else 0 for v in values)
    return dict(source="taco", sourceCode=str(src[1]), kcal=kcal, protein=protein, carb=carb, fat=fat)


def measures_for(ibge: pd.DataFrame, food: dict) -> tuple[list[dict], float | None]:
    code, prep = food["pof"]
    rows = ibge[(ibge["cod"] == code) & ibge["prep"].str.startswith(prep)]
    if rows.empty:
        raise SystemExit(f"{food['slug']}: POF {code} / {prep} not found")
    grams = {r.medida: float(r.gramas) for r in rows.itertuples()}
    result = []
    for ibge_name, one, many, phrase_one, phrase_many in food["measures"]:
        if ibge_name not in grams:
            raise SystemExit(f"{food['slug']}: measure {ibge_name} not in POF {code} / {prep}: {sorted(grams)}")
        result.append(dict(labelOne=one, labelMany=many, phraseOne=phrase_one, phraseMany=phrase_many,
                           grams=grams[ibge_name], ibge=ibge_name))
    return result, grams.get("PORCAO")


def main() -> None:
    taco = load_taco()
    ibge = load_ibge()
    OUT.mkdir(parents=True, exist_ok=True)

    foods = []
    for food in FOODS:
        n = nutrients(taco, food["src"])
        measures, portion = measures_for(ibge, food)
        common_portion = portion if portion is not None else measures[0]["grams"]
        foods.append(dict(
            slug=food["slug"], name=food["name"], group=food["group"], **n,
            pofCode=food["pof"][0], pofPreparation=food["pof"][1],
            measures=measures, commonPortionG=common_portion,
            # "10 g or more of protein per common portion" (docs/escopo.md 5.2)
            proteinSource=(food["protein_source"] if food["protein_source"] is not None
                           else n["protein"] * common_portion / 100 >= 10),
            isCommon=food["common"], maxPerMealG=food["max_g"], note=food["note"],
        ))
    (OUT / "foods.json").write_text(json.dumps(foods, ensure_ascii=False, indent=1), encoding="utf-8")

    curated_taco = {f["sourceCode"] for f in foods if f["source"] == "taco"}
    rest = []
    for item in taco.values():
        c = item["composicao_centesimal"]
        if c["energia_kcal"] is None or str(item["id"]) in curated_taco:
            continue
        rest.append(dict(
            code=item["id"], name=item["descricao"], group=TACO_GROUPS.get(item["grupo"], "other"),
            kcal=c["energia_kcal"], protein=c["proteina_g"] or 0, carb=c["carboidrato_g"] or 0,
            fat=c["lipideos_g"] or 0,
        ))
    (OUT / "taco-all.json").write_text(json.dumps(rest, ensure_ascii=False, indent=None), encoding="utf-8")
    print(f"{len(foods)} curated foods, {len(rest)} other TACO foods for search")
    print("protein sources:", ", ".join(f["slug"] for f in foods if f["proteinSource"]))


if __name__ == "__main__":
    main()
