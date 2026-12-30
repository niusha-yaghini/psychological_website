# NOT READY FOR PRODUCTION RELEASE

## Current offline revision • 2026-12-28

**Release remains blocked.** The build can be evaluated with synthetic data on isolated infrastructure. All three roles have locally exercised end-to-end paths. Manual approval is a controlled operator decision. A synthetic approval does not establish actual professional eligibility.

| Area | Status and closure condition |
|---|---|
| Local implementation | Verified by [package, browser and MySQL checks](TEST_REPORT.md). Includes administration, limited applicants, free verified access, patient ownership and scheduling. |
| External verification | Blocked pending independent confirmation of identity ownership, current license, scope, regulator restrictions and any platform licensing. No verified automation contract. |
| Privacy and operations | Approve review staffing, support content, document key recovery, erasure and retention procedures, interruption of care, admin recovery, restricted audit retention and monitoring. |
| Delivery and money | Real SMS and bank integration intentionally deferred. Production startup remains fail-closed. Confirm provider contracts, failure handling, MFA, settlement, dispute and refund procedures in authorized staging. |
| Infrastructure and UX | Actual hosting, proxy behavior, TLS, least privilege, restore drill, deployment approval and [remaining browser and physical-device verification](RESPONSIVE_AUDIT.md) are outstanding. |
| Out of scope | Paid plans, automatic credential scraping, arbitrary appointment edits, hard deletion, open clinical browsing and unrestricted operator commands. |

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

This is a locally tested release candidate. It must stay off the public internet and away from real health data until the gates below are cleared. This work used no production database, GitHub access, real SMS, financial charge or deployment.

## Local verification update

The latest source includes eleven migrations. See [final findings](FINAL_PROJECT_AUDIT.md), [security](SECURITY_AUDIT.md) and [local measurements](SCALABILITY_PLAN.md). The owner deferred SMS and bank connectivity. Production still refuses local adapters. A restore rehearsal on two independent synthetic MySQL instances passed, as did the compiled app under local HTTPS with a non-root database account. This does not verify the intended host, its data or its recovery procedures. See [test evidence](TEST_REPORT.md).

## Release gates

| Gate | Current evidence and next action |
|---|---|
| Provider credentials and merchant contract | Local and stub adapters tested. Obtain a reviewed SMS bridge and merchant contract. Verify success, decline, pending, duplicate reference, currency, timeout, outage, late capture, return routing, and refund/escalation handling in provider staging. |
| Privacy and clinical authority | Approve patient consent, optional questionnaire use and deletion, retention, account recovery, clinician onboarding and deactivation, prescription authority, access audit retention, data region, moderation and legal obligations. Existing authorization includes historical and cancelled relationships. Decide if they should retain access to contact and emergency details. No compliance certification. |
| Scheduling and settlement | Confirm the Tehran civil-time convention, limits, working hour exceptions and IRT unit with the owner. Reconcile any legacy paid vs completed records. The temporary hold uses 10 minutes, shared weekday hours 08–21 and one-hour minimum lead time checked again at settlement. Late paid orders may require manual resolution. No automatic refund. |
| Identity controls | Stage secure cookies, HTTPS and reverse proxy with real origin. Test SMS delivery and phone lifecycle. Shared MySQL windows passed process restart and concurrency tests. Validate edge abuse budgets and shared-network behavior. Validate proxy trust and client-IP forwarding. Require an independent application security review and exercise denial and revocation cases. |
| Content and product decisions | Provide licensed audio at the configured paths. The ZIP has no episodes. Free workshops require an explicit per-record switch. Approve enrollment and data retention before any live opening. No paid workshop signup, two-way messaging, report sharing, external reminders, recording, self-service login number change, self-service deletion, translation or admin console. Decide scope and policies or remove from release commitments. Verify dates, start times, legacy registration counts and podcast URLs before publication. |
| Operations and quality | Rehearse backup and restore with the intended staging infrastructure, migration from a sanitized copy, TLS/MySQL CA handling, shutdown under load, logging and alerting, failure recovery and rollback. Repeat the short synthetic concurrency tests as sustained mixed workloads and extend browser/accessibility coverage. Review all outstanding items in IMPLEMENTATION_PROGRESS.md. |

## Deployment configuration

Use one public HTTPS origin. Serve the Vite dist as static assets with SPA fallback outside /api, /ready and /health. Route /api to 127.0.0.1 on the same host. Keep health probes internal. /health is liveness, /health/db probes SELECT 1 and /ready checks the latest request table with 200 or 503. Startup also checks key schema fields and refuses demo identities or sandbox checkouts. Confirm all accounts, seeded listings, public media and payment records are approved independently. The proxy must restrict hosts, redirect HTTP to HTTPS, control forwarded headers, enforce a request size limit, set HSTS and a frontend CSP appropriate for the approved assets, and never cache authenticated content. Keep cookies, request bodies, headers, phone numbers, note text and answers out of logs.

- Backend requires NODE_ENV=production, PORT (default 5000), FRONTEND_ORIGIN (exact HTTPS origin without trailing slash), DATABASE_URL (non-root MySQL application credential), OTP_SECRET (independent random secret of at least 32 characters), OTP_PROVIDER=https, SMS_URL, SMS_TOKEN, PAYMENT_PROVIDER=https, PAYMENT_URL, PAYMENT_TOKEN and PAYMENT_REDIRECT_ORIGIN (exact allowed bank origin). Both ENABLE_DEMO_API and ENABLE_PRIMARY_DEMO_API must be false or absent. Never publish test or seed accounts. Keep production credentials in a secret manager. Use a separate migration principal and SHADOW_DATABASE_URL only for Prisma tooling. Remote runtime database connections request certificate-checked TLS in production. Review CLI transport separately.
- APPOINTMENT_FOLLOWUP_INTERVAL_MS defaults to 30000. A value of 0 disables only appointment scans. Session/challenge/request-window expiry cleanup and HTTPS reconciliation run separately every 30 seconds. TRUST_LOOPBACK_PROXY is off by default. Enable only for a controlled local proxy that overwrites forwarded headers. Deploy a single backend instance until proxy, worker throughput and lease behavior have been reviewed. Shutdown waits up to 30 seconds. Allow supervisor time for draining, check stuck work and use a stable OTP_SECRET across processes.
- Build frontend with VITE_DEMO=false. Production always routes requests to same-origin /api. No secrets belong in Vite variables. Only the development server can select demo login. Browser API calls have a 20-second deadline.
- Both bridges receive HTTPS POST JSON with Bearer authorization, redirects disabled and an 8-second deadline. SMS receives `{to:"+98…", code}` and must return `{"accepted":true}`. No SMS is sent by the tests. The checkout bridge receives `{id, amount, currency:"IRT", expiresAt, action}` for initialize and verify. It must implement idempotency by immutable id, authenticate and verify the upstream merchant receipt, enforce expiration, bind currency and amount and return matching id, integer amount, currency and status PAID, PENDING or FAILED. Return a unique reference on PAID and a validated HTTPS redirect on pending initialization. Configure the provider's static return URL to /patient-dashboard. The order ID includes an internal profile identifier. Resolve provider privacy terms or mapping before enabling it. Never send clinical details or questionnaire data. A return URL is never proof of payment. A real adapter may need additional mapping and signed callbacks.
- The worker claims up to ten due HTTPS orders per pass and schedules the next verification after 60 seconds while held or 15 minutes once overdue. Only the creating request initializes the order. It does not reinitialize an order or auto-refund. A gateway must eventually return a terminal state, including for unknown orders. Monitor aged PENDING and REVIEW, reconcile against provider records and prevent a second charge. A duplicate reference leaves the later order in REVIEW without copying the other order’s reference. Use the checkout ID for merchant investigation. Failed, paid and review outcomes each create a private patient notice. Investigate duplicate references and delayed responses before any manual adjustment. The UI shows the 50 most recent orders. Financial charts use paid, completed appointments by service period, not a settlement ledger.

## Manual runbook

1. Use an approved staging environment with synthetic data and [the exact setup and checks](README.md). Set backend secrets through the deployment environment. Run the build commands below from the source root. No deploy workflow is triggered.

```powershell
$env:VITE_API_BASE_URL = '/api'
$env:VITE_DEMO = 'false'
Push-Location frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
Pop-Location
Push-Location backend
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma validate
npm.cmd run typecheck
npm.cmd run build
npx.cmd prisma migrate status
Pop-Location
```

2. Before schema changes verify the exact target, migration checksums, ownership and backup. Use a protected MySQL login path and an encrypted destination outside the source tree. Example commands for a controlled rehearsal are below. Use a fresh path, a separate empty restore target and no shared credentials. Verify hashes, table counts, keys, latest successful booking and restore usability. Rehearse restoration using restricted personnel. No backup from this computer is included.

```powershell
mysqldump --login-path=rk_backup --single-transaction --routines --events --triggers --hex-blob --no-tablespaces --result-file=D:\SecureBackups\rk-release.sql ravan_staging
Get-FileHash D:\SecureBackups\rk-release.sql -Algorithm SHA256
mysql --login-path=rk_restore ravan_restore_empty --execute="source D:/SecureBackups/rk-release.sql"
```

3. Check that six reviewed additions are pending on the original five-migration installation, three on an eight-migration installation or only 20261228050000_request_windows on a ten-migration installation. The older remove_demo_roster migration retires a table. Stop and plan separately if earlier changes, conflicts or nonempty unmigrated schemas are present. Never reset, synchronize with db push, or run Seed as part of startup or an upgrade. After explicit target approval, during a write freeze from backend run `npx.cmd prisma migrate deploy` then `npx.cmd prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`. Expect zero drift. Account for MySQL DDL implicit commits.
4. With all gates cleared, start the approved backend artifact from backend with `npm.cmd start`. Serve matching frontend/dist. Verify /health, /health/db, /ready, landing, onboarding, demo-route 404, protected routes, sign-in/out, same-user reload, booking and notifications. Monitor error codes, latency, worker failures, overdue orders, DB pool use and audit events. Access events contain internal actor identifiers. Restrict access and retention.
5. Rollback by stopping writes, disabling traffic and reconciling outstanding payments before switching back to the previous application and frontend artifacts. Do not drop the additive columns or tables. Keep the old version private if it lacks verified authentication. If data recovery is needed, restore to a separate database, compare and reconcile writes and only switch after explicit approval. Never overwrite current data as a routine rollback.

## Acceptance checklist

- [x] Reproducible clean installs, dependency reports, lint, unit/runtime tests, strict TS, Prisma and production builds locally.
- [x] Synthetic HTTP, authorization, appointment races, persisted clinical boundaries, browser happy paths and selected failures.
- [x] Fresh 11-migration chain, synthetic upgrade, separate restore, drift check, readiness, Node SIGTERM handler and local HTTPS trial. No live target changes.
- [ ] Owner and qualified reviewers approve historical relationship access, medication authority, consent, withdrawal, privacy, account lifecycle, auditing, incident response and public content.
- [ ] Independently assess application security and the proxy, certificates, DB encryption, secrets, abuse controls and monitoring on the intended host.
- [ ] Complete clinician and patient acceptance with populated data, real devices, RTL, keyboards, screen readers, verified finance totals and all conditional controls.
- [ ] Rehearse approved existing-target migrations, rollback, encrypted recovery, background outages and sustained workload with agreed service and recovery objectives.
- [ ] After owner reopens deferred work, verify SMS and bank integration using authorized provider staging, including duplicate, decline, timeout, late return and escalation paths.
- [ ] Sign off on remaining product scope, operational responsibility and release approval. Do not deploy or enter real health data before these gates close.
