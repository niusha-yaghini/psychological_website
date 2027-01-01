import {feedback,panel,partnership} from "../services/workspace/partnership.js";
import {report} from "../services/workspace/report.js";
import {summary} from "../services/workspace/summary.js";
import {commandBatch} from "../services/workspace/input.js";
import {noticePage,historyPage} from "../services/workspace/read.js";
import { info, inbox, submit, recover } from "../services/help.service.js";
import { phone, issueChallenge } from "../services/auth.service.js";
import { readChart } from "../services/workspace/chart.js";
import { comments, postComment, removeComment } from "../services/content.service.js";
import { readApplication, correctApplication } from "../services/professional.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { cookie, options, token, throttle, requireAccount } from "../middleware/auth.middleware.js";
import { Failure } from "../middleware/errors.js";
import { issue, lifetime, verify } from "../services/auth.service.js";
import {getPublicDoctor} from "../services/publicDoctor.service.js";
import { getWorkspace } from "../services/workspace/read.js";
import { updateWorkspace } from "../services/workspace/commands.js";
import { hash } from "../utils/otp.js";
import { registerWorkshop } from "../services/workshop.service.js";
import { checkout } from "../services/checkout.service.js";
import { payments, requestHelp } from "../services/paymentHistory.service.js";
import { moveVisit, waitForVisit } from "../services/visit.service.js";

export const authRoutes = Router();
const forbidden = () => new Failure(403, "FORBIDDEN", "دسترسی مجاز نیست.");
authRoutes.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method) && (!req.is("application/json") ||
      req.get("Origin") !== (process.env.FRONTEND_ORIGIN || "http://localhost:5173"))) throw forbidden();
  next();
});
authRoutes.post("/otp", throttle, async (req, res) => {
  await issue(req.body);
  res.status(202).json({ success: true });
});
authRoutes.post("/verify", throttle, async (req, res) => {
  const result = await verify(req.body, token(req));
  res.cookie(cookie, result.token, { ...options, maxAge: lifetime }).json({ success: true, data: result.account });
});
authRoutes.post("/logout", requireAccount, async (req, res) => {
  const value = token(req);
  if (value) await prisma.authSession.deleteMany({ where: { digest: hash(value) } });
  res.clearCookie(cookie, options).json({ success: true });
});
authRoutes.get("/help/info", (_req,res)=>{res.json({success:true,data:info()});});
authRoutes.post("/recovery/start",throttle,async(req,res)=>{
  await issueChallenge(z.strictObject({phone}).parse(req.body).phone,"recovery");
  res.json({success:true});
});
authRoutes.post("/recovery/request",throttle,async(req,res)=>{
  await recover(req.body);
  res.json({success:true});
});
authRoutes.use(requireAccount);
authRoutes.get("/help",async(req,res)=>{res.json({success:true,data:await inbox(res.locals.actor,req.query)});});
authRoutes.post("/help",throttle,async(req,res)=>{res.json({success:true,data:await submit(res.locals.actor,req.body)});});
authRoutes.get("/session", (_req, res) => { res.json({ success: true, data: res.locals.actor }); });
authRoutes.get("/sessions", async (req, res) => {
  const current = hash(token(req)!);
  const rows = await prisma.authSession.findMany({ where: { userId: res.locals.actor.userId, expiresAt: { gt: new Date() } },
    select: { digest: true, expiresAt: true } });
  res.json({ success: true, data: { expiresAt: rows.find(row => row.digest === current)?.expiresAt, others: rows.filter(row => row.digest !== current).length } });
});
authRoutes.post("/sessions/revoke-others", async (req, res) => {
  const { count } = await prisma.authSession.deleteMany({ where: { userId: res.locals.actor.userId, digest: { not: hash(token(req)!) } } });
  res.json({ success: true, data: { count } });
});
authRoutes.get("/application", async (_req,res)=>{
  if(res.locals.actor.role!=="DOCTOR") throw forbidden();
  res.json({success:true,data:await readApplication(res.locals.actor)});
});
authRoutes.post("/application", throttle, async (req,res)=>{
  if(res.locals.actor.role!=="DOCTOR") throw forbidden();
  res.json({success:true,data:await correctApplication(res.locals.actor,req.body)});
});
authRoutes.use((_req,res,next)=>{
  if(res.locals.actor.limited) throw new Failure(403,"PROFESSIONAL","دسترسی حرفه‌ای فعال نیست. وضعیت درخواست را بررسی کنید.");
  next();
});
authRoutes.get("/partnership",async(req,res)=>{res.json({success:true,data:await panel(res.locals.actor,req.query)});});
authRoutes.post("/partnership",throttle,async(req,res)=>{res.json({success:true,data:await partnership(res.locals.actor,req.body)});});
authRoutes.post("/return-feedback",throttle,async(req,res)=>{res.json({success:true,data:await feedback(res.locals.actor,req.body)});});
authRoutes.get("/workshops/:id/comments", async (req, res) => {
  res.json({success:true, data:await comments(req.params.id, req.query.before, res.locals.actor.userId)});
});
authRoutes.post("/workshops/comments", throttle, async (req, res) => {
  res.json({success:true, data:await postComment(res.locals.actor, req.body)});
});
authRoutes.post("/workshops/comments/remove", throttle, async (req, res) => {
  await removeComment(res.locals.actor, req.body);
  res.json({success:true});
});
authRoutes.get("/workshops", async (_req, res) => {
  const actor = res.locals.actor;
  if (actor.role !== "PATIENT") throw forbidden();
  const items = await prisma.workshopRegistration.findMany({ where: { patientId: actor.profileId, cancelledAt: null },
    select: { workshopId: true } });
  res.json({ success: true, data: items.map(item => item.workshopId) });
});
authRoutes.post("/workshops", throttle, async (req, res) => {
  res.json({ success: true, data: await registerWorkshop(res.locals.actor, req.body) });
});
authRoutes.get("/availability", async (req, res) => {
  const actor = res.locals.actor;
  if (actor.role !== "PATIENT") throw forbidden();
  const {doctor,week}=z.strictObject({doctor:z.string().regex(/^[1-9]\d{0,9}$/),week:z.coerce.number().int().min(0).max(4),
    service:z.literal("individual")}).parse(req.query);
  const {availability,pricePerHour,maxSessionHours,breakHours}=await getPublicDoctor(doctor,{patientId:actor.profileId,week});
  res.json({success:true,data:{availability,pricePerHour,maxSessionHours,breakHours,serverNow:new Date().toISOString()}});
});
authRoutes.post("/chart", async (req,res)=>{
  res.set("Cache-Control","no-store").json({success:true,data:await readChart(res.locals.actor,req.body)});
});
authRoutes.get("/workspace/summary",async(_req,res)=>{res.json({success:true,data:await summary(res.locals.actor)});});
authRoutes.post("/workspace/report",async(req,res)=>{res.json({success:true,data:await report(res.locals.actor,req.body)});});
authRoutes.post("/workspace/history",async(req,res)=>{res.json({success:true,data:await historyPage(res.locals.actor,req.body)});});
authRoutes.get("/workspace/notices",async(_req,res)=>{res.json({success:true,data:await noticePage(res.locals.actor)});});
authRoutes.get("/workspace", async (_req, res) => {
  res.json({ success: true, data: await getWorkspace(res.locals.actor, true) });
});
authRoutes.patch("/workspace", async (req, res) => {
  if(Array.isArray(req.body)&&req.body.some(c=>["booking","payment"].includes(c?.kind)))throw forbidden();
  const commands=commandBatch.parse(req.body);
  const key=z.uuid().optional().parse(req.get("Idempotency-Key"));
  res.json({ success: true, data: await updateWorkspace(res.locals.actor, commands, undefined, true,key) });
});
authRoutes.post("/checkout", throttle, async (req, res) => {
  if (res.locals.actor.role !== "PATIENT") throw forbidden();
  res.json({ success: true, data: await checkout(res.locals.actor, req.body) });
});
authRoutes.get("/payments", async (req,res) => {
  res.json({success:true,data:await payments(res.locals.actor,req.query)});
});
authRoutes.get("/payments/:code", async (req,res) => {
  res.json({success:true,data:(await payments(res.locals.actor,{},req.params.code)).items[0]});
});
authRoutes.post("/visit-help", throttle, async (req,res) => {
  res.json({success:true,data:await requestHelp(res.locals.actor,req.body)});
});
authRoutes.post("/move-visit", throttle, async (req,res) => {
  res.json({success:true,data:await moveVisit(res.locals.actor,req.body)});
});
authRoutes.post("/waiting", throttle, async (req,res) => {
  res.json({success:true,data:await waitForVisit(res.locals.actor,req.body)});
});
authRoutes.get("/waiting", async (_req,res) => {
  const actor = res.locals.actor;
  if (actor.role !== "PATIENT") throw forbidden();
  res.json({success:true,data:await prisma.waitRequest.findMany({
    where:{patientId:actor.profileId,expiresAt:{gt:new Date()}},select:{doctorId:true,expiresAt:true}
  })});
});
