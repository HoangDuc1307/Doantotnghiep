import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCanonicalFoodName, convertToGrams, normalizeText, isAmbiguousFoodName, getNutritionSearchNames } from './nutrition-engine.service.js';
import standards from '../data/food_standards.json' with { type: 'json' };

test('normalizeText chuẩn hóa NFC, trim và chữ thường', () => {
  assert.equal(normalizeText('  Thịt   Heo  '), 'thịt heo');
  assert.equal(normalizeText(null), '');
});

test('resolveCanonicalFoodName nhận alias vùng miền và tên phổ biến', () => {
  assert.equal(resolveCanonicalFoodName('thịt heo'), 'thịt heo');
  assert.equal(resolveCanonicalFoodName('thịt lợn'), 'thịt lợn');
  assert.equal(resolveCanonicalFoodName('thịt ba chỉ'), 'thịt ba chỉ');
  assert.equal(resolveCanonicalFoodName('ba chỉ'), 'ba chỉ');
  assert.equal(resolveCanonicalFoodName('trứng'), 'trứng');
  assert.equal(resolveCanonicalFoodName('hột gà'), 'Trứng gà');
  assert.equal(resolveCanonicalFoodName('đậu hũ'), 'Đậu phụ');
  assert.equal(resolveCanonicalFoodName('bồ ngót'), 'Rau ngót');
  assert.equal(resolveCanonicalFoodName('khổ qua'), 'khổ qua');
  assert.equal(resolveCanonicalFoodName('cơm'), 'cơm');
  assert.equal(resolveCanonicalFoodName('dầu ăn'), 'dầu ăn');
  assert.equal(resolveCanonicalFoodName('nước mắm'), 'nước mắm');
});

test('convertToGrams đổi đơn vị khối lượng chuẩn', () => {
  assert.equal(convertToGrams('Bất kỳ', 'g', 250), 250);
  assert.equal(convertToGrams('Bất kỳ', 'kg', 1.5), 1500);
  assert.equal(convertToGrams('Bất kỳ', 'lạng', 3), 300);
  assert.equal(convertToGrams('Bất kỳ', 'cân', 2), 2000);
});

test('convertToGrams đổi đơn vị gia dụng theo thực phẩm', () => {
  // The legacy estimates have no per-rule provenance and must not drive kcal.
  for (const [food, unit] of [['Trứng gà', 'quả'], ['Cà chua bi', 'quả'], ['Gạo tẻ máy', 'bát'], ['Rau muống', 'bó'], ['Dầu ăn', 'ml'], ['Dầu đậu tương', 'l']]) {
    assert.equal(convertToGrams(food, unit, 2), null);
  }
});

test('broad ingredient names are suggestions, not equivalent nutrition identities', () => {
  for (const name of ['trứng', 'thịt heo', 'thịt gà', 'dầu ăn', 'gạo', 'cơm']) assert.equal(isAmbiguousFoodName(name), true);
  assert.equal(isAmbiguousFoodName('Trứng gà'), false);
  assert.ok(getNutritionSearchNames(' THỊT   HEO ').includes('thịt lợn'));
  assert.equal(resolveCanonicalFoodName('ức gà'), 'ức gà');
  assert.equal(resolveCanonicalFoodName('cá rô'), 'cá rô');
  assert.equal(resolveCanonicalFoodName('ngò rí'), 'Rau mùi');
});

test('unknown liquids are never treated as water and invalid values stay unconverted', () => {
  assert.equal(convertToGrams('Chất lỏng chưa rõ', 'ml', 100), null);
  assert.equal(convertToGrams('Chất lỏng chưa rõ', 'lít', 1), null);
  assert.equal(convertToGrams('Gạo', 'g', true), null);
  assert.equal(convertToGrams('Gạo', 'g', ''), null);
});

test('a sourced density uses the same coefficient for ml and litre; missing provenance is ignored', async () => {
  const previous = standards.food_units;
  try {
    standards.food_units = {
      'Fixture liquid': { ml: { grams: 0.9, source_url: 'https://example.test/unit-fixture', source_locator: 'test-only rule' } },
      'Unsourced fixture': { ml: { grams: 0.9 } },
    };
    const fixtureEngine = await import('./nutrition-engine.service.js?unit-provenance-fixture');
    assert.equal(fixtureEngine.convertToGrams('Fixture liquid', 'ml', 1000), 900);
    assert.equal(fixtureEngine.convertToGrams('Fixture liquid', 'lít', 1), 900);
    assert.equal(fixtureEngine.convertToGrams('Unsourced fixture', 'ml', 1000), null);
    assert.equal(fixtureEngine.convertToGrams('Fixture liquid', 'kg', 1), 1000);
  } finally { standards.food_units = previous; }
});

test('convertToGrams trả null cho đơn vị hoặc số lượng không hợp lệ', () => {
  assert.equal(convertToGrams('Thịt bò', 'hộp', 1), null);
  assert.equal(convertToGrams('Rau', 'đơn vị lạ', 5), null);
  assert.equal(convertToGrams('Cà chua', 'quả', -1), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 0), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 'abc'), null);
});
