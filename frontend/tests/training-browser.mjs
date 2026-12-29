import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright-core";
import {preview} from "vite";
import {inspect} from "./viewports.mjs";

export async function inspectTraining(api,origin,cookie,password,client) {
  const port=Number(new URL(origin).port);
  assert.equal(new URL(origin).hostname,"localhost");
  const site=await preview({root:fileURLToPath(new URL("../",import.meta.url)),
    preview:{host:"localhost",port,strictPort:true,proxy:{"/api":api}}});
  let browser;
  try {
    browser=await chromium.launch({channel:"chrome"});
    const p=await browser.newPage({baseURL:origin,viewport:{width:1440,height:900}});
    const [name,value]=cookie.split("=");
    await p.context().addCookies([{name,value,url:origin,httpOnly:true}]);
    const faults=[];
    p.on("pageerror",error=>faults.push(error.name));
    p.setDefaultTimeout(7500);
    const button=name=>p.getByRole("button",{name,exact:true});
    await p.goto("/admin");
    await button("پرونده مراجعان").click();
    await p.getByRole("article").filter({hasText:client}).getByRole("button").click();
    await button("مشاهده پرونده").click();
    await p.getByLabel("تأیید رمز مدیر").fill(password);
    await button("تأیید نهایی").click();
    await button("بستن پرونده").waitFor();
    await p.locator("summary").filter({hasText:"برگزار شده"}).first().click();
    await p.getByText("یادداشت جلسه",{exact:true}).first().waitFor();
    await p.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
    await inspect(p,"training-detail",faults);
    for(const tab of ["داروها","یادداشت‌ها","پرسش‌نامه و کارگاه‌ها","پرداخت‌ها","اعلان‌ها و تنظیمات"]) {
      await button(tab).click();
      assert.equal(await button(tab).getAttribute("aria-pressed"),"true");
      assert.ok(await p.locator("article").count());
    }
    await button("بستن پرونده").click();
    await button("مشاهده پرونده").waitFor();
    assert.deepEqual(faults,[]);
    console.info("PASS training admin detail, tabs, visits, mobile matrix and closing the record");
  } finally {
    await browser?.close();
    await site.close();
  }
}
