import assert from "node:assert/strict";
import test from "node:test";
import { bookingFailureMessage, isBookingSlotOccupied, slotsForClinician } from "../src/demo/bookingAvailability.js";
import { clearDemoSelection, readDemoSelection, saveDemoSelection } from "../src/demo/demoSession.js";

test("localized confirmed intervals block partial overlap and allow adjacency or cancellation", () => {
  const digits = value => value.replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const minutes = value => digits(value).split(":").reduce((hours, minute) => Number(hours) * 60 + Number(minute));
  const row = { date: "۱۴۰۵/۰۹/۰۳", time: "۱۱:۳۰ - ۱۲:۳۰", status: "confirmed" };
  const occupied = (start, slot = row) => isBookingSlotOccupied([slot], "1405/09/03", start, digits, minutes);
  assert.equal(occupied("11:00"), true);
  assert.equal(occupied("12:00"), true);
  assert.equal(occupied("12:30"), false);
  assert.equal(occupied("11:00", { ...row, status: "cancelled" }), false);
  assert.equal(occupied("11:00", { ...row, status: "completed" }), false);
});

test("overlap codes produce distinct Persian booking feedback", () => {
  assert.equal(bookingFailureMessage("PATIENT_APPOINTMENT_OVERLAP"), "امکان رزرو این ساعت وجود ندارد. شما در این بازه زمانی با پزشک دیگری نوبت رزرو کرده‌اید.");
  assert.notEqual(bookingFailureMessage("CLINICIAN_APPOINTMENT_OVERLAP"), bookingFailureMessage("PATIENT_APPOINTMENT_OVERLAP"));
});

test("own bookings disable only the booked clinician's time and cancellation releases it", () => {
  const booking = { doctorId: 1, ownBooking: true, status: "confirmed", date: "1405/09/03", time: "12:00 - 13:00" };
  const minutes = value => value.split(":").reduce((hours, minute) => Number(hours) * 60 + Number(minute));
  const occupied = (doctorId, start, slot = booking) =>
    isBookingSlotOccupied(slotsForClinician([slot], doctorId), booking.date, start, value => value, minutes);
  assert.equal(occupied(1, "12:00"), true);
  assert.equal(occupied(2, "12:00"), false);
  assert.equal(occupied(1, "13:00"), false);
  assert.equal(occupied(1, "12:00", { ...booking, status: "cancelled" }), false);
  assert.equal(occupied(2, "12:00", { ...booking, status: "cancelled" }), false);
});

test("only the selector survives reload until expiry or logout", () => {
  const items = new Map();
  const storage = { setItem: (k, v) => items.set(k, v), getItem: k => items.get(k), removeItem: k => items.delete(k) };
  for (const phone of ["9123456789", "9012345678"]) {
    saveDemoSelection(storage, phone, 1);
    assert.equal(readDemoSelection(storage, 2), phone);
    assert.deepEqual(Object.keys(JSON.parse([...items.values()][0])), ["phone", "expiresAt"]);
    clearDemoSelection(storage);
    assert.equal(readDemoSelection(storage, 3), null);
    saveDemoSelection(storage, phone, 1);
    assert.equal(readDemoSelection(storage, 1 + 8 * 60 * 60 * 1000), null);
  }
});
