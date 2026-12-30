const clinicClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

export function clinicWallTime(now = new Date()) {
  const clinicTime = Date.parse(clinicClock.format(now).replace(" ", "T") + "Z");
  return clinicTime + now.getUTCMilliseconds();
}

export function canCancelAppointment(appointment, role, now = new Date()) {
  return appointment.status === "confirmed" &&
    appointment.clinicStartMs - clinicWallTime(now) > (role === "patient" ? 86_400_000 : 0);
}

export function canCompleteAppointment(appointment, now = new Date()) {
  return appointment.status === "no-show" ||
    (appointment.status === "confirmed" && appointment.clinicEndMs <= clinicWallTime(now));
}

export function historicalDisposition(appointment) {
  if (appointment.status !== "cancelled") return null;
  if (appointment.legacyStatus === "NO_SHOW") return "no-show";
  if (appointment.legacyStatus === "PENDING") return "legacy-pending";
  return null;
}

export const historicalLabels = {
  "no-show": "برگزار نشد",
  "legacy-pending": "درخواست قدیمی تأییدنشده",
};
