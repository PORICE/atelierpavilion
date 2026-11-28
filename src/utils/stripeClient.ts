export type StripeConfigMode = 'live' | 'test' | 'unconfigured';

export interface StripeStatusResponse {
  configured: boolean;
  mode: StripeConfigMode;
  webhookConfigured: boolean;
}

export interface CreateCheckoutResponse {
  sessionId: string;
  url: string;
}

export interface VerifyStripeSessionResponse {
  verified: boolean;
  sessionId?: string;
  vendorId?: string;
  planId?: 'growth' | 'enterprise';
  amountKes?: number;
  customerId?: string | null;
  subscriptionId?: string | null;
  paymentStatus?: string;
  message?: string;
}

function isSafeStripeCheckoutUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'checkout.stripe.com' ||
        parsed.hostname.endsWith('.stripe.com'))
    );
  } catch {
    return false;
  }
}

export async function fetchStripeStatus(): Promise<StripeStatusResponse> {
  try {
    const res = await fetch('/api/stripe/status');
    if (!res.ok) {
      return { configured: false, mode: 'unconfigured', webhookConfigured: false };
    }
    return (await res.json()) as StripeStatusResponse;
  } catch {
    return { configured: false, mode: 'unconfigured', webhookConfigured: false };
  }
}

export async function createStripeCheckoutSession(params: {
  planId: 'growth' | 'enterprise';
  vendorId: string;
  vendorName: string;
  vendorEmail?: string;
}): Promise<CreateCheckoutResponse> {
  const res = await fetch('/api/stripe/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      returnOrigin: window.location.origin,
    }),
  });

  const data = (await res.json()) as Partial<CreateCheckoutResponse> & {
    message?: string;
    error?: string;
  };

  if (!res.ok || !data.url || !data.sessionId) {
    throw new Error(
      data.message || 'Unable to start Stripe Checkout for this subscription.'
    );
  }

  if (!isSafeStripeCheckoutUrl(data.url)) {
    throw new Error('Received an unexpected checkout URL from server.');
  }

  return {
    sessionId: data.sessionId,
    url: data.url,
  };
}

export async function verifyStripeSession(
  sessionId: string
): Promise<VerifyStripeSessionResponse> {
  const res = await fetch(
    `/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`
  );
  const data = (await res.json()) as VerifyStripeSessionResponse;
  if (!res.ok && !data.message) {
    return { verified: false, message: 'Unable to verify Stripe payment session.' };
  }
  return data;
}

export async function cancelStripeSubscription(
  vendorId: string,
  subscriptionId: string
): Promise<{ canceledAtPeriodEnd: boolean; status: string }> {
  const res = await fetch('/api/stripe/cancel-subscription', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vendorId, subscriptionId }),
  });
  const data = (await res.json()) as {
    canceledAtPeriodEnd?: boolean;
    status?: string;
    message?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || 'Unable to cancel Stripe subscription.');
  }
  return {
    canceledAtPeriodEnd: Boolean(data.canceledAtPeriodEnd),
    status: data.status ?? 'active',
  };
}
