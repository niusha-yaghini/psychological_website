import { Router } from "express";
import { z } from "zod";
import { DemoRequestError, getBookingSlots, getWorkspace, resolveDemoActor, updateWorkspace } from "../services/demoWorkspace.service.js";
import { toEnglishDigits } from "../utils/clinicDates.js";

export const demoRoutes = Router();

function normalize(input: unknown) {
  if (typeof input !== "string" || input.length > 32) return null;
  const local = toEnglishDigits(input).trim().replace(/[\s-]/g, "").replace(/^(?:\+98|0098|0)(?=9\d{9}$)/, "");
  return /^9\d{9}$/.test(local) ? local : null;
}

demoRoutes.use((req, res, next) => {
  if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "")) {
    res.sendStatus(404);
    return;
  }
  res.set("Cache-Control", "no-store");
  next();
});

demoRoutes.post("/login", async (req, res) => {
  const phone = normalize(req.body?.phone);
  if (!phone) {
    res.status(400).json({ success: false, message: "شماره موبایل معتبر وارد کنید." });
    return;
  }
  const actor = await resolveDemoActor(phone);
  if (!actor) {
    res.status(404).json({ success: false, message: "این شماره در فهرست حساب‌های نمایشی نیست." });
    return;
  }
  res.json({ success: true, data: actor });
});

const commands = z.array(z.object({ kind: z.string().max(30), row: z.record(z.string(), z.unknown()) })).min(1).max(100);

demoRoutes.get("/availability", async (req, res) => {
  const phone = normalize(req.get("X-Demo-Phone"));
  const actor = phone && await resolveDemoActor(phone);
  if (!actor || actor.role !== "PATIENT") {
    res.status(403).json({ success: false, message: "دسترسی به زمان‌های رزرو مجاز نیست." });
    return;
  }
  res.json({ success: true, data: await getBookingSlots(actor.profileId) });
});

demoRoutes.get("/workspace", async (req, res) => {
  const phone = normalize(req.get("X-Demo-Phone"));
  const actor = phone && await resolveDemoActor(phone);
  if (!actor) {
    res.status(403).json({ success: false, message: "حساب نمایشی فعال نیست." });
    return;
  }
  res.json({ success: true, data: await getWorkspace(actor) });
});

demoRoutes.patch("/workspace", async (req, res) => {
  const phone = normalize(req.get("X-Demo-Phone"));
  const actor = phone && await resolveDemoActor(phone);
  if (!actor) {
    res.status(403).json({ success: false, message: "حساب نمایشی فعال نیست." });
    return;
  }
  const parsed = commands.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "درخواست نامعتبر است." });
    return;
  }
  try {
    res.json({ success: true, data: await updateWorkspace(actor, parsed.data) });
  } catch (error) {
    if (!(error instanceof DemoRequestError)) throw error;
    res.status(error.code ? 409 : 400).json({ success: false, message: error.message, code: error.code });
  }
});

demoRoutes.use((error: unknown, _req: import("express").Request, res: import("express").Response,
  _next: import("express").NextFunction) => {
  console.error("Development workspace request failed:", error instanceof Error ? error.name : "unknown");
  res.status(500).json({ success: false, message: "ارتباط با داده‌های نمایشی برقرار نشد." });
});
