import { pool } from '../../db/pool.js';
import { decideNutritionMatch, hasUnresolvedNutritionEnergy, normalizeNutritionName, readNutritionEnergy } from './nutrition-match.service.js';
import { getNutritionSearchNames } from '../nutrition-engine.service.js';
import { findOpenFoodFactsByBarcode } from './providers/open-food-facts.provider.js';
import { searchUsdaFdc } from './providers/usda-fdc.provider.js';
import catalog from '../../data/nutrition_catalog_v2.json' with { type: 'json' };

export function getCatalogCandidates(query, existingSourceIds = []) {
  const names = getNutritionSearchNames(query);
  const existing = new Set(existingSourceIds);
  return catalog.filter((entry) => !existing.has(entry.id) && names.some((name) =>
    normalizeNutritionName(entry.description).includes(name) || normalizeNutritionName(entry.name_en).includes(name)));
}

export function toCandidate(row) {
  return {
    id: row.id, description: row.description, food_state: row.food_state, brand: row.brand, barcode: row.barcode,
    source: row.source, source_id: row.source_id, source_code: row.source_code, source_version: row.source_version,
    source_url: row.source_url, source_locator: row.source_locator, source_sha256: row.source_sha256,
    validation_status: row.validation_status, requires_inventory_confirmation: row.requires_inventory_confirmation,
    base_quantity: row.base_quantity, base_unit: row.base_unit, quality_flags: row.quality_flags,
    safe_alias_match: row.safe_alias_match,
    energy_kcal_per_100g: hasUnresolvedNutritionEnergy(row)
      ? null : readNutritionEnergy(row.energy_kcal_per_100g),
  };
}

export async function resolveLocalNutrition({ query, foodState = null, barcode = null }, db = pool) {
  const names = getNutritionSearchNames(query);
  const rows = await db.query(
    `SELECT DISTINCT f.*,
       EXISTS (SELECT 1 FROM food_aliases safe WHERE safe.food_id = f.id AND safe.normalized_alias = $3
         AND safe.alias_kind = 'synonym') AS safe_alias_match,
       CASE WHEN f.normalized_name = ANY($1::text[])
         OR lower(regexp_replace(trim(f.description), '\\s+', ' ', 'g')) = ANY($1::text[])
         OR EXISTS (SELECT 1 FROM food_aliases exact_alias WHERE exact_alias.food_id = f.id
           AND exact_alias.normalized_alias = ANY($1::text[])) OR ($2::text IS NOT NULL AND f.barcode = $2)
         THEN 0 ELSE 1 END AS match_priority
     FROM foods f LEFT JOIN food_aliases a ON a.food_id = f.id
     WHERE f.normalized_name = ANY($1::text[]) OR a.normalized_alias = ANY($1::text[])
       OR lower(regexp_replace(trim(f.description), '\\s+', ' ', 'g')) = ANY($1::text[])
       OR ($2::text IS NOT NULL AND f.barcode = $2) OR f.source_id = ANY($4::text[])
       OR f.description ILIKE ANY($5::text[]) OR a.normalized_alias ILIKE ANY($5::text[])
     ORDER BY match_priority ASC, f.description ASC LIMIT 20`,
    [names, barcode || null, normalizeNutritionName(query), getCatalogCandidates(query).map((entry) => entry.id),
      names.map((name) => '%' + name.replace(/[\\%_]/g, (char) => '\\' + char) + '%')],
  );
  return { ...decideNutritionMatch({ inputName: query, requestedState: foodState, candidates: rows.rows.map(toCandidate) }),
    sourceIds: rows.rows.map((row) => row.source_id) };
}

export const inventoryNutritionColumns = `to_jsonb(f) || jsonb_build_object('safe_alias_match',
  EXISTS (SELECT 1 FROM food_aliases a WHERE a.food_id = f.id AND a.alias_kind = 'synonym'
    AND a.normalized_alias = lower(regexp_replace(trim(i.name), '\\s+', ' ', 'g')))) AS nutrition_food,
  (SELECT n.rationale FROM nutrition_match_outcomes n
   WHERE n.user_id = i.user_id AND n.confirmed_food_id = i.food_id AND n.confirmed_at IS NOT NULL
     AND n.rationale->>'inventory_item_id' = i.id::text
   ORDER BY n.confirmed_at DESC LIMIT 1) AS nutrition_proof`;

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

function publicOutcome(match, externalCandidates = [], externalLookupStatus = 'not_requested', catalogCandidates = []) {
  return {
    status: match.outcome,
    candidates: match.candidates,
    externalCandidates,
    externalLookupStatus,
    catalogCandidates,
    rationale: match.rationale,
  };
}

export async function resolveNutrition({ userId, query, foodState = null, barcode = null, allowExternal = false }) {
  const match = await resolveLocalNutrition({ query, foodState, barcode });
  let externalCandidates = [];
  let externalLookupStatus = 'not_requested';
  if (match.outcome === 'no_match' && allowExternal) {
    try {
      if (!barcode && !process.env.USDA_FDC_API_KEY) throw new Error('Provider not configured');
      externalCandidates = await lookupExternal({ query, barcode });
      externalLookupStatus = externalCandidates.length ? 'matched' : 'no_match';
    } catch {
      externalLookupStatus = 'unavailable';
      console.warn('[nutrition.lookup] external lookup unavailable', { provider: barcode ? 'open_food_facts' : 'usda_fdc' });
    }
  }
  const result = await pool.query(
    `INSERT INTO nutrition_match_outcomes (user_id, input_name, normalized_input_name, requested_state, outcome, candidate_food_id, candidates, rationale)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [userId || null, query, match.normalizedInputName, foodState, match.outcome, match.candidate?.id || null,
      JSON.stringify(match.candidates), JSON.stringify(match.rationale)],
  );
  return { outcomeId: result.rows[0].id, ...publicOutcome(match, externalCandidates, externalLookupStatus,
    getCatalogCandidates(query, match.sourceIds)) };
}

export async function confirmNutritionMatch({ userId, outcomeId, foodId }) {
  const outcome = await pool.query(
    `SELECT candidates FROM nutrition_match_outcomes WHERE id = $1 AND user_id = $2`, [outcomeId, userId],
  );
  if (!outcome.rowCount) return null;
  const candidates = Array.isArray(outcome.rows[0].candidates) ? outcome.rows[0].candidates : [];
  if (!candidates.some((candidate) => candidate.id === foodId)) return false;
  const food = await pool.query(
    `SELECT *
     FROM foods WHERE id = $1`, [foodId],
  );
  if (!food.rowCount || !['validated', 'reference_only'].includes(food.rows[0].validation_status)) return false;
  const confirmed = await pool.query(
    `UPDATE nutrition_match_outcomes SET confirmed_food_id = $1, confirmed_at = NOW()
     WHERE id = $2 AND user_id = $3 AND (confirmed_food_id IS NULL OR confirmed_food_id = $1)`, [foodId, outcomeId, userId],
  );
  return confirmed.rowCount ? toCandidate(food.rows[0]) : false;
}
