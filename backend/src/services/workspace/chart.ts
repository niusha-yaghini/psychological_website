import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { Failure } from "../../middleware/errors.js";
import { formatClinicDate as date } from "../../utils/clinicDates.js";
import { eligibleDoctor } from "../professional.js";
import { type Transaction, type Actor, object, relatedPatient } from "./contract.js";

export function checkVersion(expected:unknown, version:number) {
  if ((expected ?? 0) !== version) throw new Failure(409,"VERSION","نسخهٔ جدیدتری ذخیره شده است. متن خود را نگه دارید و آخرین نسخه را بررسی کنید.");
}

export async function revise(tx:Transaction, actor:Actor, doctorId:number, patientId:number,
  subject:string, version:number, action:string, value:unknown) {
  const result = await tx.clinicalRevision.createMany({skipDuplicates:true,data:[{
    doctorId, patientId, authorId:actor.userId, subject, version, action, snapshot:JSON.parse(JSON.stringify(value)),
  }]});
  if (!result.count) throw new Failure(409,"VERSION","تغییر هم‌زمان ثبت شد. آخرین نسخه را بررسی کنید.");
}

export async function readChart(actor:Actor, body:unknown) {
  const {patientId}=z.strictObject({patientId:z.number().int().positive().max(2147483647)}).parse(body);
  const doctorId=actor.profileId;
  const denied=()=>new Failure(403,"CHART","دسترسی به این پرونده مجاز نیست.");
  if(actor.role!=="DOCTOR" || !actor.verified) throw denied();
  return prisma.$transaction(async tx=>{
    if(!await tx.doctor.findFirst({where:{id:doctorId,userId:actor.userId,...eligibleDoctor(false)},select:{id:true}})) throw denied();
    const row=await tx.patient.findFirst({where:{id:patientId,...relatedPatient(doctorId)},
      include:{user:{select:{phone:true}},medications:{where:{doctorId},include:{doctor:{select:{fullName:true}}}}}});
    if(!row) throw denied();
    await tx.chartAccess.create({data:{userId:actor.userId,doctorId,patientId}});
    const latest=await tx.clinicalRevision.findFirst({where:{doctorId,patientId,subject:"general"},orderBy:{version:"desc"}});
    const details=object(row.profileDetails);
    const revisions=await tx.clinicalRevision.findMany({where:{doctorId,patientId},orderBy:{id:"desc"},take:30,
      select:{id:true,subject:true,version:true,authorId:true,createdAt:true,action:true}});
    const legacy=object(object(object(row.profileDetails).clinicianNotes)[String(doctorId)]);
    return {revisions:revisions.map(({authorId,...r})=>({...r,author:authorId===actor.userId?"شما":"مراجع"})),
      reportedMedications:details.shareMedicationReport===true && typeof details.reportedMedications==="string"?details.reportedMedications:"",
      id:row.id,name:row.fullName,phone:object(row.profileDetails).contact ?? row.user.phone,
      gender:row.gender ?? "",email:row.email ?? "",birthDate:date(row.birthDate),joinDate:date(row.joinDate),
      status:row.status.toLowerCase(), emergencyContact:row.emergencyContact ?? "",
      emergencyRelation:row.emergencyRelation ?? "",address:row.address ?? "",
      doctorNotes:latest ? object(latest.snapshot).content : legacy.doctorNotes ?? "",
      doctorNotesUpdatedAt:latest ? date(latest.createdAt) : legacy.doctorNotesUpdatedAt ?? "",
      version:latest?.version ?? 0,
      medications:row.medications.map(m=>({id:m.id,name:m.name,dosage:m.dosage,frequency:m.frequency,
        notes:m.notes,prescribedBy:m.doctor.fullName,startDate:date(m.startDate),endDate:date(m.endDate),
        status:m.isActive?"active":m.courseCompleted?"completed":"stopped"}))};
  });
}
