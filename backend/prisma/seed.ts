import { prisma } from "../src/config/prisma.js";
import { demoDatabaseEnabled } from "../src/config/demo.js";
import { Prisma } from "../src/generated/prisma/client.js";
import {
  dateOnly, jalaliToGregorianDate, normalizeExerciseType, normalizePatientStatus,
  normalizePriority, normalizeStatus, parseDurationSeconds,
} from "../src/utils/clinicDates.js";
import { initialData } from "./initial-data/index.js";
import { validateInitialData, checkAppointmentOverlaps } from "./initial-data/validate.js";
import { buildSynchronizer } from "./seed-sync.js";

export async function syncWorkshops(sync: ReturnType<typeof buildSynchronizer>['sync'], rows: typeof initialData.workshops) {
  for (const { seedId, date, time, ...row } of rows) {
    const scheduledAt = dateOnly(date);
    await sync("workshop", `public:workshop:${seedId}`, { ...row, scheduledAt, startTime: time },
      ["title", "description", "scheduledAt", "startTime", "location", "price", "capacity", "image", "tags", "syllabus", "isUpcoming"],
      { title: row.title, scheduledAt });
  }
}

export async function seedDatabase(demo: boolean, version = 2, dataset = initialData) {
  if (demo && !demoDatabaseEnabled()) throw new Error("Demo seed requires the enabled local demo database.");
  const initial = validateInitialData(dataset);
  return prisma.$transaction(async (tx) => {
    if (await tx.seedRecord.count() === 0 && (
      await tx.doctor.count() || await tx.workshop.count() || await tx.podcast.count() ||
      await tx.clinic.count() || await tx.siteSettings.count() || await tx.questionnaire.count()
    )) {
      throw new Error("Existing initial-data tables lack seed ownership metadata. Reconcile them before synchronization.");
    }
    const { sync, counts, reportRetired } = buildSynchronizer(tx, version);
    const doctors = new Map<number, { id: number; userId: number }>();
    const patients = new Map<number, { id: number; userId: number }>();
    for (const profile of dataset.doctors) {
      const { phone } = initial.users.get(`doctor:${profile.id}`)!;
      const key = `public:doctor:${profile.id}`;
      // Login identity and account lifecycle are create-only.
      const userId = await sync("user", `${key}:user`,
        { phone, role: "DOCTOR", isVerified: false, isActive: false }, [], { phone });
      const id = await sync("doctor", key, { ...profile, userId }, ["fullName", "specialty", "bio", "image", "experienceYears", "pricePerHour", "availableDays", "availableTimes"],
        { OR: [{ id: profile.id }, { userId }] });
      doctors.set(profile.id, { id, userId });
    }

    await syncWorkshops(sync, dataset.workshops);
    for (const { seedId, date, duration, ...row } of dataset.podcasts) {
      const publishedAt = dateOnly(date);
      await sync("podcast", `public:podcast:${seedId}`,
        { ...row, publishedAt, durationSeconds: parseDurationSeconds(duration) },
        ["title", "description", "publishedAt", "durationSeconds", "audioUrl", "isLatest", "episodeNumber"],
        { title: row.title, publishedAt });
    }
    for (const { seedId, ...row } of dataset.clinics) {
      await sync("clinic", `public:clinic:${seedId}`, row,
        ["name", "address", "phone", "phone2", "workingHours", "additionalHours", "mapLink"],
        { name: row.name, address: row.address });
    }
    await sync("siteSettings", "public:site", { id: 1, ...dataset.siteSettings }, ["instagram", "telegram", "whatsapp", "youtube", "email", "phone", "phone2"], { id: 1 });
    const questionnaireId = await sync("questionnaire", "public:onboarding",
      dataset.questionnaire, ["title", "version", "isActive"], { id: dataset.questionnaire.id });
    for (const { questionnaireId: _sourceId, seedId, ...question } of dataset.questions) {
      await sync("question", `public:onboarding:${seedId}`,
        { ...question, questionnaireId, isRequired: false }, ["questionnaireId", "order", "title", "subtitle", "type", "options", "minValue", "maxValue", "isRequired"],
        { questionnaireId, order: question.order });
    }

    if (demo) {
      for (const { birthDate, joinDate, status, ...profile } of dataset.patients) {
        const key = `demo:patient:${profile.id}`;
        const { phone } = initial.users.get(`patient:${profile.id}`)!;
        const userId = await sync("user", `${key}:user`,
          { phone, role: "PATIENT", isVerified: false, isActive: false }, [], { phone });
        const id = await sync("patient", key, {
          ...profile, userId, birthDate: dateOnly(birthDate), joinDate: dateOnly(joinDate),
          status: normalizePatientStatus(status),
        }, ["fullName", "gender", "birthDate", "email", "address", "emergencyContact", "emergencyRelation"], { OR: [{ id: profile.id }, { userId }] });
        patients.set(profile.id, { id, userId });
      }

      for (const { role, profileId, values } of dataset.settings) {
        const { userId } = (role === "doctor" ? doctors : patients).get(profileId)!;
        // User preferences are initialized once and managed by the application.
        await sync("userSettings", `demo:${role}:${profileId}:settings`,
          { userId, ...values }, [], { userId });
      }

      for (const { phone, role, profileId } of dataset.demoAccounts) {
        const profile = (role === "doctor" ? doctors : patients).get(profileId);
        if (!profile) throw new Error("Demo identity references a missing profile.");
        await sync("demoIdentity", `demo:${role}:${profileId}:identity`, { phone, userId: profile.userId }, ["phone"],
          { OR: [{ userId: profile.userId }, { phone }] });
      }

      const appointmentIds = new Map<number, number>();
      for (const item of dataset.appointments) {
        const doctorId = doctors.get(item.doctorId)?.id;
        const patientId = patients.get(item.patientId)?.id;
        if (!doctorId || !patientId) throw new Error(`Unresolved appointment ${item.id}`);
        const { startAt, endAt } = initial.schedule.get(item.id)!;
        const scheduleFields = { doctorId, patientId, startAt, endAt };
        const key = `demo:appointment:${item.id}`;
        const status = normalizeStatus(item.status);
        const appointmentId = await sync("appointment", key, {
          id: item.id, ...scheduleFields,
          legacyStatus: "legacyStatus" in item ? item.legacyStatus : null,
          type: item.type, typeKey: item.typeKey, status, isOnline: item.isOnline, price: item.price,
          durationMinutes: (endAt.getTime() - startAt.getTime()) / 60_000,
          cancelledBy: item.cancelledBy ?? null, cancelReason: item.cancelReason ?? null,
          cancelledAt: item.cancelledBy ? startAt : null,
        }, ["startAt", "endAt", "durationMinutes", "type", "typeKey", "isOnline", "price"], { id: item.id });

        appointmentIds.set(item.id, appointmentId);
      }

      const managedIds = new Set(appointmentIds.values());
      const confirmed = await tx.appointment.findMany({
        where: { status: "CONFIRMED" },
        select: { id: true, doctorId: true, patientId: true, startAt: true, endAt: true },
      });
      checkAppointmentOverlaps(confirmed, managedIds);

      for (const note of dataset.sessionNotes) {
        const appointmentId = appointmentIds.get(note.appointmentId)!;
        const doctorId = doctors.get(initial.appointments.get(note.appointmentId)!.doctorId)!.id;
        await sync("sessionNote", `demo:appointment:${note.appointmentId}:note`,
          { appointmentId, doctorId, content: note.content }, ["content"], { appointmentId });
      }
      for (const { seedId: _seedId, sourceKey, appointmentId: sourceAppointment, ...fields } of dataset.exercises) {
        const appointment = initial.appointments.get(sourceAppointment)!;
        await sync("exercise", sourceKey, {
          ...fields, appointmentId: appointmentIds.get(sourceAppointment)!,
          assignedById: doctors.get(appointment.doctorId)!.id, type: normalizeExerciseType(fields.type),
          priority: normalizePriority(fields.priority ?? "medium"), dueDate: jalaliToGregorianDate(fields.dueDate),
          assignedDate: dateOnly(fields.assignedDate ?? appointment.date), completedAt: jalaliToGregorianDate(fields.completedAt),
          progress: fields.progress ?? (fields.completed ? 100 : 0),
          instructions: fields.instructions ?? Prisma.DbNull,
        }, ["title", "description", "type", "category", "icon", "priority", "dueDate", "instructions"]);
      }
      for (const { appointmentId: sourceAppointment, isPaid } of dataset.transactions) {
        await sync("transaction", `demo:appointment:${sourceAppointment}:payment`, {
          appointmentId: appointmentIds.get(sourceAppointment)!,
          amount: initial.appointments.get(sourceAppointment)!.price,
          status: isPaid ? "PAID" : "PENDING",
          paidAt: isPaid ? initial.schedule.get(sourceAppointment)!.startAt : null,
        }, []); // Payment facts are create-only.
      }
      for (const { seedId, doctorId: sourceDoctor, patientId: sourcePatient, startDate, endDate, status, ...row } of dataset.medications) {
        await sync("medication", `demo:medication:${seedId}`, {
          ...row, doctorId: doctors.get(sourceDoctor)!.id, patientId: patients.get(sourcePatient)!.id,
          startDate: dateOnly(startDate), endDate: jalaliToGregorianDate(endDate), isActive: status === "active",
        }, ["name", "dosage", "frequency", "notes", "startDate", "endDate", "isActive"]);
      }
      for (const notice of dataset.notifications) {
        const userId = patients.get(notice.patientId)?.userId;
        if (!userId) throw new Error(`Unresolved notification recipient ${notice.id}`);
        const type = notice.type.toUpperCase();
        const createdAt = dateOnly(notice.date);
        await sync("notification", `demo:notification:${notice.id}`, {
          userId, appointmentId: notice.appointmentId === undefined ? null : appointmentIds.get(notice.appointmentId)!,
          type, title: notice.title, message: notice.message, action: notice.action ?? null,
          createdAt, readAt: notice.isRead ? createdAt : null,
        }, ["type", "title", "message", "action"]);
      }
    }

    await reportRetired(demo ? ["public:", "demo:"] : ["public:"]);
    return counts;
  }, { isolationLevel: "Serializable", timeout: 60_000 });
}
