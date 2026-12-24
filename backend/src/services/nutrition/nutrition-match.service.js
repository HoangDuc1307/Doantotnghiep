import { isAmbiguousFoodName, normalizeText, resolveCanonicalFoodName } from '../nutrition-engine.service.js';

export function normalizeNutritionName(value) {
  return normalizeText(value);
}

function sameState(candidate, requestedState) {
  return !requestedState || candidate.food_state === requestedState;
}

export function readNutritionEnergy(value) {
  if (!['number', 'string'].includes(typeof value) || (typeof value === 'string' && !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function hasUnresolvedNutritionEnergy(food) {
  return String(food?.source_sha256 || '').toLowerCase() === 'b0a5ca117dc831ade88b34b6ff998ec885468070c95c3b1ed2aefaf78f77432f'
    || /energy_unit_unresolved|energy_metadata_unit_erratum_interpreted_not_official/.test(String(food?.quality_flags || ''));
}

export function hasUsableNutrition(food) {
  return !!food && ['validated', 'reference_only'].includes(food.validation_status)
    && typeof food.requires_inventory_confirmation === 'boolean'
    && typeof food.source === 'string' && !!food.source.trim()
    && [food.source_id || food.source_code, food.source_version, food.source_url, food.source_locator]
      .every((value) => typeof value === 'string' && !!value.trim())
    && Number(food.base_quantity) === 100 && food.base_unit === 'g'
    && readNutritionEnergy(food.energy_kcal_per_100g) !== null
    && !hasUnresolvedNutritionEnergy(food) && !/source_not_verified/.test(String(food.quality_flags || ''));
}

export function canAutoLinkNutrition(name, food) {
  if (!hasUsableNutrition(food) || food.validation_status !== 'validated'
    || food.requires_inventory_confirmation !== false || isAmbiguousFoodName(name)) return false;
  let flags = food.quality_flags ?? [];
  if (typeof flags === 'string') {
    try { flags = flags.trim() ? JSON.parse(flags) : []; } catch { return false; }
  }
  if (!Array.isArray(flags) || flags.length) return false;
  const normalized = normalizeNutritionName(name);
  const safeName = normalizeNutritionName(resolveCanonicalFoodName(name));
  const state = normalizeNutritionName(food.food_state);
  return !!state && !['unknown', 'not_stated', 'not_explicitly_specified'].includes(state)
    && (!normalized || [normalized, safeName].includes(normalizeNutritionName(food.description)) || food.safe_alias_match === true);
}

export function inventoryNutritionMetadata(item) {
  const food = item.nutrition_food;
  const proof = item.nutrition_proof;
  const selected = !!proof && proof.inventory_item_id === item.id && proof.linked_input_name === normalizeNutritionName(item.name);
  const status = !item.food_id ? 'none' : !hasUsableNutrition(food) ? 'unusable'
    : selected ? 'selected' : canAutoLinkNutrition(item.name, food) ? 'auto' : 'needs_confirmation';
  return {
    food_description: food?.description ?? item.food_description ?? null,
    food_source: food?.source ?? null, food_source_id: food?.source_id ?? food?.source_code ?? null,
    food_source_url: food?.source_url ?? null, food_source_locator: food?.source_locator ?? null,
    food_source_version: food?.source_version ?? null, food_state: food?.food_state ?? null,
    food_validation_status: food?.validation_status ?? null,
    food_requires_inventory_confirmation: food?.requires_inventory_confirmation ?? null,
    food_quality_flags: food?.quality_flags ?? null, nutrition_link_status: status,
  };
}

export function decideNutritionMatch({ inputName, requestedState = null, candidates = [] }) {
  const normalizedInputName = normalizeNutritionName(inputName);
  const uniqueCandidates = [...new Map(candidates.filter((candidate) => candidate?.id).map((candidate) => [candidate.id, candidate])).values()];
  if (!uniqueCandidates.length) {
    return { outcome: 'no_match', normalizedInputName, candidate: null, candidates: [], rationale: { reason: 'no_local_candidate' } };
  }

  const stateCandidates = uniqueCandidates.filter((candidate) => sameState(candidate, requestedState));
  if (requestedState && !stateCandidates.length) {
    return { outcome: 'needs_confirmation', normalizedInputName, candidate: null, candidates: uniqueCandidates, rationale: { reason: 'state_mismatch' } };
  }

  const matches = stateCandidates.length ? stateCandidates : uniqueCandidates;
  const candidate = matches.length === 1 ? matches[0] : null;
  const eligible = candidate && canAutoLinkNutrition(inputName, candidate) && sameState(candidate, requestedState);
  return eligible
    ? { outcome: 'auto_match', normalizedInputName, candidate, candidates: matches, rationale: { reason: 'single_validated_candidate' } }
    : { outcome: 'needs_confirmation', normalizedInputName, candidate, candidates: matches, rationale: { reason: candidate ? 'confirmation_required' : 'multiple_candidates' } };
}
