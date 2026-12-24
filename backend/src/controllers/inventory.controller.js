import { pool } from '../db/pool.js';
import { findLocalExactNutritionFood, normalizeFoodName } from './food.controller.js';
import { inventoryNutritionMetadata } from '../services/nutrition/nutrition-match.service.js';
import { inventoryNutritionColumns } from '../services/nutrition/nutrition-lookup.service.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readItem(body) {
  body = body && typeof body === 'object' ? body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const unit = typeof body.unit === 'string' ? body.unit.trim() : '';
  const quantity = body.quantity === '' || body.quantity == null ? Number.NaN : Number(body.quantity);
  const expiryDate = body.expiry_date || null;
  const foodId = body.food_id || null;
  const mode = body.nutrition_link_mode ?? 'auto';
  const outcomeId = body.nutrition_outcome_id ?? null;
  if (!['auto', 'selected', 'none'].includes(mode)) return { error: 'Cách liên kết dinh dưỡng không hợp lệ.' };
  if (outcomeId !== null && (typeof outcomeId !== 'string' || !uuidPattern.test(outcomeId))) return { error: 'Mã xác nhận dinh dưỡng không hợp lệ.' };
  if (!name || name.length > 120) return { error: 'Tên thực phẩm là bắt buộc (tối đa 120 ký tự).' };
  if (!Number.isFinite(quantity) || quantity < 0 || quantity > 99999999) return { error: 'Số lượng phải là số không âm.' };
  if (!unit || unit.length > 30) return { error: 'Đơn vị là bắt buộc (tối đa 30 ký tự).' };
  if (expiryDate) {
    const match = typeof expiryDate === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiryDate);
    if (!match) return { error: 'Hạn sử dụng phải có dạng YYYY-MM-DD.' };
    const [, year, month, day] = match.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return { error: 'Ngày hết hạn không hợp lệ.' };
    }
  }
  if (foodId && (typeof foodId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(foodId))) {
    return { error: 'Mã dữ liệu dinh dưỡng không hợp lệ.' };
  }
  return { values: [name, quantity, unit, expiryDate, foodId], mode, outcomeId, foodIdSupplied: body.food_id !== undefined };
}

function publicItem(item) {
  const { nutrition_food, nutrition_proof, user_id, ...value } = item;
  return { ...value, ...inventoryNutritionMetadata(item) };
}

async function readInventory(db, userId, itemId = null, lock = false) {
  return db.query(
    `SELECT i.id, i.name, i.quantity, i.unit, to_char(i.expiry_date, 'YYYY-MM-DD') AS expiry_date,
            i.food_id, i.created_at, i.updated_at, ${inventoryNutritionColumns}
     FROM inventory_items i LEFT JOIN foods f ON f.id = i.food_id
     WHERE i.user_id = $1 ${itemId ? 'AND i.id = $2' : ''}
     ORDER BY i.expiry_date ASC NULLS LAST, i.name ASC ${lock ? 'FOR UPDATE OF i' : ''}`,
    itemId ? [userId, itemId] : [userId],
  );
}

function invalidSelection() {
  return Object.assign(new Error('Hãy tra cứu và xác nhận đúng hồ sơ dinh dưỡng cho tên thực phẩm hiện tại.'), { status: 400 });
}

async function writeItem(request, response, next, editing) {
  const parsed = readItem(request.body);
  if (parsed.error) return response.status(400).json({ message: parsed.error });
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const existing = editing ? (await readInventory(client, request.user.id, request.params.id, true)).rows[0] : null;
    if (editing && !existing) {
      await client.query('ROLLBACK');
      return response.status(404).json({ message: 'Không tìm thấy thực phẩm.' });
    }
    const values = [...parsed.values];
    const sameName = !!existing && normalizeFoodName(existing.name) === normalizeFoodName(values[0]);
    const preserve = sameName && parsed.mode !== 'none' && !parsed.outcomeId
      && (!parsed.foodIdSupplied || values[4] === existing.food_id)
      && (parsed.mode === 'auto' || inventoryNutritionMetadata(existing).nutrition_link_status === 'selected');
    let outcome;
    if (preserve) values[4] = existing.food_id;
    else if (parsed.mode === 'none') values[4] = null;
    else if (parsed.mode === 'selected') {
      if (!parsed.outcomeId || !values[4]) throw invalidSelection();
      const found = await client.query('SELECT * FROM nutrition_match_outcomes WHERE id = $1 AND user_id = $2 FOR UPDATE', [parsed.outcomeId, request.user.id]);
      outcome = found.rows[0];
      if (!outcome || !outcome.confirmed_at || outcome.confirmed_food_id !== values[4]
        || outcome.normalized_input_name !== normalizeFoodName(values[0])
        || !Array.isArray(outcome.candidates) || !outcome.candidates.some((food) => food.id === values[4])
        || (outcome.rationale?.inventory_item_id && outcome.rationale.inventory_item_id !== existing?.id)) throw invalidSelection();
      const food = await client.query('SELECT * FROM foods WHERE id = $1 FOR SHARE', [values[4]]);
      if (!['reference_only', 'validated'].includes(food.rows[0]?.validation_status)) throw invalidSelection();
    } else {
      const match = await findLocalExactNutritionFood(client, values[0]);
      values[4] = match?.id ?? null;
    }
    const result = editing ? await client.query(
      `UPDATE inventory_items SET name = $1, quantity = $2, unit = $3, expiry_date = $4, food_id = $5, updated_at = NOW()
       WHERE id = $6 AND user_id = $7 RETURNING id`, [...values, existing.id, request.user.id],
    ) : await client.query(
      `INSERT INTO inventory_items (name, quantity, unit, expiry_date, food_id, user_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [...values, request.user.id],
    );
    const itemId = result.rows[0].id;
    if (editing && !preserve) await client.query(
      `UPDATE nutrition_match_outcomes SET rationale = rationale - 'inventory_item_id' - 'linked_input_name'
       WHERE user_id = $1 AND rationale->>'inventory_item_id' = $2`, [request.user.id, itemId],
    );
    if (outcome) {
      const bound = await client.query(
        `UPDATE nutrition_match_outcomes SET rationale = rationale || $1::jsonb
         WHERE id = $2 AND user_id = $3`,
        [JSON.stringify({ inventory_item_id: itemId, linked_input_name: normalizeFoodName(values[0]) }), outcome.id, request.user.id],
      );
      if (!bound.rowCount) throw invalidSelection();
    }
    const saved = (await readInventory(client, request.user.id, itemId)).rows[0];
    await client.query('COMMIT');
    response.status(editing ? 200 : 201).json(publicItem(saved));
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    if (error.status === 400) return response.status(400).json({ message: error.message });
    if (error.code === '22P02') return response.status(400).json({ message: 'Mã thực phẩm không hợp lệ.' });
    next(error);
  } finally { client?.release(); }
}

export async function list(request, response, next) {
  try {
    const result = await readInventory(pool, request.user.id);
    response.json(result.rows.map(publicItem));
  } catch (error) { next(error); }
}

export async function create(request, response, next) {
  return writeItem(request, response, next, false);
}

export async function update(request, response, next) {
  return writeItem(request, response, next, true);
}

export async function remove(request, response, next) {
  try {
    const result = await pool.query('DELETE FROM inventory_items WHERE id = $1 AND user_id = $2', [request.params.id, request.user.id]);
    if (!result.rowCount) return response.status(404).json({ message: 'Không tìm thấy thực phẩm.' });
    response.status(204).end();
  } catch (error) {
    if (error.code === '22P02') return response.status(400).json({ message: 'Mã thực phẩm không hợp lệ.' });
    next(error);
  }
}
