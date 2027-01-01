import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {preview} from "vite";
import {fileURLToPath} from "node:url";

const port=5193;
const site=await preview({root:fileURLToPath(new URL("../",import.meta.url)),preview:{port,strictPort:true,host:"localhost"}});
let browser;
try{
  browser=await chromium.launch({channel:"chrome",headless:true});
  const p=await browser.newPage({viewport:{width:320,height:700},baseURL:"http://localhost:"+port});
  p.setDefaultTimeout(6000);
  const profile={role:"DOCTOR",userId:1,limited:true};
  let offline=true,correction=false,release;
  const pending=new Promise(r=>{release=r;});
  await p.route("**/api/auth/session",route=>offline?route.abort():route.fulfill({json:{success:true,data:profile}}));
  await p.route("**/api/auth/application",async route=>{
    await pending;
    await route.fulfill({json:{success:true,data:{state:correction?"CORRECTION":"PENDING"}}});
  });
  await p.route("**/api/auth/partnership",route=>route.fulfill({json:{success:true,data:{tier:"GOLD"}}}));
  await p.goto("/plans#compare");
  await p.getByText(/ارتباط با حساب برقرار نشد/).first().waitFor();
  await p.getByRole("table").waitFor();
  offline=false;
  await p.reload();
  await p.getByText("بررسی وضعیت حساب…").first().waitFor();
  release();
  await p.getByText("پیگیری درخواست",{exact:true}).first().waitFor();
  correction=true;
  await p.reload();
  await p.getByText("تکمیل مدارک",{exact:true}).first().waitFor();
  profile.limited=false;
  await p.reload();
  await p.getByText("ورود به پنل طلایی",{exact:true}).first().waitFor();
  profile.role="PATIENT";
  await p.reload();
  await p.getByText(/اکنون با حساب مراجع/).first().waitFor();
  await p.locator("summary").first().focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator("details[open]").count(),1);
  for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:790});
    for(const zoom of [1,2]){
      await p.locator("main").evaluate((el,n)=>el.style.zoom=String(n),zoom);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+" at "+zoom);
    }
  }
  console.info("PASS offline, slow response, account CTAs, keyboard, 100% and 200% content zoom");
}finally{await browser?.close();site.httpServer.close();}
