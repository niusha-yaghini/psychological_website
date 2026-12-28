// Opt-in fixture for the local UI. No real phone numbers, reviews or availability.
import { prisma } from "../src/config/prisma.js";

const profiles = [
  ["سارا نیک‌پی", "درمان فردی", 10, 650000, "در جلسات فردی روی شناخت الگوهای تکراری، عزت‌نفس و کنار آمدن با تغییرات زندگی کار می‌کنیم."],
  ["امیر کیان‌مهر", "زوج‌درمانی", 15, 850000, "به زوج‌ها کمک می‌کنم هنگام اختلاف، حرف یکدیگر را بشنوند و دربارهٔ نیازها و مرزهایشان گفت‌وگو کنند."],
  ["لیلا مهرآیین", "روان‌شناسی کودک", 7, 550000, "با بازی و گفت‌وگو به کودکان و والدین کمک می‌کنم احساسات یکدیگر را بهتر بشناسند و به زبان بیاورند."],
  ["مینا رادمنش", "مشاوره خانواده", 19, 900000, "در جلسات خانواده به رابطهٔ والدین و فرزندان، نقش هر عضو و شیوهٔ حل اختلاف می‌پردازیم."],
  ["آرمان به‌نیا", "درمان نوجوانان", 8, 600000, "با نوجوانان دربارهٔ دوستی‌ها، فشار درس و مدرسه و پیدا کردن مسیر شخصی‌شان گفت‌وگو می‌کنم."],
  ["نازنین روشن‌دل", "مدیریت اضطراب", 12, 750000, "در کنار هم موقعیت‌های اضطراب‌آور را بررسی می‌کنیم و راه‌های مواجهه با نگرانی‌های روزمره را تمرین می‌کنیم."],
] as const;

async function preview() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV !== "development" || !["127.0.0.1","localhost"].includes(url.hostname)
      || url.pathname !== "/rk_local" || process.env.ENABLE_DEMO_API === "true") {
    throw new Error("Only the rk_local development database supports these directory fixtures");
  }
  await prisma.$transaction(async tx => {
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
