import {grant} from "./workspace/partnership.js";
import { outcome } from "./neutralSms.js";
import { applicationData, stateOf } from "./professional.js";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { toEnglishDigits } from "../utils/clinicDates.js";
import { digest, hash, newCode, delivery } from "../utils/otp.js";
import { localFixedOtp } from "../config/runtime.js";
import { limited } from "./requestLimit.js";
import type { Prisma } from "../generated/prisma/client.js";

export const phone = z.string().max(32).transform(v => toEnglishDigits(v).replace(/[\s-]/g, "")
  .replace(/^(?:\+98|0098|0)(?=9\d{9}$)/, "")).pipe(z.string().regex(/^9\d{9}$/));
const challenge = z.strictObject({ phone, purpose: z.enum(["login", "signup", "professional"]).transform(v=>v==="professional"?"apply":v) });
const proof = challenge.extend({
  application:z.unknown().optional(),
  adultTermsVersion:z.literal(1).optional(),
  code: z.string().regex(/^\d{6}$/),
  username: z.string().trim().min(1).max(75).optional(),
  version: z.number().int().positive().optional(),
  storeAnswers: z.boolean().optional(),
  answers: z.record(z.string().regex(/^[1-9]\d{0,8}$/), z.union([
    z.string().max(100), z.array(z.string().max(100)).min(1).max(100), z.number().int(),
  ])).optional(),
});
type Proof = z.infer<typeof proof>;
const invalid = () => new Failure(401, "INVALID_CODE", "کد نامعتبر یا منقضی شده است.");
export const lifetime = 8 * 3600_000;

export async function issue(input: unknown) {
  const data=challenge.parse(input);
  // A normal login cannot issue an admin session. Keep the training hint local.
  if (data.purpose === "login" && localFixedOtp(process.env)) {
    const admin = await prisma.user.findFirst({
      where: { phone: data.phone, role: "ADMIN", adminCredential: { production: false } },
      select: { id: true },
    });
    if (admin) throw new Failure(400, "LOCAL_ADMIN_LOGIN", "برای این شماره از صفحه مدیریت وارد شوید.");
  }
  return issueChallenge(data.phone,data.purpose);
}
export async function issueChallenge(phone:string,purpose:string) {
  const code = newCode();
  const issuedAt = new Date();
  const data = { phone, purpose, digest: digest(phone, purpose, code), issuedAt,
    expiresAt: new Date(+issuedAt + 180000), attempts: 0 };
  await prisma.$transaction(async tx => {
    // Lock a new key as well as existing challenges before checking the resend interval.
    await tx.$executeRaw`INSERT INTO OtpChallenge (phone, purpose, digest, issuedAt, expiresAt, attempts)
      VALUES (${phone}, ${purpose}, ${data.digest}, ${new Date(0)}, ${new Date(0)}, 5)
      ON DUPLICATE KEY UPDATE phone = phone`;
    const previous = await tx.otpChallenge.findUnique({ where: { phone } });
    if (previous && +issuedAt - +previous.issuedAt < 90000) {
      throw limited(new Date(+previous.issuedAt + 90000), "برای این شماره به‌تازگی کد درخواست شده است.");
    }
    await tx.otpChallenge.update({ where: { phone }, data });
  });
  try { await delivery.send(phone, code, async receipt=>{
    await prisma.deliveryReceipt.create({data:{channel:"OTP",...outcome(receipt)}});
  }); }
  catch (error) {
    await prisma.otpChallenge.deleteMany({ where: { phone, digest: data.digest, issuedAt } });
    throw error;
  }
}

async function onboarding(tx: Prisma.TransactionClient, patientId: number, input: Proof) {
  const entries = Object.entries(input.answers ?? {});
  if (!entries.length) return;
  if (!input.storeAnswers) throw new Failure(400, "ANSWERS", "برای ذخیره پاسخ‌ها تأیید شما لازم است.");
  const form = await tx.questionnaire.findFirst({ where:{isActive:true},orderBy:{id:"desc"},include: { questions: true } });
  const stale = () => new Failure(409, "FORM_CHANGED", "پرسش‌نامه یا پاسخ‌ها معتبر نیستند. دوباره بررسی کنید.");
  if (!form?.isActive || form.version !== input.version) throw stale();
  const answers = entries.map(([key, value]) => {
    const q = form.questions.find(item => item.id === Number(key));
    if (!q) throw stale();
    if (q.type === "SCALE") {
      if (typeof value !== "number" || q.minValue == null || q.maxValue == null ||
          value < q.minValue || value > q.maxValue) throw stale();
    } else {
      const options = z.array(z.object({ id: z.string() })).parse(q.options);
      const ids = q.type === "MULTIPLE" ? z.array(z.string()).parse(value) : [z.string().parse(value)];
      if (new Set(ids).size !== ids.length || ids.some(id => !options.some(o => o.id === id))) throw stale();
    }
    return { questionId: q.id, value };
  });
  await tx.questionnaireResponse.create({ data: { patientId, questionnaireId: form.id,
    submittedVersion: form.version, storageAgreedAt: new Date(), answers: { create: answers } } });
}

const include = { patient: { select: { id: true } }, doctor: { select: { id: true, application:{select:{state:true,validUntil:true,reservedLicense:true,developmentOnly:true}} } },
  demoIdentity: { select: { userId: true } } } as const;
function actor(user: Prisma.UserGetPayload<{ include: typeof include }>): import("./workspace/contract.js").Actor | null {
  if (!user.isActive || !user.isVerified || user.demoIdentity) return null;
  const role = user.role;
  if (role !== "PATIENT" && role !== "DOCTOR") return null;
  const profileId = role === "PATIENT" ? user.patient?.id : user.doctor?.id;
  const app=user.doctor?.application;
  const limited = role==="DOCTOR" && (!app || stateOf(app)!=="VERIFIED" || !app.reservedLicense || (app.developmentOnly && process.env.NODE_ENV==="production"));
  return profileId ? { ...(limited && { limited:true }), userId: user.id, role, profileId, verified: true } : null;
}
export async function authenticate(token: string) {
  const session = await prisma.authSession.findUnique({ where: { digest: hash(token) }, include: { user: { include } } });
  return session && session.issuedRole === session.user.role && session.expiresAt > new Date() ? actor(session.user) : null;
}

export async function consume(tx: Prisma.TransactionClient, phone: string, purpose: string, code: string) {
    await tx.$queryRaw`SELECT phone FROM OtpChallenge WHERE phone = ${phone} FOR UPDATE`;
    const current = await tx.otpChallenge.findUnique({ where: { phone } });
    if (!current || current.expiresAt <= new Date() || current.attempts >= 5 || current.purpose !== purpose) return false;
    if (!timingSafeEqual(Buffer.from(current.digest), Buffer.from(digest(phone, purpose, code)))) {
      await tx.otpChallenge.update({ where: { phone }, data: { attempts: { increment: 1 } } });
      return false;
    }
    await tx.otpChallenge.update({ where: { phone }, data: { attempts: 5 } });
    return true;
}

export async function verify(input: unknown, previous?: string) {
  const data = proof.parse(input);
  if(data.purpose!=="login" && data.adultTermsVersion!==1) throw new Failure(400,"TERMS","پذیرش شرایط بزرگسالان الزامی است.");
  const { phone, purpose, code, username } = data;
  const token = randomBytes(32).toString("hex");
  const account = await prisma.$transaction(async tx => {
    if (!await consume(tx,phone,purpose,code)) return null;
    let user = await tx.user.findUnique({ where: { phone }, include });
    if (purpose==="apply") {
      if(user || username || data.answers || data.storeAnswers) return null;
      const {profile,details}=await applicationData(tx,data.application);
      user=await tx.user.create({data:{phone,role:"DOCTOR",isVerified:true,settings:{create:{}},
        doctor:{create:{...profile,grants:{create:grant},availableDays:[],availableTimes:[],application:{create:details}}}},include});
    } else if(data.application!==undefined) return null;
    if (purpose === "signup") {
      if (user || !username) return null;
      user = await tx.user.create({ data: { phone, role: "PATIENT", isVerified: true,
        patient: { create: { fullName: username } }, settings: { create: {} } }, include });
      await onboarding(tx, user.patient!.id, data);
    }
    const account = user && actor(user);
    if (!account) return null;
    if(account.role==="DOCTOR" && !account.limited && !await tx.panelGrant.findFirst({where:{doctorId:account.profileId}})){
      await tx.panelGrant.createMany({data:[{doctorId:account.profileId,...grant}],skipDuplicates:true});
    }
    if(purpose!=="login") await tx.consentEvent.create({data:{userId:account.userId,kind:"ADULT_TERMS",version:1,accepted:true}});
    if (previous) await tx.authSession.deleteMany({ where: { digest: hash(previous) } });
    await tx.authSession.create({ data: { userId: account.userId, issuedRole: account.role, digest: hash(token), expiresAt: new Date(Date.now() + lifetime) } });
    return account;
  });
  if (!account) throw invalid();
  return { account, token };
}
