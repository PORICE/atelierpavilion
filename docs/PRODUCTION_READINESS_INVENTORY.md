# Atelier Pavilion production readiness inventory

Audit date: 2026-11-30
Scope: frontend, backend, persistence, authentication, customer and supplier journeys, RFQ and quotation workflow, payments, subscriptions, superadmin and administrative roles, notifications, integrations, security, legal/privacy, backup/recovery, monitoring, tests, and deployment.

Current verdict: **NO-GO for production with real customer, supplier, KYC, or payment data**.

Classification:

1. **Fully implemented and tested** - authoritative implementation with passing automated tests.
2. **Implemented but incomplete** - usable prototype surface, missing authority, validation, integration, or coverage.
3. **Implemented but defective** - code exists but behaves incorrectly or insecurely.
4. **Completely missing** - no meaningful implementation.
5. **Blocked** - requires an external credential, business decision, legal approval, or provider account.

The application has broad UI coverage and a polished design system, but the system of record is browser `localStorage`. No stage in any end-to-end journey currently qualifies as category 1 because there is no automated workflow test suite.

---

## 1. Authentication, identity, and RBAC

| Requirement | Status | Evidence and notes |
|---|---|---|
| Customer registration and login | 4 - Missing | No customer account route, credential store, session, email verification, or identity API. Customer identity is free text on `EventContext` and `QuoteRequest`. |
| Supplier registration and login | 2 - Incomplete | `CreateShopView.tsx` and `createShop()` create a local vendor only. No unique account, password, session, or server record. |
| Administrator login | 4 - Missing | `#/superadmin` renders directly. `App.tsx:199`; `App.tsx:301-307`. Active administrator is a client dropdown at `SuperadminView.tsx:427-442`. |
| Server-side sessions | 4 - Missing | No cookies, session store, expiry, rotation, or revocation. Static `PLATFORM_*_TOKEN` values are the only server credential. |
| Role model | 2 - Incomplete | Ten `PlatformRole` values and ten `PlatformPermission` values exist in `types/rental.ts:404-440` and `monetization.ts:244-321`, but they are client data. Required demo roles `SUPER_ADMIN`, `FINANCE_ADMIN`, `MODERATOR`, `CUSTOMER_CARE_ADMIN` are not implemented. |
| Supplier team RBAC | 2 - Incomplete | `TeamCapability`, role presets, and `hasMemberCapability()` exist in `utils/operations.ts`, but the active operator can be switched freely and no server enforces capabilities. |
| MFA | 3 - Defective | `mfaEnabled` is only a mutable boolean. No enrollment, challenge, recovery code, or server verification. |
| Route guards | 4 - Missing | Public navigation exposes Seller Studio and Superadmin. Direct URLs bypass all role checks. |
| Permission-aware admin navigation | 4 - Missing | `SuperadminView` renders all 19 modules regardless of selected employee. Only an "Approval: Yes/No" label uses a permission check. |
| CSRF and origin binding | 4 - Missing | Cookie-based mutations do not exist yet. Current token endpoints accept JSON without origin checks. |
| Rate limiting and lockout | 4 - Missing | No login throttle, failed-attempt limit, or IP controls. |

**Release blockers:** real authentication, server sessions, MFA, server RBAC, ownership checks, and route guards.

---

## 2. Customer journey

| Stage | Status | Evidence and notes |
|---|---|---|
| Registration | 4 - Missing | See authentication inventory. |
| Search | 2 - Incomplete | Strong client-side catalog search in `HomeView.tsx`, `CatalogView.tsx`, and `searchTerms.ts`; no server catalog or authoritative pricing. |
| Product selection | 2 - Incomplete | Product detail, compare, wishlist, and bag work locally. `addToBag()` does not validate active status, KYC, availability, or authoritative price. |
| Availability | 3 - Defective | `getAvailableStockForDates()` in `pricing.ts:102-128` ignores dispatches; seller allocation in `operations.ts:163-193` disagrees. Bag and submit do not block stock conflicts. |
| Booking | 3 - Defective | RFQ creation is treated as booking. No server booking, inventory lock, supplier notification, deposit, expiry, or idempotency. |
| Bag/checkout validation | 3 - Defective | `QuoteBagView.tsx:179-204` validates text fields but ignores stock/MOQ issues and does not validate positive integer quantities or non-past dates. |
| Confirmation | 3 - Defective | `acceptQuote()` flips local status to `accepted`; it depends on seller RFQ unlock rather than customer payment/contract state and has no status guard. |
| Fulfilment visibility | 2 - Incomplete | Dispatch board is seller-only. Customer sees only a dispatch ID. |
| Rental completion | 3 - Defective | Dispatch `returned` does not transition the quote to completed. Customer availability reserves accepted quotes forever. |
| Supplier reviews | 4 - Missing | Legal text exists at `termsOfService.ts:988-1026`, but there is no model, UI, state, API, moderation, or eligibility rule. |

---

## 3. Supplier journey

| Stage | Status | Evidence and notes |
|---|---|---|
| Shop creation | 2 - Incomplete | Local vendor creation with auto-created "verified" wallet and subscription records. No uniqueness, server record, or payment proof. |
| Verification / KYC | 3 - Defective | `approveDemoKyc()` permits self-verification through a seller capability. KYC file contents are discarded. Updating KYC details does not reset verification. No server review. |
| Subscription | 3 - Defective | Real Stripe Checkout skeleton exists, but sample checkout and wallet actions grant paid plans locally. Webhook logs but does not activate subscriptions. Checkout accepts arbitrary client `vendorId`. |
| Listings | 2 - Incomplete | CRUD and editor exist. Single add checks KYC/subscription/plan locally; bulk publish omits subscription check and uses stale config. No server product store or moderation gate. |
| Availability and inventory | 3 - Defective | Helpers exist but conflict rules disagree and are advisory only. No reservation table or atomic conflict check. |
| Receive and accept booking | 3 - Defective | RFQ and quote state are local. `acceptQuote`, `requestQuoteRevision`, and `declineQuote` lack authorization, status, expiry, and inventory guards. |
| Fulfilment / dispatch | 2 - Incomplete | Dispatch statuses and seller UI exist. Status transitions are not enforced outside the UI; no server ledger, proof of delivery, or customer-visible status. |
| Earnings and payouts | 3 - Defective | Earnings are derived from local accepted quotes. Wallet top-ups credit arbitrary amounts. No settlement ledger, commission, payout execution, or reconciliation. |
| Reviews | 4 - Missing | No implementation. |

---

## 4. RFQ and quotation workflow

| Stage | Status | Evidence and notes |
|---|---|---|
| RFQ creation | 2 - Incomplete | `submitQuoteRequests()` creates per-vendor local quote records. No API, durable record, or idempotency. |
| Quality validation | 2 - Incomplete | `validateRfqQuality()` and `findDuplicateRfq()` exist but advisory; submission is not blocked and duplicate key is weak. |
| Supplier matching and distribution | 3 - Defective | Vendors come from the bag and are truncated by a cap. No relevance matching, eligibility, availability, ranking, or auditable distribution count. |
| RFQ preview | 2 - Incomplete | Seller list masks contacts in UI only; full contacts remain in client state and `localStorage`. |
| Fee calculation | 2 - Incomplete | Formula is central and published, but calculated on the client. Server config validates only loose numeric types. |
| Payment and unlock | 3 - Defective | `initiateRfqUnlock()` creates pending local records; no charge occurs. Verification is a local state flip after server logging. |
| Contact unlock | 3 - Defective | `canViewRfqContacts()` is UI-only; data minimization is absent. |
| Supplier quotation | 2 - Incomplete | Save/send quote exists locally with capability and unlock checks, but no status machine, version history, or server authority. |
| Customer comparison | 2 - Incomplete | Presentational UI only; no persisted decision artifact. |
| Acceptance / booking conversion | 3 - Defective | Acceptance is coupled to seller unlock and creates a dispatch locally. No status guard, expiry, deposit, inventory reservation, or authoritative booking. |
| Revisions | 3 - Defective | No valid transition checks; declined or accepted quotes can be revised; seller can overwrite to `quote_ready`. |
| Notifications | 2 - Incomplete | Local toasts and platform notifications only. No email/SMS/push/delivery audit. |

---

## 5. Payments, subscriptions, finance, and reconciliation

| Requirement | Status | Evidence and notes |
|---|---|---|
| Payment processing | 3 - Defective | Stripe Checkout creation, verification, cancellation, and signed webhook are real when configured, but subscription state is applied by the client. Sample card and M-Pesa modes simulate success. Production must not use simulation. |
| Financial calculations on server | 4 - Missing | RFQ fee, quote totals, wallet changes, refunds, and analytics are computed client-side. Only Stripe minor-unit conversion happens server-side. |
| Integer currency amounts | 2 - Incomplete | Stripe uses minor units. Internal ledgers use floating-point KES numbers and config accepts decimals. |
| Duplicate payment prevention | 2 - Incomplete | Local pending-payment guard and Stripe webhook dedupe exist. No database uniqueness, provider idempotency keys, or server-side RFQ charge idempotency. |
| Traceable transaction record | 2 - Incomplete | Local transaction objects and server NDJSON logs exist, but they are not linked into one reconciliation ledger. |
| Reconciliation status | 4 - Missing | No provider-to-ledger matching. Webhook events are logged but do not mutate authoritative records. |
| RFQ unlock charge | 3 - Defective | Pending local record only. No provider charge or provider callback. |
| Saved cards and tokenisation | 3 - Defective | `SellerBillingPanel.tsx` fabricates `tok_*` references client-side. No Stripe PaymentMethod API. |
| Auto-pay limits | 2 - Incomplete | Settings are local; no server enforcement. |
| Wallet | 3 - Defective | Arbitrary local credits and debits marked `verified`. |
| Refunds and credits | 3 - Defective | Local workflow records and approvals only. No provider refund. Approved refund does not relock the quote or reliably mark the original ledger entry. |
| Supplier payouts | 4 - Missing | Payout account text exists; no payout model, route, schedule, execution, or reconciliation. |
| Commission | 4 - Missing | Quote service charge exists, but there is no platform commission ledger. |
| Invoices and receipts | 2 - Incomplete | Local IDs and CSV exports only. No server invoice/receipt persistence or provider receipt linkage. |
| Subscription lifecycle | 2 - Incomplete | Plans, renewal date, upgrade/downgrade/cancel UI and config exist, but authoritative lifecycle, reminders, expiry enforcement, and webhook-driven state are missing. |
| M-Pesa | 5 - Blocked | Sample STK simulation and paybill instructions only. Requires Safaricom credentials, callbacks, settlement, and reversals. |

---

## 6. Superadmin and administrative roles

| Requirement | Status | Evidence and notes |
|---|---|---|
| Dedicated `/superadmino` login | 4 - Missing | Route does not exist. `#/superadmin` is public. |
| Four demo roles and one-tap login | 4 - Missing | No seeded admin accounts, server demo auth, or environment gate. |
| Permission-aware navigation | 4 - Missing | All modules render for any selected employee. |
| Staff management | 2 - Incomplete | Local employee list and RBAC checkboxes exist. No server create/update/activate/reset/revoke/session history. |
| Granular permissions | 2 - Incomplete | Flat permission array only; no resource scopes or module-level action map. |
| Audit logs | 3 - Defective | Client `immutable: true` is not a control. Server NDJSON exists but actor identity is client-supplied and coverage is incomplete. |
| Approval centre, tasks, announcements, AI assistant | 2 - Incomplete | Local state only. AI assistant is read-only. |
| Revenue analytics | 2 - Incomplete | Derived from local state and includes sample transactions; not provider-backed. |
| Role-based alerts | 2 - Incomplete | Local notification model; no delivery or durable server store. |

---

## 7. Notifications

| Requirement | Status | Evidence and notes |
|---|---|---|
| In-app notification centre | 2 - Incomplete | Implemented in `NotificationCenterModal.tsx` and derived operational alerts. Local only. |
| Email/SMS/push delivery | 4 - Missing | No provider, queue, worker, service worker, retry, bounce handling, or delivery status. |
| Customer/supplier lifecycle notifications | 4 - Missing | No durable triggered notifications for quote sent, revised, accepted, payment verified, refunded, dispatched, returned, or review eligible. |
| Notification preferences | 4 - Missing | Not implemented. |

---

## 8. Legal, privacy, and customer protection

| Requirement | Status | Evidence and notes |
|---|---|---|
| Terms page | 2 - Incomplete | Full 38-section agreement is rendered, but bracketed company, address, email, and date placeholders remain. Explicit legal/tax review warning is present. |
| Privacy page | 2 - Incomplete | Public page exists but inaccurately describes processors and claims not-final status. Needs audit of Google Fonts, WhatsApp share link, and local signature storage. |
| Terms acceptance / consent | 4 - Missing | No checkbox, version capture, timestamp, or audit record. |
| Data subject request workflow | 4 - Missing | No implemented access, correction, deletion, export, or retention job. |
| Customer and supplier protection controls | 2 - Incomplete | Contact masking, duplicate RFQ checks, quality notes, and distribution cap exist in UI only. |
| Cancellation and refund rules | 2 - Incomplete | Documented in Terms; no authoritative workflow or provider action. |
| Tax/provider charges | 2 - Incomplete | Disclosure note exists; no tax calculation or settlement record. |

**Blocked by external decision:** company legal details, registered entity, Kenyan tax treatment, approved cancellation policy, and counsel review.

---

## 9. Security and data protection

| Requirement | Status | Evidence and notes |
|---|---|---|
| Server-side authorization | 3 - Defective | Static token scopes cover four endpoints; most domain operations have no server endpoint. Tokens are not identities. |
| Sensitive data protection | 3 - Defective | KYC identifiers, payout accounts, contacts, event addresses, support notes, and signatures are stored in browser `localStorage`. |
| Data minimization | 3 - Defective | Locked RFQ contacts remain in the full client-side quote object. |
| Secrets management | 2 - Incomplete | No hardcoded live secrets found. `.env.example` is incomplete and static admin tokens are shared, non-expiring secrets. |
| Security headers | 4 - Missing | No CSP, HSTS, X-Content-Type-Options, Referrer-Policy, or frame controls. |
| Error detail leakage | 3 - Defective | Stripe error messages are returned to clients at several endpoints. |
| Stripe redirect trust | 3 - Defective | `resolveSafeBaseUrl()` trusts body `returnOrigin` before server configuration. |
| Stripe ownership checks | 3 - Defective | Checkout and cancellation accept client-supplied vendor identity. |
| Penetration/security test | 4 - Missing | No test suite or documented security assessment. |

---

## 10. Persistence, backup, and recovery

| Requirement | Status | Evidence and notes |
|---|---|---|
| Durable database | 4 - Missing | System of record is browser `localStorage`. Server has only config and NDJSON files. |
| Atomic writes | 4 - Missing | `writeFileSync` directly writes config; no temp-write/rename or transaction. |
| Backup | 4 - Missing | No scheduled backup, retention, or off-host copy. |
| Restore test | 4 - Missing | No restore procedure or drill. |
| Migrations | 4 - Missing | No schema versioning for application data. |
| Retention and deletion | 4 - Missing | No KYC/PII retention or deletion job. |
| Multi-instance safety | 4 - Missing | File-local state cannot support horizontal scaling. |

---

## 11. Error monitoring and production infrastructure

| Requirement | Status | Evidence and notes |
|---|---|---|
| Health/readiness endpoint | 4 - Missing | No `/health` or `/ready`. |
| Structured server logs | 4 - Missing | `console.error` and ad hoc NDJSON only. |
| Client error reporting | 4 - Missing | `ErrorBoundary` logs to console. |
| Process-level handlers | 4 - Missing | No `uncaughtException` or `unhandledRejection` handling. |
| Alerting and dashboards | 4 - Missing | No monitoring provider or alert rules. |
| Deployment artifact | 4 - Missing | No Dockerfile, CI workflow, deployment manifest, or production runbook. |
| Node pinning | 4 - Missing | No `engines`, `.nvmrc`, or compiled server output. `start: node server.ts` requires Node 22+ type stripping. |
| Security dependency scanning | 4 - Missing | No CI or dependency audit workflow. |

---

## 12. Testing and documented results

| Requirement | Status | Evidence and notes |
|---|---|---|
| Unit tests | 4 - Missing | No `test` script or test files. |
| API/integration tests | 4 - Missing | None. |
| Role and permission tests | 4 - Missing | None. |
| Stripe sandbox tests | 4 - Missing | No provider credentials or provider test run. |
| Browser/mobile tests | 4 - Missing | Manual ad hoc browser checks were performed previously, but no reproducible suite or matrix. |
| Load/performance testing | 4 - Missing | None. Large bundle and monolithic components are known risks. |
| Backup restoration test | 4 - Missing | None. |
| Failure recovery test | 4 - Missing | None. |
| Functional journey tests | 4 - Missing | No automated customer, supplier, RFQ, administration, or finance journey tests. |

Prior manual verification that passed: TypeScript typecheck, Vite build, selected route rendering, light/dark contrast scan, no horizontal overflow on checked routes, Lighthouse accessibility/best practices/SEO scores of 1 on checked pages, config API status checks, events authorization checks, unsigned webhook rejection.

---

## 13. External dependencies and business decisions

| Item | Status | Requirement |
|---|---|---|
| Production Stripe keys and webhook endpoint | 5 - Blocked | Need live/test account, restricted keys, webhook secret, and dashboard configuration. |
| M-Pesa STK push, callback, settlement, reversal | 5 - Blocked | Need Safaricom portal credentials, callback URL, paybill/shortcode, passkey, and settlement policy. |
| Payout provider and schedule | 5 - Blocked | Need provider, KYC/AML policy, settlement cadence, and tax treatment. |
| Email/SMS provider | 5 - Blocked | Need vendor, templates, sender identity, and consent policy. |
| KYC verification provider | 5 - Blocked | Need provider and document-retention policy. |
| Legal entity details and Kenyan counsel review | 5 - Blocked | Required to remove Terms placeholders and approve privacy/cancellation/tax wording. |
| Production hosting, secrets manager, backups, monitoring | 5 - Blocked | Need infrastructure account and runbook. |
| Admin bootstrap credentials and MFA enrollment policy | 5 - Blocked | Need approved process for initial superadmin creation. |

---

## Release blockers, ranked

1. No authentication, MFA, or server-enforced RBAC.
2. Browser localStorage is authoritative for money, unlocks, KYC, permissions, and audit records.
3. No durable transactional database, backups, or restore test.
4. Payments are simulated for all flows except limited Stripe subscription Checkout; webhook does not drive state.
5. No authoritative booking, inventory reservation, quote state machine, or fulfilment lifecycle.
6. No refunds, credits, payouts, commission, or reconciliation.
7. Admin and seller surfaces are publicly reachable.
8. Legal placeholders and no consent record.
9. No monitoring, health checks, deployment configuration, or automated test suite.
10. Demo access is not gated by environment configuration.

This inventory is the baseline for subsequent workstreams. A feature will not be moved to category 1 without server authority and a passing automated test.

---

## Post-workstream update — 2026-11-30

Current verdict remains **NO-GO for production with real customer, supplier, KYC, or payment data**.

### Moved to category 1 — fully implemented and tested

| Requirement | Evidence |
|---|---|
| Central integer-minor-unit finance helpers | `src/shared/finance.ts`; tests in `tests/financeStore.test.ts` and `tests/monetization.test.ts`. RFQ fee remains `MIN(MAX(value × 0.005, KES 50), KES 3,000)`. |
| Server-authoritative RFQ payment records and idempotency | `src/server/financeStore.ts`; duplicate-key replay returns the original record and active-payment conflicts are rejected. |
| Double-entry minor-unit ledger | Manual verification and signed provider confirmation post exactly two balanced legs per transaction; ledger uniqueness prevents double posting. |
| Signed-provider event dedupe and amount validation | `confirmProviderPayment()` rejects currency/amount mismatch and applies each Stripe event once. The signed Stripe webhook in `server.ts` calls it only for verified `checkout.session.completed` events with `kind=rfq_unlock`. |
| Refunds with approvals | Refund requests are idempotent, only verified payments can be refunded, refunds above the configured threshold require two distinct administrators, and processing reverses the unlock and posts a balanced ledger transaction. |
| Payout scheduling without false success | `schedulePayout()` creates `scheduled_provider_required` records only; no ledger entry or `sent` status is produced without a provider. |
| Admin RBAC vocabulary and permission mapping | `src/shared/adminRbac.ts`; tests in `tests/adminRbac.test.ts`. |
| Password hashing, TOTP, cookies, token hashing | `src/server/security.ts`; tests in `tests/security.test.ts`. |
| Server finance API authorization | `src/server/financeRoutes.ts` uses session identity, module/action permissions, CSRF, and demo read-only checks on every admin mutation. Demo finance mutations return `403 DEMO_READ_ONLY`. |

### Implemented and manually smoke-tested, but not covered by committed integration tests

| Requirement | Status |
|---|---|
| `/superadmino` branded login, MFA enrolment/challenge, four one-tap demo roles, environment gate | Implemented. Demo controls disappear when `ENABLE_ADMIN_DEMO_LOGIN=false`; production demo endpoint returns `404`. |
| Server staff directory, audit chain, login history | Implemented with session-backed reads and CSRF-protected writes. |
| Security headers, `/api/health`, `/api/ready`, redacted provider errors, graceful shutdown | Implemented and verified against the production build. |
| RFQ payment request, unlock-status, ledger, payment, refund, payout, reconciliation endpoints | Implemented and smoke-tested with demo disabled/enabled, CSRF rejection, role denial, demo read-only, idempotent replay, verification, refund approval, and provider-unavailable card path. |
| Saved-card UI | Changed to explicit display-only labels; it no longer fabricates `tok_*` provider references or claims charge authority. Card RFQ unlock now uses hosted Stripe Checkout and signed callbacks. |

### Still incomplete or defective

- Customer and supplier identity remain unauthenticated and client-side; there is no customer login, supplier account, ownership check, KYC verification, or server-side catalog.
- Marketplace domain state (quotes, products, vendors, dispatches, approvals, notifications, KYC, permissions) remains browser-authoritative. Only the finance records listed above are server-authoritative.
- The public RFQ payment-request endpoint validates amounts and idempotency but cannot verify quote/vendor ownership because those entities are not server records. Anyone who knows identifiers can create a pending request; no money moves until admin verification or a signed provider callback.
- Auto-pay settings, daily/monthly limits, supplier team capabilities, listing eligibility, and KYC gates are still advisory client rules, not server enforcement.
- Stripe webhook now confirms RFQ unlock finance state, but subscription lifecycle and entitlements are still applied locally.
- Payout execution, provider refunds, commission settlement, and M-Pesa settlement/reversal are absent. Refunds update the internal ledger only; no provider refund call is made.
- Reconciliation compares the internal ledger against the signed Stripe event log; it is not a provider-side financial report.
- Saved cards are display-only and cannot be charged; real tokenisation requires Stripe PaymentMethod integration.
- Audit chain verification is fixed, but audit/staff/activity views are not covered by automated integration tests.

### Still missing or blocked

- No automated customer, supplier, RFQ, admin, or finance journey tests in CI.
- No Stripe sandbox/live test with owned keys, webhook endpoint, and provider-owned entitlement checks.
- No M-Pesa credentials, callbacks, settlement, or reversals.
- No payout provider, commission policy, or tax settlement decision.
- No durable production database migration/backup/restore drill, monitoring provider, alerting, incident plan, or deployment runbook.
- No customer/supplier email/SMS delivery or notification preferences.
- Terms still contain bracketed company, address, email, date, and Kenyan legal/tax placeholders.
- No consent capture/versioning or data subject request workflow.
- No browser/mobile matrix, load test, failure-recovery test, or penetration test.

### Updated release blockers, ranked

1. Customer/supplier identity, ownership, KYC, catalog, quotes, and inventory are not server-authoritative.
2. No production database migration, backup, restore drill, or multi-instance-safe persistence for the marketplace domain.
3. No automated end-to-end journey tests or committed API integration suite.
4. Real Stripe account ownership, webhook configuration, and sandbox/live tests are outstanding; M-Pesa is entirely blocked.
5. Payout execution, provider refunds, commission, and tax settlement are not implemented.
6. Legal entity details and Kenyan counsel review are outstanding.
7. Monitoring, alerting, incident response, CI/CD, and deployment artifacts are outstanding.
8. Terms consent and data subject request workflows are missing.

A feature will not be moved to category 1 without server authority and a passing automated test. Manual smoke checks are recorded but do not replace committed integration tests.
