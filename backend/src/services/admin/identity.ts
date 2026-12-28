import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { phone, consume, issueChallenge } from "../auth.service.js";
import { hash } from "../../utils/otp.js";
import { Failure } from "../../middleware/errors.js";
import { validateRuntime } from "../../config/runtime.js";

export type Context={adminId:number;requestId:string};
export type Tx=Prisma.TransactionClient;
export function record(tx:Tx,ctx:Context,action:string,entity:string,target?:number|string,reason?:string){
  return tx.adminEvent.create({data:{...ctx,action,entity,target:target==null?null:String(target),reason}});
}
export const denied=()=>new Failure(403,"ADMIN_ONLY","این عملیات مجاز نیست.");
const invalid=()=>new Failure(401,"ADMIN_LOGIN","ورود معتبر نیست. اطلاعات و کد تأیید را بررسی کنید.");
const password=z.string().min(14).max(128).refine(v=>v.trim().length>=14);
const credentials=z.strictObject({phone,password});
const production=process.env.NODE_ENV==="production";
export const lifetime=30*60000;
function derive(value:string,salt:string) {
  return new Promise<Buffer>((resolve,reject)=>scrypt(value,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024},
    (error,key)=>error?reject(error):resolve(key)));
}
async function matches(value:string,encoded?:string){
  const [salt,result]=encoded?.split(":")??[randomBytes(16).toString("hex"),""];
  const actual=await derive(value,salt);
  return result.length===128 && timingSafeEqual(actual,Buffer.from(result,"hex"));
}

// Operator-only setup. The transaction never promotes an existing account.
export async function bootstrap(input:unknown){
  validateRuntime(process.env);
  const db=new URL(process.env.DATABASE_URL!);
  if(!production && (!["localhost","127.0.0.1"].includes(db.hostname)||! /_(test|local|demo)(_|$)/.test(db.pathname))) throw denied();
  const data=credentials.parse(input);
  const salt=randomBytes(16).toString("hex");
  const passwordHash=salt+":"+(await derive(data.password,salt)).toString("hex");
  return prisma.$transaction(async tx=>{
    if(await tx.user.count({where:{role:"ADMIN"}})) throw denied();
    const user=await tx.user.create({data:{phone:data.phone,role:"ADMIN",isVerified:true,
      adminCredential:{create:{passwordHash,production}}},select:{id:true}});
    await record(tx,{adminId:user.id,requestId:randomUUID()},"BOOTSTRAP","admin",user.id,"OPERATOR");
    return user.id;
  },{isolationLevel:"Serializable"});
}
const authorized={role:"ADMIN" as const,isActive:true,isVerified:true,demoIdentity:null,adminCredential:{production}};
export async function signIn(body:unknown,verify:boolean,requestId:string,previous?:string){
  const data=(verify?credentials.extend({code:z.string().regex(/^\d{6}$/)}):credentials).parse(body);
  const user=await prisma.user.findFirst({where:{phone:data.phone,...authorized},
    select:{id:true,adminCredential:{select:{passwordHash:true}}}});
  const valid=await matches(data.password,user?.adminCredential?.passwordHash);
  async function failure(action:string){
    await prisma.adminEvent.create({data:{adminId:user?.id,action,entity:"admin",requestId}});
  }
  if(!user || !valid){await failure("LOGIN_DENIED");throw invalid();}
  const ctx={adminId:user.id,requestId};
  if(!verify){
    try{await issueChallenge(data.phone,"admin");}
    catch(err){await failure("CHALLENGE_FAILED");throw err;}
    await record(prisma,ctx,"CHALLENGE","admin");
    return null;
  }
  const token=randomBytes(32).toString("hex");
  const ok=await prisma.$transaction(async tx=>{
    if(!("code" in data) || typeof data.code!=="string" || !await consume(tx,data.phone,"admin",data.code)){
      await record(tx,ctx,"MFA_DENIED","admin");return false;
    }
    if(!await tx.user.count({where:{...authorized,id:user.id}})) throw denied();
    if(previous) await tx.authSession.deleteMany({where:{digest:hash(previous),issuedRole:"ADMIN"}});
    await tx.authSession.create({data:{userId:user.id,issuedRole:"ADMIN",digest:hash(token),expiresAt:new Date(Date.now()+lifetime)}});
    await record(tx,ctx,"LOGIN","admin");
    return true;
  });
  if(!ok) throw invalid();
  return {token,id:user.id};
}
export async function identify(token:string){
  const row=await prisma.authSession.findFirst({where:{digest:hash(token),issuedRole:"ADMIN",expiresAt:{gt:new Date()},user:authorized},
    select:{userId:true,expiresAt:true}});
  if(!row) throw invalid();
  return row;
}
export async function confirm(ctx:Context,input:unknown) {
  const credential=await prisma.adminCredential.findUnique({where:{userId:ctx.adminId,production,user:authorized}});
  if(!await matches(password.parse(input),credential?.passwordHash)){
    await record(prisma,ctx,"REAUTH_DENIED","admin");
    throw denied();
  }
}
