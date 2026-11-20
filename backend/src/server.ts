import "dotenv/config";

import app from "./app.js";
import { prisma } from "./config/prisma.js";
import { demoDatabaseEnabled } from "./config/demo.js";
import { startAppointmentFollowups } from "./services/appointmentFollowups.service.js";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    const followupInterval = Number(process.env.APPOINTMENT_FOLLOWUP_INTERVAL_MS ?? 30_000);
    if (!Number.isSafeInteger(followupInterval) || followupInterval < 0 || followupInterval > 2_147_483_647) {
      throw new Error("Invalid APPOINTMENT_FOLLOWUP_INTERVAL_MS");
    }
    await prisma.$connect();

    console.log("MySQL database connected successfully");

    const reportListening = () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    };
    const server = demoDatabaseEnabled()
      ? app.listen(PORT, "127.0.0.1", reportListening)
      : app.listen(PORT, reportListening);
    server.once("listening", () => {
      const stop = startAppointmentFollowups(followupInterval);
      server.once("close", stop);
    });
  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();

    process.exit(1);
  }
}

startServer();
