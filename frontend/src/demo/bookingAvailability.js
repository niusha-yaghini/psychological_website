export function slotsForClinician(slots, doctorId) {
  return slots.filter(slot => slot.doctorId === doctorId && slot.status === "confirmed");
}

export function isBookingSlotOccupied(slots, day, start, toEnglishDigits, timeToMinutes) {
  const normalizedDay = toEnglishDigits(day);
  const slotStart = timeToMinutes(start);
  return slots.some(row => {
    if (row.status !== "confirmed" || toEnglishDigits(row.date) !== normalizedDay) return false;
    const [startAt, endAt] = row.time.split(" - ").map(timeToMinutes);
    return slotStart < endAt && slotStart + 60 > startAt;
  });
}

export function bookingFailureMessage(code) {
  if (code === "PATIENT_APPOINTMENT_OVERLAP") {
    return "امکان رزرو این ساعت وجود ندارد. شما در این بازه زمانی با پزشک دیگری نوبت رزرو کرده‌اید.";
  }
  if (code === "CLINICIAN_APPOINTMENT_OVERLAP") {
    return "این بازه زمانی برای پزشک انتخاب‌شده رزرو شده است.";
  }
  return "ثبت نوبت امکان‌پذیر نیست. دوباره تلاش کنید.";
}
