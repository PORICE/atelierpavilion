import type express from 'express';
import type Stripe from 'stripe';
import {
  getPrincipal,
  hasAdminPermission,
  isDemoMutation,
  isValidCsrf,
  principalActor,
  type AdminPrincipal,
} from './adminAuth';
import {
  approveRefund,
  attachProviderReference,
  confirmProviderPayment,
  createRefund,
  createRfqPaymentRequest,
  failPayment,
  FinanceError,
  getLedger,
  getPaymentRequests,
  getPaymentsForVendor,
  getPayouts,
  getRefunds,
  getUnlockStatus,
  reconcileProviderEvents,
  rejectRefund,
  schedulePayout,
  verifyManualPayment,
  type FinanceActor,
  type ReconciliationEvent,
} from './financeStore';
import { hashValue } from './security';
import type { RfqFeeConfig } from '../shared/finance';
import type { ProductCategory } from '../types/rental';
import { recordAudit } from './adminStore';

type Request = express.Request;
type Response = express.Response;
type NextFunction = express.NextFunction;

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Tents',
  'Furniture & Seating',
  'Tables',
  'Audio Visual',
  'Linens & Tableware',
  'Lighting & Decor',
  'Entertainment & Attractions',
];

interface FinanceRouteOptions {
  isProduction: boolean;
  getConfig: () => RfqFeeConfig;
  getStripeClient: () => Stripe | null;
  safeBaseUrl: string;
  readStripeEvents: () => Record<string, unknown>[];
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const publicBuckets = new Map<string, RateBucket>();
const PUBLIC_RATE_WINDOW_MS = 10 * 60 * 1000;
const PUBLIC_RATE_LIMIT = 30;

function body(req: Request): Record<string, unknown> {
  return req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function numberValue(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return value;
}

function requestIdempotency(req: Request): string | undefined {
  const header = req.header('idempotency-key');
  return header?.trim() || text(body(req).idempotencyKey, 120);
}

function publicRateLimited(req: Request): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const key = hashValue(ip);
  const now = Date.now();
  const bucket = publicBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    publicBuckets.set(key, { count: 1, resetAt: now + PUBLIC_RATE_WINDOW_MS });
    if (publicBuckets.size > 1000) {
      for (const [entryKey, entry] of publicBuckets) {
        if (entry.resetAt <= now) publicBuckets.delete(entryKey);
      }
    }
    return false;
  }
  bucket.count += 1;
  return bucket.count > PUBLIC_RATE_LIMIT;
}

function sendError(res: Response, error: unknown): void {
  if (error instanceof FinanceError) {
    res.status(error.status).json({ error: error.code, message: error.message });
    return;
  }
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'finance_route_failed',
      message: error instanceof Error ? error.message : 'Unknown finance error',
      at: new Date().toISOString(),
    })
  );
  res.status(500).json({ error: 'FINANCE_UNAVAILABLE', message: 'Financial service is temporarily unavailable.' });
}

function asyncRoute(
  handler: (req: Request, res: Response) => Promise<void> | void
): (req: Request, res: Response) => void {
  return (req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => sendError(res, error));
  };
}

function requireFinance(module: 'finance' | 'refunds' | 'supplier_payouts', action: 'view' | 'create' | 'approve' | 'reject' | 'refund' | 'payout') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const principal = getPrincipal(req);
    if (!principal) {
      res.status(401).json({ error: 'AUTHENTICATION_REQUIRED', message: 'Sign in to continue.' });
      return;
    }
    if (!hasAdminPermission(principal, module, action)) {
      res.status(403).json({
        error: 'INSUFFICIENT_PERMISSION',
        message: `Missing ${action} permission for ${module}.`,
      });
      return;
    }
    if (req.method !== 'GET' && !isValidCsrf(principal, req)) {
      res.status(403).json({ error: 'INVALID_CSRF_TOKEN', message: 'Security token mismatch.' });
      return;
    }
    if (req.method !== 'GET' && isDemoMutation(principal)) {
      res.status(403).json({
        error: 'DEMO_READ_ONLY',
        message: 'Demo administrators have read-only access. No financial transaction is performed.',
      });
      return;
    }
    (req as Request & { adminPrincipal: AdminPrincipal }).adminPrincipal = principal;
    next();
  };
}

function actorFrom(req: Request): FinanceActor {
  const principal = (req as Request & { adminPrincipal?: AdminPrincipal }).adminPrincipal ?? getPrincipal(req);
  const actor = principal ? principalActor(principal) : null;
  return {
    id: actor?.id ?? 'unauthenticated',
    name: actor?.name ?? 'unauthenticated',
    role: actor?.role ?? 'public',
    isDemo: actor?.isDemo ?? false,
  };
}

function limitFrom(req: Request, fallback: number, max: number): number {
  const raw = Number(req.query.limit);
  return Number.isFinite(raw) ? Math.min(Math.max(Math.floor(raw), 1), max) : fallback;
}

export function registerFinanceRoutes(app: express.Express, options: FinanceRouteOptions): void {
  app.post(
    '/api/finance/rfq-payments',
    asyncRoute(async (req, res) => {
      if (publicRateLimited(req)) {
        res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many unlock requests. Try again later.' });
        return;
      }
      const payload = body(req);
      const quoteId = text(payload.quoteId, 120);
      const vendorId = text(payload.vendorId, 120);
      const requestedMethod = text(payload.method, 30) ?? 'manual';
      const method = requestedMethod === 'stripe_checkout' || requestedMethod === 'card'
        ? 'stripe_checkout'
        : 'manual';
      const key = requestIdempotency(req);
      if (!quoteId || !vendorId || !key) {
        res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Quote ID, vendor ID and an Idempotency-Key are required.',
        });
        return;
      }
      const rawCategory = text(payload.category, 40);
      const category = PRODUCT_CATEGORIES.find((item) => item === rawCategory);
      const stripe = method === 'stripe_checkout' ? options.getStripeClient() : null;
      if (method === 'stripe_checkout' && !stripe) {
        res.status(503).json({
          error: 'PAYMENT_PROVIDER_UNAVAILABLE',
          message: 'Card checkout is not configured on the server. Use a verified manual payment instruction instead.',
        });
        return;
      }

      const created = createRfqPaymentRequest(
        {
          quoteId,
          vendorId,
          method,
          declaredBudgetKes: numberValue(payload.declaredBudgetKes),
          budgetMinKes: numberValue(payload.budgetMinKes),
          budgetMaxKes: numberValue(payload.budgetMaxKes),
          category,
          idempotencyKey: key,
          createdBy: 'seller_portal',
        },
        options.getConfig()
      );
      if (!created.duplicate) {
        recordAudit({
          actorName: 'seller_portal',
          actorRole: 'unauthenticated',
          action: 'rfq_payment_requested',
          entityType: 'finance',
          entityId: created.payment.id,
          details: `${quoteId} · ${created.payment.amountMinor} minor units · ${method}`,
          severity: 'info',
        });
      }

      if (method === 'manual') {
        res.status(created.duplicate ? 200 : 201).json({
          payment: created.payment,
          duplicate: created.duplicate,
          checkoutUrl: null,
        });
        return;
      }

      const session = await stripe!.checkout.sessions.create(
        {
          mode: 'payment',
          customer_email: text(payload.vendorEmail, 200),
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: 'kes',
                unit_amount: created.payment.amountMinor,
                product_data: {
                  name: `Atelier Pavilion · RFQ unlock ${quoteId}`,
                  description: 'One-time fee to reveal verified customer contact details for this RFQ.',
                },
              },
            },
          ],
          metadata: {
            kind: 'rfq_unlock',
            paymentRequestId: created.payment.id,
            quoteId,
            vendorId,
          },
          success_url: `${options.safeBaseUrl}/?rfq_payment_session={CHECKOUT_SESSION_ID}#/seller`,
          cancel_url: `${options.safeBaseUrl}/?rfq_payment_cancelled=1#/seller`,
        },
        { idempotencyKey: `rfq-unlock-${key}` }
      );
      if (!session.url) {
        throw new FinanceError('CHECKOUT_URL_MISSING', 502, 'Stripe did not return a checkout URL.');
      }
      attachProviderReference(created.payment.id, session.id);
      res.status(created.duplicate ? 200 : 201).json({
        payment: { ...created.payment, providerReference: session.id },
        duplicate: created.duplicate,
        checkoutUrl: session.url,
        sessionId: session.id,
      });
    })
  );

  app.get('/api/finance/unlocks', (req, res) => {
    const quoteId = text(req.query.quoteId, 120);
    const vendorId = text(req.query.vendorId, 120);
    res.setHeader('Cache-Control', 'no-store');
    if (!vendorId) {
      res.status(400).json({ error: 'INVALID_INPUT', message: 'Vendor identifier is required.' });
      return;
    }
    if (quoteId) {
      res.json(getUnlockStatus(quoteId, vendorId));
      return;
    }
    // Supplier portal cache refresh. No payment is created or unlocked here;
    // the supplier can only see records for the vendor identifier it supplies.
    res.json({ payments: getPaymentsForVendor(vendorId, 1000) });
  });

  app.get('/api/finance/summary', requireFinance('finance', 'view'), (req, res) => {
    const ledger = getLedger(2000);
    const byAccount = ledger.reduce<Record<string, number>>((acc, entry) => {
      const signed = entry.direction === 'debit' ? entry.amountMinor : -entry.amountMinor;
      acc[entry.account] = (acc[entry.account] ?? 0) + signed;
      return acc;
    }, {});
    res.json({
      ledgerEntries: ledger.length,
      accountBalancesMinor: byAccount,
      payments: getPaymentRequests(1000).length,
      refunds: getRefunds(1000).length,
      payouts: getPayouts(1000).length,
    });
  });

  app.get('/api/finance/ledger', requireFinance('finance', 'view'), (req, res) => {
    res.json({ entries: getLedger(limitFrom(req, 300, 2000)) });
  });

  app.get('/api/finance/payments', requireFinance('finance', 'view'), (req, res) => {
    res.json({ payments: getPaymentRequests(limitFrom(req, 200, 1000)) });
  });

  app.get('/api/finance/refunds', requireFinance('refunds', 'view'), (req, res) => {
    res.json({ refunds: getRefunds(limitFrom(req, 200, 1000)) });
  });

  app.get('/api/finance/payouts', requireFinance('supplier_payouts', 'view'), (req, res) => {
    res.json({ payouts: getPayouts(limitFrom(req, 200, 1000)) });
  });

  app.get('/api/finance/reconciliation', requireFinance('finance', 'view'), (req, res) => {
    const events = options.readStripeEvents().map((entry): ReconciliationEvent => ({
      id: String(entry.id ?? ''),
      type: String(entry.type ?? ''),
      paymentRequestId:
        typeof entry.paymentRequestId === 'string' ? entry.paymentRequestId : undefined,
      providerReference:
        typeof entry.sessionId === 'string' ? entry.sessionId : undefined,
      amountMinor: typeof entry.amountTotal === 'number' ? entry.amountTotal : undefined,
      currency: typeof entry.currency === 'string' ? entry.currency : undefined,
    }));
    res.json(reconcileProviderEvents(events));
  });

  app.post(
    '/api/finance/payments/:id/verify',
    requireFinance('finance', 'approve'),
    (req, res) => {
      try {
        const evidenceReference = text(body(req).evidenceReference, 200);
        if (!evidenceReference) {
          res.status(400).json({
            error: 'EVIDENCE_REQUIRED',
            message: 'A payment evidence reference is required before manual verification.',
          });
          return;
        }
        const payment = verifyManualPayment(req.params.id, evidenceReference, actorFrom(req));
        res.json({ payment });
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  app.post(
    '/api/finance/payments/:id/fail',
    requireFinance('finance', 'reject'),
    (req, res) => {
      try {
        const reason = text(body(req).reason, 300);
        if (!reason) {
          res.status(400).json({ error: 'REASON_REQUIRED', message: 'A failure reason is required.' });
          return;
        }
        res.json({ payment: failPayment(req.params.id, reason, actorFrom(req)) });
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  app.post(
    '/api/finance/refunds',
    requireFinance('refunds', 'refund'),
    (req, res) => {
      try {
        const payload = body(req);
        const key = requestIdempotency(req);
        const paymentId = text(payload.paymentId, 120);
        const reason = text(payload.reason, 500);
        const amountMinor = payload.amountMinor;
        if (!paymentId || !reason || !key || !Number.isSafeInteger(amountMinor)) {
          res.status(400).json({
            error: 'INVALID_REFUND',
            message: 'Payment ID, positive integer amountMinor, reason and Idempotency-Key are required.',
          });
          return;
        }
        res.status(201).json({
          refund: createRefund({
            paymentId,
            amountMinor: amountMinor as number,
            reason,
            idempotencyKey: key,
            requestedBy: actorFrom(req),
          }),
        });
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  app.post(
    '/api/finance/refunds/:id/approve',
    requireFinance('refunds', 'approve'),
    (req, res) => {
      try {
        res.json(approveRefund(req.params.id, actorFrom(req), text(body(req).note, 300)));
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  app.post(
    '/api/finance/refunds/:id/reject',
    requireFinance('refunds', 'reject'),
    (req, res) => {
      try {
        res.json({ refund: rejectRefund(req.params.id, actorFrom(req), text(body(req).note, 300)) });
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  app.post(
    '/api/finance/payouts',
    requireFinance('supplier_payouts', 'payout'),
    (req, res) => {
      try {
        const payload = body(req);
        const vendorId = text(payload.vendorId, 120);
        const bankReference = text(payload.bankReference, 200);
        const key = requestIdempotency(req);
        if (!vendorId || !bankReference || !key || !Number.isSafeInteger(payload.amountMinor)) {
          res.status(400).json({
            error: 'INVALID_PAYOUT',
            message: 'Vendor ID, positive integer amountMinor, payout reference and Idempotency-Key are required.',
          });
          return;
        }
        const payout = schedulePayout({
          vendorId,
          amountMinor: payload.amountMinor as number,
          bankReference,
          idempotencyKey: key,
          requestedBy: actorFrom(req),
        });
        res.status(202).json({
          payout,
          executed: false,
          message: 'Payout scheduled. No funds have been sent because no payout provider is configured.',
        });
      } catch (error) {
        sendError(res, error);
      }
    }
  );

  // Used by the signed Stripe webhook in server.ts. This is intentionally not
  // callable as a public HTTP route: only a verified provider event can apply it.
  app.post('/api/finance/_internal/provider-confirmation', (req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Use the signed Stripe webhook endpoint.' });
  });
}
