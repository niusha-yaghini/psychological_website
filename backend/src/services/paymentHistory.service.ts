import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { formatClinicDate, formatClinicTime } from "../utils/clinicDates.js";
import type { Actor } from "./workspace/contract.js";

const missing = () => new Failure(404, "NOT_FOUND", "تراکنش یا نوبت پیدا نشد.");
const uuid = z.uuidv4().transform(v => v.toLowerCase());
const orderKey = (actor: Actor, code: unknown) => "rk:" + actor.profileId + ":" + uuid.parse(code);
export function patientOnly(actor: Actor) {
  if (!actor.verified || actor.role !== "PATIENT") throw new Failure(403, "FORBIDDEN", "فقط برای حساب مراجع در دسترس است.");
}
const fields = {
  id: true, amount: true, status: true, startAt: true, endAt: true, createdAt: true, holdUntil: true,
  provider: true, doctor: { select: { fullName: true } },
  entries: { select: { id: true, kind: true, amount: true, createdAt: true, reversesId: true } },
} as const;

type Entry = { id: number; amount: number; kind: string; reversesId: number | null };
export function totals(entries: Entry[]) {
  const reversed = new Set(entries.map(e => e.reversesId));
  const valid = entries.filter(e => !reversed.has(e.id));
  const sum = (kind: string) => valid.reduce((n, row) => row.kind === kind ? n + row.amount : n, 0);
  return { refunded: sum("REFUND"), settled: sum("PAYOUT"), matched: sum("MATCH") };
}

export async function payments(actor: Actor, query: unknown, code?: string) {
  patientOnly(actor);
  const { page, status } = z.strictObject({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    status: z.enum(["PENDING","FAILED","PAID","REVIEW"]).optional(),
  }).parse(query);
  const orders = await prisma.checkout.findMany({
    where: { patientId: actor.profileId, status, ...(code && { id: orderKey(actor, code) }) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * 10, take: 11,
    select: { ...fields, cases: { where: { visible:true, userId: actor.userId }, orderBy: { id: "desc" }, take: 1,
      select: { id: true, resolvedAt: true, resolution: true } } },
  });
  if (code && !orders.length) throw missing();
  const transactions = await prisma.transaction.findMany({
    where: { bookingKey: { in: orders.map(o => o.id) }, appointment: { patientId: actor.profileId } },
    select: { bookingKey: true, paidAt: true, appointment: { select: { id: true, startAt: true, endAt: true, status: true } } },
  });
  return { page, more: orders.length > 10, items: orders.slice(0, 10).map(o => {
    const tx = transactions.find(t => t.bookingKey === o.id);
    const a = tx?.appointment;
    const start = a?.startAt ?? o.startAt;
    const end = a?.endAt ?? o.endAt;
    const tracking = o.id.split(":").pop();
    return {
      code: uuid.safeParse(tracking).success ? tracking : null, amount: o.amount, status: o.status,
      doctor: o.doctor?.fullName, createdAt: o.createdAt, paidAt: tx?.paidAt, simulated: o.provider === "sandbox",
      holdUntil: o.status === "PENDING" ? o.holdUntil : null, appointmentId: a?.id, appointmentStatus: a?.status,
      date: formatClinicDate(start), time: start && formatClinicTime(start), endTime: end && formatClinicTime(end),
      originalDate: formatClinicDate(o.startAt), originalTime: o.startAt && formatClinicTime(o.startAt),
      refunded: totals(o.entries).refunded, support: o.cases[0] ?? null,
    };
  }) };
}

export async function requestHelp(actor: Actor, input: unknown) {
  const action = z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("payment"), code: uuid }),
    z.strictObject({ kind: z.literal("appointment"), appointmentId: z.number().int().positive().max(2147483647),
      issue: z.enum(["LINK","OUTCOME","CANCELLATION","CONNECTION"]) }),
  ]).parse(input);
  return prisma.$transaction(async tx => {
    let checkoutId: string | null = null;
    let appointmentId: number | null = null;
    let note: string;
    if (action.kind === "payment") {
      patientOnly(actor);
      checkoutId = orderKey(actor, action.code);
      const locked = await tx.$queryRaw<unknown[]>`SELECT id FROM Checkout WHERE id=${checkoutId} AND patientId=${actor.profileId} FOR UPDATE`;
      if (!locked.length) throw missing();
      note = "پیگیری پرداخت با کد " + action.code;
    } else {
      appointmentId = action.appointmentId;
      const owned = await tx.appointment.findFirst({ where: { id: appointmentId,
        ...(actor.role === "DOCTOR" ? { doctorId: actor.profileId } : { patientId: actor.profileId }) }, select: { id: true } });
      if (!owned) throw missing();
      await tx.$queryRaw`SELECT id FROM Appointment WHERE id=${appointmentId} FOR UPDATE`;
      note = { LINK: "لینک جلسه در دسترس نیست", OUTCOME: "پیگیری نتیجهٔ جلسه",
        CANCELLATION: "پیگیری مالی پس از لغو", CONNECTION: "مشکل اتصال به جلسه" }[action.issue];
    }
    const data = { visible:true,userId: actor.userId, checkoutId, appointmentId, note, category: checkoutId ? "PAYMENT" : "APPOINTMENT" };
    const existing = await tx.supportCase.findFirst({ where: { ...data, resolvedAt: null }, select: { id: true } });
    if (existing) return existing;
    const ticket = await tx.supportCase.create({ data:{...data,dueAt:new Date(Date.now()+48*3600000)}, select: { id: true } });
    await tx.notification.create({ data: { userId: actor.userId, appointmentId, type: "SYSTEM",
      title: "درخواست پشتیبانی ثبت شد", message: note + "، شمارهٔ درخواست " + ticket.id.toLocaleString("fa-IR") } });
    return ticket;
  }, { isolationLevel: "ReadCommitted" });
}
