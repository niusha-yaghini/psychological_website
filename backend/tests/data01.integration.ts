import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import mariadb from "mariadb";

const existing = new URL(process.env.TEST_DATABASE_URL ?? "");
assert.ok(existing.pathname.endsWith("_test"), "Use a dedicated TEST_DATABASE_URL ending in _test");
if (!["localhost", "127.0.0.1", "[::1]"].includes(existing.hostname)) {
  throw new Error("DATA-01 integration requires a local MySQL server.");
}
const database = `ravan_data01_demo_${randomBytes(6).toString("hex")}`;
const upgradeDatabase = `${database}_upgrade`;
const admin = await mariadb.createConnection({
  host: existing.hostname, port: Number(existing.port || 3306),
  user: decodeURIComponent(existing.username), password: decodeURIComponent(existing.password),
  allowPublicKeyRetrieval: true,
  multipleStatements: true,
});
try {
  await admin.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`CREATE DATABASE \`${upgradeDatabase}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`USE \`${upgradeDatabase}\``);
  const migration = (name: string) => readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8");
  await admin.query(migration("20261110093307_init"));
  await admin.query(migration("20261120000000_data_01"));
  await admin.query(`
    INSERT INTO User (id, phone, role, updatedAt) VALUES
      (1, '9000000001', 'DOCTOR', NOW()), (2, '9000000002', 'PATIENT', NOW());
    INSERT INTO Doctor (id, userId, fullName, specialty, updatedAt) VALUES (1, 1, 'Doctor', 'Specialty', NOW());
    INSERT INTO Patient (id, userId, fullName, updatedAt) VALUES (1, 2, 'Patient', NOW());
    INSERT INTO Appointment (id, doctorId, patientId, type, startAt, endAt, durationMinutes, status, updatedAt) VALUES
      (1, 1, 1, 'Session', '2026-01-01 10:00', '2026-01-01 11:00', 60, 'PENDING', NOW()),
      (2, 1, 1, 'Session', '2026-01-01 10:00', '2026-01-01 11:00', 60, 'NO_SHOW', NOW()),
      (3, 1, 1, 'Session', '2026-01-01 10:00', '2026-01-01 11:00', 60, 'COMPLETED', NOW());
    INSERT INTO SessionNote (appointmentId, doctorId, content, updatedAt) VALUES (3, 1, 'Historical note', NOW());
    INSERT INTO \`Transaction\` (appointmentId, amount, status, trackingCode, updatedAt)
      VALUES (1, 100, 'PAID', 'old receipt', NOW());
    INSERT INTO Notification (userId, appointmentId, type, title, message, readAt)
      VALUES (2, 1, 'CONFIRMED', 'Old approval', 'Old approval body', '2026-01-01 10:00');
    INSERT INTO DemoPatientAssignment (doctorId, patientId) VALUES (1, 1);
    INSERT INTO SeedRecord (sourceKey, model, recordId, datasetVersion, lastApplied) VALUES
      ('demo:patient:1:assignment', 'demoPatientAssignment:1', 1, 1, '{}'),
      ('demo:appointment:1', 'appointment', 1, 1, '{}');
  `);
  await admin.query(migration("20261120010000_booking_lifecycle"));
  assert.equal((await admin.query(`SELECT TABLE_NAME FROM information_schema.KEY_COLUMN_USAGE
    WHERE REFERENCED_TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'DemoPatientAssignment'`)).length, 0);
  await admin.query(migration("20261120020000_remove_demo_roster"));
  await admin.query(migration("20261120030000_appointment_followups"));
  await admin.query(migration("20261228000000_identity_checkout"));
  await admin.query(migration("20261228010000_checkout_holds"));
  await admin.query(migration("20261228020000_role_and_medication"));
  await admin.query(migration("20261228030000_clinic_workflows"));
  await admin.query(migration("20261228040000_reminders_and_decisions"));
  await admin.query(migration("20261228050000_request_windows"));
  await admin.query(migration("20261228060000_professional_admin"));
  const retained = await admin.query("SELECT id, status, legacyStatus FROM Appointment ORDER BY id");
  assert.deepEqual(retained.map((row: { id: number; status: string; legacyStatus: string | null }) =>
    [row.id, row.status, row.legacyStatus]), [[1, "CANCELLED", "PENDING"], [2, "CANCELLED", "NO_SHOW"], [3, "COMPLETED", null]]);
  const [payment] = await admin.query("SELECT appointmentId, status, trackingCode, bookingKey FROM `Transaction`");
  assert.deepEqual([payment.appointmentId, payment.status, payment.trackingCode, payment.bookingKey], [1, "PAID", "old receipt", null]);
  const [notice] = await admin.query("SELECT appointmentId, type, legacyType, title, message, readAt FROM Notification");
  assert.equal(notice.appointmentId, 1);
  assert.equal(notice.type, "SYSTEM");
  assert.equal(notice.legacyType, "CONFIRMED");
  assert.equal(notice.title, "Old approval");
  assert.equal(notice.message, "Old approval body");
  assert.ok(notice.readAt);
  assert.equal((await admin.query("SELECT appointmentId FROM SessionNote"))[0].appointmentId, 3);
  assert.equal((await admin.query("SHOW TABLES LIKE 'DemoPatientAssignment'")).length, 0);
  assert.deepEqual((await admin.query("SELECT sourceKey FROM SeedRecord")).map((row: { sourceKey: string }) => row.sourceKey),
    ["demo:appointment:1"]);
} finally {
  await admin.end();
}
console.info(`Using new isolated schema ${database}. Retained after tests.`);
existing.pathname = `/${database}`;
process.env.DATABASE_URL = existing.href;
const shadow = new URL(existing);
shadow.pathname += "_shadow";
process.env.SHADOW_DATABASE_URL = shadow.href;
process.env.NODE_ENV = "development";
process.env.ENABLE_DEMO_API = "true";

function run(script: string[]) {
  const result = spawnSync(process.execPath, script, { stdio: "inherit" });
  assert.equal(result.status, 0, script.join(" "));
}

function probeProductionRoutes(expectedDoctors: number, seeded = false) {
  const probe = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { once } from "node:events";
    import app from "./src/app.ts";
    import { prisma } from "./src/config/prisma.ts";
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const base = "http://127.0.0.1:" + server.address().port + "/api";
      assert.equal((await fetch(base + "/dev-auth/login", { method: "POST" })).status, 404);
      assert.equal((await fetch(base + "/dev-auth/workspace")).status, 404);
      const response = await fetch(base + "/landing");
      assert.equal(response.status, 200);
      const { data } = await response.json();
      assert.equal(data.doctors.length, ${expectedDoctors});
      if (${seeded}) {
        const { checkSchema } = await import("./src/services/readiness.ts");
        await assert.rejects(checkSchema(true), /Development records/);
        assert.ok(data.doctors.every(item => item.fullName.startsWith("Verified fixture ") && !("userId" in item)));
        assert.ok(data.workshops.length > 0 && data.clinics.length > 0);
      } else {
        assert.deepEqual(data.workshops, []);
        assert.deepEqual(data.podcasts, []);
        assert.deepEqual(data.clinics, []);
      }
    } finally {
      server.close();
      await prisma.$disconnect();
    }
  `], { stdio: "inherit", env: { ...process.env, NODE_ENV: "production" } });
  assert.equal(probe.status, 0);
}

function seedScript(name: "db:seed" | "db:seed:demo") {
  const result = spawnSync(process.execPath, [process.env.npm_execpath!, "run", name], {
    stdio: "inherit",
  });
  assert.equal(result.status, 0);
}

run(["node_modules/prisma/build/index.js", "migrate", "deploy"]);
probeProductionRoutes(0);
seedScript("db:seed");
const { prisma } = await import("../src/config/prisma.js");
assert.equal(await prisma.demoIdentity.count(), 0);
assert.equal(await prisma.patient.count(), 0);
assert.equal(await prisma.appointment.count(), 0);
seedScript("db:seed:demo");
assert.equal(await prisma.doctor.count(), 4);
probeProductionRoutes(0, true);
const occupiedReset = spawnSync(process.execPath,
  ["--import", "tsx", "prisma/fresh-demo.ts", "--confirm"], { encoding: "utf8" });
assert.equal(occupiedReset.status, 1);
assert.match(occupiedReset.stderr, /never changes an occupied schema/);
const { seedDatabase } = await import("../prisma/seed.js");
const { initialData } = await import("../prisma/initial-data/index.js");
const { validateInitialData } = await import("../prisma/initial-data/validate.js");
const { default: app } = await import("../src/app.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address !== "string");
const base = `http://127.0.0.1:${address.port}/api`;

async function request(path: string, options: RequestInit = {}, expected = 200) {
  const response = await fetch(base + path, options);
  assert.equal(response.status, expected, path);
  return response.json();
}

const json = (body: unknown, method = "POST", phone?: string) => ({
  method,
  headers: { "Content-Type": "application/json", ...(phone && { "X-Demo-Phone": phone }) },
  body: JSON.stringify(body),
});

try {
  const tracked = await prisma.seedRecord.findMany({ orderBy: { sourceKey: "asc" } });
  const cancelledOverlap = structuredClone(initialData);
  const [first] = cancelledOverlap.appointments;
  const overlapping = { ...first, id: 999, startTime: "10:30", endTime: "11:30" };
  for (const [participants, expected] of [
    [{ patientId: 2, doctorId: 1 }, /overlaps appointment .*same doctor/],
    [{ patientId: 1, doctorId: 2 }, /overlaps appointment .*same patient/],
  ] as const) {
    const conflicting = structuredClone(initialData);
    conflicting.appointments.push({ ...overlapping, ...participants });
    assert.throws(() => validateInitialData(conflicting), expected);
  }
  cancelledOverlap.appointments.push({ ...overlapping, status: "cancelled" },
    { ...overlapping, id: 1000, status: "completed" }, { ...first, id: 1001, startTime: "11:00", endTime: "12:00" });
  assert.doesNotThrow(() => validateInitialData(cancelledOverlap));
  const invalidRelationships: Array<[(data: typeof initialData) => void, RegExp]> = [
    [data => { data.doctors.push(data.doctors[0]); }, /duplicate doctor identifier/],
    [data => { data.appointments[0].doctorId = 999; }, /appointment .*missing doctor 999/],
    [data => { data.appointments[0].patientId = 999; }, /appointment .*missing patient 999/],
    [data => { data.exercises[0].appointmentId = 999; }, /exercise .*missing appointment 999/],
    [data => { data.sessionNotes[0].appointmentId = 999; }, /session note .*missing appointment 999/],
    [data => { data.transactions[0].appointmentId = 999; }, /transaction .*missing appointment 999/],
    [data => { data.medications[0].doctorId = 999; }, /medication .*missing doctor 999/],
    [data => {
      const patientId = data.notifications[0].patientId;
      data.notifications[0].appointmentId = data.appointments.find(row => row.patientId !== patientId)!.id;
    }, /notification .*recipient is outside appointment/],
    [data => { data.questions[0].questionnaireId = 999; }, /question .*missing questionnaire 999/],
  ];
  for (const [mutate, expected] of invalidRelationships) {
    const invalid = structuredClone(initialData);
    mutate(invalid);
    assert.throws(() => validateInitialData(invalid), expected);
  }
  const invalid = structuredClone(initialData);
  invalid.exercises[0].appointmentId = 999;
  await assert.rejects(seedDatabase(false, 3, invalid), /exercise .*missing appointment 999/);
  assert.deepEqual(await prisma.seedRecord.findMany({ orderBy: { sourceKey: "asc" } }), tracked);
  const baseline = await Promise.all([
    prisma.doctor.count(), prisma.patient.count(), prisma.appointment.count(), prisma.exercise.count(),
    prisma.sessionNote.count(), prisma.review.count(), prisma.notification.count(), prisma.medication.count(),
    prisma.transaction.count(), prisma.workshop.count(), prisma.podcast.count(), prisma.clinic.count(),
    prisma.question.count(), prisma.demoIdentity.count(),
  ]);
  console.info("Seed counts (doctors patients appointments exercises notes reviews notifications medications payments workshops podcasts clinics questions identities):", baseline.join(" "));
  const same = await seedDatabase(true);
  assert.equal(same.created, 0);
  assert.equal(same.updated, 0);
  assert.deepEqual(await prisma.seedRecord.findMany({ orderBy: { sourceKey: "asc" } }), tracked);

  const doctorBefore = await prisma.doctor.findUniqueOrThrow({ where: { id: 1 } });
  await prisma.doctor.update({ where: { id: 1 }, data: { fullName: "Edited name", ratingCount: 9 } });
  await seedDatabase(true);
  const doctorAfter = await prisma.doctor.findUniqueOrThrow({ where: { id: 1 } });
  assert.equal(doctorAfter.fullName, doctorBefore.fullName);
  assert.equal(doctorAfter.ratingCount, 9);

  // A late reconciliation failure must roll back earlier canonical updates.
  const changed = structuredClone(initialData);
  changed.doctors[0].fullName = "Must roll back";
  changed.appointments[0].doctorId = 4;
  await assert.rejects(seedDatabase(true, 3, changed), /relationship changed .*doctorId/);
  assert.deepEqual(await prisma.doctor.findUnique({ where: { id: 1 } }), doctorAfter);
  assert.deepEqual(await prisma.seedRecord.findMany({ orderBy: { sourceKey: "asc" } }), tracked);

  const extra = structuredClone(initialData);
  extra.workshops.push({ ...extra.workshops[0], seedId: 999, title: "Untracked workshop" });
  const existingWorkshop = await prisma.workshop.findFirstOrThrow();
  const untracked = await prisma.workshop.create({ data: {
    title: "Untracked workshop", scheduledAt: (await prisma.workshop.findUniqueOrThrow({
      where: { id: tracked.find(row => row.sourceKey === "public:workshop:1")!.recordId },
    })).scheduledAt,
  } });
  await assert.rejects(seedDatabase(true, 3, extra), /Untracked matching record for public:workshop:999/);
  const missing = await prisma.seedRecord.create({ data: {
    sourceKey: "public:workshop:999", model: "workshop", recordId: 99999, datasetVersion: 2, lastApplied: {},
  } });
  await assert.rejects(seedDatabase(true, 3, extra), /Seed-managed record missing for public:workshop:999/);
  await prisma.seedRecord.delete({ where: { sourceKey: missing.sourceKey } });
  assert.ok(await prisma.workshop.findUnique({ where: { id: untracked.id } }));
  assert.deepEqual(await prisma.workshop.findUnique({ where: { id: existingWorkshop.id } }), existingWorkshop);

  const updated = structuredClone(initialData);
  updated.workshops[0].title = "DATA-01 versioned title";
  const version2 = await seedDatabase(true, 3, updated);
  assert.equal(version2.updated, 1);
  const workshop = await prisma.seedRecord.findUniqueOrThrow({ where: { sourceKey: "public:workshop:1" } });
  assert.equal((await prisma.workshop.findUniqueOrThrow({ where: { id: workshop.recordId } })).title, updated.workshops[0].title);

  await prisma.workshop.update({ where: { id: workshop.recordId }, data: { title: "Independent edit", registered: 7 } });
  updated.workshops[0].title = "DATA-01 version three";
  updated.workshops[0].registered = 0;
  const version3 = await seedDatabase(true, 4, updated);
  assert.equal(version3.updated, 1);
  const saved = await prisma.workshop.findUniqueOrThrow({ where: { id: workshop.recordId } });
  assert.equal(saved.title, updated.workshops[0].title);
  assert.equal(saved.registered, 7);
  const retired = structuredClone(updated);
  retired.workshops = retired.workshops.filter(({ seedId }) => seedId !== 1);
  await seedDatabase(true, 5, retired);
  assert.ok(await prisma.workshop.findUnique({ where: { id: workshop.recordId } }));
  await prisma.workshop.update({ where: { id: workshop.recordId }, data: { title: "Retired edit" } });
  await seedDatabase(true, 5, retired);
  assert.equal((await prisma.workshop.findUniqueOrThrow({ where: { id: workshop.recordId } })).title, "Retired edit");
  await seedDatabase(true, 5, updated);
  assert.equal((await prisma.seedRecord.findUniqueOrThrow({ where: { sourceKey: workshop.sourceKey } })).recordId, workshop.recordId);
  assert.equal((await prisma.workshop.findUniqueOrThrow({ where: { id: workshop.recordId } })).title, updated.workshops[0].title);

  const patient = "9123456789";
  const doctor = "9012345678";
  for (const [phone, role, profileId] of [
    ["۹۱۲۳۴۵۶۷۸۹", "PATIENT", 1], ["٩١٣٤٥٦٧٨٩٠", "PATIENT", 2], ["9145678901", "PATIENT", 3],
    ["9012345678", "DOCTOR", 1], ["9023456789", "DOCTOR", 2], ["9034567890", "DOCTOR", 3],
  ] as const) {
    const login = await request("/dev-auth/login", json({ phone }));
    assert.equal(login.data.role, role);
    assert.equal(login.data.profileId, profileId);
  }
  await request("/dev-auth/login", json({ phone: "9999999999" }), 404);
  await request("/dev-auth/login", json({ phone: "bad" }), 400);
  await request("/dev-auth/workspace", {}, 403);

  const landing = await request("/landing");
  assert.equal(landing.data.doctors.length, 4);
  assert.ok(landing.data.workshops.length && landing.data.clinics.length && landing.data.podcasts.length);
  assert.ok(landing.data.doctors.every((row: object) => !("userId" in row) && !("phone" in row)));
  assert.equal((await request("/onboarding")).data.length, 5);

  const patch = (phone: string, kind: string, row: object, expected = 200) =>
    request("/dev-auth/workspace", json([{ kind, row }], "PATCH", phone), expected);
  const workspace = (phone: string) => request("/dev-auth/workspace", { headers: { "X-Demo-Phone": phone } });

  const { canPatientCancelAt, dateTime } = await import("../src/utils/clinicDates.js");
  const now = dateTime("1500/01/01", "10:00");
  assert.equal(canPatientCancelAt(dateTime("1500/01/02", "10:01"), now), true);
  assert.equal(canPatientCancelAt(dateTime("1500/01/02", "10:00"), now), false);
  assert.equal(canPatientCancelAt(dateTime("1500/01/02", "09:59"), now), false);
  const { canClinicianCompleteAt, clinicNow } = await import("../src/utils/clinicDates.js");
  assert.equal(clinicNow(new Date("2026-11-20T08:30:00.123Z")).toISOString(), "2026-11-20T12:00:00.123Z");
  assert.equal(canClinicianCompleteAt(now, now), true);
  assert.equal(canClinicianCompleteAt(new Date(now.getTime() + 1), now), false);
  const weekdays = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
  const day = Array.from({ length: 7 }, (_, index) => "1500/01/0" + (index + 1))
    .find(candidate => weekdays.format(dateTime(candidate, "10:00")) === "Sat")!;
  const bookingRequest = {
    requestId: randomUUID(), demoPayment: "success", doctorId: 1, date: day,
    startTime: "10:00", endTime: "11:00", type: "DATA-01 integration booking",
  };
  await patch(patient, "booking", { ...bookingRequest, demoPayment: "failed" }, 400);
  await patch(doctor, "booking", bookingRequest, 400);
  const [booking] = await Promise.all([patch(patient, "booking", bookingRequest), patch(patient, "booking", bookingRequest)]);
  const created = booking.data.appointments.find((row: { type: string }) => row.type === bookingRequest.type);
  const appointmentId = created.id;
  assert.equal(created.status, "confirmed");
  assert.equal(await prisma.transaction.count({ where: { appointmentId, status: "PAID" } }), 1);
  const originalPayment = await prisma.transaction.findFirstOrThrow({ where: { appointmentId } });
  assert.equal(await prisma.notification.count({ where: { appointmentId, type: "BOOKING" } }), 2);
  await patch(patient, "booking", bookingRequest);
  assert.equal(await prisma.appointment.count({ where: { type: bookingRequest.type } }), 1);
  await patch(patient, "booking", { ...bookingRequest, endTime: "12:00" }, 400);
  await patch("9134567890", "booking", { ...bookingRequest, requestId: randomUUID(), endTime: "12:00" }, 409);
  await patch(patient, "booking", { ...bookingRequest, requestId: randomUUID(), doctorId: 2 }, 409);
  await patch("9134567890", "booking", {
    ...bookingRequest, requestId: randomUUID(), startTime: "11:00", endTime: "12:00", type: "Adjacent appointment",
  });
  assert.ok((await workspace(doctor)).data.appointments.some((row: { id: number }) => row.id === appointmentId));
  assert.ok(!(await workspace("9023456789")).data.appointments.some((row: { id: number }) => row.id === appointmentId));
  assert.ok(!(await workspace("9134567890")).data.appointments.some((row: { id: number }) => row.id === appointmentId));
  assert.deepEqual((await workspace("9023456789")).data.patients.map((row: { id: number }) => row.id), [1]);
  assert.deepEqual((await workspace("9034567890")).data.patients.map((row: { id: number }) => row.id), [1]);
  const historic = await prisma.appointment.create({ data: {
    doctorId: 3, patientId: 2, type: "Completed-only relationship", status: "COMPLETED",
    startAt: dateTime("1400/01/01", "10:00"), endAt: dateTime("1400/01/01", "11:00"), durationMinutes: 60,
  } });
  assert.ok((await workspace("9034567890")).data.patients.some((row: { id: number }) => row.id === historic.patientId));
  for (const phone of [patient, doctor]) {
    const noShow = (await workspace(phone)).data.appointments.find((row: { id: number }) => row.id === 19);
    assert.deepEqual([noShow.status, noShow.legacyStatus], ["cancelled", "NO_SHOW"]);
  }
  await patch("9023456789", "patient-note", { patientId: 2, content: "Roster-only patient" }, 400);
  await patch(doctor, "status", { appointmentId, status: "confirmed" }, 400);
  await patch(doctor, "status", { appointmentId, status: "completed" }, 400);
  await patch(patient, "status", { appointmentId, status: "completed" }, 400);
  await patch(patient, "review", { appointmentId, rating: 4 }, 400);
  await patch(doctor, "status", { appointmentId, status: "cancelled", cancelReason: "test" });
  await patch(doctor, "status", { appointmentId, status: "cancelled" }, 400);
  await patch(doctor, "status", { appointmentId, status: "completed" }, 400);
  assert.equal((await workspace(patient)).data.appointments.find((row: { id: number }) => row.id === appointmentId).status, "cancelled");
  assert.equal(await prisma.transaction.count({ where: { appointmentId, status: "PAID" } }), 1);
  const replacement = await patch("9134567890", "booking", { ...bookingRequest, requestId: randomUUID(), type: "Released slot" });
  const replacementId = replacement.data.appointments.find((row: { type: string }) => row.type === "Released slot").id;
  await patch("9134567890", "status", { appointmentId: replacementId, status: "cancelled" });
  const competing = await Promise.all([patient, "9134567890"].map(phone => fetch(base + "/dev-auth/workspace",
    json([{ kind: "booking", row: { ...bookingRequest, requestId: randomUUID(), type: "Competing booking" } }], "PATCH", phone))));
  assert.deepEqual(competing.map(response => response.status).sort(), [200, 409]);
  assert.equal(await prisma.appointment.count({ where: { type: "Competing booking" } }), 1);
  const near = await prisma.appointment.findFirstOrThrow({ where: { type: "Competing booking" } });
  const nearTime = clinicNow().getTime();
  await prisma.appointment.update({ where: { id: near.id }, data: {
    startAt: new Date(nearTime + 3_600_000), endAt: new Date(nearTime + 7_200_000),
  } });
  await patch(near.patientId === 1 ? patient : "9134567890", "status", { appointmentId: near.id, status: "cancelled" }, 400);
  await patch(doctor, "status", { appointmentId: near.id, status: "cancelled" });

  const elapsed = await prisma.appointment.findFirstOrThrow({ where: { status: "CONFIRMED", id: 1 } });
  const clinicTime = clinicNow().getTime();
  await prisma.appointment.update({ where: { id: elapsed.id }, data: {
    startAt: new Date(clinicTime - 120_000), endAt: new Date(clinicTime - 60_000),
  } });
  await patch(patient, "status", { appointmentId: elapsed.id, status: "cancelled" }, 400);
  await patch(patient, "status", { appointmentId: elapsed.id, status: "completed" }, 400);
  const complete = () => fetch(base + "/dev-auth/workspace",
    json([{ kind: "status", row: { appointmentId: elapsed.id, status: "completed" } }], "PATCH", doctor));
  const lifecycle = await Promise.all([complete(), complete()]);
  assert.deepEqual(lifecycle.map(response => response.status).sort(), [200, 400]);
  await patch(doctor, "status", { appointmentId: elapsed.id, status: "completed" }, 400);
  await patch(doctor, "status", { appointmentId: elapsed.id, status: "cancelled" }, 400);
  assert.equal((await prisma.appointment.findUniqueOrThrow({ where: { id: elapsed.id } })).status, "COMPLETED");

  const completed = await prisma.appointment.findFirstOrThrow({ where: { patientId: 1, doctorId: 1, status: "COMPLETED" } });
  const clinicalRecipient = await prisma.patient.findUniqueOrThrow({ where: { id: completed.patientId } });
  const treatingClinician = await prisma.doctor.findUniqueOrThrow({ where: { id: completed.doctorId } });
  await patch(doctor, "exercise", { appointmentId: completed.id, title: "DATA-01 exercise", type: "daily", priority: "medium" });
  assert.ok(await prisma.notification.findFirst({ where: { appointmentId: completed.id, userId: clinicalRecipient.userId, type: "EXERCISE" } }));
  const exercise = await prisma.exercise.findFirstOrThrow({ where: { appointmentId: completed.id, title: "DATA-01 exercise" } });
  const patientGroup = (await workspace(patient)).data.exerciseGroups.find((group: { appointmentId: number }) => group.appointmentId === completed.id);
  assert.ok(patientGroup.exercises.some((row: { id: number }) => row.id === exercise.id));
  await patch(patient, "exercise-progress", { appointmentId: completed.id, id: exercise.id, completed: true });
  assert.equal((await prisma.exercise.findUniqueOrThrow({ where: { id: exercise.id } })).progress, 100);
  await patch(doctor, "note", { appointmentId: elapsed.id, content: "DATA-01 clinician note" });
  const noteNotices = await prisma.notification.findMany({ where: { appointmentId: elapsed.id, type: "NOTE" } });
  assert.deepEqual(noteNotices.map(({ userId }) => userId), [treatingClinician.userId]);
  assert.ok(!(await workspace(patient)).data.appointments.some((row: object) => "sessionNotes" in row));
  await patch(patient, "review", { appointmentId: completed.id, rating: 4, comment: "DATA-01 review" });
  const review = await prisma.review.findUniqueOrThrow({ where: { appointmentId: completed.id } });
  assert.equal(review.rating, 4);
  await patch(patient, "review", { appointmentId: completed.id, rating: 4 }, 400);
  assert.ok((await workspace(patient)).data.notifications.some((row: { appointmentId: number }) => row.appointmentId === appointmentId));
  const noticeSeed = await prisma.seedRecord.findUniqueOrThrow({ where: { sourceKey: "demo:notification:1" } });
  const noticeReadAt = new Date("2026-01-01T00:00:00Z");
  await prisma.notification.update({ where: { id: noticeSeed.recordId }, data: { readAt: noticeReadAt, appointmentId: elapsed.id } });
  const exerciseSeed = await prisma.seedRecord.findUniqueOrThrow({ where: { sourceKey: retired.exercises[0].sourceKey } });
  await prisma.exercise.update({ where: { id: exerciseSeed.recordId }, data: { completed: true, progress: 100 } });
  retired.exercises[0].title += " (updated)";
  retired.notifications[0].title += " (updated)";
  await seedDatabase(true, 5, retired);
  assert.deepEqual(await prisma.transaction.findUnique({ where: { id: originalPayment.id } }), originalPayment);
  const noticeAfter = await prisma.notification.findUniqueOrThrow({ where: { id: noticeSeed.recordId } });
  assert.equal(noticeAfter.readAt?.getTime(), noticeReadAt.getTime());
  assert.equal(noticeAfter.appointmentId, elapsed.id);
  const seededExercise = await prisma.exercise.findUniqueOrThrow({ where: { id: exerciseSeed.recordId } });
  assert.equal(seededExercise.progress, 100);
  assert.equal(seededExercise.title, retired.exercises[0].title);
  assert.equal((await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } })).status, "CANCELLED");
  assert.equal((await prisma.exercise.findUniqueOrThrow({ where: { id: exercise.id } })).progress, 100);
  assert.equal((await prisma.review.findUniqueOrThrow({ where: { appointmentId: completed.id } })).id, review.id);

  const { applyAppointmentFollowups, lockAppointment, processAppointmentFollowups } =
    await import("../src/services/appointmentFollowups.service.js");
  const { resolveDemoActor, updateWorkspace } = await import("../src/services/demoWorkspace.service.js");
  const clinician = (await resolveDemoActor(doctor))!;
  const otherClinician = (await resolveDemoActor("9023456789"))!;
  const client = (await resolveDemoActor(patient))!;
  const otherClient = (await resolveDemoActor("9134567890"))!;
  const start = new Date("2001-01-10T10:00:00.000Z");
  const end = new Date("2001-01-10T11:00:00.000Z");
  const hour = 3_600_000;
  const grace = new Date(+end + hour);
  const clock = (wall: Date) => () => new Date(+wall - 3.5 * hour);
  const runFollowups = (wall: Date) => processAppointmentFollowups(wall, clock(wall));
  const makeAppointment = () => prisma.appointment.create({ data: {
    doctorId: clinician.profileId, patientId: client.profileId, type: "Follow-up boundary",
    startAt: start, endAt: end, durationMinutes: 60, status: "CONFIRMED",
  } });
  const act = (who: typeof clinician, appointmentId: number, status: string, wall: Date, kind = "status") =>
    updateWorkspace(who, [{ kind, row: { appointmentId, status } }], clock(wall));
  const state = (id: number) => prisma.appointment.findUniqueOrThrow({ where: { id } });
  const notices = (id: number) => prisma.notification.findMany({
    where: { appointmentId: id, type: "REMINDER" }, orderBy: { id: "asc" },
  });

  const patientCancel = await makeAppointment();
  for (const offset of [-24 * hour, -24 * hour + 1, 0, 1]) {
    await assert.rejects(act(client, patientCancel.id, "cancelled", new Date(+start + offset)));
  }
  const patientCutoff = new Date(+start - 24 * hour - 1);
  await assert.rejects(act(otherClient, patientCancel.id, "cancelled", patientCutoff));
  await act(client, patientCancel.id, "cancelled", patientCutoff);
  await assert.rejects(act(client, patientCancel.id, "cancelled", patientCutoff));

  const doctorCancel = await makeAppointment();
  await assert.rejects(act(otherClinician, doctorCancel.id, "cancelled", new Date(+start - 1)));
  for (const offset of [0, 1]) {
    await assert.rejects(act(clinician, doctorCancel.id, "cancelled", new Date(+start + offset)));
  }
  await act(clinician, doctorCancel.id, "cancelled", new Date(+start - 1));
  await assert.rejects(act(clinician, doctorCancel.id, "cancelled", new Date(+start - 1)));

  const due = await makeAppointment();
  const graceCompletion = await makeAppointment();
  const beforeEnd = new Date(+end - 1);
  await assert.rejects(act(clinician, graceCompletion.id, "completed", beforeEnd));
  await runFollowups(beforeEnd);
  assert.equal((await notices(due.id)).length, 0);
  await runFollowups(end);
  assert.equal((await state(due.id)).status, "CONFIRMED");
  const [firstNotice] = await notices(due.id);
  assert.equal(firstNotice.userId, clinician.userId);
  assert.equal(firstNotice.appointmentId, due.id);
  await prisma.notification.update({ where: { id: firstNotice.id }, data: { readAt: end } });
  await runFollowups(new Date(+end + 1));
  await runFollowups(new Date(+grace - 1));
  assert.equal((await notices(due.id)).length, 1);
  assert.equal((await state(due.id)).status, "CONFIRMED");
  await act(clinician, graceCompletion.id, "completed", end);

  const rollback = await makeAppointment();
  await assert.rejects(prisma.$transaction(async tx => {
    await lockAppointment(tx, rollback.id);
    await applyAppointmentFollowups(tx, rollback.id, grace);
    throw new Error("Abort follow-up");
  }), /Abort follow-up/);
  assert.equal((await notices(rollback.id)).length, 0);
  assert.equal((await state(rollback.id)).status, "CONFIRMED");
  assert.equal((await state(rollback.id)).endNoticeSentAt, null);

  const catchUp = await makeAppointment();
  const payment = await prisma.transaction.create({ data: { appointmentId: catchUp.id, amount: 100, status: "PAID" } });
  const runs = await Promise.all([runFollowups(grace), runFollowups(grace)]);
  assert.ok(runs.every(run => run.failures === 0));
  await runFollowups(new Date(+grace + 1));
  assert.equal((await state(graceCompletion.id)).status, "COMPLETED");
  assert.equal((await notices(graceCompletion.id)).length, 1);
  assert.equal((await notices(patientCancel.id)).length, 0);
  assert.equal((await notices(doctorCancel.id)).length, 0);
  assert.equal((await state(rollback.id)).status, "NO_SHOW");
  for (const appointment of [due, catchUp, rollback]) {
    const linked = await notices(appointment.id);
    assert.equal((await state(appointment.id)).status, "NO_SHOW");
    assert.deepEqual(linked.map(row => row.userId), [clinician.userId, clinician.userId]);
    assert.notEqual(linked[0].title, linked[1].title);
    assert.ok(linked[0].id < linked[1].id);
  }
  assert.equal(+(await notices(due.id))[0].readAt!, +end);
  const daysLater = new Date(+grace + 7 * 24 * hour);
  await assert.rejects(act(clinician, due.id, "completed", daysLater));
  await assert.rejects(act(clinician, catchUp.id, "cancelled", daysLater));
  await assert.rejects(act(client, due.id, "cancelled", daysLater, "resolve-no-show"));
  await assert.rejects(act(client, due.id, "completed", daysLater, "resolve-no-show"));
  await assert.rejects(act(otherClinician, due.id, "completed", daysLater, "resolve-no-show"));
  await assert.rejects(act(otherClinician, catchUp.id, "cancelled", daysLater, "resolve-no-show"));
  await act(clinician, due.id, "completed", daysLater, "resolve-no-show");
  await act(clinician, catchUp.id, "cancelled", daysLater, "resolve-no-show");
  for (const [appointment, expected] of [[due, "COMPLETED"], [catchUp, "CANCELLED"]] as const) {
    const saved = await state(appointment.id);
    assert.equal(saved.status, expected);
    assert.equal(saved.resolvedByDoctorId, clinician.profileId);
    assert.equal(+saved.resolvedAt!, +clock(daysLater)());
    assert.ok(saved.noShowAt);
    assert.deepEqual([saved.startAt, saved.endAt], [start, end]);
    for (const operation of ["completed", "cancelled", "no-show"]) {
      await assert.rejects(act(clinician, appointment.id, operation, daysLater));
      await assert.rejects(act(clinician, appointment.id, operation, daysLater, "resolve-no-show"));
    }
  }
  assert.deepEqual(await prisma.transaction.findUnique({ where: { id: payment.id } }), payment);

  const resolutionRollback = await makeAppointment();
  await assert.rejects(updateWorkspace(clinician, [
    { kind: "status", row: { appointmentId: resolutionRollback.id, status: "completed" } },
    { kind: "status", row: { appointmentId: resolutionRollback.id, status: "cancelled" } },
  ], clock(grace)));
  const rolledBack = await state(resolutionRollback.id);
  assert.equal(rolledBack.status, "CONFIRMED");
  assert.equal(rolledBack.noShowAt, null);
  assert.equal(rolledBack.resolvedAt, null);
  assert.equal((await notices(resolutionRollback.id)).length, 0);

  for (const wall of [grace, new Date(+grace + 1)]) {
    const overdue = await makeAppointment();
    const paid = await prisma.transaction.create({ data: { appointmentId: overdue.id, amount: 100, status: "PAID" } });
    await act(clinician, overdue.id, "completed", wall);
    const saved = await state(overdue.id);
    assert.equal(saved.status, "COMPLETED");
    assert.equal(+saved.resolvedAt!, +clock(wall)());
    assert.equal(+saved.noShowAt!, +saved.resolvedAt!);
    assert.equal(saved.resolvedByDoctorId, clinician.profileId);
    assert.deepEqual([saved.startAt, saved.endAt], [start, end]);
    assert.deepEqual(await prisma.transaction.findUnique({ where: { id: paid.id } }), paid);
    const linked = await notices(overdue.id);
    assert.equal(linked.length, 1);
    assert.equal(linked[0].title, "پایان زمان جلسه");
    assert.equal(linked[0].userId, clinician.userId);
    await runFollowups(new Date(+wall + 1));
    assert.equal((await notices(overdue.id)).length, 1);
  }

  const race = await makeAppointment();
  const [polled, completion] = await Promise.allSettled([
    runFollowups(grace),
    act(clinician, race.id, "completed", grace),
  ]);
  assert.ok(polled.status === "fulfilled" && polled.value.failures === 0);
  if (completion.status === "rejected") {
    assert.equal((await state(race.id)).status, "NO_SHOW");
    await act(clinician, race.id, "completed", grace, "resolve-no-show");
  }
  assert.equal((await state(race.id)).status, "COMPLETED");
  assert.ok((await state(race.id)).noShowAt);
  assert.equal((await notices(race.id)).length, completion.status === "rejected" ? 2 : 1);
  const raced = await state(race.id);
  assert.ok(+raced.resolvedAt! >= +raced.noShowAt!);

  const restart = await makeAppointment();
  function runFreshWorkerProcess(wall: Date, expected: number) {
    const processResult = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
      import assert from "node:assert/strict";
      import { setTimeout as delay } from "node:timers/promises";
      import { prisma } from "./src/config/prisma.ts";
      import { startAppointmentFollowups } from "./src/services/appointmentFollowups.service.ts";
      const stop = startAppointmentFollowups(25, () => new Date(${+wall}));
      try {
        let count;
        for (let attempt = 0; attempt < 100; attempt++) {
          count = await prisma.notification.count({ where: { appointmentId: ${restart.id}, type: "REMINDER" } });
          if (count >= ${expected}) break;
          await delay(25);
        }
        assert.equal(count, ${expected});
      } finally {
        stop();
        await prisma.$disconnect();
      }
    `], { stdio: "inherit", timeout: 10_000 });
    assert.equal(processResult.status, 0);
  }
  runFreshWorkerProcess(end, 1);
  assert.equal((await state(restart.id)).status, "CONFIRMED");
  runFreshWorkerProcess(grace, 2);
  assert.equal((await state(restart.id)).status, "NO_SHOW");
  const { provisionClinician } = await import("../src/services/provision.service.js");
  for (let i = 0; i < 4; i++) {
    await provisionClinician({ phone: "900666123" + i, fullName:"Verified fixture " + i,
      specialty:"fixture", pricePerHour:1000 });
  }
  probeProductionRoutes(0, true);
  await prisma.professionalApplication.updateMany({where:{developmentOnly:true},data:{developmentOnly:false}});
  probeProductionRoutes(4, true);
  console.info("PASS production filters all seeded accounts, lists exactly four verified clinicians");
  console.info("PASS DATA-02 lifecycle boundaries, persistent catch-up, races, rollback and payment preservation.");
  console.info("PASS isolated MySQL migrations, public/demo seed, repeat/version/ownership/retired checks, and scoped HTTP workflows.");
} finally {
  server.close();
  await prisma.$disconnect();
}

run(["--import", "tsx", "tests/bookingAvailability.integration.ts"]);
