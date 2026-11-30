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
import { AP_SURFACES } from '../utils/designTokens';
import { readAndResizeLogoFile } from '../utils/imageUpload';
import { formatCurrency, getListingPlan, LISTING_PLANS } from '../utils/pricing';
import { FormErrorSummary } from './FormErrorSummary';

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
    <div className="mx-auto max-w-[960px] px-4 sm:px-6 py-9">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Marketplace
        </button>
        <span className="font-mono font-bold tabular-nums text-[#1E3A5F] dark:text-[#A8CCF5]">
          Step {step} of 3
        </span>
      </div>

      {/* Page Title */}
      <div className="mt-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]">
          Partner Onboarding · Nairobi Marketplace
        </p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
          Open a Rental Shop on Atelier Pavilion
        </h1>
        <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
          Register your rental company, complete Kenyan business KYC, set your shop
          terms, and choose your monthly listing tier.
        </p>
      </div>

      {/* Stepper Tabs */}
      <div
        role="tablist"
        aria-label="Shop onboarding steps"
        className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] p-1.5"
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
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#1E3A5F] text-white'
                  : completed
                    ? 'bg-[#1E3A5F]/10 text-[#162D4A] dark:text-[#A8CCF5] hover:bg-[#1E3A5F]/16 cursor-pointer'
                    : 'text-[#525C6E] dark:text-[#9CA3AF]'
              }`}
            >
              {completed && (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#F05252]/35 bg-[#F05252]/10 px-4 py-3 text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]"
        >
          {formError}
        </div>
      )}

      {/* STEP 1: SHOP IDENTITY & PRICING DEFAULTS */}
      {step === 1 && (
        <form
          noValidate
          onSubmit={handleNextStep1}
          className={`mt-6 ${AP_SURFACES.card} p-6 sm:p-7 space-y-5`}
        >
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
              Shop Profile &amp; Protected Dispatch Contacts
            </h2>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
            <div className="sm:col-span-2 rounded-xl border border-dashed border-[#1E3A5F]/35 bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {logoDataUrl ? (
                    <img
                      src={logoDataUrl}
                      alt="Uploaded shop logo preview"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] object-contain p-1 shrink-0"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#1E3A5F]/20 bg-[#1E3A5F]/10 text-lg font-bold text-[#1E3A5F] dark:text-[#A8CCF5]"
                    >
                      {(name.trim() || 'AP').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                      Shop Logo (Storefront &amp; PDF Quotations)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                      Upload a PNG, JPG, WebP, or SVG logo image from your device.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}>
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
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs ${AP_SURFACES.btnDestructive}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  fieldErrors.name ? 'border-[#F05252]' : ''
                }`}
              />
              {fieldErrors.name && (
                <p id="err-name" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {fieldErrors.name}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  fieldErrors.city ? 'border-[#F05252]' : ''
                }`}
              />
              {fieldErrors.city && (
                <p id="err-city" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {fieldErrors.city}
                </p>
              )}
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Inventory Specialty
              </span>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Clear-span marquees, banquet seating, and garden lighting"
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  fieldErrors.contactEmail ? 'border-[#F05252]' : ''
                }`}
              />
              {fieldErrors.contactEmail && (
                <p id="err-email" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {fieldErrors.contactEmail}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  fieldErrors.phone ? 'border-[#F05252]' : ''
                }`}
              />
              {fieldErrors.phone && (
                <p id="err-phone" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                  {fieldErrors.phone}
                </p>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                  className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                  className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
            <button
              type="submit"
              className={`rounded-xl px-6 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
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
          className={`mt-6 ${AP_SURFACES.card} p-6 sm:p-7 space-y-5`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                Business KYC &amp; Payout Verification
              </h2>
              <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                Required before publishing products publicly or unlocking planner RFQs.
              </p>
            </div>
            <ShieldCheck
              className="h-5 w-5 text-[#1E3A5F] dark:text-[#A8CCF5] shrink-0"
              aria-hidden="true"
            />
          </div>

          {/* Live KYC Readiness Strip */}
          <div className="flex flex-wrap gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3">
            {kycReadinessChecks.map((check) => (
              <span
                key={check.label}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  check.done
                    ? 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                    : 'bg-[#FAF7F2] dark:bg-[#181B22] border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]'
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
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Registered Legal Business Name
              </span>
              <input
                id="kyc-legalName"
                type="text"
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Rift Valley Event Hire Limited"
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  kycErrors.legalName ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Business Registration / CR12 Number
              </span>
              <input
                id="kyc-registrationNumber"
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. PVT-2024-90123"
                className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input} ${
                  kycErrors.registrationNumber ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                KRA PIN
              </span>
              <input
                id="kyc-kraPin"
                type="text"
                required
                value={kraPin}
                onChange={(e) => setKraPin(e.target.value)}
                placeholder="e.g. P051900123K"
                className={`mt-1 w-full px-3 py-2 font-mono text-sm uppercase ${AP_SURFACES.input} ${
                  kycErrors.kraPin ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Nairobi County Business Permit Ref (optional)
              </span>
              <input
                type="text"
                value={countyPermitNumber}
                onChange={(e) => setCountyPermitNumber(e.target.value)}
                placeholder="e.g. NCC-BP-2026-5012"
                className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Authorized Director / Owner Name
              </span>
              <input
                id="kyc-directorName"
                type="text"
                required
                value={directorName}
                onChange={(e) => setDirectorName(e.target.value)}
                placeholder="Full legal name"
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  kycErrors.directorName ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Director National ID / Passport No.
              </span>
              <input
                id="kyc-directorNationalId"
                type="text"
                required
                value={directorNationalId}
                onChange={(e) => setDirectorNationalId(e.target.value)}
                placeholder="e.g. 30441122"
                className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input} ${
                  kycErrors.directorNationalId ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Payout Channel
              </span>
              <select
                value={payoutMethod}
                onChange={(e) =>
                  setPayoutMethod(
                    e.target.value as 'M-Pesa Paybill / Till' | 'Bank Transfer'
                  )
                }
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
              >
                <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input} ${
                  kycErrors.payoutAccount ? 'border-[#F05252]' : ''
                }`}
              />
            </label>

            <div className="sm:col-span-2 rounded-xl border border-dashed border-[#1E3A5F]/35 bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                    Supporting KYC Documents (CR12, KRA PIN, ID Copy)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                    Attach PDF or image files for compliance verification.
                  </p>
                </div>
                <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}>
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-2.5 py-1 font-mono text-[11px] text-[#20232B] dark:text-[#F4F5F7]"
                    >
                      <FileText className="h-3 w-3 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                      <span>{docName}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${docName}`}
                        onClick={() => removeDocument(docName)}
                        className="min-h-[44px] min-w-[44px] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(1);
              }}
              className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Back
            </button>
            <button
              type="submit"
              className={`rounded-xl px-6 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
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
          className={`mt-6 ${AP_SURFACES.card} p-6 sm:p-7 space-y-6`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                Shop Terms &amp; Conditions
              </h2>
              <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                Shown on your Vendor Profile and applied to every quotation you issue.
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplyStandardTerms}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] ${AP_SURFACES.btnTertiary}`}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Apply Standard Nairobi Terms
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Deposit &amp; Payment Terms
              </span>
              <textarea
                rows={2}
                required
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Cancellation &amp; Rescheduling Policy
              </span>
              <textarea
                rows={2}
                required
                value={cancellationPolicy}
                onChange={(e) => setCancellationPolicy(e.target.value)}
                className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Damage &amp; Loss Policy
              </span>
              <textarea
                rows={2}
                required
                value={damagePolicy}
                onChange={(e) => setDamagePolicy(e.target.value)}
                className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Annual / Multi-Day Rate Policy
              </span>
              <textarea
                rows={2}
                value={annualRatePolicy}
                onChange={(e) => setAnnualRatePolicy(e.target.value)}
                className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
              />
            </label>
          </div>

          <div className="border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                  Select Monthly Listing Plan &amp; Ata Wallet Funding
                </h3>
                <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                  Compare total monthly cost based on expected incoming event RFQs.
                </p>
              </div>
            </div>

            {/* Interactive Monthly RFQ Cost Estimator */}
            <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#20232B] dark:text-[#F4F5F7]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                  Expected Monthly RFQs
                </span>
                <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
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

            <div className="overflow-hidden rounded-xl border border-[#CBD2DE] dark:border-[#272B36]">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Monthly listing plans and included limits</caption>
                <thead>
                  <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]">
                    <th scope="col" className="px-4 py-3 font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Plan</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Price</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Listings</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Team</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {LISTING_PLANS.map((plan) => {
                    const selected = planId === plan.id;
                    return (
                      <tr
                        key={plan.id}
                        className={`border-b border-[#CBD2DE] dark:border-[#272B36] last:border-b-0 ${selected ? 'bg-[#1E3A5F]/8 dark:bg-[#1E3A5F]/18' : ''}`}
                      >
                        <th scope="row" className="px-4 py-3 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                          {plan.name}
                        </th>
                        <td className="px-4 py-3 font-mono font-semibold tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                          {plan.monthlyPriceKes === 0 ? 'Free' : `${formatCurrency(plan.monthlyPriceKes)} / mo`}
                        </td>
                        <td className="px-4 py-3 text-[#525C6E] dark:text-[#9CA3AF]">
                          {plan.maxActiveProducts ? `Up to ${plan.maxActiveProducts}` : 'Unlimited'}
                        </td>
                        <td className="px-4 py-3 text-[#525C6E] dark:text-[#9CA3AF]">
                          {plan.maxStaffAccounts}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setPlanId(plan.id);
                              setInitialWalletTopUpKes((prev) =>
                                Math.max(prev, plan.monthlyPriceKes + 2500)
                              );
                            }}
                            className={`inline-flex min-h-[44px] items-center rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                              selected
                                ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                                : 'border-[#CBD2DE] dark:border-[#272B36] text-[#1E3A5F] dark:text-[#A8CCF5] hover:border-[#1E3A5F]'
                            }`}
                          >
                            {selected ? 'Selected' : 'Choose'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
              RFQ unlock fees are charged separately and calculated from each event's declared
              budget using the published formula. The exact amount is shown before payment.
            </p>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4 sm:grid-cols-2 sm:items-center">
              <label className="block">
                <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                  className={`mt-1 w-full bg-[#FAF7F2] dark:bg-[#181B22] px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
                />
              </label>

              <div className="text-xs text-[#525C6E] dark:text-[#9CA3AF] space-y-1">
                <p>
                  First month plan fee:{' '}
                  <span className="font-mono font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                    {formatCurrency(selectedPlan.monthlyPriceKes)}
                  </span>
                </p>
                <p>
                  Remaining RFQ unlock balance:{' '}
                  <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                    {formatCurrency(remainingUnlockBalance)} ({coveredUnlocks} unlocks)
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(2);
              }}
              className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Back
            </button>
            <button
              type="submit"
              className={`rounded-xl px-6 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
            >
              Create Shop &amp; Submit KYC
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
