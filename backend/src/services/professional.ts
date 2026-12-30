import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { toEnglishDigits } from "../utils/clinicDates.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { Actor } from "./workspace/contract.js";
import { sealEvidence } from "./evidence.js";

const number = z.string().trim().max(48).transform(v => toEnglishDigits(v).replace(/[ -]/g,""))
  .pipe(z.string().regex(/^[0-9]{1,40}$/)).transform(v=>v.replace(/^0+(?=\d)/,"")).refine(v=>v!=="0");
const text = (max:number) => z.string().trim().min(2).max(max).regex(/\p{L}/u);
export const applicationInput = z.strictObject({
  fullName:text(150), specialty:text(150), field:text(120), degree:text(80),
  province:text(80), city:text(80), license:number, membership:number.optional(),
  pricePerHour:z.number().int().positive().max(715827882), accept:z.literal(true),
});
export function eligibility() {
  return {state:"VERIFIED" as const, validUntil:{gt:new Date()},reservedLicense:{not:null},
    ...(process.env.NODE_ENV==="production" && {developmentOnly:false})};
}
export function eligibleDoctor(listed = true): Prisma.DoctorWhereInput {
  return {user:{role:"DOCTOR",isVerified:true,isActive:true,demoIdentity:null},
    application:{...eligibility(),...(listed && {visible:true})}};
}
export const conflict = () => new Failure(409,"REVIEW","وضعیت درخواست تغییر کرده یا اطلاعات قابل ثبت نیست. صفحه را بازخوانی کنید.");
export async function applicationData(tx:Prisma.TransactionClient,input:unknown,id?:number) {
  const {fullName,specialty,pricePerHour,license,membership,field,degree,city,province}=applicationInput.parse(input);
  if(await tx.professionalApplication.findFirst({where:{reservedLicense:license,...(id && {doctorId:{not:id}})}})) throw conflict();
  return {profile:{fullName,specialty,pricePerHour},details:{license,membership:membership??null,field,degree,city,province,acceptedAt:new Date()}};
}
export function stateOf(row:{state:string;validUntil:Date|null}) {
  return row.state==="VERIFIED" && (!row.validUntil || row.validUntil<=new Date())?"EXPIRED":row.state;
}
export async function readApplication(actor:Actor) {
  const doctor=await prisma.doctor.findUniqueOrThrow({where:{id:actor.profileId,userId:actor.userId},select:{
    fullName:true,specialty:true,pricePerHour:true,application:{select:{reservedLicense:true,license:true,membership:true,field:true,degree:true,
      province:true,city:true,state:true,validUntil:true,revision:true,applicantMessage:true,documentRequested:true}},
  }});
  const {application,...profile}=doctor;
  if(!application) return {...profile,state:"MISSING",revision:0};
  const {reservedLicense,...fields}=application;
  return {...profile,...fields,lockedLicense:!!reservedLicense,state:stateOf(application)};
}
export async function correctApplication(actor:Actor,input:unknown) {
  const {revision,details,evidence}=z.strictObject({revision:z.number().int().min(0),details:z.unknown(),evidence:z.string().max(2800000).optional()}).parse(input);
  const current=await prisma.professionalApplication.findUnique({where:{doctorId:actor.profileId}});
  if ((current && current.state!=="CORRECTION") || !!current?.documentRequested !== !!evidence) throw conflict();
  const encrypted=evidence?await sealEvidence(actor.profileId,evidence):null;
  await prisma.$transaction(async tx=>{
    const {profile,details:data}=await applicationData(tx,details,actor.profileId);
    if(current?.reservedLicense && current.reservedLicense!==data.license) throw conflict();
    await tx.doctor.update({where:{id:actor.profileId,userId:actor.userId},data:profile});
    if(revision===0 && !current) await tx.professionalApplication.create({data:{doctorId:actor.profileId,...data}});
    else {
      const result=await tx.professionalApplication.updateMany({where:{doctorId:actor.profileId,revision,state:"CORRECTION"},
        data:{...data,revision:{increment:1},state:"PENDING",documentRequested:false,applicantMessage:null,visible:false}});
      if(!result.count) throw conflict();
    }
    if(encrypted) await tx.professionalEvidence.upsert({where:{doctorId:actor.profileId},create:{doctorId:actor.profileId,ciphertext:encrypted},update:{ciphertext:encrypted,createdAt:new Date()}});
  });
  return readApplication(actor);
}
