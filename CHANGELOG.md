# ZIP implementation changelog • 2026-12-28

## Current offline revision • 2026-12-28

Recovered public history and preserved the v3 work as acfb413. Added migration 12, applicant and admin routes, limited access, encrypted requested evidence, license decisions, appointment and payment oversight, account suspension, support, announcements, immutable questionnaires, job summaries and expanded UI verification. See [ordered history](OFFLINE_GIT.md) and [inventory](FILE_CHANGES.md).

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

## Final independent engineering pass

- Extracted scoped workspace reads, contracts, commands, booking and the outbound HTTPS bridge. Consolidated digit conversion. Removed unused Axios and font packages from manifests.
- Added the eleventh migration for shared request windows and indexed recent checkout history. Hardened OTP issuance, logout, payment replay, profile validation, clinician visibility, startup checks, read projections, proxy binding and shutdown.
- Connected the exercise report, explained existing progress visibility, avoided public-route clinical loads and refreshed visible dashboards.
- Added control inventory, cross-process and authorization tests, patient profile and exercise browser tests, optional visual captures, synthetic restore and three measured read scenarios. See [final assessment](FINAL_PROJECT_AUDIT.md) for the remaining release gates.

## Second pass, external SMS and payment deferred

- Added migrations 9 and 10 for closed dates, workshop registrations, clinician and patient reminder markers, consent timestamp and operator review decisions. No original migration changed. The new application must follow approved deployment of both migrations.
- Changed nonempty questionnaire submissions to require explicit storeAnswers=true. The frontend sends no answers without this choice. No backfilled agreement. Added current expiry and revocation of other account sessions.
- Added clinician calendar exceptions and temporary-hold visibility, durable payment-independent in-app session reminders, read filtering, exercise progress, medication status and patient history. Medication and session notes remain private. Review text is excluded from public content. Only the operator command records decisions.
- Added opt-in free workshop enrollment and cancellation with capacity locking, time-based public content and a mobile menu. Replaced browser alerts, handled dialog keyboard focus, connected clinician overview controls and clarified unavailable recording actions.
- Added a combined verification command and independent synthetic backup/restore and local HTTPS rehearsal. Browser fixtures run separately from identity tests to avoid consuming their OTP quota. No new runtime dependency, external send or deployment.

## First pass

- Repaired Windows setup, added environment examples, fixed strict port 5173 and origin handling, supplied per-app dependencies and test commands. Upgraded Vite 4 to 7 and React plugin to 5. Added playwright-core as a frontend development dependency, removed unused date-fns, react-hook-form and styled-component. Updated lockfiles and pinned compatible patched effect and mysql2 for Prisma 7.
- Added normalized OTP challenges, HTTPS delivery bridge, TTY-only delivery in development, expiry and replay control, patient-only transactional signup, optional versioned questionnaire responses, session restoration and logout, account checks and a separate operator-only provisioning command.
- Added authenticated workspace reads and commands using existing ownership rules. Locked out direct manual payment and booking commands for verified accounts. Added clinician bio and schedule editing, medication disposition, scoped bulk notification reads and persisted preferences. Patient meeting links are time-gated in the verified projection.
- Added idempotent payment orders, ten-minute temporary holds, provider verification, pending reconciliation, receipt references, patient payment history and paid-only completed service revenue. Patient payment notices persist once per terminal outcome. Reused receipts and late confirmations go to review without booking. Retained existing cancellation policy. No refund is issued.
- Replaced static patient overview examples, corrected signup navigation, fixed clinician session cancellation and meeting entry, corrected missing settings defaults, restored questionnaire selections on backward/forward navigation, unified core Tehran clock calculations and corrected responsive overflow. Added audio and syllabus controls, sharing fallback and explicit unavailable states.
- Added React error boundary, fetch deadlines and response checks, JSON errors, bounded requests, correlation IDs, safe probe output, production access metadata, shutdown and configuration checks. Added API, integration and Chrome tests. Corrected lint errors without relaxing ESLint rules. Split role and financial bundles.
- Three additive migrations after the five historical ones. See FILE_CHANGES.md for paths. Old deployments must apply approved pending migrations before starting the updated server. Test runner now requires TEST_DATABASE_URL. Selector login needs explicit VITE_DEMO=true. Production requires real provider settings and a dedicated application DB account.

