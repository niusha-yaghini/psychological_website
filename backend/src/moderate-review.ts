import { prisma } from "./config/prisma.js";
import { moderateReview } from "./services/reviews.service.js";

try {
  const [schema, id, status, operator, confirm] = process.argv.slice(2);
  const target = new URL(process.env.DATABASE_URL ?? "");
  if (schema !== target.hostname + ":" + (target.port || "3306") + target.pathname ||
      !/^\d+$/.test(id ?? "") || confirm !== "--confirmed-by-operator") throw new Error();
  await moderateReview({ reviewId: Number(id), status, operator });
  console.info("Decision saved. Comment remains private.");
} catch {
  console.error("Check target, operator, decision and pending review ID.");
  process.exitCode = 1;
} finally { await prisma.$disconnect(); }

