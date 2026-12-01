import { confirmNutritionMatch, resolveNutrition } from '../services/nutrition/nutrition-lookup.service.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const barcodePattern = /^\d{8,14}$/;

export function validateResolveInput(body) {
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  const rawFoodState = typeof body?.food_state === 'string' ? body.food_state.trim() : '';
  const foodState = rawFoodState || null;
  const barcode = typeof body?.barcode === 'string' ? body.barcode.trim() || null : null;

  if (barcode !== null && !barcodePattern.test(barcode)) return { error: 'Mã vạch không hợp lệ.' };
  if (foodState && foodState.length > 60) return { error: 'Trạng thái thực phẩm không hợp lệ.' };

  const hasValidQuery = query.length >= 2 && query.length <= 120;
  const hasValidBarcode = barcode !== null;
  if (!hasValidQuery && !hasValidBarcode) {
    if (query.length > 0) return { error: 'Tên thực phẩm phải có từ 2 đến 120 ký tự.' };
    return { error: 'Cần cung cấp tên thực phẩm (từ 2 đến 120 ký tự) hoặc mã vạch hợp lệ.' };
  }

  return {
    value: {
      query: hasValidQuery ? query : '',
      foodState,
      barcode,
      allowExternal: body?.allow_external === true,
    },
  };
}

export async function resolve(request, response, next) {
  const validation = validateResolveInput(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });
  const { query, foodState, barcode, allowExternal } = validation.value;
  try {
    response.json(await resolveNutrition({ userId: request.user.id, query, foodState, barcode, allowExternal }));
  } catch (error) { next(error); }
}

export async function confirm(request, response, next) {
  const outcomeId = request.body?.outcome_id;
  const foodId = request.body?.food_id;
  if (!uuidPattern.test(outcomeId || '') || !uuidPattern.test(foodId || '')) return response.status(400).json({ message: 'Mã kết quả tra cứu không hợp lệ.' });
  try {
    const food = await confirmNutritionMatch({ userId: request.user.id, outcomeId, foodId });
    if (food === null) return response.status(404).json({ message: 'Kết quả tra cứu không tồn tại.' });
    if (food === false) return response.status(400).json({ message: 'Thực phẩm không thuộc kết quả tra cứu.' });
    response.json(food);
  } catch (error) { next(error); }
}
