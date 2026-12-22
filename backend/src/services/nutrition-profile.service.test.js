import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateBmr, calculateTdee, estimateDailyCalorieTarget } from './nutrition-profile.service.js';

test('calculateBmr tinh Mifflin-St Jeor cho nam', () => {
  assert.equal(calculateBmr({ sex: 'male', weightKg: 70, heightCm: 170, ageYears: 25 }), 1643);
});

test('calculateBmr tinh Mifflin-St Jeor cho nu', () => {
  assert.equal(calculateBmr({ sex: 'female', weightKg: 60, heightCm: 160, ageYears: 25 }), 1314);
});

test('calculateTdee nhan he so van dong', () => {
  assert.equal(calculateTdee(1618, 1.55), 2508);
});

test('estimateDailyCalorieTarget tra ve null khi thieu du lieu', () => {
  assert.deepEqual(estimateDailyCalorieTarget({ sex: 'male', weightKg: 70, heightCm: 170 }), {
    bmr: null,
    tdee: null,
    missing: ['sex_for_equation', 'weight_kg', 'height_cm', 'age_years'],
  });
});
