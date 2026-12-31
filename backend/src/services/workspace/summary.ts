import {prisma} from "../../config/prisma.js";
import {clinicNow,formatClinicDate} from "../../utils/clinicDates.js";
import type {Actor} from "./contract.js";

// Snapshot the revision before reading projections. A racing commit can only cause an extra refresh.
export async function summary(actor:Actor){
  const {userId,profileId,role}=actor;
  const scopes=[role[0]+":"+profileId,"U:"+userId,"directory","N:"+userId];
  const [rows,unread]=await Promise.all([
    prisma.panelRevision.findMany({where:{scope:{in:scopes}}}),
    prisma.notification.count({where:{userId,readAt:null}})
  ]);
  const versions=scopes.map(scope=>String(rows.find(row=>row.scope===scope)?.revision??0));
  const now=new Date();
  return {serverNow:now.toISOString(),noticeVersion:versions.pop(),unread,
    version:versions.join(".")+"."+formatClinicDate(clinicNow(now))};
}
