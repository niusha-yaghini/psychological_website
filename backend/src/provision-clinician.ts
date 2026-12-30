import { readFile } from "node:fs/promises";
import { prisma } from "./config/prisma.js";
import { provisionClinician } from "./services/provision.service.js";

try {
  const [schema, file, confirmation] = process.argv.slice(2);
  const target = new URL(process.env.DATABASE_URL ?? "");
  if (!schema || schema !== target.hostname + ":" + (target.port || "3306") + target.pathname ||
      !file || confirmation !== "--confirmed-by-operator") {
    throw new Error("Target or review confirmation missing");
  }
  await provisionClinician(JSON.parse(await readFile(file, "utf8")));
  console.info("Clinician created. Configure working hours after OTP login.");
} catch {
  console.error("Provisioning failed. Check reviewed input, target, duplicate phone and database access.");
  process.exitCode = 1;
} finally { await prisma.$disconnect(); }
