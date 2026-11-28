import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatCurrency, getListingPlan } from '../utils/pricing';
import { getQuoteTemplate } from '../utils/quoteTemplates';
import { ShopBrandMark } from './ShopBrandMark';

type DetectedCardBrand = 'Visa' | 'Mastercard' | 'American Express' | 'Card';

interface SampleCardPreset {
  id: string;
  label: string;
  brand: DetectedCardBrand;
  number: string;
  last4: string;
  expiry: string;
  cvc: string;
  outcome: 'succeeds' | 'declined';
}

const SAMPLE_CARD_PRESETS: SampleCardPreset[] = [
  {
    id: 'visa',
    label: 'Visa Sample',
    brand: 'Visa',
    number: '4242 4242 4242 4242',
    last4: '4242',
    expiry: '12/28',
    cvc: '424',
    outcome: 'succeeds',
  },
  {
    id: 'mastercard',
    label: 'Mastercard Sample',
    brand: 'Mastercard',
    number: '5555 5555 5555 4444',
    last4: '4444',
    expiry: '08/29',
    cvc: '444',
    outcome: 'succeeds',
  },
  {
    id: 'amex',
    label: 'Amex Sample',
    brand: 'American Express',
    number: '3782 822463 10005',
    last4: '0005',
    expiry: '04/28',
    cvc: '1234',
    outcome: 'succeeds',
  },
  {
    id: 'declined',
    label: 'Declined Test Card',
    brand: 'Visa',
    number: '4000 0000 0000 0002',
    last4: '0002',
    expiry: '10/28',
    cvc: '000',
    outcome: 'declined',
  },
];

function detectCardBrand(digits: string): DetectedCardBrand {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  return 'Card';
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  if (/^3[47]/.test(digits)) {
    const trimmed = digits.slice(0, 15);
    const p1 = trimmed.slice(0, 4);
    const p2 = trimmed.slice(4, 10);
    const p3 = trimmed.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
}

const CardNetworkMark: React.FC<{
  brand: 'Visa' | 'Mastercard' | 'American Express';
  active: boolean;
}> = ({ brand, active }) => {
  const borderClass = active
    ? 'border-[#1C4532] bg-[#FAF8F5] opacity-100'
    : 'border-[#E4DDD3] bg-white opacity-55';

  if (brand === 'Visa') {
    return (
      <span
        className={`inline-flex h-7 w-12 items-center justify-center rounded border px-1.5 transition-opacity ${borderClass}`}
        aria-label="Visa"
      >
        <svg viewBox="0 0 48 16" className="h-3.5 w-full" aria-hidden="true">
          <text
            x="24"
            y="12.5"
            textAnchor="middle"
            fill="#1A1F71"
            fontFamily="Georgia, serif"
            fontWeight="700"
            fontStyle="italic"
            fontSize="13"
            letterSpacing="0.5"
          >
            VISA
          </text>
        </svg>
      </span>
    );
  }

  if (brand === 'Mastercard') {
    return (
      <span
        className={`inline-flex h-7 w-12 items-center justify-center rounded border px-1.5 transition-opacity ${borderClass}`}
        aria-label="Mastercard"
      >
        <svg viewBox="0 0 36 22" className="h-4 w-full" aria-hidden="true">
          <circle cx="13" cy="11" r="8" fill="#EB001B" />
          <circle cx="23" cy="11" r="8" fill="#F79E1B" fillOpacity="0.88" />
        </svg>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex h-7 w-12 items-center justify-center rounded border px-1 transition-opacity ${borderClass}`}
      aria-label="American Express"
    >
      <svg viewBox="0 0 48 18" className="h-4 w-full" aria-hidden="true">
        <rect x="1" y="1" width="46" height="16" rx="2" fill="#016FD0" />
        <text
          x="24"
          y="12"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontWeight="700"
          fontSize="8.5"
          letterSpacing="0.6"
        >
          AMEX
        </text>
      </svg>
    </span>
  );
};

export const StripeSampleCheckoutView: React.FC = () => {
  const {
    vendors,
    activeVendorId,
    sampleCheckoutPlanId,
    stripeStatus,
    setActiveView,
    setSellerTab,
    completeSampleStripeSubscription,
  } = useMarketplace();

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0],
    [vendors, activeVendorId]
  );

  const [selectedPlanId, setSelectedPlanId] = useState<'growth' | 'enterprise'>(
    sampleCheckoutPlanId
  );
  const [billingEmail, setBillingEmail] = useState(
    activeVendor?.contactEmail ?? 'billing@atelierpavilion.ke'
  );
  const [cardholderName, setCardholderName] = useState(
    activeVendor?.kycDetails?.directorName ||
      `${activeVendor?.name ?? 'Shop'} Billing`
  );
  const [cardNumber, setCardNumber] = useState(SAMPLE_CARD_PRESETS[0].number);
  const [expiry, setExpiry] = useState(SAMPLE_CARD_PRESETS[0].expiry);
  const [cvc, setCvc] = useState(SAMPLE_CARD_PRESETS[0].cvc);
  const [country, setCountry] = useState('Kenya');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedPlanId(sampleCheckoutPlanId);
  }, [sampleCheckoutPlanId]);

  useEffect(() => {
    if (!activeVendor) return;
    setBillingEmail(activeVendor.contactEmail);
    setCardholderName(
      activeVendor.kycDetails?.directorName || `${activeVendor.name} Billing`
    );
  }, [activeVendor]);

  if (!activeVendor) return null;

  const selectedPlan = getListingPlan(selectedPlanId);
  const digits = cardNumber.replace(/\D/g, '');
  const detectedBrand = detectCardBrand(digits);

  const applyPreset = (preset: SampleCardPreset) => {
    setCardNumber(preset.number);
    setExpiry(preset.expiry);
    setCvc(preset.cvc);
    setErrorMessage(null);
  };

  const handleBackToPlans = () => {
    setActiveView('seller_studio');
    setSellerTab('plans');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!billingEmail.trim() || !billingEmail.includes('@')) {
      setErrorMessage('Enter a valid billing email address for your sample receipt.');
      return;
    }

    if (!cardholderName.trim()) {
      setErrorMessage('Enter the cardholder name.');
      return;
    }

    const minLength = detectedBrand === 'American Express' ? 15 : 16;
    if (digits.length < minLength) {
      setErrorMessage('Enter a complete sample card number (or pick Visa / Mastercard above).');
      return;
    }

    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) {
      setErrorMessage('Enter card expiry as MM/YY (for example 12/28).');
      return;
    }
    const expMonth = Number(expiryMatch[1]);
    if (expMonth < 1 || expMonth > 12) {
      setErrorMessage('Expiry month must be between 01 and 12.');
      return;
    }

    const minCvc = detectedBrand === 'American Express' ? 4 : 3;
    if (cvc.replace(/\D/g, '').length < minCvc) {
      setErrorMessage(`Enter a ${minCvc}-digit CVC security code.`);
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      if (digits === '4000000000000002' || digits.endsWith('0002')) {
        setErrorMessage(
          'Your sample card (•••• 0002) was declined by Stripe test simulation. Select the Visa (•••• 4242), Mastercard (•••• 4444), or Amex (•••• 0005) preset to approve.'
        );
        return;
      }

      const cardLast4 = digits.slice(-4);
      const brandLabel =
        detectedBrand === 'Card' ? 'Visa' : detectedBrand;

      completeSampleStripeSubscription({
        vendorId: activeVendor.id,
        planId: selectedPlanId,
        cardBrand: brandLabel,
        cardLast4,
      });
    }, 420);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBackToPlans}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B645C] hover:text-[#1C1917] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Plans & Billing
        </button>

        <div className="inline-flex items-center gap-2 rounded-md border border-[#9A7B4F]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#9A7B4F]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Stripe Sample Payment Mode · No Real Charge
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Shop Summary, Plan Toggle & Included Unlocks */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-5">
            <div className="flex items-center gap-3.5">
              <ShopBrandMark
                vendorName={activeVendor.name}
                logoDataUrl={activeVendor.logoDataUrl}
                template={getQuoteTemplate(
                  activeVendor.quoteTemplateId ?? 'atelier_classic'
                )}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#9A7B4F]">
                  Subscribe Shop via Stripe Sample
                </p>
                <h1 className="font-editorial text-2xl font-semibold text-[#1C1917] truncate">
                  {activeVendor.name}
                </h1>
                <p className="text-xs text-[#6B645C]">{activeVendor.city}</p>
              </div>
            </div>

            {/* Interactive Plan Switcher */}
            <div>
              <p className="text-xs font-medium text-[#6B645C]">
                Select Monthly Tier
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {(['growth', 'enterprise'] as const).map((pid) => {
                  const plan = getListingPlan(pid);
                  const active = selectedPlanId === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setSelectedPlanId(pid)}
                      className={`flex items-center justify-between rounded-md border px-4 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1C4532] bg-[#FAF8F5]'
                          : 'border-[#E4DDD3] bg-white hover:border-[#1C1917]/40'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C1917]">
                          {plan.name}
                        </p>
                        <p className="text-[11px] text-[#6B645C]">
                          {plan.maxActiveProducts ?? 'Unlimited'} SKUs ·{' '}
                          {formatCurrency(plan.rfqUnlockFeeKes)} RFQ unlock
                        </p>
                      </div>
                      <p className="font-mono text-sm font-semibold text-[#1C4532] tabular-nums">
                        {formatCurrency(plan.monthlyPriceKes)}/mo
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total Due */}
            <div className="border-t border-[#E4DDD3] pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#6B645C]">
                  {selectedPlan.name} Monthly Subscription
                </span>
                <span className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                  {formatCurrency(selectedPlan.monthlyPriceKes)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6B645C]">
                Sample recurring monthly schedule in Kenyan Shillings (KES). Cancel
                anytime in Plans & Billing.
              </p>
            </div>

            {/* Included Benefits */}
            <div className="border-t border-[#F2EFE9] pt-4 space-y-2.5 text-xs text-[#1C1917]">
              <p className="font-semibold text-[#6B645C]">
                Immediately unlocked on {selectedPlan.name}:
              </p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C4532]" aria-hidden="true" />
                  <span>
                    All 7 premium quotation formats (Savanna Editorial, Executive
                    Slate, Botanical Conservatory, Terracotta Arch, Kensington Gold,
                    Nordic Minimal, Royal Pavilion)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C4532]" aria-hidden="true" />
                  <span>
                    Up to {selectedPlan.maxActiveProducts ?? 'Unlimited'} active
                    rental catalog listings
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C4532]" aria-hidden="true" />
                  <span>
                    Reduced {formatCurrency(selectedPlan.rfqUnlockFeeKes)} per-RFQ
                    unlock rate
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-[#E4DDD3] bg-white p-5 text-xs text-[#6B645C] space-y-1.5">
            <p className="flex items-center gap-1.5 font-semibold text-[#1C1917]">
              <ShieldCheck className="h-4 w-4 text-[#1C4532]" aria-hidden="true" />
              Ready for Live Stripe Whenever You Configure Keys
            </p>
            <p>
              {stripeStatus.configured
                ? 'Live Stripe is configured on the server; you can still preview sample Visa/Mastercard/Amex flows here without charging a card.'
                : 'No live Stripe secret key is set yet, so this full-page Sample Card Checkout lets you test Visa, Mastercard, Amex, and decline scenarios immediately. Adding STRIPE_SECRET_KEY later switches "Subscribe via Stripe" to live Stripe Checkout automatically.'}
            </p>
          </div>
        </section>

        {/* Right Column: Sample Stripe Payment Form */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-[#E4DDD3] bg-white p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col gap-3 border-b border-[#E4DDD3] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A7B4F]">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Stripe Sample Card Checkout
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]">
                  Pay with Sample Card
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <CardNetworkMark
                  brand="Visa"
                  active={detectedBrand === 'Visa'}
                />
                <CardNetworkMark
                  brand="Mastercard"
                  active={detectedBrand === 'Mastercard'}
                />
                <CardNetworkMark
                  brand="American Express"
                  active={detectedBrand === 'American Express'}
                />
              </div>
            </div>

            {/* 1-Click Sample Test Cards */}
            <div className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1C1917]">
                  1-Click Stripe Sample Cards
                </span>
                <span className="text-[#6B645C]">
                  Click any card to auto-fill details
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SAMPLE_CARD_PRESETS.map((preset) => {
                  const isSelected = digits === preset.number.replace(/\D/g, '');
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#1C4532] bg-white text-[#1C1917]'
                          : 'border-[#E4DDD3] bg-white/70 text-[#6B645C] hover:border-[#1C1917]/40 hover:text-[#1C1917]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-[#1C1917]">
                          {preset.label}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums">
                          {preset.brand} •••• {preset.last4}
                        </p>
                      </div>
                      <span
                        className={`font-medium ${
                          preset.outcome === 'declined'
                            ? 'text-[#991B1B]'
                            : 'text-[#1C4532]'
                        }`}
                      >
                        {preset.outcome === 'declined' ? 'Declines' : 'Approves'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Form Inputs */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-[#6B645C]">
                    Billing Email
                  </span>
                  <input
                    type="email"
                    required
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    placeholder="accounts@yourshop.co.ke"
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#6B645C]">
                    Cardholder Name
                  </span>
                  <input
                    type="text"
                    required
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Full name on card"
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#6B645C]">
                    Sample Card Number
                  </span>
                  <span className="font-medium text-[#1C4532]">
                    {detectedBrand === 'Card'
                      ? 'Visa / Mastercard / Amex'
                      : `${detectedBrand} detected`}
                  </span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumberInput(e.target.value));
                    setErrorMessage(null);
                  }}
                  placeholder="4242 4242 4242 4242"
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 font-mono text-sm text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6B645C]">
                    Expiry (MM / YY)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    value={expiry}
                    onChange={(e) => {
                      setExpiry(formatExpiryInput(e.target.value));
                      setErrorMessage(null);
                    }}
                    placeholder="12/28"
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 font-mono text-sm text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#6B645C]">
                    CVC
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    maxLength={4}
                    value={cvc}
                    onChange={(e) => {
                      setCvc(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setErrorMessage(null);
                    }}
                    placeholder="424"
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 font-mono text-sm text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#6B645C]">
                    Billing Country
                  </span>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  >
                    <option value="Kenya">Kenya</option>
                    <option value="Uganda">Uganda</option>
                    <option value="Tanzania">Tanzania</option>
                    <option value="Rwanda">Rwanda</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United States">United States</option>
                  </select>
                </label>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-[#991B1B]/30 bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-3 border-t border-[#E4DDD3] pt-5">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1C4532] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#153526] disabled:opacity-65 cursor-pointer"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                {submitting
                  ? 'Processing Sample Stripe Payment...'
                  : `Activate ${selectedPlan.name} · ${formatCurrency(selectedPlan.monthlyPriceKes)}/mo (Sample)`}
              </button>

              <p className="text-center text-[11px] text-[#6B645C]">
                Sample payment only — only card brand and last 4 digits are
                recorded in your Seller Studio billing ledger.
              </p>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
