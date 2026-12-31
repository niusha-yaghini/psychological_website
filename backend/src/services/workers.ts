import { startAppointmentFollowups } from "./appointmentFollowups.service.js";
import { startMaintenance } from "./maintenance.js";
import { demoDatabaseEnabled } from "../config/demo.js";

export function workerConfig() {
  const interval=Number(process.env.APPOINTMENT_FOLLOWUP_INTERVAL_MS ?? 30000);
  const mode=process.env.WORKER_MODE ?? "embedded";
  if(!["embedded","external"].includes(mode)||!Number.isSafeInteger(interval)||interval<0||interval>2147483647)
    throw new Error("Invalid worker configuration");
  return {interval,embedded:mode==="embedded"};
}
export function startWorkers(interval:number){
  const followups=startAppointmentFollowups(interval);
  const maintenance=demoDatabaseEnabled()?undefined:startMaintenance();
  return ()=>Promise.all([followups(),maintenance?.()]);
}
