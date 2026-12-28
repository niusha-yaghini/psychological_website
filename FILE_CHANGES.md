# File transfer inventory • 2026-12-28

Baseline is the supplied ZIP tree, with 198 source, asset and documentation files. Compared by SHA-256 of the actual bytes. There are **74 modified and 50 new files** including this inventory. No deletions or renames. All five existing migration scripts are unchanged. The six new SQL files, both environment templates and all lockfile changes are listed below.

## Transfer to the original repository

1. Preserve an independent backup of the destination and use a clean working branch. Extract Ravankook-transfer-20261228-v3.zip into a new folder **outside** the repository. This is a changes-only package. Keep the existing repository, history, unchanged assets and local configuration.
2. Use Before for an untouched original and PreviousTransfer for a destination at v2. The latter was reconstructed from the original hashes and the verified v2 manifest. The cumulative archive includes all 124 files. There are 56 differences from v2, comprising 40 modifications and 16 additions. A blank baseline hash indicates a new path. Verify each extracted file against After in transfer-hashes.csv. Check each destination against the appropriate baseline or an already-applied After hash. Preserve and manually reconcile any other content, including unexpected line endings. Never overwrite the entire tree.
3. Copy only reviewed files from changes/ to their relative paths. Keep transfer-hashes.csv and the ZIP out of the repository. No environment secrets, private data, SQL dumps, dependencies, generated clients, test logs, build outputs or Git files are included. The SQL entries are Prisma migrations. Review them separately from application changes.
4. Follow [README](README.md) for both clean installs, private configuration, client generation and checks against a new isolated test server. Compare the final source diff with this inventory before committing on the original computer. The production demo flag must stay off.
5. Verify the destination migration history, rehearse backup and restore and follow [release gates](RELEASE_READINESS.md) before considering an existing database upgrade. Never reset or seed an existing target during transfer. No deployment or Git operation was performed here.

## Files relative to the project root

| Change | Path | Reason |
|---|---|---|
| Modified | `.gitignore` | Exclude private inputs, database dumps, browser artifacts and transfer bundles. |
| Modified | `AGENTS.md` | Record verified architecture, toolchain, test boundaries and current run instructions. |
| Added | `ARCHITECTURE.md` | Document module boundaries, decisions, free clinician access and future policy separation. |
| Modified | `backend/.env.example` | Document database, shadow, provider, origin, proxy and development options. |
| Modified | `backend/package-lock.json` | Lock updated backend dependencies and overrides. |
| Modified | `backend/package.json` | Replace placeholder test command, add checks and dependency overrides. |
| Added | `backend/prisma/migrations/20261228000000_identity_checkout/migration.sql` | Add challenges, sessions, checkout orders and submitted questionnaire version. |
| Added | `backend/prisma/migrations/20261228010000_checkout_holds/migration.sql` | Add participant, interval, hold, provider and reconciliation tracking with indexes. |
| Added | `backend/prisma/migrations/20261228020000_role_and_medication/migration.sql` | Bind issued role and persist completed medication courses. |
| Added | `backend/prisma/migrations/20261228030000_clinic_workflows/migration.sql` | Add closure dates, link notice marker, closed-by-default workshop switch and scoped registration table. |
| Added | `backend/prisma/migrations/20261228040000_reminders_and_decisions/migration.sql` | Add optional answer agreement, review decisions, reminder times and scheduler indexes. |
| Added | `backend/prisma/migrations/20261228050000_request_windows/migration.sql` | Add shared expiring windows and an index for patient checkout history. |
| Modified | `backend/prisma/schema.prisma` | Model all six additions and relationships, including RequestWindow and checkout history. |
| Modified | `backend/src/app.ts` | Mount verified routes and apply origin, request, error and cache controls. |
| Modified | `backend/src/config/prisma.ts` | Update database adapter configuration and connection handling. |
| Added | `backend/src/config/runtime.ts` | Validate runtime settings and reject unsafe production combinations. |
| Added | `backend/src/integrations/provider.ts` | Centralize outbound HTTPS provider requests, failure mapping and timeout. |
| Modified | `backend/src/middleware/auth.middleware.ts` | Authenticate sessions, check identity and use shared operation budgets. |
| Added | `backend/src/middleware/errors.ts` | Centralize sanitized JSON errors and correlation. |
| Added | `backend/src/moderate-review.ts` | Add target-checked operator CLI for private review disposition. |
| Added | `backend/src/provision-clinician.ts` | Provide operator-only clinician setup with explicit target confirmation. |
| Modified | `backend/src/routes/auth.routes.ts` | Add identity, revocation, workspace, availability, workshop and checkout endpoints. |
| Modified | `backend/src/routes/landing.routes.ts` | Route public failures through common error handling. |
| Modified | `backend/src/server.ts` | Manage startup, required schema checks, worker lifecycle and shutdown. |
| Modified | `backend/src/services/appointmentFollowups.service.ts` | Schedule patient and clinician reminders with persisted markers under row locks. |
| Modified | `backend/src/services/auth.service.ts` | Implement OTP verification, patient creation, answer persistence and session lifecycle. |
| Added | `backend/src/services/booking.service.ts` | Extract shared scheduling, pricing, locks and atomic booking writes. |
| Added | `backend/src/services/checkout.service.ts` | Manage holds, creator-only initiation, settlement, receipt conflicts, backoff and notices. |
| Modified | `backend/src/services/demoWorkspace.service.ts` | Keep legacy selector lookup and facade for shared projections, commands and contracts. |
| Modified | `backend/src/services/landing.service.ts` | Refresh public dates and restrict production doctor listing to eligible verified accounts. |
| Added | `backend/src/services/maintenance.ts` | Expire challenges and sessions and poll unsettled orders. |
| Added | `backend/src/services/provision.service.ts` | Create new clinician identities and profiles transactionally. |
| Added | `backend/src/services/readiness.ts` | Check schema and reject identifiable demo and sandbox records on production startup. |
| Added | `backend/src/services/requestLimit.ts` | Use expiring HMAC keyed IP and operation counters shared through MySQL. |
| Added | `backend/src/services/reviews.service.ts` | Serialize review decisions, record operator and notify the patient. |
| Added | `backend/src/services/workshop.service.ts` | Validate time, free enrollment, cancellation and final-seat capacity in a transaction. |
| Added | `backend/src/services/workspace/commands.ts` | Extract scoped commands and strengthen validation, note ownership and partial edits. |
| Added | `backend/src/services/workspace/contract.ts` | Define shared actor, validation, date, link and ownership rules. |
| Added | `backend/src/services/workspace/read.ts` | Extract role projections, reduce sensitive fields and reuse calendar data. |
| Modified | `backend/src/test-db-connection.ts` | Return a failing exit status and avoid logging connection details. |
| Modified | `backend/src/utils/otp.ts` | Generate, protect and deliver short-lived codes with environment-specific adapters. |
| Modified | `backend/tests/bookingAvailability.integration.ts` | Use the isolated test configuration for booking checks. |
| Modified | `backend/tests/data01.integration.ts` | Run legacy workflows with the new schema and isolated test settings. |
| Added | `backend/tests/identity.integration.ts` | Cover identity, consent, clinical access, cross-process limits, same-patient note isolation and payment races. |
| Added | `backend/tests/rehearsal.mjs` | Exercise synthetic dump, restore, HTTPS and concurrency on fresh independent servers. |
| Added | `backend/tests/runtime.test.ts` | Test startup guards, failure handling and the delivery contract. |
| Added | `backend/tests/source-review.mjs` | Index literal source imports, cycles, oversized modules and JSX control bindings. |
| Added | `backend/tests/verify.mjs` | Run combined checks, production bundle isolation scan and browser tests. |
| Modified | `backend/tsconfig.json` | Check unused application variables and parameters and prevent emit on error. |
| Added | `CHANGELOG.md` | Summarize feature, configuration, dependency and compatibility changes. |
| Modified | `chatgpt.md` | Record current decisions and corrections to historical Persian notes. |
| Modified | `DEVELOPMENT_ROADMAP.md` | Reconcile the earlier plan with verified progress and remaining gates. |
| Added | `FILE_CHANGES.md` | Inventory this transfer and describe conflict handling. |
| Added | `FINAL_PROJECT_AUDIT.md` | Reconcile features, verification, defects, debt, decisions and release blocks. |
| Added | `frontend/.env.example` | Document public API base and explicit development demo flag. |
| Modified | `frontend/index.html` | Set Persian language, RTL, clinic icon and title. |
| Modified | `frontend/package-lock.json` | Lock the standalone frontend toolchain and dependencies. |
| Modified | `frontend/package.json` | Declare directly imported packages, update Vite and add test tooling. |
| Modified | `frontend/README.md` | Direct frontend developers to current installation and testing instructions. |
| Modified | `frontend/src/App.jsx` | Wire identity restoration, protected navigation and error recovery. |
| Added | `frontend/src/components/DialogOverlay.jsx` | Centralize modal keyboard handling and focus restoration. |
| Added | `frontend/src/components/Feedback.jsx` | Provide nonblocking accessible dashboard feedback. |
| Added | `frontend/src/components/Feedback.module.css` | Style responsive status messages. |
| Added | `frontend/src/components/notify.js` | Deliver UI notifications without blocking browser alerts. |
| Added | `frontend/src/components/SessionControls.jsx` | Show session expiry and revoke other sessions. |
| Added | `frontend/src/components/SessionControls.module.css` | Style session status and actions. |
| Modified | `frontend/src/demo/bookingAvailability.js` | Block visible holds and full-day schedule closures. |
| Modified | `frontend/src/demo/DemoWorkspace.jsx` | Restore sessions, avoid clinical loading on public pages, refresh on visibility and bind logout. |
| Modified | `frontend/src/demo/propTypes.js` | Validate closed days and patient medication history in DTOs. |
| Modified | `frontend/src/demo/workspace.service.js` | Select session or demo API and handle checkout results. |
| Modified | `frontend/src/demo/workspaceCommands.js` | Update scoped command mapping and appointment time handling. |
| Modified | `frontend/src/pages/Auth/Login/Login.module.css` | Adjust shared login and verification presentation. |
| Modified | `frontend/src/pages/Auth/PhoneVerification/PhoneVerification.jsx` | Integrate verification, optional answer-storage choice and retry feedback. |
| Modified | `frontend/src/pages/Auth/Signup/Signup.jsx` | Connect optional signup, explain answer storage and preserve skip logic. |
| Modified | `frontend/src/pages/DrDashboard/components/Appointments/Appointments.jsx` | Use shared status messages after confirmed changes. |
| Modified | `frontend/src/pages/DrDashboard/components/CalendarView/CalendarView.jsx` | Correct clinician calendar layout and component validation. |
| Modified | `frontend/src/pages/DrDashboard/components/DashboardOverview/DashboardOverview.jsx` | Wire overview session actions by time, meeting link and status. |
| Modified | `frontend/src/pages/DrDashboard/components/Exercises/Exercises.jsx` | Validate clinician exercise component inputs and clean up lint issues. |
| Modified | `frontend/src/pages/DrDashboard/components/FinancialView/FinancialView.jsx` | Update paid service reporting and small-screen behavior. |
| Modified | `frontend/src/pages/DrDashboard/components/NotificationDropdown/NotificationDropdown.jsx` | Correct clinician notification component validation. |
| Modified | `frontend/src/pages/DrDashboard/components/Notifications/Notifications.jsx` | Align clinician notice list and read operations with scoped updates. |
| Modified | `frontend/src/pages/DrDashboard/components/Patients/PatientsList.jsx` | Add medication status actions, feedback, modal handling and patient-list validation. |
| Modified | `frontend/src/pages/DrDashboard/components/Profile/DoctorProfile.jsx` | Connect clinician profile and bio edits. |
| Modified | `frontend/src/pages/DrDashboard/components/Sessions/Sessions.jsx` | Correct clinician session controls, including cancellation and meeting access. |
| Modified | `frontend/src/pages/DrDashboard/components/Settings/DoctorSettings.jsx` | Handle stored defaults, settings, recurring hours and closed dates. |
| Modified | `frontend/src/pages/DrDashboard/components/Settings/DoctorSettings.module.css` | Style clinician settings and schedule controls. |
| Modified | `frontend/src/pages/DrDashboard/components/Sidebar/Sidebar.jsx` | Clean up clinician navigation component validation. |
| Modified | `frontend/src/pages/DrDashboard/components/Sidebar/Sidebar.module.css` | Adjust sidebar layout for smaller screens. |
| Modified | `frontend/src/pages/DrDashboard/DrDashboard.jsx` | Wire clinician commands, session behavior and lazy financial loading. |
| Modified | `frontend/src/pages/DrDashboard/DrDashboard.module.css` | Constrain clinician workspace layout on narrow screens. |
| Modified | `frontend/src/pages/Landing/Landing.jsx` | Add retry, responsive navigation, playback, authenticated free workshop registration and cancellation. |
| Modified | `frontend/src/pages/Landing/Landing.module.css` | Fix public page overflow and style updated controls. |
| Modified | `frontend/src/pages/PatientDashboard/components/Appointments/Appointments.jsx` | Update appointment selection, payment handling and responsive layout. |
| Modified | `frontend/src/pages/PatientDashboard/components/DashboardOverview/DashboardOverview.jsx` | Use patient-specific data in the overview. |
| Modified | `frontend/src/pages/PatientDashboard/components/Exercises/Exercises.jsx` | Wire progress report and explain existing visibility without sending a report. |
| Modified | `frontend/src/pages/PatientDashboard/components/NotificationDropdown/NotificationDropdown.jsx` | Correct patient notification component validation. |
| Modified | `frontend/src/pages/PatientDashboard/components/Notifications/Notifications.jsx` | Support scoped notice read actions and component checks. |
| Modified | `frontend/src/pages/PatientDashboard/components/Profile/PatientProfile.jsx` | Update profile validation and display private medication history. |
| Modified | `frontend/src/pages/PatientDashboard/components/ProgressView/ProgressView.jsx` | Display scoped appointment and exercise progress without simulated health outcomes. |
| Modified | `frontend/src/pages/PatientDashboard/components/Sessions/Sessions.jsx` | Align patient session behavior with the scoped projection. |
| Modified | `frontend/src/pages/PatientDashboard/components/Settings/PatientSettings.jsx` | Support session reminders, read-state filtering and settings persistence. |
| Modified | `frontend/src/pages/PatientDashboard/components/Sidebar/Sidebar.jsx` | Clean up patient navigation component validation. |
| Modified | `frontend/src/pages/PatientDashboard/components/Sidebar/Sidebar.module.css` | Adjust patient sidebar layout. |
| Modified | `frontend/src/pages/PatientDashboard/PatientDashboard.jsx` | Connect patient workspace actions, dates and checkout feedback. |
| Modified | `frontend/src/pages/PatientDashboard/PatientDashboard.module.css` | Constrain patient workspace layout on narrow screens. |
| Modified | `frontend/src/pages/readme.md` | Record current booking behavior alongside historical design notes. |
| Modified | `frontend/src/services/api.js` | Handle JSON failures and credentials, enforce same-origin production requests. |
| Modified | `frontend/src/services/auth.service.js` | Provide session, OTP and account-bound request functions. |
| Modified | `frontend/src/services/landing.service.js` | Handle public asset paths and validate landing data. |
| Added | `frontend/src/utils/digits.js` | Share Persian, Arabic and Latin digit handling across both dashboards. |
| Added | `frontend/tests/api.test.js` | Test fetch failures, booking rules, clock boundaries and selector behavior. |
| Added | `frontend/tests/browser.mjs` | Exercise both roles, profiles and progress controls with optional screenshots and diagnostics. |
| Added | `frontend/tests/digits.test.js` | Exercise localized numerals, null inputs and zero. |
| Modified | `frontend/vite.config.js` | Enforce the matching development port and configure preview. |
| Added | `IMPLEMENTATION_PROGRESS.md` | Map milestones to test results, dependencies and outstanding decisions. |
| Modified | `package-lock.json` | Refresh parent dependency resolution for compatibility. |
| Modified | `package.json` | Remove unused parent Axios dependency, retain compatibility packages. |
| Added | `PROJECT_AUDIT.md` | Record source baseline, failures and priorities. |
| Added | `README.md` | Provide setup, API, isolation, migration and test instructions. |
| Added | `RELEASE_READINESS.md` | Describe deployment gates, configuration, recovery and provider contracts. |
| Added | `SCALABILITY_PLAN.md` | Record measured resource use, latency, database work, costs and scaling triggers. |
| Added | `SECURITY_AUDIT.md` | Record risk review, endpoint evidence, mitigations and unresolved privacy decisions. |
| Added | `TEST_REPORT.md` | Record successful checks, corrected failures and untested scope. |
| Added | `UI_CONTROLS.md` | Index source locations, captions, bindings and availability for 290 JSX control sites. |
