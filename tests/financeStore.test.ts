import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, beforeEach } from 'node:test';
import { createDefaultPlatformConfig } from '../src/utils/monetization.ts';
import type { FinanceActor } from '../src/server/financeStore.ts';

process.env.NODE_ENV = 'test';
const testDir = fs.mkdtempSync(
  path.join('/private/var/folders/tx/6_4n0kjx1r31yh0ctkl2ljcc0000gn/T/opencode', 'ap-finance-')
);
process.env.AP_DB_PATH = path.join(testDir, 'finance.db');

const finance = await import('../src/server/financeStore.ts');
const { closeDatabase } = await import('../src/server/adminStore.ts');

const config = (() => {
  const platform = createDefaultPlatformConfig();
  return {
    rate: platform.rfq.rate,
    minFeeKes: platform.rfq.minFeeKes,
    maxFeeKes: platform.rfq.maxFeeKes,
    fallbackByCategory: platform.rfq.fallbackByCategory,
  };
})();

const adminA: FinanceActor = {
  id: 'admin_a',
  name: 'Finance Administrator A',
  role: 'FINANCE_ADMIN',
  isDemo: false,
};
const adminB: FinanceActor = {
  id: 'admin_b',
  name: 'Finance Administrator B',
  role: 'FINANCE_ADMIN',
  isDemo: false,
};

beforeEach(() => finance.resetFinanceSchemaForTests());
after(() => {
  closeDatabase();
  fs.rmSync(testDir, { recursive: true, force: true });
});

test('RFQ fee is server-calculated in integer minor units and idempotent', () => {
  const first = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-100',
      vendorId: 'vendor-1',
      method: 'manual',
      declaredBudgetKes: 200_000,
      idempotencyKey: 'rfq-payment-100',
    },
    config
  );
  assert.equal(first.payment.amountMinor, 100_000);
  assert.equal(first.payment.status, 'pending_verification');
  assert.equal(first.duplicate, false);

  const replay = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-100',
      vendorId: 'vendor-1',
      method: 'manual',
      declaredBudgetKes: 200_000,
      idempotencyKey: 'rfq-payment-100',
    },
    config
  );
  assert.equal(replay.duplicate, true);
  assert.equal(replay.payment.id, first.payment.id);
});

test('manual verification posts one balanced ledger transaction and unlocks the RFQ', () => {
  const created = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-200',
      vendorId: 'vendor-2',
      method: 'manual',
      declaredBudgetKes: 100_000,
      idempotencyKey: 'rfq-payment-200',
    },
    config
  );
  const verified = finance.verifyManualPayment(created.payment.id, 'BANK-REF-200', adminA);
  assert.equal(verified.status, 'verified');
  assert.equal(finance.getUnlockStatus('quote-200', 'vendor-2').unlocked, true);

  const legs = finance.getLedger(100).filter((entry) => entry.paymentId === created.payment.id);
  assert.equal(legs.length, 2);
  assert.equal(legs.some((entry) => entry.account === 'cash' && entry.direction === 'debit' && entry.amountMinor === 50_000), true);
  assert.equal(legs.some((entry) => entry.account === 'platform_revenue' && entry.direction === 'credit' && entry.amountMinor === 50_000), true);

  assert.throws(
    () => finance.verifyManualPayment(created.payment.id, 'BANK-REF-AGAIN', adminA),
    (error: unknown) => error instanceof finance.FinanceError && error.code === 'INVALID_STATE'
  );
  assert.equal(finance.getLedger(100).filter((entry) => entry.paymentId === created.payment.id).length, 2);
});

test('provider confirmation requires matching minor units and applies each event once', () => {
  const created = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-300',
      vendorId: 'vendor-3',
      method: 'stripe_checkout',
      declaredBudgetKes: 400_000,
      idempotencyKey: 'rfq-payment-300',
    },
    config
  );
  assert.equal(created.payment.amountMinor, 200_000);
  assert.equal(created.payment.status, 'awaiting_provider');

  assert.throws(
    () =>
      finance.confirmProviderPayment({
        paymentId: created.payment.id,
        eventId: 'evt_mismatch',
        providerReference: 'cs_test_mismatch',
        amountMinor: 199_999,
        currency: 'kes',
        payloadHash: 'hash-1',
      }),
    (error: unknown) => error instanceof finance.FinanceError && error.code === 'AMOUNT_MISMATCH'
  );

  const input = {
    paymentId: created.payment.id,
    eventId: 'evt_success',
    providerReference: 'cs_test_success',
    amountMinor: 200_000,
    currency: 'kes',
    payloadHash: 'hash-2',
  };
  const first = finance.confirmProviderPayment(input);
  assert.equal(first.duplicate, false);
  assert.equal(first.payment.status, 'verified');
  const replay = finance.confirmProviderPayment(input);
  assert.equal(replay.duplicate, true);
  assert.equal(finance.getLedger(100).filter((entry) => entry.paymentId === created.payment.id).length, 2);
});

test('refunds only post after approval and reverse the verified payment', () => {
  const created = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-400',
      vendorId: 'vendor-4',
      method: 'manual',
      declaredBudgetKes: 50_000,
      idempotencyKey: 'rfq-payment-400',
    },
    config
  );
  finance.verifyManualPayment(created.payment.id, 'BANK-REF-400', adminA);
  const refund = finance.createRefund({
    paymentId: created.payment.id,
    amountMinor: 250,
    reason: 'Duplicate RFQ',
    idempotencyKey: 'refund-400',
    requestedBy: adminA,
  });
  assert.equal(refund.requiredApprovals, 1);
  const result = finance.approveRefund(refund.id, adminB, 'Verified duplicate');
  assert.equal(result.processed, true);
  assert.equal(finance.getPaymentRequests(10)[0].status, 'refunded');
  assert.equal(finance.getUnlockStatus('quote-400', 'vendor-4').unlocked, false);

  const refundLegs = finance.getLedger(100).filter((entry) => entry.type === 'rfq_refund');
  assert.equal(refundLegs.length, 2);
  assert.equal(refundLegs.some((entry) => entry.account === 'refund_expense' && entry.direction === 'debit' && entry.amountMinor === 250), true);
  assert.equal(refundLegs.some((entry) => entry.account === 'cash' && entry.direction === 'credit' && entry.amountMinor === 250), true);
});

test('high-value refunds require two distinct administrators', () => {
  const created = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-500',
      vendorId: 'vendor-5',
      method: 'manual',
      declaredBudgetKes: 1_000_000,
      idempotencyKey: 'rfq-payment-500',
    },
    config
  );
  finance.verifyManualPayment(created.payment.id, 'BANK-REF-500', adminA);
  const refund = finance.createRefund({
    paymentId: created.payment.id,
    amountMinor: 200_000,
    reason: 'Misrepresented listing',
    idempotencyKey: 'refund-500',
    requestedBy: adminA,
  });
  assert.equal(refund.requiredApprovals, 2);
  assert.equal(finance.approveRefund(refund.id, adminA).processed, false);
  assert.throws(
    () => finance.approveRefund(refund.id, adminA),
    (error: unknown) => error instanceof finance.FinanceError && error.code === 'DUPLICATE_APPROVAL'
  );
  assert.equal(finance.approveRefund(refund.id, adminB).processed, true);
});

test('payouts are scheduled but never marked executed without a provider', () => {
  const payout = finance.schedulePayout({
    vendorId: 'vendor-6',
    amountMinor: 500_00,
    bankReference: 'BANK-REF-PAYOUT',
    idempotencyKey: 'payout-600',
    requestedBy: adminA,
  });
  assert.equal(payout.status, 'scheduled_provider_required');
  assert.equal(finance.getLedger(100).some((entry) => entry.type === 'payout'), false);
});

test('reconciliation matches verified provider payments to signed events', () => {
  const created = finance.createRfqPaymentRequest(
    {
      quoteId: 'quote-700',
      vendorId: 'vendor-7',
      method: 'stripe_checkout',
      declaredBudgetKes: 200_000,
      idempotencyKey: 'rfq-payment-700',
    },
    config
  );
  finance.confirmProviderPayment({
    paymentId: created.payment.id,
    eventId: 'evt_reconcile',
    providerReference: 'cs_test_reconcile',
    amountMinor: created.payment.amountMinor,
    currency: 'KES',
    payloadHash: 'hash-7',
  });
  const result = finance.reconcileProviderEvents([
    {
      id: 'evt_reconcile',
      type: 'checkout.session.completed',
      paymentRequestId: created.payment.id,
      providerReference: 'cs_test_reconcile',
      amountMinor: created.payment.amountMinor,
      currency: 'KES',
    },
    {
      id: 'evt_orphan',
      type: 'checkout.session.completed',
      paymentRequestId: 'rfqp_unknown',
      providerReference: 'cs_test_orphan',
    },
  ]);
  assert.equal(result.matched.length, 1);
  assert.equal(result.unmatchedEvents.length, 1);
  assert.equal(result.unconfirmedPayments.length, 0);
});
