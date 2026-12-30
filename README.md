# روان‌کوک | Ravankook

## Current offline revision • 2026-12-28

Start with [three-role setup and verification](THREE_ROLES.md), [Git transfer](OFFLINE_GIT.md), [test evidence](TEST_REPORT.md) and [release blockers](RELEASE_READINESS.md). Use the Git bundle for this revision. The previous ZIP is archival. Install the packages, generate Prisma, apply twelve migrations only on a new isolated schema and build before provisioning a local administrator. The production configuration still requires real provider approvals. Use synthetic data locally.

## Previous v3 snapshot

Earlier statements below describe the pre-administration version. Use the current section and [three-role guide](THREE_ROLES.md) wherever contracts, release status or transfer instructions differ.

See the [final assessment](FINAL_PROJECT_AUDIT.md), [architecture](ARCHITECTURE.md), [security review](SECURITY_AUDIT.md) and [measured scale plan](SCALABILITY_PLAN.md). **NOT READY FOR PRODUCTION RELEASE**.

This source snapshot includes Persian patient and clinician workspaces. Read [release gates](RELEASE_READINESS.md), [test evidence](TEST_REPORT.md), [progress](IMPLEMENTATION_PROGRESS.md) and [transfer inventory](FILE_CHANGES.md) before using it. Use synthetic records only.

## Local startup on Windows

Use Node 24 LTS or a compatible newer Node, npm, PowerShell 7, MySQL 8.4 and Chrome for the browser suite. Tested here with Node 26.15.1, npm 11.21.3 and Docker Desktop. If npm is missing from the current terminal PATH but Node is installed in Program Files, run this in each new terminal.

```powershell
$env:Path = "C:\Program Files\nodejs;" + $env:Path
node -v
npm.cmd -v
```

From the project root, each application now installs independently. The parent manifest is retained for compatibility. Never carry node_modules between machines.

```powershell
Push-Location frontend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
Pop-Location
Push-Location backend
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
Pop-Location
```

Set the backend DATABASE_URL to a new empty schema and SHADOW_DATABASE_URL to a different disposable schema. Keep both out of version control. Never point the shadow at data you need. Use a restricted local account with schema privileges. For a new local server, one possible setup in a MySQL administrator session is below. Replace the password placeholder before execution and URL-encode credentials in the two connection URLs.

```sql
CREATE DATABASE ravan_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE ravan_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'app'@'localhost' IDENTIFIED BY '<fresh-local-password>';
GRANT ALL ON ravan_local.* TO 'app'@'localhost';
GRANT ALL ON ravan_shadow.* TO 'app'@'localhost';
```

Backend terminal from the project root, after checking the target. The following migration sequence is for a fresh database only. Older migrations change legacy records and retire a table. Never run the full sequence blindly on an existing installation.

```powershell
Set-Location backend
npx.cmd prisma validate
npx.cmd prisma generate
npx.cmd prisma migrate status
# On the new empty target only, pending migrations are expected
npx.cmd prisma migrate deploy
npx.cmd prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
# Optional one-time public examples on this new empty development schema only
npm.cmd run db:seed
$env:OTP_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$env:PAYMENT_PROVIDER = "sandbox"
npm.cmd run dev
```

Use an interactive local terminal with OTP_PROVIDER=terminal and NODE_ENV=development. OTP output is intentionally restricted to a TTY, without phone numbers. Never redirect or share the terminal. Use a persistent secret in protected configuration if challenges must survive a restart. The sandbox creates synthetic paid transactions without charging money. Use PAYMENT_PROVIDER=disabled when not testing it. Production refuses both local adapters.

Frontend terminal from the project root

```powershell
Set-Location frontend
npm.cmd run dev
```

Open http://localhost:5173. The backend binds to IPv4 loopback in all environments. Check http://localhost:5000/health, /health/db and /ready. Production always uses same-origin /api through the local proxy. The default development API base in frontend/.env.example is http://localhost:5000/api. Copying the file is important for separate local ports. Without that variable the client uses same-origin /api. The frontend and CORS origin must match exactly. Vite and preview use strict port 5173. Do not change to 5174 silently.

### Accounts and schedules

Signup creates patients only. A username is a nonunique display name, saved as Patient.fullName. The canonical phone is ten local digits starting with 9. Profile contact edits do not change the login number. OTP is six digits, valid for three minutes with five attempts and a 90-second resend interval. AuthSession holds only the token digest and expires after eight hours. Questionnaire skips are optional. A full skip creates no response. Storing answers requires an explicit, initially unchecked choice. The client omits answers unless selected. Nonempty submissions require storeAnswers=true and record the version, accepted items and storageAgreedAt in the signup transaction.

Public seed clinicians are inactive examples. To create a new test clinician, first run the backend build. Use synthetic details in an operator-controlled UTF-8 JSON file outside the source tree with keys phone, fullName, specialty and pricePerHour (positive integer tomans). Use a ten-digit canonical phone. Example for the local target above, from backend

```powershell
npm.cmd run build
node dist/provision-clinician.js 127.0.0.1:3306/ravan_local C:\private\clinician.private.json --confirmed-by-operator
```

This creates a new verified doctor and never upgrades an existing user. The operator must verify identity, qualifications and control of the phone independently. The clinician logs in with OTP and configures shared hourly slots in Settings. No public admin or role promotion endpoint exists. Production provisioning policy is pending review.

For the legacy selector demo only, choose a separate **empty** local database ending in _demo. Configure development and ENABLE_DEMO_API=true on the server, VITE_DEMO=true in the frontend development terminal and restart both processes. Follow the fresh database steps using `npm.cmd run db:seed:demo` instead of public seed. Keep ENABLE_PRIMARY_DEMO_API=false. Verified routes are unavailable while this selector API is enabled. Never use a primary database for the demo.

## Repeatable checks

Start a fresh isolated MySQL test container on an unused port. These checks create randomly named schemas, exercise migrations and seed fixtures there and retain them for inspection. No production URLs, patient records or external providers are required. Keep this terminal open until the suite completes.

```powershell
$env:MYSQL_ROOT_PASSWORD = [guid]::NewGuid().ToString('N')
$name = 'rk-test-' + [guid]::NewGuid().ToString('N').Substring(0,8)
docker run -d --name $name -e MYSQL_ROOT_PASSWORD -e MYSQL_DATABASE=rk_test -p 127.0.0.1:33846:3306 mysql:8.4
if ($LASTEXITCODE) { throw 'Could not create isolated MySQL' }
do { Start-Sleep 2; docker exec $name mysqladmin ping --silent } until ($LASTEXITCODE -eq 0)
$env:TEST_DATABASE_URL = "mysql://root:$($env:MYSQL_ROOT_PASSWORD)@127.0.0.1:33846/rk_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
$env:SHADOW_DATABASE_URL = $env:TEST_DATABASE_URL + '_shadow'
$env:VITE_API_BASE_URL = '/api'
Push-Location frontend
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
Pop-Location
Push-Location backend
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma validate
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
# Close Vite on 5173 first. Requires installed Chrome and the preceding frontend build
npm.cmd run test:browser
npm.cmd audit
Pop-Location
docker stop $name
```

Close the test terminal to discard overrides. The integration suites require TEST_DATABASE_URL on loopback with a path ending in _test and a test-only account allowed to create schemas. The separate availability suite is called by test:data01 using the generated target. Test credentials, logs and container data must stay local. See [production startup and rollback](RELEASE_READINESS.md).

## Roadmap continuation

There are eleven migrations. From the eight-migration snapshot, review 20261228030000_clinic_workflows, 20261228040000_reminders_and_decisions and 20261228050000_request_windows. From v2 only the last one is new. It adds the expiring request-window table and checkout history index. Existing submissions have no inferred agreement, reminders are not silently scheduled for existing patients, and every existing workshop defaults to closed registration. Follow the existing-target checks in RELEASE_READINESS.md. A fresh development and test database may apply all eleven.

Use the same protected OTP_SECRET for all processes. Changing it invalidates pending codes and starts new address windows. Auth request windows are shared in MySQL and expire after ten minutes. Each IP and operation permits ten OTP requests or forty verification, checkout or workshop POST requests per window. These are abuse controls. Eligible clinicians use all current clinician tools without platform fees. Patient bookings still require settlement.

The combined verification command is available in backend after installing both applications. Use the isolated MySQL setup above before stopping the container. Run the separate rehearsal when Docker Desktop is available. Chrome and port 5173 are needed for verify.

```powershell
Set-Location backend
npm.cmd run verify
npm.cmd run test:rehearsal
```

Verify builds both packages and exercises frontend lint, tests, selector exclusion, Prisma, TypeScript, integration and browser workflows. Rehearsal requires a current backend build. It generates two new MySQL 8.4 containers on random loopback ports, migrates only its own fresh database, adds synthetic records, pipes a logical backup in memory to the second server, then verifies schema, data, startup, a Node shutdown event and the compiled application over locally trusted HTTPS. It measures three synthetic read workloads. It stops the two containers and retains their synthetic state. No input database address is accepted. Do not share test containers, certificates or output logs.

### Operator decisions and supported controls

- Clinicians can edit recurring hours and up to 90 comma-separated Jalali closed dates. This only affects new bookings. Meeting links are actionable for patients in the scheduled window. A link reminder is sent to the clinician once during the final hour if an online appointment has no link. Patient session reminder preferences schedule one in-app notice per future confirmed appointment. Changing timing updates unsent reminders, disabling cancels them, and an already sent notice is never repeated. The scheduler must be running.
- The patient progress screen counts completed exercises and visits, without interpreting health outcomes. Patient medication history excludes clinician notes. The prescribing doctor may stop or complete an active course after its start. Changes are terminal in this interface. Historical access and prescribing policy still require owner review.
- Workshop enrollment is limited to authenticated patients, future free sessions and explicit per-record registrationOpen=true with isUpcoming=true, a positive capacity, a valid Tehran startTime and an accurate registered baseline. No prior workshop was enabled. The database operator must reconcile any legacy offline count first. Cancellations are allowed before start, including after enrollment closes. Repeated submissions do not change the count twice. The workshop counter and notification are transactional. No external delivery or automatic charges. Public podcast dates are evaluated on the server. Audio assets require approved local or HTTPS URLs.
- A review score without text needs no comment decision. A comment starts as PENDING. A trusted operator may record APPROVED or REJECTED once after review outside the public application. The following syntax illustrates a synthetic target and pending review ID. The operator label is recorded, and operating-system and database access control must establish the operator identity. No application administrator role or public comment publishing is enabled.

```powershell
# From backend after build, for a separately reviewed local record
node dist/moderate-review.js 127.0.0.1:3306/ravan_local 42 APPROVED clinic-operator --confirmed-by-operator
```

## API map

All paths below have prefix /api. Public GET landing and onboarding are independent of login. Auth writes require JSON and the exact configured Origin. Use the HTTP-only session cookie with credentials. Include X-Account set to the session user ID on all authenticated actions including logout, except the initial GET /auth/session. This header is checked against the server identity to reject stale tabs.

| Method and path | Purpose |
|---|---|
| POST /auth/otp | phone and purpose (signup or login), accepted 202 |
| POST /auth/verify | phone, purpose, code, plus username and optional version, storeAnswers and answers on signup |
| GET /auth/session, POST /auth/logout | Restore identity or revoke current cookie. Send {} for logout |
| GET /auth/workspace, PATCH /auth/workspace | Role projection and bounded list of scoped kind/row commands |
| GET /auth/availability | Confirmed appointments, pending holds and closed days with own-booking flag |
| GET /auth/sessions, POST /auth/sessions/revoke-others | Current expiry, count and revocation of the same user's other sessions |
| GET /auth/workshops, POST /auth/workshops | Patient enrollment IDs or a change using workshopId and register (boolean) |
| POST /auth/checkout | UUID requestId, doctorId, Jalali date, startTime, endTime, type and optional typeKey. Server reprices and verifies |
| /dev-auth | Development-only legacy login, workspace and availability |

The appointment calendar preserves the original wall-clock representation. The scheduled Gregorian date and time fields encode Tehran civil time in UTC-shaped values. Resolution, session expiration, payment checks and notification instants are actual timestamps. Avoid interpreting clinicStartMs as a real UTC instant. See [appointment behavior](frontend/src/pages/readme.md).

