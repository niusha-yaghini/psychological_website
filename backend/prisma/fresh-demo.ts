import { spawnSync } from "node:child_process";
import { prisma } from "../src/config/prisma.js";
import { demoDatabaseEnabled } from "../src/config/demo.js";

try {
  if (!demoDatabaseEnabled({ allowPrimary: false }) || process.argv.slice(2).join(" ") !== "--confirm") {
    throw new Error("Set up a separate empty local _demo schema and rerun with --confirm. Existing schemas are never cleared.");
  }
  const [result] = await prisma.$queryRaw<{ tables: bigint }[]>`
    SELECT COUNT(*) AS tables FROM information_schema.tables WHERE table_schema = DATABASE()
  `;
  if (Number(result?.tables) !== 0) throw new Error("Choose a new empty schema. This command never changes an occupied schema.");
  await prisma.$disconnect();

  console.warn("Initializing the selected empty development schema. Existing schemas are retained.");
  const migration = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { stdio: "inherit" });
  if (migration.status !== 0) throw new Error("Migration failed before demo seed.");
  const seed = spawnSync(process.execPath, ["--import", "tsx", "prisma/run-seed.ts", "--demo"], { stdio: "inherit" });
  if (seed.status !== 0) throw new Error("Demo seed did not complete.");
} catch (error) {
  console.error(error instanceof Error && !("code" in error) ? error.message : "Fresh demo initialization failed.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
