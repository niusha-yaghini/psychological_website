import { prisma } from "../config/prisma.js";
import { demoDatabaseEnabled } from "../config/demo.js";
import { Failure } from "../middleware/errors.js";
import { clinicNow, formatClinicDate, toEnglishDigits } from "../utils/clinicDates.js";
import { eligibleDoctor } from "./professional.js";

const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "long", timeZone: "UTC" });
const hour = 3600000;
const day = 24 * hour;
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter(v => typeof v === "string") : [];

export async function getPublicDoctor(rawId: string, scope?:{patientId:number;week:number}) {
  const id = Number(rawId);
  const missing = new Failure(404, "NOT_FOUND", "این پروفایل در دسترس نیست.");
  if (!/^[1-9]\d{0,9}$/.test(rawId) || id > 2147483647) throw missing;
  const demo = demoDatabaseEnabled();
  const doctor = await prisma.doctor.findFirst({
    where: { id, ...(!demo && eligibleDoctor()) },
    select: {
      id: true, fullName: true, specialty: true, bio: true, image: true, experienceYears: true,
      pricePerHour: true,maxSessionHours:true, breakHours: true, availableDays: true, availableTimes: true, closedDates: true,
    },
  });
  if (!doctor) throw missing;

  // Schedule columns are Tehran wall time. Hold expiration is an actual instant.
  const instant = new Date();
  const now = clinicNow(instant);
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())+
    (scope?scope.week*7-(now.getUTCDay()+1)%7:0)*day;
  const count=scope?7:28;
  const rest = doctor.breakHours * hour;
  const range={endAt:{gt:new Date(Math.max(+now,midnight)-rest)},startAt:{lt:new Date(midnight+count*day+rest)},
    ...(scope?{OR:[{doctorId:id},{patientId:scope.patientId}]}:{doctorId:id})};
  const select = { doctorId:true,startAt: true, endAt: true };
  const [confirmed, holds, ratings] = await Promise.all([
    prisma.appointment.findMany({ where: { ...range, status: "CONFIRMED" }, select }),
    prisma.checkout.findMany({ where: { ...range, status: "PENDING", holdUntil: { gt: instant } }, select }),
    scope?{_avg:{rating:null},_count:{rating:0}}:prisma.review.aggregate({ where: { appointment: { doctorId: id, status: "COMPLETED" } },
      _avg: { rating: true }, _count: { rating: true } }),
  ]);
  const busy = [...confirmed, ...holds];
  const days = strings(doctor.availableDays);
  const closed = strings(doctor.closedDates).map(toEnglishDigits);
  const hours = [...new Set(strings(doctor.availableTimes).map(toEnglishDigits))]
    .filter(time => /^(?:[01]\d|2[0-2]):00$/.test(time)).sort();
  const availability = [];
  for (let offset = 0; offset < count && doctor.pricePerHour > 0; offset++) {
    const date = new Date(midnight + offset * day);
    const label = toEnglishDigits(formatClinicDate(date));
    const name = weekday.format(date);
    if (!days.includes(name) || closed.includes(label)) continue;
    const times = hours.filter(time => {
      const start = +date + Number(time.slice(0, 2)) * hour;
      return start >= +now + hour && !busy.some(b => b.startAt && b.endAt &&
        +b.startAt < start + hour + (b.doctorId===id?rest:0) && +b.endAt + (b.doctorId===id?rest:0) > start);
    });
    if (times.length) availability.push({ date: label, weekday: name, times });
  }
  return {
    maxSessionHours:doctor.maxSessionHours,breakHours:doctor.breakHours,id, fullName: doctor.fullName, specialty: doctor.specialty, bio: doctor.bio, image: doctor.image,
    experienceYears: doctor.experienceYears, pricePerHour: doctor.pricePerHour, verified: !demo,
    averageRating: ratings._avg.rating, ratingCount: ratings._count.rating, availability,
    simulatedPayment: demo || process.env.PAYMENT_PROVIDER === "sandbox",
  };
}
