// Start from backend after installing both applications. No database fallback.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const target = new URL(process.env.TEST_DATABASE_URL ?? "");
assert.ok(target.protocol === "mysql:" && ["127.0.0.1","localhost"].includes(target.hostname)
  && /^\/[a-zA-Z0-9_]+_test$/.test(target.pathname) && !target.search && !target.hash, "Expected an isolated loopback *_test server");
const npm = process.env.npm_execpath;
assert.ok(npm, "Run with npm run verify");
const env = { ...process.env, DATABASE_URL:target.href, SHADOW_DATABASE_URL:target.href+"_shadow",
  VITE_API_BASE_URL:"/api",VITE_DEMO:"false",ENABLE_DEMO_API:"false",ENABLE_PRIMARY_DEMO_API:"false" };
const frontend = fileURLToPath(new URL("../../frontend/",import.meta.url));
const backend = fileURLToPath(new URL("../",import.meta.url));
function run(cwd,...args) {
  execFileSync(process.execPath, args, {cwd, env, windowsHide:true, stdio:"inherit"});
}
for (const step of ["lint","test","build"]) run(frontend,npm,"run",step);
const assets=frontend+"dist/assets/";
for(const entry of readdirSync(assets).filter(name=>name.endsWith(".js"))) {
  if (/dev-auth|X-Demo-Phone|demoPayment|sessionStorage/.test(readFileSync(assets+entry,"utf8")))
    throw new Error("Development selector in production JS " + entry);
}
console.info("PASS production frontend selector exclusion");
for (const step of ["generate","validate"]) run(backend,"node_modules/prisma/build/index.js",step);
for (const step of ["typecheck","build","test","test:admin","test:local-clinic","test:browser","test:admin-browser"]) run(backend,npm,"run",step);
console.info("PASS package gates, isolated database suites and browser");

