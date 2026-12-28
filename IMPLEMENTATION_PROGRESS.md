# Implementation status • 2026-12-28

## Current offline revision • 2026-12-28

Implemented and locally exercised three-role registration, account and license gates, admin reporting, support, publication and responsive fixes. Pending live verification, deployment controls and physical devices. See [test results](TEST_REPORT.md) and [release criteria](RELEASE_READINESS.md).

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

The ZIP is the baseline. The original roadmap below its new header preserves earlier decisions and acceptance criteria. These are evidence-based statuses, not release sign-off.

| Scope | Status | Work and dependencies |
|---|---|---|
| T01, T02, UX-01 | Local regression coverage | Public retry, questionnaire navigation, OTP, Iranian digits, Tehran day and cancellation boundaries. Full accessibility and all calendar edge cases remain unverified. |
| DEMO-01, DATA-01/02 | Isolated suites passed | Shared scoped commands, explicit demo switch, demo booking, notifications, restart follow-ups, concurrency and payment preservation. Original owner sign-off remains separate. |
| DATA-03 | Historical only | No access to the previous computer or its backup. No reset or existing database operation. |
| T03, T04 • P0 | Local gates passed for tested environment | Independent npm ci, environment examples, strict port, API failures, clean lint, strict TypeScript and builds, isolated MySQL and regression scripts. No deployed CI run. |
| T05, T06 • P0 | Integrated, staging pending | OTP, sessions, role-scoped access, operator provisioning, protected React routes. Other-session revocation is tested. Live SMS deferred. Shared address windows and stale logout checks passed. Recovery, clinical policy and proxy abuse controls remain open. |
| T07, T08 • P1 | Partial | Transactional signup, explicit storage opt-in, versioned validation and owner profile reads/writes. Full skip creates no answers. Approve name, historical relationship scope and version/retention model. Existing unique response per patient/questionnaire limits retakes. |
| T09, T10, T15 • P1/P2 | Partial | Shared Tehran comparisons, recurring hours, individual closures, visible holds and overlap checks, reconciliation, patient history and clinician finance. Pending merchant verification, refund policy, settlement ledger and sustained load testing. |
| T11–14, T16 | Partial | Scoped notes, timed links, restricted operator review decisions, medication status history, exercise progress screen, scheduled in-app patient reminders, persistent clinician link notices, read-state filtering and settings. Clinical governance, account recovery, optional external messaging and full theme coverage remain open. |
| T17, T18 | Partial / product decision | Tested playback with silent fixture and missing-media state. Automatic date rollover. Free workshop enrollment and pre-start cancellation are implemented behind a per-workshop switch. Tested the last-seat race. Licensed media, paid enrollment and operational policies are pending. |
| T19 | Blocked for release | Clean builds and a combined verification script, separate MySQL restore, local TLS and a short concurrency test are implemented. Complete the [release gates](RELEASE_READINESS.md). No deployment or publishing. |
| T20 | Partial | Removed a duplicate commented podcast section and frontend reminder bookkeeping. Polling is suspended outside dashboards. Query growth, bundle size for finance, unbounded history and the remaining duplicated appointment helpers still need work. |

## Final local gate

[Final audit](FINAL_PROJECT_AUDIT.md) supersedes earlier release claims. Eleven migrations, shared request windows, verified-only clinician listing, stricter profile and note projections, replay-safe payment initialization, /ready and bounded shutdown were checked locally. The exercise report opens existing progress. Sharing explains clinician visibility without sending a separate record. Profile persistence and both controls were exercised in Chrome. See [test report](TEST_REPORT.md) for measured limits. Public release remains blocked.

## Resume here

1. Follow [README](README.md) for npm.cmd run verify and the independent test:rehearsal. Keep the original database and backups untouched. A local production-configured smoke uses synthetic records and no live provider.
2. Confirm the allowed duration and fields of clinician access, consent language, export and removal process, moderator identity and medication authority. Decide on messaging and recording before collecting those data. No patient data has been migrated into this candidate.
3. Use approved staging to verify reverse proxy, remote database TLS, service recovery, log retention, manual escalation, extended load and keyboard/screen reader flows. Supply approved podcast content. No workshop has been opened for live enrollment.
4. SMS and bank connectivity were explicitly deferred. Keep production guards and the [remaining release gates](RELEASE_READINESS.md). Check original-repository conflicts using FILE_CHANGES.md. No Git operation or deployment took place.
