# Project Overview

## Local training profiles

See [LOCAL_CLINIC.md](LOCAL_CLINIC.md) for the opt-in rk_local fixtures and the Windows-only private admin helper. Keep these records synthetic. The training-file endpoint requires a reauthenticated administrator, a local development or isolated test database, matching SeedRecord ownership and an audit entry. Do not extend this projection to real clinical records. Run test:local-clinic against an isolated TEST_DATABASE_URL as part of verify.

## Current offline revision • 2026-12-28

Use the [three-role guide](THREE_ROLES.md) for current contracts. The source history is restored. Work on offline-development, preserve both offline tags and never seed the primary database. Migration 13 (20261228120000_public_content_details) is required. WorkshopComment stores public text with a private user relation. GET /api/landing/workshops/:id/comments returns public comments (before cursor), GET /api/auth/workshops/:id/comments adds ownership for the viewer. Verified accounts can POST /api/auth/workshops/comments and /api/auth/workshops/comments/remove for their own entries. GET /api/landing/podcasts/:id/transcript exposes only published timed text from Podcast.transcript (JSON array of {at: seconds, text: string}). The non-demo registration paths are /signup and /professional. Management is a separate lazy /admin surface and /api/admin router. Production rejects local admin and developer clinician records. Keep evidence outside public projections and require an active, approved license for clinical access. Run npm run verify from backend with a loopback TEST_DATABASE_URL and the dedicated matrix in RESPONSIVE_AUDIT.md.

Optional LOCAL_FIXED_OTP=123456 is restricted to development on loopback rk_local with terminal OTP, sandbox payments, the localhost:5173 origin and demo disabled. Production rejects a nonempty setting. See LOCAL_CLINIC.md for the local sign-in process.

In that opt-in training mode only, a regular login request for a local administrator returns `LOCAL_ADMIN_LOGIN` and a link to `/admin` without issuing an OTP. Keep this role hint out of production. The resend interval remains 90 seconds per phone across purposes. HTTP 429 messages include the retry time in Tehran.

The synthetic Windows operator can explicitly rotate the training administrator password with `admin:local:temporary` and restore the DPAPI-protected original with `admin:local:restore`. Temporary sign-in requires the local fixed-code configuration and the current database password. Keep the separate challenge, password confirmation and production checks. The shared workspace layout, navigation, notifications and filters live in `frontend/src/components/Dashboard/`. Keep role-specific data and actions in the respective page components.

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

Ravan Kook is a Persian-language psychology clinic application. MySQL is the application data source. Landing and onboarding use public APIs. Development patient and clinician dashboards use a scoped database API. The 2026-12-28 ZIP update adds an OTP and cookie identity flow, verified workspace and checkout adapters tested with synthetic data. Production use remains blocked.

# Technology Stack

- Frontend: React 18, JavaScript/JSX, Vite 7 with the React plugin, React Router, CSS Modules, React Icons, Shabnam fonts and `moment-jalaali`. Doctor views use `react-multi-date-picker`, `react-date-object` and Recharts from the frontend manifest.
- Backend: Node.js, Express 5, TypeScript in strict NodeNext/ESM mode, `tsx` for development, dotenv, Helmet and CORS. Zod validates authentication, checkout and scoped command inputs.
- Data: MySQL via Prisma 7, `@prisma/adapter-mariadb` and the MariaDB driver. The Prisma provider is MySQL.

# Current integration guide • 2026-12-28

Verified checkout records a patient payment notice in the transaction that changes PENDING to PAID, FAILED or REVIEW. Late payments and reused provider references require review. Resolve by checkout ID with the provider before taking action.

Use [README](README.md), [progress](IMPLEMENTATION_PROGRESS.md), [test results](TEST_REPORT.md) and [release blockers](RELEASE_READINESS.md) as the current source of commands and statuses. They supersede conflicting historical descriptions below. Keep the safety rules for the original database and backups. This is a ZIP with no history.

- Frontend and backend now install independently. Vite strict 5173, backend 5000. Set FRONTEND_ORIGIN and VITE_API_BASE_URL. Production uses same-origin /api exclusively. Do not use VITE_DEMO for verified login.
- Eleven migrations. Migrations 6 through 8 add challenge/session/checkout tables, response version, holds, reconciliation, role binding and medication completion. Never run old destructive steps on existing data without separate review. Set both Prisma URLs and TEST_DATABASE_URL for the isolated suite. Follow README for tests, independent app builds and operator provisioning.
- The workspace shell retains its historical demo path. Verified routes use services/workspace/{contract,read,commands}.ts, booking.service.ts and checkout.service.ts. The old demo service handles selector lookup and compatibility exports. Production strips the selector branch. /api/auth provides OTP, verify, session, logout, workspace, availability and checkout. Identity comes from the session, with an X-Account consistency check. Separate local demo mode has no verified routes. No client-paid state authorizes a verified booking. Production requires HTTPS providers and refuses dev flags.
- Preserve RTL, optional onboarding, appointment ownership, Tehran wall-time and independent payment state. Stop before exposing real clinical data. No real gateway, recovery process, clinical policy, secure deployment or original primary verified here.

## Roadmap continuation, 2026-12-28

- SMS and bank connectivity are intentionally deferred by the owner. Keep simulated settlement, test OTP capture and all release guards in place. Never deploy this candidate with real data.
- Migrations 9 and 10 add calendar closures, missing-link notices, private workshop registrations, questionnaire storage timestamps, scheduled patient notices and review moderation metadata. No existing schema was changed on this computer. Server startup checks required columns. Review all pending scripts by checksum.
- Nonempty signup answers require storeAnswers=true. A cleared choice sends no answers. Keep patient-only detail and clinician notes separate. Existing appointments govern access. Medication completion and stopping can be recorded once by the prescribing clinician.
- The follow-up worker creates durable in-app reminders under appointment locks. Read state is stored in Notification. It checks pending patient reminders before start and missing online links less than an hour before start. Avoid adding client-generated duplicates. Confirmed, held and closed intervals block selection in verified mode.
- Use npm.cmd run verify in backend after both clean installs with a dedicated TEST_DATABASE_URL. Run npm.cmd run test:rehearsal after backend build on a Docker host for an independent synthetic restore and local HTTPS checks. See README for contracts and operator responsibilities.

## Final review, 2026-12-28

- Read [final findings](FINAL_PROJECT_AUDIT.md), [architecture](ARCHITECTURE.md), [security](SECURITY_AUDIT.md) and [measurements](SCALABILITY_PLAN.md). Local evidence only. NOT READY FOR PRODUCTION RELEASE.
- Migration 11 adds RequestWindow plus a checkout history index. Keep OTP_SECRET stable across API processes. The accepted request budget is shared in MySQL. Authenticated logout now needs X-Account. Development records are rejected during production startup. The loopback listener requires a controlled local proxy. Use /ready for DB schema availability, /health for liveness.
- Do not hydrate clinical records on public routes or send a clinical report when the exercise user asks about progress visibility. Do not use historical fields as a blanket JSON response. Keep clinician tools free for eligible psychologists and enforce all record-level permissions before any future entitlements.
- From the project root, node backend/tests/source-review.mjs --matrix regenerates the inventory on stdout. Never include synthetic screenshots, secrets, logs, test containers or generated clients in a transfer.

# Archived baseline and project conventions

The following is historical context from the original archive. Existing constraints and workflow rules still apply where consistent with the current integration guide.

# Repository Structure

| Path | Responsibility |
| --- | --- |
| Root `package.json` and lockfile | Shared parent-level dependency resolution. Each application also has its own manifest and lockfile. |
| `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/App.jsx` | Vite entry, React/BrowserRouter initialization and application routes. |
| `frontend/src/pages/{Landing,Auth,PatientDashboard,DrDashboard}` | Public landing, onboarding/login and role-specific workspaces. Dashboard sections live in each page's `components/` directory. |
| `frontend/src/services/`, `frontend/src/context/` | Fetch wrapper, landing service and empty auth scaffolding. |
| `frontend/public/`, `frontend/src/index.css` | Public imagery, fonts and global styling. |
| `backend/src/server.ts`, `backend/src/app.ts` | Database-first startup and Express HTTP setup. |
| `backend/src/{routes,services,controllers,middleware,utils,config}` | Landing route/service, auth placeholders and shared Prisma adapter configuration. |
| `backend/prisma.config.ts`, `backend/prisma/` | Prisma CLI settings, schema, SQL migration and executable database seed. Generated client goes to `backend/src/generated/prisma/`. |
| `frontend/src/demo/` | Vite development-only workspace, API service, command adapters and prop validators. Resolves demo identity and workspace data through the backend. |
| `backend/prisma/initial-data/` | Canonical public and demo records organized by entity. `validate.ts` checks stable keys and references before `seed.ts` and `seed-sync.ts` write through Prisma. |
| `frontend/src/pages/readme.md`, `chatgpt.md` | Appointment behavior notes and Persian project history and roadmap. `frontend/README.md` is Vite template documentation. |

# Architecture Overview

`App.jsx` defines public Landing, Login and onboarding routes and uses Vite's compile-time DEV flag to lazy-load the workspace. The dashboard shells receive role-scoped database projections and send commands through the development API. `PhoneVerification` remains shared.

`server.ts` connects Prisma before listening. Express applies Helmet, credential-enabled CORS for `http://localhost:5173` and JSON parsing. Public content routes are always mounted. The development API requires explicit server flags and a local demo database and binds to IPv4 loopback.

The initial schema migration is `20261110093307_init`. The additive `20261120000000_data_01` migration adds seed metadata, demo identity, profile details, preferences and an appointment link for notifications. Migration `20261120010000_booking_lifecycle` preserves historical dispositions and notice categories in `legacyStatus` and `legacyType`, and adds the unique demo booking payment key. Migration `20261120020000_remove_demo_roster` removes the retired roster and its matching ledger entries while preserving dependent clinical records. Migration `20261120030000_appointment_followups` adds the `NO_SHOW` state, follow-up markers and clinician resolution audit fields.

# Application Data Flow

1. **Landing and onboarding.** React retrieves public content through `GET /api/landing` and questionnaire records through `GET /api/onboarding`. The questionnaire maintains a temporary draft in React until server registration and submission exist.
2. **Demo Login.** Vite development Login calls `POST /api/dev-auth/login`, then role-scoped `GET/PATCH /api/dev-auth/workspace`. Per-tab session storage holds the demo phone selector and its eight-hour restoration deadline. A reload revalidates the selector with the backend before protected routes render. Production forms validate locally and display that verification is unavailable.
3. **Patient booking and follow-up.** Database records supply profile, appointments, exercise groups, notifications and preferences. Development booking simulates payment and atomically creates a confirmed appointment plus a paid transaction. Patients may cancel their own confirmed appointments only with strictly more than 24 hours remaining. The UI sends narrow operations and displays API failure while retaining the last successfully loaded view when a write fails.
4. **Clinician decisions.** The database exposes patients related by appointment history and owned appointments. The owning clinician may cancel future confirmed appointments, complete a session from its scheduled end or explicitly resolve a no-show. Cancellation preserves payment. Notes, links, exercises and other scoped writes use workspace transactions. Reading the other role retrieves the same shared records.
5. **Initial data.** Run public or demo seed explicitly. Stable source keys and field snapshots reassert explicitly owned values only when Seed runs. Runtime state and retired records are preserved. Legacy untracked collisions require reconciliation before seeding existing data. See [Seed ownership](backend/prisma/SEED_OWNERSHIP_README.md).

## Appointment and payment rules

Appointment is the only source of doctor–patient relationships. Completed and cancelled appointments also establish the relationship. Patients see their own appointments and profile. Clinicians see their own appointments and the patients related through them. Private session notes stay in the clinician projection. Reviews are limited to one per completed appointment and are submitted by its patient. Notification updates are scoped to the recipient. Public routes expose separate public projections.

- The development booking wizard uses the clinician’s stored working hours and confirmed occupied intervals. The server rechecks ownership, lead time, consecutive hourly slots and overlap for both participants. Booking permits one to three hours with at least one hour of lead time. Adjacent intervals are allowed.
- The wizard disables only confirmed slots for the selected clinician. An overlapping appointment with a different clinician stays selectable and is rejected at submission with the patient-specific `409` conflict. Availability refreshes every seven seconds while the wizard is visible and on focus.
- Successful simulated payment creates a `CONFIRMED` appointment, a `PAID` transaction and notices for both participants in one transaction. A failed simulation creates neither appointment nor transaction. The patient-scoped request UUID and unique booking key prevent duplicate writes. Cancellation and completion release the interval without changing payment state or working hours.
- The operational states are `CONFIRMED`, `NO_SHOW`, `CANCELLED` and `COMPLETED`. The owning clinician can cancel a future confirmed appointment or explicitly complete it at or after the scheduled end. Patients can cancel only their own confirmed appointment with strictly more than 24 hours remaining. Ending a session never completes it automatically.
- At the scheduled end, the clinician receives a reminder to record the outcome and the appointment remains confirmed. One hour after the end, an unresolved confirmed appointment becomes `NO_SHOW` and the clinician receives a second notice. The owning clinician can resolve it to `COMPLETED` or `CANCELLED` at any later time. The original schedule, no-show event time, actual resolution time and acting clinician are retained. Cancelled and completed states are terminal. Payment state is independent and cancellation never triggers a refund.
- Historical dispositions remain visible through `legacyStatus`. Scheduling thresholds compare Tehran civil time with Gregorian wall-time fields encoded in UTC-shaped values. Event and resolution timestamps are actual instants.

## Appointment follow-up worker

The backend entry point starts the worker when the server begins listening. `APPOINTMENT_FOLLOWUP_INTERVAL_MS` defaults to 30000. Set it to 0 to disable the scheduler. The worker runs an initial scan, processes up to 50 due IDs in a batch and drains healthy backlogs before resuming the regular polling interval. Pending work comes from indexed MySQL queries and survives restarts.

The worker requires migration `20261120030000_appointment_followups`. Run `npm run test:data01` from `backend/` using an isolated MySQL test server to exercise follow-ups without accessing the primary database.

Both reminder creation and status changes run in a transaction under a lock on the appointment row. The first notice marker prevents duplicate end notices, and the transition prevents duplicate grace-expiry notices. Overdue confirmed appointments receive their missed notices in event order. If a clinician completes an overdue appointment in the same transaction, catch-up records the no-show and sends any missing end notice as informational. It does not send a new request to resolve an appointment that was just resolved. These in-app appointment notices are implemented. General reminder scheduling and external delivery remain future work. Terminal appointments are skipped. Failed work is logged and remains eligible for retry. Clinician writes use the same row lock. The demo UI refreshes its API snapshot every 15 seconds. The worker runs independently of dashboard access.

Booking, cancellation, completion and follow-up notices use the saved appointment and participant relations for recipient, name and Jalali date and time. Cancellation includes the acting role and the reason stored on the appointment, with a clear fallback when the reason is absent. Completion notifies only the patient. Existing notifications and their read state are preserved.

# API Integration

| Implemented route | Response and consumer |
| --- | --- |
| `GET /health` | HTTP 200, `{ success, message }`. Operational probe. |
| `GET /health/db` | Runs `SELECT 1`. HTTP 200 or 500, `{ success, message }`. Operational probe. |
| `GET /api/landing` | HTTP 200, `{ success: true, data: { doctors, workshops, podcasts, clinics, socialMedia } }`. HTTP 500 returns `{ success: false, message }`. |
| `GET /api/onboarding` | Public active questionnaire questions. |
| `POST /api/dev-auth/login`, `GET/PATCH /api/dev-auth/workspace` | Local development demo lookup and scoped reads/writes. These routes are absent outside the enabled demo configuration. |

`apiRequest` uses `VITE_API_BASE_URL` with `/api` as its prefix. Additional routes are `GET /api/onboarding` and gated `POST /api/dev-auth/login` plus `GET/PATCH /api/dev-auth/workspace`. Production appointment and clinical APIs remain future work.

# Authentication and Authorization

- Vite gates the development workspace and strips the demo Login branch in production. The backend demo routes are absent in production. Both dashboard URLs redirect to Login.
- DATA-01 stores the six historical test identities in MySQL under separate DemoIdentity records. The backend normalizes digits and returns the associated role and profile. The selector is for local testing and does not provide production authorization.
- `frontend/src/context/AuthContext.jsx`, `frontend/src/services/auth.service.js` and the backend auth route, controller, service, middleware and OTP utility are empty. There is no login API, SMS delivery, server-issued token or session, identity restoration endpoint, or clinical resource access middleware. The local demo routes are the only current API exposing clinical records.
- Future clinical requests need both a verified identity and role/ownership checks. The session design remains open. The Persian roadmap records an HttpOnly-cookie preference and development-only terminal OTP delivery as intended design.

# Development Status

## Development demo workflow

Run Vite and the backend with a dedicated loopback MySQL schema ending in `_demo` or named using the `*_demo_<suffix>` pattern, `NODE_ENV=development` and `ENABLE_DEMO_API=true`. The six development selectors and their profile IDs are defined in [identities.ts](backend/prisma/initial-data/identities.ts). The API normalizes Iranian local and country-prefix forms and Persian, Arabic and Latin digits. The frontend restores the selector from per-tab session storage and sends it in `X-Demo-Phone` for workspace requests. The backend resolves the role and profile from MySQL for each request.

Workspace edits persist to MySQL. Logout clears the tab’s demo selector, removes the workspace snapshot and returns to Landing. Protected routes redirect to Login after logout or failed restoration. For a clean demo, point to a different empty `_demo` schema and run `npm run db:demo:fresh -- --confirm` from backend. It refuses occupied schemas and retains previous databases.

An open booking wizard reads role-scoped `GET /api/dev-auth/availability` on open, every seven seconds while visible, and on focus. The response contains confirmed intervals and an own-booking flag, without other patients’ identities. Booking and cancellation return updated workspace snapshots. Booking overlap returns HTTP 409 with separate patient and clinician codes and a Persian message in the wizard.

Production omits the demo frontend import and the server demo routes. At backend startup, Seed is never run. Run `npm run db:seed` explicitly for public records. Use `npm run db:seed:demo` only on explicitly configured local demo databases. T05 owns real OTP, account creation, sessions and authorization.

| Area | Current state |
| --- | --- |
| Public landing | Database-backed doctors, clinics, workshops, podcasts and social links. Playback and registration actions remain unwired. |
| Login/Signup | Public questionnaire comes from the API. Demo Login calls the development endpoint. Verified accounts and production sessions are pending T05/T06. |
| Patient workspace | Development-only database-backed overview, appointments, sessions, exercises, notifications, profile and settings. ProgressView remains disconnected. |
| Clinician workspace | Development-only database-backed views and scoped writes for currently supported features. |
| Database | Canonical initial records, explicit transactional seed, production-safe public mode and dedicated clinical demo mode. |
| History | `ce07c29` frontend extraction, `afb7bf0` fixture refactor merge, `00ace37` backend bootstrap, `997c6ca` schema and seed, `545d0d1` landing integration, `f01840c` unfinished frontend auth. |

# Known Issues and Technical Debt

Severity reflects impact on clinic use. “Confirmed” indicates source or build evidence. “Potential” indicates a conditional or unmeasured impact.

| Severity | Status | Location and impact |
| --- | --- | --- |
| Critical | Confirmed | Backend auth scaffolding is empty. Real clinical data requires server identity and authorization before integration. |
| High | Potential | `backend/src/app.ts` pins the CORS origin while `frontend/vite.config.js` has no matching port or proxy and the frontend has no tracked environment example. Other origins or an absent/incorrect base URL can prevent landing from fetching. |
| High | Potential | Demo booking checks both participants under database locks. Production booking still needs a verified provider flow, conflict handling and payment reconciliation. |
| Medium | Confirmed | Workshop and podcast buttons have no completed actions. Stored `isUpcoming`/`isLatest` flags drive sections without automatic rollover in the service. |
| Medium | Confirmed | `apiRequest` assumes a JSON object and has no default base, structured error type or credential handling. A non-JSON fallback produces a generic parse error, while a JSON null response can trigger a property access error. Express has no shared application JSON fallback/error middleware. |
| Medium | Confirmed | Appointment date parsing and displayed status are duplicated between dashboard shells, and mutations are repeated across overview, appointments and sessions. This creates multiple places to update when defining shared transitions. |
| Medium | Potential | `prisma/seed.ts` constructs UTC instants directly from displayed Jalali wall-clock time. A clinic timezone contract is needed before these timestamps feed production scheduling. Lookup-then-create seed paths without matching unique keys can also duplicate rows under concurrent runs. |
| Medium | Potential | `landing.service.ts` loads all rows for each public collection without pagination or caching. `config/prisma.ts` enables public-key retrieval and does not configure transport TLS. Query growth and production DB transport remain unverified. |
| Medium | Confirmed | `backend/.env.example` omits `SHADOW_DATABASE_URL`, which `prisma.config.ts` reads through `env()`. A fresh copy of the example alone cannot load the current Prisma config. Frontend standalone install also omits packages imported from root dependencies. |
| Medium | Confirmed | The latest recorded frontend lint baseline is 354 errors and 11 warnings. The command exits 1. |
| Medium | Confirmed | The DATA-01 integration suite uses isolated MySQL. CI and deployment configurations remain absent. The generic backend test script is a placeholder, and the raw DB probe logs caught failures without setting a nonzero exit status. |
| Low | Confirmed | `Login.module.css` is effectively shared through verification, `ProgressView` is disconnected, and Landing retains obsolete commented implementations and unused values. Root Axios and frontend `react-hook-form`, `date-fns` and `styled-component` have no application imports in the reviewed source. React Router and React Icons are declared in two manifests. |

# Development Commands

DATA-03 completed the separately authorized one-time reset of `localhost:3306/psychological_clinic` after verifying a full backup outside Git. Prisma applied all five migrations and found no schema drift. The explicit `npm run db:seed:demo` command ran once after the reset. Preserve the backup until real-browser testing is approved. Routine startup and tests must never repeat the reset or Seed.

For primary browser testing, start the backend with `NODE_ENV=development`, `ENABLE_DEMO_API=true` and `ENABLE_PRIMARY_DEMO_API=true`. The extra opt-in is limited to the exact primary development target. Start Vite on port 5173 with `npm run dev -- --port 5173 --strictPort`. The frontend API base is `http://localhost:5000/api`. Health, CORS, both demo roles and worker restart passed over HTTP. Real-browser testing remains pending.

| Scope | Commands |
| --- | --- |
| Dependency installation | Run `npm ci` in the root, `frontend/` and `backend/`. Root packages are needed by some clinician components. |
| Backend environment | In `backend/`, provide `DATABASE_URL` and `SHADOW_DATABASE_URL` for Prisma CLI configuration. `PORT` defaults to 5000. Use an isolated development database and separate shadow database. |
| Frontend environment | Set `VITE_API_BASE_URL` in `frontend/.env` to the local backend origin plus `/api`, for example `http://localhost:5000/api`. Vite exposes this value to the browser. |
| Database setup | Configure MySQL and separate shadow settings, run `npx prisma migrate deploy` and `npx prisma generate`, then explicitly run `npm run db:seed` or scoped `npm run db:seed:demo`. Startup never runs Seed. |
| Development | Run `npm run dev` in `backend/` and `npm run dev -- --port 5173 --strictPort` in `frontend/` to match current CORS. |
| Builds and preview | Backend `npm run build`, then `npm start`. Frontend `npm run build`, then `npm run preview -- --port 5173 --strictPort` if previewing against the fixed local CORS origin. |
| Quality checks | Backend `npm run typecheck` and `npx prisma validate`. Frontend `npm run lint` and `npm run build`. Run `npm run test:data01` from backend against isolated MySQL with permission to create test schemas. No formatting command is configured. |
| Runtime checks | Inspect `/health`, `/health/db` and `/api/landing` with a configured development backend, then verify loading, errors and Persian rendering in a browser. `npx tsx src/test-db-connection.ts` is a manual connection probe. |

See the [roadmap verification record](DEVELOPMENT_ROADMAP.md#4-verification-record) for DATA-01 test evidence, the lint baseline and pending browser and database checks.

# Coding Conventions and Development Guidelines

- Keep page shells and their section components in their feature directories. Use PascalCase component names, camelCase functions and adjacent CSS Modules. Check selectors, Persian text, RTL direction, keyboard input and responsive layouts during auth changes.
- Use the frontend service layer for HTTP calls. Keep backend request handling at the route/controller boundary and domain logic in services. Use explicit response fields for public and clinical DTOs.
- Validate request bodies, IDs and state transitions server-side before database writes. Keep client validation for feedback. Use Prisma transactions/constraints where multiple writes or concurrent booking can affect consistency.
- Keep JSON response conventions consistent across routes. Present recoverable errors and empty/loading states in the UI. Keep secrets and clinical content out of browser storage, public payloads and logs.
- When changing integration behavior, verify response contracts, negative authorization cases and persistence, in addition to lint/build/type checks.

# Important Development Decisions

- The browser uses APIs for application data. Keep clinical records and demo identity configuration in the database. Never import seed source into frontend bundles or use it as an API fallback.
- Use shared PhoneVerification for Login and Signup. UX-01 replaced the earlier first/last-name fields with a single username field. Preserve independent/full skip in the optional questionnaire and keep its draft in React state. Username meaning, uniqueness and mapping to Patient.fullName require a product decision before integration.
- Keep Jalali presentation. Use the [booking rules](#appointment-and-payment-rules) for lifecycle and the [appointment UI notes](frontend/src/pages/readme.md) for controls. T09 owns the production timestamp and schedule contract.
- Model a session around an appointment with related clinical records. Preserve explicit ownership boundaries and clinician access only to authorized patients. Protect session notes and questionnaire answers when defining response fields.
- Kill stale demo identity at the production transition. Design expiring, one-time, attempt-limited OTP with local-only terminal delivery during development and a production SMS provider later. Resolve cookie/token, phone normalization and registration boundaries before locking in endpoint contracts.

# Next Development Priorities

Use [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) as the task-planning reference for implementation. It records the integration backlog, dependencies, decision gates and acceptance criteria.

1. DATA-01 is implemented and awaits final approval. T03 remains pending until explicitly approved.
2. Implement and test server OTP, account registration and session lifecycle. Decide canonical phone, name/profile mapping, role and ownership checks, and safe questionnaire persistence. Wire frontend login, signup, session restoration and logout to that contract.
3. Define shared scheduling DTOs, timezone, transitions and conflict protection. Connect patient and clinician profiles first, then implement booking and verified payment as a single end-to-end workflow across both roles.
4. Migrate sessions, exercises, medication, reviews, notifications, settings and financial views to production-authorized APIs incrementally. Establish messaging, availability and payment requirements before implementing them.
5. Complete public actions and deployment readiness. Add automated contract, authorization and cross-role tests. Verify production CORS, HTTPS, secrets, SMS, logging, backups and migrations.

# Instructions for Future Codex Sessions

Read this file before changing the project. Check current source and history for the affected workflow and consult `chatgpt.md` for Persian decisions and context. Reuse existing components and service boundaries, keep changes local to scope, and preserve established API and database compatibility. Run relevant checks from the correct package and record what was exercised. Update this guide when architecture, environment requirements, API contracts or integration status changes.
