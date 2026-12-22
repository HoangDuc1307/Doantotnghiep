import { convertToGrams } from './nutrition-engine.service.js';

const DEFAULT_BASE_URL = 'https://motapis.com/v1';
const DEFAULT_MODEL = 'gpt-6-sol';
const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_ATTEMPTS = 1;
const DEFAULT_RETRY_DELAY_MS = 300;
const MAX_PROMPT_ITEMS = 20;
export const MEAL_SLOT_BUDGET_RATIOS = Object.freeze({ breakfast: 0.3, lunch: 0.4, dinner: 0.3 });
const MEAL_SLOT_LABELS = Object.freeze({ breakfast: 'Bữa sáng', lunch: 'Bữa trưa', dinner: 'Bữa tối', snack: 'Bữa phụ' });
const DEFAULT_MEAL_LABEL = 'Bữa ăn';

export function normalizeMealSlot(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return Object.hasOwn(MEAL_SLOT_BUDGET_RATIOS, normalized) ? normalized : null;
}

export function mealBudgetKcal(calorieTarget, mealSlot) {
  const slot = normalizeMealSlot(mealSlot);
  const target = Number(calorieTarget);
  if (!slot || !Number.isFinite(target) || target <= 0) return null;
  return Math.round(target * MEAL_SLOT_BUDGET_RATIOS[slot]);
}

function mealSlotLabel(mealSlot) {
  return MEAL_SLOT_LABELS[normalizeMealSlot(mealSlot)] || DEFAULT_MEAL_LABEL;
}

function resolveMealBudget(budgetKcal, calorieTarget) {
  const budget = Number(budgetKcal);
  return Number.isFinite(budget) && budget > 0 ? budget : calorieTarget;
}

function mealFocusInstruction(mealSlot, budgetKcal) {
  return `Bạn đang lập một bữa cụ thể: ${mealSlotLabel(mealSlot)}. Hãy ghép các nguyên liệu có sẵn thành một bữa hoàn chỉnh; số món linh hoạt 1-3 tùy kho, ưu tiên từ 2 món khi kho cho phép; tổng khẩu phần hướng tới ~${budgetKcal} kcal.`;
}

export class AiConfigurationError extends Error {
  constructor(message) { super(message); this.name = 'AiConfigurationError'; }
}
export class AiProviderError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'AiProviderError';
    this.code = options.code || 'AI_PROVIDER_ERROR';
    this.repairable = options.repairable === true;
  }
}

function readPositiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function aiConfig() {
  return {
    baseUrl: (process.env.MOTAPIS_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    model: process.env.MOTAPIS_MODEL || DEFAULT_MODEL,
    apiKey: process.env.MOTAPIS_API_KEY,
    timeoutMs: readPositiveInt(process.env.AI_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
    attempts: readPositiveInt(process.env.AI_RETRY_COUNT, DEFAULT_ATTEMPTS),
    retryDelayMs: readPositiveInt(process.env.AI_RETRY_DELAY_MS, DEFAULT_RETRY_DELAY_MS),
  };
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error) {
  return error?.name === 'TimeoutError' || error?.name === 'AbortError';
}

function logAiFailure(meta) {
  console.warn('[ai.suggest] provider call failed', meta);
}

function canVerifyKcal(item) {
  return item?.energyKcalPer100g !== null && item?.energyKcalPer100g !== undefined
    && gramsFor(item, 1) !== null;
}

function normalizeSuggestionItems(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && Number(item.availableQuantity) > 0)
    .sort((a, b) => {
      const aReady = canVerifyKcal(a) ? 1 : 0;
      const bReady = canVerifyKcal(b) ? 1 : 0;
      if (bReady !== aReady) return bReady - aReady;
      const aEnergy = a.energyKcalPer100g !== null && a.energyKcalPer100g !== undefined ? 1 : 0;
      const bEnergy = b.energyKcalPer100g !== null && b.energyKcalPer100g !== undefined ? 1 : 0;
      return bEnergy - aEnergy;
    })
    .slice(0, MAX_PROMPT_ITEMS)
    .map((item) => ({
      id: item.id,
      name: item.name,
      unit: item.unit,
      availableQuantity: item.availableQuantity,
      energyKcalPer100g: item.energyKcalPer100g ?? null,
    }));
}

export function getVerifiableSuggestionItems(items) {
  return normalizeSuggestionItems(items).filter(canVerifyKcal);
}

export function buildMealPrompt({ items, calorieTarget, mealSlot, budgetKcal }) {
  const safeItems = normalizeSuggestionItems(items);
  const label = mealSlotLabel(mealSlot);
  const budget = resolveMealBudget(budgetKcal, calorieTarget);
  return {
    system: `Bạn là trợ lý nấu ăn thực tế. Chỉ trả về JSON hợp lệ, không markdown, không giải thích.
${mealFocusInstruction(mealSlot, budget)}
Schema: {"meals":[{"name":"string","ingredients":[{"inventoryId":"uuid từ kho","quantity":number,"unit":"đúng đơn vị kho"}],"steps":["string"]}]}
Quy tắc bắt buộc:
- Chỉ dùng nguyên liệu có trong danh sách kho được cung cấp.
- inventoryId phải COPY y nguyên từ field id của kho; không tự tạo id.
- unit phải GIỐNG HỆT field unit của kho; không đổi đơn vị, không đổi tên.
- quantity là số dương, <= availableQuantity; tổng quantity của cùng một inventoryId qua tất cả món <= availableQuantity.
- Tạo 1 đến 3 món, mỗi món tối đa 4 nguyên liệu và tối đa 3 bước.
- Ưu tiên nguyên liệu có energyKcalPer100g khác null để bữa ăn có căn cứ năng lượng; nếu thiếu thì vẫn có thể dùng nhưng phải giữ đúng dữ liệu kho.
- Không tính/không ghi kcal. Không bịa nguyên liệu ngoài kho.
- Nếu kho ít, gộp món đơn giản. Tiếng Việt ngắn gọn.`,
    user: `Bữa cần lập: ${label} (~${budget} kcal).\nMục tiêu tham khảo: ${calorieTarget} kcal/ngày. Hãy gợi ý món chỉ từ kho sau (JSON):\n${JSON.stringify(safeItems)}`,
  };
}

function parseJson(content) {
  const match = typeof content === 'string' ? content.trim().match(/^\`\`\`(?:json)?\s*([\s\S]*?)\s*\`\`\`$/i) : null;
  try {
    return JSON.parse(match ? match[1] : content);
  } catch {
    throw new AiProviderError('Dịch vụ AI không trả về thực đơn đúng cấu trúc. Vui lòng thử lại.', {
      code: 'AI_BAD_JSON',
      repairable: true,
    });
  }
}

export function verifyMealPlan(plan, items, calorieTarget, options = {}) {
  if (!Array.isArray(plan?.meals) || plan.meals.length === 0 || plan.meals.length > 4) {
    throw new AiProviderError('Dịch vụ AI không trả về thực đơn hợp lệ.', { code: 'AI_BAD_SHAPE', repairable: true });
  }
  const mealSlot = options?.mealSlot;
  const budgetKcal = resolveMealBudget(options?.budgetKcal, calorieTarget);
  const available = new Map(items.map((item) => [item.id, item]));
  const requiredQuantities = new Map();
  let caloriesComplete = true;
  let knownEnergyIngredientCount = 0;
  const unverifiedItems = new Map();
  const meals = plan.meals.map((meal) => {
    if (typeof meal?.name !== 'string' || !meal.name.trim() || !Array.isArray(meal.ingredients) || !Array.isArray(meal.steps)) {
      throw new AiProviderError('Dịch vụ AI trả về món ăn thiếu dữ liệu.', { code: 'AI_BAD_MEAL', repairable: true });
    }
    let mealKcal = 0;
    const ingredients = meal.ingredients.map((ingredient) => {
      const item = available.get(ingredient?.inventoryId);
      const quantity = Number(ingredient?.quantity);
      const unit = typeof ingredient?.unit === 'string' ? ingredient.unit.trim() : '';
      if (!item || !Number.isFinite(quantity) || quantity <= 0 || quantity > 99999999 || !unit || normalizeUnit(unit) !== normalizeUnit(item.unit)) {
        throw new AiProviderError('Dịch vụ AI dùng nguyên liệu không hợp lệ.', { code: 'AI_INVALID_INGREDIENT', repairable: true });
      }
      const requiredQuantity = (requiredQuantities.get(item.id) || 0) + quantity;
      if (requiredQuantity > item.availableQuantity) {
        throw new AiProviderError(`Thực đơn dùng vượt số lượng ${item.name} đang có trong kho.`, { code: 'AI_OVER_QUANTITY', repairable: true });
      }
      requiredQuantities.set(item.id, requiredQuantity);

      let kcal = null;
      const grams = gramsFor(item, quantity);
      if (item.energyKcalPer100g !== null && grams !== null) {
        kcal = item.energyKcalPer100g * grams / 100;
        mealKcal += kcal;
        knownEnergyIngredientCount += 1;
      } else {
        caloriesComplete = false;
        unverifiedItems.set(item.id, { id: item.id, name: item.name });
      }
      return { inventoryId: item.id, name: item.name, quantity, unit: item.unit, kcal };
    });
    const steps = meal.steps.filter((step) => typeof step === 'string' && step.trim()).slice(0, 6);
    if (!ingredients.length || !steps.length) {
      throw new AiProviderError('Dịch vụ AI trả về cách nấu không hợp lệ.', { code: 'AI_BAD_STEPS', repairable: true });
    }
    return { name: meal.name.trim().slice(0, 120), mealSlot, ingredients, steps, energySnapshot: storedKcal(mealKcal) };
  });
  const knownKcal = storedKcal(meals.reduce((sum, meal) => sum + meal.energySnapshot, 0));
  const totalKcal = caloriesComplete ? knownKcal : null;
  const suggestion = meals.map((meal) => `${meal.name}\nNguyên liệu: ${meal.ingredients.map((item) => `${item.name} ${item.quantity} ${item.unit}`).join(', ')}\nCách nấu: ${meal.steps.map((step, index) => `${index + 1}. ${step}`).join(' ')}`).join('\n\n');
  return { suggestion, meals, totalKcal, knownKcal: caloriesComplete || knownEnergyIngredientCount === 0 ? null : knownKcal, targetKcal: calorieTarget, budgetKcal, mealSlot, differenceKcal: totalKcal === null ? null : Math.abs(totalKcal - budgetKcal), unverifiedItems: [...unverifiedItems.values()], confidence: caloriesComplete ? 'estimated' : 'partial' };
}

function storedKcal(value) {
  return Math.round((value + Number.EPSILON) * 10_000) / 10_000;
}

function normalizeUnit(unit) {
  return unit.trim().normalize('NFC').toLocaleLowerCase('vi');
}

function gramsFor(item, quantity) {
  return convertToGrams(item.name, item.unit, quantity);
}

function providerErrorForStatus(status) {
  if (status === 401 || status === 403) return new AiProviderError('Dịch vụ AI chưa được cấu hình đúng. Vui lòng kiểm tra lại kết nối.', { code: 'AI_AUTH' });
  if (status === 429) return new AiProviderError('Dịch vụ AI đang bận. Vui lòng thử lại sau ít phút.', { code: 'AI_BUSY' });
  if (status >= 500) return new AiProviderError('Dịch vụ AI hiện chưa thể tạo gợi ý. Vui lòng thử lại sau.', { code: 'AI_UPSTREAM_5XX' });
  return new AiProviderError('Dịch vụ AI hiện chưa thể tạo gợi ý. Vui lòng thử lại sau.', { code: 'AI_UPSTREAM_4XX' });
}

function buildRepairPrompt({ items, calorieTarget, previousContent, validationError, mealSlot, budgetKcal }) {
  const safeItems = normalizeSuggestionItems(items);
  const clipped = typeof previousContent === 'string' ? previousContent.slice(0, 1200) : '';
  const label = mealSlotLabel(mealSlot);
  const budget = resolveMealBudget(budgetKcal, calorieTarget);
  return {
    system: `Bạn sửa JSON thực đơn để hợp lệ. Chỉ trả về JSON hợp lệ, không markdown.
${mealFocusInstruction(mealSlot, budget)}
Schema: {"meals":[{"name":"string","ingredients":[{"inventoryId":"uuid từ kho","quantity":number,"unit":"đúng đơn vị kho"}],"steps":["string"]}]}
Chỉ dùng id/unit có trong kho. inventoryId copy y nguyên. unit giống hệt kho. quantity > 0 và <= availableQuantity. Tổng quantity cùng inventoryId không vượt availableQuantity. 1-3 món, mỗi món tối đa 4 nguyên liệu, tối đa 3 bước. Không tính/không ghi kcal. Tiếng Việt ngắn gọn.`,
    user: `Lỗi cần sửa: ${validationError}\nKho hợp lệ (JSON): ${JSON.stringify(safeItems)}\nBữa cần lập: ${label} (~${budget} kcal).\nMục tiêu tham khảo: ${calorieTarget} kcal/ngày.\nJSON cũ cần sửa:\n${clipped}`,
  };
}

async function requestCompletion({ config, prompt }) {
  const attempts = Math.max(1, config.attempts);
  let response;
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const startedAt = Date.now();
    try {
      response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user },
          ],
          response_format: { type: 'json_object' },
          temperature: 0,
          max_tokens: 350,
        }),
        signal: AbortSignal.timeout(config.timeoutMs),
      });

      if (response.ok) break;

      const retryableStatus = response.status >= 500 || response.status === 429;
      logAiFailure({ attempt, attempts, status: response.status, durationMs: Date.now() - startedAt, model: config.model });
      if (retryableStatus && attempt < attempts) {
        await wait(config.retryDelayMs * attempt);
        continue;
      }

      throw providerErrorForStatus(response.status);
    } catch (error) {
      if (error instanceof AiProviderError || error instanceof AiConfigurationError) throw error;
      lastError = error;
      const timeout = isTimeoutError(error);
      logAiFailure({ attempt, attempts, timeout, errorName: error?.name, durationMs: Date.now() - startedAt, model: config.model });
      if (attempt < attempts) {
        await wait(config.retryDelayMs * attempt);
        continue;
      }
      if (timeout) throw new AiProviderError('Dịch vụ AI phản hồi quá lâu. Vui lòng thử lại sau ít phút.', { code: 'AI_TIMEOUT' });
      throw new AiProviderError('Không thể kết nối dịch vụ AI lúc này. Vui lòng thử lại sau.', { code: 'AI_NETWORK' });
    }
  }

  if (!response?.ok) {
    if (isTimeoutError(lastError)) throw new AiProviderError('Dịch vụ AI phản hồi quá lâu. Vui lòng thử lại sau ít phút.', { code: 'AI_TIMEOUT' });
    throw new AiProviderError('Dịch vụ AI hiện chưa thể tạo gợi ý. Vui lòng thử lại sau.', { code: 'AI_UPSTREAM' });
  }

  let result;
  try { result = await response.json(); } catch { throw new AiProviderError('Dịch vụ AI trả về phản hồi không hợp lệ.', { code: 'AI_BAD_RESPONSE', repairable: true }); }
  const content = typeof result.choices?.[0]?.message?.content === 'string' ? result.choices[0].message.content : '';
  if (!content) throw new AiProviderError('Dịch vụ AI trả về gợi ý không hợp lệ.', { code: 'AI_EMPTY', repairable: true });
  return { content, model: result.model || config.model };
}

async function parseAndVerify(content, input) {
  const plan = parseJson(content);
  if (input.enrichPlan) await input.enrichPlan(plan);
  return verifyMealPlan(plan, input.items, input.calorieTarget, {
    mealSlot: input.mealSlot,
    budgetKcal: input.budgetKcal,
  });
}

export async function generateMealSuggestion(input, options = {}) {
  const config = { ...aiConfig(), ...options };
  if (!config.apiKey) throw new AiConfigurationError('Chưa cấu hình MOTAPIS_API_KEY trên máy chủ.');

  const verifiableItems = getVerifiableSuggestionItems(input.items);
  if (!verifiableItems.length) {
    throw new AiProviderError('Chưa có nguyên liệu nào trong kho đủ dữ liệu để tạo gợi ý có thể lưu (cần món có dữ liệu năng lượng và đơn vị quy đổi được g/kg). Hãy kiểm tra lại đơn vị hoặc tra cứu hồ sơ dinh dưỡng.', { code: 'AI_NO_VERIFIABLE_ITEMS' });
  }

  // Verify only against verifiable items so AI cannot pick an existing-but-unverifiable item (would be unsavable under rule 1).
  const verifyInput = { ...input, items: verifiableItems };
  const prompt = buildMealPrompt({ ...input, items: verifiableItems });
  const first = await requestCompletion({ config, prompt });

  try {
    return { ...(await parseAndVerify(first.content, verifyInput)), model: first.model };
  } catch (error) {
    const repairable = error instanceof AiProviderError && error.repairable === true;
    if (!repairable) throw error;

    console.warn('[ai.suggest] repairing invalid AI output', { code: error.code, model: first.model });
    const repairPrompt = buildRepairPrompt({
      items: verifiableItems,
      calorieTarget: input.calorieTarget,
      previousContent: first.content,
      validationError: error.message,
      mealSlot: input.mealSlot,
      budgetKcal: input.budgetKcal,
    });
    const repaired = await requestCompletion({ config, prompt: repairPrompt });
    try {
      return { ...(await parseAndVerify(repaired.content, verifyInput)), model: repaired.model || first.model };
    } catch (repairError) {
      if (repairError instanceof AiProviderError && repairError.repairable) {
        throw new AiProviderError('AI chưa tạo được thực đơn đúng dữ liệu kho. Vui lòng bấm tạo lại.', { code: repairError.code || 'AI_REPAIR_FAILED' });
      }
      throw repairError;
    }
  }
}
