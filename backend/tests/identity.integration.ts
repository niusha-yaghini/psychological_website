import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { testServer } from "./testServer.js";
import { execFileSync } from "node:child_process";
import mariadb from "mariadb";

// Only a random, newly created database on the explicitly selected local test server.
const url = new URL(process.env.TEST_DATABASE_URL ?? "");
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname.endsWith("_test"));
const name = "rk_auth_test_" + randomBytes(8).toString("hex");
const admin = await mariadb.createConnection({ host: url.hostname, port: Number(url.port || 3306),
  user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), allowPublicKeyRetrieval: true });
try {
  await admin.query("CREATE DATABASE `" + name + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
} finally { await admin.end(); }
url.pathname = "/" + name;
const testPort=Number(process.env.RK_BROWSER_PORT || (process.argv.includes("--browser") ? 5174 : 5173));
assert.ok(Number.isInteger(testPort)&&testPort>=1024&&testPort<65536);
const origin = "http://localhost:"+testPort;
Object.assign(process.env, {
  NODE_ENV: "test", DATABASE_URL: url.href, SHADOW_DATABASE_URL: url.href + "_shadow",
  OTP_SECRET: randomBytes(32).toString("hex"), PAYMENT_PROVIDER: "sandbox", OTP_PROVIDER: "disabled",
  FRONTEND_ORIGIN: origin, ENABLE_DEMO_API: "false",
});
execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { stdio: "inherit" });
process.env.SITE_TEMPLATE = "../frontend/index.html";
const { default: app } = await import("../src/app.js");
const { prisma } = await import("../src/config/prisma.js");
const { delivery } = await import("../src/utils/otp.js");
const { seedDatabase } = await import("../prisma/seed.js");
const codes = new Map<string, string>();
delivery.send = async (phone, code) => { codes.set(phone, code); };
const server = await testServer(app);
const address = server.address();
assert.ok(address && typeof address !== "string");
const base = "http://127.0.0.1:" + address.port;
type Auth = { cookie: string; id: number };
async function call(path: string, body?: unknown, auth?: Auth, expected = 200, requester = origin) {
  const response = await fetch(base + "/api/auth/" + path, {
    method: body === undefined ? "GET" : path === "workspace" ? "PATCH" : "POST",
    headers: { Origin: requester, "Content-Type": "application/json",
      ...(auth && { Cookie: auth.cookie, "X-Account": String(auth.id) }) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const result = await response.json();
  assert.equal(response.status, expected, path + " " + response.status + " " + (result.code ?? ""));
  assert.equal(result.success, expected < 400);
  if (expected === 429) {
    assert.equal(result.code, "LIMIT");
    assert.match(result.message, /[۰-۹]{2}:[۰-۹]{2}:[۰-۹]{2} به وقت تهران/);
  }
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  if (path === "verify" && response.ok) {
    const cookie = response.headers.get("set-cookie")!;
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/i);
    return { cookie: cookie.split(";")[0], id: result.data.userId };
  }
  return result.data;
}
async function login(phone: string, purpose = "login", extra = {}) {
  await call("otp", { phone, purpose }, undefined, 202);
  return call("verify", { phone, purpose, code: codes.get(phone), ...extra });
}
const doctorNumber = "9001234570";
const phone = "9001234567";
try {
  if (process.argv.includes("--local-clinic")) {
    const { localClinicSuite } = await import("./local-clinic.integration.js");
    await localClinicSuite(base, codes);
  } else if(process.argv.includes("--admin") || process.argv.includes("--admin-browser")){
    const {professionalSuite}=await import("./professional.integration.js");
    await professionalSuite(base,codes,process.argv.includes("--admin-browser"));
  } else {
  await seedDatabase(false);
  const { provisionClinician } = await import("../src/services/provision.service.js");
  const profile = { phone: doctorNumber, fullName: "آزمون پزشک", specialty: "آزمون", pricePerHour: 100000 };
  const { checkSchema } = await import("../src/services/readiness.js");
  await checkSchema(true);
  const doctor = await provisionClinician(profile);
  await assert.rejects(checkSchema(true), /Development records/);
  if(process.argv.includes("--capacity")){
    const {capacity}=await import("./capacity.js");
    await capacity(base,origin,doctor.doctor!.id);
  }else if (process.argv.includes("--browser")) {
    // A returning patient has a separate phone from the signup flow (OTP cooldown).
    await prisma.user.create({ data: { phone: "9001234572", role: "PATIENT", isVerified: true,
      settings: { create: {} }, patient: { create: { fullName: "مراجع بازگشتی آزمایشی" } } } });
    await prisma.doctor.update({ where: { id: doctor.doctor!.id }, data: {
      availableDays: ["شنبه"], availableTimes: ["۱۰:۰۰","۱۱:۰۰"],
    } });
    await prisma.workshop.create({data:{title:"کارگاه آزمایشی",price:0,capacity:1,scheduledAt:new Date("2099-01-02"),startTime:"۱۰:۰۰",registrationOpen:true}});
    await prisma.podcast.create({ data: { title:"آزمون صدا", publishedAt:new Date(), audioUrl:"/test-silence.wav",transcript:[{at:0,text:"شروع نمونه"},{at:0.5,text:"نیمهٔ نمونه"}] } });
    await prisma.podcast.create({ data: { title:"آزمون نبود فایل", publishedAt:new Date("2018-01-01"), audioUrl:null } });
    const { browserSuite } = await import("../../frontend/tests/browser.mjs");
    await browserSuite(base, codes, doctorNumber);
    assert.equal(await prisma.questionAnswer.count(),0);
  } else {
  await prisma.professionalApplication.update({where:{doctorId:doctor.doctor!.id},data:{developmentOnly:false}});
  await checkSchema(true);
  assert.equal((await fetch(base + "/ready")).status, 200);
  for (const path of ["session","sessions","workshops","availability","workspace"]) await call(path, undefined, undefined, 401);
  for (const path of ["logout","sessions/revoke-others","workshops","checkout","workspace"]) await call(path, {}, undefined, 401);
  await assert.rejects(provisionClinician(profile));
  assert.equal((await fetch(base + "/health/db")).status, 200);
  assert.equal((await fetch(base + "/api/landing", { headers: { Origin: "https://wrong.invalid" } })).status, 403);
  assert.equal((await fetch(base + "/api/dev-auth/workspace")).status, 404);
  assert.equal((await fetch(base + "/api/missing")).status, 404);
  const form = await (await fetch(base + "/api/onboarding")).json();
  assert.ok(form.version && form.data.length);
  const first = form.data[0];
  await call("otp", "{", undefined, 400);
  await call("otp", { phone, purpose: "signup", role: "DOCTOR" }, undefined, 400);
  await call("workspace", undefined, undefined, 401);
  await call("otp", { phone: "+۹۸۹۰۰۱۲۳۴۵۶۷", purpose: "signup" }, undefined, 202);
  await call("otp", { phone, purpose: "signup" }, undefined, 429);
  const input = { adultTermsVersion:1,phone, purpose: "signup", code: codes.get(phone), username: "کاربر آزمایشی", version: form.version };
  await call("verify", { ...input, answers: { [first.id]: first.options[0].id } }, undefined, 400);
  await call("verify", { ...input, storeAnswers: true, answers: { [first.id]: "unknown" } }, undefined, 409);
  assert.equal(await prisma.user.count({ where: { phone } }), 0);
  const signup = { ...input, storeAnswers: true, answers: { [first.id]: first.options[0].id } };
  const patient = await call("verify", signup);
  await call("verify", signup, undefined, 401);
  assert.equal(await prisma.questionAnswer.count(), 1);
  assert.ok((await prisma.questionnaireResponse.findFirstOrThrow()).storageAgreedAt);
  const user = await call("session", undefined, patient);
  assert.equal(user.role, "PATIENT");
  const { acceptRequest } = await import("../src/services/requestLimit.js");
  const decisions = await Promise.all(Array.from({ length: 12 }, () => acceptRequest("test-only", "/otp")));
  assert.equal(decisions.filter(Boolean).length, 10);
  // A separate app instance must restore the cookie using only persisted state.
  execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    import { testServer } from "./tests/testServer.ts";
    import { acceptRequest } from "./src/services/requestLimit.ts";
    if (await acceptRequest("test-only", "/otp")) process.exitCode = 1;
    import app from "./src/app.ts";
    import { prisma } from "./src/config/prisma.ts";
    const server = await testServer(app);
    try {
      const r = await fetch("http://127.0.0.1:" + server.address().port + "/api/auth/session", {
        headers: { Cookie: process.env.TEST_COOKIE }
      });
      if (!r.ok || (await r.json()).data.role !== "PATIENT") process.exitCode = 1;
    } finally { server.close(); await prisma.$disconnect(); }
  `], { env: { ...process.env, TEST_COOKIE: patient.cookie }, timeout: 15000 });
  await prisma.requestWindow.updateMany({where:{count:11}, data:{expiresAt:new Date(0)}});
  assert.equal(await acceptRequest("test-only", "/otp"), true);
  console.info("PASS session restoration and shared atomic limits across server processes, expiry");
  await call("logout", {}, { ...patient, id: doctor.id }, 401);
  await call("logout", {}, patient, 403, "https://foreign.invalid");
  for (const headers of [{ "Content-Type": "application/json" }, { Origin: origin, "Content-Type":"text/plain" }]) {
    const denied = await fetch(base+"/api/auth/logout", {method:"POST", body:"{}",
      headers:{...headers, Cookie:patient.cookie, "X-Account":String(patient.id)}});
    assert.equal(denied.status,403);
    assert.equal(denied.headers.get("set-cookie"),null);
    assert.equal(denied.headers.get("x-content-type-options"),"nosniff");
    assert.ok(denied.headers.get("x-request-id"));
  }
  await call("workspace", { text:"x".repeat(110000) }, patient, 413);
  await prisma.user.update({where:{id:patient.id},data:{isActive:false}});
  await call("session",undefined,patient,401);
  await prisma.user.update({where:{id:patient.id},data:{isActive:true}});
  await prisma.authSession.updateMany({where:{userId:patient.id},data:{issuedRole:"DOCTOR"}});
  await call("workspace",undefined,patient,401);
  await prisma.authSession.updateMany({where:{userId:patient.id},data:{issuedRole:"PATIENT"}});
  await call("session",undefined,patient);
  console.info("PASS origin, content type, oversized body, response headers, inactive account and issued role mismatch");
  await call("workspace", [{kind:"profile",row:{firstName:"تست",role:"DOCTOR"}}], patient, 400);
  await call("workspace", [{kind:"profile",row:{firstName:"تست",birthDate:"1500/01/01"}}], patient, 400);
  await prisma.patient.update({where:{id:user.profileId},data:{address:"retained",profileDetails:{
    occupation:"kept",medicalInfo:{allergies:"test",legacyPrivate:"synthetic-private"}}}});

  assert.equal((await call("workspace", undefined, patient)).profile.formData.firstName, "کاربر");
  await call("workspace", undefined, { ...patient, id: doctor.id }, 401);
  const other = await login("9001234568", "signup", { adultTermsVersion:1,username: "دوم" });
  const clinician = await login(doctorNumber);
  await call("workspace", [{ kind: "schedule", row: {
    availableDays: ["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"], availableTimes: ["۱۰:۰۰","۱۱:۰۰","۱۲:۰۰"],
  } }], clinician);
  await call("availability", undefined, clinician, 403);
  await call("workspace", [{ kind: "payment", row: {} }], clinician, 403);
  await call("workspace", [{ kind: "booking", row: { demoPayment: "success" } }], patient, 403);
  await call("workspace", [{ kind: "profile", row: { firstName: "آزمون", lastName: "دوم" } }], patient);
  assert.equal((await call("workspace", undefined, patient)).profile.formData.firstName, "آزمون");
  const retained = await call("workspace", undefined, patient);
  assert.equal(retained.profile.formData.address,"retained");
  assert.equal(retained.profile.formData.occupation,"kept");
  const partial = await call("workspace", [{kind:"profile",row:{firstName:"آزمون"}}], patient);
  assert.equal(partial.profile.formData.lastName, "دوم");
  assert.equal(retained.profile.medicalInfo.allergies,"test");
  assert.ok(!JSON.stringify(retained).includes("synthetic-private"));
  console.info("PASS registration, challenge replay, validation rollback, sessions, role checks, profile");
  const booking = { channel:'PERSONAL', expectedAmount:100000, doctorId: doctor.doctor!.id, type: "جلسه مشاوره فردی", typeKey: "individual",
    date: "1500/01/03", startTime: "10:00", endTime: "11:00", requestId: randomUUID() };
  await call("checkout", booking, clinician, 403);
  await call("checkout", { ...booking, date: "1500/13/01" }, patient, 400);
  process.env.PAYMENT_PROVIDER = "disabled";
  await call("checkout", { ...booking, demoPayment: "success" }, patient, 503);
  assert.equal(await prisma.appointment.count(), 0);
  process.env.PAYMENT_PROVIDER = "sandbox";
  const profileUrl = base + "/api/landing/doctors/" + booking.doctorId;
  const publicDoctor = async () => (await (await fetch(profileUrl)).json()).data;
  const listed = await publicDoctor();
  const metrics = await (await fetch(base+"/metrics")).text();
  assert.match(metrics,/rk_db_up 1/);
  assert.match(metrics,/rk_profile_total [1-9]/);
  assert.ok(metrics.trim().split("\n").every(line=>/^rk_[a-z_]+ [0-9.e+-]+$/.test(line)));
  assert.equal((await fetch(base+"/metrics",{headers:{"X-Forwarded-For":"127.0.0.1"}})).status,404);
  const path = "/doctors/"+booking.doctorId;
  const html = await (await fetch(base+path+"?utm_source=secretmarker")).text();
  assert.ok(html.includes('rel="canonical" href="'+origin+path+'"') && html.includes(listed.fullName));
  assert.ok(!html.includes("secretmarker") && html.includes('property="og:image"'));
  assert.ok((await (await fetch(base+"/sitemap-1.xml")).text()).includes(path+"<"));
  assert.equal((await fetch(base+"/absent")).status,404);
  assert.match((await fetch(base+"/patient-dashboard")).headers.get("x-robots-tag")!,/noindex/);
  process.env.BOOKING_PAUSED="true";
  await call("checkout",booking,patient,503);
  delete process.env.BOOKING_PAUSED;
  assert.equal(listed.id, booking.doctorId);
  assert.ok([27, 28].includes(listed.availability.length));
  assert.deepEqual(Object.keys(listed.availability[0]).sort(), ["date", "times", "weekday"]);
  assert.ok(!/phone|patientId|meetingLink|closedDates|availableDays|license|sessionNote/i.test(JSON.stringify(listed)));
  assert.equal((await fetch(profileUrl + "x")).status, 404);
  const application = { doctorId: booking.doctorId };
  await prisma.professionalApplication.update({ where: application, data: { visible: false } });
  assert.equal((await fetch(profileUrl)).status, 404);
  assert.equal((await fetch(base+path)).status,404);
  assert.ok(!(await (await fetch(base+"/sitemap-1.xml")).text()).includes(path+"<"));
  await prisma.professionalApplication.update({ where: application, data: { visible: true } });
  await call("checkout", { ...booking, expectedAmount: listed.pricePerHour + 1 }, patient, 409);
  await prisma.patient.update({where:{userId:patient.id},data:{birthDate:new Date("2021-01-01")}});
  await call("checkout",booking,patient,400);
  await prisma.patient.update({where:{userId:patient.id},data:{birthDate:null}});
  assert.equal(await prisma.checkout.count(), 0);
  await Promise.all([call("checkout", booking, patient), call("checkout", booking, patient)]);
  await call("checkout", booking, patient);
  assert.equal(await prisma.transaction.count(), 1);
  assert.equal(await prisma.notification.count(), 3);
  const paymentNotices = () => prisma.notification.findMany({ where: { type: "PAYMENT" }, orderBy: { id: "asc" } });
  assert.equal((await paymentNotices()).length, 1);
  assert.equal((await paymentNotices())[0].userId, patient.id);
  assert.ok(!(await call("workspace", undefined, other)).notifications.some((n: { type: string }) => n.type === "payment"));
  const snapshot = await call("workspace", undefined, clinician);
  const appointmentId = snapshot.appointments[0].id;
  await call("partnership",undefined,patient,403);
  await call("partnership",{action:"prefer",tier:"VIP"},clinician,400);
  await call("partnership",{action:"prefer",tier:"SILVER"},clinician);
  await call("partnership",{action:"prefer",tier:"SILVER"},clinician);
  await call("partnership",{action:"guide",dismissed:true},clinician);
  const plan=await call("partnership",undefined,clinician);
  assert.equal(plan.tier,"GOLD");
  assert.equal(plan.preference,"SILVER");
  assert.equal(plan.dismissed,true);
  assert.equal(plan.statement[0].origin,"PERSONAL");
  assert.equal(plan.statement[0].fee,0);
  assert.equal(plan.statement[0].net,0);
  assert.ok(!/phone|patientId|bookingKey|meetingLink|sessionNotes/i.test(JSON.stringify(plan)));
  assert.equal(await prisma.panelGrant.count({where:{doctorId:booking.doctorId}}),1);
  await call("return-feedback",{appointmentId,reason:"TIME"},patient,403);
  const receiptPath = "payments/" + booking.requestId;
  const receiptData = await call(receiptPath, undefined, patient);
  assert.equal(receiptData.appointmentId, appointmentId);
  assert.equal(receiptData.simulated, true);
  assert.equal((await call("payments?page=1&status=PAID", undefined, patient)).items[0].code, booking.requestId);
  await call(receiptPath, undefined, other, 404);
  await call(receiptPath, undefined, clinician, 403);
  const help = {kind:"payment", code:booking.requestId};
  await call("visit-help",help,other,404);
  const tickets = await Promise.all([call("visit-help",help,patient),call("visit-help",help,patient)]);
  assert.equal(tickets[0].id,tickets[1].id);
  assert.equal((await call(receiptPath, undefined, patient)).support.id,tickets[0].id);
  const change = {appointmentId,expectedStart:snapshot.appointments[0].clinicStartMs,date:"1500/01/04",startTime:"10:00"};
  await call("move-visit",change,other,409);
  await call("move-visit",change,clinician,403);
  await call("move-visit",{...change,startTime:"03:00"},patient,400);
  assert.equal(+(await prisma.appointment.findUniqueOrThrow({where:{id:appointmentId}})).startAt,change.expectedStart);
  const room = {kind:"link",row:{appointmentId,meetingLink:"https://meeting.invalid/private-room"}};
  process.env.MEETING_ALLOWED_ORIGINS = "https://meeting.invalid";
  await call("workspace",[{ ...room,row:{appointmentId,meetingLink:"https://unknown.invalid/room"} }],clinician,400);
  await call("workspace",[room],clinician);
  await call("move-visit",change,patient);
  await call("workspace",[room],clinician,400);
  delete process.env.MEETING_ALLOWED_ORIGINS;
  await call("move-visit",change,patient,409);
  assert.equal(await prisma.scheduleChange.count(),1);
  assert.equal(await prisma.transaction.count(),1);
  const updatedReceipt=await call(receiptPath,undefined,patient);
  assert.notEqual(updatedReceipt.date,updatedReceipt.originalDate);
  await call("waiting",{doctorId:booking.doctorId,enabled:true},patient);
  assert.equal((await call("waiting",undefined,patient)).length,1);
  assert.equal((await call("waiting",undefined,other)).length,0);
  const {checkWaiting}=await import("../src/services/visit.service.js");
  await Promise.all([checkWaiting(),checkWaiting()]);
  assert.equal(await prisma.notification.count({where:{userId:patient.id,title:"وقت آزاد پیدا شد"}}),1);
  console.info("PASS private receipts, ticket deduplication, atomic move, one-shot waiting");
  await assert.rejects(checkSchema(true), /Development records/);
  assert.ok(!("patientPhone" in snapshot.appointments[0]));
  assert.equal(snapshot.patients.length, 1);
  assert.equal(snapshot.appointments[0].isPaid, true);
  await call("workspace", [{kind:"link",row:{appointmentId, meetingLink:"https://name@meet.invalid"}}], clinician, 400);
  await call("workspace", [{ kind: "note", row: { appointmentId, content: "آزمون" } }], clinician);
  assert.equal((await call("workspace", undefined, patient)).appointments[0].sessionNotes, undefined);
  const cancel = [{ kind: "status", row: { appointmentId, status: "cancelled" } }];
  await call("workspace", cancel, other, 400);
  await call("workspace", cancel, patient);
  assert.equal((await call("workspace", undefined, clinician)).appointments[0].status, "cancelled");
  await call("return-feedback",{appointmentId,reason:"TIME"},other,403);
  await call("return-feedback",{appointmentId,reason:"TIME"},patient);
  await call("return-feedback",{appointmentId,reason:null},patient);
  assert.equal((await call("partnership",undefined,clinician)).statement[0].net,0);
  assert.equal((await prisma.transaction.findFirstOrThrow()).status, "PAID");
  const notice = (await call("workspace", undefined, patient)).notifications[0];
  const beforeRead=await call("workspace/summary",undefined,patient);
  const noticeOnly=await call("workspace", [{ kind: "notification", row: { id: notice.id, isRead: true } }], patient);
  assert.ok(!("appointments" in noticeOnly)&&!("profile" in noticeOnly));
  assert.notEqual(beforeRead.noticeVersion,noticeOnly.noticeVersion);
  assert.equal(beforeRead.version,(await call("workspace/summary",undefined,patient)).version);
  await call("workspace/history",{section:"patients"},patient,403);
  const requestKey=randomUUID();
  const write=async(isRead:boolean)=>fetch(base+"/api/auth/workspace",{method:"PATCH",headers:{Origin:origin,Cookie:patient.cookie,
    "X-Account":String(patient.id),"Content-Type":"application/json","Idempotency-Key":requestKey},
    body:JSON.stringify([{kind:"notification",row:{id:notice.id,isRead}}])});
  const replay=await Promise.all([write(true),write(true)]);
  assert.ok(replay.every(r=>r.status===200));
  assert.equal((await write(false)).status,409);
  assert.equal(await prisma.commandReceipt.count({where:{requestId:requestKey}}),1);
  console.info("PASS notice-only response, tenant scope and idempotency");
  assert.equal((await call("workspace", undefined, patient)).notifications[0].isRead, true);
  await call("workspace", [{ kind: "patient-note", row: { patientId: user.profileId, content: "خصوصی" } }], clinician);
  assert.ok(!JSON.stringify(await call("workspace", undefined, patient)).includes("خصوصی"));
  const noRelation = (await call("session", undefined, other)).profileId;
  await call("workspace", [{ kind: "patient-note", row: { patientId: noRelation, content: "آزمون" } }], clinician, 400);
  await call("workspace", [{ kind: "preference", row: { key: "notificationSettings", value: {} } }], patient, 400);
  await call("workspace", [{ kind: "doctor-profile", row: { bio: "توضیح" } }], patient, 400);
  // Test adapter contract without external network calls or merchant credentials.
  const { reconcile } = await import("../src/services/checkout.service.js");
  const request = globalThis.fetch;
  const endpoint = "https://payment.invalid/gateway";
  process.env.PAYMENT_PROVIDER = "https";
  process.env.PAYMENT_URL = endpoint;
  process.env.PAYMENT_TOKEN = randomUUID();
  let bankStatus = "FAILED";
  let mismatch = "";
  let reusedReference: string | undefined;
  let initiations = 0;
  globalThis.fetch = async (url, init) => {
    if (url !== endpoint) return request(url, init);
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.amount, 100000);
    assert.equal(payload.currency, "IRT");
    if (payload.action === "initialize") initiations++;
    if (mismatch && payload.action === "verify") {
      return Response.json({...payload,status:"PAID", reference:"bad-" + payload.id,
        ...(mismatch === "amount" ? {amount:payload.amount + 1} : {currency:"IRR"})});
    }
    return Response.json({ ...payload, status: payload.action === "verify" ? bankStatus : "PENDING", reference: reusedReference ?? "test_" + payload.id });
  };
  try {
    const declined = { ...booking, requestId: randomUUID() };
    await call("checkout", declined, patient, 402);
    await call("checkout", declined, patient, 409);
    assert.equal((await paymentNotices()).length, 2);
    assert.equal((await paymentNotices())[1].appointmentId, null);
    assert.equal(await prisma.transaction.count(), 1);
    bankStatus = "PENDING";
    const pendingRequest = { ...booking, requestId: randomUUID() };
    await call("checkout", pendingRequest, patient);
    await call("checkout", pendingRequest, patient);
    await call("checkout", { ...pendingRequest, type: "changed" }, patient, 409);
    await call("checkout", { ...booking, requestId: randomUUID() }, other, 409);
    await call("availability",undefined,other,400);
    const held=await call("availability?service=individual&week=0&doctor="+booking.doctorId,undefined,other);
    assert.ok(held.availability.length<=7&&!/patientId|ownBooking|held/.test(JSON.stringify(held)));
    await call("workspace", [{kind:"schedule",row:{availableDays:[],availableTimes:[]}}],clinician,400);
    assert.equal(initiations, 2);
    bankStatus = "PAID";
    await prisma.checkout.updateMany({ where: { status: "PENDING" }, data: { nextCheck: new Date(0) } });
    await Promise.all([reconcile(), reconcile()]);
    assert.equal(await prisma.transaction.count(), 2);
    assert.equal(await prisma.checkout.count({ where: { status: "PAID" } }), 2);
    assert.equal((await paymentNotices()).length, 3);
    const settled = await prisma.appointment.findFirstOrThrow({ where: { status: "CONFIRMED" } });
    const id = settled.id;
    const report={action:"new",category:"COMPLAINT",appointmentId:id,note:"گزارش خصوصی آزمایشی"};
    await call("help",report,other,404);
    await call("help",{...report,note:"۱۲۳۴۵۶"},patient,400);
    const ticket=await call("help",report,patient);
    for(const who of [other,clinician]) {
      assert.equal((await call("help?ticket="+ticket.id,undefined,who)).items.length,0);
      await call("help",{action:"reopen",id:ticket.id,note:"بررسی دوباره"},who,404);
    }
    for(const category of ["ACCESS","CORRECT","RESTRICT"]){
      const request=await call("help",{action:"new",category,note:"اطلاعات حساب"},patient);
      assert.equal((await call("help?ticket="+request.id,undefined,patient)).items[0].escalated,true);
    }
    await call("help",{action:"new",category:"SETTLEMENT",note:"سهم جلسه",appointmentId:id},clinician);
    console.info("PASS private complaint, scoped visits and data requests");
    await call("workspace", [{ kind: "link", row: { appointmentId: id, meetingLink: "http://meeting.invalid" } }], clinician, 400);
    await call("workspace", [{ kind: "link", row: { appointmentId: id, meetingLink: "https://meeting.invalid" } }], clinician);
    assert.equal((await call("workspace", undefined, patient)).appointments[0].meetingLink, null);
    const complete = [{ kind: "status", row: { appointmentId: id, status: "completed" } }];
    await call("workspace", complete, clinician, 400);
    await prisma.appointment.update({ where: { id }, data: {
      startAt: new Date("2020-01-01T09:00:00Z"), endAt: new Date("2020-01-01T10:00:00Z"),
    } });
    await call("workspace", complete, clinician);
    const {pilotWeek}=await import("../src/services/growth.js");
    const start=new Date(Date.now()-86400000);
    const early=await pilotWeek(start,new Date(Date.now()+7*86400000));
    assert.equal(early.eligible,0);
    const mature=await pilotWeek(start,new Date(Date.now()+31*86400000));
    assert.ok(mature.eligible>0 && mature.orders>=2 && mature.completed>0 && mature.starts>=mature.completed);
    assert.ok(mature.channels.RETURN>0);
    assert.doesNotMatch(JSON.stringify(mature),/patientId|doctorId|phone|meetingLink|sessionNotes/);
    const statement=(await call("partnership",undefined,clinician)).statement;
    assert.equal(statement.find((r:{appointmentId:number})=>r.appointmentId===id).origin,"RETURN");
    const reportOptions={section:"financial",payment:"all"};
    await call("workspace/report",reportOptions,patient,403);
    const ledger=await call("workspace/report",reportOptions,clinician);
    assert.ok(ledger.stats.completed>=1&&ledger.stats.totalRevenue>=100000);
    assert.ok(ledger.items.some((row:{id:number})=>row.id===id));
    const range=await call("workspace/report",{...reportOptions,from:"2020-01-01",end:"2020-01-02",payment:"unpaid"},clinician);
    assert.equal(range.items.length,0);
    assert.equal(range.stats.paid,1);
    assert.equal(range.days[0].clinicStartMs,Date.UTC(2020,0,1));
    const from="2020-01-01";
    const calendar=await call("workspace/report",{section:"calendar",from},clinician);
    assert.ok(calendar.items.some((row:{id:number})=>row.id===id));
    assert.doesNotMatch(JSON.stringify(calendar),/sessionNotes|meetingLink|doctorNotes/);
    const review = [{ kind: "review", row: { appointmentId: id, rating: 5, textConsentVersion:1, comment: "آزمون خصوصی" } }];
    await call("workspace",[{kind:"review",row:{appointmentId:id,rating:5,comment:"متن بدون رضایت"}}],patient,400);
    await call("workspace", review, patient);
    await call("workspace", review, patient, 400);
    assert.equal((await publicDoctor()).averageRating, 5);
    assert.equal((await publicDoctor()).ratingCount, 1);
    assert.ok(!JSON.stringify(await publicDoctor()).includes("آزمون خصوصی"));
    const { moderateReview } = await import("../src/services/reviews.service.js");
    const pending = await prisma.review.findUniqueOrThrow({ where: {appointmentId:id} });
    assert.equal(pending.commentStatus, "PENDING");
    const decision = { reviewId:pending.id, status:"APPROVED", operator:"test-operator" };
    await call("workspace", [{kind:"moderate",row:{appointmentId:id,...decision}}],clinician,400);
    const decisions = await Promise.allSettled([moderateReview(decision),moderateReview(decision)]);
    assert.equal(decisions.filter(d=>d.status==="fulfilled").length,1);
    const moderated = await prisma.review.findUniqueOrThrow({where:{id:pending.id}});
    assert.ok(moderated.moderatedAt && moderated.approvedAt && moderated.moderatorId === decision.operator);
    assert.equal(await prisma.notification.count({where:{type:"REVIEW",appointmentId:id}}),1);
    assert.ok(!(await (await fetch(base+"/api/landing")).text()).includes("آزمون خصوصی"));
    assert.equal((await call("workspace",undefined,patient)).appointments[0].reviewStatus,"APPROVED");
    await call("workspace", [{ kind: "exercise", row: { appointmentId: id, title: "آزمون", type: "daily", priority: "medium" } }], clinician);
    const exercise = (await call("workspace", undefined, patient)).exerciseGroups[0].exercises[0];
    await call("workspace", [{ kind: "exercise-progress", row: { appointmentId: id, id: exercise.id, completed: true, difficult:true,feedback:"تست" } }], patient);
    const response=(await call("workspace", undefined, clinician)).appointments[0].exercises[0];
    assert.equal(response.completed,true);
    assert.equal(response.feedback,"تست");
    await call("workspace",[{kind:"exercise-delete",row:{appointmentId:id,id:exercise.id,version:0}}],clinician,409);
    await call("workspace",[{kind:"exercise-review",row:{appointmentId:id,id:exercise.id,version:response.version}}],clinician);
    reusedReference = (await prisma.checkout.findFirstOrThrow({ where: { provider: "https", status: "PAID" } })).reference!;
    const duplicate = { ...booking, requestId: randomUUID() };
    await call("checkout", duplicate, patient, 409);
    await call("checkout", duplicate, patient, 409);
    assert.equal(await prisma.checkout.count({ where: { reference: reusedReference } }), 1);
    assert.equal(await prisma.checkout.count({ where: { status: "REVIEW" } }), 1);
    reusedReference = undefined;
    bankStatus = "PENDING";
    await call("checkout", { ...booking, requestId: randomUUID() }, patient);
    await prisma.checkout.updateMany({ where: { status: "PENDING" }, data: { nextCheck: new Date(0), holdUntil: new Date(0) } });
    bankStatus = "PAID";
    await Promise.all([reconcile(), reconcile()]);
    assert.equal(await prisma.checkout.count({ where: { status: "REVIEW" } }), 2);
    assert.equal(await prisma.transaction.count(), 2);
    assert.equal(await prisma.appointment.count(), 2);
    const payments = await paymentNotices();
    assert.equal(payments.length, 5);
    assert.ok(payments.every(row => row.userId === patient.id));
    assert.equal(payments.filter(row => row.appointmentId !== null).length, 2);
    assert.equal((await call("workspace", undefined, patient)).notifications.filter((n: { type: string }) => n.type === "payment").length, 5);
    for (mismatch of ["amount","currency"]) {
      const requestId = randomUUID();
      await call("checkout",{ ...booking,requestId },patient,409);
      assert.equal((await call("payments/"+requestId,undefined,patient)).status,"REVIEW");
    }
    assert.equal(await prisma.appointment.count(),2);
    console.info("PASS duplicate receipt rollback, expired hold, patient-only payment notices and replay");
    console.info("PASS provider contract stub, failed payment, pending hold, concurrent reconciliation, links, completion, review and progress");
  } finally {
    globalThis.fetch = request;
    process.env.PAYMENT_PROVIDER = "sandbox";
  }
  await call("workspace", [{ kind: "schedule", row: { availableDays: ["شنبه"], availableTimes: ["24:00"] } }], clinician, 400);
  await call("workspace", [{ kind: "schedule", row: { availableDays: ["شنبه"], availableTimes: ["10:00","11:00"] } }], clinician);
  const card=(await call("workspace",undefined,patient)).doctors[0];
  assert.deepEqual(card.availableTimes,[]);
  assert.deepEqual(card.closedDates,[]);
  assert.deepEqual((await call("workspace",undefined,clinician)).profile.availableTimes,["۱۰:۰۰","۱۱:۰۰"]);
  const medication = { patientId: user.profileId, name: "آزمون", dosage: "test", frequency: "test", startDate: "1405/01/02", status: "completed" };
  await call("workspace", [{ kind: "medication", row: { ...medication, endDate: "1405/01/01" } }], clinician, 400);
  await call("workspace", [{kind:"medication",row:medication}],clinician,400);
  const savedMed=await prisma.medication.create({data:{patientId:user.profileId,doctorId:booking.doctorId,name:"test",dosage:"test",
    frequency:"test",startDate:new Date(0),notes:"private"}});
  const history=(await call("workspace",undefined,patient)).profile.medicationHistory;
  assert.equal(history.length,1);
  assert.ok(!("notes" in history[0]));
  assert.equal((await call("workspace",undefined,other)).profile.medicationHistory.length,0);
  const stop=[{kind:"medication-status",row:{id:savedMed.id,patientId:user.profileId,status:"stopped"}}];
  await call("workspace",stop,patient,400);
  await call("workspace",stop,clinician,400);
  const chart={patientId:user.profileId};
  await call("chart",chart,patient,403);
  await call("chart",{patientId:noRelation},clinician,403);
  assert.equal((await call("chart",chart,clinician)).medications[0].id,savedMed.id);
  assert.equal(await prisma.chartAccess.count(),1);
  const before=(await call("workspace",undefined,patient)).profile.formData;
  const report={...before,reportedMedications:"self-report",shareMedicationReport:false};
  await call("workspace",[{kind:"profile",row:report}],patient);
  assert.equal((await call("chart",chart,clinician)).reportedMedications,"");
  await call("workspace",[{kind:"profile",row:{...report,shareMedicationReport:true}}],patient);
  assert.equal((await call("chart",chart,clinician)).reportedMedications,"self-report");
  assert.ok(!JSON.stringify(await call("workspace",undefined,clinician)).includes("self-report"));
  await call("workspace",[{kind:"patient-note",row:{...chart,version:0,content:"stale"}}],clinician,409);

  const schedule = { availableDays: ["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"], availableTimes:["10:00","11:00"] };
  await call("workspace", [{ kind:"schedule", row:{ ...schedule, closedDates:["۱۵۰۰/۱۳/۰۳"] } }],clinician,400);
  const holiday = listed.availability[2].date;
  await call("workspace", [{ kind:"schedule", row:{ ...schedule, closedDates:["۱۵۰۰/۰۱/۰۳", holiday] } }],clinician);
  assert.ok(!(await publicDoctor()).availability.some((d: { date: string }) => d.date === holiday));
  for(const week of [0,1]){
    const scoped=await call("availability?service=individual&week="+week+"&doctor="+booking.doctorId,undefined,patient);
    assert.ok(!scoped.availability.some((d:{date:string})=>d.date===holiday));
  }
  await call("checkout", { ...booking, requestId:randomUUID() }, patient, 400);
  await call("workspace", [{ kind:"schedule", row:{ ...schedule, closedDates:[] } }],clinician);
  await call("checkout", { ...booking, requestId:randomUUID() }, patient);
  const policy = { ...schedule, maxSessionHours:1, breakHours:1, pricePerHour:100000 };
  await call("workspace", [{kind:"schedule",row:{ ...policy, maxSessionHours:4 }}],clinician,400);
  await call("workspace", [{kind:"schedule",row:policy}],clinician);
  await call("checkout",{ ...booking, requestId:randomUUID(), date:"1500/01/05", endTime:"12:00", expectedAmount:200000 },patient,400);
  await call("checkout",{ ...booking, requestId:randomUUID(), startTime:"11:00", endTime:"12:00" },other,409);
  await call("workspace", [{kind:"schedule",row:{ ...policy, maxSessionHours:3, breakHours:0 }}],clinician);
  const upcoming = await prisma.appointment.findFirstOrThrow({ where:{status:"CONFIRMED"} });
  const { processAppointmentFollowups } = await import("../src/services/appointmentFollowups.service.js");
  const notices = () => prisma.notification.findMany({ where:{ appointmentId:upcoming.id, type:"REMINDER" } });
  await processAppointmentFollowups(new Date(+upcoming.startAt - 3600000));
  assert.equal((await notices()).length, 0);
  await Promise.all([0,1].map(() => processAppointmentFollowups(new Date(+upcoming.startAt - 1800000))));
  const reminder = (await notices())[0];
  assert.equal(reminder.userId, clinician.id);
  const read = [{kind:"notification",row:{id:reminder.id,isRead:true}}];
  await call("workspace",read,patient,400);
  await call("workspace",read,clinician);
  await processAppointmentFollowups(new Date(+upcoming.startAt - 60000));
  assert.equal((await notices()).length, 1);
  assert.ok((await notices())[0].readAt);
  const preferences = (await call("workspace",undefined,patient)).preferences.notificationSettings;
  const reminders = (enabled:boolean) => call("workspace",[{kind:"preference",row:{
    key:"notificationSettings",value:{...preferences,sessionReminder:{...preferences.sessionReminder,enabled,timing:2}},
  }}],patient);
  await reminders(true);
  const savedAppointment = () => prisma.appointment.findUniqueOrThrow({where:{id:upcoming.id}});
  assert.equal((await savedAppointment()).patientReminderAt?.getTime(), +upcoming.startAt-7200000);
  await reminders(false);
  assert.equal((await savedAppointment()).patientReminderAt, null);
  await reminders(true);
  process.env.NEUTRAL_SMS="enabled";
  process.env.SMS_URL="https://mock.invalid/sms";
  process.env.SMS_TOKEN="synthetic";
  await call("help",{action:"sms",accepted:true,version:1},patient);
  await Promise.all([0,1].map(()=>processAppointmentFollowups(new Date(+upcoming.startAt-7200000))));
  const {drainReminders}=await import("../src/services/neutralSms.js");
  const queued=await prisma.deliveryReceipt.findFirstOrThrow({where:{channel:"REMINDER"}});
  const cancelled=await prisma.appointment.findFirstOrThrow({where:{status:"CANCELLED"}});
  await prisma.deliveryReceipt.create({data:{channel:"REMINDER",status:"QUEUED",dedup:"visit-"+cancelled.id+"-"+Number(cancelled.startAt)}});
  let neutral=0;
  globalThis.fetch=async(url,init)=>{
    assert.equal(String(url),process.env.SMS_URL);
    const body=JSON.parse(String(init?.body));
    assert.equal(body.idempotencyKey,queued.dedup);
    assert.doesNotMatch(body.text,/https|جلسه|درمان|روان/);
    neutral++;
    return Response.json({accepted:true,cost:25});
  };
  try{await Promise.all([drainReminders(),drainReminders()]);}finally{globalThis.fetch=request;}
  assert.equal(neutral,1);
  assert.equal((await prisma.deliveryReceipt.findUniqueOrThrow({where:{id:queued.id}})).cost,25);
  assert.equal(await prisma.deliveryReceipt.count({where:{status:"SKIPPED"}}),1);
  await call("help",{action:"sms",accepted:false,version:1},patient);
  delete process.env.NEUTRAL_SMS;
  console.info("PASS separate neutral SMS, deduplication, cost and cancellation");
  await reminders(true);
  await processAppointmentFollowups(new Date(+upcoming.startAt-60000));
  assert.equal((await notices()).filter(n=>n.userId===patient.id).length,1);
  console.info("PASS answer storage choice, concurrent moderation and preference-driven patient reminder");
  console.info("PASS private medication history, end of course, closures, held slots and persistent link reminder");

  const workshop = await prisma.workshop.create({data:{title:"کارگاه آزمایشی",price:0,capacity:1,scheduledAt:new Date("2099-01-02"),startTime:"۱۰:۰۰",registrationOpen:true}});
  const commentPath = "workshops/comments";
  const message = {workshopId: workshop.id, body:"  نظر آزمایشی  "};
  await call(commentPath,message,undefined,401);
  await call(commentPath,{...message,body:" "},patient,400);
  await call(commentPath,{...message,authorId:other.id},patient,400);
  const comment = await call(commentPath,message,patient);
  assert.equal(comment.body, message.body.trim());
  const commentRead = "workshops/"+workshop.id+"/comments";
  assert.deepEqual((await call(commentRead,undefined,patient)).items,[comment]);
  const anon = await (await fetch(base+"/api/landing/"+commentRead)).json();
  assert.deepEqual(anon.data.items,[{id:comment.id,body:comment.body,createdAt:comment.createdAt,mine:false}]);
  await call(commentPath+"/remove",{commentId:comment.id},other,404);
  await call(commentPath+"/remove",{commentId:comment.id},patient);
  assert.deepEqual((await call(commentRead,undefined,patient)).items,[]);
  const recording = await prisma.podcast.create({data:{title:"test",publishedAt:new Date(0),durationSeconds:2,
    transcript:[{at:1,text:"b",extra:42},{at:0,text:"a"},{at:2,text:"past end"}]}});
  const transcriptEndpoint = base+"/api/landing/podcasts/"+recording.id+"/transcript";
  assert.deepEqual((await (await fetch(transcriptEndpoint)).json()).data,[{at:0,text:"a"},{at:1,text:"b"}]);
  await prisma.podcast.update({where:{id:recording.id},data:{publishedAt:new Date("2099-01-01")}});
  assert.equal((await fetch(transcriptEndpoint)).status,404);
  console.log("PASS workshop comment ownership, public projection and podcast transcript");
  const seat = {workshopId: workshop.id, register:true};
  await call("workshops", seat, clinician, 403);
  const attempts = await Promise.all([patient,other].map(async auth => {
    const response = await fetch(base+"/api/auth/workshops", {method:"POST",body:JSON.stringify(seat),
      headers:{Origin:origin,"Content-Type":"application/json",Cookie:auth.cookie,"X-Account":String(auth.id)}});
    return response.status;
  }));
  assert.deepEqual([...attempts].sort(),[200,409]);
  const winner = attempts[0] === 200 ? patient : other;
  const loser = attempts[0] === 200 ? other : patient;
  await call("workshops",seat,winner);
  assert.deepEqual(await call("workshops",undefined,winner),[workshop.id]);
  assert.deepEqual(await call("workshops",undefined,loser),[]);
  assert.equal((await prisma.workshop.findUniqueOrThrow({where:{id:workshop.id}})).registered,1);
  await call("workshops",{...seat,register:false},loser);
  for (let i=0;i<2;i++) await call("workshops",{...seat,register:false},winner);
  assert.equal((await prisma.workshop.findUniqueOrThrow({where:{id:workshop.id}})).registered,0);
  await prisma.workshop.update({where:{id:workshop.id},data:{price:1}});
  await call("workshops",seat,loser,409);
  await prisma.workshop.update({where:{id:workshop.id},data:{price:0,registrationOpen:false}});
  await call("workshops",seat,loser,409);
  await prisma.workshop.update({where:{id:workshop.id},data:{registrationOpen:true}});
  const listing = (await (await fetch(base+"/api/landing")).json()).data;
  assert.ok(listing.workshops.some((item:{registrationOpen:boolean}) => item.registrationOpen));
  assert.ok(!JSON.stringify(listing).includes("patientId"));
  await prisma.otpChallenge.update({where:{phone},data:{issuedAt:new Date(0)}});
  const secondSession = await login(phone);
  const info = await call("sessions",undefined,patient);
  assert.equal(info.others,1);
  assert.ok(!("digest" in info));
  assert.equal((await call("sessions/revoke-others",{},patient)).count,1);
  await call("session",undefined,secondSession,401);
  await call("session",undefined,other);
  await call("session",undefined,patient);
  console.info("PASS final seat race, cancellation, retries, closed and paid workshops, scoped session revocation");
  await call("logout", {}, patient);
  await call("session", undefined, patient, 401);
  const limited = { phone: "9001234569", purpose: "login" };
  await call("otp", limited, undefined, 202);
  const wrong = codes.get(limited.phone) === "000000" ? "000001" : "000000";
  for (let i = 0; i < 5; i++) await call("verify", { ...limited, code: wrong }, undefined, 401);
  await call("verify", { ...limited, code: codes.get(limited.phone) }, undefined, 401);
  await prisma.authSession.updateMany({ where: { userId: other.id }, data: { expiresAt: new Date(0) } });
  await call("session", undefined, other, 401);
  console.info("PASS sandbox settlement, ownership, cancellation, private notes, notifications, logout, expiration and limits");
  const expired = { phone: "9001234572", purpose: "signup" };
  await call("otp", expired, undefined, 202);
  await prisma.otpChallenge.update({ where: { phone: expired.phone }, data: { issuedAt: new Date(0), expiresAt: new Date(0) } });
  await call("verify", { ...expired, adultTermsVersion:1, code: codes.get(expired.phone), username: "تست" }, undefined, 401);
  await call("otp", expired, undefined, 202);
  const concurrent = { ...expired, adultTermsVersion:1, username: "تست", code: codes.get(expired.phone) };
  const responses = await Promise.all([1, 2].map(() => fetch(base + "/api/auth/verify", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(concurrent),
  })));
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 401]);
  assert.equal(await prisma.user.count({ where: { phone: expired.phone } }), 1);
  console.info("PASS OTP expiry, resend and concurrent signup");
  const phone2 = "9001234580";
  await provisionClinician({...profile, phone:phone2});
  const {issue, verify} = await import("../src/services/auth.service.js");
  const proof = { phone:phone2, purpose:"login" };
  const issued = await Promise.allSettled([issue(proof),issue(proof)]);
  assert.equal(issued.filter(item=>item.status==="fulfilled").length,1);
  assert.ok(issued.some(item=>item.status==="rejected" && item.reason.status===429));
  const signed = await verify({...proof,code:codes.get(proof.phone)});
  const unrelated = {cookie:"rk="+signed.token,id:signed.account.userId};
  const isolated = await call("workspace",undefined,unrelated);
  assert.equal(isolated.patients.length,0);
  assert.equal(isolated.appointments.length,0);
  await call("workspace", [{kind:"note",row:{appointmentId,content:"test"}}], unrelated, 400);
  await call("workspace", [{kind:"patient-note",row:{patientId:user.profileId,content:"test"}}], unrelated, 400);
  await prisma.appointment.create({ data: { patientId:user.profileId, doctorId:signed.account.profileId,
    type:"fixture",status:"CANCELLED",startAt:new Date("2020-01-01T10:00:00Z"),endAt:new Date("2020-01-01T11:00:00Z"),
    durationMinutes:60 }});
  const related = await call("workspace",undefined,unrelated);
  // Explicitly document the historical relationship policy and the stricter note boundary.
  assert.equal(related.patients.length,1);
  assert.deepEqual(Object.keys(related.patients[0]).sort(),["id","name","status"]);
  assert.equal((await call("chart",chart,unrelated)).doctorNotes,"");
  assert.ok(!JSON.stringify(related).includes("خصوصی"));
  assert.ok(related.appointments.every((a:{id:number})=>a.id!==appointmentId));
  await call("workspace", [{kind:"note",row:{appointmentId,content:"test"}}], unrelated, 400);
  await call("workspace", [{kind:"patient-note",row:{patientId:user.profileId,content:"second-only"}}], unrelated);
  const originalDoctor=await call("workspace",undefined,clinician);
  assert.ok(!JSON.stringify(originalDoctor).includes("second-only"));
  assert.equal((await call("chart",chart,clinician)).doctorNotes,"خصوصی");
  console.info("PASS historical access boundary and private notes for two clinicians sharing a patient");
  console.info("PASS concurrent OTP issuance, clinician separation, projections, production data guard");
  }
  }
} finally {
  server.close();
  await prisma.$disconnect();
}
