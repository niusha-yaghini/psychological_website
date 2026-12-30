# Ravankook

See [README.md](README.md) for [local training accounts](README.md#local-clinic), setup, [verification](README.md#repeatable-checks) and [release requirements](README.md#release-status). Keep test data synthetic. Never seed or reset the primary database. Preserve existing backups and Git tags.

## Project structure

- React and Vite live in `frontend/`. Keep RTL navigation, Persian digits, Jalali dates and keyboard support. Shared layout and notification components live in `frontend/src/components/Dashboard/`. Keep role-specific actions in the patient and clinician pages.
- Express and TypeScript live in `backend/src/`. Use the services under `services/workspace/` for scoped projections and commands. The database schema and migrations live under `backend/prisma/`. See [seed ownership](backend/prisma/SEED_OWNERSHIP_README.md).
- Use the existing HTTP service and server sessions. Do not import seed data into frontend bundles or use it as an API fallback.

## Access and privacy

- Require an active verified license for clinical access. Keep evidence private. Keep clinical histories and clinician notes out of public and ordinary admin responses. The training-file endpoint requires a reauthenticated administrator, a local development or isolated test database, matching SeedRecord ownership and an audit event.
- Keep admin and user sessions separate. Check origin, account, role and ownership. Only the opted-in local clinic may use a fixed OTP and the LOCAL_ADMIN_LOGIN hint. Preserve production startup guards.
- Keep signup questions optional. Save answers only with explicit consent and a matching questionnaire version.

## Appointment and payment rules

Appointment is the only source of doctor–patient relationships. Completed and cancelled appointments also establish the relationship. Patients see their own appointments and profile. Clinicians see their own appointments and the patients related through them. Private session notes stay in the clinician projection. Reviews are limited to one per completed appointment and are submitted by its patient. Notification updates are scoped to the recipient. Public routes expose separate public projections.

- Check booking ownership, working hours, closures, temporary holds, lead time and overlaps on the server. Use checkout idempotency and server-confirmed payment. Send late or reused provider references to review. See [appointment UI notes](frontend/src/pages/readme.md).

- The operational states are `CONFIRMED`, `NO_SHOW`, `CANCELLED` and `COMPLETED`. The owning clinician can cancel a future confirmed appointment or explicitly complete it at or after the scheduled end. Patients can cancel only their own confirmed appointment with strictly more than 24 hours remaining. Ending a session never completes it automatically.
- At the scheduled end, the clinician receives a reminder to record the outcome and the appointment remains confirmed. One hour after the end, an unresolved confirmed appointment becomes `NO_SHOW` and the clinician receives a second notice. The owning clinician can resolve it to `COMPLETED` or `CANCELLED` at any later time. The original schedule, no-show event time, actual resolution time and acting clinician are retained. Cancelled and completed states are terminal. Payment state is independent and cancellation never triggers a refund.
- Historical dispositions remain visible through `legacyStatus`. Scheduling thresholds compare Tehran civil time with Gregorian wall-time fields encoded in UTC-shaped values. Event and resolution timestamps are actual instants.

## Appointment follow-up worker

The backend entry point starts the worker when the server begins listening. `APPOINTMENT_FOLLOWUP_INTERVAL_MS` defaults to 30000. Set it to 0 to disable the scheduler. The worker runs an initial scan, processes up to 50 due IDs in a batch and drains healthy backlogs before resuming the regular polling interval. Pending work comes from indexed MySQL queries and survives restarts.

Record read state and reminders on the server. Avoid duplicate client reminders. Keep meeting links restricted to authorized users and scheduled windows.

## Coding Conventions and Development Guidelines

- Keep page shells and their section components in their feature directories. Use PascalCase component names, camelCase functions and adjacent CSS Modules. Check selectors, Persian text, RTL direction, keyboard input and responsive layouts during auth changes.
- Use the frontend service layer for HTTP calls. Keep backend request handling at the route/controller boundary and domain logic in services. Use explicit response fields for public and clinical DTOs.
- Validate request bodies, IDs and state transitions server-side before database writes. Keep client validation for feedback. Use Prisma transactions/constraints where multiple writes or concurrent booking can affect consistency.
- Keep JSON response conventions consistent across routes. Present recoverable errors and empty/loading states in the UI. Keep secrets and clinical content out of browser storage, public payloads and logs.
- When changing integration behavior, verify response contracts, negative authorization cases and persistence, in addition to lint/build/type checks.

Use the isolated verification suite after integration changes. Record the checks performed and any limitations. Keep secrets, logs, generated clients and synthetic screenshots out of transfers.
