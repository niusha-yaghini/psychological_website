import { z } from "zod";
import { denied, record, type Context, type Tx } from "./identity.js";

const policies = {
  SUPPORT:{pages:["support"],post:["/action/resolve","/action/triage"]},
  FINANCE:{pages:["transactions","orders"],post:["/action/ledger"]},
  LICENSE:{pages:["doctors"],post:["/review","/evidence"]},
  MODERATOR:{pages:["comments"],post:["/action/moderate"]},
};
export function permissions(scope:string,until:Date|null) {
  if(scope==="OWNER") return null;
  if (!Object.hasOwn(policies,scope) || !until || until<=new Date()) throw denied();
  return policies[scope as keyof typeof policies];
}
export function authorize(scope:string,until:Date|null,method:string,path:string) {
  const policy=permissions(scope,until);
  if(!policy) return;
  if(method==="GET" && (policy.pages.some(key=>path==="/list/"+key) ||
    (scope==="LICENSE" && /^\/account\/[1-9]\d*$/.test(path)))) return;
  if(method==="POST" && policy.post.includes(path)) return;
  throw denied();
}
export async function assignScope(tx:Tx,ctx:Context,input:unknown) {
  const {userId,scope}=z.strictObject({userId:z.number().int().positive(),
    scope:z.enum(["SUPPORT","FINANCE","LICENSE","MODERATOR","DISABLED"])}).parse(input);
  if(userId===ctx.adminId) throw denied();
  const updated=await tx.adminCredential.updateMany({where:{userId,user:{role:"ADMIN"}},
    data:{scope,reviewUntil:new Date(Date.now()+90*86400000)}});
  if(!updated.count) throw denied();
  await tx.authSession.deleteMany({where:{userId,issuedRole:"ADMIN"}});
  await record(tx,ctx,"GRANT_"+scope,"admin",userId,"ACCESS_REVIEW");
}
