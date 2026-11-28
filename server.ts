import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import Stripe from 'stripe';

type PaidPlanId = 'growth' | 'enterprise';

interface ServerPlanSpec {
  id: PaidPlanId;
  name: string;
  monthlyPriceKes: number;
  unitAmountCents: number;
  description: string;
}

const STRIPE_PLANS: Record<PaidPlanId, ServerPlanSpec> = {
  growth: {
    id: 'growth',
    name: 'Growth Plan',
    monthlyPriceKes: 6500,
    unitAmountCents: 650000,
    description:
      'Up to 10 active rental listings, KES 450 RFQ unlock fee, and all 10 quotation formats (7 premium).',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Plan',
    monthlyPriceKes: 15000,
    unitAmountCents: 1500000,
    description:
      'Unlimited active rental listings, KES 300 RFQ unlock fee, and all 10 quotation formats (7 premium).',
  },
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;
  return new Stripe(secretKey);
}

function resolveSafeBaseUrl(
  req: express.Request,
  candidateOrigin?: unknown
): string {
  const candidates: string[] = [];
  if (typeof candidateOrigin === 'string' && candidateOrigin.trim()) {
    candidates.push(candidateOrigin.trim());
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    candidates.push(appUrl);
  }
  const reqOrigin = req.headers.origin;
  if (typeof reqOrigin === 'string' && reqOrigin.trim()) {
    candidates.push(reqOrigin.trim());
  }
  const host = req.get('host');
  if (host) {
    const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
    candidates.push(`${proto}://${host}`);
  }

  for (const raw of candidates) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Skip invalid URL candidates
    }
  }

  return 'http://localhost:3000';
}

function isValidPaidPlanId(value: unknown): value is PaidPlanId {
  return value === 'growth' || value === 'enterprise';
}

function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 3 && trimmed.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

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
        // Verified Stripe webhook event processed safely
        res.json({ received: true, type: event.type });
      } catch {
        res.status(400).json({ error: 'Invalid webhook signature' });
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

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

  // Create a Stripe Checkout Session for Growth or Enterprise monthly subscription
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

    const { planId, vendorId, vendorName, vendorEmail, returnOrigin } =
      (req.body ?? {}) as Record<string, unknown>;

    if (!isValidPaidPlanId(planId)) {
      res.status(400).json({
        error: 'INVALID_PLAN',
        message: 'Only Growth and Enterprise plans require a paid subscription.',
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
    const plan = STRIPE_PLANS[planId];
    const baseUrl = resolveSafeBaseUrl(req, returnOrigin);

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
                name: `Atelier Pavilion — ${plan.name} (${safeVendorName})`,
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
      const msg =
        err instanceof Error ? err.message : 'Unable to initialize Stripe Checkout.';
      res.status(502).json({
        error: 'STRIPE_API_ERROR',
        message: msg,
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

      const plan = STRIPE_PLANS[planId];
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
      const msg =
        err instanceof Error ? err.message : 'Unable to verify Stripe session.';
      res.status(502).json({
        verified: false,
        error: 'STRIPE_VERIFY_FAILED',
        message: msg,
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
      const msg =
        err instanceof Error ? err.message : 'Unable to update Stripe subscription.';
      res.status(502).json({
        error: 'STRIPE_CANCEL_FAILED',
        message: msg,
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Atelier Pavilion server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
