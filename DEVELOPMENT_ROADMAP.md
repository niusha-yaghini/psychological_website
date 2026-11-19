# Development Roadmap

## 1. Executive Summary

Ravan Kook has a React/Vite interface, an Express/TypeScript backend and a Prisma/MySQL schema. The public landing endpoint is the only HTTP integration in the browser. Login and signup have frontend-only forms. Both dashboards still run on fixtures. Start by restoring the landing failure state, then establish a reproducible integration baseline and server identity. Deliver patient booking and clinician approval as one shared, durable workflow before migrating the remaining clinical features.

## 2. Current Project Status

The working tree at audit start contained the two untracked Phase 1 documents and no tracked changes. HEAD remains f01840c (unfinished frontend auth), following 545d0d1 (landing integration) and 997c6ca (initial schema and seed). The source still matches the Phase 1 route, mock-auth and fixture inventories. Source was rechecked for this audit. Phase 1 build, lint and schema results are historical evidence. Live HTTP, MySQL and browser behavior were not exercised in Phase 2.

The backend mounts Helmet, fixed-origin credential-enabled CORS and JSON parsing. server.ts connects to MySQL before listening. The checked-in migration defines account/profile, scheduling, clinical, questionnaire and public-content entities. The database seed and browser fixtures are independent. Both dashboard shells still import backend/seed.js, and the auth files on both sides remain empty scaffolding. There is no running automated test suite in the repository.

Documentation discrepancy: chatgpt.md contains the literal marker “526 tokens truncated” between roadmap steps 2 and 5. The exact missing prose cannot be recovered from Git because the file is untracked. Its current-state summary matches the principal code paths. Its future auth route names remain proposals. Its intended questionnaire skipping conflicts with the data-seed required flags and needs an explicit contract. This audit records these findings here.

## 3. Feature Implementation Matrix

Paths below use F for frontend/src, B for backend/src, P for F/pages/PatientDashboard/components, D for F/pages/DrDashboard/components and S for backend/prisma/schema.prisma. Different rows represent different user outcomes, so a public display row and its associated action may have different classifications. Client controls, UI states and validations in dashboard rows are against local fixtures. Every protected feature currently lacks HTTP validation, authorization, persistent error handling and automated integration tests.

| Feature | Status | Frontend and behavior | Backend, integration and gap |
| --- | --- | --- | --- |
| Public home and navigation | Frontend Complete | F/pages/Landing/Landing.jsx renders the hero, section navigation and links to auth. | Static UI. Remote loading and data features are counted separately. |
| Workshop, podcast and social listings | Partially Complete | Landing fetches, filters workshop flags and formats ISO dates. The initial error is masked. Explicit empty-state coverage is incomplete. | GET /api/landing and models exist. Source contract is wired. Current runtime needs verification. |
| Public clinicians and clinic directory | Partially Complete | Landing destructures doctors and clinics without rendering their response data as lists. | Both collections are returned by landing. Directory search, details and visibility rules remain undefined. |
| Podcast listening | Partially Complete | Landing renders listening controls without a playback handler. | Podcast.audioUrl is returned and may be null. Media availability is unverified. |
| Workshop registration | Blocked | Landing has a registration affordance. | There is no registration model or operation. Capacity, cancellation and payment scope require approval. |
| Liveness | Backend Complete | No browser consumer. | GET /health returns the mounted status envelope. Runtime check is pending. |
| DB readiness | Backend Complete | No browser consumer. | GET /health/db runs SELECT 1 and maps errors. It measures connectivity and does not inspect migration state. |
| OTP, login and account creation | Partially Complete | UX-01 provides shared phone/username forms and validates locally. The OTP presentation is retained behind callbacks. | Auth operations are absent. User has a phone field and Patient requires fullName. Username persistence is undecided. |
| Session, role and logout | Partially Complete | App.jsx restores local state. Both dashboards clear storage directly. | No session persistence, verified identity or ownership enforcement. |
| Onboarding questionnaire | Partially Complete | Signup has single, multiple and slider choices. Individual and full skips hand off an in-memory draft to the account form. | Seeded required flags and optional UI behavior need a contract before persistence. |
| Patient overview | Partially Complete | P/DashboardOverview renders local aggregates and next-session data. | Can use appointment, exercise and notification data once protected reads exist. |
| Patient profile | Partially Complete | P/Profile/PatientProfile has local edits and prototype medical summary. | Patient/User exist. Writable fields, data provenance and access rules are undefined. |
| Patient booking and cancellation | Partially Complete | P/Appointments uses fixture doctor slots, consecutive-hour checks and local pending/cancel transitions. | Appointment exists. Scheduling, role/state validation and atomic reservation are absent. |
| Clinician appointments and overview | Partially Complete | D/Appointments and D/DashboardOverview implement local appointment actions and counters. | Same Appointment model. No shared transition or read model. |
| Clinician calendar display | Partially Complete | D/CalendarView filters/navigates local appointments and shows detail. | Appointment supports participant/time reads. Date range and timezone contract are missing. |
| Availability management | Blocked | Appointment UI consumes fixture availability. The clinician calendar does not manage it. | No availability model or scheduling policy approved. |
| Patient and clinician sessions | Partially Complete | Both Sessions components provide local flows. Patient component has an unbound moment reference. Doctor edits link and notes with local validation. | Appointment.meetingLink and SessionNote exist. Meeting and note visibility, transitions and persistence are absent. |
| Reviews and moderation | Partially Complete | Patient Sessions validates rating and simulates submission. | Review supports unique appointment and moderation state. No submission/moderation service or reviewer workflow. |
| Clinician patient records | Partially Complete | D/Patients/PatientsList can locally add patients and edit notes and related records. | Patient and relational models exist. No enrollment or clinician relationship policy. |
| Exercise assignment and progress | Partially Complete | D/Exercises edits nested appointment exercises. P/Exercises updates separate fixture groups. | Exercise model exists. Assignment and progress have no shared state or scope checks. |
| Medication | Partially Complete | D/Patients/PatientsList creates local rows with required-field checks. P/Profile displays fixture medication. | Medication relates doctor and patient. No ownership checks, persistence or author policy. |
| Patient progress view | Partially Complete | P/ProgressView exists but the tab branch in PatientDashboard.jsx is commented out. | Metrics may derive from approved data. Metric scope and definitions are unverified. |
| Notifications and reminders | Partially Complete | Both Notifications and dropdown views work on local state. DrDashboard derives reminders. | Notification and readAt exist. No delivery or durable read-state service. |
| Two-way messaging | Blocked | Messages tabs display notifications. There is no conversation composer or thread flow. | No messaging model. Participants, retention and delivery policy are undecided. |
| Clinician finance | Partially Complete | D/FinancialView calculates charts and toggles local isPaid. | Transaction can represent several rows per appointment and multiple states. Ledger authority and currency need a decision. |
| Patient payment history | Not Implemented | Patient sidebar/render switch has no dedicated history or checkout workflow. | Transaction exists. No payment or patient-visible statement service. |
| Clinician public profile and preferences | Partially Complete | D/Profile/DoctorProfile displays fixture data. D/Settings/DoctorSettings renders switches without persisted settings. | Doctor/UserSettings exist. Public versus private fields and editable preferences need definition. |
| Patient preferences | Partially Complete | P/Settings/PatientSettings changes parent React state. | UserSettings has scalar flags and JSON settings. No durable mapping for nested options. |
| Production delivery and clinical operation | Needs Verification | Build scripts exist. No checked-in deployment or E2E setup establishes hosting behavior. | Hosting, DB transport, backup, monitoring and production provider configuration are unknown. |

**Totals across 29 rows:** Complete 0, Frontend Complete 1, Backend Complete 2, Partially Complete 21, Not Implemented 1, Blocked 3, Needs Verification 1. For the four-group report, incomplete means the single Not Implemented row. Frontend-only, backend-only and unresolved verification rows remain visible separately. Complete requires evidence of the intended full flow.

## 4. Frontend-Backend API Integration Matrix

Only the first three backend routes are mounted. “Absent” means there is no route, method, request or response implemented. The required actions scope future work without declaring endpoint paths or contracts. B/app.ts owns both operational handlers. B/routes/landing.routes.ts mounts its GET handler from B/app.ts, delegates to B/services/landing.service.ts#getLandingData and returns the JSON envelope. F/services/landing.service.js calls F/services/api.js and unwraps data. No other active frontend request or orphan endpoint call was found.

| Feature | Frontend Location | Backend Endpoint | HTTP Method | Request Data | Response Data | Integration Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Liveness | None | /health | GET | No body/query/auth | 200 {success, message} | Operational only | Verify in isolated startup smoke test. |
| DB readiness | None | /health/db | GET | No body/query/auth | 200/500 {success, message} | Operational only | Verify healthy and failed connection behavior. |
| Landing content | F/pages/Landing/Landing.jsx, F/services/landing.service.js, F/services/api.js | /api/landing | GET | No body/query/auth. Client sends Content-Type application/json. | 200 {success, data:{doctors, workshops, podcasts, clinics, socialMedia}} or 500 {success, message} | Wired in source. Browser delivery unverified. | Align base/origin, test envelope, error, empty data and CORS. |
| Podcast playback and clinician/clinic views | Landing.jsx | /api/landing provides data | GET | Same as landing | Podcasts include nullable audioUrl and episodes. Doctors use fullName. Clinics are returned directly. | Data travels in payload. Controls/lists do not consume it. | Render agreed fields and media fallback. |
| Workshop registration | Landing.jsx | Absent | — | — | — | UI only | Decide registration scope and capacity invariants. |
| OTP, login and registration | F/pages/Auth/{Login,Signup,PhoneVerification}, F/services/auth.service.js | Absent | — | — | Frontend validation only | Define phone format, username/profile mapping, verified registration boundary and challenge lifecycle. |
| Session read/logout and role gates | F/App.jsx, F/context/AuthContext.jsx, dashboard shells | Absent | — | — | — | Browser identity only | Define restoration/revocation and authorized scoped access. |
| Onboarding questionnaire | F/pages/Auth/Signup/Signup.jsx, F/App.jsx | Absent | — | — | React state handoff | Align stable question identities, version, validation and skip. |
| Profile, preferences and patient records | P/Profile, P/Settings, D/Profile, D/Settings, D/Patients | Absent | — | — | — | Fixture state | Scope profile fields, permissions and partial edits. |
| Booking, cancellation, decisions, calendar and availability | P/Appointments, D/Appointments, D/CalendarView, D/DashboardOverview | Absent | — | — | — | Separate local states | Define shared dates, status transitions and availability, with server ownership and overlap checks. |
| Sessions and reviews | P/Sessions, D/Sessions | Absent | — | — | — | Local link, note and review mutations | Define timing, audience and moderation rules. |
| Exercises, progress and medication | P/Exercises, P/ProgressView, P/Profile, D/Exercises, D/Patients | Absent | — | — | — | No shared writes | Validate ownership, progress and prescribing rules. |
| Overview, notifications and messaging | P/DashboardOverview, P/Notifications, P/NotificationDropdown, D equivalents | Absent | — | — | — | Local counts/read actions, no send workflow | Define server-derived counts and durable read state, decide messaging separately. |
| Finance | D/FinancialView, patient UI pending | Absent | — | — | — | Local paid toggle | Model authoritative transaction state and totals with access policy. |

The client GET composes its configured base with /landing, making the /api segment mandatory for the current design. The configured cross-origin JSON header can require a preflight. Browser credentials are not configured by the helper. Landing normalizes workshop tags to an array, returns nullable time/location/capacity and uses stored isUpcoming. Podcast duration becomes MM:SS or an empty string. The active JSX does not need the omitted coverImage. Its “episodes” display uses episodeNumber from the schema, which might be intended as an ordinal rather than a count. Site settings can return null URLs. For protected work, fixture fields date/time, duration in hours, lowercase status, isPaid and nested notes/exercises must map deliberately to DateTime, durationMinutes, database enums and related records. Uppercase roles and Patient/Doctor fullName also need explicit mapping from browser roles and separate names.

## 5. Confirmed Bugs and Integration Issues

| Evidence | Consequence | Task |
| --- | --- | --- |
| T01 fixed the landing loading/error order and verifies its payload at the landing service boundary. apiRequest still assumes parsed JSON is a non-null object. | Landing now renders a generic failure and retry for HTTP, network or invalid response failures. Shared-client hardening remains in T04. | T01 complete, T04 open |
| P/Sessions/Sessions.jsx previously had five unbound moment references. It now uses the existing moment-jalaali dependency and the patient dashboard parser. | Mounted component checks verified confirmed and completed sessions, countdown and cancellation boundaries, invalid dates and Jalali review submission. | T02 complete |
| Before UX-01, Login checked static frontend phone lists and PhoneVerification compared a fixed OTP. | The old unregistered message only reflected those lists. Current forms show verification unavailable and never create an identity. | UX-01, T05/T06 |
| Signup.finishOnboarding now hands off a React state draft. Seed sets Question.isRequired true while the UI supports skipping. | Optional onboarding needs a contract before persistence. | T07/Q3 |
| App routes on demo identity. The patient route has no patient-role check. Dashboard logout bypasses App.handleLogout. | UI identity and persistence can disagree. No server trust boundary exists. | T05/T06 |
| B/app.ts fixes localhost:5174. Vite config sets no port. Backend environment example omits SHADOW_DATABASE_URL. | Fresh and alternate-origin development can fail before integration. | T03 |
| Dashboard fixture arrays are independent, with local optimistic-style messages and no persistence. | Refresh or switching roles loses updates and breaks shared lifecycle. | T08–T16 |
| Doctor display status uses a 48-hour boundary while derived stale-pending reminders use >24 hours after start. | Different clocks can be valid for separate actions. The UI must specify which threshold drives reminders versus transition deadlines. | T09 |
| Persian roadmap has a literal truncation marker. | Prior steps 3 and 4 are not reliable planning references. | Use this roadmap for task planning. |

## 6. Technical Debt and Architectural Risks

- The appointment participant/time indexes support lookups. They do not enforce range exclusivity. A multihour booking requires a concurrency design and retry behavior. Date.UTC in the seed interprets Jalali wall-clock inputs as UTC. Time-sensitive tests need a fixed clock, an approved clinic timezone and input normalization.
- Clinician access cannot be inferred from role alone. Current records reference participants and their appointment but do not establish longitudinal permissions, patient enrollment or note visibility. Use explicit protected projections and policies before loading private records.
- Duplicate appointment actions and display-time logic across the dashboard shells can drift. Route UI actions through one lifecycle. Keep a canonical server transition policy and use a narrow UI mapper.
- Lookup-then-create seed operations lack uniqueness for some natural keys. Treat concurrent seed duplication as a risk. Confirm migration/schema parity and repeatability in an isolated DB.
- Landing reads five collections in parallel without paging. Dashboard projections, query counts and indexes should be measured with representative data before tuning. The previous build warned at about 1.02 MB of primary JS. Root dependency resolution and obsolete fixture/comment imports complicate deployment.
- Dev CORS, connection settings, credentials, deployment TLS and logs require environment-specific review. Public responses should retain explicit projections and avoid private data. The database adapter currently enables public-key retrieval and leaves deployment TLS unverified.
- Phase 1 ESLint baseline was 396 errors and 13 warnings, including five unbound moment references. Prop validation and hook dependencies dominate the remaining backlog. The backend test script deliberately exits 1 and the raw DB probe catches and logs errors without setting failure exit status.

## 7. Dependency Graph

~~~mermaid
flowchart LR
  T01["T01 Landing failure"]
  T02["T02 Sessions crash"] --> T11
  T02 --> UX01["UX-01 Authentication UI and Onboarding Improvements"] --> T03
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

The Phase A sequence runs UX-01 after T02 and before T03. Scheduling specification T09 can run alongside T05–T08 once the base contract is established. T17 public work shares testing and landing dependencies but can run alongside protected integration. After T10, clinical tasks can run concurrently where they touch different resources. T18 and the externally delivered portions of T14/T15 apply only when approved for the release. Decision gates below govern implementation of those branches.

## 8. Prioritized Task Backlog

File prefixes are defined in section 3. Directory references identify the existing integration surface. Backend routes/services for absent features are future work. Acceptance criteria below are intended verification conditions for later implementation.

| ID / Priority / Complexity | Task and required changes | Frontend files | Backend files | Dependencies | Acceptance criteria |
| --- | --- | --- | --- | --- | --- |
| T01 / P0 / Small / Complete | Restored landing failure feedback, distinct loading and empty states, and kept the success envelope. | F/pages/Landing/Landing.jsx, F/services/landing.service.js | B/routes/landing.routes.ts for response evidence | None | Verified with mounted React and mocked fetch. Populated listings and social links render, rejected first requests show the retry action, and retries succeed. Empty, omitted and null collections display empty messages. Malformed and sparse responses were exercised. Browser and live API smoke remain part of later verification. |
| T02 / P0 / Small / Complete | Fixed patient Sessions date handling with the existing Jalali library, safe parsing, and a countdown derived from the current time. | P/Sessions/Sessions.jsx, F/pages/PatientDashboard/PatientDashboard.jsx | None | Verified in mounted React with a controlled clock. Confirmed/completed fixtures and invalid dates render safely. The countdown advances and clears at expiry. Cancellation respects the 24-hour boundary, including during confirmation, and review submission records a Persian Jalali date. Browser layout was not exercised. |
| UX-01 / Complete (frontend) | **Authentication UI and Onboarding Improvements.** Add client-side Landing/Login/Questionnaire links, shared username signup form and top-left Skip All. Retire browser-only account creation on these routes. | F/App.jsx, F/pages/Auth/{Login,PhoneVerification,Signup}, F/pages/Landing and their active CSS Modules | Inspected B/app.ts, auth placeholders and S. No backend edits. | T02 complete. Runs before T03. | Mounted React checks cover routing, validation, questionnaire handoff and OTP presentation with test callbacks. Responsive layout was inspected in CSS. Real account lookup, OTP and sessions await T05. Confirm username meaning/profile mapping and the optional questionnaire contract before persistence. |
| T03 / P0 / Small | Reproduce local integration from a clean checkout. Define expected origins, port/base URL, environment examples, runner and isolated MySQL setup. | frontend/vite.config.js, frontend/package.json, F/services/api.js | B/app.ts, B/server.ts, backend/.env.example, backend/prisma.config.ts | None | A fresh local environment boots both apps with documented commands. Allowed browser origin fetches landing and a disallowed origin is rejected. Health probes distinguish readiness and failure. |
| T04 / P0 / Medium | Establish request validation, shared failure conventions and test infrastructure. Preserve the active landing response and define response/error checks and fixture isolation. | F/services/api.js, frontend/package.json, frontend/.eslintrc.cjs | B/app.ts, B/routes/landing.routes.ts, B/test-db-connection.ts, backend/package.json | T03 | A repeatable command tests the three existing routes and frontend contract with seeded test data. Unknown route, bad JSON, null payload and DB failure produce controlled results. Existing lint debt is recorded and new regressions fail review. |
| T05 / P0 / Large | Implement server identity and policy primitives. Approve phone normalization, clinician provisioning, session transport and deployment topology. Add challenge lifecycle, transactional account creation, revocation and scoped authorization. | F/pages/Auth/PhoneVerification/PhoneVerification.jsx for UI contract | B/routes/auth.routes.ts, B/controllers/auth.controller.ts, B/services/auth.service.ts, B/middleware/auth.middleware.ts, B/utils/otp.ts, S | T04, Q1/Q2 | Login and signup establish only the verified role. Expired, invalid, reused and excessive OTP attempts fail. Duplicate/concurrent signup leaves one account. Logout revokes access and unauthorized roles are denied. |
| T06 / P0 / Medium | Replace browser demo identity. Use shared auth state, restoration and logout. Remove persisted answers from browser auth records and finish name styles and localized inputs. | F/App.jsx, F/context/AuthContext.jsx, F/services/{api,auth.service}.js, F/pages/Auth, both dashboard shells | B/routes/auth.routes.ts, B/middleware/auth.middleware.ts | T05 | Both roles navigate correctly, refresh restores verified identity, logout clears UI and server access, wrong-role navigation is rejected and Persian input works. Browser storage has no OTP/session secret or questionnaire answers. |
| T07 / P1 / Medium | Persist versioned optional onboarding. Align seeded question identities, required flags and skip semantics, then validate and save approved answers. | F/pages/Auth/Signup/Signup.jsx, F/pages/Auth/Login/Login.jsx | S, backend/prisma/seed.ts, B/services/auth.service.ts | T06, Q3 | Full, partial and skipped questionnaire paths preserve registration. Invalid answers fail validation. Duplicate submission is safe and answers stay restricted. |
| T08 / P1 / Medium | Connect profile reads and clinician relationship authorization. Define account/profile IDs and safe fields and expose permitted patient and clinician records for downstream workflows. | P/Profile, D/Profile, D/Patients, both dashboard shells | S, B/middleware/auth.middleware.ts, B/services | T06, Q4 | Each identity views its own authorized profile. An unrelated clinician cannot enumerate or read a patient record. Missing profile returns a controlled state. |
| T09 / P0 / Medium | Specify appointment time, status, availability, concurrency and ownership. Compare the readme rules with code and inspect migration/seed time assumptions. | F/pages/readme.md, P/Appointments, D/Appointments, both shells | S, backend/prisma/seed.ts, backend/prisma/migrations | T04, Q5 | Approved transition matrix and interval boundaries cover pending, confirmed, cancellations, completion and no-show. Test data represents clinic wall clock accurately. Reservation invariant and retry policy are documented. |
| T10 / P1 / Large | Connect first shared scheduling slice. Use real IDs and server availability, transactional reservation, clinician accept/decline and patient refresh. Wire calendar to the same reads. | P/Appointments, D/Appointments, D/CalendarView, D/DashboardOverview, both shells | S, B/routes, B/services, B/middleware | T08, T09 | A patient books and the assigned clinician sees and confirms the same ID. Refresh on both sides preserves state. Simultaneous overlapping requests cannot both reserve. Invalid transitions and unrelated users are rejected. |
| T11 / P1 / Medium | Connect sessions and reviews. Reuse scheduling transition policy. Validate meeting URLs and apply audience rules for links, notes and review moderation. | P/Sessions, D/Sessions, D/Patients | S (Appointment, SessionNote, Review), B/services | T02, T10, Q6 | Assigned clinician updates a meeting link and patient sees it only within approved scope. Private notes are withheld where required. Eligible patient submits a single review and moderation state persists. |
| T12 / P1 / Medium | Connect exercise assignment and patient progress, including valid updates and stable IDs. Keep progress summary metrics conditional on scope. | D/Exercises, P/Exercises, P/ProgressView | S (Exercise), B/services | T10, Q6 | A clinician assigns an exercise and the patient updates it after refresh. Clinician sees the same progress. Invalid updates and foreign patient IDs are rejected. |
| T13 / P2 / Medium | Connect medication with permitted patient/clinician details. Use Medication’s doctor and patient foreign keys and validate prescription fields. | D/Patients, P/Profile | S (Medication), B/services | T11, Q6 | Authorized clinician adds or updates an allowed medication. Patient sees durable approved details and other users cannot retrieve them. |
| T14 / P2 / Large | Connect notifications and overview counts. Persist read/read-all operations, avoid duplicate event creation and scope reminders separately from two-way messaging. | P/Notifications, P/NotificationDropdown, D equivalents, both overviews | S (Notification), B/services | T10, Q7 for messaging/delivery only | Booking transition produces an authorized notification. Read state and derived counts survive refresh. An unrelated user cannot mark it read. If messaging is approved, only authorized participants can send and read a thread. |
| T15 / P2 / Large | Connect financial history and clinician accounting. Define currency, authority, transaction transitions and patient visibility. Connect payment providers only if approved. | D/FinancialView, F/pages/PatientDashboard | S (Transaction and Appointment), B/services | T10, Q8 | Authorized users see reconciled scoped totals and patient history. Repeat authorization or callback cannot double count. Refunds or manual corrections reflect agreed states. |
| T16 / P2 / Medium | Persist approved profile edits and settings. Map nested patient controls and doctor switches to explicit UserSettings fields. | P/{Profile,Settings}, D/{Profile,Settings} | S (Patient, Doctor, UserSettings), B/services | T08, Q4/Q7 | Editing a supported field or preference persists across refresh. A failed update preserves previous values. Role-restricted fields are rejected server-side. |
| T17 / P2 / Medium | Complete public content consumption. Use landing doctor/clinic fields, wire available audio and define missing media and schedule behavior. | F/pages/Landing/Landing.jsx, F/services/landing.service.js | B/services/landing.service.ts, S | T01, T04, Q9 | Seeded doctors, clinics, workshops and podcasts render with empty fallbacks. A valid audio item plays, unavailable items have clear feedback and private fields are absent. |
| T18 / P2 / Large | Add workshop registration only if included in the release. Define signup eligibility, data retention, atomic capacity and cancellation. | F/pages/Landing/Landing.jsx | S (Workshop), B/services | T04, Q9. T06 if registration requires an account. T10 if the approved workflow shares scheduling operations. | Last-seat concurrency permits at most the approved capacity. Cancel/retry behavior holds and a visitor gets a clear outcome. |
| T19 / P1 / Large | Stabilize and verify release. Automate approved E2E, DB consistency, migrations, clean builds, authorized access and production readiness. | frontend/package.json, F/services, audited pages | backend/package.json, backend/prisma, B/app.ts, B/server.ts | T07, T11–T17 and approved T18 scope, Q10 | Approved release workflows pass against isolated test DB. Production-like configuration passes smoke and rollback/restore rehearsal. Release contains zero active clinical fixture fallbacks. |
| T20 / P3 / Medium | Remove dead fixture paths and imports, address package ownership and measure bundle/query improvements. | F/App.jsx, F/pages/Landing/Landing.jsx, frontend/package.json, root package.json | backend/seed.js, B/services/landing.service.ts | T19 | Measured build and supported installs are reproducible. Removed code has no active consumers. Any performance changes preserve contracts and authorization coverage. |

Release-critical blockers are T01–T06 and T09 for the relevant workflows. Provider selection, open product boundaries and cleanup have specific consumers and should not delay independent work. Scheduling can ship with approved minimal availability rules without requiring a full clinician availability editor.

## 9. Ordered Implementation Phases

| Phase | Objective and tasks | Prerequisites | Exit criteria and downstream gate |
| --- | --- | --- | --- |
| A. Baseline | T01, T02, UX-01, then T03–T04. Restore usable entry points and prove the local HTTP/test path. | Current checkout and an isolated test environment. | Landing, patient Sessions, auth navigation/onboarding and health checks verified. New HTTP features depend on the base contract and harness. |
| B. Identity and policy | T05–T08. Authenticate both roles, persist optional onboarding and establish protected profile reads. | T04, Q1–Q4 for their respective tasks. | Refresh, logout and negative authorization checks pass. Do not expose clinical data or booking writes before identity and ownership are enforceable. |
| C. Shared booking | T09–T10. Resolve scheduling and deliver a patient-to-clinician vertical slice. | T09 may start after T04. Implementation requires T08, approved scheduling and isolated concurrency tests. | One durable appointment moves across both dashboards. Do not implement dependent session/notification/payment state mutations against fixture contracts. |
| D. Clinical and secondary workflows | T11–T16 and optional T18. Connect outcomes by dependency, including profile/settings when T08 passes. | Shared booking for appointment-related work and approved field policies. | Each approved feature persists state and passes role/ownership tests. Feature-specific decisions gate messaging, payment and workshop registration. |
| E. Public content | T17 can start after T01/T04 in parallel with B–D. | Approved fields and media expectations. | Public content renders with verified fallback and hides private projections. |
| F. Release verification and follow-up | T19, then T20. Rehearse migration/backup and exercise approved workflows. | All in-scope integration checks and Q10. | Deployment and regression gates pass. Schedule broad cleanup after the verified release baseline. |

## 10. Testing and Verification Strategy

The repository has ESLint, Vite build, TypeScript checks and a manual connection probe. Select unit/API/component/E2E tooling as part of T04. Use current dependencies for baseline checks and an isolated, resettable seeded MySQL test database for relational, transaction and concurrency tests. Keep tests independent with deterministic clocks and identities. Make successful and faulted JSON, auth, forbidden ownership, malformed inputs, conflict/retry and absent-data cases part of the HTTP suite. Run component tests with controlled responses and browser tests with real backend and DB. Apply migrations to an empty test schema and an upgrade copy, validate relational constraints and compare states before/after failing operations.

| Feature and task | Acceptance scenario and evidence |
| --- | --- |
| Landing and probes, T01/T03/T04/T17 | Browser loads workshop/podcast data from configured API and renders empty/null fallbacks. Inject landing failure and verify loading terminates. Verify both probe conditions and disallowed-origin behavior. Test playback only with approved media. |
| Auth and signup, T05–T07 | Register from an unknown number with full/partial/skipped questionnaire, complete OTP, refresh and log out. Check durable user/profile creation, one active verification outcome under retries, wrong-role denial, expired session and no sensitive storage. Test Persian digit and RTL behavior in the UI. |
| Profiles, records and settings, T08/T16 | Clinician reads an assigned record, a second clinician is denied, and approved profile/settings changes survive reload. API tests exercise unauthorized fields and malformed IDs. |
| Booking, calendar and availability, T09/T10 | With two independent browser identities, create a booking, confirm or decline it and refresh both roles. Compare appointment row and calendar. Test overlapping concurrent requests, exact cutoff times, slot duration and timezone boundaries. |
| Sessions and review, T02/T11 | A confirmed session displays without throwing, links appear to approved participants, a clinician note is protected, and an eligible patient submits one review. Test retries and invalid links. |
| Exercises, progress and medication, T12/T13 | Clinician assigns exercise and adds permitted medication. Patient sees both, records progress and clinician sees the new state. Verify row ownership, bounds, no unsafe patient writes and approved aggregate metrics. |
| Notifications and messaging, T14 | Booking state change produces a notification, then read state persists through refresh and count updates. Verify no duplicate on retry. If approved, a valid message reaches its recipient and remains private from a third identity. |
| Finance and workshops, T15/T18 | Reconcile an authorized finance update, duplicate attempt and refund/correction against ledger and chart. If registration is approved, two visitors compete for the last slot and capacity remains correct. |
| Release, T19/T20 | Confirm production build, frontend lint baseline disposition, backend build/typecheck and Prisma validate. Run full auth and cross-role scheduling workflow on production-like origins. Rehearse backup/restore and inspect logs for private data. |

Unit coverage targets digit normalization, timezone conversion, transition/cancellation boundaries, money and derived counts. API coverage targets validation, session enforcement, role/ownership, JSON contracts, limits and failure rollback. Component coverage targets loading/error/empty/success, disabled duplicate submissions, accessible RTL input and refresh behavior. Capture failing commands and reproducible scenarios at their task. Keep the current lint baseline visible until it is resolved.

## 11. Open Questions and Required Decisions

| ID | Decision and impact | Options and recommendation | User confirmation |
| --- | --- | --- | --- |
| Q1 | Session and hosting topology determines cookie/CORS/CSRF requirements. | Same-origin app/API or cross-origin hosting. Prefer same-origin deployment with a revocable HttpOnly session cookie, and explicitly test local cross-origin development. | Yes, confirm topology before T05. |
| Q2 | Phone format, clinician enrollment and OTP delivery determine identity and account policy. | Canonical country-code format versus local digits, clinician invitation/admin creation versus self-service, and approved SMS provider. Prefer canonical storage, controlled clinician provisioning and approved provider with development-only delivery. | Yes, confirm market, clinician provisioning and production provider scope. |
| Q3 | Optional onboarding and required question flags conflict. Answers need retention and access rules. | Optional versioned onboarding, or mandatory clinical intake at a separate step. Prefer optional onboarding with skip preserved and explicit restricted storage. | Yes, confirm question authority, viewers, retention and collection timing. |
| Q4 | Clinic relationships and editable profile fields are undefined. | Appointment-scoped relationship or longer-lived explicit assignment. Prefer scoped access for the initial slice and explicit relationships if longitudinal treatment is required. | Yes, confirm patient enrollment, assignment and writable fields. |
| Q5 | Booking time, windows, schedule authority and conflicts drive server rules. | Fixed clinic availability versus editable recurring availability, calendar timezone and fixed versus flexible transitions. Prefer one clinic timezone with normalized stored instants and a transactional overlap invariant. | Yes, approve timezone, minimum lead time, capacity, transitions, rescheduling and 24/48-hour policy. |
| Q6 | Visibility of links, session notes, exercise history, medication and reviews affects privacy and semantics. | Explicit field/action permissions with private default, or broader sharing by policy. Prefer private clinician notes, time-scoped participant links and explicit review moderation. | Yes, confirm each audience, author and moderation responsibility. |
| Q7 | “Messages” currently represents notifications. Settings offer channels without delivery infrastructure. | In-app notifications only, external reminders, or full messaging. Prefer durable in-app notifications first. | Yes for messaging, external channels, preferences and retention. |
| Q8 | A local paid flag leaves currency and financial authority unclear. | Manual recorded transactions or external processor, with agreed refund and reconciliation rules. Prefer authorized read-only history first, then approved mutation workflow. | Yes, confirm currency, units, visibility and payment scope. |
| Q9 | Public clinicians, clinics, podcasts and workshops lack completed action requirements. | Listings only, media actions or registration with cancellation/payment. Prefer approved public projections and valid audio before adding registration. | Yes for registration, payment/capacity rules and public content policy. |
| Q10 | Production operations and required release scope remain unknown. | Select hosting, isolated test environment, backup/restore, monitoring and staged deployment plan. Prefer an integration staging environment and verifiable rollback procedure. | Yes for hosting, operational ownership and release gates. |

## 12. Definition of Done

- The task has an approved contract where required, evidence from the normal UI/API entry point and the acceptance checks listed in the backlog.
- The accepted feature shows meaningful loading, empty, failure and success states. Persian formatting and role-specific navigation are checked where applicable.
- Server-side validation and role/ownership tests cover allowed and rejected actions. Private data stays within approved projections and storage boundaries.
- Normal, duplicate, concurrent and failed writes preserve DB integrity where relevant. Any schema change has migration, upgrade/verification and recovery instructions.
- Build, lint, type, schema and appropriate automated tests are recorded. Existing lint failures have an explicit disposition and the change introduces no new violations.
- Production-bound flows no longer rely on demo identity or fixtures. Update AGENTS.md for architecture changes and mark roadmap progress only with evidence. Record any unverified environment, provider or product assumption.
