import { comments, transcript } from "../services/content.service.js";
import { Router } from "express";
import {z} from "zod";
import { directory,getLandingData } from "../services/landing.service.js";
import { getPublicDoctor } from "../services/publicDoctor.service.js";

const router = Router();

router.get("/directory",async(req,res)=>{
  const data=await directory(req.query);
  res.set("Cache-Control","public, no-cache, must-revalidate").json({success:true,data});
});
router.get("/sections/:key",async(req,res)=>{
  const key=z.enum(["workshops","podcasts","clinics","announcements","settings"]).parse(req.params.key);
  const data=await getLandingData(key);
  res.set("Cache-Control","public, max-age=0, must-revalidate").json({success:true,data:key==="settings"?{socialMedia:data.socialMedia}:{[key]:data[key]}});
});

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
