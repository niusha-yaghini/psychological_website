import { createHmac } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { unavailable } from "../integrations/provider.js";

// Only mounted route patterns reach this function. Never persist an IP or user-supplied URL.
export async function acceptRequest(address: string, operation: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw unavailable();
  const key = createHmac("sha256", secret).update("window\0" + operation + "\0" + address).digest("hex");
  const maximum = ["/otp", "/admin/challenge","/admin/verify"].includes(operation) ? 10 : 40;
  return prisma.$transaction(async tx => {
    // The unique key serializes first requests and resets across all API processes.
    await tx.$executeRaw`INSERT INTO RequestWindow (digest, count, expiresAt)
      VALUES (${key}, 1, UTC_TIMESTAMP(3) + INTERVAL 10 MINUTE)
      ON DUPLICATE KEY UPDATE
        count = IF(expiresAt <= UTC_TIMESTAMP(3), 1, LEAST(count + 1, ${maximum + 1})),
        expiresAt = IF(expiresAt <= UTC_TIMESTAMP(3), UTC_TIMESTAMP(3) + INTERVAL 10 MINUTE, expiresAt)`;
    const row = await tx.requestWindow.findUniqueOrThrow({ where: { digest: key } });
    return row.count <= maximum;
  });
}

