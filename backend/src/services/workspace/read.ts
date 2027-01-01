import {z} from "zod";
import {summary} from "./summary.js";
import {Failure} from "../../middleware/errors.js";
import { eligibleDoctor } from "../professional.js";
import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { clinicNow, formatClinicDate as date, formatClinicTime as time } from "../../utils/clinicDates.js";
import { type Actor, defaults, object, owner, relatedPatient, notificationSettings, displaySettings, safeMeetingLink } from "./contract.js";

const words = (name: string) => {
  const [firstName = "", ...rest] = name.split(" ");
  return { firstName, lastName: rest.join(" ") };
};

const appointmentInclude = {
  patient: { select: { fullName: true } },
  doctor: { select: { fullName: true } }, exercises: true,
  sessionNote: { select: { version:true, doctorId: true, content: true, createdAt: true, updatedAt: true } }, review: { select: { id: true, commentStatus: true } },
  transactions: { take: 1, select: { status: true, amount: true, paidAt: true, bookingKey: true }, orderBy: { id: "desc" as const } },
};

type Appointment = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

function exerciseView(row: Appointment["exercises"][number]) {
  return {
    version:row.version, feedback:row.feedback ?? "", difficult:row.difficult, reviewed:row.reviewed,
    id: row.id, title: row.title, description: row.description, category: row.category, icon: row.icon,
    instructions: row.instructions, completed: row.completed, progress: row.progress, type: row.type.toLowerCase().replace("_", "-"), priority: row.priority.toLowerCase(),
    assignedDate: date(row.assignedDate), dueDate: date(row.dueDate), completedAt: date(row.completedAt),
  };
}

function appointmentView(row: Appointment, actor: Actor) {
  const payment = row.transactions[0];
  const now = clinicNow();
  const visibleLink = !actor.verified || (row.status === "CONFIRMED" && row.endAt > now &&
    (actor.role === "DOCTOR" || row.startAt <= now));
  const startTime = time(row.startAt);
  const endTime = time(row.endAt);
  const shared = {
    id: row.id, patientId: row.patientId, doctorId: row.doctorId, doctor: row.doctor.fullName, patient: row.patient.fullName,
    type: row.type, typeKey: row.typeKey, date: date(row.startAt), startTime, endTime, time: `${startTime} - ${endTime}`,
    status: row.status.toLowerCase(), legacyStatus: row.legacyStatus, clinicStartMs: row.startAt.getTime(), clinicEndMs: row.endAt.getTime(),
    noShowAt: row.noShowAt?.toISOString() ?? null, resolvedAt: row.resolvedAt?.toISOString() ?? null,
    duration: row.durationMinutes / 60, price: row.price, isOnline: row.isOnline, meetingLink: visibleLink && (!actor.verified || safeMeetingLink(row.meetingLink)) ? row.meetingLink : null,
    cancelledBy: row.cancelledBy, cancelReason: row.cancelReason, createdAt: date(clinicNow(row.createdAt)),
  };
  if (actor.role === "PATIENT") {
    return { ...shared, canGiveFeedback:!!payment?.bookingKey?.startsWith("rk:") && ["COMPLETED","CANCELLED"].includes(row.status), hasReview: !!row.review, reviewStatus: row.review?.commentStatus ?? null };
  }
  return {
    ...shared,
    sessionNotes: row.sessionNote?.doctorId === actor.profileId && row.sessionNote ? {
      version:row.sessionNote.version, summary: row.sessionNote.content, createdAt: date(clinicNow(row.sessionNote.createdAt)), updatedAt: date(clinicNow(row.sessionNote.updatedAt)),
    } : null,
    exercises: row.exercises.map((exercise) => ({ ...exerciseView(exercise), assignedBy: row.doctor.fullName })),
    paidAmount: payment?.status === "PAID" ? payment.amount : null, isPaid: payment?.status === "PAID", paidAt: payment?.paidAt?date(clinicNow(payment.paidAt)):"", paymentLocked: !!payment?.bookingKey || !!actor.verified,
  };
}


async function doctorsView(verified = false, ownId?: number,after?:number) {
  const schedule=!verified||!!ownId;
  return (await prisma.doctor.findMany({ select:{id:true,fullName:true,specialty:true,pricePerHour:true,maxSessionHours:true,
    breakHours:true,image:true,experienceYears:true,averageRating:true,availableDays:schedule,availableTimes:schedule,closedDates:schedule},
    take:verified?30:undefined, where: { id: ownId??(after?{gt:after}:undefined), ...(verified && eligibleDoctor(!ownId)) }, orderBy: { id: "asc" } })).map((row) => ({
    id: row.id, name: row.fullName, specialty: row.specialty, pricePerHour: row.pricePerHour,
    maxSessionHours: row.maxSessionHours, breakHours: row.breakHours,
    closedDates: Array.isArray(row.closedDates) ? row.closedDates : [], availableDays: row.availableDays ?? [], availableTimes: row.availableTimes ?? [], avatar: row.image, image: row.image, experience: row.experienceYears, rating: row.averageRating,
  }));
}

export async function getBookingSlots(patientId: number) {
  const slots = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", endAt: { gt: clinicNow() } },
    select: { doctorId: true, patientId: true, status: true, startAt: true, endAt: true },
  });
  const occupied = slots.map(row => ({
    doctorId: row.doctorId, ownBooking: row.patientId === patientId, status: row.status.toLowerCase(),
    date: date(row.startAt), time: `${time(row.startAt)} - ${time(row.endAt)}`,
  }));
  return occupied;
}

const limit=40;
const pageInput=z.strictObject({section:z.enum(["appointments","notifications","patients","doctors","exercises"]),
  before:z.coerce.number().int().positive().max(2147483647).optional(),q:z.string().trim().max(75).optional(),
  from:z.iso.date().optional(),until:z.iso.date().optional()});
const nextId=(rows:{id:number}[])=>rows.length>limit?rows[limit-1]!.id:null;

export async function noticePage(actor:Actor,before?:number){
  const {noticeVersion,unread,serverNow}=await summary(actor);
  const rows=await prisma.notification.findMany({where:{userId:actor.userId,id:{lt:before}},orderBy:{id:"desc"},take:limit+1});
  const extra=!before&&unread>0&&rows.slice(0,limit).filter(r=>!r.readAt).length<Math.min(unread,5)?await prisma.notification.findMany({where:{userId:actor.userId,readAt:null,id:{lt:rows[limit-1]?.id}},orderBy:{id:"desc"},take:5}):[];
  return {noticeVersion,unread,serverNow,noticeCursor:nextId(rows),
    notifications:[...rows.slice(0,limit),...extra].map(row=>({
      id:row.id,recipientId:String(actor.userId),appointmentId:row.appointmentId,
      title:row.legacyType==="CONFIRMED"?"اطلاع‌رسانی بایگانی‌شده":row.title,
      message:row.legacyType==="CONFIRMED"?"این اطلاع‌رسانی مربوط به فرایند قدیمی رزرو است.":row.message,
      type:row.type.toLowerCase(),action:row.legacyType==="CONFIRMED"?null:row.action,isRead:!!row.readAt,
      createdAt:row.createdAt.valueOf(),time:date(clinicNow(row.createdAt))
    }))};
}
async function people(actor:Actor,before?:number,q?:string){
  if(actor.role!=="DOCTOR")throw new Failure(403,"FORBIDDEN","دسترسی مجاز نیست.");
  const rows=await prisma.patient.findMany({where:{...relatedPatient(actor.profileId),id:{lt:before},fullName:{contains:q}},
    take:limit+1,orderBy:{id:"desc"},select:{id:true,fullName:true,status:true}});
  return {peopleCursor:nextId(rows),patients:rows.slice(0,limit).map(row=>({id:row.id,name:row.fullName,status:row.status.toLowerCase()}))};
}
async function visits(actor:Actor,options?:z.infer<typeof pageInput>){
  const doctor=actor.role==="DOCTOR";
  const where:Prisma.AppointmentWhereInput={...owner(actor),id:{lt:options?.before},
    ...(options?.q && (doctor?{patient:{fullName:{contains:options.q}}}:{doctor:{fullName:{contains:options.q}}})),
    startAt:{gte:options?.from?new Date(options.from):undefined,lt:options?.until?new Date(+new Date(options.until)+86400000):undefined}};
  const [recent,upcoming,exercises]=await Promise.all([
    options?.section==="exercises"?[]:prisma.appointment.findMany({where,orderBy:{id:"desc"},take:limit+1,select:{id:true}}),
    options?[]:prisma.appointment.findMany({where:{...owner(actor),status:"CONFIRMED",endAt:{gt:clinicNow()}},
      orderBy:[{startAt:"asc"},{id:"asc"}],take:20,select:{id:true}}),
    options&&options.section!=="exercises"?[]:prisma.exercise.findMany({where:{appointment:owner(actor),id:{lt:options?.before}},take:limit+1,
      orderBy:{id:"desc"},select:{id:true,appointmentId:true}})
  ]);
  const ids=[...recent.slice(0,limit).map(r=>r.id),...upcoming.map(r=>r.id),...exercises.slice(0,limit).map(r=>r.appointmentId)];
  const scope={...owner(actor),id:{in:ids}};
  const orderBy={id:"desc" as const};
  const selected={where:{id:{in:exercises.slice(0,limit).map(r=>r.id)}},orderBy};
  const rows:Appointment[]=doctor ? await prisma.appointment.findMany({where:scope,orderBy,include:{...appointmentInclude,exercises:selected}}):
    (await prisma.appointment.findMany({where:scope,orderBy,include:{doctor:appointmentInclude.doctor,patient:appointmentInclude.patient,
      exercises:selected,review:appointmentInclude.review}})).map(row=>({...row,sessionNote:null,transactions:[]}));
  return {rows,visitCursor:nextId(recent),exerciseCursor:nextId(exercises)};
}
export async function historyPage(actor:Actor,input:unknown){
  const page=pageInput.parse(input);
  if(page.section==="notifications")return noticePage(actor,page.before);
  if(page.section==="patients")return people(actor,page.before,page.q);
  if(page.section==="doctors"){
    if(actor.role!=="PATIENT")throw new Failure(403,"FORBIDDEN","دسترسی مجاز نیست.");
    const doctors=await doctorsView(true,undefined,page.before);
    return {doctors,doctorCursor:doctors.length===30?doctors.at(-1)?.id:null};
  }
  const {rows,visitCursor,exerciseCursor}=await visits(actor,page);
  const available=await prisma.doctor.findMany({where:{...eligibleDoctor(false),id:{in:rows.map(r=>r.doctorId)}},select:{id:true}});
  const appointments=project(rows,actor,new Set(available.map(d=>d.id)),true);
  return {appointments,...(page.section==="appointments"?{visitCursor}:{exerciseCursor}),
    ...(actor.role==="PATIENT"&&{exerciseGroups:rows.filter(r=>r.exercises.length).map(row=>({appointmentId:row.id,patientId:row.patientId,exercises:row.exercises.map(exerciseView)}))})};
}
function project(appointments:Appointment[],actor:Actor,available:Set<number>,verified:boolean){
  return appointments.map(row=>{
    const interrupted=verified&&!available.has(row.doctorId);
    return {...appointmentView(interrupted?{...row,meetingLink:null}:row,actor),
      ...(interrupted&&row.status==="CONFIRMED"&&row.endAt>clinicNow()&&{needsContinuity:true})};
  });
}
export async function getWorkspace(actor:Actor,verified=false){
  verified ||= actor.verified===true;
  const stamp=await summary(actor);
  const [{rows:appointments,visitCursor,exerciseCursor},doctors,settings,notice]=await Promise.all([
    visits(actor),doctorsView(verified,actor.role==="DOCTOR"?actor.profileId:undefined),
    prisma.userSettings.findUnique({where:{userId:actor.userId}}),noticePage(actor)
  ]);
  const available=new Set(doctors.map(d=>d.id));
  if(verified && actor.role==="PATIENT"){
    const hidden=appointments.filter(a=>!available.has(a.doctorId)).map(a=>a.doctorId);
    if(hidden.length)(await prisma.doctor.findMany({where:{...eligibleDoctor(false),id:{in:hidden}},select:{id:true}})).forEach(d=>available.add(d.id));
  }
  const shared={...stamp,...notice,visitCursor,exerciseCursor,
    appointments:project(appointments,actor,available,verified),
    simulatedPayment:!verified||process.env.PAYMENT_PROVIDER==="sandbox"};
  if(actor.role==="DOCTOR"){
    return {
      ...shared,...await people(actor),
      profile: { ...doctors.find(({ id }) => id === actor.profileId), ...await prisma.doctor.findUniqueOrThrow({ where: { id: actor.profileId }, select: { bio: true } }) },

      preferences: { notificationsEnabled: settings?.notificationsEnabled ?? true, darkMode: settings?.darkMode ?? false },
    };
  }

  const [patient, slots, payments] = await Promise.all([
    prisma.patient.findUniqueOrThrow({ where: { id: actor.profileId }, include: { user: { select: { phone: true } }, medications: { orderBy: { id: "desc" }, select: { id: true, name: true, dosage: true,
      frequency: true, startDate: true, endDate: true, isActive: true, courseCompleted: true,
      doctor: { select: { fullName: true } } } } } }),
    verified?[]:getBookingSlots(actor.profileId),
    verified ? prisma.checkout.findMany({ where: { patientId: actor.profileId }, orderBy: { createdAt: "desc" }, take: 50,
      select: { amount: true, status: true, createdAt: true, startAt: true } }) : [],
  ]);
  const exerciseGroups = appointments.filter((row) => row.exercises.length).map((row) => ({
    appointmentId: row.id, patientId: row.patientId, exercises: row.exercises.map(exerciseView),
  }));
  const now = clinicNow();
  const next = appointments.filter(row => row.status === "CONFIRMED" && row.startAt > now)
    .sort((a, b) => +a.startAt - +b.startAt)[0];
  const [totalSessions,totalExercises,completedExercises]=await Promise.all([
    prisma.appointment.count({where:{patientId:actor.profileId,status:"COMPLETED"}}),
    prisma.exercise.count({where:{appointment:owner(actor)}}),
    prisma.exercise.count({where:{appointment:owner(actor),completed:true}})
  ]);
  const details = object(patient.profileDetails);
  const medical = object(details.medicalInfo);
  const medicalInfo = Object.fromEntries(["diagnosis","treatmentPlan","allergies","specialNotes"]
    .map(key => [key, typeof medical[key] === "string" ? medical[key] : ""]));
  const channels = notificationSettings.safeParse({ ...defaults, ...object(settings?.notificationSettings) });
  const display = displaySettings.safeParse(settings?.displaySettings);
  const relatedDoctorIds = new Set(appointments.map(({ doctorId }) => doctorId));
  return {
    ...shared, doctors, exerciseGroups,doctorCursor:doctors.length===30?doctors.at(-1)?.id:null,
    bookingSlots: slots,
    payments: payments.map(p => ({ amount: p.amount, status: p.status, date: date(p.startAt), time: p.startAt ? time(p.startAt) : "", createdAt: p.createdAt.toISOString() })),
    profile: {
      formData: {
        reportedMedications:typeof details.reportedMedications==="string"?details.reportedMedications:"",
        shareMedicationReport:details.shareMedicationReport===true,
        ...words(patient.fullName), email: patient.email ?? "", phone: details.contact ?? patient.user.phone, gender: patient.gender ?? "",
        birthDate: date(patient.birthDate), address: patient.address ?? "", occupation: details.occupation ?? "",
        education: details.education ?? "", emergencyContact: patient.emergencyContact ?? "",
        emergencyRelation: patient.emergencyRelation ?? "",
      },
      userStats: { upcomingAppointment: next ? date(next.startAt) : "—", joinDate: date(patient.joinDate), totalSessions,completedExercises,totalExercises },
      medicationHistory: patient.medications.map(m => ({
        id: m.id, name: m.name, dosage: m.dosage, frequency: m.frequency, prescribedBy: m.doctor.fullName,
        startDate: date(m.startDate), endDate: date(m.endDate),
        status: m.isActive ? "active" : m.courseCompleted ? "completed" : "stopped",
      })),
    medicalInfo: { ...medicalInfo, doctors: doctors.filter(({ id }) => relatedDoctorIds.has(id)).map(({ name }) => name).join("، "),
      medications: patient.medications.filter(({ isActive }) => isActive).map(({ name }) => name).join("، ") },
    },
    preferences: {
      notificationSettings: channels.success ? channels.data : defaults,
      displaySettings: display.success ? display.data : { darkMode: false, language: "fa", showReadNotifications: true },
    },
  };
}
