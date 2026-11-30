import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import Stripe from 'stripe';
import { registerAdminRoutes } from './src/server/adminRoutes';
import {
  getPrincipal,
  hasAdminPermission,
  principalActor,
  type AdminPrincipal,
} from './src/server/adminAuth';
import { closeDatabase, recordAudit } from './src/server/adminStore';
import { confirmProviderPayment } from './src/server/financeStore';
import { registerFinanceRoutes } from './src/server/financeRoutes';
import { hashValue } from './src/server/security';
import type { RfqFeeConfig } from './src/shared/finance';

type PaidPlanId = 'starter' | 'growth' | 'enterprise';

interface ServerPlanSpec {
  id: PaidPlanId;
  name: string;
  monthlyPriceKes: number;
  unitAmountCents: number;
  description: string;
}

interface ServerPlatformConfig {
  version: number;
  plans: {
    id: string;
    name: string;
    monthlyPriceKes: number;
    maxActiveProducts: number | null;
    features: string[];
    includedQuoteFormats: number;
    isActive: boolean;
  }[];
  rfq: {
    rate: number;
    minFeeKes: number;
    maxFeeKes: number;
    distributionLimit: number;
    fallbackByCategory: Record<string, number>;
  };
  taxRatePercent: number;
  paymentProviderChargesNote: string;
  updatedAt: string;
  updatedBy: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const PLATFORM_CONFIG_PATH = path.resolve(DATA_DIR, 'platform-config.json');
const STRIPE_EVENT_LOG_PATH = path.resolve(DATA_DIR, 'stripe-events.ndjson');
const AUDIT_LOG_PATH = path.resolve(DATA_DIR, 'platform-events.ndjson');

function isPaidPlanId(value: unknown): value is PaidPlanId {
  return value === 'starter' || value === 'growth' || value === 'enterprise';
}

function defaultServerPlatformConfig(): ServerPlatformConfig {
  return {
    version: 1,
    plans: [
      {
        id: 'starter',
        name: 'Starter',
        monthlyPriceKes: 1000,
        maxActiveProducts: 15,
        features: ['Business profile', 'Storefront', 'Basic inventory'],
        includedQuoteFormats: 3,
        isActive: true,
      },
      {
        id: 'growth',
        name: 'Growth',
        monthlyPriceKes: 2500,
        maxActiveProducts: 75,
        features: ['Everything in Starter', 'Advanced inventory', 'Up to 3 staff accounts'],
        includedQuoteFormats: 10,
        isActive: true,
      },
      {
        id: 'enterprise',
        name: 'Business Pro',
        monthlyPriceKes: 4000,
        maxActiveProducts: 250,
        features: ['Everything in Growth', 'Up to 10 staff accounts', 'Priority support'],
        includedQuoteFormats: 10,
        isActive: true,
      },
    ],
    rfq: {
      rate: 0.005,
      minFeeKes: 50,
      maxFeeKes: 3000,
      distributionLimit: 8,
      fallbackByCategory: {},
    },
    taxRatePercent: 0,
    paymentProviderChargesNote: '',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  };
}

function loadServerPlatformConfig(): ServerPlatformConfig {
  try {
    const raw = fs.readFileSync(PLATFORM_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as ServerPlatformConfig;
    if (Array.isArray(parsed.plans) && parsed.rfq) return parsed;
  } catch {
    // Fall through to defaults when the config file is unavailable.
  }
  return defaultServerPlatformConfig();
}

function getServerPlan(planId: PaidPlanId): ServerPlanSpec {
  const plan = loadServerPlatformConfig().plans.find((item) => item.id === planId);
  const price = plan?.monthlyPriceKes ?? 0;
  return {
    id: planId,
    name: plan?.name ?? planId,
    monthlyPriceKes: price,
    unitAmountCents: Math.round(price * 100),
    description:
      plan?.features.join(' · ').slice(0, 900) ??
      `Atelier Pavilion ${planId} monthly subscription`,
  };
}

function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;
  return new Stripe(secretKey);
}

/**
 * Provider redirect origins are server configuration only. Request headers and
 * request bodies are never trusted here: an attacker-controlled origin could
 * otherwise redirect a Checkout session to a lookalike domain.
 */
function resolveSafeBaseUrl(): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
          throw new Error('APP_URL must use HTTPS in production');
        }
        return parsed.origin;
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'production') throw error;
    }
  }
  return 'http://localhost:3000';
}

function isValidPaidPlanId(value: unknown): value is PaidPlanId {
  if (!isPaidPlanId(value)) return false;
  const plan = loadServerPlatformConfig().plans.find((item) => item.id === value);
  return Boolean(plan?.isActive && plan.monthlyPriceKes > 0);
}

function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 3 && trimmed.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

const FINANCE_ACTIONS = new Set([
  'verify_rfq_payment',
  'fail_rfq_payment',
  'request_rfq_refund',
  'approve_approval',
  'reject_approval',
]);

const OPERATIONS_ACTIONS = new Set([
  'update_platform_config',
  'invite_employee',
  'update_employee',
]);

function isValidConfigPayload(value: unknown): value is ServerPlatformConfig {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as ServerPlatformConfig;
  if (!Array.isArray(candidate.plans) || candidate.plans.length < 4) return false;
  const ids = new Set<string>();
  for (const plan of candidate.plans) {
    if (
      typeof plan.id !== 'string' ||
      !plan.id.trim() ||
      ids.has(plan.id) ||
      typeof plan.name !== 'string' ||
      !Number.isFinite(plan.monthlyPriceKes) ||
      plan.monthlyPriceKes < 0 ||
      !(plan.maxActiveProducts === null || Number.isInteger(plan.maxActiveProducts)) ||
      (plan.maxActiveProducts !== null && plan.maxActiveProducts < 0) ||
      !Array.isArray(plan.features) ||
      !Number.isInteger(plan.includedQuoteFormats) ||
      typeof plan.isActive !== 'boolean'
    ) {
      return false;
    }
    ids.add(plan.id);
  }
  const rfq = candidate.rfq;
  if (
    !rfq ||
    !Number.isFinite(rfq.rate) ||
    rfq.rate <= 0 ||
    !Number.isFinite(rfq.minFeeKes) ||
    rfq.minFeeKes <= 0 ||
    !Number.isFinite(rfq.maxFeeKes) ||
    rfq.maxFeeKes < rfq.minFeeKes ||
    !Number.isInteger(rfq.distributionLimit) ||
    rfq.distributionLimit < 1 ||
    !rfq.fallbackByCategory ||
    typeof rfq.fallbackByCategory !== 'object'
  ) {
    return false;
  }
  return Number.isFinite(candidate.taxRatePercent) && candidate.taxRatePercent >= 0;
}

function appendNdjson(filePath: string, entry: Record<string, unknown>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, `${JSON.stringify(entry)}\n`, 'utf8');
}

function readNdjson(filePath: string, limit: number): Record<string, unknown>[] {
  try {
    return fs
      .readFileSync(filePath, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .reverse()
      .slice(0, limit);
  } catch {
    return [];
  }
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function logProviderError(label: string, err: unknown): void {
  console.error(
    JSON.stringify({
      level: 'error',
      event: label,
      message: err instanceof Error ? err.message : 'Unknown provider error',
      at: new Date().toISOString(),
    })
  );
}

function isValidAuthorizationPayload(value: unknown): value is {
  action: string;
  entityType: string;
  entityId: string;
  details: string;
} {
  if (!value || typeof value !== 'object') return false;
  const body = value as Record<string, unknown>;
  return (
    typeof body.action === 'string' &&
    body.action.trim().length > 0 &&
    typeof body.entityType === 'string' &&
    body.entityType.trim().length > 0 &&
    typeof body.entityId === 'string' &&
    body.entityId.trim().length > 0 &&
    typeof body.details === 'string'
  );
}

const ACTION_PERMISSIONS: Record<
  string,
  { module: Parameters<typeof hasAdminPermission>[1]; action: Parameters<typeof hasAdminPermission>[2] }
> = {
  verify_rfq_payment: { module: 'finance', action: 'approve' },
  fail_rfq_payment: { module: 'finance', action: 'reject' },
  request_rfq_refund: { module: 'refunds', action: 'create' },
  approve_approval: { module: 'finance', action: 'approve' },
  reject_approval: { module: 'finance', action: 'reject' },
  update_platform_config: { module: 'settings', action: 'configure' },
  invite_employee: { module: 'staff', action: 'create' },
  update_employee: { module: 'staff', action: 'edit' },
};

function legacyScopeAllows(scope: 'admin' | 'finance' | 'operations', action: string): boolean {
  if (scope === 'admin') return true;
  if (scope === 'finance') return FINANCE_ACTIONS.has(action);
  return OPERATIONS_ACTIONS.has(action);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' data: blob: https:",
          "connect-src 'self'",
          "frame-ancestors 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ')
      );
    }
    next();
  });

  // Stripe Webhook (requires raw body before express.json)
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    (req, res) => {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
      if (!stripe || !webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook not configured' });
        return;
      }

      const signature = req.headers['stripe-signature'];
      if (typeof signature !== 'string' || !signature) {
        res.status(400).json({ error: 'Missing stripe-signature header' });
        return;
      }

      try {
        const event = stripe.webhooks.constructEvent(
          req.body,
          signature,
          webhookSecret
        );
        const alreadyLogged = readNdjson(STRIPE_EVENT_LOG_PATH, 2000).some(
          (entry) => entry.id === event.id
        );
        const object = toRecord(event.data.object);
        const metadata = toRecord(object.metadata);
        const subscriptionMetadata = toRecord(
          toRecord(object.subscription_details).metadata
        );
        if (!alreadyLogged) {
          appendNdjson(STRIPE_EVENT_LOG_PATH, {
            id: event.id,
            type: event.type,
            created: event.created,
            receivedAt: new Date().toISOString(),
            verified: true,
            live: event.livemode,
            customerId: readString(object.customer),
            subscriptionId: readString(object.subscription) ?? readString(object.id),
            paymentStatus: readString(object.payment_status),
            sessionStatus: readString(object.status),
            amountTotal:
              typeof object.amount_total === 'number' ? object.amount_total : undefined,
            currency: readString(object.currency),
            vendorId: readString(metadata.vendorId) ?? readString(subscriptionMetadata.vendorId),
            planId: readString(metadata.planId) ?? readString(subscriptionMetadata.planId),
            paymentRequestId: readString(metadata.paymentRequestId),
            kind: readString(metadata.kind),
            sessionId: readString(object.id),
          });
          appendNdjson(AUDIT_LOG_PATH, {
            id: `AUD-${event.id}`,
            at: new Date().toISOString(),
            actor: 'stripe_webhook',
            action: 'Verified Stripe event received',
            entityType: 'stripe_event',
            entityId: event.id,
            details: event.type,
          });
        }

        // A verified provider event, never a client state change, is the only
        // thing that can move a card-funded RFQ unlock to verified.
        let financeApplied = false;
        let financeDuplicate = false;
        let financeError: string | undefined;
        if (
          event.type === 'checkout.session.completed' &&
          readString(metadata.kind) === 'rfq_unlock'
        ) {
          const paymentRequestId = readString(metadata.paymentRequestId);
          const amountMinor = object.amount_total;
          const currency = readString(object.currency);
          if (
            !paymentRequestId ||
            !Number.isSafeInteger(amountMinor) ||
            typeof amountMinor !== 'number' ||
            amountMinor <= 0 ||
            !currency
          ) {
            financeError = 'INCOMPLETE_PROVIDER_EVENT';
          } else {
            try {
              const result = confirmProviderPayment({
                paymentId: paymentRequestId,
                eventId: event.id,
                providerReference: readString(object.id) ?? event.id,
                amountMinor,
                currency,
                payloadHash: hashValue(JSON.stringify(event)),
              });
              financeApplied = true;
              financeDuplicate = result.duplicate;
            } catch (error) {
              financeError =
                error instanceof Error && error.name === 'FinanceError'
                  ? error.message
                  : 'FINANCE_APPLY_FAILED';
              logProviderError('stripe_finance_apply_failed', error);
            }
          }
        }
        res.json({
          received: true,
          type: event.type,
          duplicate: alreadyLogged,
          financeApplied,
          financeDuplicate,
          ...(financeError ? { financeError } : {}),
        });
      } catch {
        res.status(400).json({ error: 'Invalid webhook signature' });
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  registerAdminRoutes(app, isProd);
  const safeBaseUrl = resolveSafeBaseUrl();
  registerFinanceRoutes(app, {
    isProduction: isProd,
    getConfig: () => {
      const config = loadServerPlatformConfig();
      return {
        rate: config.rfq.rate,
        minFeeKes: config.rfq.minFeeKes,
        maxFeeKes: config.rfq.maxFeeKes,
        fallbackByCategory: config.rfq.fallbackByCategory as RfqFeeConfig['fallbackByCategory'],
      };
    },
    getStripeClient,
    safeBaseUrl,
    readStripeEvents: () => readNdjson(STRIPE_EVENT_LOG_PATH, 2000),
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      at: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  app.get('/api/ready', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ready: true, adminAuthentication: 'sqlite-session-store' });
  });

  // Check whether server-side Stripe secret key is configured (never exposes secrets)
  app.get('/api/stripe/status', (_req, res) => {
    const key = process.env.STRIPE_SECRET_KEY?.trim() ?? '';
    const configured = key.length > 0;
    const mode = !configured
      ? 'unconfigured'
      : key.startsWith('sk_live_')
        ? 'live'
        : 'test';

    res.json({
      configured,
      mode,
      webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
    });
  });

  // Centrally configurable platform pricing. Public read, token-protected write.
  app.get('/api/platform/config', (_req, res) => {
    res.json(loadServerPlatformConfig());
  });

  app.post('/api/platform/authorize-action', (req, res) => {
    const principal = getPrincipal(req);
    if (!principal) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'An authenticated administrator session or server token is required.',
      });
      return;
    }
    if (!isValidAuthorizationPayload(req.body)) {
      res.status(400).json({ error: 'INVALID_ACTION', message: 'Invalid authorization payload.' });
      return;
    }
    const body = req.body;
    const required = ACTION_PERMISSIONS[body.action];
    const allowed = required
      ? principal.kind === 'session'
        ? hasAdminPermission(principal, required.module, required.action)
        : legacyScopeAllows(principal.scope, body.action)
      : principal.kind === 'session'
        ? false
        : legacyScopeAllows(principal.scope, body.action);
    if (!allowed) {
      res.status(403).json({
        error: 'INSUFFICIENT_PERMISSION',
        message: 'This administrator cannot authorize that action.',
      });
      return;
    }
    if (principal.isDemo) {
      res.status(403).json({
        error: 'DEMO_READ_ONLY',
        message: 'Demo administrators cannot authorize financial or privileged mutations.',
      });
      return;
    }

    const actor = principalActor(principal);
    appendNdjson(AUDIT_LOG_PATH, {
      at: new Date().toISOString(),
      actor: actor.name,
      actorId: actor.id,
      actorRole: actor.role,
      action: body.action,
      entityType: body.entityType,
      entityId: body.entityId,
      details: body.details.slice(0, 500),
      serverAuthorized: true,
      authenticatedVia: principal.kind,
    });
    recordAudit({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: `authorized_${body.action}`,
      entityType: body.entityType,
      entityId: body.entityId,
      details: body.details,
      severity: body.action.includes('refund') || body.action.includes('payout') ? 'critical' : 'warning',
      isDemo: actor.isDemo,
    });
    res.json({
      authorized: true,
      scope: principal.kind === 'token' ? principal.scope : principal.role,
      actor: actor.name,
    });
  });

  app.post('/api/platform/config', (req, res) => {
    const principal = getPrincipal(req);
    const canConfigure = principal
      ? principal.kind === 'session'
        ? hasAdminPermission(principal, 'settings', 'configure')
        : principal.scope === 'admin' || principal.scope === 'operations'
      : false;
    if (!canConfigure || !principal) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Administrative configuration permission required.',
      });
      return;
    }
    if (principal.isDemo) {
      res.status(403).json({
        error: 'DEMO_READ_ONLY',
        message: 'Demo administrators cannot change pricing configuration.',
      });
      return;
    }
    if (!isValidConfigPayload(req.body)) {
      res.status(400).json({ error: 'INVALID_CONFIG', message: 'Invalid platform configuration.' });
      return;
    }
    const actor = principalActor(principal);
    const nextConfig: ServerPlatformConfig = {
      ...req.body,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.name,
    };
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tempPath = `${PLATFORM_CONFIG_PATH}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(nextConfig, null, 2));
      fs.renameSync(tempPath, PLATFORM_CONFIG_PATH);
      appendNdjson(AUDIT_LOG_PATH, {
        at: new Date().toISOString(),
        actor: actor.name,
        actorId: actor.id,
        actorRole: actor.role,
        action: 'Updated platform configuration',
        entityType: 'platform_config',
        entityId: 'main',
        details: `Plans: ${nextConfig.plans.length}; RFQ rate: ${nextConfig.rfq.rate}`,
      });
      recordAudit({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'platform_config_updated',
        entityType: 'platform_config',
        entityId: 'main',
        details: `Plans: ${nextConfig.plans.length}; RFQ rate: ${nextConfig.rfq.rate}`,
        severity: 'warning',
      });
      res.json(nextConfig);
    } catch {
      res.status(500).json({ error: 'CONFIG_WRITE_FAILED', message: 'Unable to save configuration.' });
    }
  });

  app.get('/api/platform/events', (req, res) => {
    const principal = getPrincipal(req);
    const canRead = principal
      ? principal.kind === 'session'
        ? hasAdminPermission(principal, 'audit', 'view')
        : Boolean(principal.scope)
      : false;
    if (!canRead || !principal) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'Audit access permission required.' });
      return;
    }
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw)
      ? Math.min(Math.max(Math.round(limitRaw), 1), 500)
      : 100;
    res.json({
      stripeEvents: readNdjson(STRIPE_EVENT_LOG_PATH, limit),
      auditEvents: readNdjson(AUDIT_LOG_PATH, limit),
    });
  });

  // Create a Stripe Checkout Session for a configured paid monthly subscription
  app.post('/api/stripe/create-checkout-session', async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'STRIPE_NOT_CONFIGURED',
        message:
          'Add STRIPE_SECRET_KEY in Settings -> Secrets to enable live Stripe monthly subscriptions.',
      });
      return;
    }

    const { planId, vendorId, vendorName, vendorEmail } =
      (req.body ?? {}) as Record<string, unknown>;

    if (!isValidPaidPlanId(planId)) {
      res.status(400).json({
        error: 'INVALID_PLAN',
        message: 'Select an active paid subscription plan.',
      });
      return;
    }

    if (
      typeof vendorId !== 'string' ||
      vendorId.trim().length === 0 ||
      vendorId.trim().length > 120
    ) {
      res.status(400).json({
        error: 'INVALID_VENDOR',
        message: 'A valid shop identifier is required.',
      });
      return;
    }

    const safeVendorId = vendorId.trim();
    const safeVendorName =
      typeof vendorName === 'string' && vendorName.trim().length > 0
        ? vendorName.trim().slice(0, 120)
        : 'Atelier Pavilion Partner';
    const plan = getServerPlan(planId);
    const baseUrl = resolveSafeBaseUrl();

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: isValidEmail(vendorEmail) ? vendorEmail.trim() : undefined,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: 'kes',
              unit_amount: plan.unitAmountCents,
              recurring: { interval: 'month' },
              product_data: {
                name: `Atelier Pavilion · ${plan.name} (${safeVendorName})`,
                description: plan.description,
              },
            },
          },
        ],
        metadata: {
          vendorId: safeVendorId,
          vendorName: safeVendorName,
          planId: plan.id,
        },
        subscription_data: {
          metadata: {
            vendorId: safeVendorId,
            vendorName: safeVendorName,
            planId: plan.id,
          },
        },
        success_url: `${baseUrl}/?stripe_session_id={CHECKOUT_SESSION_ID}#/seller`,
        cancel_url: `${baseUrl}/?stripe_cancelled=1#/seller`,
      });

      if (!session.url) {
        res.status(502).json({
          error: 'CHECKOUT_URL_MISSING',
          message: 'Stripe did not return a checkout URL.',
        });
        return;
      }

      res.json({
        sessionId: session.id,
        url: session.url,
      });
    } catch (err) {
      logProviderError('stripe_checkout_failed', err);
      res.status(502).json({
        error: 'STRIPE_API_ERROR',
        message: 'Stripe Checkout is temporarily unavailable.',
      });
    }
  });

  // Verify a completed Stripe Checkout session before activating premium features
  app.get('/api/stripe/verify-session', async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        verified: false,
        error: 'STRIPE_NOT_CONFIGURED',
        message: 'Stripe secret key is not configured on the server.',
      });
      return;
    }

    const rawSessionId = req.query.session_id;
    if (
      typeof rawSessionId !== 'string' ||
      !/^cs_(test|live)_[A-Za-z0-9_]+$/.test(rawSessionId.trim())
    ) {
      res.status(400).json({
        verified: false,
        error: 'INVALID_SESSION_ID',
        message: 'Invalid Stripe checkout session identifier.',
      });
      return;
    }

    const sessionId = rawSessionId.trim();

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const isPaid =
        session.payment_status === 'paid' ||
        session.payment_status === 'no_payment_required';
      const isComplete = session.status === 'complete';
      const planId = session.metadata?.planId;
      const vendorId = session.metadata?.vendorId;

      if (!isPaid || !isComplete || !isValidPaidPlanId(planId) || !vendorId) {
        res.status(402).json({
          verified: false,
          paymentStatus: session.payment_status,
          sessionStatus: session.status,
          message: 'Stripe checkout payment is not completed yet.',
        });
        return;
      }

      const plan = getServerPlan(planId);
      const subscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription?.id;
      const customerId =
        typeof session.customer === 'string'
          ? session.customer
          : session.customer?.id;

      res.json({
        verified: true,
        sessionId: session.id,
        vendorId,
        planId,
        amountKes: plan.monthlyPriceKes,
        customerId: customerId ?? null,
        subscriptionId: subscriptionId ?? null,
        paymentStatus: session.payment_status,
      });
    } catch (err) {
      logProviderError('stripe_verify_failed', err);
      res.status(502).json({
        verified: false,
        error: 'STRIPE_VERIFY_FAILED',
        message: 'Unable to verify the payment session right now.',
      });
    }
  });

  // Schedule cancellation at period end for an active Stripe subscription
  app.post('/api/stripe/cancel-subscription', async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'STRIPE_NOT_CONFIGURED',
        message: 'Stripe secret key is not configured on the server.',
      });
      return;
    }

    const { subscriptionId, vendorId } = (req.body ?? {}) as Record<string, unknown>;
    if (
      typeof subscriptionId !== 'string' ||
      !/^sub_[A-Za-z0-9_]+$/.test(subscriptionId.trim()) ||
      typeof vendorId !== 'string' ||
      vendorId.trim().length === 0
    ) {
      res.status(400).json({
        error: 'INVALID_SUBSCRIPTION_REQUEST',
        message: 'Valid Stripe subscription ID and shop ID are required.',
      });
      return;
    }

    try {
      const existing = await stripe.subscriptions.retrieve(subscriptionId.trim());
      if (
        existing.metadata?.vendorId &&
        existing.metadata.vendorId !== vendorId.trim()
      ) {
        res.status(403).json({
          error: 'VENDOR_MISMATCH',
          message: 'Subscription does not belong to the active shop.',
        });
        return;
      }

      const updated = await stripe.subscriptions.update(subscriptionId.trim(), {
        cancel_at_period_end: true,
      });
      res.json({
        canceledAtPeriodEnd: updated.cancel_at_period_end,
        status: updated.status,
      });
    } catch (err) {
      logProviderError('stripe_cancel_failed', err);
      res.status(502).json({
        error: 'STRIPE_CANCEL_FAILED',
        message: 'Unable to update the subscription right now.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const cwdDistDir = path.resolve(process.cwd(), 'dist');
    const bundledDistDir = path.resolve(__dirname, '..', 'dist');
    const distDir = fs.existsSync(path.join(cwdDistDir, 'index.html'))
      ? cwdDistDir
      : bundledDistDir;
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logProviderError('unhandled_request_error', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'INTERNAL_ERROR', message: 'The request could not be completed.' });
  });

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(JSON.stringify({ level: 'info', event: 'server_started', port, at: new Date().toISOString() }));
  });

  const shutdown = (signal: string) => {
    console.log(JSON.stringify({ level: 'info', event: 'server_shutdown', signal }));
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  logProviderError('unhandled_rejection', reason);
});
process.on('uncaughtException', (error) => {
  logProviderError('uncaught_exception', error);
});

startServer().catch((err) => {
  logProviderError('server_start_failed', err);
  process.exit(1);
});
