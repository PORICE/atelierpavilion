import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRfqUnlockFee, createDefaultPlatformConfig } from '../src/utils/monetization.ts';

const config = createDefaultPlatformConfig();

test('RFQ unlock fee applies the 0.5% formula with KES 50–3,000 bounds', () => {
  const min = calculateRfqUnlockFee({ declaredBudgetKes: 1_000 }, config);
  assert.equal(min.feeKes, 50);

  const exact = calculateRfqUnlockFee({ declaredBudgetKes: 10_000 }, config);
  assert.equal(exact.feeKes, 50);

  const proportional = calculateRfqUnlockFee({ declaredBudgetKes: 200_000 }, config);
  assert.equal(proportional.feeKes, 1_000);

  const capped = calculateRfqUnlockFee({ declaredBudgetKes: 1_000_000 }, config);
  assert.equal(capped.feeKes, 3_000);
});

test('RFQ budget range uses the midpoint when no declared budget is supplied', () => {
  const result = calculateRfqUnlockFee({ budgetMinKes: 100_000, budgetMaxKes: 300_000 }, config);
  assert.equal(result.feeKes, 1_000);
  assert.equal(result.rangeMidpointUsed, true);
  assert.equal(result.basis, 'budget_range_midpoint');
});

test('category fallback is used only when no usable budget exists', () => {
  const result = calculateRfqUnlockFee({ category: 'Entertainment & Attractions' }, config);
  assert.equal(result.basis, 'category_fallback');
  assert.equal(result.declaredValueKes, 0);
});
