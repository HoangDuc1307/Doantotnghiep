export function calculateBmr({ sex, weightKg, heightCm, ageYears }) {
  if (sex !== 'male' && sex !== 'female') return null;
  const weight = Number(weightKg);
  const height = Number(heightCm);
  const age = Number(ageYears);
  if (![weight, height, age].every(Number.isFinite)) return null;
  if (weight <= 0 || weight > 500 || height <= 0 || height > 300 || age < 18 || age > 120) return null;
  // Mifflin-St Jeor (kcal/ngay), cong thuc tham khao pho bien.
  const base = 10 * weight + 6.25 * height - 5 * age;
  const bmr = sex === 'male' ? base + 5 : base - 161;
  return Math.round(bmr);
}

export function calculateTdee(bmr, activityFactor) {
  const base = Number(bmr);
  const factor = Number(activityFactor);
  if (!Number.isFinite(base) || base <= 0) return null;
  if (!Number.isFinite(factor) || factor < 1 || factor > 3) return null;
  return Math.round(base * factor);
}

export function estimateDailyCalorieTarget(input) {
  const bmr = calculateBmr(input);
  if (bmr === null) return { bmr: null, tdee: null, missing: ['sex_for_equation', 'weight_kg', 'height_cm', 'age_years'] };
  const tdee = calculateTdee(bmr, input.activityFactor);
  return { bmr, tdee };
}
