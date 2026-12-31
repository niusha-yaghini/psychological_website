import { comments, transcript } from "../services/content.service.js";
import { Router } from "express";
import { getLandingData } from "../services/landing.service.js";
import { getPublicDoctor } from "../services/publicDoctor.service.js";

const router = Router();

router.get("/doctors/:id", async (req, res) => {
  res.json({ success: true, data: await getPublicDoctor(req.params.id) });
});

router.get("/", async (_req, res) => {
  res.json({ success: true, data: await getLandingData() });
});

router.get("/workshops/:id/comments", async (req, res) => {
  res.json({success:true, data:await comments(req.params.id, req.query.before)});
});
router.get("/podcasts/:id/transcript", async (req, res) => {
  res.json({success:true, data:await transcript(req.params.id)});
});

export default router;
