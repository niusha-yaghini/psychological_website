import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { toEnglishDigits } from "../utils/clinicDates.js";

// Offline operator action after identity and professional review. No public role selection.
export async function provisionClinician(input: unknown) {
  const { phone, ...profile } = z.strictObject({
    phone: z.string().transform(toEnglishDigits).pipe(z.string().regex(/^9\d{9}$/)),
    fullName: z.string().trim().min(2).max(150),
    specialty: z.string().trim().min(2).max(150),
    pricePerHour: z.number().int().positive().max(715827882),
  }).parse(input);
  return prisma.user.create({
    data: { phone, role: "DOCTOR", isActive: true, isVerified: true, settings: { create: {} },
      doctor: { create: { ...profile, availableDays: [], availableTimes: [] } } },
    select: { id: true, doctor: { select: { id: true } } },
  });
}
