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

test('meal inventory uses selected linked profile for mass kcal; legacy and unresolved energy stay unverified', async () => {
  const { toMealInventoryItem } = await import('./meal-plan.controller.js');
  const { verifyMealPlan } = await import('../services/ai.service.js');
  const food = { id: 'profile', description: 'Trứng gà', food_state: 'raw', base_quantity: 100, base_unit: 'g',
    source: 'TEST', source_id: 'egg', source_version: '1', source_url: 'https://example.test/nutrition', source_locator: 'fixture row', validation_status: 'reference_only',
    requires_inventory_confirmation: true, energy_kcal_per_100g: '150', quality_flags: '' };
  const row = { id: 'item', name: 'trứng', unit: 'g', quantity: 100, food_id: food.id, nutrition_food: food,
    nutrition_proof: { inventory_item_id: 'item', linked_input_name: 'trứng' } };
  const plan = { meals: [{ name: 'Món thử', ingredients: [{ inventoryId: 'item', quantity: 100, unit: 'g' }], steps: ['Nấu.'] }] };
  const selected = toMealInventoryItem(row);
  assert.equal(selected.name, food.description);
  assert.equal(verifyMealPlan(plan, [selected], 2000).totalKcal, 150);
  for (const change of [
    { nutrition_proof: null },
    { nutrition_proof: { inventory_item_id: 'other', linked_input_name: 'trứng' } },
    { nutrition_food: { ...food, quality_flags: 'energy_unit_unresolved' } },
    { nutrition_food: { ...food, quality_flags: 'energy_metadata_unit_erratum_interpreted_not_official' } },
    { nutrition_food: { ...food, source_id: null } },
    { nutrition_food: { ...food, energy_kcal_per_100g: null } },
  ]) {
    const guarded = toMealInventoryItem({ ...row, ...change });
    assert.equal(guarded.energyKcalPer100g, null);
    assert.equal(verifyMealPlan(plan, [guarded], 2000).totalKcal, null);
  }
});
