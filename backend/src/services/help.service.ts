import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import type { Actor } from "./workspace/contract.js";
import { phone, consume } from "./auth.service.js";
import { sendNeutral, smsEnabled } from "./neutralSms.js";

const id = z.number().int().positive().max(2147483647);
const category = z.enum(["ACCOUNT","PAYMENT","APPOINTMENT","COMPLAINT","TECH","LICENSE","SETTLEMENT","ACCESS","CORRECT","RESTRICT","ERASURE"]);
export const safeText = z.string().trim().min(3).max(600).refine(value =>
  !/رمز|گذرواژه|کد (?:تایید|تأیید|ورود|پیامک)|password|otp|(?:[0-9۰-۹٠-٩][ -]*){4}/i.test(value));
const missing = () => new Failure(404,"MISSING","درخواست یا نوبت در دسترس نیست.");
const target = (urgent:boolean) => new Date(Date.now() + (urgent ? 4 : 48)*3600000);
export function info() {
  const resource = z.url({protocol:/^https$/}).safeParse(process.env.CLINIC_APPROVED_RESOURCE_URL);
  return { hours:process.env.SUPPORT_HOURS?.trim() || null,
    resource:resource.success && process.env.CLINIC_RESOURCE_SIGNOFF?.trim() ? resource.data : null,
    sms:smsEnabled() };
}

export async function inbox(actor:Actor, query:unknown) {
  const {before, ticket} = z.strictObject({before:z.coerce.number().pipe(id).optional(),ticket:z.coerce.number().pipe(id).optional()}).parse(query);
  const [items, visits, sms] = await Promise.all([
    prisma.supportCase.findMany({where:{userId:actor.userId,visible:true,id:ticket ?? (before ? {lt:before}:undefined)},
      orderBy:{id:"desc"}, take:21, select:{id:true,note:true,category:true,createdAt:true,resolvedAt:true,resolution:true,
        appointmentId:true,assignedTo:true,escalated:true,recovery:{select:{state:true,expiresAt:true}},
        messages:{orderBy:{id:"asc"},select:{id:true,body:true,staff:true,createdAt:true}}}}),
    actor.limited ? [] : prisma.appointment.findMany({where:actor.role==="DOCTOR" ? {doctorId:actor.profileId}:{patientId:actor.profileId},
      orderBy:{startAt:"desc"}, take:60,select:{id:true,startAt:true}}),
    prisma.consentEvent.findFirst({where:{userId:actor.userId,kind:"SMS"},orderBy:{id:"desc"},select:{accepted:true}})
  ]);
  return {items:items.slice(0,20).map(({assignedTo,...item})=>({...item,assigned:!!assignedTo})),more:items.length>20,visits,sms:!!sms?.accepted};
}

export async function submit(actor:Actor,input:unknown){
  const userId=actor.userId;
  const d=z.discriminatedUnion("action",[
    z.strictObject({action:z.literal("new"),category,note:safeText,appointmentId:id.optional()}),
    z.strictObject({action:z.literal("reopen"),id,note:safeText}),
    z.strictObject({action:z.literal("object"),id}),
    z.strictObject({action:z.literal("sms"),accepted:z.boolean(),version:z.literal(1)})
  ]).parse(input);
  return prisma.$transaction(async tx=>{
    if(d.action==="sms"){
      if(actor.role!=="PATIENT" || (d.accepted && !smsEnabled())) throw missing();
      await tx.consentEvent.create({data:{userId,kind:"SMS",version:d.version,accepted:d.accepted}});
      return {};
    }
    if(d.action==="new"){
      if(d.appointmentId && (actor.limited || !await tx.appointment.count({where:{id:d.appointmentId,
        ...(actor.role==="DOCTOR"?{doctorId:actor.profileId}:{patientId:actor.profileId})}}))) throw missing();
      const urgent=d.category==="COMPLAINT";
      const escalated=urgent || ["ACCESS","RESTRICT","CORRECT","ERASURE"].includes(d.category);
      return tx.supportCase.create({data:{userId,visible:true,category:d.category,appointmentId:d.appointmentId,note:d.note,
        priority:urgent?"HIGH":"NORMAL",dueAt:target(urgent),escalated},select:{id:true}});
    }
    const where={id:d.id,userId,visible:true};
    if(d.action==="object"){
      if(!(await tx.phoneRequest.updateMany({where:{caseId:d.id,ticket:where,state:{in:["PENDING","APPROVED"]}},
        data:{state:"DISPUTED",oldPhone:null,newPhone:null}})).count) throw missing();
      await tx.supportCase.update({where,data:{escalated:true,resolvedAt:null,resolution:null,dueAt:target(true),
        messages:{create:{staff:false,body:"اعتراض به تغییر شماره"}}}});
    }else{
      if(!(await tx.supportCase.updateMany({where:{...where,resolvedAt:{not:null}},data:{resolvedAt:null,resolution:null,
        assignedTo:null,dueAt:target(true),priority:"HIGH",escalated:true}})).count) throw missing();
      await tx.caseMessage.create({data:{caseId:d.id,staff:false,body:d.note}});
    }
    return {id:d.id};
  });
}

export async function recover(input:unknown){
  const {oldPhone,newPhone,code}=z.strictObject({oldPhone:phone,newPhone:phone,code:z.string().regex(/^\d{6}$/)})
    .refine(x=>x.oldPhone!==x.newPhone).parse(input);
  const result=await prisma.$transaction(async tx=>{
    if(!await consume(tx,newPhone,"recovery",code)) return false;
    const user=await tx.user.findFirst({where:{phone:oldPhone,role:{in:["PATIENT","DOCTOR"]},isActive:true,isVerified:true,demoIdentity:null},select:{id:true}});
    if(!user || await tx.user.count({where:{phone:newPhone}})) return null;
    await tx.$queryRaw`SELECT id FROM User WHERE id=${user.id} FOR UPDATE`;
    if(await tx.phoneRequest.count({where:{ticket:{userId:user.id},state:"PENDING",expiresAt:{gt:new Date()}}})) return null;
    const ticket=await tx.supportCase.create({data:{userId:user.id,category:"PHONE",visible:true,note:"درخواست بررسی هویت برای تغییر شماره",
      escalated:true,priority:"HIGH",dueAt:target(true), recovery:{create:{oldPhone,newPhone,expiresAt:new Date(Date.now()+72*3600000)}}}});
    await tx.notification.create({data:{userId:user.id,type:"SYSTEM",title:"بررسی امنیت حساب",
      message:"درخواست تغییر شماره ثبت شده است. اگر از شما نیست، از بخش کمک و پیگیری اعتراض کنید."}});
    return ticket.id;
  },{isolationLevel:"ReadCommitted"});
  if(result===false) throw new Failure(400,"CODE","کد نادرست یا منقضی است.");
  if(result) void sendNeutral("SECURITY",oldPhone,"security-"+result).catch(()=>{});
}
