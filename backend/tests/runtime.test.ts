import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { localFixedOtp, validateRuntime } from "../src/config/runtime.js";

test("fixed OTP is opt-in and limited to the local clinic", () => {
  const env = { NODE_ENV: "development", LOCAL_FIXED_OTP: "123456", OTP_PROVIDER: "terminal",
    ENABLE_DEMO_API: "false", PAYMENT_PROVIDER: "sandbox", FRONTEND_ORIGIN: "http://localhost:5173",
    DATABASE_URL: "mysql://127.0.0.1:33847/rk_local" };
  assert.equal(localFixedOtp(env), "123456");
  for (const change of [{ LOCAL_FIXED_OTP: "" }, { NODE_ENV: "production" }, { OTP_PROVIDER: "https" },
    { DATABASE_URL: "mysql://db.invalid/rk_local" }, { DATABASE_URL: "mysql://localhost/primary" },
    { ENABLE_DEMO_API: "true" }, { PAYMENT_PROVIDER: "https" }, { FRONTEND_ORIGIN: "https://clinic.invalid" }]) {
    assert.equal(localFixedOtp({ ...env, ...change }), undefined);
  }
});

test("production startup rejects unsafe mode and incomplete external configuration", () => {
  const example = {
    NODE_ENV: "production", FRONTEND_ORIGIN: "https://clinic.invalid", OTP_SECRET: randomBytes(32).toString("hex"),
    DATABASE_URL: "mysql://app:" + randomBytes(16).toString("hex") + "@db.invalid/ravan",
    OTP_PROVIDER: "https", SMS_URL: "https://sms.invalid", SMS_TOKEN: randomBytes(16).toString("hex"),
    PAYMENT_PROVIDER: "https", PAYMENT_URL: "https://payment.invalid", PAYMENT_TOKEN: randomBytes(16).toString("hex"),
    PAYMENT_REDIRECT_ORIGIN: "https://bank.invalid",
  };
  validateRuntime(example);
  assert.throws(() => validateRuntime({ ...example, LOCAL_FIXED_OTP: "123456" }));
  for (const change of [{ TEST_DATABASE_URL:"test" }, { LOCAL_ADMIN_LOGIN:"yes" }, { BOOKING_PAUSED:"1" },
    { OTP_PROVIDER: "terminal" }, { OTP_SECRET: "" }, { FRONTEND_ORIGIN: "http://localhost:5173" },
    { DATABASE_URL: example.DATABASE_URL.replace("app:", "%72oot:") },
    { DATABASE_URL: example.DATABASE_URL.replace("app:", ":") },
    { DATABASE_URL: example.DATABASE_URL.replace("ravan", "test") },
    { SMS_TOKEN: "REPLACE" }, { PAYMENT_URL: "https://user@bank.invalid" },
    { ENABLE_DEMO_API: "true" }, { PAYMENT_PROVIDER: "sandbox" }, { PAYMENT_URL: "" }, { DATABASE_URL: example.DATABASE_URL + "_demo" }]) {
    assert.throws(() => validateRuntime({ ...example, ...change }));
  }
});

test("unavailable isolated database produces controlled HTTP errors", async () => {
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: "mysql://probe@127.0.0.1:1/rk_test",
    FRONTEND_ORIGIN: "http://localhost:5173", ENABLE_DEMO_API: "false" });
  const { default: app } = await import("../src/app.js");
  const { once } = await import("node:events");
  const { prisma } = await import("../src/config/prisma.js");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = "http://127.0.0.1:" + address.port;
    assert.equal((await fetch(url + "/health")).status, 200);
    assert.equal((await fetch(url + "/ready")).status, 503);
    await Promise.all(["/health/db", "/api/landing", "/api/onboarding"].map(async path => {
      const result = await fetch(url + path);
      assert.equal(result.status, 500);
      const body = await result.json();
      assert.equal(body.success, false);
      assert.doesNotMatch(JSON.stringify(body), /DATABASE_URL|prisma|stack|probe@/i);
    }));
  } finally { server.close(); await prisma.$disconnect(); }
});

test("SMS bridge requires an accepted receipt, no terminal adapter in production", async t => {
  const { delivery } = await import("../src/utils/otp.js");
  process.env.NODE_ENV = "production";
  process.env.OTP_PROVIDER = "terminal";
  await assert.rejects(delivery.send("9000000000", "000000"));
  process.env.OTP_PROVIDER = "https";
  process.env.SMS_URL = "https://sms.invalid/send";
  process.env.SMS_TOKEN = randomBytes(16).toString("hex");
  let accepted = false;
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, process.env.SMS_URL);
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(String(options.body)), { to: "+989000000000", code: "000000" });
    return Response.json({ accepted });
  });
  await assert.rejects(delivery.send("9000000000", "000000"));
  accepted = true;
  await delivery.send("9000000000", "000000");
});
