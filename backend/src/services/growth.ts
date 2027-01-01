import {prisma} from "../config/prisma.js";
import {eligibleDoctor} from "./professional.js";
import {getPublicDoctor} from "./publicDoctor.service.js";
import {Failure} from "../middleware/errors.js";

// Offline operator report. No row-level output or patient identifiers leave this process.
export async function pilotWeek(start:Date, now=new Date()){
  const day=86400000;
  const end=new Date(+start+7*day);
  if(!Number.isFinite(+start)||end>now)throw new Error("Choose a finished week");
  const createdAt={gte:start,lt:end};
  const doctors=await prisma.doctor.findMany({where:eligibleDoctor(),select:{id:true},take:501});
  if(doctors.length>500)throw new Error("Pilot limit exceeded");
  let active=0,slots=0;
  for(const {id} of doctors){
    try{
      const doctor=await getPublicDoctor(String(id));
      const count=doctor.availability.reduce((sum,d)=>sum+d.times.length,0);
      if(count)active++;
      slots+=count;
    }catch(error){if(!(error instanceof Failure && error.status===404))throw error;}
  }
  const paid={createdAt,status:"PAID"};
  const orders=await prisma.checkout.count({where:paid});
  const channels=await prisma.checkout.groupBy({by:["origin"],where:paid,_count:true});
  const reasons=await prisma.checkout.groupBy({by:["exitReason"],where:{...paid,exitReason:{not:null}},_count:true});
  const preferences=await prisma.panelGrant.groupBy({by:["preference"],where:{version:1,preference:{not:null},doctor:eligibleDoctor(false)},_count:true});
  const [conversion]=await prisma.$queryRaw<{starts:bigint;completed:bigint}[]>`
    SELECT COUNT(*) AS starts, COUNT(CASE WHEN EXISTS (
      SELECT 1 FROM Checkout o JOIN \`Transaction\` t ON t.bookingKey=o.id
      JOIN Appointment a ON a.id=t.appointmentId
      WHERE o.patientId=c.patientId AND o.status='PAID' AND t.status='PAID' AND a.status='COMPLETED'
    ) THEN 1 END) AS completed
    FROM Checkout c WHERE c.createdAt>=${start} AND c.createdAt<${end}
      AND NOT EXISTS (SELECT 1 FROM Checkout p WHERE p.patientId=c.patientId
      AND (p.createdAt<c.createdAt OR (p.createdAt=c.createdAt AND p.id<c.id)))`;
  // First paid reservation per pair. A return is a distinct non-cancelled reservation, not another login.
  const [retention]=await prisma.$queryRaw<{eligible:bigint;returned:bigint}[]>`
    SELECT COUNT(*) AS eligible, COUNT(CASE WHEN EXISTS (
      SELECT 1 FROM Appointment b JOIN \`Transaction\` t2 ON t2.appointmentId=b.id
      WHERE b.doctorId=a.doctorId AND b.patientId=a.patientId AND b.id<>a.id
        AND b.createdAt>a.createdAt AND b.createdAt<=DATE_ADD(a.createdAt,INTERVAL 30 DAY)
        AND b.status<>'CANCELLED' AND t2.status='PAID' AND t2.bookingKey IS NOT NULL
    ) THEN 1 END) AS returned
    FROM Appointment a WHERE a.createdAt>=${start} AND a.createdAt<${end}
      AND a.createdAt<=${new Date(+now-30*day)}
      AND EXISTS (SELECT 1 FROM \`Transaction\` t WHERE t.appointmentId=a.id AND t.status='PAID' AND t.bookingKey IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM Appointment p WHERE p.patientId=a.patientId AND p.doctorId=a.doctorId
        AND (p.createdAt<a.createdAt OR (p.createdAt=a.createdAt AND p.id<a.id)))`;
  const [support]=await prisma.$queryRaw<{casesTotal:bigint;complaints:bigint;answered:bigint;minutes:number|null}[]>`
    SELECT COUNT(*) AS casesTotal,COUNT(CASE WHEN category='COMPLAINT' THEN 1 END) AS complaints,
      COUNT(firstReply) AS answered,AVG(TIMESTAMPDIFF(SECOND,createdAt,firstReply))/60 AS minutes
    FROM (SELECT s.category,s.createdAt,
      COALESCE((SELECT MIN(m.createdAt) FROM CaseMessage m WHERE m.caseId=s.id AND m.staff=1),s.resolvedAt) AS firstReply
      FROM SupportCase s WHERE s.visible=1 AND s.createdAt>=${start} AND s.createdAt<${end}) supportRows`;
  return {start,end,asOf:now,listed:doctors.length,active,slots,orders,
    starts:Number(conversion!.starts),completed:Number(conversion!.completed),
    eligible:Number(retention!.eligible),returned:Number(retention!.returned),
    complaints:Number(support!.complaints),cases:Number(support!.casesTotal),answered:Number(support!.answered),
    responseMinutes:support!.minutes==null?null:Math.round(Number(support!.minutes)),
    channels:Object.fromEntries(channels.map(x=>[x.origin??"UNKNOWN",x._count])),
    reasons:Object.fromEntries(reasons.map(x=>[x.exitReason!,x._count])),
    preferences:Object.fromEntries(preferences.map(x=>[x.preference!,x._count]))};
}
