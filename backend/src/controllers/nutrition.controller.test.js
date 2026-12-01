import 'dotenv/config';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateResolveInput } from './nutrition.controller.js';

test('(a) chỉ barcode hợp lệ (8–14 chữ số), không cần query → không lỗi', () => {
  for (const barcode of ['12345678', '8934563142257', '12345678901234']) {
    const result = validateResolveInput({ barcode });
    assert.equal(result.error, undefined);
    assert.equal(result.value.barcode, barcode);
    assert.equal(result.value.query, '');
  }
});

test('(b) thiếu cả query lẫn barcode → lỗi tiếng Việt rõ ràng', () => {
  const bodies = [{}, { query: '' }, { query: '   ' }, { barcode: '' }, { query: '', barcode: '   ' }, null, undefined];
  for (const body of bodies) {
    const result = validateResolveInput(body);
    assert.equal(typeof result.error, 'string');
    assert.ok(result.error.length > 0);
    assert.equal(result.value, undefined);
  }
});

test('(c) barcode sai định dạng → lỗi, kể cả khi query hợp lệ', () => {
  const invalidBarcodes = ['1234567', '123456789012345', 'abcdefgh', '1234567a', '893 4563 142257', '893.4563142257', '+8934563142257', '8934563142257x', '8934563142257\nx'];
  for (const barcode of invalidBarcodes) {
    const result = validateResolveInput({ barcode });
    assert.equal(typeof result.error, 'string', `barcode "${barcode}" phải lỗi`);
    assert.equal(result.value, undefined);
  }
  assert.ok(validateResolveInput({ query: 'phở bò', barcode: '1234567' }).error);
});

test('(d) query hợp lệ (2–120 ký tự) → không lỗi', () => {
  const result = validateResolveInput({ query: '  phở bò  ' });
  assert.equal(result.error, undefined);
  assert.equal(result.value.query, 'phở bò');
  assert.equal(validateResolveInput({ query: 'ab' }).error, undefined);
  assert.equal(validateResolveInput({ query: 'x'.repeat(120) }).error, undefined);
});

test('query không hợp lệ khi không có barcode hợp lệ → lỗi; có barcode hợp lệ → không lỗi', () => {
  assert.ok(validateResolveInput({ query: 'a' }).error);
  assert.ok(validateResolveInput({ query: 'x'.repeat(121) }).error);
  assert.equal(validateResolveInput({ query: 'a', barcode: '8934563142257' }).error, undefined);
});

test('food_state vẫn giới hạn 60 ký tự, chuỗi rỗng → null', () => {
  assert.equal(validateResolveInput({ query: 'phở bò', food_state: 'x'.repeat(60) }).error, undefined);
  assert.ok(validateResolveInput({ query: 'phở bò', food_state: 'x'.repeat(61) }).error);
  assert.ok(validateResolveInput({ barcode: '8934563142257', food_state: 'x'.repeat(61) }).error);
  assert.equal(validateResolveInput({ query: 'phở bò', food_state: '   ' }).value.foodState, null);
  assert.equal(validateResolveInput({ query: 'phở bò', food_state: ' sống ' }).value.foodState, 'sống');
});

test('barcode được trim; value giữ foodState và allowExternal để controller truyền service', () => {
  const result = validateResolveInput({ barcode: ' 8934563142257 ', allow_external: true });
  assert.equal(result.error, undefined);
  assert.equal(result.value.barcode, '8934563142257');
  assert.equal(result.value.allowExternal, true);
  assert.equal(validateResolveInput({ query: 'phở bò' }).value.allowExternal, false);
});
