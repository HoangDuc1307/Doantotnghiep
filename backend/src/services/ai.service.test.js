import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMealPrompt, verifyMealPlan } from './ai.service.js';

test('buildMealPrompt requires the exact inventory unit and leaves calorie math to the server', () => {
  const prompt = buildMealPrompt({
    calorieTarget: 2000,
    items: [{ id: 'egg', name: 'Trứng', energyKcalPer100g: 143 }],
  });

  assert.match(prompt.system, /inventoryId/);
  assert.match(prompt.system, /quantity/);
  assert.match(prompt.system, /availableQuantity/);
  assert.match(prompt.system, /đúng đơn vị kho/i);
  assert.match(prompt.system, /không cần đạt chính xác/i);
  assert.doesNotMatch(prompt.system, /grams/);
  assert.match(prompt.user, /2000 kcal/);
});

test('verifyMealPlan calculates kcal only for g or kg inventory and retains inventory identifiers', () => {
  const items = [{ id: 'pork', name: 'Thịt lợn', unit: 'g', availableQuantity: 200, energyKcalPer100g: 109 }];
  const result = verifyMealPlan({ meals: [{ name: 'Thịt luộc', ingredients: [{ inventoryId: 'pork', quantity: 150, unit: 'g' }], steps: ['Luộc chín.'] }] }, items, 2000);
  assert.equal(result.totalKcal, 163.5);
  assert.equal(result.confidence, 'estimated');
  assert.equal(result.meals[0].ingredients[0].inventoryId, 'pork');
  const kilogramResult = verifyMealPlan(
    { meals: [{ name: 'Thịt kho', ingredients: [{ inventoryId: 'beef', quantity: 0.2, unit: 'kg' }], steps: ['Kho chín.'] }] },
    [{ id: 'beef', name: 'Thịt bò', unit: 'kg', availableQuantity: 1, energyKcalPer100g: 109 }],
    2000,
  );
  assert.equal(kilogramResult.totalKcal, 218);
});

test('verifyMealPlan rejects exceeding stock and keeps unmapped unit inventory partial', () => {
  const grams = [{ id: 'pork', name: 'Thịt lợn', unit: 'g', availableQuantity: 200, energyKcalPer100g: 109 }];
  assert.throws(() => verifyMealPlan({ meals: [{ name: 'Sai', ingredients: [{ inventoryId: 'pork', quantity: 201, unit: 'g' }], steps: ['Nấu.'] }] }, grams, 2000));
  assert.throws(() => verifyMealPlan({ meals: [{ name: 'Sai đơn vị', ingredients: [{ inventoryId: 'pork', quantity: 1, unit: 'kg' }], steps: ['Nấu.'] }] }, grams, 2000));
  const partial = verifyMealPlan(
    { meals: [{ name: 'Bánh', ingredients: [{ inventoryId: 'snack', quantity: 1, unit: 'gói' }], steps: ['Mở ăn.'] }] },
    [{ id: 'snack', name: 'Bánh quy', unit: 'gói', availableQuantity: 2, energyKcalPer100g: 143 }],
    2000,
  );
  assert.equal(partial.totalKcal, null);
  assert.equal(partial.knownKcal, null);
  assert.deepEqual(partial.unverifiedItems, [{ id: 'snack', name: 'Bánh quy' }]);
});

test('verifyMealPlan converts household units (quả, bát, thìa) to grams and calculates verified kcal', () => {
  const items = [
    { id: 'egg', name: 'Trứng gà', unit: 'quả', availableQuantity: 4, energyKcalPer100g: 165.6 },
    { id: 'oil', name: 'Dầu ăn', unit: 'thìa canh', availableQuantity: 5, energyKcalPer100g: 900 },
  ];
  const plan = {
    meals: [{
      name: 'Trứng chiên',
      ingredients: [
        { inventoryId: 'egg', quantity: 2, unit: 'quả' }, // 2 quả = 100g -> 165.6 kcal
        { inventoryId: 'oil', quantity: 1, unit: 'thìa canh' }, // 1 thìa canh = 10g -> 90 kcal
      ],
      steps: ['Đánh trứng.', 'Chiên với dầu.'],
    }],
  };
  const result = verifyMealPlan(plan, items, 1500);
  assert.equal(result.totalKcal, 255.6);
  assert.equal(result.confidence, 'estimated');
  assert.equal(result.unverifiedItems.length, 0);
});

test('verifyMealPlan keeps known kcal separate when 300 g pork belly has no verified profile', () => {
  const result = verifyMealPlan({ meals: [{
    name: 'Thịt và cơm',
    ingredients: [
      { inventoryId: 'rice', quantity: 100, unit: 'g' },
      { inventoryId: 'belly', quantity: 300, unit: 'g' },
    ],
    steps: ['Nấu chín.'],
  }] }, [
    { id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 100, energyKcalPer100g: 150 },
    { id: 'belly', name: 'Thịt ba chỉ', unit: 'g', availableQuantity: 300, energyKcalPer100g: null },
  ], 2000);

  assert.equal(result.totalKcal, null);
  assert.equal(result.knownKcal, 150);
  assert.equal(result.differenceKcal, null);
  assert.deepEqual(result.unverifiedItems, [{ id: 'belly', name: 'Thịt ba chỉ' }]);
});

test('verifyMealPlan keeps kcal snapshots precise before the UI rounds them', () => {
  const result = verifyMealPlan({
    meals: [
      { name: 'Món một', ingredients: [{ inventoryId: 'rice', quantity: 1, unit: 'g' }], steps: ['Nấu.'] },
      { name: 'Món hai', ingredients: [{ inventoryId: 'rice', quantity: 1, unit: 'g' }], steps: ['Nấu.'] },
    ],
  }, [{ id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 2, energyKcalPer100g: 150 }], 2000);

  assert.deepEqual(result.meals.map((meal) => meal.energySnapshot), [1.5, 1.5]);
  assert.equal(result.totalKcal, 3);
});
