import assert from 'node:assert/strict';
import test from 'node:test';

process.env.DATABASE_URL ??= 'postgres://test:test@127.0.0.1:5432/test';
const { readDailyCalorieTarget, resolveMealPlanSlot } = await import('./meal-plan.controller.js');

test('readDailyCalorieTarget ưu tiên nutrition_profiles.target_kcal rồi fallback users.daily_calorie_target', async () => {
  const calls = [];
  const db = {
    async query(sql, params) {
      calls.push({ sql, params });
      return { rows: [{ daily_calorie_target: 2100 }] };
    },
  };

  const value = await readDailyCalorieTarget(db, 'user-1');

  assert.equal(value, 2100);
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /COALESCE\(p\.target_kcal, u\.daily_calorie_target\)/);
  assert.match(calls[0].sql, /LEFT JOIN nutrition_profiles p ON p\.user_id = u\.id/);
  assert.deepEqual(calls[0].params, ['user-1']);
});

test('readDailyCalorieTarget trả null khi không có mục tiêu hợp lệ', async () => {
  const db = { async query() { return { rows: [{ daily_calorie_target: null }] }; } };
  assert.equal(await readDailyCalorieTarget(db, 'user-1'), null);
});

test('readDailyCalorieTarget trả null khi user không tồn tại', async () => {
  const db = { async query() { return { rows: [] }; } };
  assert.equal(await readDailyCalorieTarget(db, 'missing'), null);
});

test('resolveMealPlanSlot ưu tiên meal_slot top-level và nhận mealSlot của món đầu làm nguồn', () => {
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'lunch' }, { mealSlot: 'lunch' }], undefined), 'lunch');
  assert.equal(resolveMealPlanSlot([{}, {}], 'dinner'), 'dinner');
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'breakfast' }], 'breakfast'), 'breakfast');
  assert.equal(resolveMealPlanSlot([{ meal_slot: 'breakfast' }], undefined), 'breakfast');
  assert.equal(resolveMealPlanSlot([{ mealSlot: ' Lunch ' }], undefined), 'lunch');
});

test('resolveMealPlanSlot từ chối thiếu bữa, bữa phụ hoặc các món khác bữa nhau', () => {
  assert.equal(resolveMealPlanSlot([{}, {}], undefined), null);
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'snack' }], undefined), null);
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'lunch' }], 'dinner'), null);
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'lunch' }, { mealSlot: 'dinner' }], undefined), null);
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'lunch' }, { mealSlot: 'lunch' }], 'brunch'), null);
  assert.equal(resolveMealPlanSlot([{ mealSlot: 'lunch' }], ''), null);
});
