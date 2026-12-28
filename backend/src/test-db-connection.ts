import { prisma } from "./config/prisma.js";
try {
  await prisma.$queryRaw`SELECT 1`;
  console.log("Database ready");
} catch {
  console.error("Database unavailable");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
