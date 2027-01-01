import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {setTimeout as wait} from "node:timers/promises";
import {prisma} from "../src/config/prisma.js";
import {hash} from "../src/utils/otp.js";
import {processAppointmentFollowups} from "../src/services/appointmentFollowups.service.js";
import {clinicNow} from "../src/utils/clinicDates.js";

export async function capacity(base:string,origin:string,doctorId:number){
  const url=new URL(process.env.DATABASE_URL!);
  assert.ok(process.env.NODE_ENV==="test"&&/^\/rk_auth_test_[0-9a-f]{16}$/.test(url.pathname)&&
    ["127.0.0.1","localhost"].includes(url.hostname)&&process.env.PAYMENT_PROVIDER==="sandbox");
  const count=1500;
  const phones=Array.from({length:count},(_,i)=>String(9100000000+i));
  await prisma.user.createMany({data:phones.map(phone=>({phone,role:"PATIENT",isVerified:true}))});
  const accounts=await prisma.user.findMany({where:{role:"PATIENT"},take:count,select:{id:true}});
  assert.equal(accounts.length,count);
  const sessions=accounts.map(({id})=>({id,token:randomUUID()}));
  await prisma.patient.createMany({data:accounts.map(({id})=>({userId:id,fullName:"نمونه ظرفیت"}))});
  await prisma.authSession.createMany({data:sessions.map(({id,token})=>({userId:id,issuedRole:"PATIENT",digest:hash(token),expiresAt:new Date(Date.now()+3600000)}))});
  const patientId=(await prisma.patient.findUniqueOrThrow({where:{userId:sessions[0]!.id}})).id;
  const endpoint=base+"/api/auth/";
  const req=(path:string,index=0,body?:object)=>fetch(endpoint+path,{method:body?"POST":"GET",headers:{
    Origin:origin,"X-Account":String(sessions[index]!.id),Cookie:"rk="+sessions[index]!.token,"Content-Type":"application/json"
  },body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
  const visit={doctorId,patientId,type:"ظرفیت",durationMinutes:60,startAt:new Date("2020-01-01"),endAt:new Date("2020-01-01T01:00:00Z")};
  let bytes=0;
  for(let start=0;start<10000;){
    const size=Math.min(start===0?100:500,10000-start);
    await prisma.appointment.createMany({data:Array.from({length:size},()=>({...visit,status:"COMPLETED" as const}))});
    start+=size;
    if(start===100||start===10000){
      const r=await req("workspace");assert.equal(r.status,200);
      const text=await r.text(),first=JSON.parse(text).data;
      assert.equal(first.appointments.length,40);
      const length=Buffer.byteLength(text);
      console.info("HISTORY",start,"rows",length,"bytes");
      if(bytes)assert.ok(length<bytes*1.3);
      bytes=length;
      const second=(await (await req("workspace/history",0,{section:"appointments",before:first.visitCursor})).json()).data;
      assert.equal(new Set([...first.appointments,...second.appointments].map(a=>a.id)).size,80);
      assert.equal(first.appointments.at(-1).id,second.appointments[0].id+1);
    }
  }
  const {report}=await import("../src/services/workspace/report.js");
  const clinician=await prisma.doctor.findUniqueOrThrow({where:{id:doctorId},select:{userId:true}});
  const actor={role:"DOCTOR" as const,profileId:doctorId,userId:clinician.userId,verified:true};
  const statement=await report(actor,{section:"financial",payment:"all"});
  assert.ok("stats" in statement && statement.stats.completed===10000 && statement.items.length===40 && statement.next);
  if("next" in statement){
    const following=await report(actor,{section:"financial",payment:"unpaid",before:statement.next});
    assert.equal(new Set([...statement.items,...following.items].map(row=>row.id)).size,80);
  }
  const plan=await prisma.$queryRaw<Array<{key:string,rows:bigint}>>`EXPLAIN SELECT id FROM Appointment WHERE patientId=${patientId} ORDER BY id DESC LIMIT 41`;
  console.info("PLAN",plan.map(p=>[p.key,Number(p.rows)]));
  const stats=async()=>Number((await prisma.$queryRaw<Array<{Value:string}>>`SHOW GLOBAL STATUS LIKE 'Questions'`)[0]!.Value);
  let failed=false;
  for(const panels of [100,500,1500]){
    const start=performance.now(),times:number[]=[];
    const initial=await stats();
    let errors=0,size=0,peak=0,inflight=0;
    await Promise.all(Array.from({length:panels},async(_,i)=>{
      await wait(Math.max(0,15000*i/panels-(performance.now()-start)));
      const begin=performance.now();
      peak=Math.max(peak,++inflight);
      try{
        const r=await req("workspace/summary",i);
        if(!r.ok)errors++;
        size+=(await r.arrayBuffer()).byteLength;
      }catch{errors++;}
      finally{inflight--;times.push(performance.now()-begin);}
    }));
    const questions=await stats()-initial-1;
    const pool=await prisma.$queryRaw<Array<{connections:bigint}>>`SELECT COUNT(*) AS connections FROM performance_schema.threads
      WHERE PROCESSLIST_DB=DATABASE() AND TYPE='FOREGROUND'`;
    const connections=Number(pool[0]!.connections);
    assert.ok(connections>=1&&connections<=5);
    const p95=Math.ceil(times.sort((a,b)=>a-b)[Math.ceil(times.length*.95)-1]!);
    console.info("SUMMARY",JSON.stringify({panels,peak,p95,errors,connections,bytes:Math.round(size/panels),sqlPerRead:(questions/panels).toFixed(2)}));
    failed ||= errors/panels>=.01||p95>=800;
  }
  const schedule=await req("availability?doctor="+doctorId+"&service=individual&week=0");
  assert.equal(schedule.status,200);
  const modalStart=performance.now();
  const slots=await Promise.all(Array.from({length:350},async(_,i)=>{
    await wait(Math.max(0,20*i-(performance.now()-modalStart)));
    const then=performance.now();
    const response=await req("availability?doctor="+doctorId+"&service=individual&week="+(i%5),i);
    assert.equal(response.status,200);
    const payload=await response.json();
    assert.ok(payload.data.availability.length<=7&&!JSON.stringify(payload).includes("patientId"));
    return performance.now()-then;
  }));
  console.info("MODALS",slots.length,"p95",Math.ceil(slots.sort((a,b)=>a-b)[332]!));
  const otp=await Promise.all(phones.slice(0,12).map(phone=>req("otp",0,{phone,purpose:"login"})));
  assert.equal(otp.filter(r=>r.status===202).length,10);
  assert.equal(otp.filter(r=>r.status===429).length,2);
  await prisma.doctor.update({where:{id:doctorId},data:{availableTimes:["۱۰:۰۰"],availableDays:["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"]}});
  const order={doctorId,type:"جلسه مشاوره فردی",typeKey:"individual",expectedAmount:100000,date:"1500/01/03",startTime:"10:00",endTime:"11:00"};
  const concurrent=await Promise.all(sessions.slice(0,10).map((_,i)=>req("checkout",i,{...order,requestId:randomUUID()})));
  console.info("RACE",concurrent.map(r=>r.status));
  assert.equal(concurrent.filter(r=>r.ok).length,1);
  assert.equal(await prisma.appointment.count({where:{status:"CONFIRMED"}}),1);
  await prisma.appointment.createMany({data:Array.from({length:110},()=>({...visit,status:"CONFIRMED" as const}))});
  const start=performance.now();
  for(let n=0;n<4;n++)await Promise.all([processAppointmentFollowups(clinicNow()),processAppointmentFollowups(clinicNow())]);
  assert.equal(await prisma.appointment.count({where:{status:"NO_SHOW"}}),110);
  console.info("BACKLOG",110,Math.round(performance.now()-start),"ms");
  const {drainReminders}=await import("../src/services/neutralSms.js");
  const next=await prisma.appointment.findFirstOrThrow({where:{status:"CONFIRMED"},include:{patient:true}});
  await prisma.consentEvent.create({data:{userId:next.patient.userId,kind:"SMS",version:1,accepted:true}});
  process.env.NEUTRAL_SMS="enabled";process.env.SMS_URL="https://mock.invalid/sms";process.env.SMS_TOKEN="synthetic";
  const dedup="visit-"+next.id+"-"+Number(next.startAt);
  const receipt=await prisma.deliveryReceipt.create({data:{channel:"REMINDER",dedup,status:"SENDING",lease:randomUUID(),nextAttempt:new Date(0)}});
  const original=globalThis.fetch;
  const effects=new Set<string>();
  let attempts=0;
  globalThis.fetch=async(_url,init)=>{
    effects.add(JSON.parse(String(init?.body)).idempotencyKey);
    if(++attempts===1)throw new Error("simulated lost acknowledgement");
    return Response.json({accepted:true});
  };
  try{
    await Promise.all([drainReminders(),drainReminders()]);
    const where={id:receipt.id};
    const retry=await prisma.deliveryReceipt.findUniqueOrThrow({where});
    assert.equal(retry.status,"QUEUED");
    await prisma.deliveryReceipt.update({where,data:{nextAttempt:new Date(0)}});
    await Promise.all([drainReminders(),drainReminders()]);
    assert.equal((await prisma.deliveryReceipt.findUniqueOrThrow({where})).status,"ACCEPTED");
    assert.equal(attempts,2);
    assert.deepEqual([...effects],[dedup]);
    console.info("PASS stale lease, concurrent claim and lost acknowledgement with one stable SMS key");
  }finally{globalThis.fetch=original;}
  const {reconcile}=await import("../src/services/checkout.service.js");
  const actualFetch=globalThis.fetch;
  const batch=Array.from({length:65},(_,i)=>({id:"rk:"+patientId+":"+randomUUID(),amount:1000,patientId,
    provider:"https",booking:{},status:"PENDING",nextCheck:new Date(0),holdUntil:new Date(Date.now()+60000),attempts:i===0?1:0}));
  await prisma.checkout.createMany({data:batch});
  let outage=true;
  const seen=new Set<string>();
  process.env.PAYMENT_PROVIDER="https";
  process.env.PAYMENT_URL="https://mock.invalid/payment";
  process.env.PAYMENT_TOKEN="synthetic";
  globalThis.fetch=async(url,init)=>{
    assert.equal(String(url),process.env.PAYMENT_URL);
    if(outage)return Response.json({}, {status:503});
    const request=JSON.parse(String(init?.body));
    assert.equal(request.action,"verify");
    assert.ok(!seen.has(request.id));
    seen.add(request.id);
    return Response.json({...request,status:"FAILED"});
  };
  try{
    await reconcile();
    assert.equal(await prisma.checkout.count({where:{status:"PENDING"}}),65);
    outage=false;
    await prisma.checkout.updateMany({where:{status:"PENDING"},data:{nextCheck:new Date(0)}});
    const began=performance.now();
    for(let round=0;round<3;round++)await Promise.all([reconcile(),reconcile()]);
    assert.equal(await prisma.checkout.count({where:{status:"FAILED"}}),65);
    assert.equal(seen.size,65);
    console.info("RECONCILE",seen.size,"after simulated retry window",Math.round(performance.now()-began),"ms");
  }finally{globalThis.fetch=actualFetch;}
  assert.ok(!failed,"Panel SLO exceeded");
}
