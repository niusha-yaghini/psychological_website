import {z} from "zod";
import {prisma} from "../../config/prisma.js";
import {Failure} from "../../middleware/errors.js";
import {eligibleDoctor} from "../professional.js";
import {totals} from "../paymentHistory.service.js";
import {formatClinicDate,formatClinicTime} from "../../utils/clinicDates.js";
import type {Actor} from "./contract.js";

const deny=()=>new Failure(403,"ACCESS","دسترسی به این بخش مجاز نیست.");
const id=z.number().int().positive().max(2147483647);
export const grant={version:1,tier:"GOLD",reason:"PILOT"} as const;
const command=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("guide"),dismissed:z.boolean()}),
  z.strictObject({action:z.literal("prefer"),tier:z.enum(["BRONZE","SILVER","GOLD"]).nullable()}),
]);
async function owner(actor:Actor){
  if(actor.role!=="DOCTOR"||!actor.verified||actor.limited)throw deny();
  const doctor=await prisma.doctor.findFirst({
    where:{id:actor.profileId,userId:actor.userId,...eligibleDoctor(false)},
    select:{id:true,bio:true,pricePerHour:true,availableDays:true,availableTimes:true,application:{select:{visible:true}}},
  });
  if(!doctor)throw deny();
  return doctor;
}
export async function partnership(actor:Actor,input:unknown){
  const doctor=await owner(actor);
  const data=command.parse(input);
  const doctorId=doctor.id;
  const version=grant.version;
  const update=data.action==="guide"?{dismissed:data.dismissed}:{preference:data.tier};
  await prisma.panelGrant.upsert({where:{doctorId_version:{doctorId,version}},
    create:{doctorId,...grant,...update},update});
  return {saved:true};
}
export async function panel(actor:Actor,input:unknown){
  const doctor=await owner(actor);
  const {before}=z.strictObject({before:z.coerce.number().int().positive().max(2147483647).optional()}).parse(input);
  const doctorId=doctor.id;
  const [current,rows,visit,exercise]=await Promise.all([
    prisma.panelGrant.findFirst({where:{doctorId},orderBy:{version:"desc"}}),
    prisma.transaction.findMany({where:{appointment:{doctorId},id:{lt:before},bookingKey:{not:null}},
      orderBy:{id:"desc"},take:11,select:{id:true,bookingKey:true,status:true,
      appointment:{select:{id:true,startAt:true,status:true}}}}),
    prisma.appointment.findFirst({where:{doctorId},select:{id:true}}),
    prisma.exercise.findFirst({where:{assignedById:doctorId},select:{id:true}}),
  ]);
  const items=rows.slice(0,10);
  const orders=await prisma.checkout.findMany({where:{doctorId,id:{in:items.map(r=>r.bookingKey!)}},
    select:{id:true,amount:true,origin:true,status:true,policyVersion:true,
      entries:{select:{id:true,reversesId:true,kind:true,amount:true}}}});
  const active=current && current.startedAt<=new Date() && (!current.endsAt||current.endsAt>new Date());
  const tier=active?current.tier:"BRONZE";
  return {doctorId,listed:!!doctor.application?.visible,tier,version:current?.version??1,
    reason:active?current.reason:"BASE",startedAt:current?.startedAt,endsAt:current?.endsAt,
    dismissed:current?.dismissed??false,preference:current?.preference??null,
    features:{core:true,pilot:tier==="GOLD",subscription:0,commission:0},
    progress:[!!doctor.bio?.trim() && doctor.pricePerHour>0,
      [doctor.availableDays,doctor.availableTimes].every(a=>Array.isArray(a)&&a.length>0),!!visit,!!exercise],
    next:rows.length>10?items.at(-1)!.id:null,
    statement:items.flatMap(row=>{
      const o=orders.find(v=>v.id===row.bookingKey);
      if(!o)return [];
      const a=row.appointment;
      const {refunded}=totals(o.entries);
      return [{appointmentId:a.id,date:formatClinicDate(a.startAt),time:formatClinicTime(a.startAt),
        status:a.status,origin:o.origin??"UNKNOWN",policyVersion:o.policyVersion,amount:o.amount,refunded,
        net:a.status==="COMPLETED"&&row.status==="PAID"&&o.status==="PAID"?Math.max(0,o.amount-refunded):0,fee:0}];
    })};
}
export async function feedback(actor:Actor,input:unknown){
  if(actor.role!=="PATIENT"||!actor.verified)throw deny();
  const {appointmentId,reason}=z.strictObject({appointmentId:id,
    reason:z.enum(["TIME","PRICE","TECH","DONE","OTHER"]).nullable()}).parse(input);
  const record=await prisma.transaction.findFirst({where:{appointmentId,bookingKey:{not:null},
    appointment:{patientId:actor.profileId,status:{in:["COMPLETED","CANCELLED"]}}},select:{bookingKey:true}});
  if(!record?.bookingKey)throw deny();
  const result=await prisma.checkout.updateMany({where:{id:record.bookingKey,patientId:actor.profileId,status:"PAID"},data:{exitReason:reason}});
  if(!result.count)throw deny();
  return {saved:true};
}
