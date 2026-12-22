import assert from 'node:assert/strict';
import test from 'node:test';
import { readProfile } from './profile.validation.js';

test('readProfile accepts an energy target with optional measurements', () => {
  assert.deepEqual(readProfile({ height_cm: 168.5, weight_kg: null, daily_calorie_target: 2000 }), {
    values: [168.5, null, 2000, null, null, null],
    targetMethod: 'manual',
  });
});

test('readProfile accepts optional equation fields without estimating a target', () => {
  assert.deepEqual(readProfile({
    height_cm: 170, weight_kg: 65, daily_calorie_target: 2000,
    age_years: 22, sex_for_equation: 'male', activity_factor: 1.55,
  }), { values: [170, 65, 2000, 22, 'male', 1.55], targetMethod: 'manual' });
});

test('readProfile preserves estimated target method', () => {
  assert.deepEqual(readProfile({
    height_cm: 170, weight_kg: 65, daily_calorie_target: 2000,
    age_years: 22, sex_for_equation: 'male', activity_factor: 1.55,
    target_method: 'estimated',
  }), { values: [170, 65, 2000, 22, 'male', 1.55], targetMethod: 'estimated' });
});

test('readProfile rejects invalid target method', () => {
  assert.equal(readProfile({ daily_calorie_target: 2000, target_method: 'auto' }).error,
    'Ph\u01B0\u01A1ng th\u1EE9c m\u1EE5c ti\u00EAu ph\u1EA3i l\u00E0 manual ho\u1EB7c estimated.');
});

test('readProfile rejects an invalid energy target', () => {
  assert.equal(readProfile({ height_cm: null, weight_kg: null, daily_calorie_target: 0 }).error,
    'M\u1EE5c ti\u00EAu n\u0103ng l\u01B0\u1EE3ng ph\u1EA3i l\u00E0 s\u1ED1 nguy\u00EAn t\u1EEB 1 \u0111\u1EBFn 10.000 kcal.');
});
