import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pool } from '../src/db/pool.js';

const requiredColumns = [
  'food_id', 'name_vi', 'basis_quantity', 'basis_unit', 'energy_kcal_per_100g',
  'protein_g_per_100g', 'fat_g_per_100g', 'carbohydrate_g_per_100g',
  'source_dataset', 'source_version', 'source_food_code', 'source_url', 'source_locator', 'source_sha256',
  'food_state', 'state_basis', 'record_use', 'requires_inventory_confirmation',
];

const sourceIds = {
  'SMILING Vietnam': 'smiling_vietnam_2013',
  'Vietnamese Food Composition Table': 'vn_food_composition_2007',
  'USDA FoodData Central SR Legacy': 'usda_sr_legacy_2018',
};

function normalizeFoodName(value) {
  return value.trim().normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ');
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') { value += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(value); value = ''; }
    else if (char === '\n') { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
    else value += char;
  }
  if (quoted) throw new Error('CSV tham chiếu có chuỗi trích dẫn chưa đóng.');
  if (value || row.length) { row.push(value.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

function numberValue(value, column, { required = false } = {}) {
  if (value === '') {
    if (required) throw new Error(`Thiếu ${column}.`);
    return null;
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${column} không hợp lệ.`);
  return number;
}

export function parseNutritionReference(text) {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error('CSV tham chiếu không có header.');
  header[0] = header[0].replace(/^\uFEFF/, '');
  const missing = requiredColumns.filter((column) => !header.includes(column));
  if (missing.length) throw new Error(`CSV tham chiếu thiếu cột: ${missing.join(', ')}.`);
  if (rows.length !== 28) throw new Error(`CSV tham chiếu phải có đúng 28 hồ sơ, nhận được ${rows.length}.`);
  const records = rows.map((row) => Object.fromEntries(header.map((column, index) => [column, row[index] ?? '']))).map((row) => {
    if (!row.food_id || !row.name_vi || !row.source_dataset || !row.source_version || !row.source_food_code || !row.source_url) {
      throw new Error('Một hồ sơ tham chiếu thiếu định danh hoặc nguồn.');
    }
    if (!row.source_locator || !sourceIds[row.source_dataset]) throw new Error(`Nguồn tham chiếu không được hỗ trợ cho ${row.food_id}.`);
    if (!/^[a-f0-9]{64}$/i.test(row.source_sha256)) throw new Error(`Mã băm nguồn không hợp lệ cho ${row.food_id}.`);
    if (numberValue(row.basis_quantity, 'basis_quantity', { required: true }) !== 100 || row.basis_unit !== 'g') {
      throw new Error(`${row.food_id} không dùng cơ sở 100 g.`);
    }
    return {
      id: row.food_id,
      description: row.name_vi,
      normalizedName: normalizeFoodName(row.name_vi),
      nameEn: row.name_en || null,
      baseQuantity: 100,
      baseUnit: 'g',
      energy: numberValue(row.energy_kcal_per_100g, 'energy_kcal_per_100g', { required: true }),
      protein: numberValue(row.protein_g_per_100g, 'protein_g_per_100g'),
      lipid: numberValue(row.fat_g_per_100g, 'fat_g_per_100g'),
      carbohydrate: numberValue(row.carbohydrate_g_per_100g, 'carbohydrate_g_per_100g'),
      source: row.source_dataset,
      sourceVersion: row.source_version,
      sourceCode: row.source_food_code,
      sourceUrl: row.source_url,
      sourceLocator: row.source_locator,
      sourceSha256: row.source_sha256,
      qualityFlags: row.quality_flags,
      nutritionSourceId: sourceIds[row.source_dataset],
      foodState: row.food_state,
      stateBasis: row.state_basis,
      crudeFiber: numberValue(row.crude_fiber_g_per_100g, 'crude_fiber_g_per_100g'),
      dietaryFiber: numberValue(row.dietary_fiber_g_per_100g, 'dietary_fiber_g_per_100g'),
      sodium: numberValue(row.sodium_mg_per_100g, 'sodium_mg_per_100g'),
      recordUse: row.record_use,
      requiresInventoryConfirmation: row.requires_inventory_confirmation === 'true',
    };
  });
  if (new Set(records.map((record) => record.id)).size !== records.length) throw new Error('CSV tham chiếu có food_id trùng lặp.');
  return records;
}

async function main() {
  const scriptDirectory = dirname(fileURLToPath(import.meta.url));
  const inputPath = process.argv[2]
    ? resolve(process.cwd(), process.argv[2])
    : resolve(scriptDirectory, '../../docs/PWA_Nutrition_Reference_V1_28.csv');
  const records = parseNutritionReference(await readFile(inputPath, 'utf8'));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const record of records) {
      await client.query(
        `INSERT INTO foods (description, normalized_name, name_en, food_kind, food_state, state_basis, base_quantity, base_unit, energy_kcal_per_100g,
                            protein_g_per_100g, lipid_g_per_100g, carbohydrate_g_per_100g,
                            crude_fiber_g_per_100g, dietary_fiber_g_per_100g, sodium_mg_per_100g,
                            source, source_id, source_code, source_version, source_url, source_locator, source_sha256, quality_flags,
                            nutrition_source_id, record_use, requires_inventory_confirmation, validation_status, retrieved_at)
         VALUES ($1, $2, $3, 'ingredient', $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, 'reference_only', NOW())
         ON CONFLICT (source, source_code) WHERE source_code IS NOT NULL
         DO UPDATE SET description = EXCLUDED.description, normalized_name = EXCLUDED.normalized_name, name_en = EXCLUDED.name_en,
           food_kind = EXCLUDED.food_kind, food_state = EXCLUDED.food_state, state_basis = EXCLUDED.state_basis,
           base_quantity = EXCLUDED.base_quantity, base_unit = EXCLUDED.base_unit,
           energy_kcal_per_100g = EXCLUDED.energy_kcal_per_100g, protein_g_per_100g = EXCLUDED.protein_g_per_100g,
           lipid_g_per_100g = EXCLUDED.lipid_g_per_100g, carbohydrate_g_per_100g = EXCLUDED.carbohydrate_g_per_100g,
           crude_fiber_g_per_100g = EXCLUDED.crude_fiber_g_per_100g, dietary_fiber_g_per_100g = EXCLUDED.dietary_fiber_g_per_100g,
           sodium_mg_per_100g = EXCLUDED.sodium_mg_per_100g,
           source_id = EXCLUDED.source_id, source_version = EXCLUDED.source_version, source_url = EXCLUDED.source_url,
           source_locator = EXCLUDED.source_locator, source_sha256 = EXCLUDED.source_sha256,
           quality_flags = EXCLUDED.quality_flags, nutrition_source_id = EXCLUDED.nutrition_source_id,
           record_use = EXCLUDED.record_use, requires_inventory_confirmation = EXCLUDED.requires_inventory_confirmation,
           validation_status = EXCLUDED.validation_status, retrieved_at = EXCLUDED.retrieved_at`,
        [record.description, record.normalizedName, record.nameEn, record.foodState, record.stateBasis, record.baseQuantity, record.baseUnit,
          record.energy, record.protein, record.lipid, record.carbohydrate, record.crudeFiber, record.dietaryFiber, record.sodium,
          record.source, record.id, record.sourceCode, record.sourceVersion, record.sourceUrl, record.sourceLocator, record.sourceSha256,
          record.qualityFlags, record.nutritionSourceId, record.recordUse, record.requiresInventoryConfirmation],
      );
      await client.query(
        `INSERT INTO food_aliases (food_id, alias, normalized_alias, language_code, alias_kind)
         SELECT id, $1, $2, 'vi', 'source' FROM foods WHERE source = $3 AND source_code = $4
         ON CONFLICT (food_id, normalized_alias) DO NOTHING`,
        [record.description, record.normalizedName, record.source, record.sourceCode],
      );
    }
    await client.query('COMMIT');
    console.log(`Đã nhập ${records.length} hồ sơ dinh dưỡng tham chiếu.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
