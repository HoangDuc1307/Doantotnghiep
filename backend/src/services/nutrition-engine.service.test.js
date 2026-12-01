import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCanonicalFoodName, convertToGrams, normalizeText } from './nutrition-engine.service.js';

test('normalizeText normalizes unicode NFC, trims and lowers case', () => {
  assert.equal(normalizeText('  Thịt   Heo  '), 'thịt heo');
  assert.equal(normalizeText(null), '');
});

test('resolveCanonicalFoodName resolves regional and common aliases', () => {
  assert.equal(resolveCanonicalFoodName('thịt heo'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('thịt lợn'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('thịt ba chỉ'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('ba chỉ'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('trứng'), 'Trứng gà');
  assert.equal(resolveCanonicalFoodName('hột gà'), 'Trứng gà');
  assert.equal(resolveCanonicalFoodName('đậu hũ'), 'Đậu phụ');
  assert.equal(resolveCanonicalFoodName('bồ ngót'), 'Rau ngót');
  assert.equal(resolveCanonicalFoodName('khổ qua'), 'khổ qua'); // not in V1 so keeps name
  assert.equal(resolveCanonicalFoodName('cơm'), 'Gạo tẻ máy');
  assert.equal(resolveCanonicalFoodName('dầu ăn'), 'Dầu đậu tương');
  assert.equal(resolveCanonicalFoodName('nước mắm'), 'Nước mắm cá, loại tham chiếu ready-to-serve');
});

test('convertToGrams handles standard mass units', () => {
  assert.equal(convertToGrams('Bất kỳ', 'g', 250), 250);
  assert.equal(convertToGrams('Bất kỳ', 'kg', 1.5), 1500);
  assert.equal(convertToGrams('Bất kỳ', 'lạng', 3), 300);
  assert.equal(convertToGrams('Bất kỳ', 'cân', 2), 2000);
});

test('convertToGrams handles household units for specific foods', () => {
  // Trứng gà (50g/quả)
  assert.equal(convertToGrams('Trứng gà', 'quả', 2), 100);
  assert.equal(convertToGrams('Trứng', 'quả', 3), 150); // through alias
  assert.equal(convertToGrams('Hột gà', 'hột', 1), 50);

  // Cà chua (100g/quả)
  assert.equal(convertToGrams('Cà chua', 'quả', 2), 200);

  // Hành tây (150g/củ)
  assert.equal(convertToGrams('Hành tây', 'củ', 1), 150);

  // Gạo tẻ máy (65g gạo thô / bát cơm)
  assert.equal(convertToGrams('Gạo tẻ máy', 'bát', 2), 130);
  assert.equal(convertToGrams('Gạo', 'bát', 1), 65);

  // Dầu ăn (10g/thìa canh, 5g/thìa cà phê, 0.92g/ml)
  assert.equal(convertToGrams('Dầu đậu tương', 'thìa canh', 2), 20);
  assert.equal(convertToGrams('Dầu ăn', 'thìa', 1), 5);
  assert.equal(convertToGrams('Dầu ăn', 'ml', 10), 9.2);

  // Tỏi (4g/tép, 30g/củ)
  assert.equal(convertToGrams('Tỏi ta', 'tép', 3), 12);
  assert.equal(convertToGrams('Tỏi', 'củ', 1), 30);

  // Rau muống (300g/bó)
  assert.equal(convertToGrams('Rau muống', 'bó', 1), 300);
});

test('convertToGrams returns null for invalid or unmapped units', () => {
  assert.equal(convertToGrams('Thịt bò', 'hộp', 1), null);
  assert.equal(convertToGrams('Rau', 'đơn vị lạ', 5), null);
  assert.equal(convertToGrams('Cà chua', 'quả', -1), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 0), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 'abc'), null);
});
