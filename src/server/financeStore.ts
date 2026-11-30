import { createHash } from 'node:crypto';
import {
  calculateRfqFeeMinor,
  isValidPositiveMinorAmount,
  type CurrencyCode,
  type RfqFeeConfig,
  type RfqFeeMinorResult,
} from '../shared/finance';
import type { ProductCategory } from '../types/rental';
import { getDatabase, isDemoLoginEnabled, recordAudit } from './adminStore';
import { randomToken } from './security';

const CURRENCY: CurrencyCode = 'KES';
// RFQ unlock fees are capped at KES 3,000, so the two-person refund threshold
// is set within that range. Higher-value payouts and non-RFQ refunds should use
// a separately configured treasury policy when those flows are implemented.
const REFUND_TWO_PERSON_THRESHOLD_MINOR = 150_000; // KES 1,500

export class FinanceError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'FinanceError';
  }
}

export type PaymentMethod = 'manual' | 'card' | 'stripe_checkout';
export type PaymentStatus =
  | 'pending_verification'
  | 'awaiting_provider'
  | 'verified'
  | 'failed'
  | 'refunded';

export interface FinanceActor {
  id: string;
  name: string;
  role: string;
  isDemo: boolean;
}

export interface FinancePaymentRequest {
  id: string;
  quoteId: string;
  vendorId: string;
  amountMinor: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  status: PaymentStatus;
  feeBasis: RfqFeeMinorResult;
  reference: string;
  provider: 'manual' | 'stripe';
  providerReference: string | null;
  idempotencyKey: string;
  quoteSnapshotHash: string;
  requestedAt: string;
  verifiedAt: string | null;
  failureReason: string | null;
  createdBy: string | null;
}

export interface FinanceLedgerEntry {
  id: string;
  seq: number;
  transactionId: string;
  at: string;
  type: 'rfq_unlock' | 'rfq_refund' | 'subscription' | 'commission' | 'payout';
  account: 'cash' | 'platform_revenue' | 'refund_expense' | 'vendor_payable';
  direction: 'debit' | 'credit';
  amountMinor: number;
  currency: CurrencyCode;
  vendorId: string | null;
  quoteId: string | null;
  paymentId: string | null;
  provider: string;
  providerReference: string | null;
  actor: string;
  metadata: Record<string, unknown>;
}

export interface FinanceRefund {
  id: string;
  paymentId: string;
  vendorId: string;
  amountMinor: number;
  currency: CurrencyCode;
  reason: string;
  status: 'requested' | 'processed' | 'rejected';
  requiredApprovals: number;
  requestedBy: string;
  createdAt: string;
  processedAt: string | null;
  rejectedAt: string | null;
}

export interface FinancePayout {
  id: string;
  vendorId: string;
  amountMinor: number;
  currency: CurrencyCode;
  bankReference: string;
  status: 'scheduled_provider_required' | 'sent' | 'failed';
  requestedBy: string;
  idempotencyKey: string;
  createdAt: string;
  providerReference: string | null;
}

let schemaReady = false;

function ensureSchema(): void {
  if (schemaReady) return;
  const db = getDatabase();
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_payment_requests (
      id TEXT PRIMARY KEY,
      quote_id TEXT NOT NULL,
      vendor_id TEXT NOT NULL,
      amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
      currency TEXT NOT NULL DEFAULT 'KES',
      method TEXT NOT NULL CHECK(method IN ('manual', 'card', 'stripe_checkout')),
      status TEXT NOT NULL CHECK(status IN ('pending_verification', 'awaiting_provider', 'verified', 'failed', 'refunded')),
      fee_basis TEXT NOT NULL,
      reference TEXT NOT NULL UNIQUE,
      provider TEXT NOT NULL CHECK(provider IN ('manual', 'stripe')),
      provider_reference TEXT,
      idempotency_key TEXT NOT NULL UNIQUE,
      quote_snapshot_hash TEXT NOT NULL,
      requested_at TEXT NOT NULL,
      verified_at TEXT,
      failure_reason TEXT,
      created_by TEXT
    );

    CREATE INDEX IF NOT EXISTS finance_payments_lookup
      ON finance_payment_requests(quote_id, vendor_id, status);

    CREATE TABLE IF NOT EXISTS finance_ledger_entries (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      transaction_id TEXT NOT NULL,
      at TEXT NOT NULL,
      type TEXT NOT NULL,
      account TEXT NOT NULL,
      direction TEXT NOT NULL CHECK(direction IN ('debit', 'credit')),
      amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
      currency TEXT NOT NULL,
      vendor_id TEXT,
      quote_id TEXT,
      payment_id TEXT,
      provider TEXT NOT NULL,
      provider_reference TEXT,
      actor TEXT NOT NULL,
      metadata TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS finance_ledger_transaction_leg
      ON finance_ledger_entries(transaction_id, account, direction);

    CREATE INDEX IF NOT EXISTS finance_ledger_lookup
      ON finance_ledger_entries(vendor_id, quote_id, at DESC);

    CREATE TABLE IF NOT EXISTS finance_refunds (
      id TEXT PRIMARY KEY,
      payment_id TEXT NOT NULL REFERENCES finance_payment_requests(id),
      vendor_id TEXT NOT NULL,
      amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
      currency TEXT NOT NULL DEFAULT 'KES',
      reason TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('requested', 'processed', 'rejected')),
      required_approvals INTEGER NOT NULL CHECK(required_approvals >= 1),
      requested_by TEXT NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      processed_at TEXT,
      rejected_at TEXT
    );

    CREATE INDEX IF NOT EXISTS finance_refunds_payment ON finance_refunds(payment_id);

    CREATE TABLE IF NOT EXISTS finance_refund_approvals (
      refund_id TEXT NOT NULL REFERENCES finance_refunds(id),
      approver_id TEXT NOT NULL,
      decision TEXT NOT NULL CHECK(decision IN ('approved', 'rejected')),
      note TEXT,
      at TEXT NOT NULL,
      PRIMARY KEY(refund_id, approver_id)
    );

    CREATE TABLE IF NOT EXISTS finance_payouts (
      id TEXT PRIMARY KEY,
      vendor_id TEXT NOT NULL,
      amount_minor INTEGER NOT NULL CHECK(amount_minor > 0),
      currency TEXT NOT NULL DEFAULT 'KES',
      bank_reference TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('scheduled_provider_required', 'sent', 'failed')),
      requested_by TEXT NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      provider_reference TEXT
    );

    CREATE TABLE IF NOT EXISTS finance_provider_events (
      event_id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      payment_id TEXT,
      processed_at TEXT NOT NULL,
      payload_hash TEXT NOT NULL
    );
  `);
  schemaReady = true;
}

function transaction<T>(operation: () => T): T {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function cleanText(value: unknown, max: number, label: string): string {
  if (typeof value !== 'string') {
    throw new FinanceError('INVALID_INPUT', 400, `${label} is required.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new FinanceError('INVALID_INPUT', 400, `${label} is required.`);
  }
  if (trimmed.length > max) {
    throw new FinanceError('INVALID_INPUT', 400, `${label} is too long.`);
  }
  return trimmed;
}

function idempotencyKey(value: unknown): string {
  const key = cleanText(value, 120, 'Idempotency key');
  if (!/^[A-Za-z0-9_-]{8,120}$/.test(key)) {
    throw new FinanceError(
      'INVALID_IDEMPOTENCY_KEY',
      400,
      'Use 8-120 letters, numbers, underscores or hyphens for the idempotency key.'
    );
  }
  return key;
}

function actorId(actor: FinanceActor): string {
  return cleanText(actor.id || `${actor.role}:${actor.name}`, 160, 'Actor');
}

function toPayment(row: Record<string, unknown>): FinancePaymentRequest {
  return {
    id: String(row.id),
    quoteId: String(row.quote_id),
    vendorId: String(row.vendor_id),
    amountMinor: Number(row.amount_minor),
    currency: 'KES',
    method: String(row.method) as PaymentMethod,
    status: String(row.status) as PaymentStatus,
    feeBasis: JSON.parse(String(row.fee_basis)) as RfqFeeMinorResult,
    reference: String(row.reference),
    provider: String(row.provider) as 'manual' | 'stripe',
    providerReference: row.provider_reference == null ? null : String(row.provider_reference),
    idempotencyKey: String(row.idempotency_key),
    quoteSnapshotHash: String(row.quote_snapshot_hash),
    requestedAt: String(row.requested_at),
    verifiedAt: row.verified_at == null ? null : String(row.verified_at),
    failureReason: row.failure_reason == null ? null : String(row.failure_reason),
    createdBy: row.created_by == null ? null : String(row.created_by),
  };
}

function toLedgerEntry(row: Record<string, unknown>): FinanceLedgerEntry {
  return {
    id: String(row.id),
    seq: Number(row.seq),
    transactionId: String(row.transaction_id),
    at: String(row.at),
    type: String(row.type) as FinanceLedgerEntry['type'],
    account: String(row.account) as FinanceLedgerEntry['account'],
    direction: String(row.direction) as FinanceLedgerEntry['direction'],
    amountMinor: Number(row.amount_minor),
    currency: 'KES',
    vendorId: row.vendor_id == null ? null : String(row.vendor_id),
    quoteId: row.quote_id == null ? null : String(row.quote_id),
    paymentId: row.payment_id == null ? null : String(row.payment_id),
    provider: String(row.provider),
    providerReference: row.provider_reference == null ? null : String(row.provider_reference),
    actor: String(row.actor),
    metadata: JSON.parse(String(row.metadata)) as Record<string, unknown>,
  };
}

function toRefund(row: Record<string, unknown>): FinanceRefund {
  return {
    id: String(row.id),
    paymentId: String(row.payment_id),
    vendorId: String(row.vendor_id),
    amountMinor: Number(row.amount_minor),
    currency: 'KES',
    reason: String(row.reason),
    status: String(row.status) as FinanceRefund['status'],
    requiredApprovals: Number(row.required_approvals),
    requestedBy: String(row.requested_by),
    createdAt: String(row.created_at),
    processedAt: row.processed_at == null ? null : String(row.processed_at),
    rejectedAt: row.rejected_at == null ? null : String(row.rejected_at),
  };
}

function toPayout(row: Record<string, unknown>): FinancePayout {
  return {
    id: String(row.id),
    vendorId: String(row.vendor_id),
    amountMinor: Number(row.amount_minor),
    currency: 'KES',
    bankReference: String(row.bank_reference),
    status: String(row.status) as FinancePayout['status'],
    requestedBy: String(row.requested_by),
    idempotencyKey: String(row.idempotency_key),
    createdAt: String(row.created_at),
    providerReference: row.provider_reference == null ? null : String(row.provider_reference),
  };
}

interface LedgerLeg {
  account: FinanceLedgerEntry['account'];
  direction: FinanceLedgerEntry['direction'];
  amountMinor: number;
}

interface PostLedgerInput {
  transactionId: string;
  type: FinanceLedgerEntry['type'];
  legs: LedgerLeg[];
  actor: FinanceActor;
  vendorId?: string | null;
  quoteId?: string | null;
  paymentId?: string | null;
  provider?: string;
  providerReference?: string | null;
  metadata?: Record<string, unknown>;
}

/** Posts a balanced double-entry transaction exactly once. Call inside a transaction. */
function postLedgerInternal(input: PostLedgerInput): boolean {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT 1 FROM finance_ledger_entries WHERE transaction_id = ? LIMIT 1')
    .get(input.transactionId);
  if (existing) return false;

  const debit = input.legs
    .filter((leg) => leg.direction === 'debit')
    .reduce((sum, leg) => sum + leg.amountMinor, 0);
  const credit = input.legs
    .filter((leg) => leg.direction === 'credit')
    .reduce((sum, leg) => sum + leg.amountMinor, 0);
  if (debit !== credit || debit <= 0 || input.legs.some((leg) => !isValidPositiveMinorAmount(leg.amountMinor))) {
    throw new FinanceError('UNBALANCED_LEDGER', 500, 'Refusing to post an unbalanced ledger transaction.');
  }

  const at = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO finance_ledger_entries (
      id, transaction_id, at, type, account, direction, amount_minor, currency,
      vendor_id, quote_id, payment_id, provider, provider_reference, actor, metadata
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const leg of input.legs) {
    insert.run(
      `led_${randomToken(12)}`,
      input.transactionId,
      at,
      input.type,
      leg.account,
      leg.direction,
      leg.amountMinor,
      CURRENCY,
      input.vendorId ?? null,
      input.quoteId ?? null,
      input.paymentId ?? null,
      input.provider ?? 'internal',
      input.providerReference ?? null,
      actorId(input.actor),
      JSON.stringify(input.metadata ?? {})
    );
  }
  return true;
}

function auditFinance(actor: FinanceActor, action: string, entityId: string, details: string, severity: 'info' | 'warning' | 'critical' = 'warning'): void {
  recordAudit({
    actorId: actor.id || null,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType: 'finance',
    entityId,
    details,
    severity,
    isDemo: actor.isDemo,
  });
}

export interface CreateRfqPaymentInput {
  quoteId: string;
  vendorId: string;
  method: PaymentMethod;
  declaredBudgetKes?: number;
  budgetMinKes?: number;
  budgetMaxKes?: number;
  category?: ProductCategory;
  idempotencyKey: string;
  createdBy?: string | null;
}

export function createRfqPaymentRequest(
  input: CreateRfqPaymentInput,
  config: RfqFeeConfig
): { payment: FinancePaymentRequest; duplicate: boolean } {
  ensureSchema();
  const quoteId = cleanText(input.quoteId, 120, 'Quote ID');
  const vendorId = cleanText(input.vendorId, 120, 'Vendor ID');
  const method = input.method;
  if (method !== 'manual' && method !== 'card' && method !== 'stripe_checkout') {
    throw new FinanceError('INVALID_METHOD', 400, 'Unsupported RFQ unlock method.');
  }
  const key = idempotencyKey(input.idempotencyKey);
  const feeBasis = calculateRfqFeeMinor(
    {
      declaredBudgetKes: input.declaredBudgetKes,
      budgetMinKes: input.budgetMinKes,
      budgetMaxKes: input.budgetMaxKes,
      category: input.category,
    },
    config
  );
  if (!feeBasis || !isValidPositiveMinorAmount(feeBasis.feeMinor)) {
    throw new FinanceError('INVALID_FEE_BASIS', 400, 'The server could not calculate an RFQ unlock fee.');
  }
  const snapshot = createHash('sha256')
    .update(
      JSON.stringify({
        quoteId,
        vendorId,
        declaredBudgetKes: input.declaredBudgetKes ?? null,
        budgetMinKes: input.budgetMinKes ?? null,
        budgetMaxKes: input.budgetMaxKes ?? null,
        category: input.category ?? null,
        feeMinor: feeBasis.feeMinor,
      })
    )
    .digest('hex');

  return transaction(() => {
    const db = getDatabase();
    const existingByKey = db
      .prepare('SELECT * FROM finance_payment_requests WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    if (existingByKey) return { payment: toPayment(existingByKey), duplicate: true };

    const active = db
      .prepare(`
        SELECT * FROM finance_payment_requests
        WHERE quote_id = ? AND vendor_id = ? AND status IN ('pending_verification', 'awaiting_provider', 'verified')
        LIMIT 1
      `)
      .get(quoteId, vendorId) as Record<string, unknown> | undefined;
    if (active) {
      throw new FinanceError(
        'ACTIVE_PAYMENT_EXISTS',
        409,
        'An unlock payment already exists for this RFQ and supplier.'
      );
    }

    const id = `rfqp_${randomToken(12)}`;
    const status: PaymentStatus = method === 'manual' ? 'pending_verification' : 'awaiting_provider';
    const provider = method === 'manual' ? 'manual' : 'stripe';
    db.prepare(`
      INSERT INTO finance_payment_requests (
        id, quote_id, vendor_id, amount_minor, currency, method, status, fee_basis,
        reference, provider, provider_reference, idempotency_key, quote_snapshot_hash,
        requested_at, verified_at, failure_reason, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, NULL, NULL, ?)
    `).run(
      id,
      quoteId,
      vendorId,
      feeBasis.feeMinor,
      CURRENCY,
      method,
      status,
      JSON.stringify(feeBasis),
      `RFP-${id.slice(-8).toUpperCase()}`,
      provider,
      key,
      snapshot,
      new Date().toISOString(),
      input.createdBy?.slice(0, 160) ?? null
    );
    return {
      payment: toPayment(
        db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(id) as Record<string, unknown>
      ),
      duplicate: false,
    };
  });
}

export function attachProviderReference(paymentId: string, providerReference: string): FinancePaymentRequest {
  ensureSchema();
  const reference = cleanText(providerReference, 200, 'Provider reference');
  return transaction(() => {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM finance_payment_requests WHERE id = ?')
      .get(paymentId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('PAYMENT_NOT_FOUND', 404, 'Unlock payment not found.');
    if (String(row.status) !== 'awaiting_provider') {
      throw new FinanceError('INVALID_STATE', 409, 'Payment is not awaiting a provider.');
    }
    db.prepare('UPDATE finance_payment_requests SET provider_reference = ? WHERE id = ?')
      .run(reference, paymentId);
    return toPayment(
      db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(paymentId) as Record<string, unknown>
    );
  });
}

export function failPayment(paymentId: string, reason: string, actor: FinanceActor): FinancePaymentRequest {
  ensureSchema();
  const detail = cleanText(reason, 300, 'Failure reason');
  const updated = transaction(() => {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM finance_payment_requests WHERE id = ?')
      .get(paymentId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('PAYMENT_NOT_FOUND', 404, 'Unlock payment not found.');
    if (
      String(row.status) !== 'pending_verification' &&
      String(row.status) !== 'awaiting_provider'
    ) {
      throw new FinanceError('INVALID_STATE', 409, 'Only an unpaid payment can be failed.');
    }
    db.prepare(`
      UPDATE finance_payment_requests
      SET status = 'failed', failure_reason = ?, verified_at = NULL
      WHERE id = ?
    `).run(detail, paymentId);
    return toPayment(
      db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(paymentId) as Record<string, unknown>
    );
  });
  auditFinance(actor, 'rfq_payment_failed', updated.id, `${updated.quoteId}: ${detail}`);
  return updated;
}

export function verifyManualPayment(
  paymentId: string,
  evidenceReference: string,
  actor: FinanceActor
): FinancePaymentRequest {
  ensureSchema();
  const evidence = cleanText(evidenceReference, 200, 'Payment evidence reference');
  const updated = transaction(() => {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM finance_payment_requests WHERE id = ?')
      .get(paymentId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('PAYMENT_NOT_FOUND', 404, 'Unlock payment not found.');
    const payment = toPayment(row);
    if (payment.method !== 'manual') {
      throw new FinanceError('INVALID_METHOD', 409, 'Provider payments require a verified provider callback.');
    }
    if (payment.status !== 'pending_verification') {
      throw new FinanceError('INVALID_STATE', 409, 'Only a pending manual payment can be verified.');
    }
    const at = new Date().toISOString();
    db.prepare(`
      UPDATE finance_payment_requests
      SET status = 'verified', provider_reference = ?, verified_at = ?, failure_reason = NULL
      WHERE id = ?
    `).run(evidence, at, paymentId);
    postLedgerInternal({
      transactionId: `rfq_payment:${payment.id}`,
      type: 'rfq_unlock',
      legs: [
        { account: 'cash', direction: 'debit', amountMinor: payment.amountMinor },
        { account: 'platform_revenue', direction: 'credit', amountMinor: payment.amountMinor },
      ],
      actor,
      vendorId: payment.vendorId,
      quoteId: payment.quoteId,
      paymentId: payment.id,
      provider: 'manual',
      providerReference: evidence,
      metadata: { method: 'manual', feeBasis: payment.feeBasis },
    });
    return toPayment(
      db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(paymentId) as Record<string, unknown>
    );
  });
  auditFinance(actor, 'rfq_payment_verified', updated.id, `${updated.quoteId} · ${updated.amountMinor} minor units`);
  return updated;
}

export interface ConfirmProviderPaymentInput {
  paymentId: string;
  eventId: string;
  providerReference: string;
  amountMinor: number;
  currency: string;
  payloadHash: string;
}

export function confirmProviderPayment(input: ConfirmProviderPaymentInput): {
  payment: FinancePaymentRequest;
  duplicate: boolean;
} {
  ensureSchema();
  const eventId = cleanText(input.eventId, 200, 'Provider event ID');
  const providerReference = cleanText(input.providerReference, 200, 'Provider reference');
  if (!isValidPositiveMinorAmount(input.amountMinor)) {
    throw new FinanceError('INVALID_AMOUNT', 400, 'Provider amount must be positive integer minor units.');
  }
  if (input.currency.toUpperCase() !== CURRENCY) {
    throw new FinanceError('INVALID_CURRENCY', 400, 'Only KES settlement is supported.');
  }

  return transaction(() => {
    const db = getDatabase();
    const seen = db
      .prepare('SELECT payment_id FROM finance_provider_events WHERE event_id = ?')
      .get(eventId) as Record<string, unknown> | undefined;
    if (seen) {
      const paymentId = String(seen.payment_id ?? input.paymentId);
      return {
        payment: toPayment(
          db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(paymentId) as Record<string, unknown>
        ),
        duplicate: true,
      };
    }
    const row = db
      .prepare('SELECT * FROM finance_payment_requests WHERE id = ?')
      .get(input.paymentId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('PAYMENT_NOT_FOUND', 404, 'Unlock payment not found.');
    const payment = toPayment(row);
    if (payment.status === 'verified' || payment.status === 'refunded') {
      db.prepare(`
        INSERT INTO finance_provider_events (event_id, provider, payment_id, processed_at, payload_hash)
        VALUES (?, ?, ?, ?, ?)
      `).run(eventId, payment.provider, payment.id, new Date().toISOString(), input.payloadHash);
      return { payment, duplicate: true };
    }
    if (payment.status !== 'awaiting_provider') {
      throw new FinanceError('INVALID_STATE', 409, 'Payment is not awaiting provider confirmation.');
    }
    if (payment.amountMinor !== input.amountMinor) {
      throw new FinanceError(
        'AMOUNT_MISMATCH',
        409,
        'Provider amount does not match the server-calculated unlock fee.'
      );
    }
    const at = new Date().toISOString();
    db.prepare(`
      UPDATE finance_payment_requests
      SET status = 'verified', provider_reference = ?, verified_at = ?, failure_reason = NULL
      WHERE id = ?
    `).run(providerReference, at, payment.id);
    db.prepare(`
      INSERT INTO finance_provider_events (event_id, provider, payment_id, processed_at, payload_hash)
      VALUES (?, ?, ?, ?, ?)
    `).run(eventId, payment.provider, payment.id, at, input.payloadHash);
    postLedgerInternal({
      transactionId: `stripe_event:${eventId}`,
      type: 'rfq_unlock',
      legs: [
        { account: 'cash', direction: 'debit', amountMinor: payment.amountMinor },
        { account: 'platform_revenue', direction: 'credit', amountMinor: payment.amountMinor },
      ],
      actor: { id: 'stripe_webhook', name: 'Stripe webhook', role: 'provider', isDemo: false },
      vendorId: payment.vendorId,
      quoteId: payment.quoteId,
      paymentId: payment.id,
      provider: 'stripe',
      providerReference,
      metadata: { method: payment.method, feeBasis: payment.feeBasis, eventId },
    });
    return {
      payment: toPayment(
        db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(payment.id) as Record<string, unknown>
      ),
      duplicate: false,
    };
  });
}

export function createRefund(input: {
  paymentId: string;
  amountMinor: number;
  reason: string;
  idempotencyKey: string;
  requestedBy: FinanceActor;
}): FinanceRefund {
  ensureSchema();
  const key = idempotencyKey(input.idempotencyKey);
  if (!isValidPositiveMinorAmount(input.amountMinor)) {
    throw new FinanceError('INVALID_AMOUNT', 400, 'Refund amount must be positive integer minor units.');
  }
  const reason = cleanText(input.reason, 500, 'Refund reason');

  return transaction(() => {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT * FROM finance_refunds WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    if (existing) return toRefund(existing);
    const row = db
      .prepare('SELECT * FROM finance_payment_requests WHERE id = ?')
      .get(input.paymentId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('PAYMENT_NOT_FOUND', 404, 'Unlock payment not found.');
    const payment = toPayment(row);
    if (payment.status !== 'verified') {
      throw new FinanceError('INVALID_STATE', 409, 'Only a verified payment can be refunded.');
    }
    if (input.amountMinor > payment.amountMinor) {
      throw new FinanceError('AMOUNT_TOO_HIGH', 400, 'Refund cannot exceed the original payment.');
    }
    const active = db
      .prepare("SELECT 1 FROM finance_refunds WHERE payment_id = ? AND status IN ('requested', 'processed') LIMIT 1")
      .get(payment.id);
    if (active) {
      throw new FinanceError('REFUND_EXISTS', 409, 'An active refund already exists for this payment.');
    }
    const id = `ref_${randomToken(12)}`;
    db.prepare(`
      INSERT INTO finance_refunds (
        id, payment_id, vendor_id, amount_minor, currency, reason, status,
        required_approvals, requested_by, idempotency_key, created_at, processed_at, rejected_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?, ?, NULL, NULL)
    `).run(
      id,
      payment.id,
      payment.vendorId,
      input.amountMinor,
      CURRENCY,
      reason,
      input.amountMinor >= REFUND_TWO_PERSON_THRESHOLD_MINOR ? 2 : 1,
      actorId(input.requestedBy),
      key,
      new Date().toISOString()
    );
    return toRefund(
      db.prepare('SELECT * FROM finance_refunds WHERE id = ?').get(id) as Record<string, unknown>
    );
  });
}

export function approveRefund(
  refundId: string,
  actor: FinanceActor,
  note?: string
): { refund: FinanceRefund; processed: boolean } {
  ensureSchema();
  const approver = actorId(actor);
  const result = transaction(() => {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM finance_refunds WHERE id = ?')
      .get(refundId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('REFUND_NOT_FOUND', 404, 'Refund not found.');
    const refund = toRefund(row);
    if (refund.status !== 'requested') {
      throw new FinanceError('INVALID_STATE', 409, 'Only a requested refund can be approved.');
    }
    const prior = db
      .prepare('SELECT 1 FROM finance_refund_approvals WHERE refund_id = ? AND approver_id = ?')
      .get(refundId, approver);
    if (prior) {
      throw new FinanceError('DUPLICATE_APPROVAL', 409, 'This administrator already approved the refund.');
    }
    db.prepare(`
      INSERT INTO finance_refund_approvals (refund_id, approver_id, decision, note, at)
      VALUES (?, ?, 'approved', ?, ?)
    `).run(refundId, approver, note?.slice(0, 300) ?? null, new Date().toISOString());
    const count = Number(
      (db
        .prepare("SELECT COUNT(*) AS count FROM finance_refund_approvals WHERE refund_id = ? AND decision = 'approved'")
        .get(refundId) as Record<string, unknown>).count
    );
    if (count < refund.requiredApprovals) {
      return { refund, processed: false };
    }
    const at = new Date().toISOString();
    db.prepare("UPDATE finance_refunds SET status = 'processed', processed_at = ? WHERE id = ?")
      .run(at, refundId);
    db.prepare("UPDATE finance_payment_requests SET status = 'refunded' WHERE id = ?")
      .run(refund.paymentId);
    const payment = toPayment(
      db.prepare('SELECT * FROM finance_payment_requests WHERE id = ?').get(refund.paymentId) as Record<string, unknown>
    );
    postLedgerInternal({
      transactionId: `rfq_refund:${refund.id}`,
      type: 'rfq_refund',
      legs: [
        { account: 'refund_expense', direction: 'debit', amountMinor: refund.amountMinor },
        { account: 'cash', direction: 'credit', amountMinor: refund.amountMinor },
      ],
      actor,
      vendorId: refund.vendorId,
      quoteId: payment.quoteId,
      paymentId: refund.paymentId,
      provider: payment.provider,
      providerReference: payment.providerReference,
      metadata: { refundId: refund.id, approvals: count },
    });
    return {
      refund: toRefund(
        db.prepare('SELECT * FROM finance_refunds WHERE id = ?').get(refundId) as Record<string, unknown>
      ),
      processed: true,
    };
  });
  auditFinance(
    actor,
    result.processed ? 'rfq_refund_processed' : 'rfq_refund_approval_recorded',
    refundId,
    result.processed
      ? `${result.refund.amountMinor} minor units returned; original payment marked refunded.`
      : `${result.refund.requiredApprovals} approvals required.`,
    'critical'
  );
  return result;
}

export function rejectRefund(refundId: string, actor: FinanceActor, note?: string): FinanceRefund {
  ensureSchema();
  const approver = actorId(actor);
  const refund = transaction(() => {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM finance_refunds WHERE id = ?')
      .get(refundId) as Record<string, unknown> | undefined;
    if (!row) throw new FinanceError('REFUND_NOT_FOUND', 404, 'Refund not found.');
    const current = toRefund(row);
    if (current.status !== 'requested') {
      throw new FinanceError('INVALID_STATE', 409, 'Only a requested refund can be rejected.');
    }
    db.prepare(`
      INSERT OR REPLACE INTO finance_refund_approvals (refund_id, approver_id, decision, note, at)
      VALUES (?, ?, 'rejected', ?, ?)
    `).run(refundId, approver, note?.slice(0, 300) ?? null, new Date().toISOString());
    db.prepare("UPDATE finance_refunds SET status = 'rejected', rejected_at = ? WHERE id = ?")
      .run(new Date().toISOString(), refundId);
    return toRefund(
      db.prepare('SELECT * FROM finance_refunds WHERE id = ?').get(refundId) as Record<string, unknown>
    );
  });
  auditFinance(actor, 'rfq_refund_rejected', refundId, note ?? 'Refund rejected.', 'warning');
  return refund;
}

export function schedulePayout(input: {
  vendorId: string;
  amountMinor: number;
  bankReference: string;
  idempotencyKey: string;
  requestedBy: FinanceActor;
}): FinancePayout {
  ensureSchema();
  const vendorId = cleanText(input.vendorId, 120, 'Vendor ID');
  const bankReference = cleanText(input.bankReference, 200, 'Payout reference');
  const key = idempotencyKey(input.idempotencyKey);
  if (!isValidPositiveMinorAmount(input.amountMinor)) {
    throw new FinanceError('INVALID_AMOUNT', 400, 'Payout amount must be positive integer minor units.');
  }
  const payout = transaction(() => {
    const db = getDatabase();
    const existing = db
      .prepare('SELECT * FROM finance_payouts WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    if (existing) return toPayout(existing);
    const id = `pay_${randomToken(12)}`;
    db.prepare(`
      INSERT INTO finance_payouts (
        id, vendor_id, amount_minor, currency, bank_reference, status,
        requested_by, idempotency_key, created_at, provider_reference
      ) VALUES (?, ?, ?, ?, ?, 'scheduled_provider_required', ?, ?, ?, NULL)
    `).run(id, vendorId, input.amountMinor, CURRENCY, bankReference, actorId(input.requestedBy), key, new Date().toISOString());
    return toPayout(
      db.prepare('SELECT * FROM finance_payouts WHERE id = ?').get(id) as Record<string, unknown>
    );
  });
  auditFinance(
    input.requestedBy,
    'supplier_payout_scheduled',
    payout.id,
    `${vendorId} · ${input.amountMinor} minor units. Awaiting configured payout provider.`
  );
  return payout;
}

export function getPaymentRequests(limit = 200): FinancePaymentRequest[] {
  ensureSchema();
  const rows = getDatabase()
    .prepare('SELECT * FROM finance_payment_requests ORDER BY requested_at DESC LIMIT ?')
    .all(Math.min(1000, Math.max(1, Math.floor(limit)))) as Record<string, unknown>[];
  return rows.map(toPayment);
}

export function getLedger(limit = 300): FinanceLedgerEntry[] {
  ensureSchema();
  const rows = getDatabase()
    .prepare('SELECT * FROM finance_ledger_entries ORDER BY seq DESC LIMIT ?')
    .all(Math.min(2000, Math.max(1, Math.floor(limit)))) as Record<string, unknown>[];
  return rows.map(toLedgerEntry);
}

export function getPaymentsForVendor(vendorId: string, limit = 200): FinancePaymentRequest[] {
  ensureSchema();
  const rows = getDatabase()
    .prepare(`
      SELECT * FROM finance_payment_requests
      WHERE vendor_id = ?
      ORDER BY requested_at DESC
      LIMIT ?
    `)
    .all(vendorId, Math.min(1000, Math.max(1, Math.floor(limit)))) as Record<string, unknown>[];
  return rows.map(toPayment);
}

export function getRefunds(limit = 200): FinanceRefund[] {
  ensureSchema();
  const rows = getDatabase()
    .prepare('SELECT * FROM finance_refunds ORDER BY created_at DESC LIMIT ?')
    .all(Math.min(1000, Math.max(1, Math.floor(limit)))) as Record<string, unknown>[];
  return rows.map(toRefund);
}

export function getPayouts(limit = 200): FinancePayout[] {
  ensureSchema();
  const rows = getDatabase()
    .prepare('SELECT * FROM finance_payouts ORDER BY created_at DESC LIMIT ?')
    .all(Math.min(1000, Math.max(1, Math.floor(limit)))) as Record<string, unknown>[];
  return rows.map(toPayout);
}

export function getUnlockStatus(quoteId: string, vendorId: string): {
  unlocked: boolean;
  paymentId: string | null;
} {
  ensureSchema();
  const row = getDatabase()
    .prepare(`
      SELECT id FROM finance_payment_requests
      WHERE quote_id = ? AND vendor_id = ? AND status IN ('verified')
      ORDER BY verified_at DESC LIMIT 1
    `)
    .get(quoteId, vendorId) as Record<string, unknown> | undefined;
  return { unlocked: Boolean(row), paymentId: row ? String(row.id) : null };
}

export interface ReconciliationEvent {
  id: string;
  type: string;
  paymentRequestId?: string;
  providerReference?: string;
  amountMinor?: number;
  currency?: string;
}

export function reconcileProviderEvents(events: ReconciliationEvent[]): {
  matched: { eventId: string; paymentId: string }[];
  unmatchedEvents: ReconciliationEvent[];
  unconfirmedPayments: FinancePaymentRequest[];
  checkedAt: string;
} {
  const payments = getPaymentRequests(1000).filter(
    (payment) => payment.provider === 'stripe' && payment.status === 'verified'
  );
  const matched: { eventId: string; paymentId: string }[] = [];
  const unmatchedEvents: ReconciliationEvent[] = [];
  for (const event of events) {
    if (event.type === 'checkout.session.completed' && event.paymentRequestId) {
      const payment = payments.find((item) => item.id === event.paymentRequestId);
      const reference = event.providerReference ?? event.id;
      if (payment && payment.providerReference === reference) {
        matched.push({ eventId: event.id, paymentId: payment.id });
      } else {
        unmatchedEvents.push(event);
      }
    }
  }
  const matchedPaymentIds = new Set(matched.map((item) => item.paymentId));
  return {
    matched,
    unmatchedEvents,
    unconfirmedPayments: payments.filter((payment) => !matchedPaymentIds.has(payment.id)),
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Populates local-only demo finance records so the finance dashboards have
 * something to display during UI debugging. This is gated by the same explicit
 * demo flag as the one-tap admin logins and never contacts a payment provider.
 */
export function seedDemoFinanceData(getConfig: () => RfqFeeConfig): void {
 if (!isDemoLoginEnabled()) return;
 ensureSchema();

 const actor: FinanceActor = {
  id: 'demo_finance_seed',
  name: 'Demo Finance Seed',
  role: 'SUPER_ADMIN',
  isDemo: true,
 };

 try {
  const config = getConfig();
  const paymentByKey = (key: string) =>
   getPaymentRequests(1000).find((payment) => payment.idempotencyKey === key);

  const definitions = [
   {
    key: 'demo_rfq_payment_qt101',
    quoteId: 'QT-2026-101',
    vendorId: 'vendor-starab',
    method: 'manual' as const,
    declaredBudgetKes: 380000,
    category: 'Furniture & Seating' as const,
    verifyManually: true,
    confirmProvider: false,
   },
   {
    key: 'demo_rfq_payment_qt102',
    quoteId: 'QT-2026-102',
    vendorId: 'vendor-kensington',
    method: 'stripe_checkout' as const,
    declaredBudgetKes: 920000,
    category: 'Tents' as const,
    verifyManually: false,
    confirmProvider: true,
   },
   {
    key: 'demo_rfq_payment_qt103',
    quoteId: 'QT-2026-103',
    vendorId: 'vendor-starab',
    method: 'manual' as const,
    declaredBudgetKes: 120000,
    category: 'Lighting & Decor' as const,
    verifyManually: false,
    confirmProvider: false,
   },
  ];

  for (const definition of definitions) {
   let payment = paymentByKey(definition.key);
   if (!payment) {
    payment = createRfqPaymentRequest(
     {
      quoteId: definition.quoteId,
      vendorId: definition.vendorId,
      method: definition.method,
      declaredBudgetKes: definition.declaredBudgetKes,
      category: definition.category,
      idempotencyKey: definition.key,
      createdBy: actor.id,
     },
     config
    ).payment;
   }

   if (definition.verifyManually && payment.status === 'pending_verification') {
    payment = verifyManualPayment(payment.id, `DEMO-MANUAL-${definition.key}`, actor);
   }
   if (definition.confirmProvider && payment.status === 'awaiting_provider') {
    payment = confirmProviderPayment({
     paymentId: payment.id,
     eventId: `evt_demo_${definition.key}`,
     providerReference: `cs_demo_${definition.key}`,
     amountMinor: payment.amountMinor,
     currency: CURRENCY,
     payloadHash: `payload_demo_${definition.key}`,
    }).payment;
   }
  }

  const paidDemoPayment = paymentByKey('demo_rfq_payment_qt101');
  if (paidDemoPayment && paidDemoPayment.status === 'verified') {
   const existingRefund = getRefunds(1000).find(
    (refund) => refund.paymentId === paidDemoPayment.id
   );
   if (!existingRefund) {
    const refund = createRefund({
     paymentId: paidDemoPayment.id,
     amountMinor: 45000,
     reason: 'Demo refund after customer date change',
     idempotencyKey: 'demo_refund_qt101',
     requestedBy: actor,
    });
    approveRefund(refund.id, actor, 'Demo two-person-rule approval');
   }
  }

  const refundedPayment = paymentByKey('demo_rfq_payment_qt101');
  if (refundedPayment && refundedPayment.status === 'refunded') {
   const failedKey = 'demo_rfq_payment_qt101_failed';
   let failedPayment = paymentByKey(failedKey);
   if (!failedPayment) {
    failedPayment = createRfqPaymentRequest(
     {
      quoteId: refundedPayment.quoteId,
      vendorId: refundedPayment.vendorId,
      method: 'manual',
      declaredBudgetKes: 250000,
      category: 'Furniture & Seating',
      idempotencyKey: failedKey,
      createdBy: actor.id,
     },
     config
    ).payment;
   }
   if (failedPayment.status === 'pending_verification') {
    failPayment(failedPayment.id, 'Demo manual payment evidence did not clear', actor);
   }
  }

  const payouts = getPayouts(1000);
  if (!payouts.some((payout) => payout.idempotencyKey === 'demo_payout_starab')) {
   schedulePayout({
    vendorId: 'vendor-starab',
    amountMinor: 185000,
    bankReference: 'DEMO-PAYOUT-STARAB-001',
    idempotencyKey: 'demo_payout_starab',
    requestedBy: actor,
   });
  }
  if (!payouts.some((payout) => payout.idempotencyKey === 'demo_payout_kensington')) {
   schedulePayout({
    vendorId: 'vendor-kensington',
    amountMinor: 240000,
    bankReference: 'DEMO-PAYOUT-KENSINGTON-001',
    idempotencyKey: 'demo_payout_kensington',
    requestedBy: actor,
   });
  }

  transaction(() => {
   postLedgerInternal({
    transactionId: 'demo_ledger_subscription_starab',
    type: 'subscription',
    legs: [
     { account: 'cash', direction: 'debit', amountMinor: 650000 },
     { account: 'platform_revenue', direction: 'credit', amountMinor: 650000 },
    ],
    actor,
    vendorId: 'vendor-starab',
    provider: 'manual',
    providerReference: 'demo_subscription_starab',
    metadata: { demo: true, plan: 'growth' },
   });
   postLedgerInternal({
    transactionId: 'demo_ledger_commission_kensington',
    type: 'commission',
    legs: [
     { account: 'vendor_payable', direction: 'debit', amountMinor: 46000 },
     { account: 'platform_revenue', direction: 'credit', amountMinor: 46000 },
    ],
    actor,
    vendorId: 'vendor-kensington',
    provider: 'internal',
    metadata: { demo: true, basis: 'demo commission' },
   });
  });
 } catch (error) {
  console.warn(
   'Demo finance seed skipped:',
   error instanceof Error ? error.message : 'unknown error'
  );
 }
}

export function resetFinanceSchemaForTests(): void {
  if (process.env.NODE_ENV !== 'test') {
    throw new FinanceError('FORBIDDEN', 403, 'Test reset is only available in test mode.');
  }
  ensureSchema();
  const db = getDatabase();
  for (const table of [
    'finance_refund_approvals',
    'finance_refunds',
    'finance_payouts',
    'finance_provider_events',
    'finance_ledger_entries',
    'finance_payment_requests',
  ]) {
    db.exec(`DELETE FROM ${table}`);
  }
}
