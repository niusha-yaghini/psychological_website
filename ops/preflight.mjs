import { readFileSync } from "node:fs";
import { validateRuntime } from "../backend/dist/config/runtime.js";

export function preflight(env) {
  validateRuntime(env);
  for (const [name,value] of Object.entries({
    NODE_ENV:"production", PORT:"5000", WORKER_MODE:"external", WORKER_METRICS_PORT:"5001",
    TRUST_LOOPBACK_PROXY:"true", SITE_TEMPLATE:"../frontend/dist/index.html",
  })) if(env[name]!==value) throw new Error("Invalid deployment setting "+name);
  const interval=Number(env.APPOINTMENT_FOLLOWUP_INTERVAL_MS??30000);
  if(!Number.isInteger(interval)||interval<1000||interval>60000) throw new Error("Invalid worker interval");
  if(!/^[a-f0-9]{64}$/i.test(env.EVIDENCE_KEY??"") || new Set(env.EVIDENCE_KEY).size < 2 ||
    new Set([env.EVIDENCE_KEY,env.OTP_SECRET,env.SMS_TOKEN,env.PAYMENT_TOKEN]).size!==4)
    throw new Error("Missing or reused deployment credential");
  if(new URL(env.FRONTEND_ORIGIN).hostname.endsWith(".example.org")) throw new Error("Replace sample origin");
  if(process.versions.node!==readFileSync(new URL("../.nvmrc",import.meta.url),"utf8").trim())
    throw new Error("Wrong Node version");
}
