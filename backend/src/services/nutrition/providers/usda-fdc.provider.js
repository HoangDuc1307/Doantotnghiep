const baseUrl = 'https://api.nal.usda.gov/fdc/v1';

export function mapUsdaFood(food) {
  const nutrients = new Map((food?.foodNutrients || []).map((item) => [item.nutrientNumber || item.nutrient?.number, item.value ?? item.amount]));
  const energy = Number(nutrients.get('208') ?? nutrients.get('1008'));
  return Number.isFinite(energy) && energy >= 0 && typeof food?.description === 'string'
    ? {
      externalId: String(food.fdcId), description: food.description.trim(), energyKcalPer100g: energy,
      proteinGPer100g: nutrients.get('203') ?? nutrients.get('1003') ?? null,
      fatGPer100g: nutrients.get('204') ?? nutrients.get('1004') ?? null,
      carbohydrateGPer100g: nutrients.get('205') ?? nutrients.get('1005') ?? null,
      providerKey: 'usda_fdc', raw: food,
    }
    : null;
}

export async function searchUsdaFdc(query, { fetchImpl = fetch, apiKey = process.env.USDA_FDC_API_KEY } = {}) {
  if (!apiKey) return [];
  const response = await fetchImpl(`${baseUrl}/foods/search?api_key=${encodeURIComponent(apiKey)}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, pageSize: 8 }), signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('USDA FoodData Central hiện không phản hồi.');
  const payload = await response.json();
  return (payload.foods || []).map(mapUsdaFood).filter(Boolean);
}
