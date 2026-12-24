import { pool } from '../db/pool.js';
import { getNutritionSearchNames, normalizeText, resolveCanonicalFoodName } from '../services/nutrition-engine.service.js';
import { canAutoLinkNutrition } from '../services/nutrition/nutrition-match.service.js';
import { getCatalogCandidates, resolveLocalNutrition, toCandidate } from '../services/nutrition/nutrition-lookup.service.js';

const baseUrl = 'https://api.dulieuphapluat.vn/v1';
const source = 'Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng Quốc gia qua DLPL API)';
class DlplError extends Error {}

export function isReferenceSourceId(value) {
  return /^(?:SMILING2013|VN2007|USDA_SR2018):[A-Za-z0-9_-]+$/.test(value);
}

export function readEnergyKcal(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const energy = Number(value);
  return Number.isFinite(energy) && energy >= 0 ? energy : null;
}

export function toNutritionFood(food) {
  const id = typeof food?.id === 'string' ? food.id.trim() : '';
  const rawName = typeof food?.name === 'string' ? food.name : food?.description;
  const description = typeof rawName === 'string' ? rawName.trim() : '';
  const energy = readEnergyKcal(food?.energy_kcal_per_100g);
  return id && description && energy !== null
    ? { id, description, energy_kcal_per_100g: energy }
    : null;
}

export function normalizeFoodName(value) {
  return normalizeText(value);
}

export function findSingleExactFood(foods, name) {
  const normalizedName = normalizeFoodName(name);
  if (!normalizedName || !Array.isArray(foods)) return null;

  const matches = foods.filter((food) => canAutoLinkNutrition(name, food));
  return matches.length === 1 ? matches[0] : null;
}

async function getDlpl(path) {
  const apiKey = process.env.DLPL_API_KEY;
  if (!apiKey) throw new DlplError('Chưa cấu hình DLPL_API_KEY trên máy chủ.');
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new DlplError('Không kết nối được dữ liệu dinh dưỡng Việt Nam. Vui lòng thử lại.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) throw new DlplError(payload?.message || 'Dữ liệu dinh dưỡng Việt Nam hiện chưa sẵn sàng. Vui lòng thử lại.');
  return payload.data;
}

async function saveDlplFood(food) {
  const result = await pool.query(
    `INSERT INTO foods (fdc_id, description, base_quantity, base_unit, energy_kcal_per_100g,
                        source, source_id, source_code, source_version, source_url, source_locator, quality_flags, retrieved_at,
                        validation_status, requires_inventory_confirmation, normalized_name, food_state)
     VALUES (NULL, $1, 100, 'g', $2, $3, $4, $4, 'DLPL API', $5, $6, 'energy_per_100g', NOW(), 'reference_only', TRUE, $7, 'not_explicitly_specified')
     ON CONFLICT (source, source_code) WHERE source_code IS NOT NULL
     DO UPDATE SET description = EXCLUDED.description, base_quantity = EXCLUDED.base_quantity, base_unit = EXCLUDED.base_unit,
       energy_kcal_per_100g = EXCLUDED.energy_kcal_per_100g, source_version = EXCLUDED.source_version,
       source_url = EXCLUDED.source_url, source_locator = EXCLUDED.source_locator, quality_flags = EXCLUDED.quality_flags,
       retrieved_at = EXCLUDED.retrieved_at
     RETURNING *`,
    [food.description, food.energy_kcal_per_100g, source, food.id, baseUrl, `/nutrition-foods/${food.id}`, normalizeFoodName(food.description)],
  );
  return result.rows[0];
}

export async function findLocalExactNutritionFood(dbOrName, maybeName) {
  const hasDb = dbOrName && typeof dbOrName.query === 'function';
  const db = hasDb ? dbOrName : pool;
  const name = hasDb ? maybeName : dbOrName;
  if (!normalizeFoodName(name)) return null;
  const match = await resolveLocalNutrition({ query: name }, db);
  return match.outcome === 'auto_match' ? match.candidate : null;
}

export async function findExactNutritionFood(name) {
  return findLocalExactNutritionFood(name);
}

export async function search(request, response, next) {
  const query = typeof request.query.q === 'string' ? request.query.q.trim() : '';
  if (query.length < 2 || query.length > 120) return response.status(400).json({ message: 'Nhập ít nhất 2 ký tự để tìm thực phẩm Việt Nam.' });
  try {
    const canonical = resolveCanonicalFoodName(query);
    const searchTerms = getNutritionSearchNames(query);

    const local = await pool.query(
      `SELECT * FROM foods
       WHERE source_id IS NOT NULL AND (normalized_name = ANY($1::text[])
         OR EXISTS (SELECT 1 FROM food_aliases a WHERE a.food_id = foods.id AND a.normalized_alias = ANY($1::text[]))
         OR description ILIKE ANY($2::text[]) OR source_id = ANY($3::text[]))
       ORDER BY description ASC LIMIT 40`,
      [searchTerms, searchTerms.map((name) => `%${name}%`), getCatalogCandidates(query).map((entry) => entry.id)],
    );
    const catalogCandidates = getCatalogCandidates(query, local.rows.map((food) => food.source_id));
    const respond = (candidates) => response.json(request.query.include_catalog === 'true' ? { candidates, catalogCandidates } : candidates);
    if (local.rowCount) return respond(local.rows.map((food) => ({ ...toCandidate(food), id: food.source_id })));
    if (catalogCandidates.length && !process.env.DLPL_API_KEY) return respond([]);
    const foods = await getDlpl(`/nutrition-foods?q=${encodeURIComponent(canonical || query)}&per_page=10`);
    respond(Array.isArray(foods) ? foods.map(toNutritionFood).filter(Boolean).slice(0, 8) : []);
  } catch (error) {
    if (error instanceof DlplError) return response.status(502).json({ message: error.message });
    next(error);
  }
}

export async function select(request, response, next) {
  const sourceId = typeof request.params.sourceId === 'string' ? request.params.sourceId : '';
  if (!/^[A-Za-z0-9:_-]{8,120}$/.test(sourceId)) return response.status(400).json({ message: 'Mã thực phẩm không hợp lệ.' });
  try {
    const local = await pool.query('SELECT * FROM foods WHERE source_id = $1', [sourceId]);
    if (local.rows.length > 1) return response.status(400).json({ message: 'Nguồn có nhiều hồ sơ cùng mã; hãy tra cứu và chọn hồ sơ cụ thể.' });
    let selected = local.rows[0];
    if (!selected && isReferenceSourceId(sourceId)) return response.status(404).json({ message: 'Hồ sơ hiện chỉ là tham khảo, chưa có dữ liệu năng lượng được xác minh để chọn.' });
    if (!selected) {
      const food = toNutritionFood(await getDlpl(`/nutrition-foods/${encodeURIComponent(sourceId)}`));
      if (!food) return response.status(502).json({ message: 'Dữ liệu dinh dưỡng Việt Nam trả về không hợp lệ.' });
      selected = await saveDlplFood(food);
    }
    if (!['validated', 'reference_only'].includes(selected.validation_status)) return response.status(400).json({ message: 'Hồ sơ chưa được duyệt để liên kết dinh dưỡng.' });
    const inputName = request.body?.input_name ?? selected.description;
    if (typeof inputName !== 'string' || inputName.trim().length < 2 || inputName.trim().length > 120) return response.status(400).json({ message: 'Tên thực phẩm không hợp lệ.' });
    const outcome = await pool.query(
      `INSERT INTO nutrition_match_outcomes (user_id, input_name, normalized_input_name, outcome, candidate_food_id, candidates, rationale, confirmed_food_id, confirmed_at)
       VALUES ($1, $2, $3, 'needs_confirmation', $4, $5, $6, $4, NOW()) RETURNING id`,
      [request.user.id, inputName.trim(), normalizeFoodName(inputName), selected.id, JSON.stringify([toCandidate(selected)]), JSON.stringify({ reason: 'explicit_food_selection' })],
    );
    response.json({ ...toCandidate(selected), nutrition_outcome_id: outcome.rows[0].id });
  } catch (error) {
    if (error instanceof DlplError) return response.status(502).json({ message: error.message });
    next(error);
  }
}
