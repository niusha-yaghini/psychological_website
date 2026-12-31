import { phone } from "../auth.service.js";
import { object } from "../workspace/contract.js";
import { safeText } from "../help.service.js";
import { assignScope } from "./access.js";
import { decideReview } from "../reviews.service.js";
import {z} from "zod";
import {prisma} from "../../config/prisma.js";
import {conflict} from "../professional.js";
import {id} from "./review.js";
import {denied, record,type Context, type Tx} from "./identity.js";
import {workshopStart} from "../workshop.service.js";
import {clinicNow} from "../../utils/clinicDates.js";
import {postEntry} from "./ledger.js";

const note=z.string().trim().min(3).max(600);
const reason=z.enum(["REQUEST","SAFETY","SUPPORT","IDENTITY","OPERATIONS"]);
const url=z.url({protocol:/^https$/}).refine(s=>!new URL(s).username&&!new URL(s).password);
const contact=z.strictObject({
  phone:z.string().regex(/^[+0-9۰-۹٠-٩ -]{7,30}$/).nullable(),email:z.email().max(191).nullable(),
  instagram:url.nullable(),telegram:url.nullable(),whatsapp:url.nullable(),youtube:url.nullable(),
  updatedAt:z.iso.datetime().nullable(),
});
const question=z.strictObject({title:z.string().trim().min(1).max(500),subtitle:z.string().trim().max(1000).optional(),
  type:z.enum(["SINGLE","MULTIPLE","SCALE"]),options:z.array(z.string().trim().min(1).max(100)).max(30),
  minValue:z.number().int().min(0).max(99).optional(),maxValue:z.number().int().positive().max(100).optional()});
const form=z.strictObject({title:z.string().trim().min(2).max(200),previous:z.number().int().nonnegative(),
  questions:z.array(question).min(1).max(60)});
export async function configuration(){
  const [site,questionnaire,announcements,workshops]=await Promise.all([
    prisma.siteSettings.findUnique({where:{id:1}}),
    prisma.questionnaire.findFirst({orderBy:{id:"desc"},include:{questions:{orderBy:{order:"asc"}}}}),
    prisma.announcement.findMany({where:{active:true},orderBy:{id:"desc"}}),
    prisma.workshop.findMany({where:{scheduledAt:{gte:new Date(+clinicNow()-86400000)}},orderBy:{scheduledAt:"asc"},
      select:{id:true,title:true,registrationOpen:true,price:true,registered:true,capacity:true}})]);
  return {site,questionnaire,announcements,workshops};
}
async function publish(tx:Tx,ctx:Context,data:unknown){
  const d=form.parse(data);
  const prev=await tx.questionnaire.findFirst({orderBy:{id:"desc"}});
  if((prev?.id??0)!==d.previous) throw conflict();
  const questions=d.questions.map((q,i)=>{
    const base={title:q.title,subtitle:q.subtitle,order:i+1,isRequired:false};
    if(q.type==="SCALE"){
      if(q.minValue==null||q.maxValue==null||q.minValue>=q.maxValue||q.options.length) throw denied();
      return {...base,type:q.type,minValue:q.minValue,maxValue:q.maxValue};
    }
    if(q.options.length<2||new Set(q.options).size!==q.options.length) throw denied();
    return {...base,type:q.type,options:q.options.map((label,n)=>({id:"choice-"+(n+1),label}))};
  });
  await tx.questionnaire.updateMany({where:{isActive:true},data:{isActive:false}});
  const created=await tx.questionnaire.create({data:{title:d.title,version:(prev?.version??0)+1,questions:{create:questions}}});
  await record(tx,ctx,"PUBLISH","questionnaire",created.id);
}
export async function operate(tx:Tx,ctx:Context,operation:string,input:unknown) {
  switch(operation){
    case "media":{
      const row=z.strictObject({id,updatedAt:z.iso.datetime(),mediaLicense:z.string().trim().max(200),
        audioUrl:z.string().trim().max(500)}).parse(input);
      if(row.audioUrl && (!row.mediaLicense || (!/^\/(?!\/)[^\\\s]+$/.test(row.audioUrl) && !url.safeParse(row.audioUrl).success))) throw denied();
      const updated=await tx.podcast.updateMany({where:{id:row.id,updatedAt:new Date(row.updatedAt)},
        data:{mediaLicense:row.mediaLicense || null,audioUrl:row.audioUrl || null}});
      if(!updated.count) throw conflict();
      await record(tx,ctx,"MEDIA","podcast",row.id,"PUBLICATION");
      return;
    }
    case "access": return assignScope(tx,ctx,input);
    case "moderate":{
      const data=z.strictObject({reviewId:id,status:z.enum(["APPROVED","REJECTED"])}).parse(input);
      await decideReview(tx,{...data,operator:"admin-"+ctx.adminId});
      await record(tx,ctx,data.status,"comment",data.reviewId,"MODERATION");
      return;
    }
    case "ledger":return postEntry(tx,ctx,input);
    case "account":{
      const {userId,updatedAt,active,reason:why}=z.strictObject({userId:id,updatedAt:z.iso.datetime(),active:z.boolean(),reason}).parse(input);
      const changed=await tx.user.updateMany({where:{id:userId,role:{in:["DOCTOR","PATIENT"]},demoIdentity:null,
        isVerified:true,isActive:!active,updatedAt:new Date(updatedAt)},data:{isActive:active}});
      if(!changed.count)throw conflict();
      await tx.authSession.deleteMany({where:{userId}});
      await record(tx,ctx,active?"REACTIVATE":"SUSPEND_ACCOUNT","account",userId,why);
      return;
    }
    case "support":
    case "notice":{
      const d=z.strictObject({userId:id,note,category:z.enum(["ACCOUNT","COMPLAINT","PAYMENT","APPOINTMENT","ERASURE"]).optional(),appointmentId:id.optional()}).parse(input);
      const user=await tx.user.findFirstOrThrow({where:{id:d.userId,role:{in:["PATIENT","DOCTOR"]},demoIdentity:null},select:{id:true}});
      if(operation==="support"){
        if(!d.category) throw denied();
        if(d.appointmentId && !await tx.appointment.count({where:{id:d.appointmentId,
          OR:[{patient:{userId:user.id}},{doctor:{userId:user.id}}]}})) throw denied();
        const item=await tx.supportCase.create({data:{userId:user.id,appointmentId:d.appointmentId,category:d.category,note:d.note}});
        await record(tx,ctx,"OPEN","case",item.id,d.category);
      }else{
        const message=await tx.notification.create({data:{userId:user.id,type:"SYSTEM",title:"پیام مدیریت",message:d.note}});
        await record(tx,ctx,"NOTIFY","notification",message.id);
      }
      return;
    }
    case "triage":{
      const d=z.strictObject({id,priority:z.enum(["HIGH","NORMAL"]),escalate:z.boolean()}).parse(input);
      const updated=await tx.supportCase.updateMany({where:{id:d.id,resolvedAt:null,...(ctx.scope!=="OWNER" && {escalated:false})},
        data:{priority:d.priority,assignedTo:d.escalate?null:ctx.adminId,...(d.escalate && {escalated:true}),
          dueAt:new Date(Date.now()+(d.priority==="HIGH"?4:48)*3600000)}});
      if(!updated.count) throw conflict();
      await record(tx,ctx,d.escalate?"ESCALATE":"CLAIM","case",d.id,d.priority);
      return;
    }
    case "change-phone":{
      if(ctx.scope!=="OWNER") throw denied();
      const d=z.strictObject({id,verifiedInPerson:z.literal(true),newPhone:z.string().regex(/^9\d{9}$/)}).parse(input);
      const r=await tx.phoneRequest.findFirst({where:{caseId:d.id,state:"PENDING",expiresAt:{gt:new Date()},
        newPhone:d.newPhone,ticket:{resolvedAt:null}},select:{oldPhone:true,ticket:{select:{userId:true}}}});
      if(!r?.oldPhone || await tx.user.count({where:{phone:d.newPhone}})) throw conflict();
      const userId=r.ticket.userId;
      if(!(await tx.user.updateMany({where:{id:userId,phone:r.oldPhone,isActive:true,isVerified:true,
        role:{in:["DOCTOR","PATIENT"]},demoIdentity:null},data:{phone:d.newPhone}})).count) throw conflict();
      await tx.authSession.deleteMany({where:{userId}});
      const patient=await tx.patient.findUnique({where:{userId},select:{profileDetails:true}});
      const details=object(patient?.profileDetails);
      if(patient && phone.safeParse(details.contact).data===r.oldPhone){
        await tx.patient.update({where:{userId},data:{profileDetails:{...details,contact:d.newPhone}}});
      }
      await tx.otpChallenge.deleteMany({where:{phone:{in:[r.oldPhone,d.newPhone]}}});
      await tx.consentEvent.create({data:{userId,kind:"SMS",version:1,accepted:false}});
      await tx.phoneRequest.update({where:{caseId:d.id},data:{state:"APPROVED",oldPhone:null,newPhone:null}});
      const resolution="شماره ورود پس از احراز هویت حضوری تغییر کرد و همه نشست‌ها بسته شدند.";
      await tx.supportCase.update({where:{id:d.id},data:{resolution,resolvedAt:new Date(),assignedTo:ctx.adminId,
        messages:{create:{staff:true,body:resolution}}}});
      await record(tx,ctx,"CHANGE_PHONE","case",d.id,"IN_PERSON");
      return;
    }
    case "resolve":{
      const d=z.strictObject({id,note}).parse(input);
      const current=await tx.supportCase.findFirst({where:{id:d.id,...(ctx.scope!=="OWNER" && {escalated:false})}});
      if(!current) throw denied();
      if(current.visible){
        safeText.parse(d.note);
        await tx.caseMessage.create({data:{caseId:d.id,staff:true,body:d.note}});
      }
      await tx.phoneRequest.updateMany({where:{caseId:d.id,state:"PENDING"},data:{state:"DECLINED",oldPhone:null,newPhone:null}});
      if(!(await tx.supportCase.updateMany({where:{id:d.id,resolvedAt:null},data:{resolution:d.note,resolvedAt:new Date(),assignedTo:ctx.adminId}})).count) throw conflict();
      const ticket=await tx.supportCase.findUniqueOrThrow({where:{id:d.id}});
      await tx.notification.create({data:{userId:ticket.userId,appointmentId:ticket.appointmentId,type:"SYSTEM",
        title:"پاسخ پشتیبانی به درخواست "+d.id.toLocaleString("fa-IR"),message:ticket.visible?"پاسخ را در بخش کمک و پیگیری بخوانید.":d.note}});
      await record(tx,ctx,"RESOLVE","case",d.id);return;
    }
    case "publish":return publish(tx,ctx,input);
    case "publication":{
      const {id:key,active}=z.strictObject({id,active:z.boolean()}).parse(input);
      const latest=await tx.questionnaire.findFirstOrThrow({orderBy:{id:"desc"}});
      if(latest.id!==key||latest.isActive===active) throw conflict();
      await tx.questionnaire.updateMany({where:{isActive:true},data:{isActive:false}});
      await tx.questionnaire.update({where:{id:key},data:{isActive:active}});
      await record(tx,ctx,active?"ENABLE":"DISABLE","questionnaire",key);return;
    }
    case "contact":{
      const {updatedAt,...fields}=contact.parse(input);
      if(updatedAt){
        if(!(await tx.siteSettings.updateMany({where:{id:1,updatedAt:new Date(updatedAt)},data:fields})).count)throw conflict();
      }else await tx.siteSettings.create({data:{id:1,...fields}});
      await record(tx,ctx,"UPDATE","contact",1);return;
    }
    case "announce":{
      const d=z.strictObject({message:note.max(500)}).parse(input);
      const row=await tx.announcement.create({data:d});
      await record(tx,ctx,"PUBLISH","announcement",row.id);return;
    }
    case "withdraw":{
      const d=z.strictObject({id}).parse(input);
      if(!(await tx.announcement.updateMany({where:{id:d.id,active:true},data:{active:false}})).count)throw conflict();
      await record(tx,ctx,"WITHDRAW","announcement",d.id);return;
    }
    case "workshop":{
      const d=z.strictObject({id,active:z.boolean()}).parse(input);
      await tx.$queryRaw`SELECT id FROM Workshop WHERE id=${d.id} FOR UPDATE`;
      const workshop=await tx.workshop.findUniqueOrThrow({where:{id:d.id}});
      if(workshop.registrationOpen===d.active || (d.active && (workshop.price!==0 || !workshop.isUpcoming ||
        !workshop.capacity || workshop.capacity<=workshop.registered || (workshopStart(workshop)?.valueOf()??0)<=+clinicNow()))) throw conflict();
      await tx.workshop.update({where:{id:d.id},data:{registrationOpen:d.active}});
      await record(tx,ctx,d.active?"OPEN":"CLOSE","workshop",d.id);return;
    }
    default:throw denied();
  }
}
