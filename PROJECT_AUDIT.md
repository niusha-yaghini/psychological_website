# Ravankook • ZIP baseline
Inventory covers 198 non-generated files including assets. Source inspection and automated scans are partial evidence, not a manual certification of each control.

| Priority | Evidence and impact | Work |
|---|---|---|
| P0 T03 | No app installs or local env in archive. app.ts pins 5173, Vite can drift, Persian guide says 5174. Frontend imports three parent packages. Prisma config requires missing shadow URL. | Pin development origin, independent install and examples. |
| P0 T04 | api.js accepts malformed success, fails on null, lacks deadline. Express returns default HTML, logs raw errors. Generic test script fails by design. | Shared error contract, probes and regression suite. |
| P0 T05–08 | Empty auth modules. DEV selector is client supplied. Production has no dashboard. Existing User has unique phone, no challenge/session storage. Signup answers ephemeral. | OTP, protected session, patient-only signup, explicit clinician provisioning, versioned answers. |
| P0 T09–10,15 | Serializable demo booking locks participants but accepts client demoPayment. Transaction requires appointment. Wall time stored as UTC-shaped Tehran fields. | Separate checkout before settlement. Preserve original clock pending approved conversion. |
| P1 T11–16 | Scoped service covers notes, medication, progress and notices. HTTP links, manual payment toggle, broad includes, whole-workspace polling, profile JSON and duplicated time logic need review. | Reuse scoped commands under verified identity. Restrict financial authority. |
| P1 T17–19 | Public actions incomplete, no release automation, historical lint debt and no browser signoff. | Test isolated MySQL, production build, browser and negative cases. |

T01/T02/UX-01/DEMO-01 and DATA-01/02 have implementation evidence. DATA-03 is historical. No primary access, reset or seed. Legal review of retention, consent, access logging and care relationships remains mandatory before clinical use.

## Findings from implementation

- The ZIP contains no app-level installation, generated client or original Git history. Node and npm existed outside the shell default PATH. Root node_modules was excluded from clean tests. Initial dependency observations and before/after lint are in TEST_REPORT.
- The dashboard overview rendered a fixed doctor, date, counts and activity. The clinician session card cancellation only displayed a success alert, the current session lacked a working join action, and several controls had no handlers. New accounts had empty settings while the UI assumed nested channels. Medication completion was indistinguishable from stopping. Financial sums included unpaid services. Changes and remaining limits are listed in CHANGELOG and IMPLEMENTATION_PROGRESS.
- The old three-package dependency split, missing shadow setting and availability test's fixed MySQL port hindered reproducibility. Historical table retirement must be distinguished from additive changes in this release.
- Appointment clinical notes and response visibility, relationship duration after cancellation, separate contact vs verified phone, retention, emergency access and prescribing authority require product review. Current role checks do not establish lawful access. Persisted access logs must be protected by the operator.
- Deferred scope includes complete audit of every UI path, high-volume pagination of historical records, workflow-specific duplicate protection beyond existing commands, future versioned questionnaire retakes, external marketing assets and real provider evidence. No remaining work is assumed safe for production by default.

## Second-pass findings

The review found a transient client-only link reminder, a calendar that displayed unexpired holds as available, incomplete medication visibility, a disconnected progress component, a clinician overview button without an action, a recording placeholder, an incorrect public review promise and no explicit storage choice on partial onboarding. These paths were revised. Workshop registration is opt-in, free only and closed by default. Historical and cancelled appointments still establish clinician relationships. A profile phone edit does not change login identity. Consent choices recorded for optional questionnaire storage do not resolve the broader retention and clinical authority questions.

The test runner hit the intended OTP rate limit when integration and Chrome workflows shared a process. They now have separate fixtures. The restore rehearsal found MySQL emitting redundant character set syntax after import. It now compares column definitions and canonical SQL independently and checks Prisma drift. See TEST_REPORT.md and RELEASE_READINESS.md for remaining evidence gaps.
