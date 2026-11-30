import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatCurrency } from '../utils/pricing';
import {
  TERMS_METADATA,
  TERMS_NAV,
  TERMS_SECTIONS,
  type TermsBlock,
} from '../content/termsOfService';

const NAVY_TEXT = 'text-[#1E3A5F] dark:text-[#A8CCF5]';
const NAVY_SURFACE = 'bg-[#1E3A5F] text-white hover:bg-[#162D4A]';
const CARD =
  'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#181B22]';
const PANEL =
  'rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]';
const MUTED = 'text-[#525C6E] dark:text-[#9CA3AF]';
const BODY = 'text-[#20232B] dark:text-[#F4F5F7]';
const SERIF_FONT: React.CSSProperties = {
  fontFamily: '"Cormorant Garamond", Georgia, serif',
};

const Mono: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`font-mono text-[0.92em] tabular-nums ${className}`}>{children}</span>
);

type LegalSectionProps = {
  id: string;
  title: string;
  kicker?: string;
  children: React.ReactNode;
};

const LegalSection: React.FC<LegalSectionProps> = ({ id, title, kicker, children }) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    tabIndex={-1}
    className={`${CARD} scroll-mt-6 p-5 sm:p-6 focus:outline-none`}
  >
    <div className="border-b border-[#CBD2DE] pb-4 dark:border-[#272B36]">
      {kicker && (
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1E3A5F] dark:text-[#A8CCF5]">
          {kicker}
        </p>
      )}
      <h2
        id={`${id}-heading`}
        style={SERIF_FONT}
        className={`mt-1 font-serif text-2xl font-semibold sm:text-[28px] ${BODY}`}
      >
        {title}
      </h2>
    </div>
    <div className="mt-4 space-y-3 text-sm leading-7 text-[#3B4250] dark:text-[#D1D5DB]">
      {children}
    </div>
  </section>
);

type PageFrameProps = {
  eyebrow: string;
  title: string;
  intro: React.ReactNode;
  navItems: { id: string; label: string }[];
  children: React.ReactNode;
};

const PageFrame: React.FC<PageFrameProps> = ({ eyebrow, title, intro, navItems, children }) => (
  <div className="w-full bg-[#F3F0EA] dark:bg-[#111318]">
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 sm:px-6 sm:py-14">
      <header className={`${CARD} p-5 sm:p-8`}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1E3A5F] dark:text-[#A8CCF5]">
          {eyebrow}
        </p>
        <h1
          style={SERIF_FONT}
          className={`mt-2 font-serif text-4xl font-semibold sm:text-5xl ${BODY}`}
        >
          {title}
        </h1>
        <div className={`mt-4 max-w-3xl text-sm leading-7 ${MUTED}`}>{intro}</div>
      </header>

      <nav
        aria-label="On this page"
        className={`mt-5 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] p-4 dark:bg-[#181B22]`}
      >
        <p className={`text-xs font-semibold uppercase tracking-[0.12em] ${NAVY_TEXT}`}>
          On this page
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  const target = document.getElementById(item.id);
                  if (!target) return;
                  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  target.scrollIntoView({
                    behavior: reduceMotion ? 'auto' : 'smooth',
                    block: 'start',
                  });
                  target.focus({ preventScroll: true });
                }}
                className={`inline-flex min-h-[44px] items-center rounded-lg border border-[#CBD2DE] px-3 py-1.5 text-xs font-medium hover:border-[#1E3A5F] hover:bg-[#1E3A5F]/8 hover:text-[#162D4A] dark:border-[#272B36] dark:hover:border-[#A8CCF5] dark:hover:text-[#A8CCF5] ${MUTED} cursor-pointer`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-5 space-y-5">{children}</div>
    </div>
  </div>
);

type SupportContactProps = {
  showToast: ReturnType<typeof useMarketplace>['showToast'];
  createSupportTicket: ReturnType<typeof useMarketplace>['createSupportTicket'];
  subjectDefault: string;
};

const SupportContact: React.FC<SupportContactProps> = ({
  showToast,
  createSupportTicket,
  subjectDefault,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [requesterType, setRequesterType] = useState<'customer' | 'supplier'>('customer');
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast('Add your name, email and message before sending');
      return;
    }
    const ticketId = createSupportTicket({
      subject: subjectDefault,
      requesterName: name.trim(),
      requesterEmail: email.trim(),
      requesterType,
      category,
      priority: 'normal',
      message: message.trim(),
    });
    showToast(`Support request ${ticketId} added to the platform queue`);
    setName('');
    setEmail('');
    setMessage('');
  };

  const fieldClass =
    'min-h-[44px] w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-2 text-sm text-[#20232B] dark:text-[#F4F5F7] focus:border-[#1E3A5F] focus:outline-none';
  const labelClass = `block text-xs font-semibold ${BODY}`;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      tabIndex={-1}
      className={`${CARD} scroll-mt-6 p-5 sm:p-6 focus:outline-none`}
    >
      <h2
        id="contact-heading"
        style={SERIF_FONT}
        className={`font-serif text-2xl font-semibold sm:text-[28px] ${BODY}`}
      >
        Contact us through the support flow
      </h2>
      <p className={`mt-2 text-sm leading-7 ${MUTED}`}>
        Use this in-app form to ask a question, request records, report a problem or raise a privacy
        request. Your message is stored as a support ticket in the platform queue. Do not include
        full card numbers, passwords or signature images in the message.
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="legal-name" className={labelClass}>
            Name
          </label>
          <input
            id="legal-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={`${fieldClass} mt-1.5`}
            autoComplete="name"
            required
          />
        </div>
        <div>
          <label htmlFor="legal-email" className={labelClass}>
            Email
          </label>
          <input
            id="legal-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`${fieldClass} mt-1.5`}
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label htmlFor="legal-role" className={labelClass}>
            I am a
          </label>
          <select
            id="legal-role"
            value={requesterType}
            onChange={(event) => setRequesterType(event.target.value as 'customer' | 'supplier')}
            className={`${fieldClass} mt-1.5`}
          >
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
          </select>
        </div>
        <div>
          <label htmlFor="legal-category" className={labelClass}>
            Topic
          </label>
          <select
            id="legal-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={`${fieldClass} mt-1.5`}
          >
            <option value="General">General</option>
            <option value="Billing">Billing</option>
            <option value="RFQ">RFQ</option>
            <option value="Privacy request">Privacy request</option>
            <option value="Security">Security</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="legal-message" className={labelClass}>
            Message
          </label>
          <textarea
            id="legal-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            className={`${fieldClass} mt-1.5 resize-y`}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className={`inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-semibold ${NAVY_SURFACE} cursor-pointer`}
          >
            Send support request
          </button>
        </div>
      </form>
    </section>
  );
};

type TermsBlockViewProps = {
  block: TermsBlock;
  config: ReturnType<typeof useMarketplace>['platformConfig'];
};

const TermsBlockView: React.FC<TermsBlockViewProps> = ({ block, config }) => {
  switch (block.kind) {
    case 'paragraph':
      return <p>{block.text}</p>;

    case 'list':
      return (
        <ul className="list-disc space-y-2 pl-5 marker:text-[#1E3A5F] dark:marker:text-[#A8CCF5]">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );

    case 'definitions':
      return (
        <dl className="space-y-3">
          {block.items.map((item) => (
            <div key={item.term}>
              <dt className={`font-semibold ${BODY}`}>{item.term}</dt>
              <dd className={`mt-0.5 ${MUTED}`}>{item.text}</dd>
            </div>
          ))}
        </dl>
      );

    case 'feeFormula':
      return (
        <div className={`${PANEL} p-4`}>
          <p className={`text-xs font-semibold ${NAVY_TEXT}`}>Published formula</p>
          <p className="mt-1 break-words text-sm font-medium">
            <code className="font-mono text-[13px] text-[#20232B] dark:text-[#F4F5F7]">
              MIN(MAX(RFQ estimated value x <Mono>{config.rfq.rate}</Mono>,{' '}
              <Mono>{config.rfq.minFeeKes}</Mono>), <Mono>{config.rfq.maxFeeKes}</Mono>)
            </code>
          </p>
          <p className={`mt-2 text-xs leading-6 ${MUTED}`}>
            Exact amounts are shown in the unlock dialog before any payment is requested.
          </p>
        </div>
      );

    case 'feeConfig':
      return (
        <div className={`${PANEL} p-4`}>
          <h3 className={`text-sm font-semibold ${BODY}`}>Live RFQ configuration</h3>
          <div className="mt-2 grid gap-2 text-xs leading-6 sm:grid-cols-2">
            <p className={MUTED}>
              Floor: <Mono>{formatCurrency(config.rfq.minFeeKes)}</Mono>
            </p>
            <p className={MUTED}>
              Cap: <Mono>{formatCurrency(config.rfq.maxFeeKes)}</Mono>
            </p>
            <p className={MUTED}>
              Distribution cap: <Mono>{config.rfq.distributionLimit}</Mono> suppliers per RFQ
            </p>
            <p className={MUTED}>
              Moderation approval:{' '}
              <Mono>{config.rfq.requireModerationApproval ? 'Required' : 'Not required'}</Mono>
            </p>
          </div>
          <p className={`mt-3 text-xs font-semibold ${NAVY_TEXT}`}>Category fallbacks</p>
          <ul className="mt-1 grid gap-1 text-xs leading-6 sm:grid-cols-2">
            {Object.entries(config.rfq.fallbackByCategory).map(([category, fee]) => (
              <li key={category} className={MUTED}>
                {category}: <Mono>{formatCurrency(fee)}</Mono>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'plans':
      return (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Current subscription plans, monthly prices, listing limits, team seats and locations
              </caption>
              <thead>
                <tr className="border-b border-[#CBD2DE] dark:border-[#272B36]">
                  <th scope="col" className={`py-2 pr-4 font-semibold ${NAVY_TEXT}`}>Plan</th>
                  <th scope="col" className={`py-2 pr-4 font-semibold ${NAVY_TEXT}`}>Monthly price</th>
                  <th scope="col" className={`py-2 pr-4 font-semibold ${NAVY_TEXT}`}>Active listings</th>
                  <th scope="col" className={`py-2 pr-4 font-semibold ${NAVY_TEXT}`}>Staff</th>
                  <th scope="col" className={`py-2 font-semibold ${NAVY_TEXT}`}>Locations</th>
                </tr>
              </thead>
              <tbody>
                {config.plans.map((plan) => (
                  <tr
                    key={plan.id}
                    className="border-b border-[#CBD2DE] last:border-0 dark:border-[#272B36]"
                  >
                    <th scope="row" className={`py-3 pr-4 font-semibold ${BODY}`}>
                      {plan.name}
                    </th>
                    <td className="py-3 pr-4">
                      {plan.monthlyPriceKes === 0 ? (
                        <Mono>0</Mono>
                      ) : (
                        <>
                          <Mono>{formatCurrency(plan.monthlyPriceKes)}</Mono> / month
                        </>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {plan.maxActiveProducts === null ? (
                        'No fixed limit'
                      ) : (
                        <Mono>{plan.maxActiveProducts}</Mono>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Mono>{plan.maxStaffAccounts}</Mono>
                    </td>
                    <td className="py-3">
                      <Mono>{plan.maxLocations}</Mono>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 space-y-3">
            {config.plans.map((plan) => (
              <div
                key={plan.id}
                className="border-t border-[#CBD2DE] pt-3 dark:border-[#272B36]"
              >
                <h3 className={`text-sm font-semibold ${BODY}`}>{plan.name}</h3>
                <p className={`mt-0.5 text-xs ${MUTED}`}>{plan.audience}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-6 marker:text-[#1E3A5F] dark:marker:text-[#A8CCF5]">
                  {plan.features.map((feature) => (
                    <li key={feature} className={MUTED}>
                      {feature}
                    </li>
                  ))}
                  <li className={MUTED}>
                    <Mono>{plan.includedQuoteFormats}</Mono> quotation formats where the quotation
                    studio is available
                  </li>
                  {plan.prioritySupport && (
                    <li className={MUTED}>Priority support</li>
                  )}
                  {plan.apiAccess && (
                    <li className={MUTED}>API and integrations where available</li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      );

    case 'providerNote':
      return (
        <div className={`${PANEL} p-4 text-xs leading-6 ${MUTED}`}>
          <p>{config.paymentProviderChargesNote}</p>
          <p className="mt-2">
            Taxes and payment-provider charges are disclosed before payment where applicable. Final
            commercial terms require Kenyan legal and tax review before launch.
          </p>
        </div>
      );

    case 'note':
      return (
        <div className={`${PANEL} p-4`}>
          <p className={`text-center text-xs font-semibold uppercase tracking-[0.16em] ${NAVY_TEXT}`}>
            {block.text}
          </p>
        </div>
      );
  }
};

export const TermsView: React.FC = () => {
  const { platformConfig, showToast, createSupportTicket } = useMarketplace();

  return (
    <PageFrame
      eyebrow="Terms and transparency"
      title="Terms of Service and Platform User Agreement"
      intro={
        <div className="space-y-4">
          <p>
            This agreement sets out the rules for customers, suppliers and visitors using Atelier
            Pavilion. Bracketed fields must be completed and the text reviewed by Kenyan legal and
            tax advisers before launch. Prices, fee limits, category fallbacks and provider notes
            below are read from the live platform configuration, last updated{' '}
            <Mono>{platformConfig.updatedAt.slice(0, 10)}</Mono> by{' '}
            <Mono>{platformConfig.updatedBy}</Mono>.
          </p>
          <dl className={`${PANEL} grid gap-3 p-4 sm:grid-cols-2`}>
            {TERMS_METADATA.map((item) => (
              <div key={item.term}>
                <dt className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${NAVY_TEXT}`}>
                  {item.term}
                </dt>
                <dd className={`mt-0.5 font-mono text-[11px] tabular-nums ${BODY}`}>
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      }
      navItems={TERMS_NAV.map((item) => ({ ...item }))}
    >
      {TERMS_SECTIONS.map((section) => (
        <LegalSection
          key={section.id}
          id={section.id}
          kicker={`Section ${section.number}`}
          title={section.title}
        >
          {section.blocks.map((block, index) => (
            <TermsBlockView key={`${section.id}-${index}`} block={block} config={platformConfig} />
          ))}
        </LegalSection>
      ))}

      <SupportContact
        showToast={showToast}
        createSupportTicket={createSupportTicket}
        subjectDefault="Terms question"
      />
    </PageFrame>
  );
};

export const PrivacyView: React.FC = () => {
  const { platformConfig, showToast, createSupportTicket } = useMarketplace();

  return (
    <PageFrame
      eyebrow="Privacy notice"
      title="How your information is handled"
      intro={
        <p>
          This notice describes what Atelier Pavilion stores, what stays in your browser and when
          another service is involved. It reflects the current build and is not a final legal
          contract. Final terms require Kenyan legal and tax review before launch. Platform fee
          configuration was last updated{' '}
          <Mono>{platformConfig.updatedAt.slice(0, 10)}</Mono>.
        </p>
      }
      navItems={[
        { id: 'collected', label: 'Data collected' },
        { id: 'location', label: 'Location' },
        { id: 'local-storage', label: 'Local storage' },
        { id: 'contacts', label: 'Contacts' },
        { id: 'payments-privacy', label: 'Payments' },
        { id: 'operations', label: 'Operations' },
        { id: 'access', label: 'Access and retention' },
        { id: 'third-parties', label: 'Third parties' },
        { id: 'children-security', label: 'Children and security' },
        { id: 'contact', label: 'Contact' },
      ]}
    >
      <LegalSection id="collected" kicker="Data collected" title="What we collect">
        <p>
          We collect only the information needed to run the marketplace. The main groups are listed
          below.
        </p>
        <ul className="list-disc space-y-2 pl-5 marker:text-[#1E3A5F] dark:marker:text-[#A8CCF5]">
          <li>
            Account and shop details: name, business name, email, phone, city, specialty, logo,
            profile text and KYC details supplied by a supplier.
          </li>
          <li>
            Event and RFQ details: event name, dates, general venue, guest count, budget, required
            categories, quantities and notes.
          </li>
          <li>Listing content: product names, descriptions, prices, images and availability.</li>
          <li>Quotations, messages, booking records and dispatch records.</li>
          <li>
            Billing metadata: amounts, dates, status, transaction IDs, card brand, last four digits
            and token reference.
          </li>
          <li>Support tickets, moderation notes and audit records of material changes.</li>
        </ul>
      </LegalSection>

      <LegalSection id="location" kicker="Location lookup" title="Geolocation and city lookup">
        <p>
          City suggestions can ask your browser for location permission. If you allow it, the
          browser sends coordinates to Nominatim only to look up a city or county. If permission is
          denied, the lookup fails or no location is available, the marketplace uses a Nairobi
          fallback and does not override your chosen city without action from you.
        </p>
        <p>
          Precise coordinates are used for the lookup in the browser session and are not added to
          your shop profile. You can keep location permission off and type a city instead.
        </p>
      </LegalSection>

      <LegalSection id="local-storage" kicker="Browser storage" title="localStorage and saved e-signatures">
        <p>
          This build uses browser <Mono>localStorage</Mono> to keep marketplace data, theme choice,
          wishlist, recently viewed items, platform configuration and other preferences on your
          device. Clearing site data removes those local records.
        </p>
        <p>
          A saved e-signature is also browser-local. It is stored under{' '}
          <Mono>atelier_pavilion_client_e_signatures</Mono> so it can be reused for the same client
          on that browser. It is not uploaded as a separate server-side signature vault in this
          build. Remove saved signatures through the signature control or clear site data.
        </p>
      </LegalSection>

      <LegalSection id="contacts" kicker="Contact information" title="Contact information protection">
        <p>
          Customer phone numbers and email addresses are masked in RFQ previews and are shown to a
          supplier only after the unlock payment is verified. Supplier contact details are shown to
          a customer after a quotation is accepted. These controls reduce the risk of contact
          details being copied before there is a real reason to share them.
        </p>
        <p>
          Do not publish another person&apos;s contact details in public listing text, and report
          misuse through the support flow below.
        </p>
      </LegalSection>

      <LegalSection id="payments-privacy" kicker="Payment data" title="Payment information handling">
        <p>
          Card details are handled by the payment provider when you pay. The marketplace records the
          card brand, last four digits, token reference, amount, date and status. Full card numbers
          are not stored in marketplace data.
        </p>
        <p>{platformConfig.paymentProviderChargesNote}</p>
        <p>
          Transaction history, invoices and receipts are kept for accounting and dispute handling.
          Never send full card numbers through support messages.
        </p>
      </LegalSection>

      <LegalSection id="operations" kicker="Operations" title="Support records, staff access and MFA">
        <p>
          Support tickets record the requester, topic, messages and resolution notes. Audit records
          show who changed a listing, quotation, payment state, role or configuration and when.
        </p>
        <p>
          Supplier teams use role-based capabilities, so a staff member sees only the tools their
          role allows. Platform employees use role-based permissions, and MFA status is managed per
          employee. Permission changes are logged. Final enforcement requirements should be
          confirmed during security review before launch.
        </p>
      </LegalSection>

      <LegalSection id="access" kicker="Your choices" title="Retention and deletion requests">
        <p>
          Records are kept while they are needed for active bookings, billing, dispute handling and
          safety review. You can ask for access, correction or deletion through the support flow
          below. We will verify the request and explain what must be retained for billing or legal
          records before any change is made.
        </p>
      </LegalSection>

      <LegalSection id="third-parties" kicker="Cookies and processors" title="Cookies, analytics and third parties">
        <p>
          This build does not set marketing or advertising cookies and does not send analytics to
          named vendors. Preferences and app data are kept in <Mono>localStorage</Mono>. If
          analytics is added before launch, this notice will be updated first.
        </p>
        <p>
          Third-party processors are Stripe and Nominatim only when used. Stripe is involved when a
          card checkout or subscription payment is started. Nominatim is involved when a city
          lookup runs. Each provider&apos;s own notice applies to the data you send to it.
        </p>
      </LegalSection>

      <LegalSection id="children-security" kicker="Safety" title="Children and security">
        <p>
          The marketplace is intended for adults and businesses arranging event rentals. It is not
          directed at children. Do not submit a child&apos;s personal information without proper
          guardian consent and legal review.
        </p>
        <p>
          Security measures include masked contact fields, role checks, tokenised card references
          and audit records. No online service can promise perfect security. Report suspected
          misuse, unauthorised access or a data concern through the support flow below.
        </p>
      </LegalSection>

      <SupportContact
        showToast={showToast}
        createSupportTicket={createSupportTicket}
        subjectDefault="Privacy request"
      />
    </PageFrame>
  );
};
