import { prisma } from "../src/config/prisma.js";
import { seedDatabase } from "./seed.js";

const options = process.argv.slice(2);
try {
  if (options.length > 1 || options.some((option) => !["--public", "--demo"].includes(option))) {
    throw new Error("Use --public or --demo.");
  }
  console.info("Seed synchronization:", await seedDatabase(options.includes("--demo")));
} catch (error) {
  console.error(error instanceof Error && !("code" in error)
    ? error.message
    : "Seed synchronization failed. The transaction was rolled back.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
