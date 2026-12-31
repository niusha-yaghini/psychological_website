import { smsEnabled, drainReminders } from "./neutralSms.js";
import {health,finishJob} from "./operationsHealth.js";
import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { clinicNow, formatClinicDate, formatClinicTime } from "../utils/clinicDates.js";
import { notifyAppointment } from "./appointmentNotifications.service.js";

export const gracePeriodMs = 3_600_000;
const batchSize = 50;

export async function lockAppointment(tx: Prisma.TransactionClient, id: number) {
  await tx.$queryRaw`SELECT id FROM Appointment WHERE id = ${id} FOR UPDATE`;
}

// Call with the appointment row locked in the same transaction.
export async function applyAppointmentFollowups(
  tx: Prisma.TransactionClient, id: number, now: Date,
  { eventAt = new Date(), resolving = false } = {},
) {
  const appointment = await tx.appointment.findUnique({
    where: { id },
    include: {
      doctor: { select: { userId: true, fullName: true } },
      patient: { select: { userId: true, fullName: true } },
    },
  });
  if (!appointment || appointment.status !== "CONFIRMED") return false;
  if (appointment.endAt > now) {
    const remaining = +appointment.startAt - +now;
    if (remaining > 0 && appointment.patientReminderAt && appointment.patientReminderAt <= now && !appointment.patientRemindedAt) {
      await tx.notification.create({ data: {
        appointmentId: id, userId: appointment.patient.userId, type: "REMINDER",
        createdAt: eventAt, title: "یادآوری نوبت",
        message: "نوبت شما در تاریخ " + formatClinicDate(appointment.startAt) + " ساعت " +
          formatClinicTime(appointment.startAt) + " به وقت تهران است.",
      } });
      if(smsEnabled() && (await tx.consentEvent.findFirst({where:{userId:appointment.patient.userId,kind:"SMS"},orderBy:{id:"desc"}}))?.accepted){
        await tx.deliveryReceipt.createMany({data:[{channel:"REMINDER",status:"QUEUED",dedup:"visit-"+id+"-"+Number(appointment.startAt)}],skipDuplicates:true});
      }
      await tx.appointment.update({ where: { id }, data: { patientRemindedAt: eventAt, patientReminderAt: null } });
    }
    if (remaining > 0 && remaining < gracePeriodMs && appointment.isOnline &&
        !appointment.meetingLink && !appointment.linkNoticeSentAt) {
      await tx.notification.create({ data: {
        appointmentId: id, userId: appointment.doctor.userId, type: "REMINDER",
        createdAt: eventAt, title: "یادآوری لینک جلسه",
        message: "هنگام بررسی، لینک جلسه آنلاین " + formatClinicDate(appointment.startAt)
          + " ساعت " + formatClinicTime(appointment.startAt) + " ثبت نشده بود. لطفاً لینک را بررسی کنید.",
      } });
      await tx.appointment.update({ where: { id }, data: { linkNoticeSentAt: eventAt } });
    }
    return false;
  }

  if (!appointment.endNoticeSentAt) {
    await notifyAppointment(tx, appointment, { kind: "end", resolving, createdAt: eventAt });
    await tx.appointment.update({ where: { id }, data: { endNoticeSentAt: eventAt } });
  }

  if (now.getTime() - appointment.endAt.getTime() < gracePeriodMs) return false;
  await tx.appointment.update({ where: { id }, data: { status: "NO_SHOW", noShowAt: eventAt } });
  if (!resolving) {
    await notifyAppointment(tx, appointment, { kind: "no-show", createdAt: eventAt });
  }
  return true;
}

function logFollowupFailure(error: unknown) {
  console.error("Appointment follow-up failed. Pending work will be retried.", error instanceof Error ? error.name : "UnknownError");
}

export async function processAppointmentFollowups(now = clinicNow(), clock = () => new Date()) {
  const due = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", OR: [
      { patientReminderAt: { lte: now }, startAt: { gt: now }, patientRemindedAt: null },
      { isOnline: true, linkNoticeSentAt: null, OR: [{ meetingLink: null }, { meetingLink: "" }],
        startAt: { gt: now, lt: new Date(+now + gracePeriodMs) } },
      { endAt: { lte: now }, endNoticeSentAt: null },
      { endAt: { lte: new Date(now.getTime() - gracePeriodMs) } },
    ] },
    orderBy: [{ endAt: "asc" }, { id: "asc" }],
    select: { id: true },
    take: batchSize,
  });
  let failures = 0;
  for (const { id } of due) {
    try {
      await prisma.$transaction(async tx => {
        await lockAppointment(tx, id);
        await applyAppointmentFollowups(tx, id, now, { eventAt: clock() });
      });
    } catch (error) {
      failures++;
      logFollowupFailure(error);
    }
  }
  return { scanned: due.length, failures };
}

export function startAppointmentFollowups(intervalMs = 30_000, wallClock = clinicNow) {
  let stopped = false;
  let running: Promise<void> | undefined;
  function schedule() { health.followups.startedAt=new Date(); running = poll(); }
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function poll() {
    try {
      const result = await processAppointmentFollowups(wallClock());
      await drainReminders(()=>stopped);
      await prisma.phoneRequest.updateMany({where:{state:"PENDING",expiresAt:{lte:new Date()}},data:{state:"EXPIRED",oldPhone:null,newPhone:null}});
      finishJob(health.followups,result.failures);
      if (!stopped) {
        timer = setTimeout(schedule, result.scanned === batchSize && !result.failures ? 0 : intervalMs);
        timer.unref();
      }
    } catch (error) {
      finishJob(health.followups,1);
      logFollowupFailure(error);
      if (!stopped) {
        timer = setTimeout(schedule, intervalMs);
        timer.unref();
      }
    }
  }
  if (intervalMs > 0) schedule();
  return () => {
    stopped = true;
    clearTimeout(timer); return running;
  };
}
