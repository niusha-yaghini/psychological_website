import type { Prisma } from "../generated/prisma/client.js";
import { formatClinicDate, formatClinicTime } from "../utils/clinicDates.js";

type Participant = { userId: number; fullName: string };
type Appointment = {
  id: number;
  startAt: Date;
  endAt: Date;
  patient: Participant;
  doctor: Participant;
};
type Event =
  | { kind: "booking" | "completion" }
  | { kind: "cancellation"; byDoctor: boolean; reason: string | null }
  | { kind: "end"; resolving: boolean; createdAt: Date }
  | { kind: "no-show"; createdAt: Date };

export async function notifyAppointment(tx: Prisma.TransactionClient, appointment: Appointment, event: Event) {
  const { id: appointmentId, patient, doctor, startAt, endAt } = appointment;
  const dates = `در تاریخ ${formatClinicDate(startAt)} از ساعت ${formatClinicTime(startAt)} تا ساعت ${formatClinicTime(endAt)}`;
  const forPatient = `نوبت شما با ${doctor.fullName} ${dates}`;
  const forDoctor = `نوبت شما با ${patient.fullName} ${dates}`;
  const notices: Prisma.NotificationCreateManyInput[] = [];
  switch (event.kind) {
    case "booking":
      notices.push(
        { appointmentId, userId: patient.userId, type: "BOOKING", title: "تأیید رزرو نوبت", message: `${forPatient} پس از پرداخت با موفقیت ثبت شد.` },
        { appointmentId, userId: doctor.userId, type: "BOOKING", title: "رزرو نوبت جدید", message: `نوبت جدیدی با ${patient.fullName} ${dates} رزرو شد.` },
      );
      break;
    case "cancellation": {
      const detail = `توسط ${event.byDoctor ? "روانشناس" : "مراجع"} لغو شد. علت لغو: ${event.reason || "دلیل ثبت نشده"}. لغو باعث بازپرداخت خودکار نمی‌شود.`;
      notices.push(
        { appointmentId, userId: patient.userId, type: "CANCELLED", title: "لغو نوبت", message: `${forPatient} ${detail}` },
        { appointmentId, userId: doctor.userId, type: "CANCELLED", title: "لغو نوبت", message: `${forDoctor} ${detail}` },
      );
      break;
    }
    case "completion":
      notices.push({ appointmentId, userId: patient.userId, type: "SYSTEM", title: "جلسه انجام شد", message: `${forPatient} انجام شد.` });
      break;
    case "end":
      notices.push({
        appointmentId, userId: doctor.userId, type: "REMINDER", createdAt: event.createdAt,
        title: event.resolving ? "پایان زمان جلسه" : "ثبت نتیجه جلسه",
        message: `زمان ${forDoctor} به پایان رسیده است. ${event.resolving
          ? "نتیجه جلسه ثبت شد."
          : "آیا جلسه برگزار شد؟ لطفاً نتیجه جلسه را ثبت کنید."}`,
      });
      break;
    case "no-show":
      notices.push({
        appointmentId, userId: doctor.userId, type: "REMINDER", createdAt: event.createdAt,
        title: "جلسه در انتظار تعیین نتیجه",
        message: `نتیجه ${forDoctor} ثبت نشده و وضعیت آن به انجام‌نشده تغییر یافته است. لطفاً نتیجه جلسه را مشخص کنید.`,
      });
      break;
  }
  await tx.notification.createMany({ data: notices });
}
