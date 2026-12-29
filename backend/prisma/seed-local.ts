import { prisma } from "../src/config/prisma.js";
import { seedLocalClinic } from "./local-clinic.js";

try {
  if (process.argv[2] !== "--confirm") throw new Error("Run npm run db:seed:local -- --confirm");
  console.info(await seedLocalClinic());
} finally {
  await prisma.$disconnect();
}
