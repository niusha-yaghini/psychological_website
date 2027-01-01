import assert from "node:assert/strict";
const origin=process.argv[2];
assert.ok(new URL(origin).origin===origin && origin.startsWith("https://"));
const get=(path,base=origin)=>fetch(base+path,{redirect:"manual",signal:AbortSignal.timeout(15000)});
const www=await get("/doctors",origin.replace("https://","https://www."));
assert.equal(www.status,308);
assert.equal(www.headers.get("location"),origin+"/doctors");
for(const path of ["/health","/metrics","/ready","/missing","/api/not-a-route"])
  assert.equal((await get(path)).status,404,path);
const page=await get("/doctors");
assert.equal(page.status,200);
assert.ok(page.headers.has("strict-transport-security"));
const html=await page.text();
assert.ok(html.includes('rel="canonical" href="'+origin+'/doctors"'));
const asset=html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
assert.ok(asset && (await get(asset)).ok);
assert.equal((await get("/api/auth/session")).status,401);
assert.equal((await get("/sitemap.xml")).status,200);
console.info("PASS HTTPS, redirect, internal isolation, SPA, asset, sitemap and authentication");
