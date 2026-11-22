import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import { applyAppointmentFollowups, lockAppointment } from "./appointmentFollowups.service.js";
import { notifyAppointment } from "./appointmentNotifications.service.js";
import { canClinicianCompleteAt, canPatientCancelAt, clinicNow, dateTime, formatClinicDate as date, formatClinicTime as time, jalaliToGregorianDate, normalizeExerciseType, normalizePriority, toEnglishDigits } from "../utils/clinicDates.js";

type Transaction = Prisma.TransactionClient;
export type Actor = { userId: number; role: "PATIENT" | "DOCTOR"; profileId: number };
export class DemoRequestError extends Error {
  constructor(message: string, readonly code?: "PATIENT_APPOINTMENT_OVERLAP" | "CLINICIAN_APPOINTMENT_OVERLAP") {
    super(message);
  }
}

const words = (name: string) => {
  const [firstName = "", ...rest] = name.split(" ");
  return { firstName, lastName: rest.join(" ") };
};

function object(value: Prisma.JsonValue | undefined) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export async function resolveDemoActor(phone: string) {
  const result = await prisma.demoIdentity.findUnique({
    where: { phone },
    include: { user: { include: { doctor: true, patient: true } } },
  });
  if (!result) return null;
  const { user } = result;
  const role = user.role;
  const profileId = role === "DOCTOR" ? user.doctor?.id : user.patient?.id;
  if ((role !== "DOCTOR" && role !== "PATIENT") || !profileId) return null;
  return { userId: user.id, role, profileId };
}

const owner = (actor: Actor) => actor.role === "PATIENT"
  ? { patientId: actor.profileId }
  : { doctorId: actor.profileId };

const relatedPatient = (doctorId: number): Prisma.PatientWhereInput => ({
  appointments: { some: { doctorId } },
});

const appointmentInclude = {
  patient: { include: { user: { select: { phone: true } } } },
  doctor: true, exercises: true, sessionNote: true, review: true,
  transactions: { orderBy: { id: "desc" as const } },
};

type Appointment = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

function exerciseView(row: Appointment["exercises"][number]) {
  return {
    ...row, type: row.type.toLowerCase(), priority: row.priority.toLowerCase(),
    assignedDate: date(row.assignedDate), dueDate: date(row.dueDate), completedAt: date(row.completedAt),
  };
}

function appointmentView(row: Appointment, actor: Actor) {
  const payment = row.transactions[0];
  const startTime = time(row.startAt);
  const endTime = time(row.endAt);
  const shared = {
    id: row.id, patientId: row.patientId, doctorId: row.doctorId, doctor: row.doctor.fullName, patient: row.patient.fullName,
    type: row.type, typeKey: row.typeKey, date: date(row.startAt), startTime, endTime, time: `${startTime} - ${endTime}`,
    status: row.status.toLowerCase(), legacyStatus: row.legacyStatus, clinicStartMs: row.startAt.getTime(), clinicEndMs: row.endAt.getTime(),
    noShowAt: row.noShowAt?.toISOString() ?? null, resolvedAt: row.resolvedAt?.toISOString() ?? null,
    duration: row.durationMinutes / 60, price: row.price, isOnline: row.isOnline, meetingLink: row.meetingLink,
    cancelledBy: row.cancelledBy, cancelReason: row.cancelReason, createdAt: date(row.createdAt),
  };
  if (actor.role === "PATIENT") {
    return { ...shared, hasReview: !!row.review };
  }
  return {
    ...shared, patientPhone: row.patient.user.phone,
    sessionNotes: row.sessionNote && {
      summary: row.sessionNote.content, createdAt: date(row.sessionNote.createdAt), updatedAt: date(row.sessionNote.updatedAt),
    },
    exercises: row.exercises.map((exercise) => ({ ...exerciseView(exercise), assignedBy: row.doctor.fullName })),
    isPaid: payment?.status === "PAID", paidAt: date(payment?.paidAt), paymentLocked: !!payment?.bookingKey,
  };
}

async function doctorsView() {
  return (await prisma.doctor.findMany({ orderBy: { id: "asc" } })).map((row) => ({
    id: row.id, name: row.fullName, specialty: row.specialty, pricePerHour: row.pricePerHour,
    availableDays: row.availableDays ?? [], availableTimes: row.availableTimes ?? [], avatar: row.image,
  }));
}

export async function getBookingSlots(patientId: number) {
  const slots = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", endAt: { gt: clinicNow() } },
    select: { doctorId: true, patientId: true, status: true, startAt: true, endAt: true },
  });
  return slots.map(row => ({
    doctorId: row.doctorId, ownBooking: row.patientId === patientId, status: row.status.toLowerCase(),
    date: date(row.startAt), time: `${time(row.startAt)} - ${time(row.endAt)}`,
  }));
}

export async function getWorkspace(actor: Actor) {
  const [appointments, doctors, settings, notifications] = await Promise.all([
    prisma.appointment.findMany({ where: owner(actor), include: appointmentInclude, orderBy: { id: "desc" } }),
    doctorsView(),
    prisma.userSettings.findUnique({ where: { userId: actor.userId } }),
    prisma.notification.findMany({ where: { userId: actor.userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
  ]);
  const shared = {
    appointments: appointments.map((row) => appointmentView(row, actor)),
    notifications: notifications.map((row) => ({
      id: row.id, recipientId: String(actor.userId), appointmentId: row.appointmentId,
      title: row.legacyType === "CONFIRMED" ? "اطلاع‌رسانی بایگانی‌شده" : row.title,
      message: row.legacyType === "CONFIRMED" ? "این اطلاع‌رسانی مربوط به فرایند قدیمی رزرو است." : row.message,
      type: row.type.toLowerCase(), action: row.legacyType === "CONFIRMED" ? null : row.action, isRead: !!row.readAt,
      createdAt: row.createdAt.valueOf(), time: date(row.createdAt),
    })),
  };
  if (actor.role === "DOCTOR") {
    const patients = await prisma.patient.findMany({
      where: relatedPatient(actor.profileId), include: { user: true, medications: { include: { doctor: true } } },
    });
    return {
      ...shared,
      profile: doctors.find(({ id }) => id === actor.profileId),
      patients: patients.map((row) => ({
        ...object(object(object(row.profileDetails).clinicianNotes)[String(actor.profileId)]),
        id: row.id, name: row.fullName,
        phone: object(row.profileDetails).contact ?? row.user.phone,
        gender: row.gender ?? "", email: row.email ?? "", birthDate: date(row.birthDate), joinDate: date(row.joinDate),
        status: row.status.toLowerCase(), emergencyContact: row.emergencyContact ?? "",
        emergencyRelation: row.emergencyRelation ?? "", address: row.address ?? "",
        medications: row.medications.filter(({ doctorId }) => doctorId === actor.profileId).map((med) => ({
          id: med.id, name: med.name, dosage: med.dosage, frequency: med.frequency, notes: med.notes,
          prescribedBy: med.doctor.fullName, startDate: date(med.startDate), endDate: date(med.endDate),
          status: med.isActive ? "active" : "stopped",
        })),
      })),
      preferences: { notificationsEnabled: settings?.notificationsEnabled ?? true, darkMode: settings?.darkMode ?? false },
    };
  }

  const [patient, slots] = await Promise.all([
    prisma.patient.findUniqueOrThrow({ where: { id: actor.profileId }, include: { user: true, medications: true } }),
    getBookingSlots(actor.profileId),
  ]);
  const exerciseGroups = appointments.filter((row) => row.exercises.length).map((row) => ({
    appointmentId: row.id, patientId: row.patientId, exercises: row.exercises.map(exerciseView),
  }));
  const allExercises = exerciseGroups.flatMap(({ exercises }) => exercises);
  const details = object(patient.profileDetails);
  const { therapist: _legacyTherapist, ...medicalInfo } = object(details.medicalInfo);
  const relatedDoctorIds = new Set(appointments.map(({ doctorId }) => doctorId));
  return {
    ...shared, doctors, exerciseGroups,
    bookingSlots: slots,
    profile: {
      formData: {
        ...words(patient.fullName), email: patient.email ?? "", phone: details.contact ?? patient.user.phone, gender: patient.gender ?? "",
        birthDate: date(patient.birthDate), address: patient.address ?? "", occupation: details.occupation ?? "",
        education: details.education ?? "", emergencyContact: patient.emergencyContact ?? "",
        emergencyRelation: patient.emergencyRelation ?? "",
      },
      userStats: { joinDate: date(patient.joinDate), totalSessions: appointments.filter(({ status }) => status === "COMPLETED").length,
        completedExercises: allExercises.filter(({ completed }) => completed).length, totalExercises: allExercises.length },
    medicalInfo: { ...medicalInfo, doctors: doctors.filter(({ id }) => relatedDoctorIds.has(id)).map(({ name }) => name).join("، "),
      medications: patient.medications.filter(({ isActive }) => isActive).map(({ name }) => name).join("، ") },
    },
    preferences: {
      notificationSettings: object(settings?.notificationSettings),
      displaySettings: object(settings?.displaySettings),
    },
  };
}

type Payload = Record<string, unknown>;
const str = (value: unknown, max = 500) => {
  if (typeof value !== "string" || value.length > max) throw new DemoRequestError("مقدار ورودی نامعتبر است.");
  return value.trim();
};
const required = (value: unknown, max = 500) => {
  const result = str(value, max);
  if (!result) throw new DemoRequestError("مقدار الزامی وارد نشده است.");
  return result;
};
const optional = (value: unknown, max?: number) => value == null ? "" : str(value, max);
const bool = (value: unknown) => {
  if (typeof value !== "boolean") throw new DemoRequestError("مقدار ورودی نامعتبر است.");
  return value;
};
const id = (value: unknown) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new DemoRequestError("شناسه نامعتبر است.");
  return value;
};
const deny = () => { throw new DemoRequestError("این عملیات برای حساب نمایشی فعلی مجاز نیست."); };
const parseDate = (value: unknown) => {
  const input = optional(value, 16);
  if (!input) return null;
  const result = jalaliToGregorianDate(input);
  if (!result) throw new DemoRequestError("تاریخ نامعتبر است.");
  return result;
};

function parseSchedule(day: unknown, clock: unknown) {
  const dayText = toEnglishDigits(required(day, 16));
  const timeText = toEnglishDigits(required(clock, 8));
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(dayText) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeText)) {
    throw new DemoRequestError("تاریخ یا ساعت نوبت نامعتبر است.");
  }
  const parsed = dateTime(dayText, timeText);
  if (toEnglishDigits(date(parsed)) !== dayText) throw new DemoRequestError("تاریخ نوبت نامعتبر است.");
  return parsed;
}

async function notification(tx: Transaction, appointmentId: number, userId: number, type: "EXERCISE" | "NOTE", title: string) {
  await tx.notification.create({ data: { appointmentId, userId, type, title, message: title } });
}

async function change(tx: Transaction, actor: Actor, kind: string, row: Payload, clock: () => Date) {
  const doctor = actor.role === "DOCTOR";
  if (kind === "booking") {
    if (doctor || row.demoPayment !== "success") return deny();
    const requestId = required(row.requestId, 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return deny();
    const bookingKey = "demo:" + actor.profileId + ":" + requestId.toLowerCase();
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
    const durationMinutes = (endAt.valueOf() - startAt.valueOf()) / 60_000;
    if (durationMinutes < 60 || durationMinutes > 180 || durationMinutes % 60) {
      throw new DemoRequestError("مدت نوبت نامعتبر است.");
    }
    const weekdays = new Intl.DateTimeFormat("fa-IR", { weekday: "long", timeZone: "UTC" });
    if (!Array.isArray(clinician.availableDays) ||
        !clinician.availableDays.includes(weekdays.format(startAt)) ||
        !Array.isArray(clinician.availableTimes) || date(startAt) !== date(endAt)) return deny();
    const workingTimes = new Set(clinician.availableTimes);
    for (let at = startAt.getTime(); at < endAt.getTime(); at += 3_600_000) {
      if (!workingTimes.has(time(new Date(at)))) return deny();
    }
    if (startAt.getTime() - clinicNow().getTime() < 3_600_000) {
      throw new DemoRequestError("زمان نوبت باید حداقل یک ساعت دیگر باشد.");
    }
    const conflicts = await tx.appointment.findMany({ where: {
      status: "CONFIRMED", startAt: { lt: endAt }, endAt: { gt: startAt }, OR: [{ doctorId }, { patientId }],
    }, select: { patientId: true, doctorId: true } });
    if (conflicts.some(row => row.patientId === patientId && row.doctorId !== doctorId)) {
      throw new DemoRequestError("شما در این بازه زمانی با پزشک دیگری نوبت رزرو کرده‌اید.", "PATIENT_APPOINTMENT_OVERLAP");
    }
    if (conflicts.length) throw new DemoRequestError("این بازه زمانی برای پزشک انتخاب‌شده رزرو شده است.", "CLINICIAN_APPOINTMENT_OVERLAP");
    const price = Math.round(clinician.pricePerHour * durationMinutes / 60);
    const record = await tx.appointment.create({ data: {
      doctorId, patientId, startAt, endAt, durationMinutes, type, typeKey,
      status: "CONFIRMED", isOnline: true, price,
      transactions: { create: { bookingKey, amount: price, status: "PAID", paidAt: new Date() } },
    }, include: { patient: true, doctor: true } });
    await notifyAppointment(tx, record, { kind: "booking" });
    return;
  }

  if (kind === "notification") {
    await tx.notification.updateMany({
      where: { id: id(row.id), userId: actor.userId },
      data: { readAt: bool(row.isRead) ? new Date() : null },
    });
    return;
  }

  if (kind === "preference") {
    const key = row.key;
    let data: Prisma.UserSettingsUpdateInput;
    if (doctor && (key === "notificationsEnabled" || key === "darkMode")) data = { [key]: bool(row.value) };
    else if (!doctor && (key === "notificationSettings" || key === "displaySettings")
        && row.value && typeof row.value === "object" && !Array.isArray(row.value)) {
      data = { [key]: row.value as Prisma.InputJsonObject };
    } else return deny();
    await tx.userSettings.update({ where: { userId: actor.userId }, data });
    return;
  }

  if (kind === "profile" && !doctor) {
    const fullName = `${required(row.firstName, 75)} ${required(row.lastName, 74)}`;
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: actor.profileId } });
    await tx.patient.update({ where: { id: actor.profileId }, data: {
      fullName, email: optional(row.email, 191), gender: optional(row.gender, 30),
      birthDate: parseDate(row.birthDate), address: optional(row.address), emergencyContact: optional(row.emergencyContact, 20),
      emergencyRelation: optional(row.emergencyRelation, 100),
      profileDetails: { ...object(patient.profileDetails), contact: optional(row.phone, 20),
        occupation: optional(row.occupation), education: optional(row.education) },
    } });
    return;
  }

  if ((kind === "patient-note" || kind === "medication") && doctor) {
    const patient = await tx.patient.findFirst({ where: { id: id(row.patientId), ...relatedPatient(actor.profileId) } });
    if (!patient) return deny();
    if (kind === "patient-note") {
      const details = object(patient.profileDetails);
      await tx.patient.update({ where: { id: patient.id }, data: {
        profileDetails: { ...details, clinicianNotes: {
          ...object(details.clinicianNotes),
          [String(actor.profileId)]: {
            doctorNotes: optional(row.content, 10_000),
            doctorNotesUpdatedAt: date(new Date()),
          },
        } },
      } });
      return;
    }
    await tx.medication.create({ data: {
      doctorId: actor.profileId, patientId: patient.id, name: required(row.name, 150),
      dosage: required(row.dosage, 100), frequency: required(row.frequency, 150),
      startDate: parseDate(row.startDate) ?? new Date(), endDate: parseDate(row.endDate),
      notes: optional(row.notes, 10_000), isActive: row.status === "active",
    } });
    return;
  }

  const appointmentId = id(row.appointmentId);
  const resolveNoShow = kind === "resolve-no-show";
  if (kind === "status" || resolveNoShow) await lockAppointment(tx, appointmentId);
  const appointment = await tx.appointment.findFirst({
    where: { id: appointmentId, ...owner(actor) }, include: { patient: true, doctor: true },
  });
  if (!appointment) return deny();

  if (kind === "status" || resolveNoShow) {
    const { status } = appointment;
    if (resolveNoShow ? !doctor || status !== "NO_SHOW" : status !== "CONFIRMED") return deny();
    const actedAt = clock();
    const now = clinicNow(actedAt);

    const complete = row.status === "completed" && doctor &&
      (status === "NO_SHOW" || canClinicianCompleteAt(appointment.endAt, now));
    const cancel = row.status === "cancelled" && (status === "NO_SHOW" ? doctor :
      doctor ? appointment.startAt > now : canPatientCancelAt(appointment.startAt, now));
    if (!complete && !cancel) return deny();

    // An overdue clinician completion records the missed follow-ups before resolving the no-show.
    const becameNoShow = complete && status === "CONFIRMED" &&
      await applyAppointmentFollowups(tx, appointment.id, now, { eventAt: actedAt, resolving: true });
    const currentStatus = becameNoShow ? "NO_SHOW" : status;
    const resolution = currentStatus === "NO_SHOW"
      ? { resolvedAt: appointment.noShowAt && appointment.noShowAt > actedAt ? appointment.noShowAt : actedAt,
        resolvedByDoctorId: actor.profileId }
      : {};
    const reason = cancel ? optional(row.cancelReason, 2000) || null : null;
    const changed = await tx.appointment.updateMany({
      where: { id: appointment.id, status: currentStatus, ...owner(actor) },
      data: complete ? { status: "COMPLETED", ...resolution } : {
        status: "CANCELLED", cancelledBy: doctor ? "doctor" : "user", cancelledAt: actedAt,
        cancelReason: reason, ...resolution,
      },
    });
    if (changed.count !== 1) return deny();
    await notifyAppointment(tx, appointment, cancel
      ? { kind: "cancellation", byDoctor: doctor, reason }
      : { kind: "completion" });
    return;
  }
  if (kind === "link" && doctor) {
    const meetingLink = required(row.meetingLink);
    if (!/^https?:\/\/[^\s]+$/i.test(meetingLink)) return deny();
    await tx.appointment.update({ where: { id: appointment.id }, data: { meetingLink } });
    return;
  }
  if (kind === "note" && doctor) {
    const content = required(row.content, 10_000);
    const existing = await tx.sessionNote.findUnique({ where: { appointmentId: appointment.id } });
    await tx.sessionNote.upsert({
      where: { appointmentId: appointment.id }, update: { content },
      create: { appointmentId: appointment.id, doctorId: actor.profileId, content },
    });
    if (!existing) await notification(tx, appointment.id, actor.userId, "NOTE", "یادداشت جلسه ثبت شد");
    return;
  }
  if (kind === "payment" && doctor && appointment.status === "COMPLETED") {
    const paid = bool(row.paid);
    const last = await tx.transaction.findFirst({ where: { appointmentId: appointment.id }, orderBy: { id: "desc" } });
    if (last && (last.bookingKey || !["PENDING", "PAID"].includes(last.status))) return deny();
    const patch = { status: paid ? "PAID" as const : "PENDING" as const, paidAt: paid ? new Date() : null };
    if (last) await tx.transaction.update({ where: { id: last.id }, data: patch });
    else await tx.transaction.create({ data: { appointmentId: appointment.id, amount: appointment.price, ...patch } });
    return;
  }
  if (kind === "review" && !doctor && appointment.status === "COMPLETED") {
    const rating = id(row.rating);
    if (rating > 5 || await tx.review.findUnique({ where: { appointmentId: appointment.id } })) return deny();
    await tx.review.create({ data: { appointmentId: appointment.id, rating, comment: optional(row.comment, 500), commentStatus: "PENDING" } });
    return;
  }
  if (kind === "exercise-progress" && !doctor && appointment.status === "COMPLETED") {
    const completed = bool(row.completed);
    await tx.exercise.updateMany({ where: { id: id(row.id), appointmentId: appointment.id }, data: {
      completed, progress: completed ? 100 : 0, completedAt: completed ? new Date() : null,
    } });
    return;
  }
  if (kind === "exercise-delete" && doctor) {
    await tx.exercise.deleteMany({ where: { id: id(row.id), appointmentId: appointment.id, assignedById: actor.profileId } });
    return;
  }
  if (kind === "exercise" && doctor && appointment.status === "COMPLETED") {
    const fields = {
      title: required(row.title, 200), description: optional(row.description, 10_000),
      type: normalizeExerciseType(required(row.type, 20)), category: optional(row.category, 100),
      icon: optional(row.icon, 30), priority: normalizePriority(required(row.priority, 20)), dueDate: parseDate(row.dueDate),
      instructions: Array.isArray(row.instructions) ? row.instructions.slice(0, 100).map((value) => str(value, 1000)) : [],
    };
    if (row.id != null) {
      await tx.exercise.updateMany({ where: { id: id(row.id), appointmentId: appointment.id, assignedById: actor.profileId }, data: fields });
    } else {
      await tx.exercise.create({ data: { ...fields, appointmentId: appointment.id, assignedById: actor.profileId } });
      await notification(tx, appointment.id, appointment.patient.userId, "EXERCISE", "تمرین جدید");
    }
    return;
  }
  return deny();
}

export async function updateWorkspace(actor: Actor, commands: { kind: string; row: Payload }[], clock = () => new Date()) {
  for (let attempt = 0; ; attempt++) {
    try {
      await prisma.$transaction(async (tx) => {
        for (const { kind, row } of commands) await change(tx, actor, kind, row, clock);
      }, { isolationLevel: "Serializable" });
      break;
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034" || attempt >= 2) throw error;
    }
  }
  return getWorkspace(actor);
}
