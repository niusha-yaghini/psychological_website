# Ravankook architecture

## Current offline revision • 2026-12-28

The [current trust boundaries and endpoint guide](THREE_ROLES.md) supersede the older clinician bootstrap model. Express resolves role and ownership on each protected call. Professional state, session identity, public visibility, booking eligibility and commercial pricing are independent. Management uses separate cookie authentication, transactional operations, explicit projections and MySQL audit events. Evidence uses server-side authenticated encryption. Process counters are supplemental to persistent MySQL state. No new distributed infrastructure.

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

Reviewed 2026-12-28. Persian RTL clinic application, pre-launch. The release decision and change inventory are in [FINAL_PROJECT_AUDIT](FINAL_PROJECT_AUDIT.md). Use [README](README.md) for commands and [RELEASE_READINESS](RELEASE_READINESS.md) for change control.

## Runtime and boundaries

One React 18 SPA, one Express 5 application compiled from strict NodeNext TypeScript, one MySQL schema through Prisma 7 and the MariaDB adapter. No shared cache, message bus, independent worker deployment or application file store. Keep this modular monolith while scheduling, clinical activity and settlement rely on the same transactions. The candidate runs on IPv4 loopback behind a local HTTPS reverse proxy. Only serve the matching frontend build and route its same-origin /api to the backend. Production builds ignore absolute development API targets.

| Area | Implementation and contract |
|---|---|
| Navigation | frontend/src/App.jsx supplies public, onboarding, fallback and role routes, Suspense and a screen recovery boundary. The existing demo/DemoWorkspace.jsx path hosts both identity modes. It holds the current account, write queue and last successful projection. Restoration requests identity before dashboard data. Public navigation does not need a clinical fetch. Polling runs while a dashboard is visible and refreshes on visibility change. |
| Browser services | services/api.js handles credentials, JSON, timeouts and aborts. services/auth.service.js sends X-Account for authenticated actions, including logout. demo/workspace.service.js and workspaceCommands.js translate edits into bounded domain commands. Development selectors require both separate build and runtime opt-ins. The cookie is never read in JS. Only local selector mode uses tab storage. |
| Presentation | Landing, Auth, PatientDashboard and DrDashboard own JSX and adjacent CSS Modules. The role shells derive navigation and views from server data. Finance is lazy. utils/digits.js normalizes Persian, Arabic and Latin numerals. Clinic date helpers own wall-time comparison. Do not add local clinical fixtures. |
| HTTP | backend/src/app.ts mounts public projections and one identity router. Helmet, configured credentialed CORS, exact origin checks, no-store, per-request IDs and a JSON error boundary run at this edge. auth.routes.ts checks JSON writes, invokes services and manages cookies. auth.middleware.ts resolves the session and current account. |
| Public and workshops | landing.service.ts limits public fields, filters production clinicians and evaluates dates. Onboarding serves active question definitions. workshop.service.ts locks the workshop, enforces patient ownership, open/free/capacity/time rules and updates count, unique registration and notice together. |
| Identity | auth.service.ts owns phone canonicalization, challenge/resend, verification, session rotation and registration with optional versioned answers. requestLimit.ts serializes short-lived HMAC-keyed windows in MySQL. utils/otp.ts handles digests and delivery. provision.service.ts is an offline operator path for new eligible doctors. There is no online privilege promotion. |
| Workspace | services/workspace/contract.ts centralizes owner predicates, input checks, dates and error contracts. read.ts projects doctor or patient data explicitly. commands.ts applies role-scoped mutations inside serializable transactions, with at most two retries of database conflicts. Legacy demoWorkspace.service.ts resolves local selectors and re-exports the shared API for compatibility. The legacy DemoRequestError name is internal. |
| Booking | booking.service.ts owns participant locks, credentials, schedule, closure, lead time, overlap and pricing. checkout.service.ts owns the durable hold, gateway response, settlement, unique receipt and reconciliation. The browser cannot supply a verified paid state. No remote request runs inside a booking transaction. |
| Clinical | Session notes and reviews belong to appointments. Clinician-specific patient notes remain in legacy profile JSON under a doctor key. Exercises require an assigned clinician. Medication changes validate the clinician and linked patient. Patients see their medication history without prescriber-only notes. Review decisions run through a restricted operator command. |
| Notifications | appointmentNotifications.service.ts builds persisted appointment messages. appointmentFollowups.service.ts handles reminders, missing links, outcome and no-show notices. Patient and clinician message tabs show notifications. There is no conversation store or private chat transport. |
| Operations | server.ts validates environment, connects and checks schema and production data before listening. services/maintenance.ts expires challenges, sessions and request windows and invokes reconciliation. integrations/provider.ts centralizes outbound HTTPS with bearer credentials, a deadline and refused redirects. No provider was contacted during this audit. |

## Identity and data ownership

The server derives role and profile ID on each authenticated request from an unexpired session and active, verified, non-demo identity with a matching issued role. The browser cannot grant permission by editing an account header. It can invalidate a stale request. A phone identifies an account, the nonunique signup name is saved as Patient.fullName, and editing contact data does not change the login credential. An eight-hour opaque cookie has only its digest stored in MySQL. Reusing a challenge fails. A valid optional answer set, version and affirmative storage choice commit with patient registration. The unsent draft lives only in React memory.

Appointment is the source of the doctor-patient relationship, including historical and cancelled records under the existing contract. This has material privacy implications requiring a decision before any real use. A patient projection excludes clinician notes and receipt data. The doctor's linked-patient profile may include contact and emergency information. Patient exercise progress is already in the assigning clinician's scoped data. A separate report is never sent by the exercise control.

## Transaction and clock rules

1. Lock Doctor then Patient before quoting a one-to-three hour appointment. Evaluate active verification, working hours, closures, one-hour lead time, overlapping confirmed appointments and active holds. The server computes integer tomans. Patient plus request UUID identifies a checkout. Changed payloads conflict.
2. Persist a ten-minute pending hold before requesting initialization. Only the creator starts an order. A replay returns existing status or a conflict. For uncertain results the user must check status and avoid submitting another payment. The remote bridge must support idempotency and verification by ID. Failed and unresolved states never imply a confirmed session.
3. After a verified receipt, lock the order, recheck time and participants, then commit appointment, transaction, checkout and notifications. A late paid response, reused receipt or incompatible schedule needs manual reconciliation. Cancellation preserves payment. Finance charts group paid, completed services by appointment date.
4. Tehran civil schedule fields use Gregorian UTC-shaped values. Payment, audit and event timestamps are instants. Preserve these semantics during migration. A patient can cancel strictly more than 24 hours ahead. The owner doctor can cancel before start or complete at or after the end. After an unresolved hour the worker records NO_SHOW. Only its owning doctor can explicitly resolve it. Row locks and markers prevent duplicate notices. Workers poll independently of browser activity.
5. Maintenance repeats after 30 seconds. It claims up to ten due HTTPS orders using a conditional nextCheck update. Polls are spaced at least one minute while held and fifteen minutes after expiry. The bridge must converge and operations must review aged orders. No automatic charge retry or refund. Node shutdown stops timers, waits for active work and HTTP closure, and disconnects Prisma with a 30-second process deadline.

## Access, enablement and future entitlements

All eligible registered psychologists have free access to the currently implemented clinician tools. Appointment charges belong to clinical bookings. No platform fee, quota, subscription check or pricing UI exists.

| Decision | Owner | Rule |
|---|---|---|
| May this actor use this record and action? | Server identity middleware and service predicates | Always enforce role, active verification, relationship, ownership, validation and professional policy. |
| Is this capability operational? | Runtime configuration and business availability | Examples include deployment-only demo selection and a workshop's registration switch. Flags cannot grant access to data. |
| Is a commercial grant needed? | No current requirement | If plans become real, introduce one backend policy at the authorized use-case boundary, after permission and availability checks. Denial cannot turn into an ownership override. Keep payment settlement, access to existing care and safety-critical operations separate. |

An always-true entitlement helper would currently have no decision to make. Defer plan storage, grants, trials and advertising until product, privacy and existing-customer rules are agreed. Keep future access decisions centralized and tested on direct API calls. If a feature is extracted later, preserve the same checks and transaction invariants. See [scaling plan](SCALABILITY_PLAN.md).
