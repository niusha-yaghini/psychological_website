# Test evidence • 2026-12-28

## Current offline revision • 2026-12-28

See [responsive audit](RESPONSIVE_AUDIT.md) for per-screen evidence. Validation used disposable loopback MySQL schemas, no real providers and no primary database reset.

- All three lockfile installs completed in an isolated tree. npm audit reported zero findings in each at run time. npm emitted dependency deprecation and install-script policy warnings. Client generation and builds were separately exercised.
- npm run verify includes frontend zero-warning lint, 13 frontend tests, Vite build and demo-selector exclusion, Prisma generate/validate, strict typecheck, backend build, 3 runtime tests, identity, DATA-01, administration and both browser journeys. The extended gate passed including 25 Chrome zoom and 15 Edge samples. A separate clean run exposed a random Windows port rejected by Fetch. The test-only listener now binds in 20000–29999 and retries only collisions. The full clean verification then passed, including both Chrome journeys. The subsequent additional HIDE and SHOW assertions passed in test:admin.
- MySQL integration covered OTP replay, expiry and concurrency, negative roles, ownership, corrections, encrypted evidence, approval race, manual source and scope rejection, duplicate licenses, hidden profiles, expiry, suspension, revocation, last-admin protection, counts, support, immutable prior answers, notifications, payments, held dates and follow-ups. No SMS, bank transaction or actual registry lookup was made.
- Rehearsal on two separate local containers passed canonical dump and restore comparison, metadata and schema drift checks, compiled startup, HTTPS, session revocation and demo exclusion. Three sets of 120 requests at concurrency ten had zero HTTP failures. Local p95 was 34.98 ms public, 86.44 ms patient and 117.30 ms patient history on the repeat with final server code. This was a small synthetic test. It cannot establish public capacity or production recovery.
- Zoom first waited for a collapse button hidden by mobile CSS. The corrected test waits for the first visible sidebar control. The professional form previously retained OTP state after registration. Its remount and the confirm, correct, upload and approve journey were retested. The 29-width matrix independently exercised 50 states with 1,450 passing geometry checks. No physical-device result is inferred.

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

## Final independent engineering pass • v3

Use this section for the current candidate. Earlier sections below are historical evidence for earlier file sets. Environment Windows, PowerShell, Node 26.15.1, npm 11.21.3, Docker MySQL 8.4 loopback, Chrome headless through playwright-core. No production or pre-existing database was selected. All application writes used synthetic schemas or new rehearsal instances. No live SMS, card charge or third-party scan.

| Working directory and executed command | Result |
|---|---|
| Root, frontend, backend separately • npm.cmd audit --json | Zero findings for all three both before and after manifest cleanup. Final lock entries 50, 384 and 250 respectively. Integrity and registry checks passed. See [dependency review](SECURITY_AUDIT.md) for deprecations and install-hook notices. |
| Clean isolated copies of each package • npm.cmd ci | Passed. No parent node_modules in the application test copy. Generated clients, dist and private environment files excluded on copy. Parent compatibility install also passed separately. |
| Root • node backend/tests/source-review.mjs --matrix > UI_CONTROLS.md | 112 modules, 290 control sites, zero literal cycles or unresolved local imports. Two empty historical stubs and nine application views over 500 lines. Static inspection complements runtime checks. |
| Backend • npx.cmd prisma migrate diff --from-schema <pre-gate-schema> --to-schema prisma/schema.prisma --script --output prisma/migrations/20261228050000_request_windows/migration.sql | Reviewed only CREATE TABLE RequestWindow with expiry key and CREATE INDEX for recent checkout history. Existing ten SQL scripts unchanged. No migration against existing user data. |
| Backend • npm.cmd run verify | Final run exited 0. Runs frontend npm.cmd run lint, npm.cmd run test and npm.cmd run build, checks the production JS for development selectors, then backend Prisma generate and validate, npm.cmd run typecheck, npm.cmd run build, npm.cmd run test and npm.cmd run test:browser. TEST_DATABASE_URL selected the isolated loopback test server. See README for local setup. |
| Frontend stages | Lint zero errors or warnings. 13 of 13 tests passed including digit normalization, error parsing, boundary dates, stale status, scoped progress, holds, release and overlap rules. Vite 7.3.8 built the production bundle. No selector strings detected. [Sizes](SCALABILITY_PLAN.md). |
| Backend stages | Strict TypeScript including unused checks, application emit, Prisma generation and schema validation succeeded. Runtime 3/3 passed including rejected production config, failure of an isolated database probe and mocked SMS receipt validation. Prisma migration chain of eleven applied on fresh schemas. |
| Backend • npm.cmd run test:identity, npm.cmd run test:data01 | Identity, consent, profile, charges, workshop seat, authorization, medication, visibility, status, notifications, restart, concurrency and availability suites passed. test:data01 also runs bookingAvailability.integration.ts. These are assertion scripts, not individual unit-count totals. |
| Backend • npm.cmd run test:identity after additional test-only assertions | Exit 0 on final sources. Confirmed absent and foreign Origin, wrong content type, 413 payload limit, nosniff, request ID, inactive account, mismatched issued role, unrelated doctor and two doctors sharing one patient. A cancelled appointment alone granted patient profile access under current policy. Neither doctor saw the other's private note. |
| Backend • npm.cmd run test:rehearsal | Exit 0 on the final application build. Two independent disposable-target MySQL servers, canonical dump and schema comparisons, no drift, restored booking and paid transaction, non-root app, real compiled entrypoint readiness and a Node-emitted SIGTERM, clean child exit, local-certificate HTTPS, secure cookie and revocation. The signal was emitted inside Node for portability, not delivered by a production supervisor. |
| Load | 360/360 successful local reads at concurrency 10, p95 33.41 / 100.48 / 138.28 ms for public, one-appointment and larger-history scenarios. See [all observed metrics and limitations](SCALABILITY_PLAN.md). |

Workspace confirmation after final review. Rebuilt each application in place with npm.cmd run build. All 13 frontend JS, CSS and HTML files and all 67 emitted backend JavaScript files compared from the clean tested builds matched by SHA-256. The regenerated UI inventory matched its stored bytes. Root document links resolved locally. The working directory has 248 inventory files after ignoring generated output and private configuration.

### Failures and reruns

The initial production route test failed on the former expectation of four inactive demo clinicians. Kept the development assertion of four seeded clinicians and verified the production listing excludes them. Added a positive assertion for exactly four newly provisioned, identified synthetic clinicians in the presence of the demo fixtures. Also asserted production startup rejects that database. Two complete runs of verify then passed, including the final exercise-button and profile browser assertions. A deliberately unavailable adapter emits UNAVAILABLE and a late settlement emits a reconciliation warning. Both are expected and tested.

### Browser and visual evidence

Ran npm.cmd run test:browser against the v2 reference and inside the v3 verify runs with RK_VISUAL_DIR pointing to separate local test directories. Compared v2 and final v3 PNGs using read-only System.Drawing ARGB pixel comparisons. The usable baseline is the verified previous transfer. No original design-owner screenshots or real-device sign-off were available. No CSS or asset changed in this pass.

- 12 states at viewport widths 1440, 1280, 768 and 390 with height 880. All 48 horizontal overflow checks passed. Captured 24 frames per version at widths 1440 and 390 for landing, login, signup, OTP, patient, progress, booking, checkout, appointments, doctor, calendar and finance. Images remain outside the package.
- The first comparison had 23 identical pairs. The final comparison had 22 identical pairs. Differences in login at 390 (780 pixels) and OTP at 1440 (775 pixels) were confined to the back-link text region. The same wording and alignment were visible. No other changed pixels in those frames. No cause assigned to the rendering variation.
- Chrome covered retry, audio playback and missing-file state, mobile menu, unauthenticated redirect, optional skip, OTP, both role sessions, reload, wrong dashboard, saved patient occupation and settings, exercise status feedback and report navigation, free registration and cancellation, sandbox booking, Escape and keyboard handling, calendar edit, clinician bio and logout. No uncaught page exception or overflow assertion failed.
- Final diagnostics showed one intentionally failed landing fetch, four 401 session probes while signed out and five resource console messages. Navigation also aborted two fetches, two scripts, three stylesheets, two images and one other request. No unexpected HTTP 5xx observed in the browser. Diagnostics are counts, not a claim of a silent console.
- Remaining checks include populated per-control walkthrough, actual mobile devices, non-Chromium and assistive technology coverage, provider callbacks, live traffic, sustained memory behavior, operational outage recovery, independent clinical and security acceptance. [Full matrix](FINAL_PROJECT_AUDIT.md).

## Historical v2 result after roadmap continuation

Both application directories were copied without node_modules, generated clients, build outputs, parent dependencies or private environment files. Both npm.cmd ci runs passed. The combined npm.cmd run verify command in backend passed. After six final UI edits the same clean installation was updated from source and the complete command passed again, exit 0. This section supersedes the counts in the first pass below.

| Scope | Actual result |
|---|---|
| Frontend | ESLint zero errors and warnings. All 12 tests passed. Vite entry 237.45 kB, patient 92.03 kB, doctor 193.31 kB, finance 440.78 kB minified. Selector strings absent in production JS. |
| Backend | Prisma generate and validate, strict application typecheck and build passed. All 3 runtime tests passed. Both apps reported zero known findings during npm ci. Package install script notices remain. |
| Isolated MySQL | Ten migrations applied in clean schemas and synthetic upgrade suite. Identity, DATA-01, DATA-02 and availability passed including preexisting booking, payment, authorization and restart regressions. |
| Added integration checks | Missing storage agreement rejected with registration rollback. Concurrent review decisions produced one notification. Verified medication details and notes isolation, active course state change, clinician closures, pending slot, settings changes during a hold, timed reminders with two workers, ownership and durable read state. Other sessions can be revoked without terminating the current or another account’s session. |
| Free workshop | Last-seat race returned one success and one 409. Repeated register/cancel did not drift the counter. Other patient, closed, nonzero price and clinician cases tested. |
| Headless Chrome | Existing flows plus mobile navigation, empty progress screen, settings persisted after reload, free registration and cancellation after reload, wrong-role redirect, booking Escape, cancellation focus containment and return, clinician closure input, local silent WAV playback and absent media fallback. Browser fixture schema and server are independent from identity tests. |
| Independent rehearsal | npm.cmd run test:rehearsal passed with all ten migrations. Two new Docker MySQL 8.4 servers. In-memory logical backup, independent restore, identical column metadata and canonical dumps, zero Prisma drift, intact synthetic appointment and payment. Compiled Express app, local certificate-verified HTTPS, restricted non-root DB login, test cookie, role-scoped workspace, demo 404 and logout followed by 401. All 120 requests across health/db, landing and onboarding returned 200 at concurrency 10. Latest p95 48 ms. |

Issues encountered and corrected

- The first extended Chrome run exhausted the shared test IP quota during clinician sign-in. Giving Chrome a separate server and synthetic fixtures fixed the test. Production limits were unchanged. The test now checks the OTP request status.
- The first restore comparison failed because MySQL expanded COLLATE clauses to include redundant character set declarations. Column type, character set and collation must now match independently. The comparison normalizes only redundant utf8mb4 declarations on column lines, with row data unchanged. The readiness probe uses authenticated TCP. Local lint findings in the new inputs and shared feedback module were fixed.

Limits include no live SMS or banking, no actual patient data or deployment, no production proxy or remote DB TLS rehearsal, no sustained clinical load, no real audio episodes or full accessibility audit. The approval and medication tests use services and APIs. The operator command, all clinical forms, a full answered signup through the browser and every clinician overview time state were not independently exercised in Chrome. Retention, moderation authority and historical access remain decisions. Tests use synthetic data and local provider substitutes.

## First-pass environment and isolation

PowerShell 7, Windows, Node 26.15.1 (Program Files installation), npm 11.21.3, MySQL 8.4 in a new Docker Desktop container bound to 127.0.0.1:33846. Tests created fresh random schemas there. The public seed was applied only to new targets. Repeated seeds, fixture upgrades and historical destructive SQL were exercised only within newly created disposable test schemas. No original Git repository, primary development database or production service was used.

## Commands actually run

The final clean verification copied the two app directories to a new temporary directory without node_modules, dist, generated clients or local env. It ran the following sequentially, with TEST_DATABASE_URL, DATABASE_URL and SHADOW_DATABASE_URL targeting the isolated server. Every command in this table returned exit code 0.

| Package | Command | Evidence |
|---|---|---|
| frontend | npm.cmd ci | Clean install with no parent manifest or parent dependencies |
| frontend | npm.cmd run lint | Zero errors and zero warnings, original rule configuration retained |
| frontend | npm.cmd test | 10/10 Node tests including malformed and failed fetch, Tehran midnight, strict boundaries, read-all, status reconciliation, booking slots and demo selector expiry |
| frontend | npm.cmd run build | Vite 7.3.8 production build. Entry 234.42 kB, patient 87.16 kB, clinician 192.81 kB, finance 440.78 kB minified. No dev-auth, X-Demo-Phone, demoPayment or sessionStorage in built JS search |
| backend | npm.cmd ci, npx.cmd prisma generate, npx.cmd prisma validate | Clean install, client generated, valid schema |
| backend | npm.cmd run typecheck, npm.cmd run build | Strict application TypeScript passes. Tests are executed by tsx and are excluded from application tsconfig |
| backend | npm.cmd test | Three runtime tests plus identity, DATA-01, DATA-02 and availability integration assertions passed |
| backend | npm.cmd run test:browser | Recreated isolated schema, repeated identity integration, launched Vite preview and headless Chrome, passed |
| All three package roots | npm.cmd audit | Zero known findings reported in each resolved graph on this run. Installation still reports deprecation and install-script notices. This is a package audit only |

After adding payment notices and receipt-conflict handling, the changed source and integration test were copied back into the clean installation. Lint, frontend tests, both builds, backend typecheck, all backend tests and Chrome passed again. The final application sources and configuration matched this copy by SHA-256. Both application builds also passed in the working directory.

Additional checks outside the final clean copy
- Applied five legacy and three new migrations to a new local database. Ran Prisma migrate diff from config datasource to schema with exit-code, result no difference. Tested upgrading synthetic populated rows in another schema.
- Built server started twice on loopback with the isolated development target and appointment polling disabled. HTTP /health, /health/db, /api/landing, /api/onboarding returned 200 and disabled demo workspace returned 404. The isolated follow-up tests also launch fresh worker processes to verify restart behavior.
- Initial npm commands were unavailable on PATH and an early build/lint attempt preceded completion of installation. Retried using the system installation and complete app installs. Initial installed lint measured 339 errors and 10 warnings. The initial frontend audit returned 86 findings, backend 5. Rechecked after dependency changes.

## Coverage details

- Runtime tests include rejection of insecure production settings, a controlled unreachable DB on loopback (liveness remains successful, readiness and content fail with safe JSON), a mocked SMS contract with positive and rejected receipts and production refusal of terminal delivery.
- Identity integration verifies wrong origin, malformed JSON, extra signup role, no session, Iranian digit normalization, rate limit, invalid questionnaire rollback, replay rejection, valid partial and skipped signup, fresh server restoration, wrong account header, clinician provisioning and duplicate rejection, session expiration, logout, OTP expiry/resend and simultaneous signup.
- Integration also verifies denied clinician availability and payment commands, patient contact persistence, no cross-patient cancellation, private clinician notes, invalid settings and unauthorized patient notes, schedule update and invalid hours, medication end-before-start rejection and completed disposition, HTTPS link validation and hiding before start, premature completion denial, completion, one review, exercise progress and notification read state.
- Checkout tests cover disabled provider rejection despite client success, invalid dates, concurrent duplicate submission and replay, a failed payment, competing request during a hold, two reconciliation passes racing and paid cancellation. Additional cases for a replayed failure, a reused provider reference and confirmation after hold expiry produced exactly five patient-only payment notices for five orders, two appointments and two transactions. The late and duplicate orders both entered REVIEW. The intentionally late case logs a reconciliation warning. The bank bridge is a local stub. Expected 503 tests emit a sanitized UNAVAILABLE log.
- Legacy suites cover upgrade retention, repeated/versioned seed ownership, retired entries, production demo isolation, concurrent booking, overlap/adjacency, detailed notices, cancellation limits, terminal transitions, no-show deadlines, missed work, rollback, restarts and payment independence.
- Chrome exercised the actual build and API with synthetic OTP capture in the test process. It covered landing failure/retry, protected redirect, quiz validation, skipping one then all, OTP signup and clinician login, cross-port cookie restoration, reload, role navigation, next-week booking, checkout, profile and schedule changes and logout. Widths 1440, 1280, 768 and 390 at height 880 were checked for document overflow on landing, login, signup, OTP, both overviews, appointments, booking, checkout, financial and calendar sections. Other tabs were opened at desktop width. No uncaught page exceptions in the tested flow.

## Failures found and fixed

A malformed JSON request lacked no-store before body parsing. The first Chrome signup returned to /signup despite successful verification. The first layout checks found overflow at 390px on landing (+10px), appointments (+87px), finance (+23px) and calendar (+325px). The corresponding tests passed after the fixes. Lint regressions encountered during editing were fixed. No final failing test in the executed set.

## Unverified

No real SMS or bank traffic, no production TLS/proxy smoke, no cross-device session recovery or live marketing audio. No financial reconciliation against a real bank, legal review, independent penetration assessment, prolonged load test, production migration, backup restore exercise, actual deployment or original-repository merge. Chrome width checks do not prove full responsive quality, visual fidelity, accessibility or keyboard coverage. Not all modal states, all input combinations, date rollovers, development demo browser paths, phone/account lifecycle, failure ordering or background races were tested. No blanket claim of complete coverage.

