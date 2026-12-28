import { checkSchema } from "./services/readiness.js";
import { validateRuntime } from "./config/runtime.js";
import { startMaintenance } from "./services/maintenance.js";
import "dotenv/config";

import app from "./app.js";
import { prisma } from "./config/prisma.js";
import { demoDatabaseEnabled } from "./config/demo.js";
import { startAppointmentFollowups } from "./services/appointmentFollowups.service.js";

validateRuntime(process.env);
const PORT = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error("Invalid PORT");

async function startServer() {
  try {
    const followupInterval = Number(process.env.APPOINTMENT_FOLLOWUP_INTERVAL_MS ?? 30_000);
    if (!Number.isSafeInteger(followupInterval) || followupInterval < 0 || followupInterval > 2_147_483_647) {
      throw new Error("Invalid APPOINTMENT_FOLLOWUP_INTERVAL_MS");
    }
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    await checkSchema();

    console.log("MySQL database connected successfully");

    const reportListening = () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    };
    const server = app.listen(PORT, "127.0.0.1", reportListening);
    server.once("error", () => {
      console.error("HTTP listener failed");
      process.exitCode = 1;
      void prisma.$disconnect();
    });
    server.once("listening", () => {
      const stopFollowups = startAppointmentFollowups(followupInterval);
      const stopMaintenance = demoDatabaseEnabled() ? undefined : startMaintenance();
      let draining = false;
      const shutdown = () => {
        if (draining) return;
        draining = true;
        const deadline = setTimeout(() => {
          console.error("Shutdown deadline exceeded");
          process.exit(1);
        }, 30000);
        deadline.unref();
        const closed = new Promise<void>(resolve => server.close(() => resolve()));
        void Promise.all([closed, stopFollowups(), stopMaintenance?.()])
          .then(() => prisma.$disconnect())
          .then(() => clearTimeout(deadline))
          .catch(() => { console.error("Shutdown failed"); process.exitCode = 1; });
      };
      process.once("SIGTERM", shutdown);
      process.once("SIGINT", shutdown);
    });
  } catch {
    console.error("Failed to start server.");

    await prisma.$disconnect();

    process.exit(1);
  }
}

startServer();
