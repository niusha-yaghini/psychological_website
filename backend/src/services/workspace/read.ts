import { eligibleDoctor } from "../professional.js";
import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { clinicNow, formatClinicDate as date, formatClinicTime as time, toEnglishDigits } from "../../utils/clinicDates.js";
import { type Actor, defaults, object, owner, relatedPatient, notificationSettings, displaySettings, safeMeetingLink } from "./contract.js";

const words = (name: string) => {
  const [firstName = "", ...rest] = name.split(" ");
  return { firstName, lastName: rest.join(" ") };
};

const appointmentInclude = {
  patient: { select: { fullName: true } },
  doctor: { select: { fullName: true } }, exercises: true,
  sessionNote: { select: { doctorId: true, content: true, createdAt: true, updatedAt: true } }, review: { select: { id: true, commentStatus: true } },
  transactions: { take: 1, select: { status: true, amount: true, paidAt: true, bookingKey: true }, orderBy: { id: "desc" as const } },
};

type Appointment = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

function exerciseView(row: Appointment["exercises"][number]) {
  return {
    id: row.id, title: row.title, description: row.description, category: row.category, icon: row.icon,
    instructions: row.instructions, completed: row.completed, progress: row.progress, type: row.type.toLowerCase().replace("_", "-"), priority: row.priority.toLowerCase(),
    assignedDate: date(row.assignedDate), dueDate: date(row.dueDate), completedAt: date(row.completedAt),
  };
}

function appointmentView(row: Appointment, actor: Actor) {
  const payment = row.transactions[0];
  const now = clinicNow();
  const visibleLink = !actor.verified || (row.status === "CONFIRMED" && row.endAt > now &&
    (actor.role === "DOCTOR" || row.startAt <= now));
  const startTime = time(row.startAt);
  const endTime = time(row.endAt);
  const shared = {
    id: row.id, patientId: row.patientId, doctorId: row.doctorId, doctor: row.doctor.fullName, patient: row.patient.fullName,
    type: row.type, typeKey: row.typeKey, date: date(row.startAt), startTime, endTime, time: `${startTime} - ${endTime}`,
    status: row.status.toLowerCase(), legacyStatus: row.legacyStatus, clinicStartMs: row.startAt.getTime(), clinicEndMs: row.endAt.getTime(),
    noShowAt: row.noShowAt?.toISOString() ?? null, resolvedAt: row.resolvedAt?.toISOString() ?? null,
    duration: row.durationMinutes / 60, price: row.price, isOnline: row.isOnline, meetingLink: visibleLink && (!actor.verified || safeMeetingLink(row.meetingLink)) ? row.meetingLink : null,
    cancelledBy: row.cancelledBy, cancelReason: row.cancelReason, createdAt: date(row.createdAt),
  };
  if (actor.role === "PATIENT") {
    return { ...shared, hasReview: !!row.review, reviewStatus: row.review?.commentStatus ?? null };
  }
  return {
    ...shared,
    sessionNotes: row.sessionNote?.doctorId === actor.profileId && row.sessionNote ? {
      summary: row.sessionNote.content, createdAt: date(row.sessionNote.createdAt), updatedAt: date(row.sessionNote.updatedAt),
    } : null,
    exercises: row.exercises.map((exercise) => ({ ...exerciseView(exercise), assignedBy: row.doctor.fullName })),
    paidAmount: payment?.status === "PAID" ? payment.amount : null, isPaid: payment?.status === "PAID", paidAt: date(payment?.paidAt), paymentLocked: !!payment?.bookingKey || !!actor.verified,
  };
}

function noteFields(details: Prisma.JsonValue, doctorId: number) {
  const notes = object(object(object(details).clinicianNotes)[String(doctorId)]);
  return {
    doctorNotes: typeof notes.doctorNotes === "string" ? notes.doctorNotes : "",
    doctorNotesUpdatedAt: typeof notes.doctorNotesUpdatedAt === "string" ? notes.doctorNotesUpdatedAt : "",
  };
}

async function doctorsView(verified = false, ownId?: number) {
  return (await prisma.doctor.findMany({ where: { id: ownId, ...(verified && eligibleDoctor(!ownId)) }, orderBy: { id: "asc" } })).map((row) => ({
    id: row.id, name: row.fullName, specialty: row.specialty, pricePerHour: row.pricePerHour,
    maxSessionHours: row.maxSessionHours, breakHours: row.breakHours,
    closedDates: Array.isArray(row.closedDates) ? row.closedDates : [], availableDays: row.availableDays ?? [], availableTimes: row.availableTimes ?? [], avatar: row.image, image: row.image, experience: row.experienceYears, rating: row.averageRating,
  }));
}

export async function getBookingSlots(patientId: number, verified = false, loadedCalendars?: { id: number; breakHours: number; closedDates: Prisma.JsonValue }[]) {
  const slots = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", endAt: { gt: clinicNow() }, ...(verified && { doctor: eligibleDoctor() }) },
    select: { doctorId: true, patientId: true, status: true, startAt: true, endAt: true },
  });
  const occupied = slots.map(row => ({
    doctorId: row.doctorId, ownBooking: row.patientId === patientId, status: row.status.toLowerCase(),
    date: date(row.startAt), time: `${time(row.startAt)} - ${time(row.endAt)}`,
  }));
  if (!verified) return occupied;
  const [holds, calendars] = await Promise.all([
    prisma.checkout.findMany({ where: { status: "PENDING", holdUntil: { gt: new Date() },
      doctor: eligibleDoctor() },
      select: { doctorId: true, patientId: true, startAt: true, endAt: true } }),
    loadedCalendars ?? prisma.doctor.findMany({ where: eligibleDoctor(),
      select: { id: true, breakHours: true, closedDates: true } }),
  ]);
  for (const hold of holds) {
    if (hold.doctorId && hold.startAt && hold.endAt) occupied.push({
      doctorId: hold.doctorId, status: "held", ownBooking: hold.patientId === patientId,
      date: date(hold.startAt), time: time(hold.startAt) + " - " + time(hold.endAt),
    });
  }
  // Expand only the clinician's occupied range. This is not an additional patient booking.
  const rest = new Set(calendars.filter(c => c.breakHours).map(c => c.id));
  for (const row of [...slots, ...holds]) {
    if (!row.doctorId || !rest.has(row.doctorId) || !row.startAt || !row.endAt) continue;
    occupied.push({doctorId:row.doctorId, status:"closed", ownBooking:false, date:date(row.startAt),
      time:time(new Date(+row.startAt - 3600000)) + " - " + time(new Date(+row.endAt + 3600000))});
  }
  const today = toEnglishDigits(date(clinicNow()));
  for (const calendar of calendars) {
    if (Array.isArray(calendar.closedDates)) for (const day of calendar.closedDates) {
      if (typeof day === "string" && day >= today) occupied.push({
        doctorId: calendar.id, status: "closed", ownBooking: false, date: day, time: "00:00 - 24:00",
      });
    }
  }
  return occupied;
}

async function appointmentRows(actor: Actor): Promise<Appointment[]> {
  const where = owner(actor);
  const orderBy = { id: "desc" as const };
  if (actor.role === "DOCTOR") {
    return prisma.appointment.findMany({ where, orderBy, include: appointmentInclude });
  }
  // Never fetch private clinician notes or payment tracking for a patient workspace.
  const rows = await prisma.appointment.findMany({ where, orderBy, include: {
    doctor: appointmentInclude.doctor, patient: appointmentInclude.patient, exercises: true,
    review: appointmentInclude.review,
  } });
  return rows.map(row => ({ ...row, sessionNote: null, transactions: [] }));
}

export async function getWorkspace(actor: Actor, verified = false) {
  verified ||= actor.verified === true;
  const [appointments, doctors, settings, notifications] = await Promise.all([
    appointmentRows(actor),
    doctorsView(verified, actor.role === "DOCTOR" ? actor.profileId : undefined),
    prisma.userSettings.findUnique({ where: { userId: actor.userId } }),
    prisma.notification.findMany({ where: { userId: actor.userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
  ]);
  const available = new Set(doctors.map(d=>d.id));
  const hidden = actor.role==="PATIENT" && verified && appointments.some(a=>!available.has(a.doctorId)) ? await prisma.doctor.findMany({
    where:{...eligibleDoctor(false),id:{in:appointments.filter(a=>!available.has(a.doctorId)).map(a=>a.doctorId)}},select:{id:true}
  }):[];
  hidden.forEach(d=>available.add(d.id));
  const shared = {
    appointments: appointments.map((row) => appointmentView(verified && !available.has(row.doctorId) ? {...row,meetingLink:null}:row, actor)),
    simulatedPayment: !verified || process.env.PAYMENT_PROVIDER === "sandbox",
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
      where: relatedPatient(actor.profileId), include: { user: { select: { phone: true } }, medications: { where: { doctorId: actor.profileId }, include: { doctor: { select: { fullName: true } } } } },
    });
    return {
      ...shared,
      profile: { ...doctors.find(({ id }) => id === actor.profileId), ...await prisma.doctor.findUniqueOrThrow({ where: { id: actor.profileId }, select: { bio: true } }) },
      patients: patients.map((row) => ({
        ...noteFields(row.profileDetails, actor.profileId),
        id: row.id, name: row.fullName,
        phone: object(row.profileDetails).contact ?? row.user.phone,
        gender: row.gender ?? "", email: row.email ?? "", birthDate: date(row.birthDate), joinDate: date(row.joinDate),
        status: row.status.toLowerCase(), emergencyContact: row.emergencyContact ?? "",
        emergencyRelation: row.emergencyRelation ?? "", address: row.address ?? "",
        medications: row.medications.map((med) => ({
          id: med.id, name: med.name, dosage: med.dosage, frequency: med.frequency, notes: med.notes,
          prescribedBy: med.doctor.fullName, startDate: date(med.startDate), endDate: date(med.endDate),
          status: med.isActive ? "active" : med.courseCompleted ? "completed" : "stopped",
        })),
      })),
      preferences: { notificationsEnabled: settings?.notificationsEnabled ?? true, darkMode: settings?.darkMode ?? false },
    };
  }

  const [patient, slots, payments] = await Promise.all([
    prisma.patient.findUniqueOrThrow({ where: { id: actor.profileId }, include: { user: { select: { phone: true } }, medications: { orderBy: { id: "desc" }, select: { id: true, name: true, dosage: true,
      frequency: true, startDate: true, endDate: true, isActive: true, courseCompleted: true,
      doctor: { select: { fullName: true } } } } } }),
    getBookingSlots(actor.profileId, verified, doctors),
    verified ? prisma.checkout.findMany({ where: { patientId: actor.profileId }, orderBy: { createdAt: "desc" }, take: 50,
      select: { amount: true, status: true, createdAt: true, startAt: true } }) : [],
  ]);
  const exerciseGroups = appointments.filter((row) => row.exercises.length).map((row) => ({
    appointmentId: row.id, patientId: row.patientId, exercises: row.exercises.map(exerciseView),
  }));
  const now = clinicNow();
  const next = appointments.filter(row => row.status === "CONFIRMED" && row.startAt > now)
    .sort((a, b) => +a.startAt - +b.startAt)[0];
  const allExercises = exerciseGroups.flatMap(({ exercises }) => exercises);
  const details = object(patient.profileDetails);
  const medical = object(details.medicalInfo);
  const medicalInfo = Object.fromEntries(["diagnosis","treatmentPlan","allergies","specialNotes"]
    .map(key => [key, typeof medical[key] === "string" ? medical[key] : ""]));
  const channels = notificationSettings.safeParse({ ...defaults, ...object(settings?.notificationSettings) });
  const display = displaySettings.safeParse(settings?.displaySettings);
  const relatedDoctorIds = new Set(appointments.map(({ doctorId }) => doctorId));
  return {
    ...shared, doctors, exerciseGroups,
    bookingSlots: slots,
    payments: payments.map(p => ({ amount: p.amount, status: p.status, date: date(p.startAt), time: p.startAt ? time(p.startAt) : "", createdAt: p.createdAt.toISOString() })),
    profile: {
      formData: {
        ...words(patient.fullName), email: patient.email ?? "", phone: details.contact ?? patient.user.phone, gender: patient.gender ?? "",
        birthDate: date(patient.birthDate), address: patient.address ?? "", occupation: details.occupation ?? "",
        education: details.education ?? "", emergencyContact: patient.emergencyContact ?? "",
        emergencyRelation: patient.emergencyRelation ?? "",
      },
      userStats: { upcomingAppointment: next ? date(next.startAt) : "—", joinDate: date(patient.joinDate), totalSessions: appointments.filter(({ status }) => status === "COMPLETED").length,
        completedExercises: allExercises.filter(({ completed }) => completed).length, totalExercises: allExercises.length },
      medicationHistory: patient.medications.map(m => ({
        id: m.id, name: m.name, dosage: m.dosage, frequency: m.frequency, prescribedBy: m.doctor.fullName,
        startDate: date(m.startDate), endDate: date(m.endDate),
        status: m.isActive ? "active" : m.courseCompleted ? "completed" : "stopped",
      })),
    medicalInfo: { ...medicalInfo, doctors: doctors.filter(({ id }) => relatedDoctorIds.has(id)).map(({ name }) => name).join("، "),
      medications: patient.medications.filter(({ isActive }) => isActive).map(({ name }) => name).join("، ") },
    },
    preferences: {
      notificationSettings: channels.success ? channels.data : defaults,
      displaySettings: display.success ? display.data : { darkMode: false, language: "fa", showReadNotifications: true },
    },
  };
}
