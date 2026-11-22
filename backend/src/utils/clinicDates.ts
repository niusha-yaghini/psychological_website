type JalaliDate = string | null | undefined;
type EnumValue<T extends string> = T;

const jalali = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC",
});

export const formatClinicDate = (value?: Date | null) => value ? jalali.format(value) : "";
export const formatClinicTime = (value: Date) => [value.getUTCHours(), value.getUTCMinutes()]
  .map(part => String(part).padStart(2, "0")).join(":")
  .replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

/** Convert YYYY/MM/DD Jalali date to a UTC Date. */
export function jalaliToGregorianDate(value: JalaliDate, time = "00:00"): Date | null {
  if (!value) return null;

  const normalized = toEnglishDigits(value);
  const match = normalized.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return null;

  let jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);

  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;

  jy += 1595;
  let days =
    -355668 +
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    jd;

  days += jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186;

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;
  const leap = gy % 4 === 0 && (gy % 100 !== 0 || gy % 400 === 0);
  const monthDays = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  let gm = 0;
  while (gm < 12 && gd > monthDays[gm]) {
    gd -= monthDays[gm];
    gm++;
  }

  const [hourText = "0", minuteText = "0"] = toEnglishDigits(time).split(":");
  return new Date(
    Date.UTC(gy, gm, gd, Number(hourText), Number(minuteText), 0, 0),
  );
}

export function dateOnly(value: JalaliDate): Date {
  const converted = jalaliToGregorianDate(value);
  if (!converted)
    throw new Error(`Invalid required Jalali date: ${String(value)}`);
  return converted;
}

export function dateTime(date: string, time: string): Date {
  const converted = jalaliToGregorianDate(date, time);
  if (!converted) throw new Error(`Invalid Jalali date/time: ${date} ${time}`);
  return converted;
}

export function parseDurationSeconds(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = toEnglishDigits(value).split(":").map(Number);
  if (parts.some((part) => Number.isNaN(part))) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

export function normalizeStatus(
  value: string,
): EnumValue<"CONFIRMED" | "COMPLETED" | "CANCELLED"> {
  const statuses: Record<
    string,
    EnumValue<"CONFIRMED" | "COMPLETED" | "CANCELLED">
  > = {
    confirmed: "CONFIRMED",
    completed: "COMPLETED",
    cancelled: "CANCELLED",
    canceled: "CANCELLED",
  };
  const result = statuses[value.toLowerCase()];
  if (!result) throw new Error(`Unsupported appointment status: ${value}`);
  return result;
}

export function normalizeExerciseType(value: string): "DAILY" | "WEEKLY" | "ONE_TIME" {
  const types: Record<string, "DAILY" | "WEEKLY" | "ONE_TIME"> = {
    daily: "DAILY",
    weekly: "WEEKLY",
    "one-time": "ONE_TIME",
    one_time: "ONE_TIME",
  };
  return types[value.toLowerCase()] ?? "ONE_TIME";
}

export function normalizePriority(value: string): "HIGH" | "MEDIUM" | "LOW" {
  const priorities: Record<string, "HIGH" | "MEDIUM" | "LOW"> = {
    high: "HIGH",
    medium: "MEDIUM",
    low: "LOW",
  };
  return priorities[value.toLowerCase()] ?? "MEDIUM";
}

export function normalizePatientStatus(
  value: string,
): "ACTIVE" | "INACTIVE" | "ARCHIVED" {
  const statuses: Record<string, "ACTIVE" | "INACTIVE" | "ARCHIVED"> = {
    active: "ACTIVE",
    inactive: "INACTIVE",
    archived: "ARCHIVED",
  };
  return statuses[value.toLowerCase()] ?? "ACTIVE";
}

export function canPatientCancelAt(startAt: Date, now: Date): boolean {
  return startAt.getTime() - now.getTime() > 24 * 60 * 60 * 1000;
}

// Compare Tehran calendar fields with timestamps stored in the clinic wall-time convention.
const clinicClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
export function clinicNow(now = new Date()) {
  const clinicTime = new Date(clinicClock.format(now).replace(" ", "T") + "Z");
  clinicTime.setUTCMilliseconds(now.getUTCMilliseconds());
  return clinicTime;
}

export function canClinicianCompleteAt(endAt: Date, now: Date): boolean {
  return endAt <= now;
}
