# Atelier Pavilion first production release report

Date: 2026-11-30
Repository: `PORICE/atelierpavilion`
Branch state: work is **uncommitted**; no commit or push has been performed.

## Executive verdict

**NO-GO for production with real customer, supplier, KYC, or payment data.**

Meaningful progress was made on secure administration and server-authoritative RFQ finance, but the platform still lacks authoritative customer/supplier identity, catalog, quoting, inventory, booking, KYC, provider payouts, legal finalisation, backup/restore, monitoring, and committed end-to-end tests. A limited demo or internal staging deployment is defensible only with `ENABLE_ADMIN_DEMO_LOGIN=false` for any non-demo environment and no real money or personal data.

## What was completed in this workstream

### Secure admin portal and RBAC

- Added `/superadmino` as the dedicated admin login route, with a navy premium split-screen, email/password login, TOTP enrolment/challenge, and four one-tap demo role buttons.
- Demo login is gated by `ENABLE_ADMIN_DEMO_LOGIN`; the buttons are hidden and the endpoint returns `404` when disabled.
- Demo accounts authenticate through the real auth system, receive server-seeded roles, show `DEMO ACCOUNT`, and are read-only for mutations.
- `SuperadminView` now uses the server session, filters navigation by server permissions, loads server-side staff/audit/login-history data, and has no employee dropdown, static token field, or client-side MFA toggle.
- Staff creation, updates, activation, password reset, session revocation, audit reads, and login history are server-side and CSRF-protected.
- Password reset clears MFA and revokes sessions; attempting to enable MFA through a staff edit returns `MFA_ENROLLMENT_REQUIRED`.
- Legacy `PLATFORM_*_TOKEN` scopes were mapped onto the admin RBAC model for compatibility.

### Server-authoritative RFQ finance

- Added `src/shared/finance.ts` with integer-minor-unit helpers and the central RFQ fee formula.
- Added `src/server/financeStore.ts` using the shared SQLite database:
  - payment requests with idempotency keys and active-payment conflict checks;
  - balanced double-entry ledger rows with uniqueness per transaction leg;
  - manual verification and signed-provider confirmation;
  - provider event dedupe and amount/currency matching;
  - refund requests, approvals, two-person rule for higher-value refunds, and unlock reversal;
  - payout scheduling that never marks funds sent without a provider;
  - reconciliation helpers over signed Stripe event log entries.
- Added `src/server/financeRoutes.ts` with admin-only reads/mutations, CSRF checks, demo read-only enforcement, and a public idempotent RFQ payment-request endpoint. The public endpoint never reports simulated success.
- Extended the signed Stripe webhook to confirm RFQ finance state only for verified `checkout.session.completed` events with valid `kind=rfq_unlock`, payment request ID, amount, and currency.
- `MarketplaceContext` now creates payment requests on the server, blocks card success simulation, opens hosted Stripe Checkout when configured, and refreshes finance records from server endpoints.
- `SuperadminView` finance actions now call server finance routes through the authenticated admin session; demo mutations are rejected server-side.
- `SellerStudioView` card option is now “Hosted card checkout”; `SellerBillingPanel` saved cards are explicitly display-only and no longer fabricate `tok_*` references.

### Infrastructure and hygiene

- Added `/api/health`, `/api/ready`, security headers, production CSP/HSTS, redacted Stripe provider errors, structured request errors, and graceful shutdown.
- `resolveSafeBaseUrl()` now trusts only server-side `APP_URL`; request `Origin`/`Host`/body `returnOrigin` are ignored.
- Updated `.env.example`, `.gitignore`, and package scripts for compiled server output and `npm test`.
- Maintained the baseline audit in `docs/PRODUCTION_READINESS_INVENTORY.md` and appended a post-workstream update.

## Verification evidence

Commands run from the repository root with Node 22 via nvm:

| Check | Result |
|---|---|
| `npx tsc --noEmit --pretty false` | Pass, no output. |
| `npm test` | Pass: 16 tests, 0 failures. |
| `npm run build` | Pass. Only warning: client chunk is ~1.53 MB / ~395 kB gzip. |
| Demo-mode API smoke | `/api/admin/auth/status` reported `demoLoginEnabled:true`. |
| Demo role smoke | Four role logins returned `demo=true`, `csrf=true`, and filtered module/action counts. |
| Demo read-only smoke | `GET /api/admin/users` and `/api/admin/audit` returned `200` for `SUPER_ADMIN` and `403` for other roles; finance mutations returned `403 DEMO_READ_ONLY`. |
| Real MFA smoke | Password login returned an MFA challenge; TOTP verification issued a session. |
| Finance smoke | Manual request created `100000` minor units for a KES 200,000 budget; idempotent replay returned the same payment; unlock was false before verification and true after verification. |
| Ledger smoke | Two balanced legs were posted; duplicate verification did not add legs. |
| Refund smoke | Refund request required one approval; approval processed it, posted reversal legs, and relocked the RFQ. |
| Provider-unavailable smoke | Card request without configured Stripe returned `503 PAYMENT_PROVIDER_UNAVAILABLE`; no simulated success. |
| Production-build smoke | `ENABLE_ADMIN_DEMO_LOGIN=false` made the demo endpoint return `404`; `/api/health` OK; `/superadmino` `200 text/html`; CSP, HSTS, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff` present. |
| Unauthenticated admin read | `/api/finance/payments` returned `401 AUTHENTICATION_REQUIRED`. |

Smoke checks were scripted during this session but are **not committed integration tests**. Temporary databases and servers were local to this environment and have been stopped.

## Outstanding issues by severity

### Critical release blockers

1. **Customer and supplier identity are absent.** No customer login, supplier account, unique ownership, session, or server-side KYC review. Payment requests accept quote/vendor identifiers without ownership verification.
2. **Marketplace domain state remains client-authoritative.** Products, quotes, vendors, dispatches, approvals, notifications, team permissions, and KYC live in browser `localStorage`.
3. **No authoritative booking, inventory, or quote lifecycle.** Stock conflicts, acceptance, revisions, expiry, and fulfilment are advisory UI rules.
4. **No durable production persistence plan.** The finance/admin SQLite store is a step forward, but there is no migration process, backup, restore drill, multi-instance design, or retention/deletion job.
5. **Payments are only partly authoritative.** Stripe RFQ unlock confirmation is signed and deduplicated, but subscriptions are still applied locally; M-Pesa, provider refunds, payouts, and commission are absent.
6. **No committed end-to-end or API integration test suite.** Unit tests and manual smoke checks are not enough for a release gate.

### High

- Reconciliation compares the internal ledger with the Stripe event log, not a provider statement.
- Saved cards are display-only; real tokenisation requires Stripe PaymentMethod integration.
- Auto-pay limits, supplier team capabilities, KYC gates, and listing eligibility are not server-enforced.
- No monitoring provider, alerting, dashboards, incident plan, or deployment runbook.
- No CI/CD, dependency scanning, load/performance test, failure-recovery test, or penetration test.
- Large client bundle (~1.53 MB) remains a performance risk.

### Legal/privacy

- Terms contain bracketed company, address, email, date, and Kenyan legal/tax placeholders.
- No consent capture/versioning or data subject request workflow.
- Privacy page needs a fresh audit after the new server-side admin/finance stores.

## External dependencies and blockers

| Item | Status |
|---|---|
| Production Stripe keys, webhook endpoint, provider-owned tests | Blocked — need owned account and configured webhook secret. |
| M-Pesa STK push, callbacks, settlement, reversals | Blocked — need Safaricom credentials and business policy. |
| Payout provider and schedule | Blocked — need provider, KYC/AML policy, settlement cadence, and tax treatment. |
| Refund provider calls and commission settlement | Blocked — need finance policy and provider support. |
| Kenyan legal/tax review and real company details | Blocked — required to remove Terms placeholders. |
| Email/SMS provider | Blocked — need vendor, templates, sender identity, and consent policy. |
| Production hosting, secrets manager, backups, monitoring | Blocked — need infrastructure account and runbook. |
| Initial superadmin bootstrap process | Partly addressed — environment-based bootstrap exists; an approved operational process is still required. |

## Risks

- **False confidence from UI coverage.** The app looks broad and polished, but most domain state is still browser-local. A direct API or storage manipulation can bypass client rules outside the finance/admin endpoints implemented here.
- **Money movement gaps.** Manual verification records an evidence reference but does not itself move money. Provider refunds and payouts are not executed.
- **Data exposure.** Quote contacts, KYC text, event addresses, and signatures remain in client state/localStorage in many flows.
- **Operational blind spots.** Without monitoring, backups, and a restore drill, failures may be invisible or unrecoverable.
- **Legal exposure.** Terms placeholders and missing consent records are not acceptable for live customers.

## Release gate checklist

| Gate | Status |
|---|---|
| Server-enforced admin sessions, RBAC, MFA, CSRF, demo gate | Pass for implemented admin endpoints; not covered by committed integration tests. |
| Server-authoritative RFQ fee, payment, ledger, idempotency, refunds | Pass by unit tests and smoke checks; ownership checks still missing. |
| Signed webhook drives finance state | Pass for RFQ unlock; subscription lifecycle still client-side. |
| Customer/supplier authentication and ownership | Fail. |
| Server-authoritative catalog, quotes, inventory, booking, KYC | Fail. |
| Provider refunds, payouts, commission, M-Pesa | Fail / blocked. |
| Legal finalisation and consent | Fail / blocked. |
| Backup, restore, monitoring, alerting, deployment runbook | Fail / blocked. |
| Automated end-to-end journey tests | Fail. |
| Production keys and provider test runs | Blocked. |

## Next steps

1. Move customer/supplier identity, catalog, quotes, inventory, and KYC into server-authoritative storage with ownership checks.
2. Add committed API integration and end-to-end journey tests for customer, supplier, admin, and finance flows.
3. Complete Stripe sandbox/live tests with owned keys and webhook-driven subscription entitlements; resolve M-Pesa, payouts, provider refunds, and commission policy.
4. Add migrations, backups, a restore drill, monitoring, alerting, incident response, and a deployment runbook.
5. Finalise Terms/Privacy with real company details and Kenyan counsel review; add consent versioning and data subject request workflows.
6. Re-run every gate and update this report before considering a production release.

**No production-ready claim is made.** The current evidence supports continued development and controlled internal/demo validation only.
