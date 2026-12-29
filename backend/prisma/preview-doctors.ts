// Opt-in fixture for the local UI. No real phone numbers, reviews or availability.
import { prisma } from "../src/config/prisma.js";

import { profiles } from "./initial-data/local-clinic.js";

async function preview() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV !== "development" || !["127.0.0.1","localhost"].includes(url.hostname)
      || url.pathname !== "/rk_local" || process.env.ENABLE_DEMO_API === "true") {
    throw new Error("Only the rk_local development database supports these directory fixtures");
  }
  await prisma.$transaction(async tx => {
    if (await tx.seedRecord.findUnique({where:{sourceKey:"local-clinic:v1"}})) {
      console.info("Local clinic already includes the six directory profiles.");
      return;
    }
    let created = 0;
    for (const [i, [fullName, specialty, experienceYears, pricePerHour, bio]] of profiles.entries()) {
      const key = "rk-preview-" + (i+1);
      const existing = await tx.user.findUnique({where:{phone:key},select:{doctor:{select:{application:true}}}});
      if (existing) {
        const app = existing.doctor?.application;
        if (!app?.developmentOnly || app.reservedLicense !== key) throw new Error("Fixture ID in use");
        continue;
      }
      await tx.user.create({
        data: {
          phone:key, role:"DOCTOR", isVerified:true, settings:{create:{}},
          doctor:{create:{
            fullName, specialty, experienceYears, pricePerHour, bio,
            image:"/images/preview/portrait-"+(i+1)+".webp",
            availableDays:[], availableTimes:[],
            application:{create:{
              license:key, reservedLicense:key, degree:"آزمایشی", field:specialty,
              province:"تهران", city:"تهران", state:"VERIFIED", developmentOnly:true,
              visible:true, validUntil:new Date("2099-01-01"), acceptedAt:new Date()
            }}
          }}
        },select:{id:true}
      });
      created++;
    }
    console.info("New local directory fixtures:",created);
  });
}

try { await preview(); } finally { await prisma.$disconnect(); }
