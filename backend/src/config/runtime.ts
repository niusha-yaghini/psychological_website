import { z } from "zod";

const https = z.url({ protocol: /^https$/ }).refine(v => {
  const url = new URL(v);
  return /^https:\/\/[^\s\\]+$/.test(v) && !url.username && !url.password && !url.hash;
});
const credential = z.string().min(1).regex(/^\S+$/).refine(v => !/^(?:replace|changeme|example|placeholder)/i.test(v));
const origin = https.refine(value => new URL(value).origin === value);

export function localTrainingEnvironment(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV !== "development" ||
      env.OTP_PROVIDER !== "terminal" || env.PAYMENT_PROVIDER !== "sandbox" ||
      env.ENABLE_DEMO_API !== "false" || env.FRONTEND_ORIGIN !== "http://localhost:5173" ||
      !env.DATABASE_URL || !URL.canParse(env.DATABASE_URL)) return false;
  const db = new URL(env.DATABASE_URL);
  return db.protocol === "mysql:" && ["localhost", "127.0.0.1"].includes(db.hostname) &&
    db.pathname === "/rk_local";
}

export function localFixedOtp(env: NodeJS.ProcessEnv) {
  if (env.LOCAL_FIXED_OTP === "123456" && localTrainingEnvironment(env)) return env.LOCAL_FIXED_OTP;
}

export function validateRuntime(env: NodeJS.ProcessEnv) {
  if (!["development", "test", "production"].includes(env.NODE_ENV ?? "")) throw new Error("Set NODE_ENV");
  if (env.NODE_ENV !== "production") return;
  const config = z.object({
    TEST_DATABASE_URL: z.literal("").optional(),
    LOCAL_ADMIN_LOGIN: z.literal("").optional(),
    BOOKING_PAUSED: z.enum(["true","false"]).optional(),
    LOCAL_FIXED_OTP: z.literal("").optional(),
    FRONTEND_ORIGIN: origin,
    OTP_SECRET: credential.refine(v => v.length >= 32 && new Set(v).size > 1),
    OTP_PROVIDER: z.literal("https"), SMS_TOKEN: credential, SMS_URL: https,
    PAYMENT_PROVIDER: z.literal("https"), PAYMENT_URL: https, PAYMENT_TOKEN: credential,
    PAYMENT_REDIRECT_ORIGIN: origin,
    ENABLE_DEMO_API: z.literal("false").optional(), ENABLE_PRIMARY_DEMO_API: z.literal("false").optional(),
  }).safeParse(env);
  if (!config.success) {
    throw new Error("Invalid production configuration: " + config.error.issues.map(i => i.path[0]).join(", "));
  }
  if (!env.DATABASE_URL || !URL.canParse(env.DATABASE_URL)) throw new Error("Invalid production database configuration");
  const target = new URL(env.DATABASE_URL);
  if (target.protocol !== "mysql:" || !target.hostname || !credential.safeParse(decodeURIComponent(target.password)).success ||
      !/^[a-z0-9_-]+$/i.test(target.pathname.slice(1)) || !decodeURIComponent(target.username).trim() ||
      /(^|[_-])(demo|test|shadow|local)([_-]|$)/i.test(target.pathname.slice(1)) || decodeURIComponent(target.username).trim().toLowerCase() === "root") {
    throw new Error("Invalid production database configuration");
  }
}
