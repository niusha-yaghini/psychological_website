import { createHmac } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { unavailable } from "../integrations/provider.js";
import { Failure } from "../middleware/errors.js";

const clock = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hourCycle: "h23",
  hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function limited(until: Date, reason: string) {
  const retry = new Date(Math.ceil(until.getTime() / 1000) * 1000);
  return new Failure(429, "LIMIT", `${reason} از ساعت ${clock.format(retry)} به وقت تهران دوباره تلاش کنید.`);
}

// Only mounted route patterns reach this function. Never persist an IP or user-supplied URL.
async function blockedUntil(address: string, operation: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw unavailable();
  const key = createHmac("sha256", secret).update("window\0" + operation + "\0" + address).digest("hex");
  const maximum = ["/otp","/recovery/start", "/admin/challenge","/admin/verify"].includes(operation) ? 10 : 40;
  return prisma.$transaction(async tx => {
    // The unique key serializes first requests and resets across all API processes.
    await tx.$executeRaw`INSERT INTO RequestWindow (digest, count, expiresAt)
      VALUES (${key}, 1, UTC_TIMESTAMP(3) + INTERVAL 10 MINUTE)
      ON DUPLICATE KEY UPDATE
        count = IF(expiresAt <= UTC_TIMESTAMP(3), 1, LEAST(count + 1, ${maximum + 1})),
        expiresAt = IF(expiresAt <= UTC_TIMESTAMP(3), UTC_TIMESTAMP(3) + INTERVAL 10 MINUTE, expiresAt)`;
    const row = await tx.requestWindow.findUniqueOrThrow({ where: { digest: key } });
    return row.count > maximum ? row.expiresAt : null;
  });
}

export async function acceptRequest(address: string, operation: string) {
  return (await blockedUntil(address, operation)) === null;
}

export async function enforceRequestLimit(address: string, operation: string) {
  const until = await blockedUntil(address, operation);
  if (until) throw limited(until, "تعداد درخواست‌ها بیش از حد مجاز است.");
}

