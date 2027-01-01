import {z} from "zod";
import {prisma} from "../../config/prisma.js";
import {Failure} from "../../middleware/errors.js";
import {Prisma} from "../../generated/prisma/client.js";
import {formatClinicDate,formatClinicTime} from "../../utils/clinicDates.js";
import type {Actor} from "./contract.js";

const date=z.iso.date();
const input=z.discriminatedUnion("section",[
  z.strictObject({section:z.literal("calendar"),from:date}),
  z.strictObject({section:z.literal("financial"),from:date.optional(),end:date.optional(),
    payment:z.enum(["all","paid","unpaid"]),before:z.strictObject({start:z.int(),id:z.int().positive()}).optional()})
]);

type Item={id:number;startAt:Date;endAt:Date;status:string;legacyStatus:string|null;
  patient:string;type:string;isOnline:number|boolean;amount:number|null};
type Bucket={day:Date;state:string;count:bigint;paid:bigint;revenue:bigint};

function item(row:Item){
  return {id:row.id,patient:row.patient,date:formatClinicDate(row.startAt),type:row.type,
    startTime:formatClinicTime(row.startAt),endTime:formatClinicTime(row.endAt),
    clinicStartMs:+row.startAt,clinicEndMs:+row.endAt,status:row.status.toLowerCase().replace("_","-"),
    legacyStatus:row.legacyStatus,isOnline:Boolean(row.isOnline),isPaid:row.amount!=null,
    paidAmount:row.amount==null?null:Number(row.amount),paymentLocked:true};
}

// Never infer period totals from a cursor page. Group by Tehran civil day in MySQL.
export async function report(actor:Actor,body:unknown){
  if(actor.role!=="DOCTOR"||actor.limited)throw new Failure(403,"FORBIDDEN","دسترسی مجاز نیست.");
  const d=input.parse(body);
  const from=d.from?new Date(d.from):null;
  const end=d.section==="calendar"?new Date(+from!+7*86400000):d.end?new Date(d.end):null;
  if(end&&from&&end<=from)throw new Failure(400,"INVALID_INPUT","بازهٔ زمانی نامعتبر است.");
  const scope=Prisma.sql`a.doctorId=${actor.profileId}
    ${from?Prisma.sql`AND a.startAt>=${from}`:Prisma.empty}
    ${end?Prisma.sql`AND a.startAt<${end}`:Prisma.empty}`;
  const fields=Prisma.sql`a.id,a.startAt,a.endAt,a.status,a.legacyStatus,a.isOnline,a.type,p.fullName AS patient`;
  if(d.section==="calendar"){
    const rows=await prisma.$queryRaw<Item[]>`SELECT ${fields},NULL AS amount
      FROM Appointment a JOIN Patient p ON p.id=a.patientId WHERE ${scope}
      ORDER BY a.startAt,a.id`;
    return {items:rows.map(item)};
  }
  const lastPayment=Prisma.sql`LEFT JOIN \`Transaction\` t ON t.id=(
    SELECT tx.id FROM \`Transaction\` tx WHERE tx.appointmentId=a.id ORDER BY tx.id DESC LIMIT 1
  ) AND t.status='PAID'`;
  const filter=d.payment==="all"?Prisma.empty:d.payment==="paid"?Prisma.sql`AND t.id IS NOT NULL`:Prisma.sql`AND t.id IS NULL`;
  const cursor=d.before?Prisma.sql`AND (a.startAt<${new Date(d.before.start)}
    OR (a.startAt=${new Date(d.before.start)} AND a.id<${d.before.id}))`:Prisma.empty;
  const [rows,buckets]=await prisma.$transaction([
    prisma.$queryRaw<Item[]>`SELECT ${fields},t.amount FROM Appointment a JOIN Patient p ON p.id=a.patientId
      ${lastPayment} WHERE ${scope} AND a.status='COMPLETED' ${filter} ${cursor}
      ORDER BY a.startAt DESC,a.id DESC LIMIT 41`,
    prisma.$queryRaw<Bucket[]>`SELECT DATE(a.startAt) AS day,a.status AS state,COUNT(*) AS count,
      COUNT(t.id) AS paid,COALESCE(SUM(t.amount),0) AS revenue FROM Appointment a ${lastPayment}
      WHERE ${scope} GROUP BY DATE(a.startAt),a.status ORDER BY day`
  ],{isolationLevel:"RepeatableRead"});
  const stats={completed:0,noShow:0,cancelled:0,pending:0,totalRevenue:0,paid:0};
  const days=[];
  for(const b of buckets){
    if(b.state==="COMPLETED"){
      stats.completed+=Number(b.count);
      stats.paid+=Number(b.paid);
      stats.totalRevenue+=Number(b.revenue);
      if(Number(b.paid))days.push({clinicStartMs:+b.day,paidAmount:Number(b.revenue),isPaid:true});
    }else if(b.state==="CANCELLED")stats.cancelled+=Number(b.count);
    else stats.pending+=Number(b.count);
  }
  return {stats,days,items:rows.slice(0,40).map(item),next:rows.length>40?{id:rows[39]!.id,start:+rows[39]!.startAt}:null};
}
