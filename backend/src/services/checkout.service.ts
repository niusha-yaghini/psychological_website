import { totals } from "./metrics.js";
import { clinicNow, formatClinicDate, toEnglishDigits } from "../utils/clinicDates.js";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { book } from "./booking.service.js";
import { parseSchedule, DemoRequestError, type Actor } from "./workspace/contract.js";
import { providerRequest, unavailable } from "../integrations/provider.js";
import type { Checkout } from "../generated/prisma/client.js";

const booking = z.object({
  channel:z.enum(["PERSONAL","DIRECTORY","DIRECT","WORKSHOP","CONTENT"]).optional(),
  requestId: z.uuidv4(), doctorId: z.number().int().positive().max(2147483647), date: z.string().max(16),
  startTime: z.string().max(8), endTime: z.string().max(8),
  type: z.string().trim().min(1).max(150), typeKey: z.string().max(50).optional(),
  expectedAmount: z.number().int().positive().optional(),
});
const receipt = z.object({
  id: z.string(), amount: z.number().int(), currency: z.literal("IRT"),
  status: z.enum(["PAID","FAILED","PENDING"]),
  reference: z.string().trim().min(1).max(120).optional(),
  redirect: z.url({ protocol: /^https$/ }).optional(),
});
type Intent = { id: string; amount: number; currency: "IRT"; expiresAt: string };
export interface Gateway { request(order: Intent, action: "initialize" | "verify"): Promise<unknown> }
const sandbox: Gateway = {
  async request(intent) { return { ...intent, status: "PAID", reference: "test-" + intent.id }; },
};
const remote: Gateway = {
  request(intent, action) {
    const origin = process.env.FRONTEND_ORIGIN;
    const returnUrl = origin && new URL("/payments/" + intent.id.split(":").pop(), origin).href;
    return providerRequest("PAYMENT", { ...intent, action, returnUrl });
  },
};
function gateway(provider: string | null | undefined) {
  if (provider === "https") return remote;
  if (provider === "sandbox" && ["test","development"].includes(process.env.NODE_ENV ?? "")) return sandbox;
  throw unavailable();
}
const conflict = () => new Failure(409, "CHECKOUT", "وضعیت پرداخت نیاز به بررسی دارد. پرداخت را تکرار نکنید.");
const holdMs = 10 * 60_000;

export async function checkout(actor: Actor, input: unknown) {
  if (!actor.verified || actor.role !== "PATIENT") throw new Failure(403, "FORBIDDEN", "دسترسی مجاز نیست.");
  const row = booking.required({expectedAmount:true}).parse(input);
  const id = "rk:" + actor.profileId + ":" + row.requestId.toLowerCase();
  const provider = process.env.PAYMENT_PROVIDER;
  const { order, initialize } = await prisma.$transaction(async tx => {
    // Always lock in clinician, patient order. A retried UUID cannot change the order.
    await tx.$queryRaw`SELECT id FROM Doctor WHERE id = ${row.doctorId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM Patient WHERE id = ${actor.profileId} FOR UPDATE`;
    const previous = await tx.checkout.findUnique({ where: { id } });
    if (previous) return { order: previous, initialize: false };
    if (process.env.BOOKING_PAUSED === "true")
      throw new Failure(503,"BOOKING_PAUSED","رزرو جدید موقتاً متوقف است. نوبت‌ها و پرداخت‌های قبلی را از پنل خود پیگیری کنید.");
    if (row.typeKey !== "individual" || row.type !== "جلسه مشاوره فردی") {
      throw new DemoRequestError("تنها مشاورهٔ فردی آنلاین برای این برنامه فعال است.");
    }
    const {birthDate}=await tx.patient.findUniqueOrThrow({where:{id:actor.profileId},select:{birthDate:true}});
    if(birthDate){
      const civil=(date:Date)=>Number(toEnglishDigits(formatClinicDate(date)).replace(/\D/g,""));
      if(civil(clinicNow())-civil(birthDate)<180000)
        throw new DemoRequestError("در این مرحله فقط بزرگسالان ۱۸ سال به بالا امکان رزرو دارند.");
    }
    const amount = await book(tx, actor, row, { id });
    if (!amount) throw unavailable();
    if (row.expectedAmount !== amount) {
      throw new Failure(409, "PRICE_CHANGED", "تعرفه تغییر کرده است. مبلغ جدید را بررسی کنید.");
    }
    gateway(provider);
    const order = await tx.checkout.create({ data: {
      id, provider, amount, patientId: actor.profileId, doctorId: row.doctorId,
      booking: row, status: "PENDING", holdUntil: new Date(Date.now() + holdMs),
      nextCheck: new Date(Date.now() + 60_000),
      startAt: parseSchedule(row.date, row.startTime), endAt: parseSchedule(row.date, row.endTime),
    } });
    return { order, initialize: true };
  }, { isolationLevel: "ReadCommitted" });
  if (JSON.stringify(booking.parse(order.booking)) !== JSON.stringify(row)) throw conflict();
  if (order.status === "PAID") return { status: "PAID" };
  if (order.status !== "PENDING") throw conflict();
  // Concurrent callers must never verify before the first initialization finishes.
  if (!initialize) return { status: "PENDING" };
  return settle(order, actor, true);
}

// Only the transaction that changes a pending order creates its patient notice.
async function closeUnbooked(id: string, userId: number, status: "FAILED" | "REVIEW", reference?: string) {
  await prisma.$transaction(async tx => {
    const changed = await tx.checkout.updateMany({ where: { id, status: "PENDING" },
      data: { status, reference: reference ?? null, nextCheck: null } });
    if (!changed.count) return;
    const failed = status === "FAILED";
    await tx.notification.create({ data: {
      userId, type: "PAYMENT", title: failed ? "پرداخت ناموفق" : "پرداخت نیازمند بررسی",
      message: failed ? "درگاه پرداخت را تأیید نکرد. نوبتی ثبت نشد."
        : "نوبت تأیید نشده است. تا بررسی نتیجه توسط پشتیبانی، پرداخت را تکرار نکنید.",
    } });
  });
}

async function settle(order: Checkout, actor: Actor, initialize: boolean) {
  const { id, amount, holdUntil, provider } = order;
  if (!holdUntil || !provider || provider !== process.env.PAYMENT_PROVIDER) throw unavailable();
  const client = gateway(provider);
  const intent: Intent = { id, amount, currency: "IRT", expiresAt: holdUntil.toISOString() };
  async function request(action: "initialize" | "verify") {
    const result = receipt.safeParse(await client.request(intent, action));
    if (!result.success || result.data.id !== id || result.data.amount !== amount) {
      await closeUnbooked(id, actor.userId, "REVIEW");
      throw conflict();
    }
    return result.data;
  }
  // The bridge must treat initialization as idempotent. Never trust redirects or client payment state.
  const start = initialize && holdUntil > new Date() ? await request("initialize") : undefined;
  const result = await request("verify");
  if (result.status === "PENDING") {
    if (start?.redirect) {
      const target = new URL(start.redirect);
      if (target.username || target.password || target.origin !== process.env.PAYMENT_REDIRECT_ORIGIN) throw unavailable();
    }
    return { status: result.status, redirect: start?.redirect };
  }
  if (result.status === "FAILED") {
    await closeUnbooked(id, actor.userId, "FAILED");
    throw new Failure(402, "FAILED", "پرداخت ناموفق بود.");
  }
  const reference = result.reference;
  if (!reference) throw unavailable();
  try {
    const booked = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM Checkout WHERE id = ${id} FOR UPDATE`;
      const locked = await tx.checkout.findUniqueOrThrow({ where: { id } });
      if (locked.status === "PAID") return;
      if (locked.status !== "PENDING") throw conflict();
      if (holdUntil <= new Date()) throw new DemoRequestError("مهلت رزرو پایان یافته است.");
      const details=booking.parse(locked.booking);
      await book(tx, actor, details, { id, amount });
      const { appointmentId } = await tx.transaction.update({ where: { bookingKey: id }, data: { trackingCode: reference } });
      // Participant locks are still held. All earlier appointments count, even cancellations.
      const prior=await tx.appointment.findFirst({where:{patientId:actor.profileId,doctorId:details.doctorId,
        id:{not:appointmentId}},select:{id:true}});
      const origin=prior?"RETURN":details.channel??"DIRECT";
      await tx.checkout.update({ where: { id }, data: { status: "PAID", reference, nextCheck: null,origin,policyVersion:1 } });
      await tx.notification.create({ data: {
        appointmentId, userId: actor.userId, type: "PAYMENT", title: "تأیید پرداخت",
        message: `پرداخت مبلغ ${amount.toLocaleString("fa-IR")} تومان برای رزرو نوبت تأیید شد.`,
      } });
      return true;
    }, { isolationLevel: "ReadCommitted" });
    if(booked) totals.booked++;
  } catch (error) {
    if (!(error instanceof DemoRequestError) &&
        !(error instanceof Error && "code" in error && error.code === "P2002")) throw error;
    // A reused receipt must not authorize a second booking or block reconciliation forever.
    const owner = await prisma.checkout.findUnique({ where: { reference }, select: { id: true } });
    if (!(error instanceof DemoRequestError) && !owner) throw error;
    await closeUnbooked(id, actor.userId, "REVIEW", owner && owner.id !== id ? undefined : reference);
    throw conflict();
  }
  return { status: "PAID" };
}

// Poll durable pending orders independently of the original browser or server process.
export async function reconcile(stopping=()=>false) {
  if (process.env.PAYMENT_PROVIDER !== "https") return;
  const due = { status: "PENDING", provider: "https", nextCheck: { lte: new Date() } };
  const orders = await prisma.checkout.findMany({ where: due, orderBy: [{ nextCheck: "asc" },{id:"asc"}], take: 32,
    include: { patient: { select: { userId: true } } } });
  async function processOrder(order:typeof orders[number]) {
    const overdue = order.holdUntil && +order.holdUntil < Date.now();
    const claim = await prisma.checkout.updateMany({ where: { ...due, id: order.id },
      data: { attempts:{increment:1}, nextCheck: new Date(Date.now()+Math.min(overdue?900000:120000,30000*2**Math.min(order.attempts,5))) } });
    if (!claim.count) return;
    try {
      const result=await settle(order, { userId: order.patient.userId, profileId: order.patientId, role: "PATIENT", verified: true }, false);
      if(result.status==="PENDING" && order.attempts>=11 && overdue) await closeUnbooked(order.id,order.patient.userId,"REVIEW");
    } catch (error) {
      if (!(error instanceof Failure && error.status === 402)) {
        if(order.attempts>=11 && overdue) await closeUnbooked(order.id,order.patient.userId,"REVIEW");
        console.error("Checkout requires reconciliation");
      }
    }
  }
  for(let i=0;i<orders.length&&!stopping();i+=4){
    await Promise.all(orders.slice(i,i+4).map(processOrder));
  }
  return orders.length===32;
}
