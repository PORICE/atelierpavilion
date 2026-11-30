import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { AP_SURFACES } from '../utils/designTokens';
import { formatCurrency, getListingPlan } from '../utils/pricing';
import { getQuoteTemplate } from '../utils/quoteTemplates';
import { FormErrorSummary } from './FormErrorSummary';
import { ShopBrandMark } from './ShopBrandMark';

type DetectedCardBrand = 'Visa' | 'Mastercard' | 'American Express' | 'Card';
type CheckoutPaymentMethod = 'card' | 'mpesa';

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

const MPESA_PRESETS = [
  {
    id: 'safaricom_ok',
    label: 'Safaricom STK (Approves)',
    phone: '0712 345 678',
    outcome: 'succeeds' as const,
  },
  {
    id: 'safaricom_cancel',
    label: 'Cancelled / Timed Out Test',
    phone: '+254 700 000 002',
    outcome: 'declined' as const,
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

function isValidKenyanMobile(raw: string): boolean {
  const compact = raw.replace(/[\s\-()]/g, '');
  return /^(\+?254|0)(7|1)\d{8}$/.test(compact);
}

const CardNetworkMark: React.FC<{
  brand: 'Visa' | 'Mastercard' | 'American Express';
  active: boolean;
}> = ({ brand, active }) => {
  const borderClass = active
    ? 'border-[#3157E8] dark:border-[#6E8BFF] bg-[#3157E8]/10 opacity-100'
    : 'border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] opacity-55';

  if (brand === 'Visa') {
    return (
      <span
        className={`inline-flex h-7 w-12 items-center justify-center rounded-lg border px-1.5 transition-opacity ${borderClass}`}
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
        className={`inline-flex h-7 w-12 items-center justify-center rounded-lg border px-1.5 transition-opacity ${borderClass}`}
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
      className={`inline-flex h-7 w-12 items-center justify-center rounded-lg border px-1 transition-opacity ${borderClass}`}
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
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('card');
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
  const [mpesaPhone, setMpesaPhone] = useState(
    activeVendor?.phone || MPESA_PRESETS[0].phone
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [gatewayError, setGatewayError] = useState<string | null>(null);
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
    if (activeVendor.phone) setMpesaPhone(activeVendor.phone);
  }, [activeVendor]);

  if (!activeVendor) return null;

  const selectedPlan = getListingPlan(selectedPlanId);
  const digits = cardNumber.replace(/\D/g, '');
  const detectedBrand = detectCardBrand(digits);

  const applyCardPreset = (preset: SampleCardPreset) => {
    setCardNumber(preset.number);
    setExpiry(preset.expiry);
    setCvc(preset.cvc);
    setFieldErrors({});
    setGatewayError(null);
  };

  const applyMpesaPreset = (phone: string) => {
    setMpesaPhone(phone);
    setFieldErrors({});
    setGatewayError(null);
  };

  const handleBackToPlans = () => {
    setActiveView('seller_studio');
    setSellerTab('plans');
  };

  const validateFields = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!billingEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail.trim())) {
      errs.billingEmail = 'Enter a valid billing email address for your receipt.';
    }

    if (paymentMethod === 'mpesa') {
      if (!isValidKenyanMobile(mpesaPhone)) {
        errs.mpesaPhone =
          'Enter a valid Kenyan mobile number (e.g. 0712 345 678 or +254 712 345 678).';
      }
      return errs;
    }

    if (!cardholderName.trim()) {
      errs.cardholderName = 'Enter the cardholder name.';
    }
    const minLength = detectedBrand === 'American Express' ? 15 : 16;
    if (digits.length < minLength) {
      errs.cardNumber = 'Enter a complete sample card number (or pick a preset above).';
    }
    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) {
      errs.expiry = 'Use MM/YY format (for example 12/28).';
    } else {
      const expMonth = Number(expiryMatch[1]);
      if (expMonth < 1 || expMonth > 12) {
        errs.expiry = 'Expiry month must be between 01 and 12.';
      }
    }
    const minCvc = detectedBrand === 'American Express' ? 4 : 3;
    if (cvc.replace(/\D/g, '').length < minCvc) {
      errs.cvc = `Enter a ${minCvc}-digit CVC security code.`;
    }
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGatewayError(null);

    const errs = validateFields();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);

      if (paymentMethod === 'mpesa') {
        const cleanDigits = mpesaPhone.replace(/\D/g, '');
        if (cleanDigits.endsWith('0002')) {
          setGatewayError(
            'M-Pesa STK Push timed out or was cancelled on handset (•••• 0002). Use 0712 345 678 to complete the sample prompt.'
          );
          return;
        }
        completeSampleStripeSubscription({
          vendorId: activeVendor.id,
          planId: selectedPlanId,
          cardBrand: 'M-Pesa STK',
          cardLast4: cleanDigits.slice(-4),
          paymentMethod: 'mpesa',
        });
        return;
      }

      if (digits === '4000000000000002' || digits.endsWith('0002')) {
        setGatewayError(
          'Sample card (•••• 0002) was declined by Stripe test simulation. Select Visa (•••• 4242), Mastercard (•••• 4444), or Amex (•••• 0005) to approve.'
        );
        return;
      }

      const cardLast4 = digits.slice(-4);
      const brandLabel = detectedBrand === 'Card' ? 'Visa' : detectedBrand;

      completeSampleStripeSubscription({
        vendorId: activeVendor.id,
        planId: selectedPlanId,
        cardBrand: brandLabel,
        cardLast4,
        paymentMethod: 'card',
      });
    }, 520);
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setGatewayError(null);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBackToPlans}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#3157E8] dark:hover:text-[#8BA3FF] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Plans & Billing
        </button>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[#8055D9]/30 bg-[#8055D9]/10 px-3.5 py-1.5 text-xs font-semibold text-[#5E35B1] dark:text-[#C5ADFF]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample Checkout Mode · No Real Charge
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Shop Summary, Plan Toggle & Included Unlocks */}
        <section className="space-y-6 lg:col-span-5">
          <div className={`${AP_SURFACES.card} p-6 space-y-5`}>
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3157E8] dark:text-[#8BA3FF]">
                  Subscription Upgrade
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] truncate">
                  {activeVendor.name}
                </h1>
                <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">{activeVendor.city}</p>
              </div>
            </div>

            {/* Interactive Plan Switcher */}
            <div>
              <p className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#3157E8] dark:border-[#6E8BFF] bg-[#3157E8]/8 dark:bg-[#3157E8]/18'
                          : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#3157E8]/40'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                          {plan.name}
                        </p>
                        <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                          {plan.maxActiveProducts ?? 'Unlimited'} SKUs ·{' '}
                          {formatCurrency(plan.rfqUnlockFeeKes)} RFQ unlock
                        </p>
                      </div>
                      <p className="font-mono text-sm font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
                        {formatCurrency(plan.monthlyPriceKes)}/mo
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total Due */}
            <div className="border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  {selectedPlan.name} Monthly Subscription
                </span>
                <span className="font-mono text-2xl font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                  {formatCurrency(selectedPlan.monthlyPriceKes)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                Sample recurring monthly schedule in Kenyan Shillings (KES). Cancel anytime in Plans & Billing.
              </p>
            </div>

            {/* Included Benefits */}
            <div className="border-t border-[#CBD2DE] dark:border-[#272B36] pt-4 space-y-2.5 text-xs text-[#20232B] dark:text-[#F4F5F7]">
              <p className="font-bold text-[#525C6E] dark:text-[#9CA3AF]">
                Immediately unlocked on {selectedPlan.name}:
              </p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A36A] dark:text-[#6EE7B7]" aria-hidden="true" />
                  <span>
                    All 7 premium quotation formats (Savanna Editorial, Executive Slate, Botanical Conservatory, Terracotta Arch, Kensington Gold, Nordic Minimal, Royal Pavilion)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A36A] dark:text-[#6EE7B7]" aria-hidden="true" />
                  <span>
                    Up to {selectedPlan.maxActiveProducts ?? 'Unlimited'} active rental catalog listings
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A36A] dark:text-[#6EE7B7]" aria-hidden="true" />
                  <span>
                    Reduced {formatCurrency(selectedPlan.rfqUnlockFeeKes)} per-RFQ unlock rate
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className={`${AP_SURFACES.card} p-5 text-xs text-[#525C6E] dark:text-[#9CA3AF] space-y-1.5`}>
            <p className="flex items-center gap-1.5 font-bold text-[#20232B] dark:text-[#F4F5F7]">
              <ShieldCheck className="h-4 w-4 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
              Ready for Live Gateways Whenever Configured
            </p>
            <p>
              {stripeStatus.configured
                ? 'Live Stripe is configured on the server; you can still preview sample Card & M-Pesa STK flows here without charging.'
                : 'No live payment key is set yet, so this checkout lets you test Stripe Card and M-Pesa STK Push approval or decline flows immediately.'}
            </p>
          </div>
        </section>

        {/* Right Column: Payment Form (Card + M-Pesa STK Tabs) */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            noValidate
            className={`${AP_SURFACES.card} p-6 sm:p-8 space-y-6`}
          >
            {/* Header & Method Switcher */}
            <div className="space-y-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3157E8] dark:text-[#8BA3FF]">
                    {paymentMethod === 'mpesa' ? (
                      <Smartphone className="h-3.5 w-3.5 text-[#118053] dark:text-[#6EE7B7]" aria-hidden="true" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {paymentMethod === 'mpesa'
                      ? 'M-Pesa STK Push (Sample)'
                      : 'Stripe Sample Card Checkout'}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                    {paymentMethod === 'mpesa'
                      ? 'Approve via M-Pesa STK Prompt'
                      : 'Pay with Sample Card'}
                  </h2>
                </div>

                {paymentMethod === 'card' && (
                  <div className="flex items-center gap-1.5">
                    <CardNetworkMark brand="Visa" active={detectedBrand === 'Visa'} />
                    <CardNetworkMark brand="Mastercard" active={detectedBrand === 'Mastercard'} />
                    <CardNetworkMark
                      brand="American Express"
                      active={detectedBrand === 'American Express'}
                    />
                  </div>
                )}
              </div>

              <div
                role="tablist"
                aria-label="Choose payment method"
                className="grid grid-cols-2 gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentMethod === 'card'}
                  onClick={() => {
                    setPaymentMethod('card');
                    setFieldErrors({});
                    setGatewayError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'bg-[#3157E8] text-white shadow-xs'
                      : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Card (Sample)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentMethod === 'mpesa'}
                  onClick={() => {
                    setPaymentMethod('mpesa');
                    setFieldErrors({});
                    setGatewayError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
                    paymentMethod === 'mpesa'
                      ? 'bg-[#118053] text-white shadow-xs'
                      : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  M-Pesa STK Push
                </button>
              </div>
            </div>

            <FormErrorSummary
              errors={fieldErrors}
              fieldIdPrefix="checkout-"
              labels={{
                billingEmail: 'Billing Email',
                cardholderName: 'Cardholder Name',
                cardNumber: 'Card Number',
                expiry: 'Expiry',
                cvc: 'CVC',
                mpesaPhone: 'M-Pesa Mobile Number',
              }}
            />

            {/* Shared Billing Email */}
            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Billing Email (Receipt & Tax Invoice)
              </span>
              <input
                id="checkout-billingEmail"
                type="email"
                value={billingEmail}
                onChange={(e) => {
                  setBillingEmail(e.target.value);
                  clearFieldError('billingEmail');
                }}
                placeholder="accounts@yourshop.co.ke"
                className={`mt-1 w-full px-3 py-2.5 text-sm ${AP_SURFACES.input} ${
                  fieldErrors.billingEmail ? 'border-[#F05252]' : ''
                }`}
              />
              {fieldErrors.billingEmail && (
                <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {fieldErrors.billingEmail}
                </p>
              )}
            </label>

            {paymentMethod === 'mpesa' ? (
              <div className="space-y-4">
                {/* M-Pesa Presets */}
                <div className="rounded-xl border border-[#16A36A]/30 bg-[#16A36A]/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0D6E47] dark:text-[#6EE7B7]">
                      1-Click M-Pesa Test Numbers
                    </span>
                    <span className="text-[#0D6E47] dark:text-[#6EE7B7]">
                      Instant STK Push simulation
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {MPESA_PRESETS.map((preset) => {
                      const active =
                        mpesaPhone.replace(/\D/g, '') ===
                        preset.phone.replace(/\D/g, '');
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyMpesaPreset(preset.phone)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-[#16A36A] bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7]'
                              : 'border-[#16A36A]/25 bg-white/80 dark:bg-[#181B22]/80 text-[#525C6E] dark:text-[#9CA3AF]'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">{preset.label}</p>
                            <p className="font-mono text-[11px] tabular-nums">{preset.phone}</p>
                          </div>
                          <span
                            className={`font-bold ${
                              preset.outcome === 'declined'
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#0D6E47] dark:text-[#6EE7B7]'
                            }`}
                          >
                            {preset.outcome === 'declined' ? 'Fails' : 'Approves'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                    Safaricom / Airtel M-Pesa Number
                  </span>
                  <input
                    id="checkout-mpesaPhone"
                    type="tel"
                    inputMode="tel"
                    value={mpesaPhone}
                    onChange={(e) => {
                      setMpesaPhone(e.target.value);
                      clearFieldError('mpesaPhone');
                    }}
                    placeholder="0712 345 678 or +254 712 345 678"
                    className={`mt-1 w-full px-3 py-2.5 font-mono text-sm tabular-nums ${AP_SURFACES.input} ${
                      fieldErrors.mpesaPhone ? 'border-[#F05252]' : 'focus:border-[#16A36A]'
                    }`}
                  />
                  {fieldErrors.mpesaPhone ? (
                    <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                      {fieldErrors.mpesaPhone}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                      You will receive a simulated M-Pesa PIN prompt for {formatCurrency(selectedPlan.monthlyPriceKes)}.
                    </p>
                  )}
                </label>
              </div>
            ) : (
              <>
                {/* 1-Click Sample Test Cards */}
                <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                      1-Click Stripe Sample Cards
                    </span>
                    <span className="text-[#525C6E] dark:text-[#9CA3AF]">
                      Click any card to auto-fill
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SAMPLE_CARD_PRESETS.map((preset) => {
                      const isSelected = digits === preset.number.replace(/\D/g, '');
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyCardPreset(preset)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-[#3157E8] dark:border-[#6E8BFF] bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7]'
                              : 'border-[#CBD2DE] dark:border-[#272B36] bg-white/80 dark:bg-[#181B22]/80 text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                              {preset.label}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums">
                              {preset.brand} •••• {preset.last4}
                            </p>
                          </div>
                          <span
                            className={`font-bold ${
                              preset.outcome === 'declined'
                                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                                : 'text-[#3157E8] dark:text-[#8BA3FF]'
                            }`}
                          >
                            {preset.outcome === 'declined' ? 'Declines' : 'Approves'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card Inputs */}
                <div className="space-y-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Cardholder Name
                    </span>
                    <input
                      id="checkout-cardholderName"
                      type="text"
                      value={cardholderName}
                      onChange={(e) => {
                        setCardholderName(e.target.value);
                        clearFieldError('cardholderName');
                      }}
                      placeholder="Full name on card"
                      className={`mt-1 w-full px-3 py-2.5 text-sm ${AP_SURFACES.input} ${
                        fieldErrors.cardholderName ? 'border-[#F05252]' : ''
                      }`}
                    />
                    {fieldErrors.cardholderName && (
                      <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                        {fieldErrors.cardholderName}
                      </p>
                    )}
                  </label>

                  <label className="block">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                        Sample Card Number
                      </span>
                      <span className="font-bold text-[#3157E8] dark:text-[#8BA3FF]">
                        {detectedBrand === 'Card'
                          ? 'Visa / Mastercard / Amex'
                          : `${detectedBrand} detected`}
                      </span>
                    </div>
                    <input
                      id="checkout-cardNumber"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={cardNumber}
                      onChange={(e) => {
                        setCardNumber(formatCardNumberInput(e.target.value));
                        clearFieldError('cardNumber');
                      }}
                      placeholder="4242 4242 4242 4242"
                      className={`mt-1 w-full px-3 py-2.5 font-mono text-sm tabular-nums ${AP_SURFACES.input} ${
                        fieldErrors.cardNumber ? 'border-[#F05252]' : ''
                      }`}
                    />
                    {fieldErrors.cardNumber && (
                      <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                        {fieldErrors.cardNumber}
                      </p>
                    )}
                  </label>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                        Expiry (MM / YY)
                      </span>
                      <input
                        id="checkout-expiry"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={expiry}
                        onChange={(e) => {
                          setExpiry(formatExpiryInput(e.target.value));
                          clearFieldError('expiry');
                        }}
                        placeholder="12/28"
                        className={`mt-1 w-full px-3 py-2.5 font-mono text-sm tabular-nums ${AP_SURFACES.input} ${
                          fieldErrors.expiry ? 'border-[#F05252]' : ''
                        }`}
                      />
                      {fieldErrors.expiry && (
                        <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                          {fieldErrors.expiry}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                        CVC
                      </span>
                      <input
                        id="checkout-cvc"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={4}
                        value={cvc}
                        onChange={(e) => {
                          setCvc(e.target.value.replace(/\D/g, '').slice(0, 4));
                          clearFieldError('cvc');
                        }}
                        placeholder="424"
                        className={`mt-1 w-full px-3 py-2.5 font-mono text-sm tabular-nums ${AP_SURFACES.input} ${
                          fieldErrors.cvc ? 'border-[#F05252]' : ''
                        }`}
                      />
                      {fieldErrors.cvc && (
                        <p className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                          {fieldErrors.cvc}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                        Billing Country
                      </span>
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className={`mt-1 w-full px-3 py-2.5 text-sm ${AP_SURFACES.input}`}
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
              </>
            )}

            {gatewayError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#F05252]/35 bg-[#F05252]/10 p-3.5 text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{gatewayError}</span>
              </div>
            )}

            <div className="space-y-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
              <button
                type="submit"
                disabled={submitting}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm ${
                  paymentMethod === 'mpesa'
                    ? AP_SURFACES.btnSuccessGreen
                    : AP_SURFACES.btnPrimary
                }`}
              >
                {paymentMethod === 'mpesa' ? (
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                {submitting
                  ? paymentMethod === 'mpesa'
                    ? 'Sending M-Pesa STK Prompt...'
                    : 'Processing Sample Stripe Payment...'
                  : paymentMethod === 'mpesa'
                    ? `Send M-Pesa STK Prompt · ${formatCurrency(selectedPlan.monthlyPriceKes)}`
                    : `Activate ${selectedPlan.name} · ${formatCurrency(selectedPlan.monthlyPriceKes)}/mo (Sample)`}
              </button>

              <p className="text-center text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                Sample payment only. Only payment method and last 4 digits are recorded in your Seller Studio billing ledger.
              </p>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
