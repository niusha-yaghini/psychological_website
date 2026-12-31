import { receiptPath } from "../services/visits";
import { demo, protectedRequest } from "../services/auth.service";
import { sampleRequest } from "../demo/transport";
import { syncServerTime,clinicWallTime } from "../demo/appointmentLifecycle";

export async function fetchBookingSlots(account,signal,doctor,week){
  if(demo)return (await sampleRequest(account,"availability",{signal})).data;
  const params=new URLSearchParams({doctor,week,service:"individual"});
  const {data}=await protectedRequest(account,"availability?"+params,{signal});
  syncServerTime(data.serverNow);
  if(!Array.isArray(data.availability))throw new Error("زمان‌های قابل رزرو در دسترس نیست.");
  return data;
}

export async function refreshWorkspace(account,current){
  if(!current||demo)return fetchWorkspace(account);
  const {data}=await protectedRequest(account,"workspace/summary");
  const prior=clinicWallTime(new Date(current.projectedAt??current.serverNow));
  const now=clinicWallTime(new Date(syncServerTime(data.serverNow)));
  if(data.version!==current.version || current.appointments.some(row=>row.status==="confirmed" &&
    [row.clinicStartMs,row.clinicEndMs].some(at=>at>prior && at<=now)))return fetchWorkspace(account);
  if(data.noticeVersion!==current.noticeVersion)return {...current,...(await protectedRequest(account,"workspace/notices")).data};
  return current;
}

export async function submitBooking(account, row) {
  if (demo) {
    await fetchWorkspace(account, [{ kind: "booking", row: { ...row, demoPayment: "success" } }]);
    return "PAID";
  }
  const { data } = await protectedRequest(account, "checkout", {
    method: "POST", body: JSON.stringify({ ...row, expectedAmount: row.expectedAmount ?? row.price }),
  }).catch(error => {
    if (error.cause || error.status >= 500 || error.status === 402 || error.code?.startsWith("CHECKOUT")) {
      window.location.assign(receiptPath(row.requestId));
    }
    throw error;
  });
  if (data.status !== "PAID") window.location.assign(data.redirect || receiptPath(row.requestId));
  return data.status;
}

export async function fetchWorkspace(account, commands, current) {
  if (!demo && commands?.[0]?.kind === "booking") {
    if (await submitBooking(account, commands[0].row) !== "PAID") {
      throw new Error("پرداخت در انتظار تأیید است.");
    }
    try { return await fetchWorkspace(account); }
    catch (error) {
      window.location.assign(receiptPath(commands[0].row.requestId));
      throw error;
    }
  }
  const write = commands ? { method: "PATCH", body: JSON.stringify(commands) } : {};
  const {data}=demo?await sampleRequest(account,"workspace",write):
    await protectedRequest(account,"workspace",{...write,...(commands&&{headers:{"Idempotency-Key":crypto.randomUUID()}})});
  if(data?.serverNow)syncServerTime(data.serverNow);
  if(current && !data?.appointments && Array.isArray(data?.notifications))return {...current,...data};
  if (!data || !Array.isArray(data.appointments) || !Array.isArray(data.notifications) ||
      !data.profile || !data.preferences) {
    throw new Error("داده‌های پنل نامعتبر است.");
  }
  return {
    ...data,projectedAt:data.serverNow,
    appointments: data.appointments.map((appointment) =>
      appointment.status === "no_show" ? { ...appointment, status: "no-show" } : appointment,
    ),
  };
}
