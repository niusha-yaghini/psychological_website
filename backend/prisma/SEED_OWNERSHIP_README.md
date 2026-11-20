# Seed Data Ownership and Synchronization

This document explains how canonical initial data is managed in Prisma Seed and which values Seed may change.

## 1. Sources of truth

- MySQL is the source of truth for application records at runtime.
- Canonical initial definitions live in `backend/prisma/initial-data/` and are assembled by `index.ts`.
- `backend/prisma/seed.ts` maps those definitions to Prisma.
- `backend/prisma/seed-sync.ts` applies only the fields explicitly owned by Seed.
- Runtime changes must go through the application API. Editing a canonical definition does not change the database until an explicit Seed command is run.
- Application startup must not run Seed automatically.

## 2. Ownership rules

Seed ownership is field-level, not table-level. A row can contain both canonical fields and runtime-owned fields.

| Entity | Fields reapplied by an explicit Seed run | Values preserved / create-only |
|---|---|---|
| User | None after creation | Role, phone, activation and verification state |
| DemoIdentity | Local selector phone | Stable User mapping |
| Doctor | `fullName`, `specialty`, `bio`, `image`, `experienceYears`, `pricePerHour`, `availableDays` and `availableTimes` | User link and rating aggregates |
| Patient | Name, gender, birth date, email, address, emergency contact and relation | User link, join date, status and `profileDetails` (including medical JSON and clinician notes) |
| Appointment | Start/end, duration, type/key, online flag and quoted price | Doctor/patient links, lifecycle status, legacy disposition, cancellation metadata and meeting link |
| Exercise | Title, description, type, category, icon, priority, due date and instructions | Appointment/doctor links, assignment date, completion time, progress and completion flag |
| SessionNote | Content for the canonical notes | Appointment and doctor links. Runtime-created notes remain unmanaged. |
| Medication | Name, dosage, frequency, notes, dates and active flag | Prescriber and patient links |
| Notification | Type, title, message and action | Recipient, creation time, read state, legacy type, and appointment and runtime links |
| Transaction | No fields are reapplied after creation | Appointment, amount, payment state, method, provider tracking, booking key and paid time |
| Review | No initial reviews | Runtime reviews and moderation |
| Workshop | Title, description, schedule, time, location, price, capacity, media, tags, syllabus and upcoming flag | Registration count |
| Podcast | Title, description, publish date, duration, audio URL, latest flag and episode number | Runtime and unspecified fields |
| Clinic | Name, address, phones, working hours and map link | Runtime and unspecified fields |
| SiteSettings | Canonical public social links and contact details | Unspecified fields |
| UserSettings | None after creation | All user preferences |
| Questionnaire / Question | Questionnaire title, version and active flag. Question questionnaire ID, content, options, order, scale and required flag | Response/answer records and unspecified fields |

The supplied policy and the existing allowlist agree that `Doctor.fullName` is canonical. Reseeding restores the canonical name and retains rating aggregates. SeedRecord is synchronization metadata keyed by source key. QuestionnaireResponse and QuestionAnswer are runtime data and have no Seed definitions.

## 3. How synchronization works

- Each Seed-owned row is tracked by `SeedRecord`, using a stable source key, Prisma model, target row ID, dataset version, last-applied owned fields and synchronization timestamp.
- Keep source keys stable across dataset versions. The default dataset version is 2. Increment it when publishing a new canonical dataset version.
- Seed validates identifiers, references, profile mappings and canonical confirmed intervals before writing. It checks the resulting confirmed intervals against persisted records again before committing.
- Seed runs in a transaction. The implementation uses serializable transaction semantics for synchronization.
- Only explicitly listed owned fields present in a definition are applied.
- An explicit Seed run reapplies canonical values for owned fields, even if someone manually changed those fields in MySQL.
- If an owned nullable field should be cleared, the definition must explicitly set it to `null`.
- Unchanged rows should not be updated, and their Seed metadata should not be needlessly changed.
- A field not owned by Seed must not be overwritten by reseeding.
- A matching untracked legacy row or a tracked row missing from the database must stop synchronization for explicit reconciliation. Seed must not assume that an existing row is Seed-owned.
- Removing a definition retires its Seed key. It does not delete the corresponding database row. The row and its runtime data remain; the retired key is reported and no longer synchronized.
- Reintroducing a retired stable key should reconnect to the same database row, subject to the synchronizer's integrity checks.

## 4. Running Seed

Run commands from `backend/` after configuring an authorized MySQL target and Prisma environment. Verify the exact target and check existing data before applying migrations. Never silently switch targets. Migration authorization does not authorize Seed. Run Seed only with separate authorization.

1. Start MySQL and configure `DATABASE_URL` and `SHADOW_DATABASE_URL`.
2. Deploy migrations and generate the Prisma client:
   - `npx prisma migrate deploy`
   - `npx prisma generate`
3. Run the appropriate explicit Seed command:
   - `npm run db:seed` — public canonical data.
   - `npm run db:seed:demo` — public data plus local demo identities and clinical demo records.
4. Start the backend and frontend separately. Seed is not an application-startup task.

Demo Seed requires `NODE_ENV=development`, `ENABLE_DEMO_API=true` and a dedicated loopback schema named `*_demo` or `*_demo_<suffix>`. The exact primary development target `localhost:3306/psychological_clinic` also accepts the demo command with `ENABLE_PRIMARY_DEMO_API=true` and explicit Seed authorization. DATA-03 ran it once after backup, reset and migration. The fresh-demo command still requires a separate empty demo schema. Do not point demo commands at genuine clinical or production records.

## 5. Safe change procedure

When changing canonical data:

1. Find the entity definition under `backend/prisma/initial-data/`.
2. Check its stable source key and references.
3. Decide whether the changed field is genuinely canonical or runtime-owned. Do not add runtime state to the Seed allowlist merely to make a fixture look current.
4. If changing ownership, update the synchronizer, integration tests and this README together.
5. If a nullable owned field must be cleared, set it explicitly to `null`.
6. Run Seed validation and the DATA-01 integration suite against an isolated disposable database.
7. Verify both first-time Seed and repeat Seed. Confirm that runtime-owned values remain unchanged.
8. Review the Seed report for retired definitions, conflicts and reconciliation requirements.
9. Never reset, truncate or delete runtime records as a shortcut for synchronization.

## 6. Required regression checks

At minimum, test that:

- Invalid identifiers, orphan references, wrong notification recipients and overlapping confirmed appointments are rejected before Seed writes.
- Re-running unchanged definitions creates or updates no rows unnecessarily and leaves Seed ledger metadata stable.
- Changing an owned field reapplies its canonical value.
- Changing a runtime-owned field survives reseeding.
- Runtime-created appointments, exercises, notes, reviews, notifications and payment records survive reseeding.
- Read state, exercise progress/completion, workshop registration counts and payment state survive reseeding.
- Removing a definition retires its key without deleting the database row.
- A missing tracked row or an untracked matching legacy row fails safely and requests explicit reconciliation.

## 7. Initial data inventory and historical reconciliation

The following inventory records the DATA-01 import. References to earlier fixture records describe historical inputs. Their original tracked source can be inspected at Git revision `cbaf66a`. The demo selector mappings are maintained in [identities.ts](initial-data/identities.ts). The original phone roles come from revision `f01840c`. DEMO-01 established the specific clinician profile mappings.

| Collection | Previous definitions and counts | ID and relationships | Classification, active consumer and migration |
| --- | --- | --- | --- |
| Users and demo identities | Historical Login had 3 patient and 3 clinician numbers. Prisma seed had 4 placeholder clinician users and 6 placeholder patient users. | Unique User phone. DemoIdentity has a separate unique local phone and links to one user. | 4 inert clinician placeholder users in public seed. Demo adds 6 patient users and 6 local identities. Development Login reads identity from MySQL. No OTP, verified flag or server session. |
| Clinicians | 3 booking clinicians, 1 featured public doctor and 1 detailed profile projection in old fixtures. Prisma seed held 4 clinicians. | Doctor IDs 1–4 and unique user ID. | 4 public records in Landing. Demo uses the same doctor rows for availability and pricing. No public credential, user ID, contact phone or clinical join in the Landing doctor projection. |
| Patients and profiles | 6 browser patients IDs 101–106, one detailed aggregate profile. Prisma IDs 1–6 already used the same identities. | Patient ID, unique user ID, appointment history for clinician relationships. | 6 demo patients. Retain database IDs 1–6. Patient 1's supported profile details were migrated. Snapshot counters are derived instead of seeded. Placeholder contact details are separate from Login. |
| Appointments | 9 patient and 14 clinician legacy rows with one overlap. Shared browser and Prisma seeds each contained 22 reconciled slots. | Stable Prisma initial appointment IDs. Patient and clinician FK plus start/end. | 22 demo appointments. All 22 slots match by patient, clinician, date and interval. Prior shared browser IDs were a different numbering scheme. The overlapping browser appointment 10 maps to persisted appointment 18. |
| Sessions and notes | Sessions were appointment projections. Two clinician note records in both datasets. | One SessionNote per appointment, linked to clinician. | 2 demo notes. Read by the clinician only. Patient uses the appointment for countdown, meeting link and history. |
| Exercises | Shared browser fixtures held 6 exercises, including two distinct same-title items on the merged appointment. The previous Prisma seed held 4. | Explicit immutable initial keys within an appointment, DB autoincrement exercise IDs and clinician FK. | All 6 seeded. The two missing exercise definitions were recovered. Their absent assignment date and priority use the appointment date and schema default semantics. Patient and clinician updates address the same rows. |
| Reviews | 3 legacy approved summaries have no appointment ID. The old database seed did not fabricate Review rows. | Review must reference exactly one known appointment. | 0 seeded. Legacy review records remain identifiable in Git, section `reviews`, IDs 1–3. Runtime patient reviews reference completed appointments. Desired historical matches must be explicitly reviewed before import. |
| Notifications | 7 browser notices and zero clinician starter notices. No notices in old Prisma seed. | Seed notice ID, user recipient FK and optional appointment FK. | 7 demo notices retain their seed IDs. Unverifiable event notices are archived as general notices. Runtime booking, cancellation, exercise and note operations emit linked records. |
| Medications and private patient records | 6 legacy prescriptions, 5 in relational seed. One lists a general practitioner without a clinic doctor ID. | Medication row, stable initial key, patient and clinician FKs. | 5 migrated. The unresolved legacy patient 102 medication row, prescriber “دکتر عمومی”, remains in Git under `doctorPatientsList`. No clinician assignment was guessed. |
| Payments | 3 explicitly marked appointment payment states. | Transaction points to appointment. | 3 demo transactions. Demo booking writes separate paid transactions. The manual accounting flag applies only to eligible completed records without a booking key. |
| Workshops | 5 in both legacy and Prisma definitions, overlapping with differing display text or flags. | Stable source ID independent of title and date. | 5 public rows from the database-seed version, consumed by Landing. Registration totals are runtime-owned. Price and capacity are canonical. |
| Podcasts | 3 in both data sources. | Stable source ID and published date. | 3 database-seed rows exposed by Landing. Playback remains unwired. |
| Clinics | 2 in both data sources. | Stable source ID, DB clinic ID. | 2 database-seed rows displayed by Landing. Public contact fields are canonical. |
| Social links and contact | One legacy object and one Prisma SiteSettings singleton. | SiteSettings ID 1. | 1 public row exposed through the existing socialMedia envelope. Public site settings are canonical. |
| Account settings | Separate runtime browser defaults and Prisma settings definitions. | One UserSettings per user. | 10 demo settings rows for 4 clinicians and 6 patients. Patient channel preferences are migrated. Settings are create-only and API edits persist. |
| Questionnaire | 5 equivalent browser/seed definitions with inconsistent required flags. No response fixtures. | Questionnaire ID 1, question seed ID independent of display order, question ID in responses. | 1 public questionnaire and 5 questions. Existing UX-01 skips remain optional. GET /api/onboarding provides content. Draft answers stay in memory until T05/T07 define persistence. |
| Runtime records | Formerly local mutation projections. Real accounts and production clinical workflows remain future work. | All runtime rows use DB IDs and relationships. | Development writes persist to the dedicated DB. Runtime appointments, notes, reviews, exercises, notifications, medication, transactions and settings changes are outside seed updates. |

The 22 appointment IDs and times were preserved, and the confirmed intervals passed overlap checks. Legacy approval requests 2, 6, 9, 10, 11 and 12 and no-show 19 retain their original disposition alongside their operational state. The old therapist name is excluded from the patient projection. Clinicians are derived from appointment links, while existing medical detail remains intact. The nullable podcast cover column is retained for schema compatibility and omitted from the public projection.

### Notification audit

| Initial ID | Decision |
| --- | --- |
| 1 | Archived as a general notice. The referenced next-day time has no verified appointment key. |
| 2 | Archived as a general notice. Legacy doctor approval does not prove payment or identify a reliable booking event. |
| 3 | Archived as a general notice. The cancellation reason and appointment link could not be verified. |
| 4 | Archived as a general notice. The note notice has no historical appointment or note key, and private clinical notes stay clinician-only. |
| 5 | Archived as a general notice. The stated date and time do not have a verified match for the recipient. |
| 6 | Preserved as a general weekly booking prompt. No event link is required. |
| 7 | Archived as a general notice. The described same-day appointment could not be verified. |

New booking and cancellation notifications target both appointment participants. Exercise assignment targets the owning patient. Session-note creation produces a linked notice for the treating clinician, who can access the private note. Notification supports an appointment FK. Exercise and note notices therefore link through their appointment. The doctor dashboard's existing contextual reminder uses the appointment ID. Persisted reminder scheduling remains future work.

## 8. Related documentation

Keep this file beside `backend/prisma/seed.ts` as the operational explanation of Seed ownership. See [AGENTS.md](../../AGENTS.md) for runtime architecture and [the roadmap](../../DEVELOPMENT_ROADMAP.md#4-verification-record) for verification evidence.
