import { authorize, permissions } from "../services/admin/access.js";
import { list, overview, detail } from "../services/admin/queries.js";
import { configuration, operate } from "../services/admin/operations.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { options } from "../middleware/auth.middleware.js";
import { hash } from "../utils/otp.js";
import { enforceRequestLimit } from "../services/requestLimit.js";
import { confirm, denied, identify, lifetime, record, signIn, type Context } from "../services/admin/identity.js";
import { review,evidence } from "../services/admin/review.js";
import { trainingFile } from "../services/admin/training.js";

export const adminRoutes=Router();
const name=options.secure?"__Host-rk-admin":"rk-admin";
adminRoutes.use(async(req,res,next)=>{
  const requestId=String(res.get("X-Request-ID"));
  const previous=req.headers.cookie?.split(/;\s*/).find(s=>s.startsWith(name+"="))?.slice(name.length+1);
  const write=req.method==="POST";
  if(write && (!req.is("application/json")||req.get("Origin")!==(process.env.FRONTEND_ORIGIN||"http://localhost:5173"))) throw denied();
  if(write && ["/challenge","/verify"].includes(req.path)){
    await enforceRequestLimit(req.ip??"unknown","/admin"+req.path);
    const result=await signIn(req.body,req.path==="/verify",requestId,previous);
    if(result) res.cookie(name,result.token,{...options,maxAge:lifetime});
    res.json({success:true,data:result?{userId:result.id}:null});
    return;
  }
  const session=await identify(previous??"");
  if(req.method==="GET" && req.path==="/session"){res.json({success:true,data:{...session,pages:permissions(session.scope,session.reviewUntil)?.pages}});return;}
  if(req.get("X-Account")!==String(session.userId)) throw denied();
  const ctx:Context={adminId:session.userId,requestId,scope:session.scope};
  res.locals.ctx=ctx;
  if(write && req.path==="/logout"){
    await prisma.$transaction(async tx=>{
      await tx.authSession.deleteMany({where:{digest:hash(previous!),issuedRole:"ADMIN"}});
      await record(tx,ctx,"LOGOUT","admin");
    });
    res.clearCookie(name,options).json({success:true});return;
  }
  authorize(session.scope,session.reviewUntil,req.method,req.path);
  if(write){
    await enforceRequestLimit(req.ip??"unknown","/admin/write");
    const {password,data}=z.strictObject({password:z.string(),data:z.unknown()}).parse(req.body);
    await confirm(ctx,password);
    res.locals.data=data;
  }
  next();
});
adminRoutes.post("/training-file",async(_req,res)=>{
  const data=await prisma.$transaction(tx=>trainingFile(tx,res.locals.ctx,res.locals.data));
  res.json({success:true,data});
});
adminRoutes.post("/review",async(_req,res)=>{
  await prisma.$transaction(tx=>review(tx,res.locals.ctx,res.locals.data));
  res.json({success:true});
});
adminRoutes.post("/evidence",async(_req,res)=>{
  const data=await prisma.$transaction(tx=>evidence(tx,res.locals.ctx,res.locals.data));
  res.json({success:true,data});
});
adminRoutes.get("/overview",async(req,res)=>{res.json({success:true,data:await overview(req.query)});});
adminRoutes.get("/list/:section",async(req,res)=>{res.json({success:true,data:await list(String(req.params.section),req.query,res.locals.ctx)});});
adminRoutes.get("/account/:id",async(req,res)=>{res.json({success:true,data:await detail(res.locals.ctx,String(req.params.id))});});
adminRoutes.get("/configuration",async(_req,res)=>{res.json({success:true,data:await configuration()});});
adminRoutes.post("/action/:operation",async(req,res)=>{
  await prisma.$transaction(tx=>operate(tx,res.locals.ctx,String(req.params.operation),res.locals.data),{isolationLevel:"Serializable"});
  res.json({success:true});
});
