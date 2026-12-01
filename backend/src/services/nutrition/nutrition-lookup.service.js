import { pool } from '../../db/pool.js';
import { decideNutritionMatch, normalizeNutritionName } from './nutrition-match.service.js';
import { findOpenFoodFactsByBarcode } from './providers/open-food-facts.provider.js';
import { searchUsdaFdc } from './providers/usda-fdc.provider.js';

function toCandidate(row) {
  return {
    id: row.id, description: row.description, food_state: row.food_state, brand: row.brand, barcode: row.barcode,
    source: row.source, validation_status: row.validation_status, requires_inventory_confirmation: row.requires_inventory_confirmation,
    energy_kcal_per_100g: Number(row.energy_kcal_per_100g),
  };
}

export async function resolveLocalNutrition({ query, foodState = null, barcode = null }) {
  const normalizedName = normalizeNutritionName(query);
  const rows = await pool.query(
    `SELECT DISTINCT f.id, f.description, f.food_state, f.brand, f.barcode, f.source, f.validation_status,
            f.requires_inventory_confirmation, f.energy_kcal_per_100g
     FROM foods f LEFT JOIN food_aliases a ON a.food_id = f.id
     WHERE f.normalized_name = $1 OR a.normalized_alias = $1 OR ($2::text IS NOT NULL AND f.barcode = $2)
     ORDER BY f.description ASC`,
    [normalizedName, barcode || null],
  );
  return decideNutritionMatch({ inputName: query, requestedState: foodState, candidates: rows.rows.map(toCandidate) });
}

async function cacheExternal(providerKey, lookupKey, payload, responseStatus) {
  await pool.query(
    `INSERT INTO nutrition_lookup_cache (provider_key, lookup_key, response_payload, response_status, expires_at)
     VALUES ($1, $2, $3, $4, NOW() + INTERVAL '24 hours')
     ON CONFLICT (provider_key, lookup_key) DO UPDATE SET response_payload = EXCLUDED.response_payload,
       response_status = EXCLUDED.response_status, retrieved_at = NOW(), expires_at = EXCLUDED.expires_at`,
    [providerKey, lookupKey, JSON.stringify(payload), responseStatus],
  );
}

async function lookupExternal({ query, barcode }) {
  if (barcode) {
    const product = await findOpenFoodFactsByBarcode(barcode);
    await cacheExternal('open_food_facts', `barcode:${barcode}`, product, product ? 'success' : 'not_found');
    return product ? [product] : [];
  }
  const foods = await searchUsdaFdc(query);
  await cacheExternal('usda_fdc', `query:${normalizeNutritionName(query)}`, foods, foods.length ? 'success' : 'not_found');
  return foods;
}

function publicOutcome(match, externalCandidates = []) {
  return {
    status: match.outcome,
    candidates: match.candidates,
    externalCandidates,
    rationale: match.rationale,
  };
}

export async function resolveNutrition({ userId, query, foodState = null, barcode = null, allowExternal = false }) {
  const match = await resolveLocalNutrition({ query, foodState, barcode });
  let externalCandidates = [];
  if (match.outcome === 'no_match' && allowExternal) {
    try { externalCandidates = await lookupExternal({ query, barcode }); } catch { externalCandidates = []; }
  }
  const result = await pool.query(
    `INSERT INTO nutrition_match_outcomes (user_id, input_name, normalized_input_name, requested_state, outcome, candidate_food_id, candidates, rationale)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [userId || null, query, match.normalizedInputName, foodState, match.outcome, match.candidate?.id || null,
      JSON.stringify(match.candidates), JSON.stringify(match.rationale)],
  );
  return { outcomeId: result.rows[0].id, ...publicOutcome(match, externalCandidates) };
}

export async function confirmNutritionMatch({ userId, outcomeId, foodId }) {
  const outcome = await pool.query(
    `SELECT candidates FROM nutrition_match_outcomes WHERE id = $1 AND user_id = $2`, [outcomeId, userId],
  );
  if (!outcome.rowCount) return null;
  const candidates = Array.isArray(outcome.rows[0].candidates) ? outcome.rows[0].candidates : [];
  if (!candidates.some((candidate) => candidate.id === foodId)) return false;
  const food = await pool.query(
    `SELECT id, description, food_state, source, validation_status, requires_inventory_confirmation, energy_kcal_per_100g
     FROM foods WHERE id = $1`, [foodId],
  );
  if (!food.rowCount) return false;
  await pool.query(
    `UPDATE nutrition_match_outcomes SET confirmed_food_id = $1, confirmed_at = NOW() WHERE id = $2`, [foodId, outcomeId],
  );
  return toCandidate(food.rows[0]);
}
