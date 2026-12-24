const baseUrl = 'https://world.openfoodfacts.org/api/v2';

export function mapOpenFoodFactsProduct(product) {
  const rawEnergy = product?.nutriments?.['energy-kcal_100g'];
  const energyKcal = typeof rawEnergy === 'number' || (typeof rawEnergy === 'string' && rawEnergy.trim())
    ? Number(rawEnergy) : NaN;
  return typeof product?.code === 'string' && typeof product?.product_name === 'string'
    ? {
      externalId: product.code, description: product.product_name.trim(), brand: product.brands || null, barcode: product.code,
      energyKcalPer100g: Number.isFinite(energyKcal) && energyKcal >= 0 ? energyKcal : null,
      proteinGPer100g: product.nutriments?.proteins_100g ?? null, fatGPer100g: product.nutriments?.fat_100g ?? null,
      carbohydrateGPer100g: product.nutriments?.carbohydrates_100g ?? null, providerKey: 'open_food_facts', raw: product,
    }
    : null;
}

export async function findOpenFoodFactsByBarcode(barcode, { fetchImpl = fetch } = {}) {
  const response = await fetchImpl(`${baseUrl}/product/${encodeURIComponent(barcode)}.json`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error('Open Food Facts hiện không phản hồi.');
  const payload = await response.json();
  return payload.status === 1 ? mapOpenFoodFactsProduct(payload.product) : null;
}
