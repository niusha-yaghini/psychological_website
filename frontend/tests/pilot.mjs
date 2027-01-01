import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:320,height:660}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(new URL("../../pilot/index.html",import.meta.url).href);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:720});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  for(const select of await page.locator("#survey select").all())await select.selectOption({index:1});
  await page.locator("#timer").click();
  await page.locator("#pause").click();
  await page.locator("#stop").click();
  await page.getByText("ثبت نتیجهٔ بی‌نام").click();
  assert.match(await page.locator("#sample").innerText(),/روان‌شناس ۱/);
  await page.locator("#undo").click();
  await page.locator("#file").setInputFiles({name:"week.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({
    start:"2026-10-01",orders:4,active:1,listed:2,slots:8,completed:1,starts:3,returned:0,eligible:0,
    complaints:0,cases:0,answered:0,responseMinutes:null,channels:{PERSONAL:1},preferences:{},reasons:{}
  }))});
  await page.getByText(/هنوز قابل محاسبه نیست/).waitFor();
  for(const input of await page.locator("#costs input:not([name=orders])").all())await input.fill("1");
  await page.getByText("محاسبهٔ هفته").click();
  assert.match(await page.locator("#summary").innerText(),/کل هزینه ۸/);
  await page.locator("#cost summary").click();
  for(const [key,value] of Object.entries({percent:5,cap:300,subscriptions:500,variable:100,sessions:"۰،۵۰۰۰،۱۰۰۰۰"})){
    await page.locator('[name="'+key+'"]').fill(String(value));
  }
  await page.getByText("محاسبهٔ فرضی").click();
  assert.match(await page.locator("#forecast").innerText(),/سهم جلسات ۵۵۰/);
  assert.deepEqual(errors,[]);
  console.info("PASS offline interviews, cost model, fee cap, missing cohort and four viewports");
}finally{await browser.close();}
