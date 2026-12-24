import foodStandards from '../data/food_standards.json' with { type: 'json' };

export function normalizeText(value) {
  return typeof value === 'string'
    ? value.trim().normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ')
    : '';
}

// Map normalized alias -> Canonical food description
const aliasMap = new Map();
for (const [alias, canonical] of Object.entries(foodStandards.aliases)) {
  aliasMap.set(normalizeText(alias), canonical);
}

// Map normalized food description -> { normalizedUnit: factorInGrams }
const foodUnitMap = new Map();
for (const [foodName, units] of Object.entries(foodStandards.food_units)) {
  const unitMap = new Map();
  for (const [unit, rule] of Object.entries(units)) {
    if (Number.isFinite(rule?.grams) && rule.grams > 0 && rule.source_url && rule.source_locator) {
      unitMap.set(normalizeText(unit), rule.grams);
    }
  }
  foodUnitMap.set(normalizeText(foodName), unitMap);
}

// Map general unit -> factor
const generalUnitMap = new Map();
for (const [unit, factor] of Object.entries(foodStandards.general_units)) {
  generalUnitMap.set(normalizeText(unit), factor);
}

/**
 * Resolve an input food name to its canonical name if an alias exists.
 */
export function resolveCanonicalFoodName(name) {
  const normalized = normalizeText(name);
  if (!normalized) return '';
  return aliasMap.get(normalized) || name;
}

export function isAmbiguousFoodName(name) {
  return Object.hasOwn(foodStandards.ambiguous_names ?? {}, normalizeText(name));
}

export function getNutritionSearchNames(name) {
  return [...new Set([name, resolveCanonicalFoodName(name), ...(foodStandards.ambiguous_names?.[normalizeText(name)] ?? [])]
    .map(normalizeText).filter(Boolean))];
}

function roundGrams(val) {
  return Math.round((val + Number.EPSILON) * 10_000) / 10_000;
}

/**
 * Convert quantity and unit to grams based on general units or food-specific household units.
 * Returns null if the unit cannot be converted with verified confidence.
 */
export function convertToGrams(foodName, unit, quantity) {
  if (typeof quantity !== 'number' && typeof quantity !== 'string') return null;
  if (typeof quantity === 'string' && !quantity.trim()) return null;
  const numQuantity = Number(quantity);
  if (!Number.isFinite(numQuantity) || numQuantity <= 0) return null;

  const normalizedUnit = normalizeText(unit);
  if (!normalizedUnit) return null;

  // 1. Check general mass units (g, kg, lạng, gram...)
  if (generalUnitMap.has(normalizedUnit)) {
    return roundGrams(numQuantity * generalUnitMap.get(normalizedUnit));
  }

  // 2. Resolve canonical food name
  const canonicalName = resolveCanonicalFoodName(foodName);
  const normalizedCanonical = normalizeText(canonicalName);
  const normalizedRaw = normalizeText(foodName);

  // 3. Check food-specific household units (quả, củ, bát, thìa...)
  const unitMap = foodUnitMap.get(normalizedCanonical) || foodUnitMap.get(normalizedRaw);
  if (unitMap && unitMap.has(normalizedUnit)) {
    return roundGrams(numQuantity * unitMap.get(normalizedUnit));
  }

  if (unitMap?.has('ml') && ['l', 'lit', 'lít'].includes(normalizedUnit)) {
    return roundGrams(numQuantity * 1000 * unitMap.get('ml'));
  }

  return null;
}
