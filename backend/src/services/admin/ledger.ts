import { z } from "zod";
import { Failure } from "../../middleware/errors.js";
import { totals } from "../paymentHistory.service.js";
import { record, type Context, type Tx } from "./identity.js";

const entry = z.strictObject({
  order: z.string().min(1).max(80),
  kind: z.enum(["MATCH","PAYOUT","REFUND","REVERSE"]),
  amount: z.number().int().positive().max(2147483647),
  reference: z.string().trim().regex(/^[A-Za-z0-9._:-]{4,120}$/),
  reversesId: z.number().int().positive().optional(),
});
const conflict = () => new Failure(409, "LEDGER", "مبلغ، مانده یا وضعیت سفارش با این عملیات سازگار نیست.");

// Records verified external facts only. Never calls a bank or changes appointment status.
export async function postEntry(tx: Tx, ctx: Context, input: unknown) {
  const row = entry.parse(input);
  await tx.$queryRaw`SELECT id FROM Checkout WHERE id=${row.order} FOR UPDATE`;
  const order = await tx.checkout.findUniqueOrThrow({ where: { id: row.order },
    include: { entries: true, patient: { select: { userId: true } } } });
  if (!["PAID","REVIEW"].includes(order.status)) throw conflict();
  const balance = totals(order.entries);
  if (row.kind === "REVERSE") {
    const previous = order.entries.find(e => e.id === row.reversesId);
    if (!previous || previous.kind === "REVERSE" || previous.amount !== row.amount ||
      (previous.kind === "MATCH" && (balance.refunded || balance.settled))) throw conflict();
  } else {
    if (row.reversesId) throw conflict();
    if (row.kind === "MATCH") {
      if (balance.matched || row.amount !== order.amount || !order.reference || order.reference !== row.reference) throw conflict();
    } else {
      if (!balance.matched || row.amount + balance.refunded + balance.settled > balance.matched) throw conflict();
      if (row.kind === "PAYOUT") {
        const completed = await tx.transaction.findFirst({ where: { bookingKey: order.id, status: "PAID",
          appointment: { status: "COMPLETED", patientId: order.patientId, doctorId: order.doctorId ?? -1 } }, select: { id: true } });
        if (order.status !== "PAID" || !completed) throw conflict();
      }
    }
  }
  const posted = await tx.paymentEntry.create({ data: {
    checkoutId: order.id, adminId: ctx.adminId, kind: row.kind, amount: row.amount,
    reference: row.reference, reversesId: row.reversesId,
  } });
  await record(tx, ctx, row.kind, "paymentEntry", posted.id, "OPERATIONS");
  if (row.kind === "REFUND" || row.kind === "REVERSE") {
    await tx.notification.create({ data: { userId: order.patient.userId, type: "SYSTEM",
      title: "به‌روزرسانی رسید", message: "برای بررسی آخرین وضعیت مالی، سابقهٔ پرداخت را ببینید." } });
  }
}
