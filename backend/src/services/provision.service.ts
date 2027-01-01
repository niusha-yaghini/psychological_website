import {grant} from "./workspace/partnership.js";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { toEnglishDigits } from "../utils/clinicDates.js";

// Synthetic local fixtures only. Real professionals must use the review workflow.
export async function provisionClinician(input: unknown) {
  const target=new URL(process.env.DATABASE_URL??"");
  if(!["development","test"].includes(process.env.NODE_ENV??"") || !["127.0.0.1","localhost"].includes(target.hostname) || !/_(local|test|demo)(_|$)/.test(target.pathname)) throw new Error("Local fixtures only");
  const { phone, ...profile } = z.strictObject({
    phone: z.string().transform(toEnglishDigits).pipe(z.string().regex(/^9\d{9}$/)),
    fullName: z.string().trim().min(2).max(150),
    specialty: z.string().trim().min(2).max(150),
    pricePerHour: z.number().int().positive().max(715827882),
  }).parse(input);
  return prisma.user.create({
    data: { phone, role: "DOCTOR", isActive: true, isVerified: true, settings: { create: {} },
      doctor: { create: { ...profile, grants:{create:grant}, application:{ create:{license:phone,reservedLicense:phone,degree:"fixture",field:"fixture",
        province:"fixture",city:"fixture",state:"VERIFIED",validUntil:new Date("2099-01-01"),visible:true,acceptedAt:new Date(),developmentOnly:true} }, availableDays: [], availableTimes: [] } } },
    select: { id: true, doctor: { select: { id: true } } },
  });
}
