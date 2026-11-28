import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  FileText,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ListingPlanId } from '../types/rental';
import { readAndResizeLogoFile } from '../utils/imageUpload';
import { FormErrorSummary } from './FormErrorSummary';
import { formatCurrency, getListingPlan, LISTING_PLANS } from '../utils/pricing';

const STANDARD_NAIROBI_TERMS = {
  paymentTerms:
    '40% booking deposit on confirmation to lock dates. Balance due 5 days before load-in within Nairobi.',
  cancellationPolicy:
    'Full deposit refund up to 14 days prior to event; 50% credit for rescheduling within 7–13 days.',
  damagePolicy:
    'Normal wear covered by damage waiver. Structural breakage or missing items billed at replacement cost.',
  annualRatePolicy:
    'Published KES rates cover the 2026–2027 season with automatic 3-day weekend and 7-day weekly package tiers.',
};

const KRA_PIN_REGEX = /^[A-Za-z]\d{9}[A-Za-z]$/;

export const CreateShopView: React.FC = () => {
  const { createShop, setActiveView, showToast } = useMarketplace();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [kycErrors, setKycErrors] = useState<Record<string, string>>({});

  // Step 1: Shop Identity, Logo & Pricing Defaults
  const [name, setName] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [city, setCity] = useState('Westlands, Nairobi');
  const [specialty, setSpecialty] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultDeliveryFee, setDefaultDeliveryFee] = useState(8500);
  const [defaultTaxRate, setDefaultTaxRate] = useState(16);
  const [quoteValidityDays, setQuoteValidityDays] = useState(14);

  // Step 2: Business KYC Details
  const [legalName, setLegalName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [kraPin, setKraPin] = useState('');
  const [countyPermitNumber, setCountyPermitNumber] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [directorNationalId, setDirectorNationalId] = useState('');
  const [documentNames, setDocumentNames] = useState<string[]>([]);
  const [payoutMethod, setPayoutMethod] = useState<
    'M-Pesa Paybill / Till' | 'Bank Transfer'
  >('M-Pesa Paybill / Till');
  const [payoutAccount, setPayoutAccount] = useState('');

  // Step 3: Shop Terms & Conditions + Plan Selection
  const [paymentTerms, setPaymentTerms] = useState(
    STANDARD_NAIROBI_TERMS.paymentTerms
  );
  const [cancellationPolicy, setCancellationPolicy] = useState(
    STANDARD_NAIROBI_TERMS.cancellationPolicy
  );
  const [damagePolicy, setDamagePolicy] = useState(
    STANDARD_NAIROBI_TERMS.damagePolicy
  );
  const [annualRatePolicy, setAnnualRatePolicy] = useState(
    STANDARD_NAIROBI_TERMS.annualRatePolicy
  );
  const [planId, setPlanId] = useState<ListingPlanId>('starter');
  const [estimatedMonthlyRfqs, setEstimatedMonthlyRfqs] = useState(12);
  const [initialWalletTopUpKes, setInitialWalletTopUpKes] = useState(5000);

  const selectedPlan = getListingPlan(planId);

  const bestValuePlanId = useMemo(() => {
    let bestId: ListingPlanId = LISTING_PLANS[0].id;
    let lowestCost = Infinity;
    for (const plan of LISTING_PLANS) {
      const total =
        plan.monthlyPriceKes + estimatedMonthlyRfqs * plan.rfqUnlockFeeKes;
      if (total < lowestCost) {
        lowestCost = total;
        bestId = plan.id;
      }
    }
    return bestId;
  }, [estimatedMonthlyRfqs]);

  const kycReadinessChecks = useMemo(
    () => [
      {
        label: 'Legal Name & CR12',
        done: Boolean(legalName.trim() && registrationNumber.trim()),
      },
      {
        label: 'Valid KRA PIN',
        done: KRA_PIN_REGEX.test(kraPin.trim()),
      },
      {
        label: 'Director & ID',
        done: Boolean(directorName.trim() && directorNationalId.trim()),
      },
      {
        label: 'Payout Account',
        done: Boolean(payoutAccount.trim()),
      },
      {
        label: 'KYC Files',
        done: documentNames.length > 0,
      },
    ],
    [
      legalName,
      registrationNumber,
      kraPin,
      directorName,
      directorNationalId,
      payoutAccount,
      documentNames.length,
    ]
  );

  const handleLogoFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndResizeLogoFile(file);
      setLogoDataUrl(dataUrl);
      setFormError(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process shop logo image.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).map((f) => f.name);
    if (files.length > 0) {
      setDocumentNames((prev) => Array.from(new Set([...prev, ...files])));
    }
    e.target.value = '';
  };

  const removeDocument = (docName: string) => {
    setDocumentNames((prev) => prev.filter((d) => d !== docName));
  };

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Shop name is required.';
    if (!city.trim()) errs.city = 'City is required.';
    if (!contactEmail.trim()) errs.contactEmail = 'Dispatch email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()))
      errs.contactEmail = 'Enter a valid email address.';
    if (!phone.trim()) errs.phone = 'Dispatch phone is required.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError('Please fix the highlighted shop details before continuing.');
      return;
    }
    setFormError(null);
    if (!legalName.trim()) {
      setLegalName(`${name.trim()} Ltd`);
    }
    setStep(2);
  };

  const handleNextStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!legalName.trim()) errs.legalName = 'Registered legal business name is required.';
    if (!registrationNumber.trim())
      errs.registrationNumber = 'Business registration / CR12 number is required.';
    if (!kraPin.trim()) errs.kraPin = 'KRA PIN is required.';
    else if (!KRA_PIN_REGEX.test(kraPin.trim()))
      errs.kraPin = 'Use standard 11-character KRA PIN format (e.g. P051900123K).';
    if (!directorName.trim()) errs.directorName = 'Director name is required.';
    if (!directorNationalId.trim())
      errs.directorNationalId = 'Director National ID / Passport is required.';
    if (!payoutAccount.trim())
      errs.payoutAccount = 'Payout account / till details are required.';

    setKycErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError('Please fix the highlighted KYC verification fields.');
      return;
    }
    setFormError(null);
    setStep(3);
  };

  const handleApplyStandardTerms = () => {
    setPaymentTerms(STANDARD_NAIROBI_TERMS.paymentTerms);
    setCancellationPolicy(STANDARD_NAIROBI_TERMS.cancellationPolicy);
    setDamagePolicy(STANDARD_NAIROBI_TERMS.damagePolicy);
    setAnnualRatePolicy(STANDARD_NAIROBI_TERMS.annualRatePolicy);
    showToast('Applied standard Nairobi event rental terms');
  };

  const handleSubmitShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTerms.trim() || !cancellationPolicy.trim() || !damagePolicy.trim()) {
      setFormError('Please complete your shop terms and conditions.');
      return;
    }
    setFormError(null);
    createShop({
      name,
      logoDataUrl,
      city,
      specialty,
      contactEmail,
      phone,
      defaultDeliveryFee,
      defaultTaxRate,
      quoteValidityDays,
      planId,
      initialWalletTopUpKes: Math.max(
        selectedPlan.monthlyPriceKes,
        initialWalletTopUpKes
      ),
      kycDetails: {
        legalName: legalName.trim(),
        registrationNumber: registrationNumber.trim(),
        kraPin: kraPin.trim().toUpperCase(),
        countyPermitNumber: countyPermitNumber.trim() || 'Pending County Ref',
        directorName: directorName.trim(),
        directorNationalId: directorNationalId.trim(),
        documentNames:
          documentNames.length > 0
            ? documentNames
            : ['CR12_Registration.pdf', 'KRA_PIN_Certificate.pdf'],
        payoutMethod,
        payoutAccount: payoutAccount.trim(),
      },
      shopTerms: {
        paymentTerms: paymentTerms.trim(),
        cancellationPolicy: cancellationPolicy.trim(),
        damagePolicy: damagePolicy.trim(),
        annualRatePolicy: annualRatePolicy.trim(),
      },
    });
  };

  const remainingUnlockBalance = Math.max(
    0,
    initialWalletTopUpKes - selectedPlan.monthlyPriceKes
  );
  const coveredUnlocks = Math.floor(
    remainingUnlockBalance / Math.max(1, selectedPlan.rfqUnlockFeeKes)
  );

  return (
    <div className="mx-auto max-w-[960px] px-6 py-9">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-4 text-xs text-slate-500 dark:text-zinc-400">
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Catalog
        </button>
        <span className="font-mono font-medium tabular-nums text-slate-600 dark:text-zinc-300">
          Step {step} of 3
        </span>
      </div>

      {/* Page Title */}
      <div className="mt-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
          Partner Onboarding · Nairobi Marketplace
        </p>
        <h1 className="mt-1.5 font-editorial text-4xl font-semibold text-slate-900 dark:text-zinc-100">
          Open a Rental Shop on Atelier Pavilion
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
          Register your rental company, complete Kenyan business KYC, set your shop
          terms, and choose your monthly listing tier.
        </p>
      </div>

      {/* Stepper Tabs */}
      <div
        role="tablist"
        aria-label="Shop onboarding steps"
        className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 p-1"
      >
        {[
          { num: 1 as const, label: '1. Shop Identity & Rates' },
          { num: 2 as const, label: '2. Business KYC' },
          { num: 3 as const, label: '3. Terms & Plan' },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (item.num <= step) {
                  setFormError(null);
                  setStep(item.num);
                }
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                  : completed
                    ? 'text-[#1E3A5F] dark:text-sky-400 hover:bg-white/60 dark:hover:bg-zinc-800/60 cursor-pointer'
                    : 'text-slate-500 dark:text-zinc-500'
              }`}
            >
              {completed && (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          {formError}
        </div>
      )}

      {/* STEP 1: SHOP IDENTITY & PRICING DEFAULTS */}
      {step === 1 && (
        <form
          noValidate
          onSubmit={handleNextStep1}
          className="mt-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 space-y-5 shadow-xs"
        >
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
              Shop Profile &amp; Protected Dispatch Contacts
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Ata masks your phone and email from event planners until a booking is
              confirmed.
            </p>
          </div>

          <FormErrorSummary
            errors={fieldErrors}
            fieldIdPrefix="shop-"
            labels={{
              name: 'Shop name',
              city: 'City',
              contactEmail: 'Dispatch email',
              phone: 'Dispatch phone',
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {logoDataUrl ? (
                    <img
                      src={logoDataUrl}
                      alt="Uploaded shop logo preview"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 object-contain p-1 shrink-0"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-editorial text-lg font-semibold text-slate-500 dark:text-zinc-400"
                    >
                      {(name.trim() || 'AP').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      Shop Logo (Storefront &amp; PDF Quotations)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                      Upload a PNG, JPG, WebP, or SVG logo image from your device.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-[#1E3A5F] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFilePick}
                      className="hidden"
                    />
                  </label>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl(undefined)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-slate-600 dark:text-zinc-300 hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Shop / Company Name
              </span>
              <input
                id="shop-name"
                type="text"
                required
                autoComplete="organization"
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? 'err-name' : undefined}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rift Valley Event Hire"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  fieldErrors.name
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
              {fieldErrors.name && (
                <p id="err-name" className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {fieldErrors.name}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Nairobi District / City
              </span>
              <input
                id="shop-city"
                type="text"
                required
                autoComplete="address-level2"
                aria-invalid={!!fieldErrors.city}
                aria-describedby={fieldErrors.city ? 'err-city' : undefined}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Karen, Nairobi"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  fieldErrors.city
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
              {fieldErrors.city && (
                <p id="err-city" className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {fieldErrors.city}
                </p>
              )}
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Inventory Specialty
              </span>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Clear-span marquees, banquet seating, and garden lighting"
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Dispatch Email (Protected until booking)
              </span>
              <input
                id="shop-contactEmail"
                type="email"
                required
                autoComplete="email"
                aria-invalid={!!fieldErrors.contactEmail}
                aria-describedby={fieldErrors.contactEmail ? 'err-email' : undefined}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="bookings@yourcompany.co.ke"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  fieldErrors.contactEmail
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
              {fieldErrors.contactEmail && (
                <p id="err-email" className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {fieldErrors.contactEmail}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Dispatch Phone (Protected until booking)
              </span>
              <input
                id="shop-phone"
                type="tel"
                required
                autoComplete="tel"
                aria-invalid={!!fieldErrors.phone}
                aria-describedby={fieldErrors.phone ? 'err-phone' : undefined}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+254 712 000 000"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  fieldErrors.phone
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
              {fieldErrors.phone && (
                <p id="err-phone" className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {fieldErrors.phone}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Standard Nairobi Delivery Fee (KES)
              </span>
              <input
                type="number"
                min={0}
                step={500}
                value={defaultDeliveryFee}
                onChange={(e) =>
                  setDefaultDeliveryFee(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  VAT Rate (%)
                </span>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={defaultTaxRate}
                  onChange={(e) =>
                    setDefaultTaxRate(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Quote Validity (Days)
                </span>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={quoteValidityDays}
                  onChange={(e) =>
                    setQuoteValidityDays(Math.max(1, Number(e.target.value) || 14))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-200 dark:border-zinc-800 pt-5">
            <button
              type="submit"
              className="rounded-lg bg-[#1E3A5F] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
            >
              Continue to Business KYC
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: BUSINESS KYC VERIFICATION */}
      {step === 2 && (
        <form
          noValidate
          onSubmit={handleNextStep2}
          className="mt-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 space-y-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                Business KYC &amp; Payout Verification
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Required before publishing products publicly or unlocking planner RFQs.
              </p>
            </div>
            <ShieldCheck
              className="h-5 w-5 text-[#1E3A5F] dark:text-sky-400 shrink-0"
              aria-hidden="true"
            />
          </div>

          {/* Live KYC Readiness Strip */}
          <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 p-3">
            {kycReadinessChecks.map((check) => (
              <span
                key={check.label}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                  check.done
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400'
                }`}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                {check.label}
              </span>
            ))}
          </div>

          <FormErrorSummary
            errors={kycErrors}
            fieldIdPrefix="kyc-"
            labels={{
              legalName: 'Legal business name',
              registrationNumber: 'CR12 / Reg No.',
              kraPin: 'KRA PIN',
              directorName: 'Director name',
              directorNationalId: 'Director ID / Passport',
              payoutAccount: 'Payout account',
            }}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Registered Legal Business Name
              </span>
              <input
                id="kyc-legalName"
                type="text"
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Rift Valley Event Hire Limited"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.legalName
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Business Registration / CR12 Number
              </span>
              <input
                id="kyc-registrationNumber"
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. PVT-2024-90123"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.registrationNumber
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                KRA PIN
              </span>
              <input
                id="kyc-kraPin"
                type="text"
                required
                value={kraPin}
                onChange={(e) => setKraPin(e.target.value)}
                placeholder="e.g. P051900123K"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm uppercase text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.kraPin
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Nairobi County Business Permit Ref (optional)
              </span>
              <input
                type="text"
                value={countyPermitNumber}
                onChange={(e) => setCountyPermitNumber(e.target.value)}
                placeholder="e.g. NCC-BP-2026-5012"
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Authorized Director / Owner Name
              </span>
              <input
                id="kyc-directorName"
                type="text"
                required
                value={directorName}
                onChange={(e) => setDirectorName(e.target.value)}
                placeholder="Full legal name"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.directorName
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Director National ID / Passport No.
              </span>
              <input
                id="kyc-directorNationalId"
                type="text"
                required
                value={directorNationalId}
                onChange={(e) => setDirectorNationalId(e.target.value)}
                placeholder="e.g. 30441122"
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.directorNationalId
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Payout Channel
              </span>
              <select
                value={payoutMethod}
                onChange={(e) =>
                  setPayoutMethod(
                    e.target.value as 'M-Pesa Paybill / Till' | 'Bank Transfer'
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              >
                <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                {payoutMethod === 'M-Pesa Paybill / Till'
                  ? 'M-Pesa Till or Paybill & Account'
                  : 'Bank Name & Account Number'}
              </span>
              <input
                id="kyc-payoutAccount"
                type="text"
                required
                value={payoutAccount}
                onChange={(e) => setPayoutAccount(e.target.value)}
                placeholder={
                  payoutMethod === 'M-Pesa Paybill / Till'
                    ? 'e.g. Till 5120984 · Rift Valley Event Hire'
                    : 'e.g. Equity Bank Westlands · Acc 0120987654321'
                }
                className={`mt-1 w-full rounded-lg border bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none ${
                  kycErrors.payoutAccount
                    ? 'border-rose-500'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#1E3A5F]'
                }`}
              />
            </label>

            <div className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Supporting KYC Documents (CR12, KRA PIN, ID Copy)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                    Attach PDF or image files for compliance verification.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-[#1E3A5F] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Select Files
                  <input
                    type="file"
                    multiple
                    onChange={handleFilePick}
                    className="hidden"
                  />
                </label>
              </div>
              {documentNames.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {documentNames.map((docName) => (
                    <span
                      key={docName}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-slate-700 dark:text-zinc-300"
                    >
                      <FileText className="h-3 w-3 text-[#1E3A5F] dark:text-sky-400" aria-hidden="true" />
                      <span>{docName}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${docName}`}
                        onClick={() => removeDocument(docName)}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 pt-5">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(1);
              }}
              className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-4 py-2 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1E3A5F] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
            >
              Continue to Terms &amp; Plan
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: TERMS & CONDITIONS + LISTING PLAN */}
      {step === 3 && (
        <form
          onSubmit={handleSubmitShop}
          className="mt-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 space-y-6 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                Shop Terms &amp; Conditions
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Shown on your Vendor Profile and applied to every quotation you issue.
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplyStandardTerms}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:border-[#1E3A5F] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Apply Standard Nairobi Terms
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Deposit &amp; Payment Terms
              </span>
              <textarea
                rows={2}
                required
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Cancellation &amp; Rescheduling Policy
              </span>
              <textarea
                rows={2}
                required
                value={cancellationPolicy}
                onChange={(e) => setCancellationPolicy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Damage &amp; Loss Policy
              </span>
              <textarea
                rows={2}
                required
                value={damagePolicy}
                onChange={(e) => setDamagePolicy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                Annual / Multi-Day Rate Policy
              </span>
              <textarea
                rows={2}
                value={annualRatePolicy}
                onChange={(e) => setAnnualRatePolicy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
              />
            </label>
          </div>

          <div className="border-t border-slate-200 dark:border-zinc-800 pt-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                  Select Monthly Listing Plan &amp; Ata Wallet Funding
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  Compare total monthly cost based on expected incoming event RFQs.
                </p>
              </div>
            </div>

            {/* Interactive Monthly RFQ Cost Estimator */}
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-zinc-200">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                  Expected Monthly RFQs
                </span>
                <span className="font-mono font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                  {estimatedMonthlyRfqs} RFQs / mo
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={2}
                aria-label="Expected monthly RFQ volume"
                value={estimatedMonthlyRfqs}
                onChange={(e) => setEstimatedMonthlyRfqs(Number(e.target.value))}
                className="mt-2 w-full accent-[#1E3A5F] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {LISTING_PLANS.map((plan) => {
                const selected = planId === plan.id;
                const isBestValue = bestValuePlanId === plan.id;
                const estMonthlyTotal =
                  plan.monthlyPriceKes +
                  estimatedMonthlyRfqs * plan.rfqUnlockFeeKes;

                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => {
                      setPlanId(plan.id);
                      setInitialWalletTopUpKes((prev) =>
                        Math.max(prev, plan.monthlyPriceKes + 2500)
                      );
                    }}
                    className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#1E3A5F] dark:border-sky-400 bg-sky-50/60 dark:bg-sky-950/30 ring-1 ring-[#1E3A5F]/20 dark:ring-sky-400/30'
                        : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-slate-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-sky-700 dark:text-sky-400">
                        {plan.audience}
                      </p>
                      {isBestValue && (
                        <span className="rounded bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Best Value
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
                      {plan.name}
                    </p>
                    <p className="mt-2 font-mono text-lg font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(plan.monthlyPriceKes)}
                      <span className="text-xs font-normal text-slate-500 dark:text-zinc-400">
                        {' '}
                        / mo
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">
                      {plan.maxActiveProducts
                        ? `Up to ${plan.maxActiveProducts} active products`
                        : 'Unlimited active products'}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                      {formatCurrency(plan.rfqUnlockFeeKes)} per RFQ unlock
                    </p>
                    <p className="mt-2 border-t border-slate-200/80 dark:border-zinc-800 pt-2 text-[11px] text-slate-500 dark:text-zinc-400">
                      Est. at {estimatedMonthlyRfqs} RFQs:{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                        {formatCurrency(estMonthlyTotal)}
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 p-4 sm:grid-cols-2 sm:items-center">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Opening Ata Wallet Deposit (KES)
                </span>
                <input
                  type="number"
                  min={selectedPlan.monthlyPriceKes}
                  step={500}
                  value={initialWalletTopUpKes}
                  onChange={(e) =>
                    setInitialWalletTopUpKes(
                      Math.max(
                        selectedPlan.monthlyPriceKes,
                        Number(e.target.value) || selectedPlan.monthlyPriceKes
                      )
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:outline-none"
                />
              </label>

              <div className="text-xs text-slate-600 dark:text-zinc-400 space-y-1">
                <p>
                  First month plan fee:{' '}
                  <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
                    {formatCurrency(selectedPlan.monthlyPriceKes)}
                  </span>
                </p>
                <p>
                  Remaining RFQ unlock balance:{' '}
                  <span className="font-mono font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                    {formatCurrency(remainingUnlockBalance)} ({coveredUnlocks} unlocks)
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 pt-5">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(2);
              }}
              className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-4 py-2 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1E3A5F] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
            >
              Create Shop &amp; Submit KYC
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
