import { measure, metrics } from "./services/metrics.js";
import { site } from "./routes/site.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { randomUUID } from "node:crypto";
import { authRoutes } from "./routes/auth.routes.js";
import { errors } from "./middleware/errors.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { prisma } from "./config/prisma.js";
import landingRoutes from "./routes/landing.routes.js";
import { demoDatabaseEnabled } from "./config/demo.js";

const app = express();

app.use(helmet());
app.use(measure);
app.disable("x-powered-by");
if (process.env.TRUST_LOOPBACK_PROXY === "true") app.set("trust proxy", "loopback");
const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
if (new URL(origin).origin !== origin) throw new Error("Invalid FRONTEND_ORIGIN");
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("X-Request-ID", randomUUID());
  if (process.env.NODE_ENV === "production" && req.path.startsWith("/api/auth/")) {
    res.once("finish", () => console.info(JSON.stringify({
      event: "access", requestId: res.get("X-Request-ID"),
      method: req.method, operation: req.route?.path ?? "unmatched", status: res.statusCode,
      time: new Date().toISOString(),
    })));
  }
  if (req.get("Origin") && req.get("Origin") !== origin) {
    res.status(403).json({ success: false, code: "ORIGIN", message: "مبدأ درخواست مجاز نیست." });
    return;
  }
  next();
});

app.use(
  cors({
    origin,
    credentials: true,
  }),
);

app.post("/api/auth/application", express.json({limit:"3mb"}));
app.use(express.json());

app.get("/metrics", metrics);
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
  } catch {

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.get("/ready", async (_req, res) => {
  try {
    await prisma.requestWindow.findFirst({ select: { expiresAt: true } });
    res.json({ success: true });
  } catch {
    res.status(503).json({ success: false });
  }
});

if (!demoDatabaseEnabled()) {
  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
}
app.use("/api/landing", landingRoutes);

app.get("/api/onboarding", async (_req, res) => {
  try {
    const questionnaire = await prisma.questionnaire.findFirst({
      where: { isActive: true },orderBy:{id:"desc"},
      select: { version: true, questions: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, subtitle: true, type: true, options: true, minValue: true, maxValue: true },
      } },
    });
    res.json({ success: true, data: questionnaire?.questions ?? [], version: questionnaire?.version });
  } catch {
    res.status(500).json({ success: false, message: "دریافت پرسش‌نامه امکان‌پذیر نیست." });
  }
});

if (demoDatabaseEnabled()) {
  const { demoRoutes } = await import("./routes/demo.routes.js");
  app.use("/api/dev-auth", demoRoutes);
}

if (process.env.SITE_TEMPLATE) app.use(site(process.env.SITE_TEMPLATE, origin));

app.use((_req, res) => { res.status(404).json({ success: false, code: "NOT_FOUND", message: "مسیر یافت نشد." }); });
app.use(errors);
export default app;
