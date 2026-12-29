import { z } from "zod";
import { denied, record, type Context, type Tx } from "./identity.js";
import { object } from "../workspace/contract.js";

// Explicit local training identities only. Normal clinical accounts are never eligible.
function trainingDatabase() {
  const url = new URL(process.env.DATABASE_URL!);
  return ["127.0.0.1","localhost"].includes(url.hostname) &&
    process.env.PAYMENT_PROVIDER === "sandbox" && process.env.ENABLE_DEMO_API !== "true" &&
    ((process.env.NODE_ENV === "development" && process.env.OTP_PROVIDER === "terminal" && url.pathname === "/rk_local") ||
     (process.env.NODE_ENV === "test" && /^\/rk_auth_test_[a-f0-9]{16}$/.test(url.pathname)));
}

export async function trainingAccount(tx: Tx, user: {id:number; phone:string; role:string}) {
  if (!trainingDatabase()) return false;
  const marker = await tx.seedRecord.findUnique({where:{sourceKey:"local-clinic:user:"+user.id}});
  return marker?.model === "User" && marker.recordId === user.id &&
    object(marker.lastApplied).phone === user.phone && object(marker.lastApplied).role === user.role;
}

export async function trainingFile(tx:Tx, ctx:Context, input:unknown) {
  const {userId} = z.strictObject({userId:z.number().int().positive()}).parse(input);
  if (!trainingDatabase()) throw denied();
  const user = await tx.user.findUnique({where:{id:userId}, select:{
    id:true, phone:true, role:true, patient:{select:{id:true}}, doctor:{select:{id:true}},
  }});
  if (!user || !await trainingAccount(tx,user)) throw denied();

  // A local account may subsequently book with a non-fixture. Exclude those relationships.
  const markers = await tx.seedRecord.findMany({where:{model:"User",sourceKey:{startsWith:"local-clinic:user:"}}});
  const accounts = await tx.user.findMany({where:{OR:markers.map(m=>({
    id:m.recordId,phone:String(object(m.lastApplied).phone),
  }))},select:{id:true,patient:{select:{id:true}},doctor:{select:{id:true,application:{select:{developmentOnly:true}}}}}});
  const doctors = accounts.flatMap(a=>a.doctor?.application?.developmentOnly ? [a.doctor.id] : []);
  const patients = accounts.flatMap(a=>a.patient ? [a.patient.id] : []);
  if (!(user.patient && patients.includes(user.patient.id)) && !(user.doctor && doctors.includes(user.doctor.id))) throw denied();
  const scope = {
    patientId:user.patient?.id ?? {in:patients},
    doctorId:user.doctor?.id ?? {in:doctors},
  };
  const names = {doctor:{select:{fullName:true}},patient:{select:{fullName:true}}};
  const visits = await tx.appointment.findMany({where:scope,orderBy:{startAt:"desc"},select:{
    id:true,...names,type:true,startAt:true,durationMinutes:true,price:true,status:true,isOnline:true,
    cancelReason:true,cancelledBy:true,cancelledAt:true,noShowAt:true,resolvedAt:true,
    sessionNote:{select:{content:true,updatedAt:true}},
    exercises:{select:{title:true,description:true,progress:true,completed:true,dueDate:true,instructions:true}},
    review:{select:{rating:true,comment:true,commentStatus:true}},
    transactions:{select:{amount:true,status:true,paidAt:true,method:true}},
  }});
  const medications = await tx.medication.findMany({where:scope,orderBy:{startDate:"desc"},select:{
    ...names,name:true,dosage:true,frequency:true,notes:true,isActive:true,courseCompleted:true,startDate:true,endDate:true,
  }});
  const profile = user.patient && await tx.patient.findUniqueOrThrow({where:{id:user.patient.id},select:{
    profileDetails:true,
    questionnaireResponses:{where:{storageAgreedAt:{not:null}},select:{completedAt:true,
      answers:{select:{value:true,question:{select:{title:true,options:true}}}}}},
    registrations:{select:{registeredAt:true,cancelledAt:true,workshop:{select:{title:true}}}},
  }});
  const responses = profile?.questionnaireResponses.map(response=>({
    at:response.completedAt,answers:response.answers.map(({question,value})=>{
      const choices = Array.isArray(question.options) ? question.options.map(object) : [];
      const labels = (Array.isArray(value)?value:[value]).map(v=>
        choices.find(option=>(option.id ?? option.value)===v)?.label ?? String(v));
      return {title:question.title,answer:labels.join("، ")};
    }),
  }));
  const clients = await tx.patient.findMany({where:{id:scope.patientId,appointments:{some:scope}},
    select:{fullName:true,profileDetails:true}});
  const authors = await tx.doctor.findMany({where:{id:scope.doctorId},select:{id:true,fullName:true}});
  const notes = clients.flatMap(client=>authors.flatMap(author=>{
    const notesByDoctor = object(object(client.profileDetails).clinicianNotes);
    const note = object(notesByDoctor[String(author.id)]).doctorNotes;
    return typeof note==="string" && note ? [{patient:client.fullName,doctor:author.fullName,note}] : [];
  }));
  const details = object(profile?.profileDetails);
  const medical = object(details.medicalInfo);
  const orders = await tx.checkout.findMany({where:scope,orderBy:{createdAt:"desc"},
    select:{...names,amount:true,status:true,createdAt:true,startAt:true}});
  const settings = await tx.userSettings.findUnique({where:{userId},select:{
    notificationsEnabled:true,sessionReminders:true,darkMode:true,notificationSettings:true,displaySettings:true,
  }});
  const notices = await tx.notification.findMany({where:{userId,OR:[{appointment:scope},{appointmentId:null,type:"SYSTEM"}]},
    select:{id:true,title:true,message:true,createdAt:true,readAt:true},orderBy:{createdAt:"desc"}});
  await record(tx,ctx,"TRAINING_DETAIL","account",userId,"LOCAL_FIXTURE");
  return {visits,medications,notes,responses,orders,settings,notices,registrations:profile?.registrations,
    personal:profile && {occupation:details.occupation,education:details.education,diagnosis:medical.diagnosis,
      treatmentPlan:medical.treatmentPlan,allergies:medical.allergies,specialNotes:medical.specialNotes}};
}
