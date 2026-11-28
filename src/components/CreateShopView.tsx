import React, { useState } from 'react';
import { ArrowLeft, Check, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ListingPlanId } from '../types/rental';
import { readAndResizeLogoFile } from '../utils/imageUpload';
import { FormErrorSummary } from './FormErrorSummary';
import { formatCurrency, getListingPlan, LISTING_PLANS } from '../utils/pricing';

export const CreateShopView: React.FC = () => {
 const { createShop, setActiveView } = useMarketplace();

 const [step, setStep] = useState<1 | 2 | 3>(1);
 const [formError, setFormError] = useState<string | null>(null);
 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
 const [payoutMethod, setPayoutMethod] = useState<'M-Pesa Paybill / Till' | 'Bank Transfer'>(
 'M-Pesa Paybill / Till'
 );
 const [payoutAccount, setPayoutAccount] = useState('');

 // Step 3: Shop Terms & Conditions + Plan Selection
 const [paymentTerms, setPaymentTerms] = useState(
 '40% booking deposit on confirmation to lock dates. Balance due 5 days before load-in within Nairobi.'
 );
 const [cancellationPolicy, setCancellationPolicy] = useState(
 'Full deposit refund up to 14 days prior to event; 50% credit for rescheduling within 7–13 days.'
 );
 const [damagePolicy, setDamagePolicy] = useState(
 'Normal wear covered by damage waiver. Structural breakage or missing items billed at replacement cost.'
 );
 const [annualRatePolicy, setAnnualRatePolicy] = useState(
 'Published KES rates cover the 2026–2027 season with automatic 3-day weekend and 7-day weekly package tiers.'
 );
 const [planId, setPlanId] = useState<ListingPlanId>('starter');
 const [initialWalletTopUpKes, setInitialWalletTopUpKes] = useState(5000);

 const selectedPlan = getListingPlan(planId);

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
 };

 const handleNextStep1 = (e: React.FormEvent) => {
 e.preventDefault();
 const errs: Record<string, string> = {};
 if (!name.trim()) errs.name = 'Shop name is required.';
 if (!city.trim()) errs.city = 'City is required.';
 if (!contactEmail.trim()) errs.contactEmail = 'Dispatch email is required.';
 else if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(contactEmail.trim()))
 errs.contactEmail = 'Enter a valid email address.';
 if (!phone.trim()) errs.phone = 'Dispatch phone is required.';
 setFieldErrors(errs);
 if (Object.keys(errs).length > 0) {
 setFormError('Please fix the highlighted fields.');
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
 if (
 !legalName.trim() ||
 !registrationNumber.trim() ||
 !kraPin.trim() ||
 !directorName.trim() ||
 !directorNationalId.trim() ||
 !payoutAccount.trim()
 ) {
 setFormError(
 'Please complete all required KYC registration, KRA PIN, director ID, and payout fields.'
 );
 return;
 }
 setFormError(null);
 setStep(3);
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

 return (
 <div className="mx-auto max-w-[960px] px-6 py-9">
 {/* Top Breadcrumb */}
 <div className="flex items-center justify-between border-b border-[#DCD3C6] dark:border-[#37332E] pb-4 text-xs text-[#635B50] dark:text-[#B3A89A]">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="inline-flex items-center gap-1.5 font-medium text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] cursor-pointer"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to Catalog
 </button>
 <span className="font-mono tabular-nums">Step {step} of 3</span>
 </div>

 {/* Page Title */}
 <div className="mt-7">
 <p className="text-xs font-medium tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Partner Onboarding · Nairobi Marketplace
 </p>
 <h1 className="mt-2 font-editorial text-4xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Open a Rental Shop on Atelier Pavilion
 </h1>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 Register your rental company, complete Kenyan business KYC, set your shop
 terms, and choose your monthly listing tier.
 </p>
 </div>

 {/* Stepper Tabs */}
 <div
 role="tablist"
 aria-label="Shop onboarding steps"
 className="mt-7 grid grid-cols-3 gap-2 rounded-sm bg-[#EDE7DC] dark:bg-[#26231F] p-1"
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
 if (item.num <= step) setStep(item.num);
 }}
 className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
 active
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : completed
 ? 'text-[#1E3A5F] cursor-pointer'
 : 'text-[#635B50] dark:text-[#B3A89A]'
 }`}
 >
 {completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
 <span>{item.label}</span>
 </button>
 );
 })}
 </div>

 {formError && (
 <div className="mt-5 rounded-md border border-[#991B1B]/30 bg-[#991B1B]/10 px-4 py-3 text-xs font-medium text-[#991B1B]">
 {formError}
 </div>
 )}

 {/* STEP 1: SHOP IDENTITY & PRICING DEFAULTS */}
 {step === 1 && (
 <form
 noValidate
 onSubmit={handleNextStep1}
 className="mt-6 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-7 space-y-5"
 >
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Profile & Protected Dispatch Contacts
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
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
 <div className="sm:col-span-2 rounded-md border border-dashed border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] p-4">
 <div className="flex flex-wrap items-center justify-between gap-4">
 <div className="flex items-center gap-3.5">
 {logoDataUrl ? (
 <img
 src={logoDataUrl}
 alt="Uploaded shop logo preview"
 referrerPolicy="no-referrer"
 className="h-14 w-14 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] object-contain p-1 shrink-0"
 />
 ) : (
 <div
 aria-hidden="true"
 className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] font-editorial text-lg font-semibold text-[#635B50] dark:text-[#B3A89A]"
 >
 {(name.trim() || 'AP').slice(0, 2).toUpperCase()}
 </div>
 )}
 <div>
 <p className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Logo (Appears on Storefront & PDF Quotations)
 </p>
 <p className="mt-0.5 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Upload a PNG, JPG, WebP, or SVG logo image from your device.
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer">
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
 className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Remove
 </button>
 )}
 </div>
 </div>
 </div>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className={`mt-1 w-full rounded-md border bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:outline-none ${
 fieldErrors.name ? 'border-[#991B1B]' : 'border-[#DCD3C6] dark:border-[#37332E] focus:border-[#1E3A5F]'
 }`}
 />
 {fieldErrors.name && (
 <p id="err-name" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.name}
 </p>
 )}
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className={`mt-1 w-full rounded-md border bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:outline-none ${
 fieldErrors.city ? 'border-[#991B1B]' : 'border-[#DCD3C6] dark:border-[#37332E] focus:border-[#1E3A5F]'
 }`}
 />
 {fieldErrors.city && (
 <p id="err-city" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.city}
 </p>
 )}
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Inventory Specialty
 </span>
 <input
 type="text"
 value={specialty}
 onChange={(e) => setSpecialty(e.target.value)}
 placeholder="e.g. Clear-span marquees, banquet seating, and garden lighting"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Dispatch Email (Protected until booking)
 </span>
 <input
 id="shop-email"
 type="email"
 required
 autoComplete="email"
 aria-invalid={!!fieldErrors.contactEmail}
 aria-describedby={fieldErrors.contactEmail ? 'err-email' : undefined}
 value={contactEmail}
 onChange={(e) => setContactEmail(e.target.value)}
 placeholder="bookings@yourcompany.co.ke"
 className={`mt-1 w-full rounded-md border bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:outline-none ${
 fieldErrors.contactEmail ? 'border-[#991B1B]' : 'border-[#DCD3C6] dark:border-[#37332E] focus:border-[#1E3A5F]'
 }`}
 />
 {fieldErrors.contactEmail && (
 <p id="err-email" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.contactEmail}
 </p>
 )}
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className={`mt-1 w-full rounded-md border bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:outline-none ${
 fieldErrors.phone ? 'border-[#991B1B]' : 'border-[#DCD3C6] dark:border-[#37332E] focus:border-[#1E3A5F]'
 }`}
 />
 {fieldErrors.phone && (
 <p id="err-phone" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.phone}
 </p>
 )}
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <div className="grid grid-cols-2 gap-3">
 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">VAT Rate (%)</span>
 <input
 type="number"
 min={0}
 max={25}
 value={defaultTaxRate}
 onChange={(e) =>
 setDefaultTaxRate(Math.max(0, Number(e.target.value) || 0))
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>
 </div>

 <div className="flex justify-end border-t border-[#DCD3C6] dark:border-[#37332E] pt-5">
 <button
 type="submit"
 className="rounded-md bg-[#1E3A5F] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Continue to Business KYC
 </button>
 </div>
 </form>
 )}

 {/* STEP 2: BUSINESS KYC VERIFICATION */}
 {step === 2 && (
 <form
 onSubmit={handleNextStep2}
 className="mt-6 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-7 space-y-5"
 >
 <div className="flex items-start justify-between gap-4">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Business KYC & Payout Verification
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Required before publishing products publicly or unlocking planner RFQs.
 </p>
 </div>
 <ShieldCheck className="h-5 w-5 text-[#1E3A5F] shrink-0" aria-hidden="true" />
 </div>

 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Registered Legal Business Name
 </span>
 <input
 type="text"
 required
 value={legalName}
 onChange={(e) => setLegalName(e.target.value)}
 placeholder="e.g. Rift Valley Event Hire Limited"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Business Registration / CR12 Number
 </span>
 <input
 type="text"
 required
 value={registrationNumber}
 onChange={(e) => setRegistrationNumber(e.target.value)}
 placeholder="e.g. PVT-2024-90123"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">KRA PIN</span>
 <input
 type="text"
 required
 value={kraPin}
 onChange={(e) => setKraPin(e.target.value)}
 placeholder="e.g. P051900123K"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm uppercase text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Nairobi County Business Permit Ref
 </span>
 <input
 type="text"
 value={countyPermitNumber}
 onChange={(e) => setCountyPermitNumber(e.target.value)}
 placeholder="e.g. NCC-BP-2026-5012"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Authorized Director / Owner Name
 </span>
 <input
 type="text"
 required
 value={directorName}
 onChange={(e) => setDirectorName(e.target.value)}
 placeholder="Full legal name"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Director National ID / Passport No.
 </span>
 <input
 type="text"
 required
 value={directorNationalId}
 onChange={(e) => setDirectorNationalId(e.target.value)}
 placeholder="e.g. 30441122"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Payout Channel</span>
 <select
 value={payoutMethod}
 onChange={(e) =>
 setPayoutMethod(
 e.target.value as 'M-Pesa Paybill / Till' | 'Bank Transfer'
 )
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
 <option value="Bank Transfer">Bank Transfer</option>
 </select>
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 {payoutMethod === 'M-Pesa Paybill / Till'
 ? 'M-Pesa Till or Paybill & Account'
 : 'Bank Name & Account Number'}
 </span>
 <input
 type="text"
 required
 value={payoutAccount}
 onChange={(e) => setPayoutAccount(e.target.value)}
 placeholder={
 payoutMethod === 'M-Pesa Paybill / Till'
 ? 'e.g. Till 5120984 · Rift Valley Event Hire'
 : 'e.g. Equity Bank Westlands · Acc 0120987654321'
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <div className="sm:col-span-2 rounded-md border border-dashed border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] p-4">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div>
 <p className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Supporting KYC Documents (CR12, KRA PIN, ID Copy)
 </p>
 <p className="mt-0.5 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Attach PDF or image files for compliance verification.
 </p>
 </div>
 <label className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer">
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
 <p className="mt-2 font-mono text-[11px] text-[#1E3A5F]">
 Attached: {documentNames.join(' · ')}
 </p>
 )}
 </div>
 </div>

 <div className="flex items-center justify-between border-t border-[#DCD3C6] dark:border-[#37332E] pt-5">
 <button
 type="button"
 onClick={() => setStep(1)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Back
 </button>
 <button
 type="submit"
 className="rounded-md bg-[#1E3A5F] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Continue to Terms & Plan
 </button>
 </div>
 </form>
 )}

 {/* STEP 3: TERMS & CONDITIONS + LISTING PLAN */}
 {step === 3 && (
 <form
 onSubmit={handleSubmitShop}
 className="mt-6 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-7 space-y-6"
 >
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Terms & Conditions
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Shown on your Vendor Profile and applied to every quotation you issue.
 </p>
 </div>

 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Deposit & Payment Terms
 </span>
 <textarea
 rows={2}
 required
 value={paymentTerms}
 onChange={(e) => setPaymentTerms(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Cancellation & Rescheduling Policy
 </span>
 <textarea
 rows={2}
 required
 value={cancellationPolicy}
 onChange={(e) => setCancellationPolicy(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Damage & Loss Policy
 </span>
 <textarea
 rows={2}
 required
 value={damagePolicy}
 onChange={(e) => setDamagePolicy(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 Annual / Multi-Day Rate Policy
 </span>
 <textarea
 rows={2}
 value={annualRatePolicy}
 onChange={(e) => setAnnualRatePolicy(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <div className="border-t border-[#DCD3C6] dark:border-[#37332E] pt-5 space-y-4">
 <div>
 <h3 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Select Monthly Listing Plan & Ata Wallet Funding
 </h3>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Pay according to active products listed and unlock incoming RFQs from
 your Ata Wallet.
 </p>
 </div>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
 {LISTING_PLANS.map((plan) => {
 const selected = planId === plan.id;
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
 className={`rounded-sm border p-4 text-left transition-colors cursor-pointer ${
 selected
 ? 'border-[#1E3A5F] bg-[#F6F2EC] dark:bg-[#26231F]'
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] hover:border-[#191714]/40'
 }`}
 >
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">{plan.audience}</p>
 <p className="mt-1 font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {plan.name}
 </p>
 <p className="mt-2 font-mono text-lg font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(plan.monthlyPriceKes)}
 <span className="text-xs font-normal text-[#635B50] dark:text-[#B3A89A]"> / mo</span>
 </p>
 <p className="mt-2 text-xs text-[#635B50] dark:text-[#B3A89A]">
 {plan.maxActiveProducts
 ? `Up to ${plan.maxActiveProducts} active products`
 : 'Unlimited active products'}
 </p>
 <p className="mt-1 font-mono text-xs text-[#1E3A5F] tabular-nums">
 {formatCurrency(plan.rfqUnlockFeeKes)} per RFQ unlock
 </p>
 </button>
 );
 })}
 </div>

 <div className="grid grid-cols-1 gap-4 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] p-4 sm:grid-cols-2 sm:items-center">
 <label className="block">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 font-mono text-sm tabular-nums text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <div className="text-xs text-[#635B50] dark:text-[#B3A89A] space-y-1">
 <p>
 First month plan fee:{' '}
 <span className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(selectedPlan.monthlyPriceKes)}
 </span>
 </p>
 <p>
 Remaining RFQ unlock balance:{' '}
 <span className="font-mono font-semibold text-[#1E3A5F] tabular-nums">
 {formatCurrency(
 Math.max(0, initialWalletTopUpKes - selectedPlan.monthlyPriceKes)
 )}
 </span>
 </p>
 </div>
 </div>
 </div>

 <div className="flex items-center justify-between border-t border-[#DCD3C6] dark:border-[#37332E] pt-5">
 <button
 type="button"
 onClick={() => setStep(2)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Back
 </button>
 <button
 type="submit"
 className="rounded-md bg-[#1E3A5F] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Create Shop & Submit KYC
 </button>
 </div>
 </form>
 )}
 </div>
 );
};
