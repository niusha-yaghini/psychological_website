import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";

const target = new URL(process.env.DATABASE_URL ?? "");
const isolated = new URL(process.env.TEST_DATABASE_URL ?? "");
assert.ok(["localhost", "127.0.0.1"].includes(isolated.hostname) && isolated.pathname.endsWith("_test"));
assert.equal(target.host, isolated.host);
assert.match(target.pathname, /^\/ravan_data01_demo_[0-9a-f]+$/);
process.env.NODE_ENV = "development";
process.env.ENABLE_DEMO_API = "true";

const { default: app } = await import("../src/app.js");
const { prisma } = await import("../src/config/prisma.js");
const { dateTime, toEnglishDigits } = await import("../src/utils/clinicDates.js");
const { updateWorkspace } = await import("../src/services/demoWorkspace.service.js");
const { applyAppointmentFollowups, lockAppointment } = await import("../src/services/appointmentFollowups.service.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address !== "string");
const base = `http://127.0.0.1:${address.port}/api/dev-auth`;
const patient = "9123456789";
const other = "9134567890";
const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
const firstDay = 1 + Math.floor(Math.random() * 21);
const day = Array.from({ length: 7 }, (_, index) => `1502/01/${String(firstDay + index).padStart(2, "0")}`)
  .find(candidate => weekday.format(dateTime(candidate, "10:00")) === "Sat")!;
const booking = { date: day, doctorId: 1, startTime: "10:00", endTime: "11:00", demoPayment: "success", type: randomUUID() };
const send = (phone: string, kind: string, row: object) => fetch(base + "/workspace", {
  method: "PATCH", headers: { "Content-Type": "application/json", "X-Demo-Phone": phone },
  body: JSON.stringify([{ kind, row }]),
});
const book = (phone: string, changes = {}) => send(phone, "booking", { ...booking, requestId: randomUUID(), ...changes });
const available = async (phone: string, start: string) => {
  const response = await fetch(base + "/availability", { headers: { "X-Demo-Phone": phone } });
  assert.equal(response.status, 200);
  const { data } = await response.json();
  return !data.some((row: { doctorId: number; date: string; time: string }) =>
    row.doctorId === 1 && toEnglishDigits(row.date) === booking.date && toEnglishDigits(row.time).startsWith(start));
};
try {
  // Reserve a different unused test date if this isolated schema already has test bookings.
  for (let month = 2; !await available(patient, "10:00") || !await available(patient, "11:00"); month++) {
    assert.ok(month <= 6, "No unused isolated test dates");
    const dates = Array.from({ length: 7 }, (_, index) => `1502/0${month}/0${index + 1}`);
    booking.date = dates.find(candidate => weekday.format(dateTime(candidate, "10:00")) === "Sat")!;
  }
  const requestId = randomUUID();
  const created = await book(patient, { requestId, patient: "Untrusted patient", doctor: "Untrusted doctor" });
  assert.equal(created.status, 200);
  const { data } = await created.json();
  const appointmentId = data.appointments.find((row: { type: string }) => row.type === booking.type).id;
  const appointment = await prisma.appointment.findUniqueOrThrow({
    where: { id: appointmentId }, include: { patient: true, doctor: true },
  });
  const clinician = { role: "DOCTOR" as const, userId: appointment.doctor.userId, profileId: appointment.doctorId };
  const notices = (id: number) => prisma.notification.findMany({ where: { appointmentId: id }, orderBy: { id: "asc" } });
  const assertNotice = (notice: Awaited<ReturnType<typeof notices>>[number], recipient: number, name: string, start: string, end: string, detail: string) => {
    assert.equal(notice.userId, recipient);
    assert.ok(notice.message.includes(name));
    const normalized = toEnglishDigits(notice.message);
    assert.ok(normalized.includes(booking.date));
    assert.ok(normalized.includes(`از ساعت ${start} تا ساعت ${end}`));
    assert.ok(notice.message.includes(detail));
  };
  const [patientBooking, doctorBooking] = await notices(appointmentId);
  assertNotice(patientBooking, appointment.patient.userId, appointment.doctor.fullName, "10:00", "11:00", "با موفقیت ثبت شد");
  assertNotice(doctorBooking, clinician.userId, appointment.patient.fullName, "10:00", "11:00", "رزرو شد");
  const readAt = new Date();
  await prisma.notification.update({ where: { id: patientBooking.id }, data: { readAt } });
  assert.equal((await book(patient, { requestId })).status, 200);
  assert.equal((await notices(appointmentId)).length, 2);
  assert.deepEqual((await notices(appointmentId))[0].readAt, readAt);
  assert.equal(await available(patient, "10:00"), false);
  assert.equal(await available(other, "10:00"), false);
  const clash = await book(patient, { doctorId: 2, startTime: "09:00", endTime: "11:00" });
  assert.equal(clash.status, 409);
  assert.equal((await clash.json()).code, "PATIENT_APPOINTMENT_OVERLAP");
  const occupied = await book(other);
  assert.equal(occupied.status, 409);
  assert.equal((await occupied.json()).code, "CLINICIAN_APPOINTMENT_OVERLAP");
  const adjacent = await book(patient, { startTime: "11:00", endTime: "12:00", type: requestId });
  assert.equal(adjacent.status, 200);
  const adjacentId = (await adjacent.json()).data.appointments.find((row: { type: string }) => row.type === requestId).id;
  const reason = "تداخل برنامه";
  assert.equal((await send(patient, "status", { appointmentId, status: "cancelled", cancelReason: reason })).status, 200);
  assert.equal((await send(patient, "status", { appointmentId, status: "cancelled", cancelReason: reason })).status, 400);
  const [,, patientCancelled, doctorCancelled] = await notices(appointmentId);
  assert.equal((await notices(appointmentId)).length, 4);
  assertNotice(patientCancelled, appointment.patient.userId, appointment.doctor.fullName, "10:00", "11:00", `توسط مراجع لغو شد. علت لغو: ${reason}`);
  assertNotice(doctorCancelled, clinician.userId, appointment.patient.fullName, "10:00", "11:00", reason);
  assert.equal((await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } })).cancelReason, reason);
  assert.equal((await prisma.transaction.findFirstOrThrow({ where: { appointmentId } })).status, "PAID");
  assert.equal(await available(other, "10:00"), true);
  const competing = await Promise.all([book(patient), book(other)]);
  assert.deepEqual(competing.map(r => r.status).sort(), [200, 409]);
  assert.equal(await available(other, "10:00"), false);
  const winner = await prisma.appointment.findFirstOrThrow({
    where: { type: booking.type, doctorId: clinician.profileId, startAt: appointment.startAt, status: "CONFIRMED" },
    include: { patient: true },
  });
  await updateWorkspace(clinician, [{ kind: "status", row: { appointmentId: winner.id, status: "cancelled" } }]);
  const [,, clinicianCancelled, clinicianCancellationCopy] = await notices(winner.id);
  assertNotice(clinicianCancelled, winner.patient.userId, appointment.doctor.fullName, "10:00", "11:00", "توسط روانشناس لغو شد. علت لغو: دلیل ثبت نشده");
  assertNotice(clinicianCancellationCopy, clinician.userId, winner.patient.fullName, "10:00", "11:00", "دلیل ثبت نشده");
  assert.equal((await prisma.appointment.findUniqueOrThrow({ where: { id: winner.id } })).cancelReason, null);
  assert.ok(await available(other, "10:00"));

  const end = dateTime(booking.date, "12:00");
  const grace = new Date(+end + 3_600_000);
  const followup = (now: Date) => prisma.$transaction(async tx => {
    await lockAppointment(tx, adjacentId);
    return applyAppointmentFollowups(tx, adjacentId, now, { eventAt: now });
  });
  assert.equal(await followup(end), false);
  const [,, reminder] = await notices(adjacentId);
  assertNotice(reminder, clinician.userId, appointment.patient.fullName, "11:00", "12:00", "آیا جلسه برگزار شد؟");
  await prisma.notification.update({ where: { id: reminder.id }, data: { readAt } });
  assert.equal(await followup(new Date(+grace - 1)), false);
  assert.deepEqual((await Promise.all([followup(grace), followup(grace)])).sort(), [false, true]);
  const [,,, noShow] = await notices(adjacentId);
  assertNotice(noShow, clinician.userId, appointment.patient.fullName, "11:00", "12:00", "به انجام‌نشده تغییر یافته");
  assert.deepEqual((await notices(adjacentId))[2].readAt, readAt);
  const resolve = () => updateWorkspace(clinician, [{ kind: "resolve-no-show", row: { appointmentId: adjacentId, status: "completed" } }]);
  await resolve();
  await assert.rejects(resolve());
  assert.equal((await notices(adjacentId)).length, 5);
  assertNotice((await notices(adjacentId))[4], appointment.patient.userId, appointment.doctor.fullName, "11:00", "12:00", "انجام شد");
  console.info("PASS booking availability, cancellation, overlaps, adjacency, concurrent requests, and detailed appointment notices");
} finally {
  server.close();
  await prisma.$disconnect();
}
