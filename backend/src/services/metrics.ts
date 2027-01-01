import type { RequestHandler } from "express";
import { prisma } from "../config/prisma.js";
import { clinicNow } from "../utils/clinicDates.js";
import { health } from "./operationsHealth.js";

export const totals = {
  requests:0, errors:0, slow:0, seconds:0, directory:0, profile:0, availability:0,
  login:0, otp_sent:0, otp_error:0, verified:0, session_restore:0, checkout:0,
  booked:0, completed:0, cancelled:0,
};
const stages = new Map<string,keyof typeof totals>([
  ["/api/landing/directory","directory"], ["/api/auth/availability","availability"],
  ["/api/auth/verify","verified"], ["/api/auth/session","session_restore"],
  ["/api/auth/otp","otp_sent"], ["/api/auth/checkout","checkout"],
]);

export const measure:RequestHandler = (req,res,next)=>{
  const start = performance.now();
  const path = req.path;
  if (path.startsWith("/api/")) res.once("finish",()=>{
    const seconds=(performance.now()-start)/1000;
    totals.requests++;
    totals.seconds+=seconds;
    if(seconds>1) totals.slow++;
    if(res.statusCode>=500) totals.errors++;
    if(path==="/api/auth/otp"){
      totals.login++;
      if(res.statusCode>=500) totals.otp_error++;
    }
    if(res.statusCode>=400)return;
    const stage = stages.get(path);
    if(stage) totals[stage]++;
    if(/^\/api\/landing\/doctors\/\d+$/.test(path)) totals.profile++;
  });
  next();
};

export const metrics:RequestHandler = async (req,res)=>{
  if(!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress??"") ||
      req.get("X-Forwarded-For") || req.get("Origin")) {
    res.sendStatus(404);
    return;
  }
  const lines = Object.entries(totals).map(([key,value])=>"rk_"+key+"_total "+value);
  lines.push("rk_paused "+Number(process.env.BOOKING_PAUSED==="true"),
    "rk_worker_last_seconds "+Number(health.followups.finishedAt)/1000,
    "rk_worker_failures_total "+(health.followups.failures+health.maintenance.failures));
  const start=performance.now();
  try {
    const now = clinicNow();
    const [review,pending,overdue] = await Promise.all([
      prisma.checkout.count({where:{status:"REVIEW"}}),
      prisma.checkout.findFirst({where:{status:"PENDING",nextCheck:{lte:new Date()}},orderBy:{nextCheck:"asc"},select:{nextCheck:true}}),
      prisma.appointment.findFirst({where:{status:"CONFIRMED",endAt:{lte:now},endNoticeSentAt:null},
        orderBy:{endAt:"asc"},select:{endAt:true}}),
    ]);
    lines.push("rk_db_up 1","rk_db_seconds "+(performance.now()-start)/1000,
      "rk_review "+review,
      "rk_queue_seconds "+Math.max(0,pending?.nextCheck?Date.now()-Number(pending.nextCheck):0,
        overdue?Number(now)-Number(overdue.endAt):0)/1000);
  } catch { lines.push("rk_db_up 0"); }
  res.set("Content-Type","text/plain; version=0.0.4; charset=utf-8").send(lines.join("\n")+"\n");
};
