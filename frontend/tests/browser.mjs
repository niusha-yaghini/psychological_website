import {verifyView} from "./zoom.mjs";
import { inspect } from "./viewports.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { chromium } from "playwright-core";

export async function browserSuite(api, codes, doctorNumber) {
  const port=Number(process.env.RK_BROWSER_PORT||5174);
  const root = fileURLToPath(new URL("../", import.meta.url));
  const site = await preview({ root, preview: { host: "localhost", port, strictPort: true, proxy: { "/api": api } } });
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const page = await browser.newPage({ baseURL: "http://localhost:"+port, viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(5500);
    const faults = [];
    const diagnostics = [];
    page.on("console", event => {
      if (["error","warning"].includes(event.type())) {
        const category = event.text().startsWith("Failed to load resource") ? "resource" : event.type();
        diagnostics.push("console/" + category);
      }
    });
    page.on("requestfailed", req => diagnostics.push("request/" + req.resourceType() + "/" + (req.failure()?.errorText || "failed")));
    page.on("response", r => { if (r.status() >= 400) diagnostics.push(r.request().resourceType() + "/" + r.status()); });
    if (process.env.RK_VISUAL_DIR) mkdirSync(process.env.RK_VISUAL_DIR, { recursive: true });
    page.on("pageerror", e => { faults.push(e.name); console.error("Browser exception", e.message.slice(0,100)); });
    page.on("dialog", d => d.message().includes("ثبت‌نام این کارگاه") ? d.accept() : d.dismiss());
    await page.route("**/*", route => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
    const button = name => page.getByRole("button", { name }).first();
    const menu = name => page.locator("aside").getByRole("button", { name }).first();
    const widths = [1440, 1280, 768, 390];
    async function checkLayout(label) {
      if(process.env.RK_MATRIX) {console.info("layout",label);return inspect(page,label,faults); }
      for (const width of widths) {
        await page.setViewportSize({ width, height: 880 });
        await page.waitForTimeout(250);
        if (process.env.RK_VISUAL_DIR && [1440,390].includes(width)) {
          await page.evaluate(() => document.fonts.ready);
          const shot = await page.screenshot({ animations:"disabled",caret:"hide" });
          writeFileSync(join(process.env.RK_VISUAL_DIR, label + "-" + width + ".png"),shot);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) console.info(label, width, await page.evaluate(() => [...document.querySelectorAll("*")].filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.right > window.innerWidth + 1 || rect.left < -1;
        }).map(el => [el.className, el.offsetWidth]).slice(0, 12)));
        if (overflow > 1) faults.push(label + " overflow " + width + " +" + overflow);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    // A one-second silent PCM buffer exercises native playback without fetching media.
    const silence = Buffer.alloc(16044);
    silence.write("RIFF"); silence.writeUInt32LE(16036,4); silence.write("WAVEfmt ",8);
    silence.writeUInt32LE(16,16); silence.writeUInt16LE(1,20); silence.writeUInt16LE(1,22);
    silence.writeUInt32LE(8000,24); silence.writeUInt32LE(16000,28); silence.writeUInt16LE(2,32);
    silence.writeUInt16LE(16,34); silence.write("data",36); silence.writeUInt32LE(16000,40);
    await page.route("**/test-silence.wav", route => route.fulfill({body:silence,contentType:"audio/wav"}));
    await page.route("**/api/landing", route => route.abort(), { times: 1 });
    await page.goto("/");
    await button("تلاش دوباره").click();
    await page.locator("#podcasts").waitFor();
    await checkLayout("landing");
    await button("پخش پادکست").click();
    await page.waitForFunction(() => document.querySelector("audio")?.currentTime > 0);
    await page.getByText("متن و زمان‌بندی قسمت").first().click();
    await page.waitForURL("**/podcasts/*");
    await button("نیمهٔ نمونه").click();
    await page.waitForFunction(() => document.querySelector("audio")?.currentTime >= 0.5);
    await page.goto("/podcasts");
    await button("شنیدن آزمون نبود فایل").click();
    await page.getByText("فایل این قسمت در دسترس نیست.").waitFor();
    await page.setViewportSize({ width: 390, height: 880 });
    await button("فهرست").click();
    await page.locator("#site-menu").waitFor();
    if (process.env.RK_VISUAL_DIR) await page.screenshot({path:join(process.env.RK_VISUAL_DIR,"menu-390.png")});
    await page.keyboard.press("Escape");
    await page.locator("#site-menu").waitFor({ state: "hidden" });
    await page.setViewportSize({width:1440,height:900});
    await page.goto("/patient-dashboard");
    await page.locator("#auth-phone").waitFor();
    await checkLayout("login");
    await verifyView(page,"login","#auth-phone");
    await page.goto("/signup");
    await checkLayout("signup");
    await button("شروع پاسخ به سوالات").click();
    await button("بعدی").click();
    await page.getByRole("alert").waitFor();
    await button("رد کردن این سؤال").click();
    await page.getByRole("slider").waitFor();
    if(process.env.RK_MATRIX) await checkLayout("question");
    await button("رد کردن همه سؤالات").click();
    await page.locator("#auth-username").fill("کاربر آزمایشی");
    if(process.env.RK_MATRIX) await checkLayout("details");
    async function signIn(phone, patient) {
      await page.locator("#auth-phone").fill("0" + phone);
      const delivery = page.waitForResponse(r => r.url().endsWith("/auth/otp"));
      await page.locator('form button[type="submit"]').click();
      assert.equal((await delivery).status(), 202);
      const pin = page.locator('input[autocomplete="one-time-code"]');
      await pin.waitFor();
      if (patient) await checkLayout("otp");
      await pin.fill(codes.get(phone));
      await button(patient ? "تأیید و ساخت حساب" : "تأیید و ورود به پنل").click();
      await menu("داشبورد").waitFor().catch(async error => {console.log(new URL(page.url()).pathname, await page.locator("[role=alert]").allTextContents(), await page.locator("aside button").count()); throw error; });
      assert.ok(page.url().endsWith(patient ? "patient-dashboard" : "doctor-dashboard"));
    }
    await signIn("9001234571", true);
    await checkLayout("patient");
    await verifyView(page,"patient","aside button:visible");
    await menu("پیشرفت من").click();
    await page.getByText("هنوز تمرینی برای شما ثبت نشده است.").waitFor();
    await checkLayout("progress");
    await menu("تمارین").click();
    await button("اشتراک‌گذاری با روانشناس").click();
    await page.getByText(/گزارش جداگانه‌ای ارسال نشد/).waitFor();
    await button("بستن پیام").click();
    await button("گزارش پیشرفت تمرین‌ها").click();
    await page.getByText("هنوز تمرینی برای شما ثبت نشده است.").waitFor();
    await menu("پروفایل").click();
    await button("ویرایش پروفایل").click();
    await page.locator('[name="occupation"]').fill("آزمون پروفایل");
    const profileSaved = page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith("/workspace"));
    await button("ذخیره تغییرات").click();
    assert.equal((await profileSaved).status(),200);
    await page.reload();
    await menu("پروفایل").click();
    await page.getByText("آزمون پروفایل", {exact:true}).waitFor();
    await menu("تنظیمات").click();
    await page.getByText("نشست‌های ورود").waitFor();
    const toggle = page.getByLabel("نمایش پیام‌های خوانده‌شده");
    const write = page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith("/workspace"));
    await toggle.click();
    assert.equal((await write).status(),200);
    await page.reload();
    await menu("تنظیمات").click();
    assert.equal(await toggle.isChecked(), false);
    await page.goto("/#workshops");
    const workshop = page.getByRole("article").filter({has:page.getByRole("heading",{name:"کارگاه آزمایشی"})});
    await workshop.getByRole("link",{name:"اطلاعات ثبت‌نام"}).click();
    await page.waitForURL("**/workshops/*");
    await page.locator("#comment").fill("دیدگاه آزمایشی کارگاه");
    await button("ارسال دیدگاه").click();
    await page.getByText("دیدگاه آزمایشی کارگاه",{exact:true}).waitFor();
    await button("ثبت‌نام رایگان").click();
    await page.getByText("ثبت‌نام شما انجام شد.").waitFor();
    await page.reload();
    await page.getByText("دیدگاه آزمایشی کارگاه",{exact:true}).waitFor();
    await button("لغو ثبت‌نام من").click();
    await page.getByText("ثبت‌نام شما لغو شد.").waitFor();
    await page.goto("/doctor-dashboard");
    await page.waitForURL("**/patient-dashboard");
    const crossOrigin = api.replace("127.0.0.1", "localhost");
    assert.equal(await page.evaluate(async url => (await fetch(url + "/api/auth/session",
      { credentials: "include" })).status, crossOrigin), 200);
    assert.equal(await page.evaluate(() => document.cookie.includes("rk=")), false);
    await page.reload();
    await menu("داشبورد").waitFor();
    for (const label of ["پروفایل", "تنظیمات", "تمارین", "جلسات آنلاین", "پیام‌ها", "نوبت‌های من"]) {
      await menu(label).click();
      if(process.env.RK_MATRIX) await checkLayout("patient-"+label);
    }
    await button("رزرو نوبت جدید").click();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden"});
    await button("رزرو نوبت جدید").click();
    await page.getByText("آزمون پزشک", { exact: true }).last().click();
    await button("انتخاب زمان").click();
    await checkLayout("booking");
    await page.getByTitle("هفته بعد").click();
    await button("شنبه").click();
    await button("۱۰:۰۰").click();
    await button("مرحله بعد").click();
    await checkLayout("checkout");
    const paid = page.waitForResponse(r => r.url().endsWith("/auth/checkout"));
    await button("پرداخت و ثبت نوبت").click();
    assert.equal((await paid).status(), 200);
    await page.getByRole("heading", { name: "رزرو نوبت جدید" }).waitFor({ state: "hidden" });
    await checkLayout("appointments");
    const cancelButton = page.getByRole("button",{name:"لغو نوبت",exact:true}).first();
    await cancelButton.click();
    const cancellation = page.getByRole("dialog",{name:"لغو نوبت"});
    await cancellation.waitFor();
    if(process.env.RK_MATRIX) await checkLayout("cancel");
    await page.keyboard.press("Shift+Tab");
    assert.ok(await cancellation.evaluate(node => node.contains(document.activeElement)));
    await page.keyboard.press("Escape");
    await cancellation.waitFor({state:"hidden"});
    assert.ok(await cancelButton.evaluate(node=>node===document.activeElement));
    await menu("خروج").click();
    await page.waitForURL("http://localhost:"+port+"/");
    await page.goto("/login");
    await signIn(doctorNumber, false);
    await checkLayout("doctor");
    await verifyView(page,"doctor","aside button:visible");
    for (const label of ["نوبت‌ها", "جلسات آنلاین", "بیماران من", "تمارین", "اعلان‌ها", "مالی", "تقویم", "تنظیمات", "پروفایل"]) {
      await menu(label).click();
      await page.waitForTimeout(160);
      if (label === "مالی" || label === "تقویم") await checkLayout(label);
      else if(process.env.RK_MATRIX)await checkLayout("doctor-"+label);
    }
    await menu("تنظیمات").click();
    await button("مدیریت").click();
    await page.getByLabel("تعطیلی‌های موردی").fill("۱۴۹۹/۱۱/۲۱");
    await page.getByLabel("۱۲:۰۰").click();
    const saved = page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith("/workspace"));
    await button("ذخیره برنامه").click();
    assert.equal((await saved).status(), 200);
    await menu("پروفایل").click();
    await button("ویرایش معرفی").click();
    await page.locator("textarea").fill("معرفی آزمایشی");
    await button("ذخیره").click();
    await page.getByText("معرفی آزمایشی").waitFor();
    await menu("خروج").click();
    await page.waitForURL("http://localhost:"+port+"/");
    console.info("Chrome diagnostic counts", JSON.stringify(Object.fromEntries([...new Set(diagnostics)].map(key => [key, diagnostics.filter(item => item === key).length]))));
    assert.deepEqual(faults, []);
    console.info("PASS Chrome: progress actions, patient profile persistence, audio playback and fallback, cancel dialog keys, free workshop, mobile menu, settings reload, progress, wrong role, Escape, landing retry, protected redirect, skip, OTP, reload, booking, dashboard sections, clinician bio, logout and overflow checks");
  } finally {
    await browser?.close();
    await site.close();
  }
}
