import { randomUUID } from "node:crypto";
import { prisma } from "../src/config/prisma.js";
import type { Prisma, AppointmentStatus } from "../src/generated/prisma/client.js";
import { clinicNow, formatClinicDate, formatClinicTime, toEnglishDigits } from "../src/utils/clinicDates.js";
import { defaults } from "../src/services/workspace/contract.js";
import { clients, clinicians, officeHours } from "./initial-data/local-clinic.js";
import { questions, questionnaire } from "./initial-data/onboarding.js";

const hour = 3600000;
const day = 24 * hour;
const key = "local-clinic:v1";
const weekdays = new Intl.DateTimeFormat("fa-IR", { weekday:"long", timeZone:"UTC" });
const weekday = (date:Date) => weekdays.format(date);
const instant = (wall:Date) => new Date(+wall - 3.5 * hour);
const calendarDay = (date:Date) => toEnglishDigits(formatClinicDate(date));

export async function seedLocalClinic(now = new Date()) {
  const url = new URL(process.env.DATABASE_URL!);
  const local = process.env.NODE_ENV === "development" && url.pathname === "/rk_local" && process.env.OTP_PROVIDER === "terminal";
  const test = process.env.NODE_ENV === "test" && /^\/rk_auth_test_[a-f0-9]{16}$/.test(url.pathname);
  if (!(local || test) || !["127.0.0.1","localhost"].includes(url.hostname) ||
      process.env.ENABLE_DEMO_API === "true" || process.env.PAYMENT_PROVIDER !== "sandbox") {
    throw new Error("Requires the dedicated local training schema and sandbox payments");
  }
  const today = clinicNow(now);
  today.setUTCHours(0,0,0,0);
  const at = (offset:number, h=10) => new Date(+today + offset*day + h*hour);
  const times = Array.from({length:7}, (_,i) => weekday(at(i))).filter(d => d !== "جمعه");
  const workday = (offset:number, h:number) => {
    const date = at(offset,h);
    return times.includes(weekday(date)) ? date : at(offset + 1,h);
  };

  return prisma.$transaction(async tx => {
    if (await tx.seedRecord.findUnique({where:{sourceKey:key}})) return "Already installed; no changes";
    const previews = await tx.user.findMany({include:{doctor:{include:{application:true}}}});
    if (previews.length && (previews.length !== clinicians.length || !clinicians.every((profile,i) => {
      const old = previews.find(u=>u.phone==="rk-preview-"+(i+1));
      return old?.role==="DOCTOR" && old.doctor?.fullName===profile.fullName &&
        old.doctor.application?.developmentOnly && old.doctor.application.reservedLicense===old.phone;
    }))) throw new Error("Refusing to alter unrecognized accounts");
    if (await tx.appointment.count() || await tx.questionnaire.count() || await tx.authSession.count()) {
      throw new Error("Expected an empty training workspace or the six original directory previews");
    }

    // The marker and all relations commit together. Never reapply over user edits.
    const mark = (sourceKey:string, model:string, recordId:number, lastApplied:Prisma.InputJsonObject = {}) =>
      tx.seedRecord.create({data:{sourceKey,model,recordId,datasetVersion:1,lastApplied}});
    await mark(key, "LocalClinic", 0, {installed:now.toISOString()});
    const form = await tx.questionnaire.create({data:{
      title:questionnaire.title, version:questionnaire.version, isActive:true,
      questions:{create:questions.map(({order,title,subtitle,type,options,minValue,maxValue}) =>
        ({order,title,subtitle,type,options,minValue,maxValue,isRequired:false}))},
    },include:{questions:{orderBy:{order:"asc"}}}});
    const workshop = await tx.workshop.create({data:{
      title:"گفت‌وگو در خانواده", description:"چطور ناراحتی خود را بیان کنیم و به حرف دیگری گوش بدهیم؟ در این کارگاه با چند موقعیت آشنا در خانه تمرین می‌کنیم.",
      location:"آنلاین",price:0,capacity:12,registered:2,registrationOpen:true,scheduledAt:at(18,17),
      startTime:"۱۷:۰۰",tags:["خانواده","مهارت ارتباطی"],syllabus:["شنیدن بدون قضاوت","بیان خواسته‌ها"],
    }});
    const doctors = [];
    for (const [i,profile] of clinicians.entries()) {
      const {phone,province,city,degree,field,...info} = profile;
      const license = String(880001 + i);
      const application = {license,reservedLicense:license,membership:String(770001+i),degree,field,province,city,
        state:"VERIFIED" as const,visible:true,developmentOnly:true,validUntil:new Date("2099-01-01"),
        acceptedAt:instant(at(-150))};
      const calendar = {availableTimes:officeHours,availableDays:times,closedDates:[calendarDay(workday(22+i,10))]};
      const previous = previews.find(u=>u.phone==="rk-preview-"+(i+1));
      const data = {phone,role:"DOCTOR" as const,isActive:true,isVerified:true};
      const user = previous
        ? await tx.user.update({where:{id:previous.id},data:{...data,doctor:{update:{
            ...calendar,application:{update:application},
          }}},include:{doctor:true}})
        : await tx.user.create({data:{...data,createdAt:instant(at(-150)),settings:{create:{}},
            doctor:{create:{...info,...calendar,application:{create:application}}}},include:{doctor:true}});
      if (!user.doctor) throw new Error("Missing clinician");
      doctors.push(user.doctor);
      await mark("local-clinic:user:"+user.id, "User", user.id, {role:user.role,phone});
    }

    let total = 0;
    for (const [i,client] of clients.entries()) {
      const joinDate = instant(at(-85+i*3));
      const {phone,fullName,gender,birth,city,occupation,education,emergency,goal,reason,subject,task} = client;
      const answers = [reason, 2+i%4, i%2 ? "short" : "never", "two_three", ["listening","solution"]];
      const patient = await tx.patient.create({data:{
        fullName,gender,birthDate:new Date(birth),joinDate,createdAt:joinDate,
        email:"client"+(i+1)+"@example.invalid",address:city+"، خیابان نمونه، پلاک "+(i+1),
        emergencyContact:"0900440000"+(i+1),emergencyRelation:emergency,
        profileDetails:{occupation,education,clinicianNotes:Object.fromEntries(client.doctors.map((number,j) =>
          [String(doctors[number-1].id),{doctorNotes:"تمرکز جلسات "+doctors[number-1].specialty+" بر "+(j ? goal : subject),
            doctorNotesUpdatedAt:formatClinicDate(at(-5))}])),medicalInfo:{diagnosis:"موضوع مراجعه: "+subject,treatmentPlan:goal,
          allergies:"ثبت نشده",specialNotes:"پروندهٔ تمرینی با داده‌های ساختگی"}},
        user:{create:{phone,role:"PATIENT",isVerified:true,createdAt:joinDate,
          settings:{create:{notificationSettings:{...defaults,sessionReminder:{enabled:true,method:"sms",timing:2}}}}}},
        questionnaireResponses:{create:{questionnaireId:form.id,submittedVersion:form.version,completedAt:joinDate,
          storageAgreedAt:joinDate,answers:{create:form.questions.map((q,n)=>({questionId:q.id,value:answers[n],createdAt:joinDate}))}}},
        ...(i<2 && {registrations:{create:{workshopId:workshop.id}}}),
      }});
      await mark("local-clinic:user:"+patient.userId,"User",patient.userId,{role:"PATIENT",phone});
      if (i===0) await tx.workshopComment.create({data:{authorId:patient.userId,workshopId:workshop.id,body:"آیا بخشی از کارگاه به تمرین گروهی اختصاص دارد؟"}});
      await tx.notification.create({data:{userId:patient.userId,type:"SYSTEM",title:"به روان‌کوک خوش آمدید",
        message:"از بخش نوبت‌های من می‌توانید برنامهٔ جلسات را ببینید.",createdAt:joinDate,readAt:joinDate}});

      for (const [j,number] of client.doctors.entries()) {
        const doctor = doctors[number - 1];
        const doctorId = doctor.id;
        const patientId = patient.id;
        const pair = {doctorId,patientId};
        const h = [9,10,11,14,16][i];
        const other = j === 1;
        const fee = doctor.pricePerHour;
        const context = other ? goal : subject;
        const sessions: [number,AppointmentStatus][] = [
          [other ? -42 : -52,"COMPLETED"],
          [other ? -13 : -7,"COMPLETED"],
          [other ? 10+i : 2+i,"CONFIRMED"],
        ];
        if (!other && i !== 2) sessions.push([-24, i%2 ? "NO_SHOW" : "CANCELLED"]);
        for (const [n,[offset,status]] of sessions.entries()) {
          const startAt = workday(offset,h);
          const durationMinutes = i===0 && n===0 ? 120 : 60;
          const endAt = new Date(+startAt + durationMinutes*60000);
          const price = fee * durationMinutes / 60;
          const createdAt = offset>0 ? new Date(+now-hour*(i+j+2)) : new Date(+instant(startAt)-4*day);
          const ended = instant(endAt);
          const completed = status==="COMPLETED";
          const future = status==="CONFIRMED";
          const requestId = randomUUID();
          const type = doctor.specialty;
          const booking = {requestId,doctorId,date:calendarDay(startAt),type,
            startTime:toEnglishDigits(formatClinicTime(startAt)),endTime:toEnglishDigits(formatClinicTime(endAt))};
          const bookingKey = "rk:"+patientId+":"+requestId;
          const reference = "test-"+bookingKey;
          const payment = {...pair,startAt,endAt,amount:price,provider:"sandbox",createdAt};
          await tx.checkout.create({data:{...payment,id:bookingKey,booking,status:"PAID",reference}});
          if (future && !other && (i===0 || i===3)) {
            const retry = randomUUID();
            await tx.checkout.create({data:{...payment,createdAt:new Date(+createdAt-60000),
              id:"rk:"+patientId+":"+retry,booking:{...booking,requestId:retry},status:"FAILED"}});
          }
          const done = n===0;
          const reviewed = completed && (done || i%2===1);
          const title = future ? "جلسهٔ آینده" : completed ? "تمرین جدید" : status==="NO_SHOW" ? "جلسهٔ برگزارنشده" : "لغو جلسه";
          const when = future ? createdAt : status==="CANCELLED" ? new Date(+createdAt+day) : new Date(+ended+hour);
          const session = await tx.appointment.create({data:{
            ...pair,startAt,endAt,status,type,durationMinutes,price,createdAt,isOnline:true,
            ...(future && {patientReminderAt:new Date(+startAt-2*hour),
              meetingLink:other ? null : "https://example.invalid/session/"+requestId}),
            ...(status==="CANCELLED" && {cancelledBy:"patient",cancelledAt:when,cancelReason:"تغییر برنامهٔ کاری"}),
            ...(status==="NO_SHOW" && {noShowAt:when,endNoticeSentAt:ended}),
            transactions:{create:{amount:price,method:"ONLINE",status:"PAID",bookingKey,trackingCode:reference,paidAt:createdAt,createdAt}},
            ...(completed && {
              sessionNote:{create:{doctorId,createdAt:ended,content:done
                ? "در جلسهٔ اول دربارهٔ "+context+" صحبت شد. برای جلسهٔ بعد یک موقعیت روزمره انتخاب شد."
                : "تجربهٔ هفتهٔ گذشته مرور شد. موضوع ادامهٔ گفت‌وگو در جلسات "+type+"، "+goal+" است."}},
              exercises:{create:{assignedById:doctorId,title:done ? "ثبت یک موقعیت روزمره" : other ? "مرور تجربهٔ هفته" : task,
                description:"موضوع این تمرین "+context+" است.",instructions:["یک نمونه از هفتهٔ خود بنویسید.","احساس و برداشت خود را ثبت کنید."],
                category:"writing",icon:"📝",type:done ? "ONE_TIME" : other ? "WEEKLY" : "DAILY",
                priority:done?"LOW":other?"MEDIUM":"HIGH",assignedDate:endAt,createdAt:ended,
                dueDate:new Date(+endAt+(other?10:14)*day),completed:done,completedAt:done?new Date(+ended+day):null,
                progress:done?100:other?0:50}},
            }),
            ...(reviewed && {review:{create:{rating:done?5:4,createdAt:when,commentStatus:done?"APPROVED":"PENDING",
              approvedAt:done?when:null,moderatedAt:done?when:null,moderatorId:done?"local-fixture":null,
              comment:done?"در جلسه فرصت کافی برای توضیح دغدغه‌هایم داشتم.":"مرور تجربه‌های هفته برایم مفید بود."}}}),
            notifications:{create:[{userId:patient.userId,title,message:doctor.fullName+" · "+formatClinicDate(startAt)+" · "+type,
              createdAt:when,readAt:done?when:null,type:completed?"EXERCISE":future?"BOOKING":status==="CANCELLED"?"CANCELLED":"REMINDER"},
              {userId:doctor.userId,title:completed?"پایان جلسه":title,message:fullName+" · "+formatClinicDate(startAt)+" · "+formatClinicTime(startAt),
              createdAt:when,readAt:done?when:null,type:future?"BOOKING":status==="CANCELLED"?"CANCELLED":"REMINDER"}]},
          }});
          if (i===0 && !other && future) await tx.supportCase.create({data:{userId:patient.userId,
            appointmentId:session.id,category:"APPOINTMENT",note:"درخواست راهنمایی برای پیدا کردن لینک جلسهٔ آنلاین."}});
          total++;
        }
        const medStart = at(other?-35:-40);
        await tx.medication.create({data:{...pair,name:"داروی نمونهٔ "+(other?"ب":"الف"),
          dosage:"مقدار آزمایشی",frequency:"برنامهٔ نمایشی",notes:"صرفاً برای بررسی رابط کاربری، فاقد دستور مصرف",
          startDate:medStart,createdAt:instant(medStart),isActive:!other,
          courseCompleted:other && i%2===0,endDate:other?at(-12):null}});
      }
    }
    for (const doctor of doctors) {
      const where = {appointment:{doctorId:doctor.id}};
      const stats = await tx.review.aggregate({where,_avg:{rating:true},_count:{rating:true}});
      const approvedReviewCount = await tx.review.count({where:{...where,commentStatus:"APPROVED"}});
      await tx.doctor.update({where:{id:doctor.id},data:{averageRating:stats._avg.rating??0,
        ratingCount:stats._count.rating,approvedReviewCount}});
    }
    return {doctors:doctors.length,patients:clients.length,appointments:total};
  }, {timeout:30000,isolationLevel:"Serializable"});
}
