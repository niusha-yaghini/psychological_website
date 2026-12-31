import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { canPatientCancelAt, clinicNow, formatClinicDate, formatClinicTime } from "../utils/clinicDates.js";
import { lockAppointment } from "./appointmentFollowups.service.js";
import { book } from "./booking.service.js";
import { patientOnly } from "./paymentHistory.service.js";
import { eligibleDoctor } from "./professional.js";
import { getPublicDoctor } from "./publicDoctor.service.js";
import { notificationSettings, parseSchedule, type Actor } from "./workspace/contract.js";

const id = z.number().int().positive().max(2147483647);
const hour = 3600000;
const unavailable = () => new Failure(409, "VISIT_CHANGED", "نوبت یا تعرفه تغییر کرده است. نوبت‌ها را دوباره بررسی کنید.");
const move = z.strictObject({ appointmentId: id, expectedStart: z.number().int().positive(),
  date: z.string().max(16), startTime: z.string().max(8) });

export async function moveVisit(actor: Actor, input: unknown) {
  patientOnly(actor);
  const data = move.parse(input);
  const patientId = actor.profileId;
  const startAt = parseSchedule(data.date, data.startTime);
  return prisma.$transaction(async tx => {
    const where = { id: data.appointmentId, patientId, status: "CONFIRMED" as const, isOnline: true };
    const old = await tx.appointment.findFirst({ where, select: { doctorId: true, durationMinutes: true,
      startAt: true, endAt: true, price: true, type: true, typeKey: true } });
    if (!old || +old.startAt !== data.expectedStart || +old.startAt === +startAt ||
        !canPatientCancelAt(old.startAt, clinicNow())) throw unavailable();
    const endAt = new Date(+startAt + old.durationMinutes * 60000);
    if (formatClinicDate(endAt) !== formatClinicDate(startAt)) throw unavailable();
    // Quote only, using the same locks and schedule rules as checkout. Never take another payment.
    const requestId = randomUUID();
    const price = await book(tx, actor, { ...data, requestId, doctorId: old.doctorId,
      endTime: formatClinicTime(endAt), type: old.type, typeKey: old.typeKey },
      { id: "move:" + requestId, movingId: data.appointmentId });
    if (price !== old.price) throw unavailable();
    await lockAppointment(tx, data.appointmentId);
    const settings = await tx.userSettings.findUnique({ where: { userId: actor.userId }, select: { notificationSettings: true } });
    const parsed = notificationSettings.safeParse(settings?.notificationSettings);
    const reminder = parsed.success && parsed.data.sessionReminder;
    if (!canPatientCancelAt(old.startAt, clinicNow())) throw unavailable();
    const changed = await tx.appointment.updateMany({ where: { ...where, startAt: old.startAt, endAt: old.endAt },
      data: { startAt, endAt, meetingLink: null, linkNoticeSentAt: null, patientRemindedAt: null,
        patientReminderAt: reminder && reminder.enabled ? new Date(+startAt - reminder.timing * hour) : null } });
    if (!changed.count) throw unavailable();
    await tx.scheduleChange.create({ data: { appointmentId: data.appointmentId, actorId: actor.userId,
      beforeStart: old.startAt, beforeEnd: old.endAt, afterStart: startAt, afterEnd: endAt } });
    const doctor = await tx.doctor.findUniqueOrThrow({ where: { id: old.doctorId }, select: { userId: true } });
    const stamp = (d: Date) => formatClinicDate(d) + " ساعت " + formatClinicTime(d);
    await tx.notification.createMany({ data: [actor.userId, doctor.userId].map(userId => ({
      userId, appointmentId: data.appointmentId, type: "BOOKING" as const, title: "تغییر زمان نوبت",
      message: "زمان جلسه از " + stamp(old.startAt) + " به " + stamp(startAt) + " تغییر کرد." +
        (userId === doctor.userId ? " لینک جدید جلسه را ثبت کنید." : " پرداخت قبلی محفوظ است."),
    })) });
    return { id: data.appointmentId, start: +startAt };
  }, { isolationLevel: "ReadCommitted" });
}

export async function waitForVisit(actor: Actor, input: unknown) {
  patientOnly(actor);
  const { doctorId, enabled } = z.strictObject({ doctorId: id, enabled: z.boolean() }).parse(input);
  const key = { patientId: actor.profileId, doctorId };
  if (!enabled) {
    await prisma.waitRequest.deleteMany({ where: key });
    return { expiresAt: null };
  }
  if (!await prisma.doctor.findFirst({ where: { id: doctorId, ...eligibleDoctor() }, select: { id: true } })) throw unavailable();
  const dates = { expiresAt: new Date(Date.now() + 14 * 24 * hour), nextCheck: new Date() };
  return prisma.waitRequest.upsert({ where: { patientId_doctorId: key }, update: dates, create: { ...key, ...dates },
    select: { expiresAt: true } });
}

// A notification is an invitation to check the calendar, never a hold.
export async function checkWaiting() {
  const now = new Date();
  await prisma.waitRequest.deleteMany({ where: { expiresAt: { lte: now } } });
  const due = await prisma.waitRequest.findMany({ where: { nextCheck: { lte: now } }, take: 50,
    orderBy: { nextCheck: "asc" }, include: { patient: { select: { userId: true } } } });
  const availability = new Map<number, Awaited<ReturnType<typeof getPublicDoctor>>>();
  for (const row of due) {
    const { patientId, doctorId, nextCheck } = row;
    const where = { patientId, doctorId, nextCheck };
    if (!availability.has(doctorId)) {
      try { availability.set(doctorId, await getPublicDoctor(String(doctorId))); }
      catch (e) {
        if (!(e instanceof Failure && e.status === 404)) throw e;
        await prisma.waitRequest.deleteMany({ where });
        continue;
      }
    }
    const profile = availability.get(doctorId)!;
    const slot = profile.availability[0];
    if (!slot) {
      await prisma.waitRequest.updateMany({ where, data: { nextCheck: new Date(+now + 5 * 60000) } });
      continue;
    }
    await prisma.$transaction(async tx => {
      if (!(await tx.waitRequest.deleteMany({ where: { ...where, expiresAt: { gt: new Date() } } })).count) return;
      await tx.notification.create({ data: { userId: row.patient.userId, type: "SYSTEM", title: "وقت آزاد پیدا شد",
        message: profile.fullName + " در " + slot.date + " وقت آزاد دارد. برای رزرو، برنامهٔ روان‌شناس را دوباره بررسی کنید." } });
    });
  }
}
