import assert from "node:assert/strict";
import test from "node:test";
import { submitAppointmentStatus } from "../src/demo/workspaceCommands.js";

const snapshot = status => ({ appointments: [{ id: 1, status }] });
const intent = (expectedStatus, status) => ({ appointmentId: 1, expectedStatus, status });
const unexpected = async () => assert.fail("Unexpected network request");

test("only the tab whose PATCH is accepted reports a successful mutation", async () => {
  let server = snapshot("confirmed");
  const initial = server;
  let writes = 0;
  const write = async () => {
    writes++;
    if (server.appointments[0].status !== "confirmed") throw new Error("Stale");
    server = snapshot("completed");
    return server;
  };
  const submit = rows => submitAppointmentStatus(rows, intent("confirmed", "completed"), write, async () => server);
  assert.deepEqual(await submit(initial.appointments), { outcome: "applied", snapshot: server });
  assert.deepEqual(await submit(initial.appointments), { outcome: "already-applied", snapshot: server });
  assert.deepEqual(await submit(server.appointments), { outcome: "already-applied" });
  assert.equal(writes, 2);
});

test("stale no-show resolution and new terminal actions send no PATCH", async () => {
  for (const expected of ["no-show", "completed"]) {
    assert.deepEqual(await submitAppointmentStatus(snapshot("completed").appointments,
      intent(expected, "cancelled"), unexpected, unexpected), { outcome: "conflict" });
  }
  const latest = snapshot("completed");
  assert.deepEqual(await submitAppointmentStatus(snapshot("no-show").appointments, intent("no-show", "cancelled"),
    async () => { throw new Error("Stale"); }, async () => latest), { outcome: "conflict", snapshot: latest });
});

test("a no-show resolution uses the explicit operation and genuine failures preserve the snapshot", async () => {
  const initial = snapshot("no-show");
  const result = await submitAppointmentStatus(initial.appointments, intent("no-show", "cancelled"),
    async commands => {
      assert.equal(commands[0].kind, "resolve-no-show");
      throw new Error("Offline");
    }, async () => initial);
  assert.deepEqual(result, { outcome: "failed" });
  assert.deepEqual(initial, snapshot("no-show"));
});
