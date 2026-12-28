import test from "node:test";
import assert from "node:assert/strict";
import { apiRequest } from "../src/services/api.js";
import { clinicWallTime, canCancelAppointment, canCompleteAppointment } from "../src/demo/appointmentLifecycle.js";
import { notificationCommands, patientCommands } from "../src/demo/workspaceCommands.js";

test("API includes credentials and handles non-JSON, null, network and structured errors", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  await apiRequest("/landing");
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/landing");
  assert.equal(options.credentials, "include");
  assert.ok(options.signal);
  for (const response of [Response.json(null), new Response("<html>"), Response.json({}), Response.json([])]) {
    request.mock.mockImplementationOnce(async () => response);
    await assert.rejects(apiRequest("/landing"), /[آ-ی]/);
  }
  request.mock.mockImplementationOnce(async () => { throw new Error("offline"); });
  await assert.rejects(apiRequest("/landing"), /ارتباط/);
  request.mock.mockImplementationOnce(async () => Response.json({ success: false, code: "SESSION" }, { status: 401 }));
  await assert.rejects(apiRequest("/auth/session"), { status: 401, code: "SESSION" });
});

test("Tehran midnight and exact cancellation and completion boundaries", () => {
  const now = new Date("2026-12-28T20:30:00.000Z");
  const wall = clinicWallTime(now);
  assert.equal(new Date(wall).toISOString(), "2026-12-29T00:00:00.000Z");
  const row = { status: "confirmed", clinicStartMs: wall + 86400000 };
  assert.equal(canCancelAppointment(row, "patient", now), false);
  assert.equal(canCancelAppointment({ ...row, clinicStartMs: row.clinicStartMs + 1 }, "patient", now), true);
  assert.equal(canCompleteAppointment({ ...row, clinicEndMs: wall }, now), true);
});

test("large notification batches stay within the workspace command limit", () => {
  const rows = Array.from({ length: 101 }, (_, i) => ({ id: i + 1, isRead: false }));
  assert.deepEqual(notificationCommands(rows, rows.map(row => ({ ...row, isRead: true }))),
    [{ kind: "notifications-read", row: { through: 101 } }]);
});

test("medication state updates use the persisted id and a narrow command", () => {
  const patient = { id: 12, medications: [{ id: 8, name: "example", status: "active" }] };
  const stopped = { ...patient, medications: [{ ...patient.medications[0], status:"stopped" }] };
  assert.deepEqual(patientCommands([patient], [stopped]),
    [{ kind:"medication-status", row: { id:8, patientId:12, status:"stopped" } }]);
});

test("temporary holds and full-day closures block only the owning calendar", async () => {
  const { slotsForClinician, isBookingSlotOccupied } = await import("../src/demo/bookingAvailability.js");
  const rows = [
    {doctorId: 5, date: "1405/03/04", time: "10:00 - 11:00",status: "held"},
    {doctorId: 5, date: "1405/03/05", time: "00:00 - 24:00",status: "closed"},
  ];
  const hit = (doctor, day, time) => isBookingSlotOccupied(slotsForClinician(rows, doctor), day, time, s=>s, s=>Number(s.slice(0,2))*60);
  assert.ok(hit(5,"1405/03/04","10:00"));
  assert.ok(!hit(5,"1405/03/04","11:00"));
  assert.ok(hit(5,"1405/03/05","21:00"));
  assert.ok(!hit(6,"1405/03/05","21:00"));
});
