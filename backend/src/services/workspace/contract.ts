import { z } from "zod";
import type { Prisma } from "../../generated/prisma/client.js";
import { formatClinicDate as date, jalaliToGregorianDate, toEnglishDigits } from "../../utils/clinicDates.js";

export type Transaction = Prisma.TransactionClient;
export type Actor = { userId: number; role: "PATIENT" | "DOCTOR"; profileId: number; verified?: boolean; limited?: boolean };
export class DemoRequestError extends Error {
  constructor(message: string, readonly code?: "PATIENT_APPOINTMENT_OVERLAP" | "CLINICIAN_APPOINTMENT_OVERLAP" | "PAYMENT_PENDING") {
    super(message);
  }
}

const channel = z.strictObject({ enabled: z.boolean(), method: z.enum(["sms", "email"]) });
export const notificationSettings = z.strictObject({
  sessionReminder: channel.extend({ timing: z.number().int().min(1).max(168) }),
  exerciseReminder: channel, therapistMessages: channel, weeklyReport: channel,
});
export const displaySettings = z.strictObject({
  darkMode: z.boolean(), language: z.enum(["fa", "en"]), showReadNotifications: z.boolean(),
});
export const defaults = {
  sessionReminder: { enabled: false, method: "sms", timing: 2 },
  exerciseReminder: { enabled: false, method: "sms" },
  therapistMessages: { enabled: false, method: "sms" },
  weeklyReport: { enabled: false, method: "email" },
};

export function object(value: Prisma.JsonValue | undefined) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export const owner = (actor: Actor) => actor.role === "PATIENT"
  ? { patientId: actor.profileId }
  : { doctorId: actor.profileId };

export const relatedPatient = (doctorId: number): Prisma.PatientWhereInput => ({
  appointments: { some: { doctorId } },
});

export type Payload = Record<string, unknown>;
export const str = (value: unknown, max = 500) => {
  if (typeof value !== "string" || value.length > max) throw new DemoRequestError("مقدار ورودی نامعتبر است.");
  return value.trim();
};
export const required = (value: unknown, max = 500) => {
  const result = str(value, max);
  if (!result) throw new DemoRequestError("مقدار الزامی وارد نشده است.");
  return result;
};
export const optional = (value: unknown, max?: number) => value == null ? "" : str(value, max);
export const bool = (value: unknown) => {
  if (typeof value !== "boolean") throw new DemoRequestError("مقدار ورودی نامعتبر است.");
  return value;
};
export const id = (value: unknown) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0 || value > 2147483647) throw new DemoRequestError("شناسه نامعتبر است.");
  return value;
};
export const deny = () => { throw new DemoRequestError("این عملیات برای حساب فعلی مجاز نیست."); };
export const parseDate = (value: unknown) => {
  const input = optional(value, 16);
  if (!input) return null;
  const result = jalaliToGregorianDate(input);
  if (!result || toEnglishDigits(date(result)) !== toEnglishDigits(input).split(/[/-]/).map(part => part.padStart(2, "0")).join("/")) {
    throw new DemoRequestError("تاریخ نامعتبر است.");
  }
  return result;
};

export function parseSchedule(day: unknown, clock: unknown) {
  const dayText = toEnglishDigits(required(day, 16));
  const timeText = toEnglishDigits(required(clock, 8));
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(dayText) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeText)) {
    throw new DemoRequestError("تاریخ یا ساعت نوبت نامعتبر است.");
  }
  const parsed = jalaliToGregorianDate(dayText, timeText);
  if (!parsed) throw new DemoRequestError("تاریخ نوبت نامعتبر است.");
  if (toEnglishDigits(date(parsed)) !== dayText) throw new DemoRequestError("تاریخ نوبت نامعتبر است.");
  return parsed;
}

export function safeMeetingLink(value: string | null): boolean {
  if (!value || !/^https:\/\/[^\s\\]+$/i.test(value)) return false;
  try {
    const url = new URL(value);
      const allowed = process.env.MEETING_ALLOWED_ORIGINS?.split(",").map(s => s.trim()).filter(Boolean);
      return url.protocol === "https:" && !url.username && !url.password &&
        (allowed?.length ? allowed.includes(url.origin) : process.env.NODE_ENV !== "production");
  } catch { return false; }
}
