import {health} from "../operationsHealth.js";
import { z } from "zod";
import { prisma as db } from "../../config/prisma.js";
import { clinicNow, toEnglishDigits } from "../../utils/clinicDates.js";
import { stateOf, eligibility } from "../professional.js";
import { record, type Context, denied } from "./identity.js";
import { evidenceEnabled } from "../evidence.js";
import { id } from "./review.js";
import { trainingAccount } from "./training.js";
import { totals } from "../paymentHistory.service.js";

const range=z.object({from:z.iso.date().optional(),to:z.iso.date().optional()}).refine(v=>!v.from||!v.to||v.from<=v.to);
function bounds({from,to}:z.infer<typeof range>,civil=false){
  const start=(v:string)=>new Date(v+(civil?"T00:00:00Z":"T00:00:00+03:30"));
  return {gte:from?start(from):undefined,lt:to?new Date(+start(to)+86400000):undefined};
}
export async function overview(input:unknown){
  const dates=range.parse(input), createdAt=bounds(dates), startAt=bounds(dates,true);
  const [users,active,registered,verified,pending,restricted,appointments,upcoming,volumes,orders,openCases,late,missing,expired]=await Promise.all([
    db.user.groupBy({by:["role"],where:{isVerified:true,demoIdentity:null},_count:true}),
    db.user.count({where:{isVerified:true,isActive:true,demoIdentity:null}}),
    db.user.count({where:{createdAt,isVerified:true,demoIdentity:null}}),
    db.doctor.count({where:{application:eligibility(),user:{isActive:true,isVerified:true,demoIdentity:null}}}),
    db.professionalApplication.count({where:{state:"PENDING"}}),
    db.professionalApplication.count({where:{state:{in:["SUSPENDED","REVOKED","REJECTED"]}}}),
    db.appointment.groupBy({by:["status"],where:{startAt},_count:true}),
    db.appointment.count({where:{status:"CONFIRMED",startAt,AND:{startAt:{gt:clinicNow()}}}}),
    db.transaction.groupBy({by:["status"],where:{createdAt},_count:true,_sum:{amount:true}}),
    db.checkout.groupBy({by:["status"],where:{createdAt},_count:true}),
    db.supportCase.count({where:{resolvedAt:null}}),
    db.checkout.count({where:{status:"PENDING",nextCheck:{lt:new Date(Date.now()-120000)}}}),
    db.appointment.count({where:{status:"CONFIRMED",endAt:{lt:new Date(+clinicNow()-3600000)}}}),
    db.professionalApplication.count({where:{state:"VERIFIED",validUntil:{lte:new Date()}}}),
  ]);
  const recent=await db.adminEvent.findMany({where:{createdAt},select:{action:true,createdAt:true},orderBy:{id:"desc"},take:5});
  const [pendingOrders,reviewCount,dead]=await Promise.all([
    db.checkout.aggregate({where:{status:"PENDING"},_min:{createdAt:true},_sum:{attempts:true}}),
    db.checkout.count({where:{status:"REVIEW"}}),
    db.deliveryReceipt.count({where:{status:"DEAD"}})
  ]);
  return {queue:{oldest:pendingOrders._min.createdAt,attempts:pendingOrders._sum.attempts??0,reviewCount,dead},health,recent,users,active,registered,verified,pending,restricted,appointments,upcoming,volumes,orders,openCases,late,missing,expired,
    evidenceEnabled:evidenceEnabled(),checkedAt:new Date()};
}
const filter=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),
  q:z.string().trim().max(80).transform(toEnglishDigits).default(""),state:z.string().max(32).default(""),
  sort:z.enum(["asc","desc"]).default("desc"),from:z.iso.date().optional(),to:z.iso.date().optional()});
const item={fullName:true} as const;
const parties={patient:{select:item},doctor:{select:item}};
export async function list(section:string,input:unknown,ctx:Context){
  const {page,q,state,sort}=filter.parse(input);
  const dates=range.parse(input);
  const size=12;
  const paging={skip:(page-1)*size,take:size+1,orderBy:{id:sort}};
  const search=q?{contains:q}:undefined;
  const number=/^[1-9]\d{0,8}$/.test(q)?Number(q):-1;
  function result<T>(rows:T[]){return {page,more:rows.length>size,items:rows.slice(0,size)};}
  if(section==="media"){
    await record(db,ctx,"LIST","media");
    const rows=await db.podcast.findMany({...paging,where:q?{OR:[{id:number},{title:search}]}:{},
      select:{id:true,title:true,mediaLicense:true,publishedAt:true,updatedAt:true,transcript:true,audioUrl:true}});
    return result(rows.map(({transcript,...row})=>({...row,hasTranscript:Array.isArray(transcript) && transcript.length>0})));
  }
  if(section==="comments"){
    await record(db,ctx,"LIST","comments");
    return result(await db.review.findMany({...paging,where:{commentStatus:"PENDING",comment:{not:null},...(q&&{id:number})},
      select:{id:true,comment:true,createdAt:true}}));
  }
  if(section==="access"){
    await record(db,ctx,"LIST","access");
    const staff=await db.user.findMany({...paging,where:{role:"ADMIN",adminCredential:{isNot:null},...(q&&{id:number})},
      select:{id:true,phone:true,adminCredential:{select:{scope:true,reviewUntil:true}}}});
    return result(staff.map(({phone,...row})=>({...row,ending:phone.slice(-4)})));
  }
  if(section==="patients"||section==="doctors"){
    const patient=section==="patients";
    const stateName=state && !["ACTIVE","INACTIVE"].includes(state)?z.enum(["PENDING","CORRECTION","VERIFIED","EXPIRED","SUSPENDED","REVOKED","REJECTED","MISSING"]).parse(state):null;
    const application=stateName==="MISSING"?null:stateName==="EXPIRED"?{state:"VERIFIED" as const,validUntil:{lte:new Date()}}:
      stateName==="VERIFIED"?eligibility():stateName?{state:stateName}:undefined;
    const rows=await db.user.findMany({...paging,where:{role:patient?"PATIENT":"DOCTOR",demoIdentity:null,
      isActive:state==="ACTIVE"?true:state==="INACTIVE"?false:undefined,
      ...(patient?{patient:{isNot:null}}:{doctor:{is:{application}}}),
      ...(q && {OR:[{id:number},{phone:{contains:q.replace(/^0/,"")}},
        patient?{patient:{fullName:search}}:{doctor:{OR:[{fullName:search},{application:{license:search}}]}}]})},
      select:{id:true,isActive:true,isVerified:true,createdAt:true,patient:{select:item},doctor:{select:{fullName:true,
        application:{select:{state:true,validUntil:true}}}}}});
    await record(db,ctx,"LIST",section);
    return result(rows.map(r=>({id:r.id,name:r.patient?.fullName??r.doctor?.fullName,active:r.isActive,verified:r.isVerified,
      createdAt:r.createdAt,professional:r.doctor?.application?stateOf(r.doctor.application):undefined})));
  }
  const names=[{patient:{fullName:search}},{doctor:{fullName:search}}];
  if(section==="appointments"){
    const status=state?z.enum(["CONFIRMED","COMPLETED","CANCELLED","NO_SHOW"]).parse(state):undefined;
    const rows=await db.appointment.findMany({...paging,where:{status,startAt:bounds(dates,true),...(q&&{OR:[{id:number},...names]})},
      select:{id:true,status:true,...parties,patient:{select:{fullName:true,userId:true}},startAt:true,durationMinutes:true,
        cancelledBy:true,cancelledAt:true,noShowAt:true,resolvedAt:true,
        transactions:{select:{status:true,amount:true},orderBy:{id:"desc"},take:1}}});
    await record(db,ctx,"LIST","appointments");
    return result(rows);
  }
  if(section==="transactions"){
    const status=state?z.enum(["PAID","FAILED","PENDING","REFUNDED"]).parse(state):undefined;
    const rows=await db.transaction.findMany({...paging,where:{createdAt:bounds(dates),status,
      ...(q&&{OR:[{id:number},{appointmentId:number},{appointment:{OR:names}}]})},
      select:{id:true,appointmentId:true,status:true,method:true,paidAt:true,createdAt:true,amount:true,
        appointment:{select:{...parties,status:true}}}});
    await record(db,ctx,"LIST","transactions");
    return result(rows);
  }
  if(section==="orders"){
    const rows=await db.checkout.findMany({...paging,where:{status:state||undefined,createdAt:bounds(dates),
      ...(q&&{OR:[{id:search},...names]})},select:{id:true,amount:true,status:true,createdAt:true,holdUntil:true,nextCheck:true,attempts:true,...parties,
      provider:true,entries:{orderBy:{id:"asc"},select:{id:true,amount:true,kind:true,reversesId:true,createdAt:true,adminId:true}}}});
    await record(db,ctx,"LIST","orders");
    // Use posting dates, independent of checkout creation or current page. A correction
    // belongs to its own posting date and offsets the original kind.
    const {gte,lt}=bounds(dates);
    const journal = await db.$queryRaw<Array<{category:string,amount:bigint}>>`
      SELECT COALESCE(previous.kind, entry.kind) AS category,
        SUM(IF(previous.id IS NULL,entry.amount,-entry.amount)) AS amount
      FROM PaymentEntry entry LEFT JOIN PaymentEntry previous ON entry.reversesId=previous.id
      WHERE entry.createdAt >= ${gte ?? new Date(0)} AND entry.createdAt < ${lt ?? new Date("9999-12-31T00:00:00Z")}
      GROUP BY COALESCE(previous.kind, entry.kind)`;
    const net=(kind:string)=>Number(journal.find(j=>j.category===kind)?.amount ?? 0);
    return {...result(rows.map(row=>({...row,...totals(row.entries)}))),
      journal:{matched:net("MATCH"),refunded:net("REFUND"),settled:net("PAYOUT")}};
  }
  if(section==="support"){
    await record(db,ctx,"LIST","support");
    return result(await db.supportCase.findMany({...paging,
      include:{messages:{orderBy:{id:"asc"}},recovery:{select:{state:true,expiresAt:true,...(ctx.scope==="OWNER" && {newPhone:true})}}},
      where:{...(ctx.scope==="SUPPORT" && {escalated:false}),resolvedAt:state==="OPEN"?null:state==="DONE"?{not:null}:undefined,
      ...(q&&{OR:[{id:number},{userId:number},{appointmentId:number}]})}}));
  }
  if(section==="notices"){
    return result(await db.notification.findMany({...paging,where:{type:"SYSTEM",...(q&&{userId:number})},
      select:{id:true,userId:true,title:true,createdAt:true,readAt:true}}));
  }
  if(section==="audit"){
    return result(await db.adminEvent.findMany({...paging,where:{createdAt:bounds(dates),...(q&&{OR:[{action:search},{entity:search},{target:q}]})}}));
  }
  throw denied();
}

export async function detail(ctx:Context,key:string){
  const userId=id.parse(Number(key));
  const user=await db.user.findFirstOrThrow({where:{id:userId,role:{in:["PATIENT","DOCTOR"]},demoIdentity:null},
    select:{id:true,role:true,phone:true,isActive:true,isVerified:true,createdAt:true,updatedAt:true,
      patient:{select:{id:true,fullName:true,email:true,gender:true,birthDate:true,joinDate:true,status:true,
        address:true,emergencyContact:true,emergencyRelation:true}},
      doctor:{select:{id:true,fullName:true,specialty:true,pricePerHour:true,bio:true,experienceYears:true,
        availableDays:true,availableTimes:true,closedDates:true,averageRating:true,ratingCount:true,
        application:{include:{evidence:{select:{createdAt:true}},reviews:{orderBy:{id:"desc"},take:20}}}}}}});
  if(ctx.scope==="LICENSE"){
    if(!user.doctor) throw denied();
    await record(db,ctx,"DETAIL","doctor",userId,"LICENSE_REVIEW");
    return {user:{doctor:{application:user.doctor.application,fullName:user.doctor.fullName,specialty:user.doctor.specialty,
      pricePerHour:user.doctor.pricePerHour}},state:user.doctor.application?stateOf(user.doctor.application):null,
      evidenceEnabled:evidenceEnabled(),licenseOnly:true};
  }
  const where=user.role==="PATIENT"?{patientId:user.patient?.id??-1}:{doctorId:user.doctor?.id??-1};
  const [appointments,paid,earned,history]=await Promise.all([
    db.appointment.groupBy({by:["status"],where,_count:true}),
    db.transaction.aggregate({where:{status:"PAID",appointment:where},_sum:{amount:true}}),
    db.transaction.aggregate({where:{status:"PAID",appointment:{...where,status:"COMPLETED"}},_sum:{amount:true}}),
    db.supportCase.findMany({where:{userId},orderBy:{id:"desc"},take:8})]);
  await record(db,ctx,"DETAIL","account",userId,"ACCOUNT_REVIEW");
  const app=user.doctor?.application;
  return {user,appointments,paid:paid._sum.amount??0,earned:earned._sum.amount??0,history,state:app?stateOf(app):null,
    evidenceEnabled:evidenceEnabled(),training:await trainingAccount(db,user)};
}
