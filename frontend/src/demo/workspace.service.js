import { apiRequest } from "../services/api";

export async function fetchBookingSlots(phone, signal) {
  const { data } = await apiRequest("/dev-auth/availability", {
    headers: { "X-Demo-Phone": phone }, signal,
  });
  if (!Array.isArray(data)) throw new Error("Invalid booking availability.");
  return data;
}

export async function loginDemo(phone) {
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

export async function fetchWorkspace(phone, commands) {
  const { data } = await apiRequest("/dev-auth/workspace", {
    headers: { "X-Demo-Phone": phone },
    ...(commands && { method: "PATCH", body: JSON.stringify(commands) }),
  });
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
