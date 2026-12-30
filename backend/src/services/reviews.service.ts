import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";

// Invoked only from the reviewed operator command. No public comment projection.
const decision = z.strictObject({
  reviewId: z.number().int().positive(),
  operator: z.string().regex(/^[a-zA-Z0-9._-]{1,80}$/),
  status: z.enum(["APPROVED", "REJECTED"]),
});

export async function moderateReview(input: unknown) {
  const { reviewId, operator, status } = decision.parse(input);
  return prisma.$transaction(async tx => {
    const now = new Date();
    const changed = await tx.review.updateMany({ where: { id: reviewId, commentStatus: "PENDING", comment: { not: null } },
      data: { moderatorId: operator, commentStatus: status, approvedAt: status === "APPROVED" ? now : null, moderatedAt: now } });
    if (!changed.count) throw new Failure(409, "DECIDED", "نظر در انتظار بررسی نیست.");
    const review = await tx.review.findUniqueOrThrow({ where: { id: reviewId },
      select: { appointment: { select: { id: true, doctorId: true, patient: { select: { userId: true } } } } } });
    const appointment = review.appointment;
    if (status === "APPROVED") {
      await tx.doctor.update({ where: { id: appointment.doctorId }, data: { approvedReviewCount: { increment: 1 } } });
    }
    await tx.notification.create({ data: {
      userId: appointment.patient.userId, type: "REVIEW", appointmentId: appointment.id,
      title: "بررسی نظر", message: status === "APPROVED" ? "نظر شما تأیید شد." : "نظر شما تأیید نشد.",
    } });
  });
}

