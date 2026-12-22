import 'dotenv/config';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { findSingleExactFood, isReferenceSourceId, readEnergyKcal, toNutritionFood } from './food.controller.js';
import { parseNutritionReference } from '../../scripts/import-pwa-nutrition-reference.js';

test('toNutritionFood chỉ chấp nhận hồ sơ dinh dưỡng Việt Nam đầy đủ', () => {
  assert.deepEqual(toNutritionFood({ id: 'vfd_12345678', name: 'Trứng gà', energy_kcal_per_100g: 166 }), {
    id: 'vfd_12345678', description: 'Trứng gà', energy_kcal_per_100g: 166,
  });
  assert.equal(toNutritionFood({ id: 'vfd_12345678', name: 'Trứng gà' }), null);
});

test('readEnergyKcal giữ giá trị 0 và loại giá trị thiếu/không hợp lệ', () => {
  assert.equal(readEnergyKcal(0), 0);
  assert.equal(readEnergyKcal(' 0 '), 0);
  for (const value of [null, undefined, '', '   ', true, false, -1, Number.NaN, Infinity, -Infinity]) {
    assert.equal(readEnergyKcal(value), null);
  }
  assert.equal(toNutritionFood({ id: 'zero-kcal', name: 'Nước', energy_kcal_per_100g: 0 })?.energy_kcal_per_100g, 0);
  assert.equal(toNutritionFood({ id: 'missing-kcal', name: 'Nước', energy_kcal_per_100g: null }), null);
});

test('khớp chính xác tên thực phẩm và alias phổ biến', () => {
  const foods = [
    { id: 'lean-pork', description: 'Thịt lợn nạc', energy_kcal_per_100g: 139 },
    { id: 'egg', description: 'Trứng gà', energy_kcal_per_100g: 166 },
  ];
  assert.deepEqual(findSingleExactFood(foods, '  THỊT  LỢN NẠC '), foods[0]);
  assert.deepEqual(findSingleExactFood(foods, 'thịt heo'), foods[0]);
  assert.deepEqual(findSingleExactFood(foods, 'thịt ba chỉ'), foods[0]);
  assert.deepEqual(findSingleExactFood(foods, 'hột gà'), foods[1]);
  assert.deepEqual(findSingleExactFood(foods, 'trứng'), foods[1]);
  assert.equal(findSingleExactFood(foods, 'thịt đã điều chế'), null);
});

test('CSV tham chiếu dinh dưỡng PWA có đúng 28 hồ sơ 100g hợp lệ', async () => {
  const records = parseNutritionReference(await readFile('../docs/PWA_Nutrition_Reference_V1_28.csv', 'utf8'));
  assert.equal(records.length, 28);
  assert.equal(records[0].baseUnit, 'g');
  assert.equal(records[0].baseQuantity, 100);
  assert.equal(records[0].source, 'SMILING Vietnam');
  assert.match(records[0].sourceSha256, /^[a-f0-9]{64}$/i);
  assert.equal(isReferenceSourceId(records[0].id), true);
  assert.equal(isReferenceSourceId('vfd_12345678'), false);
});
