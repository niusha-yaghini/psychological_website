import { receiptPath } from "../services/visits";
import { demo, protectedRequest } from "../services/auth.service";
import { apiRequest } from "../services/api";

export async function fetchBookingSlots(phone, signal) {
  const { data } = demo ? await apiRequest("/dev-auth/availability", {
    headers: { "X-Demo-Phone": phone }, signal,
  }) : await protectedRequest(phone, "availability", { signal });
  if (!Array.isArray(data)) throw new Error("Invalid booking availability.");
  return data;
}

export async function loginDemo(phone) {
  if (!import.meta.env.DEV) throw new Error("ورود مجاز نیست.");
  const { data } = await apiRequest("/dev-auth/login", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
  if (!data || !["PATIENT", "DOCTOR"].includes(data.role) ||
      !Number.isInteger(data.userId) || !Number.isInteger(data.profileId)) {
    throw new Error("پاسخ ورود نمایشی نامعتبر است.");
  }
  return data;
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

export async function fetchWorkspace(phone, commands) {
  if (!demo && commands?.[0]?.kind === "booking") {
    if (await submitBooking(phone, commands[0].row) !== "PAID") {
      throw new Error("پرداخت در انتظار تأیید است.");
    }
    try { return await fetchWorkspace(phone); }
    catch (error) {
      window.location.assign(receiptPath(commands[0].row.requestId));
      throw error;
    }
  }
  const write = commands ? { method: "PATCH", body: JSON.stringify(commands) } : {};
  const { data } = demo ? await apiRequest("/dev-auth/workspace", {
    headers: { "X-Demo-Phone": phone },
    ...write,
  }) : await protectedRequest(phone, "workspace", write);
  if (!data || !Array.isArray(data.appointments) || !Array.isArray(data.notifications) ||
      !data.profile || !data.preferences) {
    throw new Error("داده‌های پنل نامعتبر است.");
  }
  return {
    ...data,
    appointments: data.appointments.map((appointment) =>
      appointment.status === "no_show" ? { ...appointment, status: "no-show" } : appointment,
    ),
  };
}
