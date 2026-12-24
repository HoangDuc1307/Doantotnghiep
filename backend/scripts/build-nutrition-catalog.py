"""Extract the public FAO workbook without guessing the unit of its ENERGY column."""
import argparse
import csv
import hashlib
import io
import json
import re
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

SOURCE = "https://www.fao.org/fileadmin/templates/food_composition/documents/FCT_SMILING_PROJECT_ASIA/D3_5a_SMILING_FCT_Vietnam_180713_protected.xlsx?download=1"
SOURCE_SHA256 = "b0a5ca117dc831ade88b34b6ff998ec885468070c95c3b1ed2aefaf78f77432f"
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
COLUMNS = ["food_id", "name_vi", "name_en", "food_state", "state_basis", "basis_quantity", "basis_unit",
           "energy_kcal_per_100g", "protein_g_per_100g", "fat_g_per_100g", "carbohydrate_g_per_100g",
           "source_dataset", "source_version", "source_food_code", "source_url", "source_locator", "source_sha256",
           "quality_flags", "record_use", "requires_inventory_confirmation", "source_energy_value", "source_group"]


def clean(value):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", value)).strip()


def extract(data):
    digest = hashlib.sha256(data).hexdigest()
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        if sum(entry.file_size for entry in archive.infolist()) > 25_000_000:
            raise ValueError("Workbook expanded size exceeds extraction limit")
        strings = ["".join(item.itertext()) for item in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        sheet = next(item for item in workbook.find("s:sheets", NS) if item.attrib["name"] == "WP3 FCT")
        rel_id = sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        target = next(item.attrib["Target"] for item in rels if item.attrib["Id"] == rel_id)
        path = target.lstrip("/") if target.startswith("/") else "xl/" + target
        rows = ET.fromstring(archive.read(path)).find("s:sheetData", NS)
        result = []
        codes = set()
        for row in rows:
            cells = {}
            for cell in row:
                value = cell.find("s:v", NS)
                text = value.text if value is not None else ""
                if cell.attrib.get("t") == "s" and text:
                    text = strings[int(text)]
                cells[re.sub(r"\d", "", cell.attrib["r"])] = clean(text or "")
            code = cells.get("A", "")
            if not re.fullmatch(r"\d{4,5}", code):
                continue
            if code in codes or not cells.get("B") or not cells.get("C"):
                raise ValueError("Duplicate code or missing source food name")
            codes.add(code)
            english = cells["B"].lower()
            raw = bool(re.search(r"\braw\b", english))
            cooked = bool(re.search(r"\b(cooked|boiled|fried|steamed|roasted)\b", english))
            state = "raw" if raw and not cooked else "cooked" if cooked and not raw else "unknown"
            for column in ("F", "G", "I", "J"):
                if cells.get(column) and (not re.fullmatch(r"\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?", cells[column])):
                    raise ValueError(f"Unrecognized numeric value at {column}{row.attrib['r']}")
            result.append(dict(zip(COLUMNS, [
                f"SMILING2013:{code}", cells["C"], cells["B"], state,
                "explicit_source_description" if state != "unknown" else "not_stated", 100, "g", "",
                cells.get("G", ""), cells.get("I", ""), cells.get("J", ""),
                "SMILING Vietnam", "2013-07-18", code, SOURCE, f"WP3 FCT!A{row.attrib['r']}:Y{row.attrib['r']}", digest,
                json.dumps(["energy_unit_unresolved", "carbohydrate_definition_inconsistent"], separators=(",", ":")),
                "catalog_v2_quarantined_energy", "true", cells.get("F", ""), cells.get("D", ""),
            ])))
        if len(result) != 164:
            raise ValueError(f"Expected 164 unique codes in this workbook snapshot, received {len(result)}")
        return result, digest


def self_test():
    assert clean("  Thịt   heo ") == "Thịt heo"
    assert clean("Tru\u031b\u0301ng") == "Trứng"
    try:
        extract(b"not-a-workbook")
    except zipfile.BadZipFile:
        pass
    else:
        raise AssertionError("Invalid workbook accepted")
    assert len(COLUMNS) == len(set(COLUMNS))
    buffer = io.BytesIO()
    schema = NS["s"]
    codes = list(range(1000, 1151)) + list(range(10000, 10013))
    rows = []
    for index, code in enumerate(codes, start=3):
        rows.append(f'<row r="{index}"><c r="A{index}"><v>{code}</v></c>'
                    f'<c r="B{index}" t="s"><v>0</v></c><c r="C{index}" t="s"><v>1</v></c>'
                    f'<c r="F{index}"><v>345.9</v></c><c r="G{index}"><v>8.6</v></c>'
                    f'<c r="I{index}"><v>1.5</v></c><c r="J{index}"><v>74.5</v></c></row>')
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("xl/sharedStrings.xml", f'<sst xmlns="{schema}"><si><t>Food, raw</t></si><si><t>Thực phẩm thử</t></si></sst>')
        archive.writestr("xl/workbook.xml", f'<workbook xmlns="{schema}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="WP3 FCT" sheetId="1" r:id="rId1"/></sheets></workbook>')
        archive.writestr("xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
        archive.writestr("xl/worksheets/sheet1.xml", f'<worksheet xmlns="{schema}"><sheetData>{"".join(rows)}</sheetData></worksheet>')
    result, _ = extract(buffer.getvalue())
    assert len(result) == 164 and result[-1]["food_id"] == "SMILING2013:10012"
    assert result[0]["food_state"] == "raw" and result[0]["source_energy_value"] == "345.9"
    assert all(row["energy_kcal_per_100g"] == "" for row in result)
    print("catalog extraction self-check passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--runtime-output", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.output or not args.manifest:
        parser.error("--output and --manifest are required")
    request = urllib.request.Request(SOURCE, headers={"User-Agent": "BepNha-research/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        data = response.read(2_000_001)
    if len(data) > 2_000_000:
        raise ValueError("Source exceeds expected workbook size")
    rows, digest = extract(data)
    if digest != SOURCE_SHA256:
        raise ValueError("Source snapshot changed; review the source before updating this catalog")
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=COLUMNS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    csv_bytes = buffer.getvalue().encode("utf-8")
    manifest = {
        "version": 2, "expected_records": 164, "source_url": SOURCE,
        "published_index_count": 162,
        "count_note": "FAO index lists 162 foods; the downloaded WP3 FCT sheet contains 164 distinct numeric food codes. Preserve all source rows rather than dropping two to fit the index.",
        "source_sha256": digest, "csv_sha256": hashlib.sha256(csv_bytes).hexdigest(),
        "source_version": "2013-07-18", "source_sheet": "WP3 FCT", "basis": "100 g edible portion",
        "importable_energy_records": 0, "quarantined_energy_records": len(rows),
        "energy_policy": "ENERGY has contradictory unit definitions in Components description A6:C7. Preserve raw values separately; do not label them kcal or infer calories from macro consistency.",
        "state_policy": "raw/cooked only when explicitly stated in source English description; otherwise unknown",
        "source_attribution": "National Institute of Nutrition, Vietnam and Wageningen University; FAO INFOODS SMILING Vietnam 2013",
    }
    args.output.write_bytes(csv_bytes)
    args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.runtime_output:
        catalog = [{
            "id": row["food_id"], "description": row["name_vi"], "name_en": row["name_en"],
            "food_state": row["food_state"], "source": row["source_dataset"], "source_url": row["source_url"],
            "source_locator": row["source_locator"], "source_sha256": digest,
            "validation_status": "reference_only", "requires_inventory_confirmation": True,
            "quality_flags": json.loads(row["quality_flags"]), "energy_kcal_per_100g": None, "catalog_only": True,
        } for row in rows]
        args.runtime_output.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"records": len(rows), "importable_energy_records": 0, "quarantined_energy_records": len(rows), "source_sha256": digest}))


if __name__ == "__main__":
    main()
