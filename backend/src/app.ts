import express from "express";
import cors from "cors";
import helmet from "helmet";

import { prisma } from "./config/prisma.js";
import landingRoutes from "./routes/landing.routes.js";
import { demoDatabaseEnabled } from "./config/demo.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: "http://localhost:5174",
    credentials: true,
  }),
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running successfully",
  });
});

app.get("/health/db", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "Database connection is healthy",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.use("/api/landing", landingRoutes);

app.get("/api/onboarding", async (_req, res) => {
  try {
    const questionnaire = await prisma.questionnaire.findUnique({
      where: { id: 1, isActive: true },
      select: { version: true, questions: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, subtitle: true, type: true, options: true, minValue: true, maxValue: true },
      } },
    });
    res.json({ success: true, data: questionnaire?.questions ?? [] });
  } catch {
    res.status(500).json({ success: false, message: "دریافت پرسش‌نامه امکان‌پذیر نیست." });
  }
});

if (demoDatabaseEnabled()) {
  const { demoRoutes } = await import("./routes/demo.routes.js");
  app.use("/api/dev-auth", demoRoutes);
}

export default app;
