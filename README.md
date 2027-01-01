# روان‌کوک | Ravankook

Persian RTL clinic application built with React, Vite, Express, TypeScript, Prisma and MySQL. See [AGENTS.md](AGENTS.md) for code conventions and access rules.

[Panel, worker and capacity guide](backend/CAPACITY.md) covers the migration, HTTP contracts, independent worker, release checks and synthetic load measurements. See [support and privacy operations](backend/HELP_OPERATIONS.md) for handling requests. The reminder queue now requires provider-side deduplication for bounded retries.

[Clinician pilot guide (Persian)](pilot/README.fa.md) covers the free Gold trial, attribution, support disputes, pilot interviews and weekly reporting. Use [the offline worksheet](pilot/index.html) locally.

## Release status

[Step 6 release runbook (Persian)](ops/RELEASE.fa.md) covers deployment, approval, rollback, monitoring, offsite backups, provider contracts and device acceptance. The workflow prepares artifacts only. Configure reviewers before use.

Work on `release-candidate` with synthetic data. Production requires reviewed migrations, a tested backup and rollback, operator and clinician identity checks, privacy and retention policies, secure hosting, HTTPS, SMS delivery and payment reconciliation. Keep fixed codes, development accounts, demo identities and sandbox transactions out of production.

## Local clinic

برای نصب محلی موجود، Docker و دیتابیس `rk_local` را اجرا کنید. در دو ترمینال جدا در پوشه‌های `backend` و `frontend` دستور `npm.cmd run dev` را اجرا کنید. برای ورود دوباره نیازی به Seed یا نصب مجدد نیست.

Fixed test codes require `NODE_ENV=development`, loopback MySQL with schema `rk_local`, `OTP_PROVIDER=terminal`, `PAYMENT_PROVIDER=sandbox`, `ENABLE_DEMO_API=false` and `FRONTEND_ORIGIN=http://localhost:5173`. Use `VITE_DEMO=false`.

[ورود کاربر](http://localhost:5173/login) برای تمام مراجعان و روان‌شناسان جدول زیر فعال است. با تنظیم `LOCAL_FIXED_OTP=123456` در `backend/.env` روی محیط توسعهٔ محلی `rk_local`، بعد از درخواست کد برای هر شماره، `123456` را وارد کنید. این تنظیم برای ورود و ثبت‌نام است و پیامکی ارسال نمی‌کند. برای برگشت به کد تصادفی، این خط را حذف و بک‌اند را در ترمینال دوباره اجرا کنید. کد تصادفی کنار `Local OTP` چاپ می‌شود. کد مصرف‌شده یا منقضی قابل استفاده نیست. برای نقش دوم از مرورگر یا پروفایل جدا استفاده کنید تا نشست اول عوض نشود. دو تب معمولی یک مرورگر کوکی مشترک دارند.

| نقش | نام | شمارهٔ ورود | ارتباط |
| --- | --- | --- | --- |
| روان‌شناس | سارا نیک‌پی | `09001100001` | نرگس، ترانه |
| روان‌شناس | امیر کیان‌مهر | `09001100002` | کیوان |
| روان‌شناس | لیلا مهرآیین | `09001100003` | مهسا |
| روان‌شناس | مینا رادمنش | `09001100004` | کیوان، ترانه |
| روان‌شناس | آرمان به‌نیا | `09001100005` | پارسا |
| روان‌شناس | نازنین روشن‌دل | `09001100006` | نرگس، پارسا |
| مراجع | نرگس فرهمند | `09002200001` | سارا، نازنین |
| مراجع | کیوان شکیبا | `09002200002` | امیر، مینا |
| مراجع | مهسا آذری | `09002200003` | لیلا |
| مراجع | پارسا مینایی | `09002200004` | آرمان، نازنین |
| مراجع | ترانه دادخواه | `09002200005` | مینا، سارا |
| مدیر | مدیریت محلی | `09003300001` | [پنل مدیریت](http://localhost:5173/admin) |

### رمز موقت مدیر آزمایشی

مستقیم به [ورود مدیریت](http://localhost:5173/admin) بروید. مسیر `/login` برای بیمار و روان‌شناس است. بین دو درخواست کد برای یک شماره باید ۹۰ ثانیه فاصله باشد. اگر درخواست محدود شد، تا ساعت اعلام‌شده به وقت تهران صبر کنید.

روی این نصب در حالت موقت، برای شمارهٔ مدیر جدول بالا، در کادر «رمز مدیریت» مقدار `123456` را وارد کنید. بعد از درخواست کد، در کادر «کد تأیید مدیریت» نیز `123456` را بزنید. تأیید دوبارهٔ عملیات مدیریتی هم از رمز جاری استفاده می‌کند. این تنظیم فقط برای داده‌های ساختگی و توسعهٔ محلی است.

برای بازگشت به رمز اصلی، در پوشهٔ `backend` با همان حساب ویندوز `npm run admin:local:restore` را اجرا کنید. سپس با `npm run admin:local:copy` رمز اصلی را کپی کنید و پس از استفاده، کلیپ‌بورد و تاریخچهٔ آن را پاک کنید. فایل محافظت‌شدهٔ `%LOCALAPPDATA%\RavanKook\rk_local-admin.dpapi` حاوی رمز اصلی است. آن را حفظ کنید. بازیابی رمز و غیرفعال کردن کد ثابت دو کار جدا هستند. پیش از حذف تنظیم کد ثابت، رمز اصلی را بازیابی کنید.

برای فعال‌سازی مجدد رمز موقت، با تنظیم محلی `LOCAL_FIXED_OTP=123456` و نصب کامل داده‌های آموزشی، از پوشهٔ `backend` ابتدا `npm run build` و سپس `npm run admin:local:temporary` را اجرا کنید. تغییر رمز، نشست‌های قبلی همان مدیر را می‌بندد و در سابقهٔ مدیریت ثبت می‌شود. صرفاً تنظیم کد ثابت، رمز ذخیره‌شده را عوض نمی‌کند.

### نصب اولیهٔ داده‌های آزمایشی

- [مشخصات نمونه و روابط](backend/prisma/initial-data/local-clinic.ts)
- [منطق ساخت جلسات و داده‌های وابسته](backend/prisma/local-clinic.ts)
- [نقطهٔ اجرای محلی](backend/prisma/seed-local.ts)
- [Seed قبلی عمومی و دمو](backend/prisma/seed.ts)

مجموعهٔ فعلی نصب شده است. برای نصب اولیه روی محیط توسعهٔ اختصاصی و دارای ۱۳ مهاجرت، از پوشهٔ بک‌اند `npm run db:seed:local -- --confirm` را اجرا کنید. این فرمان به حالت development، پایگاه محلی rk_local، پیامک terminal و پرداخت sandbox نیاز دارد. حساب‌های قدیمی rk-preview با همان شناسه‌ها تکمیل می‌شوند. در اجرای مجدد، وجود نشانگر local-clinic:v1 باعث خروج بدون تغییر می‌شود. تغییر فایل منبع پس از نصب دادهٔ جاری را به‌روزرسانی نمی‌کند. برای تغییرات بعدی از ویرایش یا مهاجرت مشخص و بررسی‌شده استفاده کنید.

برای مدیر اولیه در یک نصب محلی تازه روی ویندوز، پس از build و نصب داده‌های محلی، فرمان `npm run admin:local:setup` یک بار اجرا می‌شود. برای این نصب قبلاً انجام شده است. با دستور کپی رمز قابل بازیابی است. رمز ثابت در Seed وجود ندارد. از دستورهای عمومی یا دموی Seed برای بازسازی این مجموعه استفاده نکنید. هیچ‌یک از این فرمان‌ها روی بانک اصلی یا محیط عملیاتی اجرا نشوند.

## Fresh Windows installation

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

Backend terminal from the project root, after checking the target. The 16 migrations below are for a fresh database only. Older migrations change legacy records and retire a table. Never run the full sequence blindly on an existing installation.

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

## Booking and follow-up operations

For an installation already at `20261228120000_public_content_details`, review pending migrations
`20261231090000_visit_tracking` and `20261231100000_consultation_policy`, followed by `20270101010000_clinic_operations`. Verify the target and backup
before running `npx prisma migrate deploy` and `npx prisma generate` from backend. Restart the API and
worker with the new client. The migrations add tables and fields and reserve fingerprints for existing
room URLs. They do not require resetting the schema or loading fixtures. Check for duplicate legacy room
URLs with the provider and replace them before enabling live visits.

### Booking policy

The supported service is online individual consultation. A clinician sets a positive hourly fee in
tomans, weekdays, common working hours, closed dates, maximum length (one to three contiguous hours)
and rest (zero or one hour between bookings). Public profiles offer a single hour. Patients can also
choose consecutive hours from the panel. Allow at least one hour of lead time. During the introductory
period membership and commission are zero. There is no free-session or zero-payment transaction mode.
Sandbox confirmations never debit a bank account.

A patient can cancel or move a future confirmed visit strictly more than 24 hours before the original
start in Tehran. A move keeps the appointment and its payment, requires the same fee and length and
clears the old link. Publish a new room. Clinicians may cancel future visits and resolve overdue ones
according to the lifecycle rules. Missing outcomes carry no automatic penalty. Wait requests expire
after 14 days and trigger one panel notification when a slot appears. They reserve no capacity.

### Payment and support

Route `/payments/:requestId` to the SPA, including on refresh. The HTTPS bridge receives
`action` (initialize or verify), id, amount, currency IRT, expiresAt and returnUrl using FRONTEND_ORIGIN.
It must implement idempotency by order ID and convert provider units exactly once. It returns the same
id, amount and currency, status PENDING, FAILED or PAID, a unique reference for PAID and optionally
a redirect on the configured PAYMENT_REDIRECT_ORIGIN. Only server verification authorizes a booking.
After a timeout check the original receipt. Never infer success from browser parameters.

Operations staff should check missing-room reports immediately, contact the treating clinician to issue
a fresh approved room, and reply to the ticket in the admin panel. Record a connection incident for an
interrupted visit. Escalate unresolved outcomes to the clinician. Before launch assign a staffed support
shift, response target and provider outage procedure. No response time is guaranteed by the software.

The finance operator should review overdue PENDING and REVIEW orders, compare the provider statement
against each order and post MATCH using its verified bank reference. Reconcile the posting-day totals
against the statement daily in Tehran time. Order date filters refer to creation. Journal totals refer
to posting dates across all orders. Escalate missing or contradictory references to the provider.
Cancellation, disputed attendance, outages and unbooked payments require a manual refund decision.
Do not settle a disputed visit. A reauthenticated admin records actual external refunds or payouts with
distinct operation references. Payout requires a completed paid visit. The ledger uses tomans, permits
partial refunds, caps combined disbursements at matched proceeds and retains corrections as REVERSE
entries. The ledger does not move money. Finalize merchant terms, refund rules and settlement approval
before production. Test real bridge failure modes and statement reconciliation with the contracted bank.

### Meeting provider

Set MEETING_ALLOWED_ORIGINS to comma-separated exact HTTPS origins. Production rejects unlisted
origins and an empty list. Use a unique room per visit. The app restricts patient link visibility to
the confirmed session window. Enforce identity, host admission, room expiration and immediate revocation
after cancellation or rescheduling at the provider. Disable recording by default. Test wrong-account
access and copied links after closure with the contracted service. A website cannot revoke a copied
third-party meeting URL without provider support.

## Clinic operations

Apply `20270101010000_clinic_operations` after the two booking migrations, then regenerate Prisma,
rebuild both applications and restart the API. No reseed or reset is needed. Check that existing admin
credentials belong to intended owners. The migration preserves their previous access. Clinic management
should review ownership and approve role assignments before onboarding users.

### Staff permissions

Provision the first owner with the existing bootstrap procedure. For an additional employee, use the
same protected stdin format with `node dist/bootstrap-admin.js <host/database> <mode> --staff`.
The command creates a disabled account and does not promote existing users. The owner checks the
staff ID and masked phone suffix under «بازبینی دسترسی‌ها» and reauthenticates to grant a role.
Staff use the admin sign-in and second factor. Each grant lasts 90 days. Reassignment or disabling
revokes existing sessions. An owner cannot change their own role through this interface.

| Role | Allowed work |
| --- | --- |
| SUPPORT | Read cases and respond to the requester. Escalate bank decisions to finance |
| FINANCE | Read transactions and orders, record verified ledger operations |
| LICENSE | Review clinician applications, verify evidence and make licensing decisions |
| MODERATOR | Read pending review text without clinical records, approve or reject |
| OWNER | Manage the clinic, media, access, audit and all of the above |
| Verified clinician | Read individual related charts through POST /auth/chart, write own notes and exercises |
| Patient | Manage own profile, optional medication disclosure and exercise feedback |

No role can issue or alter medication orders through the workspace. Retained medication rows are
historical. A patient's self-report stays private unless the patient enables sharing with related
clinicians. Any appointment establishes that relationship, including a cancellation. Withdrawing
permission affects subsequent reads. ChartAccess records reads. ClinicalRevision holds sensitive
version history separately from the administrative log. Restrict backups and agree on retention
and access review with the clinic. Do not export clinical revisions in ordinary admin reports.

### Daily checks

- Keep the maintenance worker running. A clinician gets a panel warning within 30 days of expiration.
  Review renewal evidence before granting a new term. Hiding a listing does not end clinical access.
  For a suspended, revoked or expired practitioner, inspect CONTINUITY cases in the support queue.
  Verify the patient’s preference, coordinate a new appointment or wait for renewal, refer payment
  issues to finance and record the response. No automatic transfer of a chart, cancellation or refund.
- Review outstanding results and exercise feedback on the clinician dashboard. Completion counts
  describe exercise activity only. A conflicting edit is rejected instead of replacing a newer version.
- Use «رسانه و مجوز» to preview the audio, verify distribution rights and record the public license
  description. Production suppresses unlicensed playback. Clear the audio address to stop playback
  without deleting the transcript. Confirm rights, publication dates and playback before release.
  Paid workshop registration remains disabled.

## Registration and access

- Patients follow /signup → optional questions → /signup/details. Skipping is supported. Username supplies the patient display name. Answers require consent, a matching active version, question and option IDs or in-range integer scales. Published definitions are immutable through the API. Publication creates a new version. Disabling the current version does not revive an older form.
- /professional collects legal name, license, optional membership, degree, study field, specialty, province, city, hourly fee in toman and consent. Registration and login share the phone component. Persian and Arabic digits normalize to Latin, and Iranian mobile prefixes normalize to ten digits beginning with 9. License and membership accept numeric identifiers with leading zeros normalized. Confirm the format with the regulator before accepting alternative identifiers.
- POST /api/auth/otp and /verify under that prefix bind a three-minute, one-use, five-attempt challenge to the phone and purpose (signup, login or professional). Resend interval is 90 seconds. A unique phone cannot acquire a second role. The server creates the user and profile in a transaction. An eight-hour opaque session is checked against current role and status. GET session, GET sessions, POST sessions/revoke-others and POST logout support restoration and revocation.
- A limited DOCTOR has GET/POST /api/auth/application for status and requested corrections or initial completion of a legacy profile. No patient workspace, consultations or new bookings. GET/PATCH workspace, GET availability, POST checkout and POST workshops remain behind role and ownership checks. The legacy CLI is restricted to development fixtures. Production rejects development credentials and simulated records. Run ordinary UI tests without the demo selector.

Administrators sign in separately at `/admin` using a password and a single-use code. The admin session lasts 30 minutes. Writes require reauthentication and an audit record. Never use a real clinical record for training.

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
$env:LOCAL_FIXED_OTP = ''
$env:RK_BROWSER_PORT = '5186'
Push-Location backend
try {
  npm.cmd run verify
  if ($LASTEXITCODE) { throw 'Verification failed' }
  npm.cmd run test:rehearsal
  if ($LASTEXITCODE) { throw 'Rehearsal failed' }
} finally {
  Pop-Location
  docker stop $name
}
```

Run the checks from the repository root after installing both packages. Use Chrome and an isolated loopback `TEST_DATABASE_URL` ending in `_test`. Set `RK_MATRIX=1` for the full responsive suite. Close the test terminal to discard overrides.

Verify builds both packages and exercises frontend lint, tests, selector exclusion, Prisma, TypeScript, integration and browser workflows. Rehearsal requires a current backend build. It generates two new MySQL 8.4 containers on random loopback ports, migrates only its own fresh database, adds synthetic records, pipes a logical backup in memory to the second server, then verifies schema, data, startup, a Node shutdown event and the compiled application over locally trusted HTTPS. It measures three synthetic read workloads. It stops the two containers and retains their synthetic state. No input database address is accepted. Do not share test containers, certificates or output logs.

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
| GET /auth/payments | Patient-only receipts, optional page and status filter. GET /auth/payments/:requestId retrieves a single receipt |
| POST /auth/visit-help | Open or reuse a support case for the owner's order or appointment |
| POST /auth/move-visit | Atomic same-clinician move with unchanged duration and fee, checked against expectedStart |
| GET, POST /auth/waiting | Read, opt in or withdraw a one-time availability request |
| POST /auth/checkout | UUID requestId, doctorId, Jalali date, startTime, endTime, type, typeKey and expectedAmount (IRT). Server reprices and verifies |
| /dev-auth | Development-only legacy login, workspace and availability |

The appointment calendar preserves the original wall-clock representation. The scheduled Gregorian date and time fields encode Tehran civil time in UTC-shaped values. Resolution, session expiration, payment checks and notification instants are actual timestamps. Avoid interpreting clinicStartMs as a real UTC instant. See [appointment behavior](frontend/src/pages/readme.md).
