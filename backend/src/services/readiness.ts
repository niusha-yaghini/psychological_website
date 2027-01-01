import { prisma } from "../config/prisma.js";

export async function checkSchema(production = process.env.NODE_ENV === "production") {
  await Promise.all([
    prisma.paymentEntry.findFirst({select:{id:true}}),
    prisma.waitRequest.findFirst({select:{patientId:true}}),
    prisma.usedMeetingLink.findFirst({select:{fingerprint:true}}),
    prisma.scheduleChange.findFirst({select:{id:true}}),
    prisma.panelRevision.findFirst(),
    prisma.commandReceipt.findFirst(),
    prisma.panelGrant.findFirst({select:{version:true}}),
    prisma.checkout.findFirst({select:{attempts:true,origin:true,policyVersion:true,exitReason:true}}),
    prisma.deliveryReceipt.findFirst({select:{status:true,lease:true}}),
    prisma.consentEvent.findFirst({select:{accepted:true}}),
    prisma.supportCase.findFirst({select:{checkoutId:true,visible:true,messages:{select:{id:true},take:1},recovery:{select:{state:true}}}}),
    prisma.adminEvent.findFirst({select:{id:true}}),
    prisma.professionalApplication.findFirst({select:{revision:true}}),
    prisma.requestWindow.findFirst({ select: { expiresAt: true } }),
    prisma.checkout.findFirst({ select: { nextCheck: true } }),
    prisma.workshopComment.findFirst({select:{body:true}}),
    prisma.podcast.findFirst({select:{transcript:true,mediaLicense:true}}),
    prisma.clinicalRevision.findFirst({select:{id:true}}),
    prisma.chartAccess.findFirst({select:{id:true}}),
    prisma.clinicSignal.findFirst({select:{key:true}}),
    prisma.adminCredential.findFirst({select:{scope:true,reviewUntil:true}}),
    prisma.exercise.findFirst({select:{version:true,feedback:true,reviewed:true,difficult:true}}),
    prisma.sessionNote.findFirst({select:{version:true}}),
    prisma.workshopRegistration.findFirst({ select: { workshopId: true } }),
    prisma.appointment.findFirst({ select: { linkNoticeSentAt: true, patientReminderAt: true } }),
    prisma.review.findFirst({ select: { moderatedAt: true } }),
    prisma.questionnaireResponse.findFirst({ select: { storageAgreedAt: true } }),
    prisma.doctor.findFirst({ select: { closedDates: true, maxSessionHours: true, breakHours: true } }),
  ]);
  if (!production) return;
  const [demo, simulated] = await Promise.all([
    prisma.demoIdentity.findFirst({ select: { userId: true } }),
    prisma.checkout.findFirst({ where: { provider: "sandbox" }, select: { status: true } }),
  ]);
  const local = await prisma.professionalApplication.findFirst({where:{developmentOnly:true},select:{doctorId:true}});
  const admin = await prisma.adminCredential.findFirst({where:{production:false},select:{userId:true}});
  if (local || admin || demo || simulated) throw new Error("Development records in production target");
}
