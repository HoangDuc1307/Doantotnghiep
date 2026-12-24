import assert from 'node:assert/strict';
import test from 'node:test';
import { AiConfigurationError, AiProviderError, buildMealPrompt, generateMealSuggestion, mealBudgetKcal, normalizeMealSlot, verifyMealPlan } from './ai.service.js';

test('buildMealPrompt yêu cầu giữ đúng đơn vị kho và không để AI tự tính kcal', () => {
  const prompt = buildMealPrompt({
    calorieTarget: 2000,
    items: [{ id: 'egg', name: 'Trứng', energyKcalPer100g: 143 }],
  });

  assert.match(prompt.system, /inventoryId/);
  assert.match(prompt.system, /quantity/);
  assert.match(prompt.system, /availableQuantity/);
  assert.match(prompt.system, /đúng đơn vị kho/i);
  assert.match(prompt.user, /Mục tiêu tham khảo/i);
  assert.doesNotMatch(prompt.system, /grams/);
  assert.match(prompt.user, /2000 kcal/);
});

test('verifyMealPlan chỉ tính kcal cho g hoặc kg và giữ inventoryId', () => {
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

test('verifyMealPlan từ chối vượt kho và giữ món chưa xác minh khi đơn vị không quy đổi được', () => {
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

test('verifyMealPlan giữ partial khi đơn vị gia dụng chưa có nguồn xác minh', () => {
  const items = [
    { id: 'egg', name: 'Trứng gà', unit: 'quả', availableQuantity: 4, energyKcalPer100g: 165.6 },
    { id: 'oil', name: 'Dầu ăn', unit: 'thìa canh', availableQuantity: 5, energyKcalPer100g: 900 },
  ];
  const plan = {
    meals: [{
      name: 'Trứng chiên',
      ingredients: [
        { inventoryId: 'egg', quantity: 2, unit: 'quả' },
        { inventoryId: 'oil', quantity: 1, unit: 'thìa canh' },
      ],
      steps: ['Đánh trứng.', 'Chiên với dầu.'],
    }],
  };
  const result = verifyMealPlan(plan, items, 1500);
  assert.equal(result.totalKcal, null);
  assert.equal(result.knownKcal, null);
  assert.equal(result.confidence, 'partial');
  assert.deepEqual(result.unverifiedItems.map((item) => item.id), ['egg', 'oil']);
});

test('verifyMealPlan tách kcal đã biết khi còn nguyên liệu thiếu hồ sơ', () => {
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

test('verifyMealPlan giữ số kcal chính xác trước khi UI làm tròn', () => {
  const result = verifyMealPlan({
    meals: [
      { name: 'Món một', ingredients: [{ inventoryId: 'rice', quantity: 1, unit: 'g' }], steps: ['Nấu.'] },
      { name: 'Món hai', ingredients: [{ inventoryId: 'rice', quantity: 1, unit: 'g' }], steps: ['Nấu.'] },
    ],
  }, [{ id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 2, energyKcalPer100g: 150 }], 2000);

  assert.deepEqual(result.meals.map((meal) => meal.energySnapshot), [1.5, 1.5]);
  assert.equal(result.totalKcal, 3);
});


test('generateMealSuggestion phân loại timeout và retry trước khi báo lỗi', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    const err = new Error('timeout');
    err.name = 'TimeoutError';
    throw err;
  };
  try {
    await assert.rejects(
      () => generateMealSuggestion({
        calorieTarget: 1800,
        items: [{ id: 'egg', name: 'Trứng gà', unit: 'g', availableQuantity: 200, energyKcalPer100g: 155 }],
      }, { apiKey: 'test-key', attempts: 2, timeoutMs: 10, retryDelayMs: 1 }),
      (error) => error instanceof AiProviderError && /phản hồi quá lâu/i.test(error.message),
    );
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateMealSuggestion retry khi provider lỗi 5xx rồi trả kết quả hợp lệ', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) return new Response('busy', { status: 503 });
    return new Response(JSON.stringify({
      model: 'test-model',
      choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Trứng luộc', ingredients: [{ inventoryId: 'egg', quantity: 100, unit: 'g' }], steps: ['Luộc chín.'] }] }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const result = await generateMealSuggestion({
      calorieTarget: 1800,
      items: [{ id: 'egg', name: 'Trứng gà', unit: 'g', availableQuantity: 200, energyKcalPer100g: 155 }],
    }, { apiKey: 'test-key', attempts: 2, timeoutMs: 1000, retryDelayMs: 1 });
    assert.equal(calls, 2);
    assert.equal(result.totalKcal, 155);
    assert.equal(result.model, 'test-model');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateMealSuggestion báo cấu hình thiếu API key', async () => {
  await assert.rejects(
    () => generateMealSuggestion({ calorieTarget: 1800, items: [] }, { apiKey: '', baseUrl: 'https://example.test/v1', model: 'm' }),
    (error) => error instanceof AiConfigurationError && /MOTAPIS_API_KEY/.test(error.message),
  );
});


test('generateMealSuggestion fail-fast với 401 và không retry', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; return new Response('unauthorized', { status: 401 }); };
  try {
    await assert.rejects(
      () => generateMealSuggestion({
        calorieTarget: 1800,
        items: [{ id: 'egg', name: 'Trứng gà', unit: 'g', availableQuantity: 200, energyKcalPer100g: 155 }],
      }, { apiKey: 'test-key', attempts: 2, timeoutMs: 1000, retryDelayMs: 1 }),
      (error) => error instanceof AiProviderError && /cấu hình đúng/i.test(error.message),
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateMealSuggestion chỉ gửi tối đa 20 item và field cần thiết', async () => {
  const originalFetch = globalThis.fetch;
  let body;
  globalThis.fetch = async (_url, init) => {
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({
      model: 'test-model',
      choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Món đơn giản', ingredients: [{ inventoryId: 'i1', quantity: 100, unit: 'g' }], steps: ['Nấu chín.'] }] }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const items = Array.from({ length: 25 }, (_, i) => ({ id: 'i' + (i + 1), name: 'Món ' + (i + 1), unit: 'g', availableQuantity: 100, energyKcalPer100g: 100, foodId: 'secret-internal', extra: 'x' }));
    await generateMealSuggestion({ calorieTarget: 1800, items }, { apiKey: 'test-key', attempts: 1, timeoutMs: 1000 });
    const sentItems = JSON.parse(body.messages[1].content.match(/(\[[\s\S]*\])\s*$/)[1]);
    assert.equal(sentItems.length, 20);
    assert.deepEqual(Object.keys(sentItems[0]).sort(), ['availableQuantity', 'energyKcalPer100g', 'id', 'name', 'unit']);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateMealSuggestion sửa lại JSON sai 1 lần khi lỗi repairable', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response(JSON.stringify({
        model: 'test-model',
        choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Sai', ingredients: [{ inventoryId: 'bad-id', quantity: 100, unit: 'g' }], steps: ['Nấu.'] }] }) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({
      model: 'test-model',
      choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Trứng luộc', ingredients: [{ inventoryId: 'egg', quantity: 100, unit: 'g' }], steps: ['Luộc chín.'] }] }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const result = await generateMealSuggestion({
      calorieTarget: 1800,
      items: [{ id: 'egg', name: 'Trứng gà', unit: 'g', availableQuantity: 200, energyKcalPer100g: 155 }],
    }, { apiKey: 'test-key', attempts: 1, timeoutMs: 1000, retryDelayMs: 1 });
    assert.equal(calls, 2);
    assert.equal(result.meals[0].ingredients[0].inventoryId, 'egg');
    assert.equal(result.totalKcal, 155);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('normalizeMealSlot chỉ chấp nhận bữa chính và chuẩn hóa chữ hoa/khoảng trắng', () => {
  assert.equal(normalizeMealSlot(' breakfast '), 'breakfast');
  assert.equal(normalizeMealSlot('LUNCH'), 'lunch');
  assert.equal(normalizeMealSlot('dinner'), 'dinner');
  assert.equal(normalizeMealSlot('snack'), null);
  assert.equal(normalizeMealSlot('brunch'), null);
  assert.equal(normalizeMealSlot(''), null);
  assert.equal(normalizeMealSlot(null), null);
  assert.equal(normalizeMealSlot(123), null);
});

test('mealBudgetKcal chia ngân sách ngày theo tỷ lệ 30/40/30 cho bữa chính', () => {
  assert.equal(mealBudgetKcal(2000, 'breakfast'), 600);
  assert.equal(mealBudgetKcal(2000, 'lunch'), 800);
  assert.equal(mealBudgetKcal(2000, 'dinner'), 600);
  assert.equal(mealBudgetKcal(1850, 'lunch'), 740);
  assert.equal(mealBudgetKcal(1850, 'breakfast'), 555);
  assert.equal(mealBudgetKcal(2000, 'snack'), null);
  assert.equal(mealBudgetKcal(null, 'lunch'), null);
});

test('buildMealPrompt nêu rõ một bữa cụ thể và ngân sách bữa', () => {
  const prompt = buildMealPrompt({
    calorieTarget: 2000,
    mealSlot: 'lunch',
    budgetKcal: 800,
    items: [{ id: 'egg', name: 'Trứng', unit: 'g', availableQuantity: 200, energyKcalPer100g: 143 }],
  });

  const focus = 'Bạn đang lập một bữa cụ thể: Bữa trưa. Hãy ghép các nguyên liệu có sẵn thành một bữa hoàn chỉnh; số món linh hoạt 1-3 tùy kho, ưu tiên từ 2 món khi kho cho phép; tổng khẩu phần hướng tới ~800 kcal.';
  assert.ok(prompt.system.includes(focus));
  assert.match(prompt.system, /inventoryId/);
  assert.match(prompt.system, /đúng đơn vị kho/i);
  assert.match(prompt.system, /availableQuantity/);
  assert.match(prompt.user, /Bữa trưa/);
  assert.match(prompt.user, /~800 kcal/);
  assert.match(prompt.user, /Mục tiêu tham khảo: 2000 kcal\/ngày/);
});

test('verifyMealPlan gắn cùng mealSlot cho mọi món và tính độ lệch theo ngân sách bữa', () => {
  const items = [{ id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 500, energyKcalPer100g: 150 }];
  const result = verifyMealPlan({
    meals: [
      { name: 'Cơm một', ingredients: [{ inventoryId: 'rice', quantity: 100, unit: 'g' }], steps: ['Nấu.'] },
      { name: 'Cơm hai', ingredients: [{ inventoryId: 'rice', quantity: 100, unit: 'g' }], steps: ['Nấu.'] },
    ],
  }, items, 2000, { mealSlot: 'lunch', budgetKcal: 800 });

  assert.equal(result.mealSlot, 'lunch');
  assert.equal(result.budgetKcal, 800);
  assert.equal(result.targetKcal, 2000);
  assert.equal(result.totalKcal, 300);
  assert.equal(result.differenceKcal, 500);
  assert.deepEqual(result.meals.map((meal) => meal.mealSlot), ['lunch', 'lunch']);
});

test('verifyMealPlan mặc định budgetKcal bằng calorieTarget khi gọi chữ ký 3 tham số cũ', () => {
  const items = [{ id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 500, energyKcalPer100g: 150 }];
  const result = verifyMealPlan({
    meals: [{ name: 'Cơm', ingredients: [{ inventoryId: 'rice', quantity: 100, unit: 'g' }], steps: ['Nấu.'] }],
  }, items, 2000);

  assert.equal(result.budgetKcal, 2000);
  assert.equal(result.targetKcal, 2000);
  assert.equal(result.totalKcal, 150);
  assert.equal(result.differenceKcal, 1850);
});

test('generateMealSuggestion gửi bữa và ngân sách vào prompt, verify và prompt sửa lỗi', async () => {
  const originalFetch = globalThis.fetch;
  const bodies = [];
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls += 1;
    bodies.push(JSON.parse(init.body));
    if (calls === 1) {
      return new Response(JSON.stringify({
        model: 'test-model',
        choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Sai', ingredients: [{ inventoryId: 'bad-id', quantity: 100, unit: 'g' }], steps: ['Nấu.'] }] }) } }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({
      model: 'test-model',
      choices: [{ message: { content: JSON.stringify({ meals: [{ name: 'Trứng luộc', ingredients: [{ inventoryId: 'egg', quantity: 100, unit: 'g' }], steps: ['Luộc chín.'] }] }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const result = await generateMealSuggestion({
      calorieTarget: 1800,
      mealSlot: 'breakfast',
      budgetKcal: 540,
      items: [{ id: 'egg', name: 'Trứng gà', unit: 'g', availableQuantity: 200, energyKcalPer100g: 155 }],
    }, { apiKey: 'test-key', attempts: 1, timeoutMs: 1000, retryDelayMs: 1 });

    assert.equal(calls, 2);
    for (const body of bodies) {
      const system = body.messages[0].content;
      assert.match(system, /Bạn đang lập một bữa cụ thể: Bữa sáng/);
      assert.match(system, /~540 kcal/);
    }
    assert.equal(result.mealSlot, 'breakfast');
    assert.equal(result.budgetKcal, 540);
    assert.equal(result.targetKcal, 1800);
    assert.equal(result.meals[0].mealSlot, 'breakfast');
    assert.equal(result.totalKcal, 155);
    assert.equal(result.differenceKcal, 385);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateMealSuggestion rejects an empty inventory before contacting AI', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls += 1; throw Error('unexpected fetch'); });
  await assert.rejects(() => generateMealSuggestion({ items: [], calorieTarget: 1800 }, { apiKey: 'test-key' }),
    (error) => error instanceof AiProviderError && error.code === 'AI_NO_VERIFIABLE_ITEMS');
  assert.equal(calls, 0);
});

test('generateMealSuggestion allows recipes without verified energy and never supplies a zero snapshot', async (t) => {
  const items = [{ id: 'banana', name: 'Chuối', unit: 'quả', availableQuantity: 2, energyKcalPer100g: null }];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(JSON.parse(options.body).messages[1].content, /banana/);
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ meals: [{
      name: 'Chuối', ingredients: [{ inventoryId: 'banana', quantity: 1, unit: 'quả' }], steps: ['Bóc vỏ.'],
    }] }) } }] }));
  });
  const result = await generateMealSuggestion({ items, calorieTarget: 1800 }, { apiKey: 'test-key', attempts: 1 });
  assert.equal(result.totalKcal, null);
  assert.equal(result.knownKcal, null);
  assert.equal(result.differenceKcal, null);
  assert.equal(result.confidence, 'partial');
  assert.equal(result.meals[0].energySnapshot, null);
});

test('generateMealSuggestion retains known kcal through repair with unknown ingredients', async (t) => {
  const items = [
    { id: 'rice', name: 'Gạo', unit: 'g', availableQuantity: 200, energyKcalPer100g: 150 },
    { id: 'unknown', name: 'Món chưa rõ', unit: 'g', availableQuantity: 100, energyKcalPer100g: null },
  ];
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(JSON.parse(options.body).messages[1].content, /unknown/);
    calls += 1;
    const content = calls === 1 ? '{}' : JSON.stringify({ meals: [{ name: 'Món thử', ingredients: [
      { inventoryId: 'rice', quantity: 100, unit: 'g' }, { inventoryId: 'unknown', quantity: 100, unit: 'g' },
    ], steps: ['Nấu.'] }] });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }));
  });
  const result = await generateMealSuggestion({ items, calorieTarget: 1800 }, { apiKey: 'test-key', attempts: 1 });
  assert.equal(calls, 2);
  assert.equal(result.totalKcal, null);
  assert.equal(result.knownKcal, 150);
  assert.equal(result.differenceKcal, null);
  assert.equal(result.meals[0].energySnapshot, null);
  assert.equal(result.meals[0].ingredients[1].kcal, null);
});
