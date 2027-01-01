import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {readFileSync} from "node:fs";
import {parseEnv} from "node:util";
import {preflight} from "./preflight.mjs";
const token=()=>randomBytes(32).toString("hex");
const config={...parseEnv(readFileSync(new URL("runtime.env.example",import.meta.url),"utf8")),
  FRONTEND_ORIGIN:"https://clinic.invalid", DATABASE_URL:"mysql://app:"+token()+"@db.invalid/clinic",
  OTP_SECRET:token(), EVIDENCE_KEY:token(), SMS_URL:"https://sms.invalid/send", SMS_TOKEN:token(),
  PAYMENT_URL:"https://bank.invalid/process", PAYMENT_TOKEN:token(), PAYMENT_REDIRECT_ORIGIN:"https://bank.invalid"};
preflight(config);
for(const change of [{NODE_ENV:"development"},{WORKER_MODE:"embedded"},{APPOINTMENT_FOLLOWUP_INTERVAL_MS:"0"},
  {EVIDENCE_KEY:""},{OTP_SECRET:config.SMS_TOKEN},{FRONTEND_ORIGIN:"https://clinic.example.org"}])
  assert.throws(()=>preflight({...config,...change}));
console.info("PASS deployment preflight");
