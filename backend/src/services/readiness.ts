import { prisma } from "../config/prisma.js";

export async function checkSchema(production = process.env.NODE_ENV === "production") {
  await Promise.all([
    prisma.requestWindow.findFirst({ select: { expiresAt: true } }),
    prisma.checkout.findFirst({ select: { nextCheck: true } }),
    prisma.workshopRegistration.findFirst({ select: { workshopId: true } }),
    prisma.appointment.findFirst({ select: { linkNoticeSentAt: true, patientReminderAt: true } }),
    prisma.review.findFirst({ select: { moderatedAt: true } }),
    prisma.questionnaireResponse.findFirst({ select: { storageAgreedAt: true } }),
    prisma.doctor.findFirst({ select: { closedDates: true } }),
  ]);
  if (!production) return;
  const [demo, simulated] = await Promise.all([
    prisma.demoIdentity.findFirst({ select: { userId: true } }),
    prisma.checkout.findFirst({ where: { provider: "sandbox" }, select: { status: true } }),
  ]);
  if (demo || simulated) throw new Error("Development records in production target");
}
