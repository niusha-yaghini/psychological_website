# Ravankook • Three-role operating guide

## Synthetic local training workspace

The [local guide](LOCAL_CLINIC.md) covers the six directory profiles, five simulated patients and separate local administrator. Admin account details include contact fields, working calendars and an eligibility flag for synthetic detail. POST /api/admin/training-file requires the admin session, X-Account, origin, password confirmation and a marked synthetic account. It records TRAINING_DETAIL and returns training histories only in the local sandbox or isolated test suite. Ordinary account queries continue to omit clinical histories. The production guard excludes development clinicians, sandbox payments and local administrators. Never import real clinical data into the training schema.

The application remains a single Express service and a React SPA with MySQL. The baseline had patient signup and a restricted operator path for creating clinicians. The ADMIN enum was insufficient for administrator access. This revision adds reviewed enrollment and separate management sessions. There is no public role picker granting privileges.

## Registration and access

- Patients follow /signup → optional questions → /signup/details. Skipping is supported. Username supplies the patient display name. Answers require consent, a matching active version, question and option IDs or in-range integer scales. Published definitions are immutable through the API. Publication creates a new version. Disabling the current version does not revive an older form.
- /professional collects legal name, license, optional membership, degree, study field, specialty, province, city, hourly fee in toman and consent. Registration and login share the phone component. Persian and Arabic digits normalize to Latin, and Iranian mobile prefixes normalize to ten digits beginning with 9. License and membership accept numeric identifiers with leading zeros normalized. Confirm the format with the regulator before accepting alternative identifiers.
- POST /api/auth/otp and /verify under that prefix bind a three-minute, one-use, five-attempt challenge to the phone and purpose (signup, login or professional). Resend interval is 90 seconds. A unique phone cannot acquire a second role. The server creates the user and profile in a transaction. An eight-hour opaque session is checked against current role and status. GET session, GET sessions, POST sessions/revoke-others and POST logout support restoration and revocation.
- A limited DOCTOR has GET/POST /api/auth/application for status and requested corrections or initial completion of a legacy profile. No patient workspace, consultations or new bookings. GET/PATCH workspace, GET availability, POST checkout and POST workshops remain behind role and ownership checks. The legacy CLI is restricted to development fixtures. Production rejects development credentials and simulated records. Run ordinary UI tests without the demo selector.
- Active verified professionals use the available features for free. Fees on appointments remain separate. Visibility controls discovery and new bookings. Hiding alone preserves authorized care. Account suspension invalidates sessions and does not grant professional eligibility on reactivation. Future plans must intersect with authorization and eligibility, never override them.

## Manual verification for Iran

Persian UI, Tehran scheduling, Iranian mobiles, Jalali presentation and toman pricing support this target. The [official lookup](https://my.pcoiran.ir/member/) exposes search or result fields for names, membership, license type and number, education, specialty and province. [The organization](https://pcoiran.ir/) and its [public notice](https://telegram.me/s/pcoiran_official/2256) are reference points. No authorized third-party automation contract, credentials, completeness guarantee for restrictions or proof of applicant ownership was established. No real search, scraping, credential submission or automated verification was performed.

1. Open the pending psychologist in /admin. Compare the official record, legal name, license number, field, specialty and permitted services. Establish identity and license ownership independently by an authorized procedure. An OTP only establishes phone control. Membership, a screenshot or a matching number alone is insufficient.
2. Confirm current practice rights, expiry, suspension, revocation, restrictions and eligibility for remote services. If the portal cannot establish these, require a direct official answer. Record the actual source, minimal reference, result and nonclinical internal note. Send a separate applicant-safe message. On outage or uncertainty leave pending or request correction. Never invent an expiry.
3. Approval requires a pending revision, explicit ownership and scope attestations, the normalized number, official source, MATCH and a future validity boundary. The last valid Gregorian day is inclusive at Tehran UTC+03:30. A unique reservation prevents duplicate approved licenses. Pending competing claims require review. The application cannot authenticate a human reviewer’s assertions. Confirm authorized reviewers and the evidence standard before launch.
4. PENDING can become VERIFIED, REJECTED or CORRECTION. A document request is a correction. Resubmission advances the revision and returns to PENDING. VERIFIED can be hidden, shown, suspended or returned for review. EXPIRED is derived at request time. Recheck from expired, suspended, rejected or verified returns to pending. A reserved license can be revoked, which is terminal through this interface. Existing verified reservations remain protected during later review. Use separate account suspension when needed.
5. Preserve prior appointments, payments and history. On loss of authority, immediately check future appointments, notify affected parties through an approved channel, disable external meeting access, arrange continuity and escalate refunds or disputes. There is no automatic cancellation, transfer, refund, periodic authority lookup or recall of previously disclosed links. Establish the escalation owner and review cadence before accepting real patients.

Optional evidence is disabled without EVIDENCE_KEY, an independently generated random 32-byte key represented as 64 hex characters. Supply it only through the server secret manager. Accept one requested JPEG or PNG up to 2 MiB and 16 million input pixels. Decode, rotate and re-encode without original metadata, encrypt with AES-256-GCM bound to doctor ID. A reauthenticated administrator can view a pending scan, with an audit record. Encrypted scans persist after decision. No automatic erasure or key migration. Resolve custody, rotation, retention and deletion rules first. Never place credentials, raw IDs, clinical text or document copies in notes or support tickets.

## Initial operator

From backend after installation, generation, migration and build, check NODE_ENV and DATABASE_URL in the intended private environment. Development requires loopback and a schema containing a separate local, demo or test segment. Production validates the full provider configuration. No existing account is promoted. Setup refuses a second administrator. Keep setup privileges separate from the web service.

PowerShell 7 example for a dedicated local schema. Replace the target and port with the verified host, explicit port and schema from that environment. Enter the authorized phone and unique password using private prompts, with no transcription or diagnostic capture. No secret belongs in arguments or a file.

~~~powershell
$target = '127.0.0.1:3306/rk_local'
$mode = 'development'
$phone = Read-Host 'Administrator phone' -AsSecureString
$pw = Read-Host 'Unique password, 14 to 128 characters' -AsSecureString
try {
  @{phone=($phone | ConvertFrom-SecureString -AsPlainText)
    password=($pw | ConvertFrom-SecureString -AsPlainText)} |
    ConvertTo-Json -Compress | node dist/bootstrap-admin.js $target $mode
  if ($LASTEXITCODE) { throw 'Setup failed' }
} finally {
  $phone.Dispose()
  $pw.Dispose()
  Remove-Variable phone,pw
}
~~~

Only use terminal codes on private development machines. Bootstrap was tested on disposable schemas. No persistent administrator was provisioned for the clinic. The application has no ability to remove, suspend or promote administrators. Establish controlled out-of-band recovery and credential rotation before release.

## Administrator contracts

All paths below are under /api/admin. Login requires POST challenge then POST verify with the password and single-use code. Passwords are salted and derived with scrypt. A separate HttpOnly 30-minute cookie uses the Secure host prefix in production. GET session restores identity. POST logout revokes it. Requests check active administrator role and environment, X-Account after restoration, and exact origin plus JSON for writes. Database request limits apply to login and writes. Other POSTs require password confirmation and an action-specific data object.

| Surface | Operations and constraints |
|---|---|
| GET overview | Current counts, date-filtered activity and recent audit events, DB response time stamp, unresolved appointments, cases and late payment checks. Job finish times, failures and HTTP server errors describe this process since start only. No raw diagnostics. |
| GET list/{section} | patients, doctors, appointments, transactions, orders, notices, support, audit. Pages of 12, ID ordering, section-specific query and state filters. Date ranges on appointments, payments and audit. |
| GET account/{user ID} | Operational profile, credential review history, appointment totals, paid and completed-paid volume and recent support. No answers, session notes, private messages, prescriptions, credentials or payment secrets. |
| POST review, evidence | Revision-checked decisions and audited access to a requested scan. A review stores reviewer, time, source, result, decision, license, specialty and internal note. |
| POST action/{operation} | account suspension or reactivation, notice, support and resolve. Use an appointment-linked case for disputes and ERASURE for privacy review. No clinical edit, hard delete, direct payment mutation or refund. |
| GET configuration and POST action/{operation} | contact, announce, withdraw, workshop registration availability, publish and publication. The questionnaire editor handles order, choices and scales. No general CMS or FAQ model. |

Audit events include actor when known, request ID, action, entity, target, timestamp and coded reason where applicable. Review notes are separate. Grant the runtime account only SELECT and INSERT on AdminEvent. Restrict database operators and export events to approved protected storage before launch. An append-only application interface alone cannot prevent a privileged database operator from altering data.

Migration 20261228060000_professional_admin adds ProfessionalApplication, ProfessionalEvidence, ProfessionalReview, AdminCredential, AdminEvent, SupportCase and Announcement. Apply all 12 migrations to an isolated database first. Back up and rehearse restoration before any separately approved real migration. No automatic approval of previous doctors. No live application database was migrated.

Total PAID volume and completed PAID service value are gross transaction aggregates. No commission, net earnings, bank settlement or platform revenue rule was assumed. Reconcile REVIEW orders with provider evidence under a separately approved process. Notification status means stored or read in the application. External delivery is separate.

Before release obtain independent Iranian professional and legal confirmation for platform authorization, remote care, patient consent, identity checks, privacy, retention, erasure, incident handling and continuity of care. Obtain explicit written automation permission, documented fields, credentials, test environment, error semantics and rate limits before considering a provider integration.
