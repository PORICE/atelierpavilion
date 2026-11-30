import React, { useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  Search,
  Calendar,
  MapPin,
  Star,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  FileText,
  Truck,
  Plus,
  Send,
  Sliders,
  ChevronRight,
  CreditCard,
  User,
  MessageSquare,
} from 'lucide-react';
import { SemanticColorSet, SupportedFontFamily } from '../tokens';
import { PreviewViewport } from '../useDesignApproval';

interface RealisticAppPreviewsSectionProps {
  colors: SemanticColorSet;
  fontFamily: SupportedFontFamily;
  fontFamilyCss: string;
  viewport: PreviewViewport;
  onChangeViewport: (vp: PreviewViewport) => void;
}

type PreviewKey =
  | 'home'
  | 'catalog'
  | 'pdp'
  | 'supplier_store'
  | 'checkout'
  | 'rfq'
  | 'seller_dashboard'
  | 'superadmin_dashboard'
  | 'finance_dashboard'
  | 'customercare_dashboard';

interface PreviewMetadata {
  key: PreviewKey;
  label: string;
  badge: string;
  description: string;
}

const PREVIEWS_LIST: PreviewMetadata[] = [
  { key: 'home', label: 'A. Marketplace Home', badge: 'Customer', description: 'Hero banner, search with rotating terms, curated category carousel, featured gear' },
  { key: 'catalog', label: 'B. Equipment Discovery', badge: 'Customer', description: 'Category filters, price sliders, 3-column product cards, stock availability' },
  { key: 'pdp', label: 'C. Product Detail (PDP)', badge: 'Customer', description: 'High-res image gallery, contiguous booking module, specs table, vendor details' },
  { key: 'supplier_store', label: 'D. Supplier Storefront', badge: 'Vendor', description: 'Supplier brand banner, verified badge, fleet response SLA, item inventory' },
  { key: 'checkout', label: 'E. Booking Checkout', badge: 'Customer', description: 'Itemized equipment list, multi-day rental dates, security deposit, M-Pesa/Card' },
  { key: 'rfq', label: 'F. Custom RFQ Creation', badge: 'Customer', description: 'Multi-category event specification, guest count, power generator, custom bids' },
  { key: 'seller_dashboard', label: 'G. Supplier Studio', badge: 'Vendor', description: 'Monthly revenue, Ata Wallet balance, dispatch schedule, crew alerts' },
  { key: 'superadmin_dashboard', label: 'H. Super Admin Hub', badge: 'Admin', description: 'Platform GMV, supplier verification pipeline, dispute escalation desk' },
  { key: 'finance_dashboard', label: 'I. Finance & Escrow', badge: 'Finance', description: 'Held escrow funds, supplier payout runs, commission take-rate ledger' },
  { key: 'customercare_dashboard', label: 'J. Customer Care Desk', badge: 'Support', description: 'Live client inquiries, rental equipment claims, resolution SLA timers' },
];

export const RealisticAppPreviewsSection: React.FC<RealisticAppPreviewsSectionProps> = ({
  colors,
  fontFamily,
  fontFamilyCss,
  viewport,
  onChangeViewport,
}) => {
  const [activePreview, setActivePreview] = useState<PreviewKey>('home');

  const viewportWidthClass = {
    desktop: 'w-full max-w-6xl',
    tablet: 'w-full max-w-[768px]',
    mobile: 'w-full max-w-[375px]',
  }[viewport];

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
              10 Realistic Application Previews (A – J)
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 8 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Test your active typeface (<strong style={{ color: colors.primary }}>{fontFamily}</strong>) and semantic colors in live responsive viewport frames.
          </p>
        </div>

        {/* Viewport Frame Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl border shrink-0" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
          <button
            type="button"
            onClick={() => onChangeViewport('desktop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              viewport === 'desktop' ? 'shadow-xs' : ''
            }`}
            style={{
              backgroundColor: viewport === 'desktop' ? colors.surface : 'transparent',
              color: viewport === 'desktop' ? colors.primary : colors.textSecondary,
            }}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop (1440px)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewport('tablet')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              viewport === 'tablet' ? 'shadow-xs' : ''
            }`}
            style={{
              backgroundColor: viewport === 'tablet' ? colors.surface : 'transparent',
              color: viewport === 'tablet' ? colors.primary : colors.textSecondary,
            }}
          >
            <Tablet className="h-3.5 w-3.5" />
            <span>Tablet (768px)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewport('mobile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              viewport === 'mobile' ? 'shadow-xs' : ''
            }`}
            style={{
              backgroundColor: viewport === 'mobile' ? colors.surface : 'transparent',
              color: viewport === 'mobile' ? colors.primary : colors.textSecondary,
            }}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile (375px)</span>
          </button>
        </div>
      </div>

      {/* Screen Selection Tabs (A - J) */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {PREVIEWS_LIST.map((screen) => {
          const isActive = activePreview === screen.key;
          return (
            <button
              key={screen.key}
              type="button"
              onClick={() => setActivePreview(screen.key)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-2 ${
                isActive ? 'ring-2 shadow-xs' : 'hover:border-opacity-80'
              }`}
              style={{
                backgroundColor: isActive ? colors.surfaceElevated : colors.surface,
                borderColor: isActive ? colors.primary : colors.border,
                color: isActive ? colors.primary : colors.textSecondary,
                boxShadow: isActive ? `0 0 0 2px ${colors.primary}` : undefined,
              }}
            >
              <span>{screen.label}</span>
              <span
                className="text-[10px] px-1.5 py-0.2 rounded font-mono"
                style={{
                  backgroundColor: isActive ? colors.primaryLight : colors.background,
                  color: isActive ? colors.primary : colors.textMuted,
                }}
              >
                {screen.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Viewport Frame Container */}
      <div className="flex justify-center p-4 sm:p-8 rounded-3xl border bg-slate-900/5 dark:bg-black/30 overflow-x-auto" style={{ borderColor: colors.border }}>
        <div
          className={`${viewportWidthClass} rounded-2xl border shadow-lg overflow-hidden transition-all duration-300`}
          style={{
            backgroundColor: colors.background,
            borderColor: colors.border,
            fontFamily: fontFamilyCss,
          }}
        >
          {/* Top Frame Simulation Bar */}
          <div className="px-4 py-2 border-b flex items-center justify-between text-xs" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 font-mono text-[11px]" style={{ color: colors.textMuted }}>
                atelierpavilion.co.ke/{activePreview === 'home' ? '' : activePreview}
              </span>
            </div>
            <span className="text-[11px] font-mono" style={{ color: colors.textMuted }}>
              {viewport.toUpperCase()} · {fontFamily}
            </span>
          </div>

          {/* VIEWPORT CONTENT BODY */}
          <div className="p-4 sm:p-6 space-y-6 min-h-[520px]">
            {/* A. MARKETPLACE HOME */}
            {activePreview === 'home' && (
              <div className="space-y-6">
                {/* Header Mockup */}
                <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: colors.border }}>
                  <div className="font-bold text-base tracking-tight" style={{ color: colors.textPrimary }}>
                    Atelier Pavilion
                  </div>
                  <div className="hidden sm:flex items-center gap-4 text-xs font-medium" style={{ color: colors.textSecondary }}>
                    <span>Browse Equipment</span>
                    <span>For Event Planners</span>
                    <span>Become a Supplier</span>
                  </div>
                  <button className="px-3 py-1.5 text-xs font-semibold rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                    Quote Bag (3)
                  </button>
                </div>

                {/* Hero Banner */}
                <div className="p-6 sm:p-10 rounded-2xl border space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.primary }}>
                    Curated Nairobi Event Rentals
                  </span>
                  <h1 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-xl" style={{ color: colors.textPrimary }}>
                    Hire marquees, chiavari chairs, and ambient lighting in minutes.
                  </h1>
                  {/* Rotating Search bar */}
                  <div className="flex items-center gap-2 p-2 rounded-xl border max-w-md shadow-xs" style={{ backgroundColor: colors.background, borderColor: colors.border }}>
                    <Search className="h-4 w-4 ml-1" style={{ color: colors.textMuted }} />
                    <span className="text-xs font-medium flex-1" style={{ color: colors.textSecondary }}>
                      Search <strong style={{ color: colors.primary }}>Clear Span High-Peak Tents</strong>...
                    </span>
                    <button className="px-3 py-1 text-xs font-semibold rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                      Search
                    </button>
                  </div>
                </div>

                {/* Categories Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {['Tents & Marquees', 'Seating & Lounges', 'Lighting & Rigging', 'Linens & Tableware'].map((cat) => (
                    <div key={cat} className="p-3 rounded-xl border text-center text-xs font-semibold" style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }}>
                      {cat}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* B. CATALOG DISCOVERY */}
            {activePreview === 'catalog' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                    Equipment Catalog (142 Items Available)
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span style={{ color: colors.textMuted }}>Sort by:</span>
                    <span className="font-semibold" style={{ color: colors.primary }}>Most Popular</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { name: 'Gold Resin Chiavari Chair', cat: 'Seating', price: '350', loc: 'Industrial Area' },
                    { name: 'Alpine 15m × 30m Clear Marquee', cat: 'Tents', price: '145,000', loc: 'Westlands' },
                    { name: 'Warm Bistro Festoon Lighting (100m)', cat: 'Lighting', price: '18,000', loc: 'Karen' },
                  ].map((item) => (
                    <div key={item.name} className="p-4 rounded-xl border flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                      <div className="h-28 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center text-xs font-mono" style={{ color: colors.textMuted }}>
                        [Thumbnail]
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase" style={{ color: colors.textMuted }}>{item.cat}</span>
                        <h4 className="text-xs font-bold mt-0.5 line-clamp-1" style={{ color: colors.textPrimary }}>{item.name}</h4>
                        <div className="text-[11px] mt-1" style={{ color: colors.textSecondary }}>{item.loc}</div>
                      </div>
                      <div className="pt-2 border-t flex items-baseline justify-between" style={{ borderColor: colors.borderSubtle }}>
                        <span className="text-xs font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES {item.price}</span>
                        <button className="px-2 py-1 text-[11px] font-semibold rounded text-white" style={{ backgroundColor: colors.primary }}>
                          Add to Quote
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* C. PRODUCT DETAIL PAGE (PDP) */}
            {activePreview === 'pdp' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
                <div className="sm:col-span-7 space-y-4">
                  <div className="h-56 rounded-xl bg-black/5 dark:bg-white/10 flex items-center justify-center font-mono text-xs" style={{ color: colors.textMuted }}>
                    [High-Resolution Gallery: Alpine 15m Marquee]
                  </div>
                  <div>
                    <h2 className="text-xl font-bold" style={{ color: colors.textPrimary }}>
                      Alpine Crystal Clear 15m × 30m High-Peak Tent
                    </h2>
                    <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                      Supplied by Apex Tents & Rigging · Certified structural engineering certificate for gust winds up to 65 km/h.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border text-xs space-y-1" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <div className="font-semibold" style={{ color: colors.textPrimary }}>Specifications:</div>
                    <div className="text-xs" style={{ color: colors.textSecondary }}>Capacity: 300 seated guests with buffet corridor</div>
                    <div className="text-xs" style={{ color: colors.textSecondary }}>Material: Heavy-duty 850gsm blackout roof & clear sidewalls</div>
                  </div>
                </div>

                {/* Contiguous Booking Box */}
                <div className="sm:col-span-5 p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <div>
                    <div className="text-xs" style={{ color: colors.textMuted }}>Daily Rental Rate</div>
                    <div className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: colors.textPrimary }}>
                      KES 145,000
                    </div>
                    <div className="mt-3 space-y-2 text-xs">
                      <div>
                        <label className="font-semibold block" style={{ color: colors.textPrimary }}>Dates</label>
                        <div className="p-2 rounded border font-mono text-[11px]" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                          Oct 16, 2026 &rarr; Oct 18, 2026 (3 Days)
                        </div>
                      </div>
                      <div>
                        <label className="font-semibold block" style={{ color: colors.textPrimary }}>Quantity Required</label>
                        <input readOnly value="1 Unit (Available)" className="w-full p-2 rounded border text-xs outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t" style={{ borderColor: colors.borderSubtle }}>
                    <div className="flex justify-between text-xs">
                      <span style={{ color: colors.textMuted }}>Subtotal (3 days)</span>
                      <span className="font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES 435,000</span>
                    </div>
                    <button className="w-full py-2.5 text-xs font-semibold rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                      Add to Quotation Bag
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* D. SUPPLIER STOREFRONT */}
            {activePreview === 'supplier_store' && (
              <div className="space-y-5">
                <div className="p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl flex items-center justify-center font-bold text-lg text-white shrink-0" style={{ backgroundColor: colors.secondary }}>
                      AP
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold" style={{ color: colors.textPrimary }}>Apex Tents & Events Kenya</h2>
                        <ShieldCheck className="h-4 w-4" style={{ color: colors.success }} />
                      </div>
                      <div className="flex items-center gap-2 text-xs mt-1" style={{ color: colors.textSecondary }}>
                        <span className="font-semibold" style={{ color: colors.textPrimary }}>4.9 ★</span>
                        <span>· 142 Events Fulfilled · Nairobi Industrial Area</span>
                      </div>
                    </div>
                  </div>
                  <button className="px-4 py-2 text-xs font-semibold rounded-lg text-white shrink-0" style={{ backgroundColor: colors.primary }}>
                    Request Custom Supplier RFQ
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <div className="font-bold text-sm tabular-nums" style={{ color: colors.textPrimary }}>42</div>
                    <div className="text-[11px]" style={{ color: colors.textMuted }}>Tents in Fleet</div>
                  </div>
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <div className="font-bold text-sm tabular-nums" style={{ color: colors.textPrimary }}>&lt; 15m</div>
                    <div className="text-[11px]" style={{ color: colors.textMuted }}>Avg Response Time</div>
                  </div>
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <div className="font-bold text-sm tabular-nums" style={{ color: colors.textPrimary }}>99.2%</div>
                    <div className="text-[11px]" style={{ color: colors.textMuted }}>On-Time Delivery</div>
                  </div>
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <div className="font-bold text-sm tabular-nums" style={{ color: colors.textPrimary }}>KES 10M</div>
                    <div className="text-[11px]" style={{ color: colors.textMuted }}>Public Liability Cover</div>
                  </div>
                </div>
              </div>
            )}

            {/* E. BOOKING CHECKOUT */}
            {activePreview === 'checkout' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
                <div className="sm:col-span-7 space-y-4">
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Event Venue & Contact Details</h3>
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="font-semibold block" style={{ color: colors.textPrimary }}>Client Name</label>
                      <input readOnly value="Wanjiku Kamau" className="w-full p-2 rounded-lg border outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                    </div>
                    <div>
                      <label className="font-semibold block" style={{ color: colors.textPrimary }}>Delivery Venue Coordinates</label>
                      <input readOnly value="Windsor Golf Hotel & Country Club, Ridgeways" className="w-full p-2 rounded-lg border outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                    </div>
                    <div>
                      <label className="font-semibold block" style={{ color: colors.textPrimary }}>Payment Method</label>
                      <div className="flex gap-2">
                        <button className="flex-1 p-2 rounded-lg border font-semibold text-xs" style={{ backgroundColor: colors.primaryLight, borderColor: colors.primary, color: colors.primary }}>
                          M-Pesa Express (Direct STK Push)
                        </button>
                        <button className="flex-1 p-2 rounded-lg border font-medium text-xs" style={{ borderColor: colors.border, color: colors.textSecondary }}>
                          Credit / Debit Card
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="sm:col-span-5 p-5 rounded-xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.textMuted }}>Escrow Order Summary</h4>
                  <div className="text-xs divide-y space-y-1.5" style={{ borderColor: colors.borderSubtle }}>
                    <div className="flex justify-between pt-1">
                      <span>250× Chiavari Chairs</span>
                      <span className="font-semibold tabular-nums">KES 87,500</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span>1× Alpine Marquee 15×30</span>
                      <span className="font-semibold tabular-nums">KES 145,000</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span>Delivery & Setup Crew</span>
                      <span className="font-semibold tabular-nums">KES 15,000</span>
                    </div>
                    <div className="flex justify-between pt-2 text-sm font-bold">
                      <span>Total Escrow Amount</span>
                      <span className="tabular-nums" style={{ color: colors.primary }}>KES 247,500</span>
                    </div>
                  </div>
                  <button className="w-full py-2.5 text-xs font-semibold rounded-lg text-white mt-2" style={{ backgroundColor: colors.primary }}>
                    Authorize Escrow Payment
                  </button>
                </div>
              </div>
            )}

            {/* F. RFQ CREATION */}
            {activePreview === 'rfq' && (
              <div className="space-y-4 max-w-2xl mx-auto">
                <div>
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Broadcast Bespoke Event RFQ</h3>
                  <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                    Certified suppliers within Nairobi will submit itemized binding quotes within 2 hours.
                  </p>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold block" style={{ color: colors.textPrimary }}>Event Title</label>
                    <input readOnly value="Annual Tech Innovation Awards Gala" className="w-full p-2 rounded-lg border outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block" style={{ color: colors.textPrimary }}>Guest Count</label>
                      <input readOnly value="450 Seated Guests" className="w-full p-2 rounded-lg border outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                    </div>
                    <div>
                      <label className="font-semibold block" style={{ color: colors.textPrimary }}>Target Budget Ceiling</label>
                      <input readOnly value="KES 650,000" className="w-full p-2 rounded-lg border outline-none" style={{ borderColor: colors.border, backgroundColor: colors.background }} />
                    </div>
                  </div>
                  <div>
                    <label className="font-semibold block" style={{ color: colors.textPrimary }}>Required Rental Categories</label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {['Clear Span Marquee', 'Chiavari Seating', 'Stage Rigging & Line Array', 'Ambient Mood Lighting'].map((cat) => (
                        <span key={cat} className="px-2.5 py-1 rounded-md text-[11px] font-semibold" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>
                          ✓ {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button className="w-full py-2 text-xs font-semibold rounded-lg text-white mt-2" style={{ backgroundColor: colors.primary }}>
                    Broadcast RFQ to 14 Suppliers
                  </button>
                </div>
              </div>
            )}

            {/* G. SUPPLIER STUDIO DASHBOARD */}
            {activePreview === 'seller_dashboard' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Supplier Command Studio</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>
                    Fleet Operational: 100%
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span className="text-xs" style={{ color: colors.textMuted }}>Total Earnings</span>
                    <div className="text-xl font-bold tabular-nums mt-1" style={{ color: colors.textPrimary }}>KES 2,490,000</div>
                    <span className="text-[10px] font-bold" style={{ color: colors.success }}>+13.2% MoM</span>
                  </div>
                  <div className="p-4 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span className="text-xs" style={{ color: colors.textMuted }}>Ata Escrow Wallet</span>
                    <div className="text-xl font-bold tabular-nums mt-1" style={{ color: colors.textPrimary }}>KES 540,000</div>
                    <span className="text-[10px]" style={{ color: colors.textMuted }}>Available to withdraw</span>
                  </div>
                  <div className="p-4 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span className="text-xs" style={{ color: colors.textMuted }}>Pending RFQs</span>
                    <div className="text-xl font-bold tabular-nums mt-1" style={{ color: colors.textPrimary }}>3 New</div>
                    <span className="text-[10px] font-bold" style={{ color: colors.warning }}>Requires 1hr response</span>
                  </div>
                </div>
              </div>
            )}

            {/* H. SUPER ADMIN DASHBOARD */}
            {activePreview === 'superadmin_dashboard' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Platform Oversight & Verification</h3>
                  <span className="text-xs font-mono" style={{ color: colors.textMuted }}>Superadmin Portal</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span style={{ color: colors.textMuted }}>Monthly GMV</span>
                    <div className="text-base font-bold tabular-nums mt-0.5" style={{ color: colors.textPrimary }}>KES 18.4M</div>
                  </div>
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span style={{ color: colors.textMuted }}>Active Suppliers</span>
                    <div className="text-base font-bold tabular-nums mt-0.5" style={{ color: colors.textPrimary }}>64 Verified</div>
                  </div>
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span style={{ color: colors.textMuted }}>Verification Queue</span>
                    <div className="text-base font-bold tabular-nums mt-0.5" style={{ color: colors.warning }}>2 Pending</div>
                  </div>
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                    <span style={{ color: colors.textMuted }}>Dispute Rate</span>
                    <div className="text-base font-bold tabular-nums mt-0.5" style={{ color: colors.success }}>0.14%</div>
                  </div>
                </div>
              </div>
            )}

            {/* I. FINANCE DASHBOARD */}
            {activePreview === 'finance_dashboard' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Financial Ledger & Escrow Settlement</h3>
                  <button className="px-3 py-1 text-xs font-semibold rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                    Trigger Payout Run
                  </button>
                </div>
                <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold" style={{ color: colors.textPrimary }}>Escrow Balances by Status</span>
                    <span className="text-[11px] font-mono" style={{ color: colors.textMuted }}>KRA Compliant</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                      <span className="text-[11px]" style={{ color: colors.textMuted }}>Held in Safe Escrow</span>
                      <div className="text-sm font-bold tabular-nums mt-1" style={{ color: colors.textPrimary }}>KES 5,420,000</div>
                    </div>
                    <div className="p-3 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                      <span className="text-[11px]" style={{ color: colors.textMuted }}>Ready for Payout</span>
                      <div className="text-sm font-bold tabular-nums mt-1" style={{ color: colors.success }}>KES 1,280,000</div>
                    </div>
                    <div className="p-3 rounded-lg border" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                      <span className="text-[11px]" style={{ color: colors.textMuted }}>Take-Rate Fee (5%)</span>
                      <div className="text-sm font-bold tabular-nums mt-1" style={{ color: colors.primary }}>KES 271,000</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* J. CUSTOMER CARE DASHBOARD */}
            {activePreview === 'customercare_dashboard' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>Customer Care & Resolution Desk</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>
                    Response SLA: 4m 12s
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    { id: '#TKT-991', user: 'James M. (Planner)', issue: 'Need additional 50 Chiavari chairs for ongoing setup', time: '3m ago', priority: 'High' },
                    { id: '#TKT-992', user: 'Apex Tents', issue: 'Customer request gate entry clearance pass for delivery truck', time: '14m ago', priority: 'Medium' },
                  ].map((tkt) => (
                    <div key={tkt.id} className="p-3 rounded-xl border flex items-center justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold" style={{ color: colors.textPrimary }}>{tkt.id}</span>
                          <span className="font-semibold" style={{ color: colors.textPrimary }}>{tkt.user}</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded" style={{ backgroundColor: tkt.priority === 'High' ? colors.dangerLight : colors.infoLight, color: tkt.priority === 'High' ? colors.danger : colors.info }}>
                            {tkt.priority}
                          </span>
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>{tkt.issue}</div>
                      </div>
                      <button className="px-2.5 py-1 text-xs font-semibold rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                        Resolve
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
