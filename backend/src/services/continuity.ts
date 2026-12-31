import { prisma } from "../config/prisma.js";
import { clinicNow } from "../utils/clinicDates.js";
import { eligibleDoctor } from "./professional.js";

// One delivery per license term or interrupted appointment, even with multiple workers.
export async function checkContinuity(now=new Date()) {
  const terms=await prisma.professionalApplication.findMany({where:{state:"VERIFIED",
    validUntil:{gt:now,lte:new Date(+now+30*86400000)}},
    select:{doctorId:true,validUntil:true,doctor:{select:{userId:true}}}});
  for(const term of terms) {
    const key="renew:"+term.doctorId+":"+Number(term.validUntil);
    await prisma.$transaction(async tx=>{
      if(!(await tx.clinicSignal.createMany({data:[{key}],skipDuplicates:true})).count) return;
      await tx.notification.create({data:{userId:term.doctor.userId,type:"SYSTEM",title:"تمدید پروانه",
        message:"اعتبار پروانه تا "+term.validUntil!.toLocaleDateString("fa-IR",{timeZone:"Asia/Tehran"})+" است. برای بررسی مجدد با مدیریت هماهنگ کنید."}});
    });
  }
  const visits=await prisma.appointment.findMany({where:{status:"CONFIRMED",endAt:{gt:clinicNow(now)},
    doctor:{is:{user:{demoIdentity:null}},isNot:eligibleDoctor(false)}},
    select:{id:true,patient:{select:{userId:true}},transactions:{where:{status:"PAID"},select:{id:true},take:1}}});
  const processed=new Set((await prisma.clinicSignal.findMany({where:{key:{in:visits.map(v=>"continuity:"+v.id)}},select:{key:true}})).map(x=>x.key));
  for(const visit of visits) {
    if(processed.has("continuity:"+visit.id)) continue;
    const key="continuity:"+visit.id;
    await prisma.$transaction(async tx=>{
      const userId=visit.patient.userId,appointmentId=visit.id;
      if(!await tx.appointment.findFirst({where:{id:appointmentId,status:"CONFIRMED",doctor:{is:{user:{demoIdentity:null}},isNot:eligibleDoctor(false)}}})) return;
      if(!(await tx.clinicSignal.createMany({data:[{key}],skipDuplicates:true})).count) return;
      await tx.supportCase.create({data:{userId,appointmentId,category:"CONTINUITY",
        note:(visit.transactions.length?"پرداخت‌شده · ":"")+"توقف دسترسی درمانگر. با مراجع برای انتخاب جایگزین یا انتظار تا بررسی مجدد هماهنگ کنید. وضعیت مالی را جداگانه پیگیری کنید."}});
      await tx.notification.create({data:{userId,appointmentId,type:"SYSTEM",title:"پیگیری نوبت با پشتیبانی",
        message:"برگزاری این نوبت به بررسی کلینیک نیاز دارد. برای هماهنگی روان‌شناس جایگزین یا بررسی پرداخت، درخواست پیگیری ثبت شد."}});
    });
  }
}
