import { prisma } from "../config/prisma.js";
import { providerRequest } from "../integrations/provider.js";
import { clinicNow } from "../utils/clinicDates.js";

export const smsEnabled=()=>process.env.NEUTRAL_SMS==="enabled" && !!process.env.SMS_URL?.startsWith("https://") && !!process.env.SMS_TOKEN;

export function outcome(value: unknown){
  const receipt=value as {accepted?:boolean,delivered?:boolean,cost?:number}|undefined;
  const cost=receipt?.cost;
  return {status:receipt?.accepted===true ? receipt.delivered===true?"DELIVERED":"ACCEPTED":"FAILED",
    cost:typeof cost==="number" && Number.isSafeInteger(cost) && cost>=0 && cost<=2147483647 ? cost:null};
}

async function dispatch(channel:string,phone:string,key:string){
  const text=channel==="SECURITY" ? "درخواست تغییر شماره ثبت شد. اگر درخواست از شما نیست، از بخش کمک حساب اعتراض کنید." :
    "یک یادآوری تازه دارید. حساب کاربری خود را بررسی کنید.";
  try {return outcome(await providerRequest("SMS",{to:"+98"+phone,text,idempotencyKey:key}));}
  catch {return {status:"UNKNOWN"};}
}

export async function sendNeutral(channel:"SECURITY",phone:string,dedup:string){
  if(!smsEnabled()) return;
  const receipt=await prisma.deliveryReceipt.create({data:{channel,dedup,status:"SENDING"}});
  await prisma.deliveryReceipt.update({where:{id:receipt.id},data:await dispatch(channel,phone,dedup)});
}

// Reserve once, even on an ambiguous gateway failure. Never replay an uncertain send.
export async function drainReminders(){
  const rows=await prisma.deliveryReceipt.findMany({where:{channel:"REMINDER",status:"QUEUED"},orderBy:{id:"asc"},take:10});
  for(const {id,dedup} of rows){
    if(!dedup || !(await prisma.deliveryReceipt.updateMany({where:{id,status:"QUEUED"},data:{status:"SENDING"}})).count) continue;
    const [,visit,start]=dedup.split("-");
    const appointmentId=Number(visit);
    await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM Appointment WHERE id=${appointmentId} FOR UPDATE`;
      const row=await tx.appointment.findFirst({where:{id:appointmentId,status:"CONFIRMED",startAt:new Date(Number(start))},
        select:{patient:{select:{user:{select:{id:true,isActive:true,phone:true}}}}}});
      const user=row?.patient.user;
      const consent=user?.isActive && await tx.consentEvent.findFirst({where:{userId:user.id,kind:"SMS"},orderBy:{id:"desc"}});
      const data=smsEnabled() && user && consent && consent.accepted && Number(start)>+clinicNow()
        ? await dispatch("REMINDER",user.phone,dedup) : {status:"SKIPPED"};
      await tx.deliveryReceipt.update({where:{id},data});
    },{timeout:12000});
  }
}
