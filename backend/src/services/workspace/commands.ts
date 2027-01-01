import { totals } from "../metrics.js";
import { createHmac } from "node:crypto";
import { Failure } from "../../middleware/errors.js";
import { noticePage } from "./read.js";
import { checkVersion, revise } from "./chart.js";
import { createHash } from "node:crypto";
import { eligibleDoctor } from "../professional.js";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import { applyAppointmentFollowups, lockAppointment } from "../appointmentFollowups.service.js";
import { notifyAppointment } from "../appointmentNotifications.service.js";
import { canClinicianCompleteAt, canPatientCancelAt, clinicNow, formatClinicDate as date, normalizeExerciseType, normalizePriority, toEnglishDigits } from "../../utils/clinicDates.js";
import { book } from "../booking.service.js";
import { getWorkspace } from "./read.js";
import { type Actor, type Transaction, type Payload, DemoRequestError, object, notificationSettings, displaySettings,
  owner, relatedPatient, str, required, optional, bool, id, deny, parseDate, safeMeetingLink } from "./contract.js";


async function notification(tx: Transaction, appointmentId: number, userId: number, type: "EXERCISE" | "NOTE", title: string) {
  await tx.notification.create({ data: { appointmentId, userId, type, title, message: title } });
}

async function change(tx: Transaction, actor: Actor, kind: string, row: Payload, clock: () => Date) {
  const doctor = actor.role === "DOCTOR";
  if (kind === "booking") return book(tx, actor, row);

  if (kind === "notifications-read") {
    await tx.notification.updateMany({ where: { userId: actor.userId, readAt: null, id: { lte: id(row.through) } }, data: { readAt: new Date() } });
    return;
  }

  if (kind === "notification") {
    const updated = await tx.notification.updateMany({
      where: { id: id(row.id), userId: actor.userId },
      data: { readAt: bool(row.isRead) ? new Date() : null },
    });
    if (actor.verified && !updated.count) return deny();
    return;
  }

  if (kind === "preference") {
    const key = row.key;
    let data: Prisma.UserSettingsUpdateInput;
    if (doctor && (key === "notificationsEnabled" || key === "darkMode")) data = { [key]: bool(row.value) };
    else if (!doctor && (key === "notificationSettings" || key === "displaySettings")
        && row.value && typeof row.value === "object" && !Array.isArray(row.value)) {
      if (actor.verified) (key === "notificationSettings" ? notificationSettings : displaySettings).parse(row.value);
      data = { [key]: row.value as Prisma.InputJsonObject };
    } else return deny();
    if (actor.verified && !doctor && key === "notificationSettings") {
      const { sessionReminder } = notificationSettings.parse(row.value);
      const now = clinicNow();
      await tx.consentEvent.create({data:{userId:actor.userId,kind:"PANEL_REMINDER",version:1,accepted:sessionReminder.enabled}});
      const hours = sessionReminder.enabled ? sessionReminder.timing : 0;
      await tx.$executeRaw`UPDATE Appointment SET patientReminderAt =
        IF(${hours} = 0, NULL, DATE_SUB(startAt, INTERVAL ${hours} HOUR))
        WHERE patientId = ${actor.profileId} AND status = 'CONFIRMED' AND startAt > ${now} AND patientRemindedAt IS NULL`;
    }
    await tx.userSettings.upsert({ where: { userId: actor.userId }, update: data, create: { ...data as Prisma.UserSettingsCreateManyInput, userId: actor.userId } });
    return;
  }

  if (kind === "schedule" && doctor) {
    const days = z.array(z.enum(["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"])).max(7).parse(row.availableDays);
    const hours = z.array(z.string().transform(toEnglishDigits).pipe(z.string().regex(/^(?:0[89]|1[0-9]|2[01]):00$/))).max(14).parse(row.availableTimes);
    if (new Set(days).size !== days.length || new Set(hours).size !== hours.length ||
        Boolean(days.length) !== Boolean(hours.length)) return deny();
    await tx.$queryRaw`SELECT id FROM Doctor WHERE id = ${actor.profileId} FOR UPDATE`;
    if (await tx.checkout.findFirst({ where: { doctorId: actor.profileId, status: "PENDING", holdUntil: { gt: new Date() } } })) {
      throw new DemoRequestError("پس از تعیین وضعیت پرداخت در حال انجام دوباره تلاش کنید.");
    }
    const availableTimes = hours.sort().map(hour => hour.replace(/\d/g, n => "۰۱۲۳۴۵۶۷۸۹"[Number(n)]));
    const closedDates = row.closedDates === undefined ? undefined :
      z.array(z.string()).max(90).parse(row.closedDates).map(raw => {
        const parsed = parseDate(raw);
        if (!parsed) return deny();
        return toEnglishDigits(date(parsed));
      });
    await tx.doctor.update({ where: { id: actor.profileId }, data: {
      maxSessionHours: z.number().int().min(1).max(3).optional().parse(row.maxSessionHours),
      breakHours: z.number().int().min(0).max(1).optional().parse(row.breakHours),
      pricePerHour: z.number().int().positive().max(715827882).optional().parse(row.pricePerHour),
      availableDays: days, availableTimes, ...(closedDates && { closedDates: [...new Set(closedDates)].sort() }),
    } });
    return;
  }

  if (kind === "doctor-profile" && doctor) {
    const info = z.strictObject({ bio: z.string().trim().max(3000) }).parse(row);
    await tx.doctor.update({ where: { id: actor.profileId }, data: info });
    return;
  }
  if (kind === "profile" && !doctor) {
    if (actor.verified) {
      z.strictObject({
        firstName: z.string(), lastName: z.string().optional(), email: z.string().optional(), phone: z.string().optional(),
        gender: z.string().optional(), birthDate: z.string().optional(), address: z.string().optional(),
        emergencyContact: z.string().optional(), emergencyRelation: z.string().optional(),
        occupation: z.string().optional(), education: z.string().optional(),
        reportedMedications:z.string().max(500).optional(),shareMedicationReport:z.boolean().optional(),
      }).parse(row);
    }
    if (row.email) z.email().max(191).parse(row.email);
    if (row.phone) z.string().regex(/^[+0-9۰-۹٠-٩ -]{7,20}$/).parse(row.phone);
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: actor.profileId } });
    const lastName = row.lastName === undefined ? patient.fullName.split(" ").slice(1).join(" ") : optional(row.lastName, 74);
    const fullName = required(required(row.firstName, 75) + " " + lastName, 150);
    const prior = object(patient.profileDetails);
    const birthDate = row.birthDate === undefined ? patient.birthDate : parseDate(row.birthDate);
    if (birthDate && birthDate > clinicNow()) throw new DemoRequestError("تاریخ تولد نمی‌تواند در آینده باشد.");
    await tx.patient.update({ where: { id: actor.profileId }, data: {
      fullName, email: optional(row.email ?? patient.email, 191), gender: optional(row.gender ?? patient.gender, 30),
      birthDate, address: optional(row.address ?? patient.address, 10000), emergencyContact: optional(row.emergencyContact ?? patient.emergencyContact, 20),
      emergencyRelation: optional(row.emergencyRelation ?? patient.emergencyRelation, 100),
      profileDetails: { ...prior,
        ...(row.reportedMedications !== undefined && {reportedMedications:optional(row.reportedMedications,500),
          shareMedicationReport:row.shareMedicationReport === true}),
        ...(row.phone !== undefined && { contact: optional(row.phone, 20) }),
        ...(row.occupation !== undefined && { occupation: optional(row.occupation) }),
        ...(row.education !== undefined && { education: optional(row.education) }) },
    } });
    return;
  }

  if (kind === "medication-status" || kind === "medication") return deny();
  if (kind === "patient-note" && doctor) {
    const patientId=id(row.patientId);
    if (!await tx.patient.findFirst({where:{id:patientId,...relatedPatient(actor.profileId)},select:{id:true}})) return deny();
    const latest=await tx.clinicalRevision.findFirst({where:{doctorId:actor.profileId,patientId,subject:"general"},orderBy:{version:"desc"}});
    const version=latest?.version ?? 0;
    checkVersion(row.version,version);
    await revise(tx,actor,actor.profileId,patientId,"general",version+1,"note",{content:optional(row.content,10000) ?? ""});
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
    if (actor.verified && (appointment.status !== "CONFIRMED" || appointment.endAt <= clinicNow())) return deny();
    const meetingLink = required(row.meetingLink);
    if (actor.verified && (!appointment.isOnline || !safeMeetingLink(meetingLink))) return deny();
    if (actor.verified && meetingLink !== appointment.meetingLink) {
      const room = new URL(meetingLink);
      room.hash = "";
      const fingerprint = (value:string) => createHash("sha256").update(value).digest("hex");
      const keys = [...new Set([fingerprint(room.href),fingerprint(meetingLink)])];
      const used = await tx.usedMeetingLink.createMany({
        data:keys.map(fingerprint => ({ fingerprint })), skipDuplicates:true,
      });
      if (used.count !== keys.length) throw new DemoRequestError("برای هر نوبت از یک لینک اختصاصی تازه استفاده کنید.");
    }
    if (!/^https?:\/\/[^\s]+$/i.test(meetingLink)) return deny();
    await tx.appointment.update({ where: { id: appointment.id }, data: { meetingLink } });
    return;
  }
  if (kind === "note" && doctor) {
    const content = required(row.content, 10_000);
    const existing = await tx.sessionNote.findUnique({ where: { appointmentId: appointment.id } });
    if (existing && existing.doctorId !== actor.profileId) return deny();
    checkVersion(row.version,existing?.version ?? 0);
    const version=(existing?.version ?? 0)+1;
    await revise(tx,actor,actor.profileId,appointment.patientId,"session:"+appointmentId,version,kind,{content,previous:existing?.content});
    await tx.sessionNote.upsert({
      where: { appointmentId: appointment.id }, update: { content, version },
      create: { appointmentId: appointment.id, doctorId: actor.profileId, content, version },
    });
    if (!existing) await notification(tx, appointment.id, actor.userId, "NOTE", "یادداشت جلسه ثبت شد");
    return;
  }
  if (kind === "payment" && !actor.verified && doctor && appointment.status === "COMPLETED") {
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
    const comment = optional(row.comment, 500);
    if(comment && row.textConsentVersion!==1) return deny();
    await tx.consentEvent.create({data:{userId:actor.userId,kind:"REVIEW_TEXT",reference:appointment.id,version:1,accepted:!!comment}});
    await tx.review.create({ data: { appointmentId: appointment.id, rating, comment: comment || null, commentStatus: comment ? "PENDING" : "NOT_SUBMITTED" } });
    const ratings = await tx.review.aggregate({
      where: { appointment: { doctorId: appointment.doctorId, status: "COMPLETED" } },
      _count: { rating: true }, _avg: { rating: true },
    });
    await tx.doctor.update({ where: { id: appointment.doctorId }, data: {
      averageRating: ratings._avg.rating ?? 0, ratingCount: ratings._count.rating,
    } });
    return;
  }
  const exercise = ["exercise-progress","exercise-delete","exercise-review","exercise"].includes(kind) && row.id != null
    ? await tx.exercise.findFirst({where:{id:id(row.id),appointmentId,assignedById:appointment.doctorId}}) : null;
  if (exercise) checkVersion(row.version,exercise.version);
  const logExercise=async (eid:number, value:unknown)=>revise(tx,actor,appointment.doctorId,appointment.patientId,
    "exercise:"+eid,(exercise?.version ?? -1)+1,kind,{before:exercise,after:value});
  if(kind==="exercise-review" && doctor && exercise) {
    await logExercise(exercise.id,{reviewed:true});
    await tx.exercise.update({where:{id:exercise.id},data:{reviewed:true,version:{increment:1}}});
    return;
  }
  if (kind === "exercise-progress" && exercise && !doctor && appointment.status === "COMPLETED") {
    const completed = bool(row.completed);
    const feedback=z.string().trim().max(500).optional().parse(row.feedback) ?? exercise.feedback;
    const difficult=z.boolean().optional().parse(row.difficult) ?? exercise.difficult;
    await logExercise(exercise.id,{completed,feedback,difficult});
    const updated = await tx.exercise.updateMany({ where: { id: exercise.id, appointmentId: appointment.id }, data: {
      version:{increment:1},feedback,difficult,reviewed:false,
      completed, progress: completed ? 100 : 0, completedAt: completed ? new Date() : null,
    } });
    if (!updated.count) return deny();
    return;
  }
  if (kind === "exercise-delete" && exercise && doctor) {
    await logExercise(exercise.id,null);
    const removed = await tx.exercise.deleteMany({ where: { id: id(row.id), appointmentId: appointment.id, assignedById: actor.profileId } });
    if (!removed.count) return deny();
    return;
  }
  if (kind === "exercise" && doctor && appointment.status === "COMPLETED") {
    if (actor.verified) {
      z.enum(["daily", "weekly", "one-time", "one_time"]).parse(row.type);
      z.enum(["low", "medium", "high"]).parse(row.priority);
    }
    const fields = {
      title: required(row.title, 200), description: optional(row.description, 10_000),
      type: normalizeExerciseType(required(row.type, 20)), category: optional(row.category, 100),
      icon: optional(row.icon, 30), priority: normalizePriority(required(row.priority, 20)), dueDate: parseDate(row.dueDate),
      instructions: Array.isArray(row.instructions) ? row.instructions.slice(0, 100).map((value) => str(value, 1000)) : [],
    };
    if (row.id != null) {
      if(!exercise) return deny();
      await logExercise(exercise.id,fields);
      const updated = await tx.exercise.updateMany({ where: { id: exercise.id, appointmentId, assignedById: actor.profileId }, data: {...fields,version:{increment:1}} });
      if (!updated.count) return deny();
    } else {
      const created=await tx.exercise.create({ data: { ...fields, appointmentId, assignedById: actor.profileId } });
      await logExercise(created.id,created);
      await notification(tx, appointment.id, appointment.patient.userId, "EXERCISE", "تمرین جدید");
    }
    return;
  }
  return deny();
}

export async function updateWorkspace(actor: Actor, commands: { kind: string; row: Payload }[], clock = () => new Date(), verified = false, requestId?:string) {
  for (let attempt = 0; ; attempt++) {
    try {
      const changed = await prisma.$transaction(async (tx) => {
        if (actor.verified && actor.role==="DOCTOR" && !await tx.doctor.findFirst({where:{id:actor.profileId,userId:actor.userId,...eligibleDoctor(false)},select:{id:true}})) return deny();
        if(requestId){
          const userId=actor.userId;
          const fingerprint=createHmac("sha256",process.env.OTP_SECRET!).update(JSON.stringify(commands)).digest("hex");
          const inserted=await tx.commandReceipt.createMany({data:[{userId,requestId,fingerprint}],skipDuplicates:true});
          if(!inserted.count){
            const prior=await tx.commandReceipt.findUniqueOrThrow({where:{userId_requestId:{userId,requestId}}});
            if(prior.fingerprint!==fingerprint)throw new Failure(409,"REUSED_KEY","شناسهٔ عملیات قبلاً استفاده شده است.");
            return;
          }
        }
        for (const { kind, row } of commands) await change(tx, actor, kind, row, clock);
        return true;
      }, { isolationLevel: "Serializable" });
      if(changed) for(const {kind,row} of commands){
        if(kind==="status"||kind==="resolve-no-show"){
          if(row.status==="completed") totals.completed++;
          if(row.status==="cancelled") totals.cancelled++;
        }
      }
      break;
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034" || attempt >= 2) throw error;
    }
  }
  if(verified && commands.every(c=>["notification","notifications-read"].includes(c.kind))) return noticePage(actor);
  return getWorkspace(actor, verified);
}
