import {z} from "zod";
import {prisma} from "./config/prisma.js";
import {pilotWeek} from "./services/growth.js";
try{
  const day=z.iso.date().parse(process.argv[2]);
  const week=await pilotWeek(new Date(day+"T00:00:00+03:30"));
  console.log(JSON.stringify(week,null,2));
}catch{
  process.exitCode=1;
  console.error("گزارش آماده نشد. تاریخ شروع یک هفتهٔ کامل، دسترسی خواندن و ظرفیت پایلوت را بررسی کنید.");
}finally{await prisma.$disconnect();}
