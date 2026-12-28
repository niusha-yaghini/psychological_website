import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { clinicNow, toEnglishDigits } from "../utils/clinicDates.js";
import type { Actor } from "./workspace/contract.js";

type Schedule = { scheduledAt: Date; startTime: string | null };

export function workshopStart(row: Schedule) {
  const time = toEnglishDigits(row.startTime ?? "").trim().match(/^([01]?\d|2[0-3]):([0-5]\d)(?:\s|$|[-–])/);
  if (!time) return null;
  const start = new Date(row.scheduledAt);
  start.setUTCHours(Number(time[1]), Number(time[2]), 0, 0);
  return start;
}

const input = z.strictObject({ workshopId: z.number().int().positive().max(2147483647), register: z.boolean() });
const closed = () => new Failure(409, "CLOSED", "برای این کارگاه امکان تغییر ثبت‌نام وجود ندارد.");

export async function registerWorkshop(actor: Actor, body: unknown) {
  const { workshopId, register } = input.parse(body);
  const patientId = actor.profileId;
  if (actor.role !== "PATIENT" || !actor.verified) throw new Failure(403, "FORBIDDEN", "فقط مراجعان می‌توانند ثبت‌نام کنند.");
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM Workshop WHERE id = ${workshopId} FOR UPDATE`;
    const workshop = await tx.workshop.findUnique({ where: { id: workshopId } });
    if (!workshop) throw new Failure(404, "NOT_FOUND", "کارگاه پیدا نشد.");
    const where = { workshopId_patientId: { workshopId, patientId } };
    const previous = await tx.workshopRegistration.findUnique({ where });
    const enrolled = !!previous && !previous.cancelledAt;
    if (enrolled === register) return { enrolled, registered: workshop.registered };
    const start = workshopStart(workshop);
    if (!start || start <= clinicNow()) throw closed();
    if (register) {
      if (!workshop.registrationOpen || !workshop.isUpcoming || workshop.price !== 0 ||
          !workshop.capacity || workshop.capacity < 1 || workshop.registered < 0) throw closed();
      if (workshop.registered >= workshop.capacity) throw new Failure(409, "FULL", "ظرفیت کارگاه تکمیل شده است.");
      await tx.workshopRegistration.upsert({ where, create: { workshopId, patientId },
        update: { registeredAt: new Date(), cancelledAt: null } });
    } else {
      if (workshop.registered < 1) throw closed();
      await tx.workshopRegistration.update({ where, data: { cancelledAt: new Date() } });
    }
    const { registered } = await tx.workshop.update({ where: { id: workshopId },
      data: { registered: { increment: register ? 1 : -1 } } });
    await tx.notification.create({ data: { userId: actor.userId, type: "SYSTEM",
      title: register ? "ثبت‌نام کارگاه" : "لغو ثبت‌نام کارگاه",
      message: "ثبت‌نام شما در کارگاه «" + workshop.title + (register ? "» انجام شد." : "» لغو شد.") } });
    return { enrolled: register, registered };
  }, { isolationLevel: "ReadCommitted" });
}

