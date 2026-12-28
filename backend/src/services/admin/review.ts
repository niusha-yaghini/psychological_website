import { z } from "zod";
import { conflict, stateOf } from "../professional.js";
import { evidenceEnabled, openEvidence } from "../evidence.js";
import { denied, record, type Context, type Tx } from "./identity.js";
import { toEnglishDigits } from "../../utils/clinicDates.js";

export const id=z.number().int().positive().max(2147483647);
const note=z.string().trim().min(3).max(800);
const request=z.strictObject({
  doctorId:id,revision:id,action:z.enum(["APPROVE","CORRECT","DOCUMENT","REJECT","SUSPEND","REVOKE","RECHECK","HIDE","SHOW"]),
  result:z.enum(["MATCH","UNAVAILABLE","MISMATCH","INVALID","EXPIRED","INCOMPLETE","RESTRICTED","OPERATIONAL"]),
  source:z.enum(["PCO_PORTAL","PCO_DIRECT","INTERNAL"]),internalNote:note,message:note,
  validThrough:z.iso.date().optional(),identityMatched:z.boolean().optional(),scopeMatched:z.boolean().optional(),
  licenseChecked:z.string().max(40).optional(),
});
export async function review(tx:Tx,ctx:Context,input:unknown) {
  const d=request.parse(input);
  await tx.$queryRaw`SELECT id FROM Doctor WHERE id=${d.doctorId} FOR UPDATE`;
  const row=await tx.professionalApplication.findUniqueOrThrow({where:{doctorId:d.doctorId},include:{
    doctor:{select:{userId:true,specialty:true,user:{select:{isActive:true,isVerified:true,role:true}}}}}});
  if(row.revision!==d.revision || row.developmentOnly || row.doctor.user.role!=="DOCTOR") throw conflict();
  const state=stateOf(row);
  const visibility=d.action==="HIDE" || d.action==="SHOW";
  if(visibility){
    if(state!=="VERIFIED" || row.visible===(d.action==="SHOW")) throw conflict();
  } else if(d.action==="RECHECK"){
    if(!["EXPIRED","SUSPENDED","VERIFIED","REJECTED"].includes(state)) throw conflict();
  } else if(d.action==="REVOKE"){
    if(!row.reservedLicense || state==="REVOKED") throw conflict();
  } else if(d.action==="SUSPEND"){
    if(state!=="VERIFIED") throw conflict();
  } else if(state!=="PENDING") throw conflict();
  if(d.action==="DOCUMENT" && !evidenceEnabled()) throw denied();
  const approval=d.action==="APPROVE";
  const until=d.validThrough?new Date(Date.parse(d.validThrough+"T00:00:00+03:30")+86400000):null;
  if(approval && (!until || !Number.isFinite(+until) || until<=new Date() || d.result!=="MATCH" ||
    !d.identityMatched || !d.scopeMatched || d.source==="INTERNAL" ||
    toEnglishDigits(d.licenseChecked??"")!==row.license || !row.doctor.user.isActive || !row.doctor.user.isVerified)) throw denied();
  if(!approval && d.result==="MATCH") throw denied();
  if(d.action==="REJECT" && !["MISMATCH","INVALID","EXPIRED","RESTRICTED"].includes(d.result)) throw denied();
  const next={APPROVE:"VERIFIED",CORRECT:"CORRECTION",DOCUMENT:"CORRECTION",REJECT:"REJECTED",SUSPEND:"SUSPENDED",
    REVOKE:"REVOKED",RECHECK:"PENDING",SHOW:"VERIFIED",HIDE:"VERIFIED"} as const;
  const updated=await tx.professionalApplication.updateMany({where:{doctorId:d.doctorId,revision:d.revision},
    data:{state:next[d.action],applicantMessage:d.message,revision:{increment:1},documentRequested:d.action==="DOCUMENT",
      visible:approval || d.action==="SHOW",...(approval && {validUntil:until,reservedLicense:row.license})}});
  if(!updated.count) throw conflict();
  await tx.professionalReview.create({data:{doctorId:d.doctorId,reviewerId:ctx.adminId,decision:d.action,source:d.source,
    result:d.result,license:row.license,specialty:row.doctor.specialty,validUntil:approval?until:row.validUntil,
    internalNote:d.internalNote,revision:d.revision}});
  // Preserve appointments and money. Invalidate prior clinical sessions on loss of authority.
  const userId=row.doctor.userId;
  if(!visibility && !approval) await tx.authSession.deleteMany({where:{userId}});
  await tx.notification.create({data:{userId,type:"SYSTEM",title:"بررسی درخواست حرفه‌ای",message:d.message}});
  await record(tx,ctx,d.action,"professional",row.doctorId,d.result);
}
export async function evidence(tx:Tx,ctx:Context,input:unknown){
  const {doctorId}=z.strictObject({doctorId:id}).parse(input);
  const file=await tx.professionalEvidence.findUniqueOrThrow({where:{doctorId,application:{state:"PENDING"}}});
  await record(tx,ctx,"READ_EVIDENCE","professional",doctorId,"CREDENTIAL_CHECK");
  return {image:openEvidence(doctorId,file.ciphertext)};
}
