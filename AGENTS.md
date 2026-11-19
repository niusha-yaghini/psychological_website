# Project Overview

Ravan Kook is a Persian-language psychology clinic web application. Its public site presents clinic content. Patient and clinician panels prototype booking, sessions, exercises, notifications and account management. The clinician panel also prototypes patient records, calendars and finances. Frontend–backend integration is at the public landing-page stage. The current account and clinical workflows use demonstration data.

# Technology Stack

- Frontend: React 18, JavaScript/JSX, Vite 4 with the React plugin, React Router, CSS Modules, React Icons, Shabnam fonts and `moment-jalaali`. Doctor views use `react-multi-date-picker`, `react-date-object` and Recharts from the root manifest.
- Backend: Node.js, Express 5, TypeScript in strict NodeNext/ESM mode, `tsx` for development, dotenv, Helmet and CORS. Zod is declared without current application usage.
- Data: MySQL via Prisma 7, `@prisma/adapter-mariadb` and the MariaDB driver. The Prisma provider is MySQL.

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
| `backend/seed.js` | JavaScript fixtures imported by both dashboard shells. |
| `frontend/src/pages/readme.md`, `chatgpt.md` | Appointment behavior notes and Persian project history and roadmap. `frontend/README.md` is Vite template documentation. |

# Architecture Overview

`App.jsx` defines `/`, `/login`, `/signup`, `/patient-dashboard`, `/doctor-dashboard` and a fallback redirect to `/`. `PhoneVerification` is rendered by `Login`. Dashboard sidebars select in-page tabs using React state. Parent dashboard state and props connect the overview, section and dropdown components. There is no active global auth provider or external shared query cache.

`server.ts` connects Prisma before listening. `app.ts` applies Helmet, credential-enabled CORS for `http://localhost:5174` and JSON parsing, then registers the health and landing handlers. Landing queries live in `services/landing.service.ts`, HTTP response handling in `routes/landing.routes.ts`. Startup errors exit the process and health/landing failures log server-side details with a generic JSON message for clients.

The checked-in migration is `backend/prisma/migrations/20261110093307_init/migration.sql`. `User` has a unique phone and role, plus optional doctor/patient profiles and settings keyed by unique user IDs. `Appointment` links a clinician and patient and holds start/end, status, cancellation, meeting and price data. An appointment can have a unique session note and review, and multiple exercises and transactions. Medications reference a patient and clinician. Notifications belong to users. Questionnaires own ordered questions and have one response per patient and one JSON answer per question per response. Workshop, Podcast and Clinic model public content, and the landing service selects SiteSettings row 1. Indexes cover appointment participant/time and status, among other lookup paths.

# Application Data Flow

1. **Landing.** `Landing.jsx` fetches on mount via `frontend/src/services/landing.service.js` and `apiRequest`. Express dispatches the request to the landing service, which concurrently queries doctors, workshops, podcasts, clinics and site settings through Prisma. It selects public doctor fields, maps workshop/podcast dates to ISO strings, formats podcast seconds, normalizes workshop tags to an array and maps site settings to nullable social/contact fields. The frontend unwraps `data`, formats dates with Persian locale and filters content using stored flags.
2. **Login and signup.** `Login.handleRequestCode` looks up demo phone lists. An unknown number can enter onboarding via `/signup`. `Signup.finishOnboarding` writes temporary browser state and returns to `/login` in signup mode, where `PhoneVerification` collects names and verifies a fixed demo code locally. `Login.handleVerified` saves a demo account or login snapshot in browser storage and calls back into `App` before role-dependent navigation. These actions perform zero database writes.
3. **Patient booking and follow-up.** `PatientDashboard.jsx` initializes fixture appointments, exercises and notifications. Its Appointments component filters/selects slots and appends pending requests to parent state. Sessions modifies that array for cancellation and reviews. Exercises updates separate exercise state. Profile edits are component-local, and the notification timestamp map is stored in the browser. All these flows are local to the patient panel.
4. **Clinician decisions.** `DrDashboard.jsx` supplies its own fixture appointment and patient arrays to overview, appointments, sessions, calendar, patients, exercises and finance. Child handlers update those arrays for confirmations, cancellations, notes, links, exercises, patient details and payments. Derived reminders and read markers are local. There is no shared booking or exercise lifecycle across the two panels.
5. **Database seed.** `prisma/seed.ts` normalizes Jalali dates, statuses and durations, creates/upserts accounts and profiles, and populates clinical and public content using its own input. Some rows use lookup followed by create/update. Browser fixtures in `backend/seed.js` are a separate dataset. The Persian history records an earlier migration/seed run with four doctors, six patients and 22 appointments and a skipped medication with no matching seeded clinician. Current database contents were not checked.

# API Integration

| Implemented route | Response and consumer |
| --- | --- |
| `GET /health` | HTTP 200, `{ success, message }`. Operational probe. |
| `GET /health/db` | Runs `SELECT 1`. HTTP 200 or 500, `{ success, message }`. Operational probe. |
| `GET /api/landing` | HTTP 200, `{ success: true, data: { doctors, workshops, podcasts, clinics, socialMedia } }`. HTTP 500 returns `{ success: false, message }`. Only application route consumed by the frontend. |

`apiRequest` concatenates `VITE_API_BASE_URL` and the service path, sets JSON content type, parses JSON and throws for unsuccessful HTTP status or `success: false`. Its base must include `/api` for the landing service's `/landing` path. Auth, questionnaire, appointments, availability, clinical data, notification, messaging and payment APIs are absent. Current dashboard records use fixture-specific keys, Jalali date/time strings, nested data and lowercase states such as `no-show`. Prisma uses foreign keys, DateTime fields, separate models and enums such as `NO_SHOW`. A dashboard transport contract remains to be defined.

# Authentication and Authorization

- `App.jsx` restores `userLoggedIn` from localStorage. The clinician route requires the local `doctor` role, and the patient route requires a truthy user. The UI role is lowercase. Prisma declares uppercase `PATIENT`, `DOCTOR` and `ADMIN`.
- The fixed demo OTP and local phone lists are UI prototypes. The four inputs, paste/focus handling and 90-second resend timer are client state. Signup saves names, phone and optional questionnaire answers in browser storage.
- `frontend/src/context/AuthContext.jsx`, `frontend/src/services/auth.service.js` and the backend auth route, controller, service, middleware and OTP utility are empty. There is no login API, SMS delivery, server-issued token or session, identity restoration endpoint, or clinical resource access middleware. No current clinical API routes expose database records.
- Future clinical requests need both a verified identity and role/ownership checks. The session design remains open. The Persian roadmap records an HttpOnly-cookie preference and development-only terminal OTP delivery as intended design.

# Development Status

| Area | Current state |
| --- | --- |
| Public landing | API-backed workshop and podcast listings and social links. API supplies doctors and clinics, which the page currently does not render from the response. Podcast playback and workshop registration are unwired. |
| Login/Signup | Shared verification UI and per-question/full questionnaire skipping work as local flows in source. Account/session persistence is browser-only. |
| Patient workspace | Overview, appointments, sessions, exercises, messages/notifications, profile and settings tabs use mock/local flows. Medication information appears in profile data. ProgressView is present but its tab case is commented out. |
| Clinician workspace | Overview, appointments, sessions, calendar, patients, exercises, messages/notifications, finances, profile and settings are rendered as demo tabs. No database CRUD or cross-panel synchronization. |
| Database | Schema, migration, executable seed and health probe exist. Auth challenges/sessions, dedicated messaging, availability and workshop registrations have no implemented models/workflows. |
| History | `ce07c29` frontend extraction, `afb7bf0` fixture refactor merge, `00ace37` backend bootstrap, `997c6ca` schema and seed, `545d0d1` landing integration, `f01840c` unfinished frontend auth. |

# Known Issues and Technical Debt

Severity reflects impact on clinic use. “Confirmed” indicates source or build evidence. “Potential” indicates a conditional or unmeasured impact.

| Severity | Status | Location and impact |
| --- | --- | --- |
| Critical | Confirmed | `PhoneVerification.verifyCode`, `Login.handleVerified`, `App.jsx`, empty backend auth scaffolding. Fixed browser-side verification and client-derived identity provide no production authentication boundary. Real clinical data requires server authorization before integration. |
| High | Confirmed | `Signup.finishOnboarding` and `Login.handleVerified` retain questionnaire and account data in browser storage. Sensitive responses remain readable by same-origin scripts and accessible on a shared browser until storage is cleared. |
| High | Confirmed | `Login.handleRequestCode` only checks hard-coded demo lists. Accounts written to `allUsers` cannot subsequently be found by normal login unless the number already occurs in those lists. Signup also skips account existence validation. |
| High | Confirmed | Both dashboard shells import `backend/seed.js` and seed separate arrays. Booking, confirmation, exercises, notes, notifications and payment changes are neither durable nor visible across roles and fixtures ship in the browser bundle. |
| High | Confirmed | `frontend/src/pages/PatientDashboard/components/Sessions/Sessions.jsx` uses an unbound `moment` in session filtering, timers and review creation. Reaching these paths raises a reference error and can break the Sessions tab. |
| High | Confirmed | `Landing.jsx` renders a loading message on `!data` before checking `error`. Initial API failures leave users on the loading state. |
| High | Potential | `backend/src/app.ts` pins the CORS origin while `frontend/vite.config.js` has no matching port or proxy and the frontend has no tracked environment example. Other origins or an absent/incorrect base URL can prevent landing from fetching. |
| High | Potential | Dashboard booking controls and `Appointment` time indexes provide no API-level atomic slot reservation. Concurrent writes could overlap if future endpoints copy client-only availability checks. |
| Medium | Confirmed | `App.jsx` accepts any signed-in demo role on the patient route. Both dashboard `handleLogout` implementations ignore the passed App callback and clear storage directly, leaving App's in-memory user populated until reinitialization. |
| Medium | Confirmed | `PhoneVerification.formatPhoneNumber` and OTP handlers strip non-ASCII digits. Persian digits shown in UI examples are discarded on input/paste. |
| Medium | Confirmed | `PhoneVerification.jsx` imports `Login.module.css`, which lacks the referenced `nameFieldsRow` and `nameField`. Its own module is unused and lacks much of the active class set. Half-width name layout is unverified in the browser. |
| Medium | Confirmed | `Landing.jsx` obtains doctors and clinics without rendering them from the payload. Workshop and podcast buttons have no completed actions. Stored `isUpcoming`/`isLatest` flags drive sections without automatic rollover in the service. |
| Medium | Confirmed | `apiRequest` assumes a JSON object and has no default base, structured error type or credential handling. A non-JSON fallback produces a generic parse error, while a JSON null response can trigger a property access error. Express has no shared application JSON fallback/error middleware. |
| Medium | Confirmed | Appointment date parsing and displayed status are duplicated between dashboard shells, and mutations are repeated across overview, appointments and sessions. This creates multiple places to update when defining shared transitions. |
| Medium | Potential | `prisma/seed.ts` constructs UTC instants directly from displayed Jalali wall-clock time. A clinic timezone contract is needed before these timestamps feed production scheduling. Lookup-then-create seed paths without matching unique keys can also duplicate rows under concurrent runs. |
| Medium | Potential | `landing.service.ts` loads all rows for each public collection without pagination or caching. `config/prisma.ts` enables public-key retrieval and does not configure transport TLS. Query growth and production DB transport remain unverified. |
| Medium | Confirmed | `backend/.env.example` omits `SHADOW_DATABASE_URL`, which `prisma.config.ts` reads through `env()`. A fresh copy of the example alone cannot load the current Prisma config. Frontend standalone install also omits packages imported from root dependencies. |
| Medium | Confirmed | Frontend ESLint reports 396 errors and 13 warnings across auth and dashboard components. In addition to the Sessions reference error, findings include missing prop validation, unused values, unescaped JSX and incomplete hook dependencies. The lint command exits 1, so it cannot currently serve as a passing quality gate. |
| Medium | Confirmed | There are no application test suites or checked-in CI/deployment configurations. The backend test script is a failing placeholder, and the raw DB probe logs caught failures without setting a nonzero exit status. |
| Medium | Confirmed | `App.jsx` imports all routes eagerly. The audited Vite build produced a main JS chunk of about 1.02 MB (309 KB gzip) and emitted a size warning. |
| Low | Confirmed | `Login.module.css` is effectively shared through verification, `ProgressView` is disconnected, and Landing retains obsolete commented implementations and unused values. Root Axios and frontend `react-hook-form`, `date-fns` and `styled-component` have no application imports in the reviewed source. React Router and React Icons are declared in two manifests. |

# Development Commands

| Scope | Commands |
| --- | --- |
| Dependency installation | Run `npm ci` in the root, `frontend/` and `backend/`. Root packages are needed by some clinician components. |
| Backend environment | In `backend/`, provide `DATABASE_URL` and `SHADOW_DATABASE_URL` for Prisma CLI configuration. `PORT` defaults to 5000. Use an isolated development database and separate shadow database. |
| Frontend environment | Set `VITE_API_BASE_URL` in `frontend/.env` to the local backend origin plus `/api`, for example `http://localhost:5000/api`. Vite exposes this value to the browser. |
| Database setup | In `backend/`, run `npx prisma validate`, `npx prisma generate`, `npx prisma migrate dev` and `npx prisma db seed` when setting up a local development database. For deployment, `npx prisma migrate deploy` applies checked-in migrations. |
| Development | Run `npm run dev` in `backend/` and `npm run dev -- --port 5174 --strictPort` in `frontend/` to match current CORS. |
| Builds and preview | Backend `npm run build`, then `npm start`. Frontend `npm run build`, then `npm run preview -- --port 5174 --strictPort` if previewing against the fixed local CORS origin. |
| Quality checks | Backend `npm run typecheck` and `npx prisma validate`. Frontend `npm run lint` and `npm run build`. No configured formatting command or working automated test command. |
| Runtime checks | Inspect `/health`, `/health/db` and `/api/landing` with a configured development backend, then verify loading, errors and Persian rendering in a browser. `npx tsx src/test-db-connection.ts` is a manual connection probe. |

The audit passed frontend build, backend typecheck/build and Prisma validation with Node 22 and existing local dependencies/configuration. Frontend lint failed with the baseline findings listed above. No live MySQL, HTTP, browser, migration or seed verification was performed. There is no checked-in hosting, reverse-proxy, backup or release configuration.

# Coding Conventions and Development Guidelines

- Keep page shells and their section components in their feature directories. Use PascalCase component names, camelCase functions and adjacent CSS Modules. Check selectors, Persian text, RTL direction, keyboard input and responsive layouts during auth changes.
- Use the frontend service layer for HTTP calls. Keep backend request handling at the route/controller boundary and domain logic in services. Use explicit response fields for public and clinical DTOs.
- Validate request bodies, IDs and state transitions server-side before database writes. Keep client validation for feedback. Use Prisma transactions/constraints where multiple writes or concurrent booking can affect consistency.
- Keep JSON response conventions consistent across routes. Present recoverable errors and empty/loading states in the UI. Keep secrets and clinical content out of browser storage, public payloads and logs.
- When changing integration behavior, verify response contracts, negative authorization cases and persistence, in addition to lint/build/type checks.

# Important Development Decisions

- The browser communicates with backend features through REST. Direct database or Prisma seed imports are outside this boundary. The existing dashboard fixture imports are migration work.
- Use shared PhoneVerification for login and signup. Signup needs first and last names and an optional questionnaire with independent question skipping. Preserve the requested RTL, equal-width name inputs when correcting styles.
- Keep Jalali presentation and derive appointment display states from documented business rules. `frontend/src/pages/readme.md` records hour-slot limits and 24/48-hour rules. Confirm the role/status-specific cutoffs, timezone and ongoing/expired semantics before making them server contracts.
- Model a session around an appointment with related clinical records. Preserve explicit ownership boundaries and clinician access only to authorized patients. Protect session notes and questionnaire answers when defining response fields.
- Kill stale demo identity at the production transition. Design expiring, one-time, attempt-limited OTP with local-only terminal delivery during development and a production SMS provider later. Resolve cookie/token, phone normalization and registration boundaries before locking in endpoint contracts.

# Next Development Priorities

Use [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) as the task-planning reference for implementation. It records the integration backlog, dependencies, decision gates and acceptance criteria.

1. Stabilize the frontend baseline. Correct landing failure presentation and the patient Sessions reference error, align local environment setup, verify verification styles, name fields, Persian digits and optional onboarding.
2. Implement and test server OTP, account registration and session lifecycle. Decide canonical phone, name/profile mapping, role and ownership checks, and safe questionnaire persistence. Wire frontend login, signup, session restoration and logout to that contract.
3. Define shared scheduling DTOs, timezone, transitions and conflict protection. Connect patient and clinician profiles first, then implement booking and clinician approval as a single end-to-end workflow across both roles.
4. Migrate sessions, exercises, medication, reviews, notifications, settings and financial views incrementally. Keep fixtures limited to deliberate demo workflows until each replacement is verified. Establish messaging, availability and payment requirements before implementing them.
5. Complete public actions and deployment readiness. Add automated contract, authorization and cross-role tests. Verify production CORS, HTTPS, secrets, SMS, logging, backups and migrations.

# Instructions for Future Codex Sessions

Read this file before changing the project. Check current source and history for the affected workflow and consult `chatgpt.md` for Persian decisions and context. Reuse existing components and service boundaries, keep changes local to scope, and preserve established API and database compatibility. Run relevant checks from the correct package and record what was exercised. Update this guide when architecture, environment requirements, API contracts or integration status changes.
