import { normalizeText } from '../nutrition-engine.service.js';

export function normalizeNutritionName(value) {
  return normalizeText(value);
}

function sameState(candidate, requestedState) {
  return !requestedState || candidate.food_state === requestedState;
}

export function decideNutritionMatch({ inputName, requestedState = null, candidates = [] }) {
  const normalizedInputName = normalizeNutritionName(inputName);
  const uniqueCandidates = [...new Map(candidates.filter((candidate) => candidate?.id).map((candidate) => [candidate.id, candidate])).values()];
  if (!uniqueCandidates.length) {
    return { outcome: 'no_match', normalizedInputName, candidate: null, candidates: [], rationale: { reason: 'no_local_candidate' } };
  }
  // Barcode-only lookup can have candidates without a normalized name query.
  if (!normalizedInputName) {
    // fall through using candidates (barcode/state matching still applies)
  }

  const stateCandidates = uniqueCandidates.filter((candidate) => sameState(candidate, requestedState));
  if (requestedState && !stateCandidates.length) {
    return { outcome: 'needs_confirmation', normalizedInputName, candidate: null, candidates: uniqueCandidates, rationale: { reason: 'state_mismatch' } };
  }

  const matches = stateCandidates.length ? stateCandidates : uniqueCandidates;
  const candidate = matches.length === 1 ? matches[0] : null;
  const eligible = candidate
    && candidate.validation_status === 'validated'
    && !candidate.requires_inventory_confirmation
    && sameState(candidate, requestedState);
  return eligible
    ? { outcome: 'auto_match', normalizedInputName, candidate, candidates: matches, rationale: { reason: 'single_validated_candidate' } }
    : { outcome: 'needs_confirmation', normalizedInputName, candidate, candidates: matches, rationale: { reason: candidate ? 'confirmation_required' : 'multiple_candidates' } };
}
