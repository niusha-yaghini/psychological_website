import { readFileSync } from "node:fs";
// Only two new MySQL containers created here. Never accept a database target from the environment.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer, request, Agent } from "node:https";
import { setTimeout as wait } from "node:timers/promises";

const started = performance.now();
const secret = () => randomBytes(32).toString("hex");
const containers = [];
const env = { ...process.env, MYSQL_DATABASE: "rk_rehearsal", MYSQL_ROOT_PASSWORD: secret() };
const run = (bin, args, input, allowFailure = false) => {
  const r = spawnSync(bin, args, { env, input, windowsHide: true, timeout: 90000, maxBuffer: 16 * 1024 ** 2 });
  if (r.status !== 0) {
    if (allowFailure) return null;
    if (bin==="docker") console.error(r.stderr.toString().match(/ERROR \d+ .*?at line \d+/)?.[0] ?? "Container step failed");
    throw new Error("Rehearsal failed at " + bin + " " + args[0] + " " + String(r.status));
  }
  return r.stdout;
};
const docker = (...args) => run("docker",args);
const db = (container, query, retry = false) => run("docker", ["exec","-i",container,"sh","-c",
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=tcp --batch -N --default-character-set=utf8mb4 rk_rehearsal'],query,retry);
const script=readFileSync(new URL("../../ops/dump.sh",import.meta.url),"utf8").replaceAll("\r","");
const dump = id => run("docker",["exec","-i",id,"bash","-c",
  'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; bash -s -- rk_rehearsal --order-by-primary'],script);
const create = () => {
  const id = docker("run","-d","--name","rk-rehearse-" + secret().slice(0,10),"-p","127.0.0.1::3306",
    "-e","MYSQL_ROOT_PASSWORD","-e","MYSQL_DATABASE","mysql:8.4").toString().trim();
  assert.match(id,/^[a-f0-9]{64}$/);
  containers.push(id);
  return id;
};
const url = (id, user, password) => {
  const endpoint = docker("port",id,"3306/tcp").toString().trim();
  assert.match(endpoint,/^127\.0\.0\.1:\d+$/);
  return "mysql://" + user + ":" + password + "@" + endpoint + "/rk_rehearsal";
};
const cli = (...args) => run(process.execPath,["node_modules/prisma/build/index.js",...args]);
let server, agent, prisma;
try {
  const source = create(), target = create();
  for (const id of containers) {
    for(let i=0;i<90;i++) {
      if (db(id, "SELECT 1;", true)) break;
      await wait(1000);
    }
    assert.equal(db(id,"SHOW TABLES;").length,0);
  }
  env.DATABASE_URL = url(source,"root",env.MYSQL_ROOT_PASSWORD);
  env.SHADOW_DATABASE_URL = env.DATABASE_URL + "_shadow";
  cli("migrate","deploy");
  db(source, "INSERT INTO User(id,phone,role,isActive,isVerified,updatedAt) VALUES (1,'9005551111','PATIENT',1,1,NOW()),(2,'9005551112','DOCTOR',1,1,NOW());" +
    "INSERT INTO Patient(id,userId,fullName,updatedAt) VALUES (1,1,'نمونه',NOW());" +
    "INSERT INTO Doctor(id,userId,fullName,specialty,updatedAt) VALUES (1,2,'نمونه','آزمون',NOW());" +
    "INSERT INTO Appointment(id,doctorId,patientId,type,startAt,endAt,durationMinutes,status,updatedAt) VALUES (1,1,1,'test','2099-01-01 10:00','2099-01-01 11:00',60,'CONFIRMED',NOW());" +
    "INSERT INTO Transaction(appointmentId,amount,status,bookingKey,updatedAt) VALUES(1,12345,'PAID','synthetic',NOW());");
  const restoreStart = performance.now();
  const snapshot = dump(source);
  assert.ok(snapshot.length > 1024);
  db(target,snapshot);
  // MySQL can expand explicit COLLATE clauses with a redundant CHARACTER SET after restore.
  const columns = "SELECT TABLE_NAME,COLUMN_NAME,COLUMN_TYPE,CHARACTER_SET_NAME,COLLATION_NAME FROM information_schema.columns WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,ORDINAL_POSITION;";
  assert.ok(db(source,columns).equals(db(target,columns)), "restored column definitions differ");
  const canonical = bytes => bytes.toString("utf8").split("\n").map(line => line.startsWith("  "+String.fromCharCode(96))
    ? line.replace(" CHARACTER SET utf8mb4 COLLATE utf8mb4_", " COLLATE utf8mb4_") : line).join("\n");
  assert.ok(canonical(snapshot) === canonical(dump(target)), "restored schema and data differ");
  env.DATABASE_URL = url(target,"root",env.MYSQL_ROOT_PASSWORD);
  env.SHADOW_DATABASE_URL = env.DATABASE_URL + "_shadow";
  cli("migrate","status");
  cli("migrate","diff","--from-config-datasource","--to-schema","prisma/schema.prisma","--exit-code");
  assert.equal(db(target,"SELECT COUNT(*) FROM Appointment a JOIN Transaction t ON t.appointmentId=a.id WHERE a.status='CONFIRMED' AND t.amount=12345;").toString().trim(), "1");
  console.info("PASS independent MySQL restore, column metadata and canonical dump equality, schema drift, appointment and transaction");
  console.info("RESTORE_MS", Math.round(performance.now()-restoreStart));
  const pass = secret();
  db(target, "CREATE USER 'app'@'%' IDENTIFIED BY '" + pass + "'; GRANT SELECT,INSERT,UPDATE,DELETE ON rk_rehearsal.* TO 'app'@'%';");
  Object.assign(process.env,{ NODE_ENV:"production", TEST_DATABASE_URL:"", LOCAL_FIXED_OTP:"", LOCAL_ADMIN_LOGIN:"",
    SITE_TEMPLATE:"../frontend/dist/index.html", DATABASE_URL:url(target,"app",pass), FRONTEND_ORIGIN:"https://localhost",
    OTP_SECRET:secret(), OTP_PROVIDER:"https", SMS_URL:"https://sms.invalid", SMS_TOKEN:secret(),
    PAYMENT_PROVIDER:"https", PAYMENT_URL:"https://payment.invalid", PAYMENT_TOKEN:secret(), PAYMENT_REDIRECT_ORIGIN:"https://bank.invalid",
    ENABLE_DEMO_API:"false", ENABLE_PRIMARY_DEMO_API:"false", TRUST_LOOPBACK_PROXY:"false" });
  const {validateRuntime} = await import("../dist/config/runtime.js");
  validateRuntime(process.env);
  // Run the real entry point in a child. Deliver SIGTERM through Node for Windows portability.
  const lifecycle = spawnSync(process.execPath,["--input-type=module","-e", `
    import { createServer } from "node:net";
    import { once } from "node:events";
    import { setTimeout as wait } from "node:timers/promises";
    const probe = createServer();
    probe.listen(0,"127.0.0.1");
    await once(probe,"listening");
    const port = probe.address().port;
    await new Promise(resolve=>probe.close(resolve));
    process.env.PORT = String(port);
    await import("./dist/server.js");
    for(let i=0; i<100; i++) {
      const ready = await fetch("http://127.0.0.1:"+port+"/ready").catch(()=>null);
      if(ready?.ok && (await ready.json()).success && process.listenerCount("SIGTERM")) {
        process.emit("SIGTERM");
        console.info("SIGNAL_SENT");
        break;
      }
      await wait(100);
    }
  `], {env: process.env,timeout:25000,windowsHide:true});
  assert.equal(lifecycle.status,0);
  assert.ok(lifecycle.stdout.toString().includes("SIGNAL_SENT"));
  assert.equal(lifecycle.stderr.length,0);
  console.info("PASS compiled server startup, readiness and Node SIGTERM handler");
  const {default:app} = await import("../dist/app.js");
  ({prisma} = await import("../dist/config/prisma.js"));
  const {hash} = await import("../dist/utils/otp.js");
  const value = secret();
  await prisma.authSession.create({data:{digest:hash(value),userId:1,issuedRole:"PATIENT",expiresAt:new Date(Date.now()+60000)}});
  docker("exec",target,"openssl","req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost",
    "-addext","subjectAltName=IP:127.0.0.1","-keyout","/tmp/rk-key","-out","/tmp/rk-cert");
  const cert = docker("exec",target,"cat","/tmp/rk-cert");
  const key = docker("exec",target,"cat","/tmp/rk-key");
  server=createServer({key,cert},app);
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  agent=new Agent({ca:cert,keepAlive:true,maxSockets:10});
  const call = (path,post=false) => new Promise((resolve,reject) => {
    const req = request({agent,hostname:"127.0.0.1",port:server.address().port,path,method:post?"POST":"GET",
      headers:{Origin:"https://localhost","Content-Type":"application/json",Cookie:"__Host-rk="+value,"X-Account":"1"}},
      response => { response.setEncoding("utf8"); let body=""; response.on("data", part=>{body+=part;});
        response.on("end",()=>resolve({status:response.statusCode,headers:response.headers,body})); });
    req.on("error",reject);
    req.setTimeout(10000,()=>req.destroy(new Error("timeout")));
    req.end(post?JSON.stringify(post===true?{}:post):undefined);
  });
  assert.equal((await call("/api/dev-auth/workspace")).status,404);
  const page = await call("/doctors");
  assert.equal(page.status,200);
  assert.match(page.body,/href="https:\/\/localhost\/doctors"/);
  assert.match(page.body,/src="\/assets\//);
  assert.equal((await call("/doctors/1")).status,404);
  assert.equal((await call("/unknown")).status,404);
  assert.equal((await call("/metrics")).status,404);
  const patient=await call("/api/auth/workspace");
  assert.equal(patient.status,200);
  assert.equal(JSON.parse(patient.body).data.appointments[0].id,1);
  assert.equal(patient.headers["cache-control"],"no-store");
  assert.equal((await call("/ready")).status,200);
  const {checkSchema} = await import("../dist/services/readiness.js");
  await checkSchema();
  const counters=()=>Object.fromEntries(db(target,
    "SHOW GLOBAL STATUS WHERE Variable_name IN ('Com_select','Threads_connected','Questions','Slow_queries','Innodb_row_lock_waits');"
  ).toString().trim().split("\n").map(line=> {
    const [name,value]=line.split("\t");
    return [name, Number(value)];
  }));
  async function measure(name,paths,count=12,parallel=10) {
    const times=[];
    const initial=counters();
    const usage=process.cpuUsage(), mem=process.memoryUsage(), start=performance.now();
    let errors=0, bytes=0, peak=mem.rss;
    await Promise.all(Array.from({length:parallel},async(_,worker)=> {
      for(let i=0;i<count;i++) {
        const tick=performance.now();
        const res=await call(paths[(i+worker)%paths.length]);
        times.push(performance.now()-tick);
        if(res.status!==200||JSON.parse(res.body).success!==true) errors++;
        bytes+=Buffer.byteLength(res.body);
        peak=Math.max(peak,process.memoryUsage.rss());
      }
    }));
    const wallMs=performance.now()-start, cpu=process.cpuUsage(usage), after=process.memoryUsage();
    const end=counters();
    times.sort((a,b)=>a-b);
    const round=v=>Math.round(v*100)/100;
    const quantile=p=>round(times[Math.ceil(times.length*p)-1]);
    const mb=n=>round(n/1048576);
    console.info("MEASURE",JSON.stringify({name,requests:times.length,parallel,errors,wallMs:round(wallMs),
      rps:round(times.length*1000/wallMs),meanMs:round(times.reduce((a,b)=>a+b,0)/times.length),
      p50:quantile(.5),p95:quantile(.95),p99:quantile(.99),max:quantile(1),
      avgBytes:Math.round(bytes/times.length),cpuMs:round((cpu.system+cpu.user)/1000),
      rssMiB:[mb(mem.rss),mb(peak),mb(after.rss)],heapMiB:[mb(mem.heapUsed),mb(after.heapUsed)],
      dbDelta:Object.fromEntries(Object.keys(initial).map(key=>[key,end[key]-initial[key]])),connections:end.Threads_connected}));
    assert.equal(errors,0);
    assert.equal(times.length,count*parallel);
  }
  await measure("public",["/health/db","/api/landing","/api/onboarding"]);
  await measure("patient",["/api/auth/workspace"]);
  // Increase related cardinality to expose per-row queries and unbounded response growth.
  await prisma.appointment.createMany({data:Array.from({length:49}, (_,day)=>({
    patientId:1,doctorId:1,status:"COMPLETED",type:"fixture",durationMinutes:60,
    startAt:new Date(Date.UTC(2020,0,1+day,10)),endAt:new Date(Date.UTC(2020,0,1+day,11)),
  }))});
  const existingNotices=await prisma.notification.count({where:{userId:1}});
  await prisma.notification.createMany({data:Array.from({length:100}, ()=>({
    userId:1,type:"SYSTEM",title:"test",message:"test",
  }))});
  const larger=JSON.parse((await call("/api/auth/workspace")).body).data;
  // The initial window includes pinned upcoming visits. Verify the entire restored history by unique ID.
  assert.equal(larger.appointments.length,41);
  assert.equal(larger.notifications.length,40);
  for (const [section,cursor,count] of [["appointments","visitCursor",50],["notifications","noticeCursor",existingNotices+100]]) {
    const ids=new Set(larger[section].map(row=>row.id));
    let before=larger[cursor];
    while(before){
      const result=await call("/api/auth/workspace/history",{section,before});
      assert.equal(result.status,200);
      const page=JSON.parse(result.body).data;
      for(const row of page[section]) ids.add(row.id);
      assert.ok(!page[cursor] || page[cursor]<before);
      before=page[cursor];
    }
    assert.equal(ids.size,count);
  }
  await measure("patient-history",["/api/auth/workspace"]);
  const logout=await call("/api/auth/logout",true);
  assert.equal(logout.status,200);
  assert.match(logout.headers["set-cookie"][0],/HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await call("/api/auth/workspace")).status,401);
  console.info("REHEARSAL_MS",Math.round(performance.now()-started));
  console.info("PASS compiled HTTPS, ready, cookie revocation, disabled demo and load");
} finally {
  agent?.destroy();
  server?.close();
  if (prisma) await prisma.$disconnect();
  for (const id of containers) docker("stop",id);
}

