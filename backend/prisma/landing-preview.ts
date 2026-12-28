import {prisma} from "../src/config/prisma.js";
import {initialData} from "./initial-data/index.js";
import {buildSynchronizer} from "./seed-sync.js";
import {syncWorkshops} from "./seed.js";

// Explicit local preview only. Leave all other public and clinical records alone.
const url = new URL(process.env.DATABASE_URL!);
if (process.env.NODE_ENV !== "development" || url.hostname !== "127.0.0.1" ||
    url.pathname !== "/rk_local" || url.port !== "33847" || process.argv[2] !== "--confirm") {
  throw new Error("Expected the local preview target and --confirm");
}
try {
  await prisma.$transaction(async tx=>{
    const {sync}=buildSynchronizer(tx,2);
    await syncWorkshops(sync,initialData.workshops);
    for (const n of [1,2]) {
      const key = "preview:noise:"+n;
      if (await tx.seedRecord.findUnique({where:{sourceKey:key}})) continue;
      const audioUrl="/podcasts/preview-"+n+".wav";
      await sync("podcast",key,{
        title:n===1?"نگاهی به اضطراب روزمره":"گفت‌وگو در رابطه",
        description:"نمونهٔ آزمایشی پخش صدا · فقط دو ثانیه نویز ملایم",
        publishedAt:new Date(Date.now()-(3-n)*60000),durationSeconds:2,
        episodeNumber:n,audioUrl,isLatest:false,
        transcript:[{at:0,text:"شروع نویز ملایم"},{at:1,text:"ادامهٔ نویز تا پایان نمونه"}]
      },[],{audioUrl});
    }
  });
  console.log("Local workshop and audio preview ready");
} finally {await prisma.$disconnect();}
