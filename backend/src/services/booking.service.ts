import { eligibleDoctor } from "./professional.js";
import { notifyAppointment } from "./appointmentNotifications.service.js";
import { clinicNow, formatClinicDate as date, formatClinicTime as time, toEnglishDigits } from "../utils/clinicDates.js";
import { type Transaction, type Actor, type Payload, notificationSettings, parseSchedule, DemoRequestError, required, optional, id, deny } from "./workspace/contract.js";

// The caller owns the transaction. Quoting and confirming share participant locks and schedule validation.
export async function book(tx: Transaction, actor: Actor, row: Payload, checkout?: { id: string; amount?: number; movingId?: number }) {
  const doctor = actor.role === "DOCTOR";
  if (doctor || (!checkout && (actor.verified || row.demoPayment !== "success"))) return deny();
  const requestId = required(row.requestId, 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return deny();
  const bookingKey = checkout?.id ?? "demo:" + actor.profileId + ":" + requestId.toLowerCase();
  const doctorId = id(row.doctorId);
  const patientId = actor.profileId;
  const startAt = parseSchedule(row.date, row.startTime);
  const endAt = parseSchedule(row.date, row.endTime);
  const type = required(row.type, 150);
  const typeKey = optional(row.typeKey, 50) || null;

  // Serialize checks for both participants before reading their appointment ranges.
  await tx.$queryRaw`SELECT id FROM Doctor WHERE id = ${doctorId} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM Patient WHERE id = ${patientId} FOR UPDATE`;
  const previous = await tx.transaction.findUnique({ where: { bookingKey }, include: { appointment: true } });
  if (previous) {
    const booked = previous.appointment;
    if (booked.patientId !== patientId || booked.doctorId !== doctorId || booked.type !== type ||
        booked.typeKey !== typeKey || booked.startAt.getTime() !== startAt.getTime() ||
        booked.endAt.getTime() !== endAt.getTime()) return deny();
    return;
  }

  const clinician = await tx.doctor.findUnique({ where: { id: doctorId } });
  if (!clinician) return deny();
  if (Array.isArray(clinician.closedDates) && clinician.closedDates.includes(toEnglishDigits(date(startAt)))) {
    throw new DemoRequestError("این روز در برنامه پزشک تعطیل است.");
  }
  if (checkout && !await tx.doctor.findFirst({ where: { id: doctorId, ...eligibleDoctor() }, select:{id:true} })) return deny();
  if (checkout && !await tx.patient.findFirst({ where: { id: patientId, userId: actor.userId, user: {
    role: "PATIENT", isActive: true, isVerified: true, demoIdentity: null,
  } } })) return deny();
  const durationMinutes = (endAt.valueOf() - startAt.valueOf()) / 60_000;
  if (durationMinutes < 60 || durationMinutes > clinician.maxSessionHours * 60 || durationMinutes % 60) {
    throw new DemoRequestError("مدت نوبت نامعتبر است.");
  }
  const weekdays = new Intl.DateTimeFormat("fa-IR", { weekday: "long", timeZone: "UTC" });
  if (!Array.isArray(clinician.availableDays) ||
      !clinician.availableDays.includes(weekdays.format(startAt)) ||
      !Array.isArray(clinician.availableTimes) || date(startAt) !== date(endAt)) return deny();
  const workingTimes = new Set(clinician.availableTimes.map(value => toEnglishDigits(String(value))));
  for (let at = startAt.getTime(); at < endAt.getTime(); at += 3_600_000) {
    if (!workingTimes.has(toEnglishDigits(time(new Date(at))))) return deny();
  }
  if (startAt.getTime() - clinicNow().getTime() < 3_600_000) {
    throw new DemoRequestError("زمان نوبت باید حداقل یک ساعت دیگر باشد.");
  }
  const rest = clinician.breakHours * 3600000;
  const overlap = [
    { doctorId, startAt: { lt: new Date(+endAt + rest) }, endAt: { gt: new Date(+startAt - rest) } },
    { patientId, startAt: { lt: endAt }, endAt: { gt: startAt } },
  ];
  if (checkout) {
    const held = await tx.checkout.findFirst({ where: {
      id: { not: bookingKey }, status: "PENDING", holdUntil: { gt: new Date() },
      OR: overlap,
    }, select: { id: true } });
    if (held) throw new DemoRequestError("پرداخت دیگری برای این بازه در حال بررسی است.", "PAYMENT_PENDING");
  }
  const conflicts = await tx.appointment.findMany({ where: {
    ...(checkout?.movingId && { id: { not: checkout.movingId } }),
    status: "CONFIRMED", OR: overlap,
  }, select: { patientId: true, doctorId: true } });
  if (conflicts.some(row => row.patientId === patientId && row.doctorId !== doctorId)) {
    throw new DemoRequestError("شما در این بازه زمانی با پزشک دیگری نوبت رزرو کرده‌اید.", "PATIENT_APPOINTMENT_OVERLAP");
  }
  if (conflicts.length) throw new DemoRequestError("این بازه زمانی برای پزشک انتخاب‌شده رزرو شده است.", "CLINICIAN_APPOINTMENT_OVERLAP");
  const price = Math.round(clinician.pricePerHour * durationMinutes / 60);
  if (checkout) {
    if (price <= 0 || price > 2147483647) return deny();
    if (checkout.amount == null) return price;
    if (checkout.amount !== price) return deny();
  }
  const settings = actor.verified ? await tx.userSettings.findUnique({ where: { userId: actor.userId },
    select: { notificationSettings: true } }) : null;
  const preference = notificationSettings.safeParse(settings?.notificationSettings);
  const reminder = preference.success && preference.data.sessionReminder;
  const patientReminderAt = reminder && reminder.enabled ? new Date(+startAt - reminder.timing * 3600000) : null;
  const record = await tx.appointment.create({ data: {
    doctorId, patientId, startAt, endAt, durationMinutes, type, typeKey, patientReminderAt,
    status: "CONFIRMED", isOnline: true, price,
    transactions: { create: { bookingKey, amount: price, ...(checkout && { method: "ONLINE" as const }), status: "PAID", paidAt: new Date() } },
  }, include: { patient: true, doctor: true } });
  await notifyAppointment(tx, record, { kind: "booking" });
  return;
}
