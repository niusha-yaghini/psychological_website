import { Router } from "express";
import { getLandingData } from "../services/landing.service.js";

const router = Router();

router.get("/", async (_req, res) => {
  res.json({ success: true, data: await getLandingData() });
});

export default router;
