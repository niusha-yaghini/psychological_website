import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {spawnSync} from "node:child_process";
import {prisma} from "../src/config/prisma.js";
import {bootstrap} from "../src/services/admin/identity.js";
import sharp from "sharp";

export async function professionalSuite(base:string,codes:Map<string,string>,browser=false) {
  process.env.EVIDENCE_KEY=randomBytes(32).toString("hex");
  const origin=process.env.FRONTEND_ORIGIN!;
  const password=randomBytes(25).toString("hex");
  const admin={phone:"9000000080",password};
  const url=new URL(process.env.DATABASE_URL!);
  const cli=spawnSync(process.execPath,["dist/bootstrap-admin.js",url.host+url.pathname,"test"],
    {input:JSON.stringify(admin),windowsHide:true,encoding:"utf8"});
  assert.equal(cli.status,0);
  assert.ok(!cli.stdout.includes(password)&&!cli.stdout.includes(admin.phone));
  await assert.rejects(bootstrap({phone:"9000000081",password}));
  if(browser){
    const {adminBrowser}=await import("../../frontend/tests/admin-browser.mjs");
    const png=await sharp({create:{width:4,height:4,channels:3,background:"white"}}).png().toBuffer();
    await adminBrowser(base,codes,admin,png,async (phone:string)=>{
      await prisma.otpChallenge.updateMany({where:{phone},data:{issuedAt:new Date(0)}});
      const doctor=await prisma.doctor.findFirstOrThrow({where:{user:{phone}}});
      for(let i=0;i<14;i++){
        const patient=await prisma.patient.create({data:{fullName:"مراجع نمونه "+i+" "+"آزمون".repeat(21),
          user:{create:{role:"PATIENT",phone:"90000001"+String(i).padStart(2,"0"),isVerified:true}}}});
        await prisma.appointment.create({data:{patientId:patient.id,doctorId:doctor.id,type:"synthetic",durationMinutes:60,
          startAt:new Date(Date.UTC(2020,1,i+1)),endAt:new Date(Date.UTC(2020,1,i+1,1)),status:"COMPLETED",
          transactions:{create:{amount:1245678900,status:"PAID"}}}});
      }
    });
    return;
  }
  type Login={cookie:string,id:number};
  async function api(path:string,body?:unknown,auth?:Login,status=200){
    const r=await fetch(base+"/api/"+path,{method:body===undefined?"GET":"POST",
      headers:{Origin:origin,"Content-Type":"application/json",...(auth&&{Cookie:auth.cookie,"X-Account":String(auth.id)})},
      body:body===undefined?undefined:JSON.stringify(body)});
    const result=await r.json();
    assert.equal(r.status,status,path+" "+r.status+" "+(result.code??""));
    assert.equal(result.success,status<400);
    if(path.endsWith("/verify")&&r.ok) return {cookie:r.headers.get("set-cookie")!.split(";")[0],id:result.data.userId};
    return result.data;
  }
  await api("admin/review",{},undefined,401);
  await api("admin/challenge",{...admin,password:password+"x"},undefined,401);
  await api("admin/challenge",admin);
  const code=codes.get(admin.phone)!;
  await api("admin/verify",{...admin,code:code==="000000"?"111111":"000000"},undefined,401);
  const manager=await api("admin/verify",{...admin,code});
  await api("admin/verify",{...admin,code},undefined,401);
  await api("auth/workspace",undefined,manager,401);
  await api("auth/otp",{role:"ADMIN",purpose:"signup",phone:admin.phone},undefined,400);
  await api("auth/verify",{purpose:"signup",phone:admin.phone,code,role:"ADMIN"},undefined,400);
  const empty=await api("admin/overview",undefined,manager);
  assert.equal(empty.registered,1);
  assert.equal(empty.health.followups.startedAt,null);
  assert.ok(empty.recent.some((e:{action:string})=>e.action==="LOGIN"));
  assert.deepEqual(empty.appointments,[]);
  assert.equal((await api("admin/list/patients",undefined,manager)).items.length,0);
  const phone="9000000082";
  const details={fullName:"روان‌شناس نمونه",specialty:"آزمون",degree:"کارشناسی ارشد",field:"مشاوره",
    province:"تهران",city:"تهران",pricePerHour:120000,accept:true,license:"۰۰۱۲۳۴۵۶"};
  async function otp(number:string,purpose:string){
    await prisma.otpChallenge.updateMany({where:{phone:number},data:{issuedAt:new Date(0)}});
    await api("auth/otp",{phone:number,purpose},undefined,202);
    return {phone:number,purpose,adultTermsVersion:1,code:codes.get(number)};
  }
  const first=await otp(phone,"professional");
  await api("auth/verify",{...first,application:{...details,accept:false}},undefined,400);
  await api("auth/verify",{...first,application:{...details,license:"abc"}},undefined,400);
  const applicant=await api("auth/verify",{...first,application:details});
  const session=await api("auth/session",undefined,applicant);
  assert.equal(session.role,"DOCTOR");
  assert.ok(session.limited);
  const doctorId=session.profileId;
  await api("auth/workspace",undefined,applicant,403);
  await api("admin/session",undefined,applicant,401);
  const publicCount=async()=>(await api("landing")).doctors.length;
  assert.equal(await publicCount(),0);
  const review={doctorId,revision:1,action:"APPROVE",source:"PCO_PORTAL",result:"MATCH",internalNote:"internal-only",
    message:"پیام آزمایشی",licenseChecked:"123456",identityMatched:true,scopeMatched:true,validThrough:"2098-01-01"};
  const write=(path:string,data:unknown,status=200)=>api("admin/"+path,{password,data},manager,status);
  const decide=(patch:object,status=200)=>write("review",{...review,...patch},status);
  await api("admin/review",{password:password+"x",data:review},manager,403);
  for(const patch of [{source:"INTERNAL"},{result:"UNAVAILABLE"},{licenseChecked:"123457"},{identityMatched:false},
    {scopeMatched:false},{validThrough:"2020-01-01"}]) await decide(patch,403);
  await decide({action:"DOCUMENT",result:"INCOMPLETE"});
  const login=async()=>api("auth/verify",await otp(phone,"login"));
  let account=await login();
  const status=await api("auth/application",undefined,account);
  assert.equal(status.state,"CORRECTION");
  assert.ok(!JSON.stringify(status).includes("internal-only"));
  await api("auth/application",{revision:2,details},account,409);
  await api("auth/application",{revision:2,details,evidence:"ZmFrZQ=="},account,400);
  const evidence=(await sharp({create:{width:3,height:2,channels:3,background:"white"}}).png().toBuffer()).toString("base64");
  await api("auth/application",{revision:2,details,evidence},account);
  const scan=await write("evidence",{doctorId});
  assert.ok(scan.image.startsWith("/9j/"));
  const bytes=(await prisma.professionalEvidence.findUniqueOrThrow({where:{doctorId}})).ciphertext;
  assert.notEqual(Buffer.from(bytes).toString("base64"),scan.image);
  const results=await Promise.all([1,2].map(()=>fetch(base+"/api/admin/review",{method:"POST",headers:{Origin:origin,
    "Content-Type":"application/json",Cookie:manager.cookie,"X-Account":String(manager.id)},body:JSON.stringify({password,data:{...review,revision:3}})})));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal(await publicCount(),1);
  assert.ok(!(await api("auth/session",undefined,account)).limited);
  await api("auth/workspace",undefined,account);
  await api("auth/verify",{...await otp("9000000083","professional"),application:details},undefined,409);
  const path=base+"/api/landing/directory?size=3";
  const directory=await fetch(path);
  assert.match(directory.headers.get("cache-control")??"",/must-revalidate/);
  const etag=directory.headers.get("etag")!;
  const payload=(await directory.json()).data;
  assert.ok(payload.doctors.length===1&&!("workshops" in payload)&&!("podcasts" in payload));
  const headers={"If-None-Match":etag,"Cache-Control":"max-age=0"};
  assert.equal((await fetch(path,{headers})).status,304);
  await decide({revision:4,action:"HIDE",result:"OPERATIONAL"});
  const hidden=await fetch(path,{headers});
  assert.equal(hidden.status,200);
  assert.equal((await hidden.json()).data.total,0);
  assert.equal(await publicCount(),0);
  await api("auth/workspace",undefined,account);
  await decide({revision:5,action:"SHOW",result:"OPERATIONAL"});
  assert.equal(await publicCount(),1);
  await decide({revision:6,action:"SUSPEND",result:"RESTRICTED"});
  await api("auth/workspace",undefined,account,401);
  assert.equal(await publicCount(),0);
  account=await login();
  await api("auth/workspace",undefined,account,403);
  await decide({revision:7,action:"RECHECK",result:"OPERATIONAL"});
  await decide({revision:8});
  account=await login();
  await prisma.professionalApplication.update({where:{doctorId},data:{validUntil:new Date(0)}});
  assert.equal((await api("auth/application",undefined,account)).state,"EXPIRED");
  await api("auth/workspace",undefined,account,403);
  assert.equal(await publicCount(),0);
  await decide({revision:9,action:"RECHECK",result:"EXPIRED"});
  await decide({revision:10,action:"REJECT",result:"MISMATCH"});
  await decide({revision:11,action:"RECHECK",result:"OPERATIONAL"});
  await decide({revision:12,action:"REVOKE",result:"RESTRICTED"});
  await decide({revision:11},409);
  assert.equal(await publicCount(),0);
  console.info("PASS bootstrap, MFA, enrollment, encrypted correction, approval race, mismatch, duplicate, expiry, suspension and revocation");
  const action=(name:string,data:unknown,status=200)=>write("action/"+name,data,status);
  await action("account",{userId:manager.id,active:false,updatedAt:new Date().toISOString(),reason:"SUPPORT"},409);
  await action("publish",{previous:0,title:"نمونه",questions:[{title:"گزینه‌ها",type:"SINGLE",options:["یک","دو"]}]});
  const form=await (await fetch(base+"/api/onboarding")).json();
  const patient=await api("auth/verify",{...await otp("9000000084","signup"),username:"مراجع آزمایشی",
    version:form.version,storeAnswers:true,answers:{[form.data[0].id]:"choice-1"}});
  await api("admin/overview",undefined,patient,401);
  const content=await api("admin/configuration",undefined,manager);
  await action("publish",{previous:content.questionnaire.id,title:"جدید",questions:[{title:"انتخاب",type:"SCALE",options:[],minValue:1,maxValue:5}]});
  const old=await prisma.questionAnswer.findFirstOrThrow({include:{question:true}});
  assert.equal(old.question.title,"گزینه‌ها");
  assert.equal((await api("onboarding"))[0].title,"انتخاب");
  await action("announce",{message:"اعلان آزمایشی"});
  const announcement=(await api("landing")).announcements[0];
  await action("withdraw",{id:announcement.id});
  assert.equal((await api("landing")).announcements.length,0);
  const person=await api("admin/account/"+patient.id,undefined,manager);
  assert.ok(!JSON.stringify(person).includes("choice-1"));
  const appt=await prisma.appointment.create({data:{patientId:person.user.patient.id,doctorId,type:"private-type",durationMinutes:60,
    startAt:new Date("2020-01-02"),endAt:new Date("2020-01-02T01:00:00Z"),status:"COMPLETED",
    transactions:{create:{amount:120000,status:"PAID",trackingCode:"hidden-payment"}},
    sessionNote:{create:{doctorId,content:"private-note"}}}});
  const before=await api("admin/overview",undefined,manager);
  const order="rk:"+person.user.patient.id+":e08c7132-bc96-4416-83b6-653f65253aea";
  await prisma.checkout.create({data:{id:order,doctorId,patientId:person.user.patient.id,booking:{},amount:120000,status:"PAID",reference:"test-match"}});
  await prisma.transaction.updateMany({where:{appointmentId:appt.id},data:{bookingKey:order}});
  await action("ledger",{order,kind:"MATCH",amount:100000,reference:"test-match"},409);
  await action("ledger",{order,kind:"MATCH",amount:120000,reference:"test-match"});
  await action("ledger",{order,kind:"REFUND",amount:20000,reference:"test-refund"});
  await action("ledger",{order,kind:"PAYOUT",amount:120000,reference:"test-payout"},409);
  await action("ledger",{order,kind:"PAYOUT",amount:100000,reference:"test-payout"});
  const payout=await prisma.paymentEntry.findUniqueOrThrow({where:{reference:"test-payout"}});
  await action("ledger",{order,kind:"REVERSE",amount:100000,reference:"test-reverse",reversesId:payout.id});
  const orders=await api("admin/list/orders",undefined,manager);
  assert.deepEqual(orders.journal,{matched:120000,refunded:20000,settled:0});
  const report=orders.items.find((row:{id:string})=>row.id===order);
  assert.equal(report.refunded,20000);
  assert.equal(report.settled,0);
  assert.equal(before.volumes[0]._sum.amount,120000);
  for(const path of ["patients","doctors","appointments","transactions","orders","audit","support","notices"]){
    const list=await api("admin/list/"+path+"?page=1&sort=asc",undefined,manager);
    assert.doesNotMatch(JSON.stringify(list),/hidden-payment|private-type|private-note|choice-1|passwordHash|ciphertext/);
  }
  await action("notice",{userId:patient.id,note:"آزمون پیام"});
  await action("support",{userId:patient.id,appointmentId:appt.id,note:"آزمون",category:"PAYMENT"});
  await action("resolve",{id:(await api("admin/list/support",undefined,manager)).items[0].id,note:"پاسخ"});
  // Simulate the next operator shift in the isolated database.
  await prisma.requestWindow.updateMany({data:{expiresAt:new Date(0)}});
  assert.equal((await api("auth/help",undefined,patient)).items.length,0);
  const request=await api("auth/help",{action:"new",category:"RESTRICT",note:"درخواست محدودسازی"},patient);
  await action("triage",{id:request.id,priority:"HIGH",escalate:false});
  await action("resolve",{id:request.id,note:"در انتظار بررسی نگهداری"},200);
  await api("auth/help",{action:"reopen",id:request.id,note:"بازبینی مجدد"},patient);
  assert.equal((await api("auth/help",undefined,patient)).items[0].messages.length,2);
  await action("account",{userId:patient.id,updatedAt:person.user.updatedAt,active:false,reason:"SUPPORT"});
  await api("auth/session",undefined,patient,401);
  const blocked=await api("admin/account/"+patient.id,undefined,manager);
  await action("account",{userId:patient.id,updatedAt:blocked.user.updatedAt,active:true,reason:"SUPPORT"});
  assert.equal(await prisma.transaction.count(),1);
  assert.equal(await prisma.appointment.count(),1);
  const {checkContinuity}=await import("../src/services/continuity.js");
  const tomorrow=new Date(Date.now()+86400000);
  await prisma.professionalApplication.update({where:{doctorId},data:{state:"VERIFIED",visible:false,validUntil:tomorrow}});
  await checkContinuity();
  assert.equal(await prisma.clinicSignal.count({where:{key:{startsWith:"renew:"}}}),1);
  const visit=await prisma.appointment.create({data:{patientId:person.user.patient.id,doctorId,status:"CONFIRMED",
    type:"synthetic",durationMinutes:60,startAt:tomorrow,endAt:new Date(+tomorrow+3600000),price:120000,
    transactions:{create:{amount:120000,status:"PAID",method:"ONLINE",paidAt:new Date()}}}});
  await prisma.professionalApplication.update({where:{doctorId},data:{validUntil:new Date(0)}});
  await Promise.all([checkContinuity(),checkContinuity()]);
  assert.equal(await prisma.supportCase.count({where:{appointmentId:visit.id,category:"CONTINUITY"}}),1);
  console.info("PASS empty overview, last administrator protection, immutable questions, minimized lists, finance, support, notices and patient status");
  await bootstrap({phone:"9000000087",password},true);
  const pending=await prisma.user.findUniqueOrThrow({where:{phone:"9000000087"}});
  await api("admin/challenge",{phone:"9000000087",password},undefined,401);
  await api("admin/action/access",{password,data:{userId:pending.id,scope:"SUPPORT"}},manager);
  assert.equal((await prisma.adminCredential.findUniqueOrThrow({where:{userId:pending.id}})).scope,"SUPPORT");
  const scope=async (scope:string,reviewUntil=new Date(Date.now()+60000))=>prisma.adminCredential.update({where:{userId:manager.id},data:{scope,reviewUntil}});
  await scope("SUPPORT");
  await api("admin/list/support",undefined,manager);
  for(const path of ["admin/overview","admin/list/orders","admin/list/doctors","admin/account/1","admin/list/access"]) await api(path,undefined,manager,403);
  await api("admin/evidence",{},manager,403);
  await scope("FINANCE");
  await api("admin/list/orders",undefined,manager);
  await api("admin/list/support",undefined,manager,403);
  await scope("MODERATOR");
  await api("admin/list/comments",undefined,manager);
  await scope("LICENSE",new Date(0));
  await api("admin/list/doctors",undefined,manager,403);
  await scope("OWNER");
  const audio=await prisma.podcast.create({data:{title:"test",publishedAt:new Date(0),transcript:[{at:0,text:"sample"}]}});
  const media={id:audio.id,updatedAt:audio.updatedAt.toISOString(),audioUrl:"/demo.wav",mediaLicense:""};
  await action("media",media,403);
  await action("media",{...media,mediaLicense:"test-license"});
  assert.ok((await api("admin/list/media",undefined,manager)).items.some((p:{id:number})=>p.id===audio.id));
  const oldPhone="9000000094";
  const device=await api("auth/verify",{...await otp(oldPhone,"signup"),username:"حساب بازیابی"});
  const second=await api("auth/verify",await otp(oldPhone,"login"));
  async function change(newPhone:string){
    await api("auth/recovery/start",{phone:newPhone});
    const body={oldPhone,newPhone,code:codes.get(newPhone)};
    await api("auth/recovery/request",body);
    await api("auth/recovery/request",body,undefined,400);
    return (await api("auth/help",undefined,device)).items[0];
  }
  const disputed=await change("9000000095");
  assert.ok(!JSON.stringify(disputed).includes("9000000095"));
  await api("auth/help",{action:"object",id:disputed.id},second);
  await action("change-phone",{id:disputed.id,verifiedInPerson:true,newPhone:"9000000095"},409);
  const fresh=await change("9000000096");
  await action("change-phone",{id:fresh.id,verifiedInPerson:true,newPhone:"9000000096"});
  for(const session of [device,second]) await api("auth/session",undefined,session,401);
  assert.equal((await api("auth/verify",await otp("9000000096","login"))).id,device.id);
  await api("auth/verify",await otp(oldPhone,"login"),undefined,401);
  console.info("PASS recovery challenge, objection, old number and shared sessions");
  const events=await prisma.adminEvent.findMany();
  assert.ok(events.some(e=>e.action==="READ_EVIDENCE"));
  assert.ok(!JSON.stringify(events).includes("internal-only"));
  await api("admin/logout",{},manager);
  await api("admin/session",undefined,manager,401);
}
