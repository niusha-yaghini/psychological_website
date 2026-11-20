import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { clinicNow } from "../utils/clinicDates.js";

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
    include: { doctor: { select: { userId: true } }, patient: { select: { fullName: true } } },
  });
  if (!appointment || appointment.status !== "CONFIRMED" || appointment.endAt > now) return false;

  const notify = (title: string, message: string) => tx.notification.create({
    data: { userId: appointment.doctor.userId, appointmentId: id, type: "REMINDER", title, message, createdAt: eventAt },
  });

  if (!appointment.endNoticeSentAt) {
    await notify(resolving ? "پایان زمان جلسه" : "ثبت نتیجه جلسه",
      `زمان جلسه شما با ${appointment.patient.fullName} به پایان رسیده است. ${resolving
        ? "نتیجه جلسه ثبت شد."
        : "اگر جلسه برگزار شده، وضعیت آن را به انجام‌شده تغییر دهید."}`);
    await tx.appointment.update({ where: { id }, data: { endNoticeSentAt: eventAt } });
  }

  if (now.getTime() - appointment.endAt.getTime() < gracePeriodMs) return false;
  await tx.appointment.update({ where: { id }, data: { status: "NO_SHOW", noShowAt: eventAt } });
  if (!resolving) {
    await notify("جلسه در انتظار تعیین نتیجه",
      `نتیجه جلسه شما با ${appointment.patient.fullName} ثبت نشده و وضعیت آن به انجام‌نشده تغییر یافته است. لطفاً نتیجه جلسه را مشخص کنید.`);
  }
  return true;
}

function logFollowupFailure(error: unknown) {
  console.error("Appointment follow-up failed. Pending work will be retried.", error instanceof Error ? error.name : "UnknownError");
}

export async function processAppointmentFollowups(now = clinicNow(), clock = () => new Date()) {
  const due = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", OR: [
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
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function poll() {
    try {
      const result = await processAppointmentFollowups(wallClock());
      if (!stopped) {
        timer = setTimeout(poll, result.scanned === batchSize && !result.failures ? 0 : intervalMs);
        timer.unref();
      }
    } catch (error) {
      logFollowupFailure(error);
      if (!stopped) {
        timer = setTimeout(poll, intervalMs);
        timer.unref();
      }
    }
  }
  if (intervalMs > 0) void poll();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
