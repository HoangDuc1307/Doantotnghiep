import assert from 'node:assert/strict';
import test from 'node:test';
import { mapOpenFoodFactsProduct } from './open-food-facts.provider.js';

test('năng lượng thiếu không trở thành 0 kcal, nhưng giữ số 0 thật', () => {
  const product = { code: '12345678', product_name: 'Thực phẩm' };
  for (const value of [null, '', '  ', undefined, false]) {
    assert.equal(mapOpenFoodFactsProduct({ ...product, nutriments: { 'energy-kcal_100g': value } }).energyKcalPer100g, null);
  }
  for (const value of [0, '0']) {
    assert.equal(mapOpenFoodFactsProduct({ ...product, nutriments: { 'energy-kcal_100g': value } }).energyKcalPer100g, 0);
  }
  assert.equal(mapOpenFoodFactsProduct({ ...product, nutriments: { 'energy-kcal_100g': '120.5' } }).energyKcalPer100g, 120.5);
});
