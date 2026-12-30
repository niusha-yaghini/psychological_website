# Development Roadmap

## Current offline revision • 2026-12-28

Local work covers Git recovery, role-specific identity and access, manual credential review, administrative operations and matrix testing. Next obtain a documented regulator-assisted identity and license procedure with legal review. Approve evidence retention, reviewer recovery, continuity and financial dispute procedures. Then exercise staging with synthetic data and physical devices. SMS and banking connections remain deferred by the owner. No launch until the [release gates](RELEASE_READINESS.md) close.

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

## 1. Executive Summary

**2026-12-28 ZIP update — NOT READY FOR PRODUCTION RELEASE.** The full-project request authorized T03 and subsequent implementation. [Current status by stage](IMPLEMENTATION_PROGRESS.md) and [verified results](TEST_REPORT.md) supersede the original backlog status labels. T03/T04 pass locally. Verified identity, scoped access and checkout workflows now have local integration evidence. Clinical, external provider and operational gates remain. No Git or previous database access was used.

The owner deferred external SMS and bank connectivity. Next review historical/cancelled relationship access, retention and operator authority. Then exercise approved staging infrastructure, accessibility and production-like load. See [release gates](RELEASE_READINESS.md), [current setup](README.md) and [file inventory](FILE_CHANGES.md).

## 2. Current Architecture

React 18 with Vite 7 builds separate role dashboards and a finance chunk. Express 5 with Prisma 7 connects to MySQL. There are eleven migrations. See the [final assessment](FINAL_PROJECT_AUDIT.md). The final pass separates workspace, booking and provider code, adds shared abuse windows, rehearsal measurements, privacy checks and a complete JSX control inventory. The second pass adds optional answer storage, session revocation, calendar closures and holds, durable reminders, medication history, exercise progress, restricted moderation and opt-in free workshop registration. Local tests now cover independent restore, HTTPS, Chrome flows, synthetic media and short concurrent traffic. Verified sessions, optional questionnaire persistence and provider-backed checkout use /api/auth. Demo selectors are development-only. The appointment worker and payment reconciliation operate independently. Approved provider credentials and deployment verification remain external dependencies.

### Next decision and validation

Resolve clinician access duration and allowed fields, questionnaire retention, account recovery and operator authorization first. Reconcile and test those permissions. Then follow [release gates](RELEASE_READINESS.md) for staging, independent review and browser acceptance. Keep SMS and banking deferred. Registered eligible clinicians have free access to the available platform. Reassess performance using [actual measurements](SCALABILITY_PLAN.md) before buying infrastructure. No subscription implementation is planned in this pass.

### Historical roadmap, checks and acceptance criteria

The rest of this document records the pre-update architecture, history and original task requirements. Pending labels below describe the ZIP baseline.

[AGENTS.md](AGENTS.md) documents the API and lifecycle rules. The [Seed ownership README](backend/prisma/SEED_OWNERSHIP_README.md) is the operational reference for initial data and historical reconciliation.

| Area | Current implementation | Remaining work |
| --- | --- | --- |
| Public content | Landing renders clinician, clinic, workshop, podcast and social data through its public API, with T01 loading, failure, empty and retry handling. Onboarding fetches active questions and keeps an optional draft in React memory. | Podcast playback, public action routing and workshop registration scope. T17/T18. |
| Identity | Local demo selectors resolve MySQL identities per request. Login and signup share phone input and future OTP UI. Reload clears the demo selector and preserves MySQL writes. Production omits the demo API and workspace. | Verified registration, OTP, sessions and role guards. T05/T06. |
| Profile and settings | Scoped demo reads and supported writes use patient/clinician profiles and UserSettings. Clinician access follows appointment history. | Production field permissions and preference policies. T08/T16. |
| Booking, availability and calendar | Public clinician hours and the API?s confirmed intervals inform patient selection. Simulated payment atomically creates a confirmed appointment and paid transaction. Both roles see the same record. The server enforces overlap and role checks. DATA-02 adds persistent follow-up and manual no-show resolution. | Production timestamp policy, schedule authority, verified payment, reconciliation and cancellation/refund rules. T09/T10/T15. |
| Sessions and reviews | The patient join link comes from the appointment and is shown in the session window. Private clinician notes are excluded from patient responses. Patients can review their own completed appointment once. | Approved video and link policies, recording and moderation. T11. |
| Exercise, medication and progress | Related records and supported demo writes persist. Clinician assignment and patient exercise progress share DB IDs. The optional Progress view remains disconnected. | Clinical permissions, DTOs and metric scope. T12/T13. |
| Notifications | Booking and cancellation create notices for both roles. Exercise notices target the patient, and private note notices target the clinician. Recipient read state persists. DATA-02 persists the two appointment follow-up notices. Some other dashboard reminders are derived in the UI. | General reminder scheduling, external delivery and any approved messaging. T14. |
| Finance | Demo ledger records are persisted separately from appointment lifecycle. Finance UI supports limited manual accounting for eligible historical records. | Currency, chart and ledger reconciliation, settlement, refunds and authorized corrections. T15. |

## 3. Remaining Integration Risks

**DATA-02 lifecycle.** Patients can cancel their own confirmed appointments only with more than 24 hours remaining. Clinicians can cancel their own future confirmed appointments or explicitly complete a session from its scheduled end in Tehran wall time. The worker issues a clinician notice at end and transitions unresolved appointments to NO_SHOW with a second notice after one hour. The owning clinician can resolve NO_SHOW to either terminal state at any later time. There is no automatic completion or refund. See [worker operation](AGENTS.md#appointment-follow-up-worker).

**Primary development database.** DATA-03 backed up and reset `localhost:3306/psychological_clinic` once under explicit authorization. All five migrations are applied without drift and demo Seed ran once. The previous DATA-02 migration block is historical. Real-browser testing remains pending.

The pre-T03 audit at Git revision `cbaf66a` identified wrong-role routing, an unrelated fixed meeting URL and loss of dashboard writes on reload. These findings predate the current route gates, appointment-projected link and MySQL persistence. The remaining work below uses the current architecture.

- T03 must align explicit frontend origin and port, the API base ending in `/api`, the missing shadow DB example and supported dependency installs. A historical raw Node harness hit a duplicate React hook error when resolving root Recharts. Mounted Vite Finance did not reproduce it. Verify clean installs and browser chart sizing.
- T04 must make JSON errors predictable for bad bodies, unknown routes, malformed/null responses and unavailable MySQL. Keep landing?s Persian recovery path and separately test allowed and disallowed origins.
- T09 must specify the production timezone and DST migration. The development schema currently stores Tehran wall time in UTC-shaped values. Do not reinterpret those values as instants. Indexes support range lookup but do not independently enforce overlap. Preserve transactional locking or an equivalent invariant for both participants.
- T10 and T15 must agree on provider event and payment IDs, amount and currency verification, idempotent finalization, slot races after payment and reconciliation. Any temporary hold needs an explicit policy. Model failed payment attempts independently of appointments when required. Cancellation must not alter payment or refund state implicitly.
- T11 must verify meeting links and note visibility in a real browser. Current recording controls and clinician-session alert affordances do not provide video or recording integration. T15 should distinguish billed from collected totals and align chart and ledger filters.
- T17 should address the fact that only the first marked-latest podcast is featured and other marked-latest episodes are excluded from the remainder. Confirm whether the episode field is an ordinal or count, and how workshop/podcast actions behave. Public queries currently read full collections. Measure query counts, indexes and bundles before tuning.

## 4. Verification Record

- BROWSER-02-FIX-01 adds lightweight confirmed-interval polling to the open booking wizard, separates patient and clinician overlap errors, restores demo selection after reload through backend verification, and returns both roles to Landing on logout. BROWSER-02 manual verification remains pending.
- BROWSER-02-FIX-02 scopes the visible busy slots to the selected clinician and preserves submit-time conflict checks for both participants. Appointment notices include trusted participant and schedule details, plus cancellation actor and reason where applicable. Seven frontend tests, the focused isolated MySQL integration, backend typecheck and both production builds passed. Chrome against isolated MySQL verified clinician-specific disabled and adjacent slots, Persian overlap feedback with preserved selection, and slot release by polling after cancellation. BROWSER-02 remains open pending manual browser verification and approval.

- DATA-03 found 98 Seed ledger entries, 22 appointments and 7 notices before startup. Reference checks, all six demo mappings and clinician interval checks passed. The worker moved six overdue appointments to NO_SHOW and produced twelve notices. A backend restart preserved those changes without duplicate notices or changes to the Seed ledger. Health, CORS, both demo roles, shared records and production demo-route isolation passed over HTTP.

- DATA-02 passed on MySQL isolated at `127.0.0.1:33419`. From `backend/`, `npm run test:data01` now covers both DATA-01 regressions and DATA-02. Fresh deployment and a populated-schema test upgrade exercised `20261120030000_appointment_followups` and matched Prisma without drift. The earlier primary deployment block was resolved for development under the separate DATA-03 reset authorization.
- Fixed-clock cases covered patient and clinician cancellation boundaries, end-time and one-hour notice boundaries, unauthorized and terminal transitions, and delayed resolution with original schedule and payment intact. The suite verified reminder ordering, read-state retention, transaction rollback, two competing workers, a clinician/worker race and recovery across worker process restarts.
- Prisma validation/generation, backend build and type checks, frontend production build, demo route/asset isolation, frontend lifecycle helper checks, UTF-8 and Git whitespace checks passed. Frontend lint remained at 354 errors and 11 warnings. DATA-02 did not exercise real-browser interaction.

- DATA-01 stabilization passed Prisma validation and generation, backend build and TypeScript checks, frontend production build, fresh and populated-schema migrations with no drift, and the isolated MySQL Seed and HTTP suite. Cases covered retired roster removal without dependent record loss, reconciliation failure and rollback, repeated Seed, retirement and reintroduction, runtime and payment preservation, role/ownership checks, interval contention, lifecycle contention and cancellation boundaries. The test suite creates named local test schemas. Earlier runs also checked empty-target initialization and refusal to reseed an occupied schema through the fresh-demo command.
- Production demo endpoints returned 404. Production artifacts excluded the demo workspace and selectors. An earlier built-bundle jsdom run verified both dashboard redirects even with a legacy storage marker present. Earlier mounted checks also covered all seven patient and ten clinician tabs, Landing failures and retry, optional questionnaire skips and form navigation. These runs did not verify real-browser layout or interaction.
- Recorded frontend lint baselines were 396 errors and 13 warnings during discovery, 379 and 12 before DEMO-01, 424 and 12 at its initial review, 368 and 12 after its quality review, and 354 and 11 at DATA-01 stabilization. Lint still exits 1. The earlier audit saw a roughly 1.02 MB primary JavaScript chunk before the current production isolation. DATA-01 builds emitted a roughly 228 kB primary chunk.
- The pre-T03 real-browser attempt timed out in DevTools and the fallback exited before assertions. A separate approved browser pass should cover Persian and responsive rendering, public API failure and retry, auth entry and Skip All, scoped dashboard reload and role changes, calendar and finance charts, and session links without triggering outbound operations. DATA-03 subsequently applied the migration to the authorized primary development database.

## 5. Dependency Graph

~~~mermaid
flowchart LR
  T01["T01 Landing failure"]
  T02["T02 Sessions crash"] --> T11
  T02 --> UX01["UX-01 Authentication UI and Onboarding Improvements"] --> DEMO01["DEMO-01 Shared demo data"] --> DATA01["DATA-01 Database-first demo"] --> T03
  T03["T03 Local baseline"] --> T04
  T04["T04 Contracts and test harness"] --> T05
  T05["T05 Server identity"] --> T06
  T06["T06 Browser identity"] --> T07
  T06 --> T08
  T04 --> T09
  T08 --> T10
  T09 --> T10
  T10 --> T11
  T10 --> T12
  T11 --> T13
  T10 --> T14
  T10 --> T15
  T08 --> T16
  T01 --> T17
  T04 --> T17
  T04 --> T18
  T06 -. authenticated registration .-> T18
  T10 -. shared scheduling dependency .-> T18
  T17 --> T19
  T11 --> T19
  T12 --> T19
  T13 --> T19
  T14 --> T19
  T15 --> T19
  T16 --> T19
  T07 --> T19
  T18 -. if in release .-> T19
  T19 --> T20
~~~

The Phase A sequence runs UX-01, DEMO-01 and DATA-01 after T02 and before T03. Scheduling specification T09 can run alongside T05–T08 once the base contract is established. T17 public work shares testing and landing dependencies but can run alongside protected integration. After T10, clinical tasks can run concurrently where they touch different resources. T18 and the externally delivered portions of T14/T15 apply only when approved for the release. Decision gates below govern implementation of those branches.

## 6. Prioritized Task Backlog

File prefixes are defined in section 3. Directory references identify the existing integration surface. Backend routes/services for absent features are future work. Acceptance criteria below are intended verification conditions for later implementation.

| ID / Priority / Complexity | Task and required changes | Frontend files | Backend files | Dependencies | Acceptance criteria |
| --- | --- | --- | --- | --- | --- |
| T01 / P0 / Small / Complete | Restored landing failure feedback, distinct loading and empty states, and kept the success envelope. | F/pages/Landing/Landing.jsx, F/services/landing.service.js | B/routes/landing.routes.ts for response evidence | None | Verified with mounted React and mocked fetch. Populated listings and social links render, rejected first requests show the retry action, and retries succeed. Empty, omitted and null collections display empty messages. Malformed and sparse responses were exercised. Browser and live API smoke remain part of later verification. |
| T02 / P0 / Small / Complete | Fixed patient Sessions date handling with the existing Jalali library, safe parsing, and a countdown derived from the current time. | P/Sessions/Sessions.jsx, F/pages/PatientDashboard/PatientDashboard.jsx | None | Verified in mounted React with a controlled clock. Test confirmed/completed records and invalid dates render safely. The countdown advances and clears at expiry. Cancellation respects the 24-hour boundary, including during confirmation, and review submission records a Persian Jalali date. Browser layout was not exercised. |
| UX-01 / Complete (frontend) | **Authentication UI and Onboarding Improvements.** Add client-side Landing/Login/Questionnaire links, shared username signup form and top-left Skip All. Retire browser-only account creation on these routes. | F/App.jsx, F/pages/Auth/{Login,PhoneVerification,Signup}, F/pages/Landing and their active CSS Modules | Inspected B/app.ts, auth placeholders and S. No backend edits. | T02 complete. Runs before T03. | Mounted React checks cover routing, validation, questionnaire handoff and OTP presentation with test callbacks. Responsive layout was inspected in CSS. Real account lookup, OTP and sessions await T05. Confirm username meaning/profile mapping and the optional questionnaire contract before persistence. |
| DEMO-01 / Complete (historical) | Introduced Vite DEV workspace isolation and shared demo state. DATA-01 replaced its in-memory records with scoped MySQL APIs. | Historical dashboard and router refactor | Superseded data path | After UX-01 | Production exclusion and role navigation were verified before DATA-01. |
| DATA-01 / Implemented, awaiting final approval | **Canonical Database & Initial Data Architecture.** MySQL is the application source. An entity-oriented dataset validates stable identifiers and foreign references before writes. The public/demo seed reasserts explicitly owned fields, preserves runtime and retired records, and validates overlapping confirmed intervals. Development booking confirms after simulated payment. Both dashboards derive clinical relationships from appointments. | F/demo workspace and API adapters, public content and onboarding, dashboard mutation callbacks | backend/prisma/initial-data, additive migration, gated development routes and workspace service | After DEMO-01, before T03. | Fresh and populated-schema migrations, Seed ownership, concurrent demo booking and production isolation checks passed. Legacy ownership reconciliation and browser checks remain open. See the [verification record](#4-verification-record). |
| DATA-02 / Implemented | Persistent end-time and grace-expiry follow-ups, manual no-show resolution and terminal-state enforcement. | Patient and clinician dashboards | Prisma migration, appointment worker and scoped workspace commands | DATA-01 | Isolated tests passed and DATA-03 applied the migration to the primary development target. |
| DATA-03 / Complete | One-time primary database backup, reset, migration and explicit demo Seed. | Vite on port 5173 | Five migrations on localhost:3306/psychological_clinic | One-time authorization | HTTP and worker checks passed. Real-browser testing remains pending. |
| T03 / P0 / Small / Pending explicit approval | Reproduce local integration from a clean checkout. Define expected origins, port/base URL, environment examples, runner and isolated MySQL setup. | frontend/vite.config.js, frontend/package.json, F/services/api.js | B/app.ts, B/server.ts, backend/.env.example, backend/prisma.config.ts | Explicit approval after DATA-01 | A fresh local environment boots both apps with documented commands. Allowed browser origin fetches landing and a disallowed origin is rejected. Health probes distinguish readiness and failure. |
| T04 / P0 / Medium | Establish request validation, shared failure conventions and test infrastructure. Preserve the active landing response and define response/error checks and demo isolation. | F/services/api.js, frontend/package.json, frontend/.eslintrc.cjs | B/app.ts, B/routes/landing.routes.ts, B/test-db-connection.ts, backend/package.json | T03 | A repeatable command tests the public routes and probes and frontend contract with seeded test data. Unknown route, bad JSON, null payload and DB failure produce controlled results. Existing lint debt is recorded and new regressions fail review. |
| T05 / P0 / Large | Implement server identity and policy primitives. Approve phone normalization, clinician provisioning, session transport and deployment topology. Add challenge lifecycle, transactional account creation, revocation and scoped authorization. | F/pages/Auth/PhoneVerification/PhoneVerification.jsx for UI contract | B/routes/auth.routes.ts, B/controllers/auth.controller.ts, B/services/auth.service.ts, B/middleware/auth.middleware.ts, B/utils/otp.ts, S | T04, Q1/Q2 | Login and signup establish only the verified role. Expired, invalid, reused and excessive OTP attempts fail. Duplicate/concurrent signup leaves one account. Logout revokes access and unauthorized roles are denied. |
| T06 / P0 / Medium | Connect verified production identity to the shared forms. Implement session restoration, logout and localized username and phone input, while preserving the development-only demo gate. | F/App.jsx, F/context/AuthContext.jsx, F/services/{api,auth.service}.js, F/pages/Auth, both dashboard shells | B/routes/auth.routes.ts, B/middleware/auth.middleware.ts | T05 | Both roles navigate correctly, refresh restores verified identity, logout clears UI and server access, wrong-role navigation is rejected and Persian input works. Browser storage has no OTP/session secret or questionnaire answers. |
| T07 / P1 / Medium | Persist versioned optional onboarding. Align seeded question identities, required flags and skip semantics, then validate and save approved answers. | F/pages/Auth/Signup/Signup.jsx, F/pages/Auth/Login/Login.jsx | S, backend/prisma/seed.ts, B/services/auth.service.ts | T06, Q3 | Full, partial and skipped questionnaire paths preserve registration. Invalid answers fail validation. Duplicate submission is safe and answers stay restricted. |
| T08 / P1 / Medium | Connect profile reads and clinician relationship authorization. Define account/profile IDs and safe fields and expose permitted patient and clinician records for downstream workflows. | P/Profile, D/Profile, D/Patients, both dashboard shells | S, B/middleware/auth.middleware.ts, B/services | T06, Q4 | Each identity views its own authorized profile. An unrelated clinician cannot enumerate or read a patient record. Missing profile returns a controlled state. |
| T09 / P0 / Medium | Specify appointment time, status, availability, concurrency and ownership. Preserve the DATA-02 lifecycle and specify production timestamp, scheduling and migration rules. | F/pages/readme.md, P/Appointments, D/Appointments, both shells | S, backend/prisma/seed.ts, backend/prisma/migrations | T04, Q5 | Approved transition matrix and interval boundaries cover paid confirmation, cancellation, explicit completion and historical dispositions. Test data represents clinic wall clock accurately. Reservation invariant and retry policy are documented. |
| T10 / P1 / Large | Connect first shared scheduling slice. Use real IDs and server availability, transactional reservation, verified payment finalization and patient refresh. Wire calendar to the same reads. | P/Appointments, D/Appointments, D/CalendarView, D/DashboardOverview, both shells | S, B/routes, B/services, B/middleware | T08, T09 | After verified payment, the patient and clinician see the same confirmed appointment ID. Refresh on both sides preserves state. Simultaneous overlapping requests cannot both reserve. Invalid transitions and unrelated users are rejected. |
| T11 / P1 / Medium | Connect sessions and reviews. Reuse scheduling transition policy. Validate meeting URLs and apply audience rules for links, notes and review moderation. | P/Sessions, D/Sessions, D/Patients | S (Appointment, SessionNote, Review), B/services | T02, T10, Q6 | Assigned clinician updates a meeting link and patient sees it only within approved scope. Private notes are withheld where required. Eligible patient submits a single review and moderation state persists. |
| T12 / P1 / Medium | Connect exercise assignment and patient progress, including valid updates and stable IDs. Keep progress summary metrics conditional on scope. | D/Exercises, P/Exercises, P/ProgressView | S (Exercise), B/services | T10, Q6 | A clinician assigns an exercise and the patient updates it after refresh. Clinician sees the same progress. Invalid updates and foreign patient IDs are rejected. |
| T13 / P2 / Medium | Connect medication with permitted patient/clinician details. Use Medication’s doctor and patient foreign keys and validate prescription fields. | D/Patients, P/Profile | S (Medication), B/services | T11, Q6 | Authorized clinician adds or updates an allowed medication. Patient sees durable approved details and other users cannot retrieve them. |
| T14 / P2 / Large | Connect notifications and overview counts. Persist read/read-all operations, avoid duplicate event creation and scope reminders separately from two-way messaging. | P/Notifications, P/NotificationDropdown, D equivalents, both overviews | S (Notification), B/services | T10, Q7 for messaging/delivery only | Booking transition produces an authorized notification. Read state and derived counts survive refresh. An unrelated user cannot mark it read. If messaging is approved, only authorized participants can send and read a thread. |
| T15 / P2 / Large | Connect financial history and clinician accounting. Define currency, authority, transaction transitions and patient visibility. Connect payment providers only if approved. | D/FinancialView, F/pages/PatientDashboard | S (Transaction and Appointment), B/services | T10, Q8 | Authorized users see reconciled scoped totals and patient history. Repeat authorization or callback cannot double count. Refunds or manual corrections reflect agreed states. |
| T16 / P2 / Medium | Persist approved profile edits and settings. Map nested patient controls and doctor switches to explicit UserSettings fields. | P/{Profile,Settings}, D/{Profile,Settings} | S (Patient, Doctor, UserSettings), B/services | T08, Q4/Q7 | Editing a supported field or preference persists across refresh. A failed update preserves previous values. Role-restricted fields are rejected server-side. |
| T17 / P2 / Medium | Complete public content actions. Keep the existing clinician and clinic listings, wire available audio and define media and schedule behavior. | F/pages/Landing/Landing.jsx, F/services/landing.service.js | B/services/landing.service.ts, S | T01, T04, Q9 | Seeded doctors, clinics, workshops and podcasts render with empty fallbacks. A valid audio item plays, unavailable items have clear feedback and private fields are absent. |
| T18 / P2 / Large | Add workshop registration only if included in the release. Define signup eligibility, data retention, atomic capacity and cancellation. | F/pages/Landing/Landing.jsx | S (Workshop), B/services | T04, Q9. T06 if registration requires an account. T10 if the approved workflow shares scheduling operations. | Last-seat concurrency permits at most the approved capacity. Cancel/retry behavior holds and a visitor gets a clear outcome. |
| T19 / P1 / Large | Stabilize and verify release. Automate approved E2E, DB consistency, migrations, clean builds, authorized access and production readiness. | frontend/package.json, F/services, audited pages | backend/package.json, backend/prisma, B/app.ts, B/server.ts | T07, T11–T17 and approved T18 scope, Q10 | Approved release workflows pass against isolated test DB. Production-like configuration passes smoke and rollback/restore rehearsal. Production artifacts exclude development-only code and demo identities. |
| T20 / P3 / Medium | Remove obsolete imports, address package ownership and measure bundle/query improvements. | F/App.jsx, F/pages/Landing/Landing.jsx, frontend/package.json, root package.json | B/services/landing.service.ts | T19 | Measured build and supported installs are reproducible. Removed code has no active consumers. Any performance changes preserve contracts and authorization coverage. |

Release-critical blockers are T01–T06 and T09 for the relevant workflows. Provider selection, open product boundaries and cleanup have specific consumers and should not delay independent work. Scheduling can ship with approved minimal availability rules without requiring a full clinician availability editor.

## 7. Ordered Implementation Phases

| Phase | Objective and tasks | Prerequisites | Exit criteria and downstream gate |
| --- | --- | --- | --- |
| A. Baseline | T01, T02, UX-01, DEMO-01, DATA-01, then T03–T04. Restore usable entry points and prove the local HTTP/test path. | Current checkout and an isolated test environment. | Landing, patient Sessions, auth navigation/onboarding and health checks verified. New HTTP features depend on the base contract and harness. |
| B. Identity and policy | T05–T08. Authenticate both roles, persist optional onboarding and establish protected profile reads. | T04, Q1–Q4 for their respective tasks. | Refresh, logout and negative authorization checks pass. Do not expose clinical data or booking writes before identity and ownership are enforceable. |
| C. Shared booking | T09–T10. Resolve scheduling and deliver a patient-to-clinician vertical slice. | T09 may start after T04. Implementation requires T08, approved scheduling and isolated concurrency tests. | One durable appointment moves across both dashboards. Use authorized service contracts for dependent session, notification and payment writes. |
| D. Clinical and secondary workflows | T11–T16 and optional T18. Connect outcomes by dependency, including profile/settings when T08 passes. | Shared booking for appointment-related work and approved field policies. | Each approved feature persists state and passes role/ownership tests. Feature-specific decisions gate messaging, payment and workshop registration. |
| E. Public content | T17 can start after T01/T04 in parallel with B–D. | Approved fields and media expectations. | Public content renders with verified fallback and hides private projections. |
| F. Release verification and follow-up | T19, then T20. Rehearse migration/backup and exercise approved workflows. | All in-scope integration checks and Q10. | Deployment and regression gates pass. Schedule broad cleanup after the verified release baseline. |

## 8. Testing and Verification Strategy

The repository has ESLint, Vite build, backend TypeScript checks, a manual connection probe and the DATA-01 MySQL integration suite. Extend contract and browser coverage in T04. Use current dependencies and a disposable isolated MySQL schema for relational, transaction and concurrency tests. Keep tests independent with deterministic clocks and identities. Make successful and faulted JSON, auth, forbidden ownership, malformed inputs, conflict/retry and absent-data cases part of the HTTP suite. Run component tests with controlled responses and browser tests with real backend and DB. Apply migrations to an empty test schema and an upgrade copy, validate relational constraints and compare states before/after failing operations.

| Feature and task | Acceptance scenario and evidence |
| --- | --- |
| Landing and probes, T01/T03/T04/T17 | Browser loads workshop/podcast data from configured API and renders empty/null fallbacks. Inject landing failure and verify loading terminates. Verify both probe conditions and disallowed-origin behavior. Test playback only with approved media. |
| Auth and signup, T05–T07 | Register from an unknown number with full/partial/skipped questionnaire, complete OTP, refresh and log out. Check durable user/profile creation, one active verification outcome under retries, wrong-role denial, expired session and no sensitive storage. Test Persian digit and RTL behavior in the UI. |
| Profiles, records and settings, T08/T16 | Clinician reads a patient related through an appointment, a second clinician is denied, and approved profile/settings changes survive reload. API tests exercise unauthorized fields and malformed IDs. |
| Booking, calendar and availability, T09/T10 | With two independent browser identities, complete a verified payment, confirm one booking and refresh both roles. Compare appointment row and calendar. Test overlap races and Tehran wall-time boundaries. Reject clinician completion before the end, allow explicit completion at the end, reject unauthorized patient changes, test the strict patient cancellation cutoff and terminal-state protection, and verify that time passage alone never completes an appointment. Check that the UI follows the same rules. |
| Sessions and review, T02/T11 | A confirmed session displays without throwing, links appear to approved participants, a clinician note is protected, and an eligible patient submits one review. Test retries and invalid links. |
| Exercises, progress and medication, T12/T13 | Clinician assigns exercise and adds permitted medication. Patient sees both, records progress and clinician sees the new state. Verify row ownership, bounds, no unsafe patient writes and approved aggregate metrics. |
| Notifications and messaging, T14 | Booking state change produces a notification, then read state persists through refresh and count updates. Verify no duplicate on retry. If approved, a valid message reaches its recipient and remains private from a third identity. |
| Finance and workshops, T15/T18 | Reconcile an authorized finance update, duplicate attempt and refund/correction against ledger and chart. If registration is approved, two visitors compete for the last slot and capacity remains correct. |
| Release, T19/T20 | Confirm production build, frontend lint baseline disposition, backend build/typecheck and Prisma validate. Run full auth and cross-role scheduling workflow on production-like origins. Rehearse backup/restore and inspect logs for private data. |

Unit coverage targets digit normalization, timezone conversion, transition/cancellation boundaries, money and derived counts. API coverage targets validation, session enforcement, role/ownership, JSON contracts, limits and failure rollback. Component coverage targets loading/error/empty/success, disabled duplicate submissions, accessible RTL input and refresh behavior. Capture failing commands and reproducible scenarios at their task. Keep the current lint baseline visible until it is resolved.

## 9. Open Questions and Required Decisions

| ID | Decision and impact | Options and recommendation | User confirmation |
| --- | --- | --- | --- |
| Q1 | Session and hosting topology determines cookie/CORS/CSRF requirements. | Same-origin app/API or cross-origin hosting. Prefer same-origin deployment with a revocable HttpOnly session cookie, and explicitly test local cross-origin development. | Yes, confirm topology before T05. |
| Q2 | Phone format, clinician enrollment and OTP delivery determine identity and account policy. | Canonical country-code format versus local digits, clinician invitation/admin creation versus self-service, and approved SMS provider. Prefer canonical storage, controlled clinician provisioning and approved provider with development-only delivery. | Yes, confirm market, clinician provisioning and production provider scope. |
| Q3 | Demo questions are seeded with optional flags. Production answers need retention and access rules. | Optional versioned onboarding, or mandatory clinical intake at a separate step. Prefer optional onboarding with skip preserved and explicit restricted storage. | Yes, confirm question authority, viewers, retention and collection timing. |
| Q4 | Production profile and chart permissions need field-level decisions. | Derive relationships from appointments and define what history permits a clinician to read or edit. | Yes, confirm writable fields and historical access scope. |
| Q5 | Booking time, windows, schedule authority and conflicts drive server rules. | Fixed clinic availability versus editable recurring availability, calendar timezone and fixed versus flexible transitions. Prefer one clinic timezone with normalized stored instants and a transactional overlap invariant. | Yes, approve timezone, production lead time, capacity, rescheduling and migration strategy. |
| Q6 | Visibility of links, session notes, exercise history, medication and reviews affects privacy and semantics. | Explicit field/action permissions with private default, or broader sharing by policy. Prefer private clinician notes, time-scoped participant links and explicit review moderation. | Yes, confirm each audience, author and moderation responsibility. |
| Q7 | “Messages” currently represents notifications. Settings offer channels without delivery infrastructure. | In-app notifications only, external reminders, or full messaging. Prefer durable in-app notifications first. | Yes for messaging, external channels, preferences and retention. |
| Q8 | A local paid flag leaves currency and financial authority unclear. | Manual recorded transactions or external processor, with agreed refund and reconciliation rules. Prefer authorized read-only history first, then approved mutation workflow. | Yes, confirm currency, units, visibility and payment scope. |
| Q9 | Public clinicians, clinics, podcasts and workshops lack completed action requirements. | Listings only, media actions or registration with cancellation/payment. Prefer approved public projections and valid audio before adding registration. | Yes for registration, payment/capacity rules and public content policy. |
| Q10 | Production operations and required release scope remain unknown. | Select hosting, isolated test environment, backup/restore, monitoring and staged deployment plan. Prefer an integration staging environment and verifiable rollback procedure. | Yes for hosting, operational ownership and release gates. |

## 10. Definition of Done

- The task has an approved contract where required, evidence from the normal UI/API entry point and the acceptance checks listed in the backlog.
- The accepted feature shows meaningful loading, empty, failure and success states. Persian formatting and role-specific navigation are checked where applicable.
- Server-side validation and role/ownership tests cover allowed and rejected actions. Private data stays within approved projections and storage boundaries.
- Normal, duplicate, concurrent and failed writes preserve DB integrity where relevant. Any schema change has migration, upgrade/verification and recovery instructions.
- Build, lint, type, schema and appropriate automated tests are recorded. Existing lint failures have an explicit disposition and the change introduces no new violations.
- Production-bound flows use verified server identity and authorized APIs. Update AGENTS.md for architecture changes and mark roadmap progress only with evidence. Record any unverified environment, provider or product assumption.
