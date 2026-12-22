import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCanonicalFoodName, convertToGrams, normalizeText } from './nutrition-engine.service.js';

test('normalizeText chuẩn hóa NFC, trim và chữ thường', () => {
  assert.equal(normalizeText('  Thịt   Heo  '), 'thịt heo');
  assert.equal(normalizeText(null), '');
});

test('resolveCanonicalFoodName nhận alias vùng miền và tên phổ biến', () => {
  assert.equal(resolveCanonicalFoodName('thịt heo'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('thịt lợn'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('thịt ba chỉ'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('ba chỉ'), 'Thịt lợn nạc');
  assert.equal(resolveCanonicalFoodName('trứng'), 'Trứng gà');
  assert.equal(resolveCanonicalFoodName('hột gà'), 'Trứng gà');
  assert.equal(resolveCanonicalFoodName('đậu hũ'), 'Đậu phụ');
  assert.equal(resolveCanonicalFoodName('bồ ngót'), 'Rau ngót');
  assert.equal(resolveCanonicalFoodName('khổ qua'), 'khổ qua');
  assert.equal(resolveCanonicalFoodName('cơm'), 'Gạo tẻ máy');
  assert.equal(resolveCanonicalFoodName('dầu ăn'), 'Dầu đậu tương');
  assert.equal(resolveCanonicalFoodName('nước mắm'), 'Nước mắm cá, loại tham chiếu ready-to-serve');
});

test('convertToGrams đổi đơn vị khối lượng chuẩn', () => {
  assert.equal(convertToGrams('Bất kỳ', 'g', 250), 250);
  assert.equal(convertToGrams('Bất kỳ', 'kg', 1.5), 1500);
  assert.equal(convertToGrams('Bất kỳ', 'lạng', 3), 300);
  assert.equal(convertToGrams('Bất kỳ', 'cân', 2), 2000);
});

test('convertToGrams đổi đơn vị gia dụng theo thực phẩm', () => {
  assert.equal(convertToGrams('Trứng gà', 'quả', 2), 100);
  assert.equal(convertToGrams('Trứng', 'quả', 3), 150);
  assert.equal(convertToGrams('Hột gà', 'hột', 1), 50);
  assert.equal(convertToGrams('Cà chua', 'quả', 2), 200);
  assert.equal(convertToGrams('Hành tây', 'củ', 1), 150);
  assert.equal(convertToGrams('Gạo tẻ máy', 'bát', 2), 130);
  assert.equal(convertToGrams('Gạo', 'bát', 1), 65);
  assert.equal(convertToGrams('Dầu đậu tương', 'thìa canh', 2), 20);
  assert.equal(convertToGrams('Dầu ăn', 'thìa', 1), 5);
  assert.equal(convertToGrams('Dầu ăn', 'ml', 10), 9.2);
  assert.equal(convertToGrams('Tỏi ta', 'tép', 3), 12);
  assert.equal(convertToGrams('Tỏi', 'củ', 1), 30);
  assert.equal(convertToGrams('Rau muống', 'bó', 1), 300);
});

test('convertToGrams trả null cho đơn vị hoặc số lượng không hợp lệ', () => {
  assert.equal(convertToGrams('Thịt bò', 'hộp', 1), null);
  assert.equal(convertToGrams('Rau', 'đơn vị lạ', 5), null);
  assert.equal(convertToGrams('Cà chua', 'quả', -1), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 0), null);
  assert.equal(convertToGrams('Cà chua', 'quả', 'abc'), null);
});
