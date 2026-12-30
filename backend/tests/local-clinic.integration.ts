import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { prisma } from "../src/config/prisma.js";
import { bootstrap } from "../src/services/admin/identity.js";
import { seedLocalClinic } from "../prisma/local-clinic.js";
import { clients, clinicians, localAdminPhone } from "../prisma/initial-data/local-clinic.js";

export async function localClinicSuite(base:string,codes:Map<string,string>) {
  assert.equal(process.env.NODE_ENV,"test");
  const original = [];
  for (const [i,profile] of clinicians.entries()) {
    const phone = "rk-preview-"+(i+1);
    original.push(await prisma.user.create({data:{phone, role:"DOCTOR",settings:{create:{}},
      doctor:{create:{fullName:profile.fullName,specialty:profile.specialty,pricePerHour:profile.pricePerHour,
        application:{create:{license:phone,reservedLicense:phone,degree:"test",field:"test",city:"test",province:"test",
        acceptedAt:new Date(),developmentOnly:true}}}}}}));
  }
  assert.deepEqual(await seedLocalClinic(),{doctors:6,patients:5,appointments:31});
  assert.equal(await seedLocalClinic(),"Already installed; no changes");
  const users = await prisma.user.findMany({include:{patient:true,doctor:true}});
  assert.equal(users.length,11);
  for(const [i,row] of original.entries())assert.equal(users.find(u=>u.id===row.id)?.phone,clinicians[i].phone);
  assert.equal(await prisma.appointment.count({where:{sessionNote:{isNot:null},exercises:{some:{}},status:"COMPLETED"}}),18);
  assert.equal(await prisma.transaction.count({where:{status:"PAID"}}),31);
  assert.equal(await prisma.checkout.count({where:{status:"PAID"}}),31);
  const admin={phone:localAdminPhone,password:randomBytes(24).toString("hex")};
  await assert.rejects(bootstrap({...admin,password:"123456"}));
  await bootstrap(admin);
  type Session = {id:number;cookie:string};
  async function api(path:string,body?:unknown,account?:Session,status=200) {
    const res=await fetch(base+"/api/"+path,{method:body?"POST":"GET",headers:{
      Origin:process.env.FRONTEND_ORIGIN!,"Content-Type":"application/json",
      ...(account && {Cookie:account.cookie,"X-Account":String(account.id)})},body:JSON.stringify(body)});
    assert.equal(res.status,status,path);
    const result=await res.json();
    if(path.endsWith("verify"))return {id:result.data.userId,cookie:res.headers.get("set-cookie")!.split(";")[0]};
    return result.data;
  }
  async function login(phone:string) {
    const input={phone,purpose:"login"};
    await api("auth/otp",input,undefined,202);
    return api("auth/verify",{...input,code:codes.get(phone)});
  }
  const patient=await login(clients[0].phone);
  const doc=await login(clinicians[0].phone);
  const first=await api("auth/workspace",undefined,patient);
  assert.equal(first.appointments.length,7);
  assert.equal(first.profile.medicationHistory.length,2);
  assert.equal(first.exerciseGroups.length,4);
  assert.doesNotMatch(JSON.stringify(first),/sessionNotes|doctorNotes|تمرکز جلسات/);
  const second=await api("auth/workspace",undefined,doc);
  assert.equal(second.patients.length,2);
  assert.ok(second.appointments.some((a:{sessionNotes:unknown})=>a.sessionNotes));
  await api("admin/challenge",{...admin,password:"123456"},undefined,400);
  await api("admin/challenge",admin);
  const manager=await api("admin/verify",{...admin,code:codes.get(admin.phone)});
  const request={password:admin.password,data:{userId:patient.id}};
  await api("admin/training-file",request,patient,401);
  await api("admin/training-file",{...request,password:admin.password+"x"},manager,403);
  const normal=await api("admin/account/"+patient.id,undefined,manager);
  assert.equal(normal.training,true);
  assert.doesNotMatch(JSON.stringify(normal),/sessionNote|medications|doctorNotes/);
  const file=await api("admin/training-file",request,manager);
  assert.equal(file.visits.length,7);
  assert.equal(file.medications.length,2);
  assert.equal(file.notes.length,2);
  assert.equal(file.responses[0].answers.length,5);
  assert.doesNotMatch(JSON.stringify(file),/trackingCode|passwordHash|ciphertext|bookingKey/);
  const other=await prisma.user.create({data:{role:"PATIENT",phone:"9000000050",patient:{create:{fullName:"test"}}}});
  await api("admin/training-file",{...request,data:{userId:other.id}},manager,403);
  assert.equal(await prisma.adminEvent.count({where:{action:"TRAINING_DETAIL"}}),1);
  if (process.env.RK_MATRIX) {
    const {inspectTraining} = await import("../../frontend/tests/training-browser.mjs");
    await inspectTraining(base,process.env.FRONTEND_ORIGIN,manager.cookie,admin.password,clients[0].fullName);
  }
  console.info("PASS training seed, linked profiles, normal login, private data isolation and audited admin access");
}
