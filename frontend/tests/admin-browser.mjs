import {verifyView} from "./zoom.mjs";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright-core";
import {preview} from "vite";
import {inspect} from "./viewports.mjs";

export async function adminBrowser(api,codes,admin,png,fixtures) {
  const port=Number(process.env.RK_BROWSER_PORT||5173);
  const root=fileURLToPath(new URL("../",import.meta.url));
  const site=await preview({root,preview:{host:"localhost",port,strictPort:true,proxy:{"/api":api}}});
  let browser;
  const faults=[];
  try {
    browser=await chromium.launch({channel:"chrome",headless:true});
    const options={baseURL:"http://localhost:"+port,viewport:{width:390,height:844},hasTouch:true,isMobile:true};
    const applicant=await browser.newPage(options);
    const manager=await browser.newPage(options);
    for(const page of [applicant,manager]){
      page.setDefaultTimeout(9000);
      await page.route("**/*",r=>new URL(r.request().url()).hostname==="localhost"?r.continue():r.abort());
      page.on("pageerror",e=>{faults.push(e.name); console.warn(e.name,e.message.slice(0,80));});
      page.on("response",r=>{
        const url=new URL(r.url());
        if(r.status()>=400 && !(r.status()===401&&url.pathname.endsWith("session")))
          console.warn(url.pathname,r.status());
      });
    }
    async function check(page,label){
      console.info("layout",label);
      await page.evaluate(()=>scrollTo(0,0));
      if(process.env.RK_MATRIX) await inspect(page,label,faults);
      else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
    }
    const button=(page,name)=>page.getByRole("button",{name,exact:true});
    const press=name=>button(manager,name).click();
    const field=name=>manager.locator("[name="+name+"]");
    const menu=async name=>{
      const toggle=button(manager,"منوی مدیریت");
      if(await toggle.isVisible() && await toggle.getAttribute("aria-expanded")==="false")await toggle.tap();
      await manager.getByRole("navigation").getByRole("button",{name,exact:true}).click();
      if(name==="خروج مدیر")return;
      await manager.getByRole("heading",{name,exact:true}).waitFor();
      await manager.getByText("در حال دریافت اطلاعات…").waitFor({state:"hidden"});
    };
    const confirm=async()=>{
      await manager.getByLabel("تأیید رمز مدیر").fill(admin.password);
      await press("تأیید نهایی");
      await manager.getByRole("dialog").waitFor({state:"detached"});
      await manager.getByText("در حال دریافت اطلاعات…").waitFor({state:"hidden"});
    };
    const phone="9000000098";
    async function otp(signup){
      if(signup)await applicant.locator("#adult-terms").check();
      await applicant.locator("#auth-phone").fill("0"+phone);
      const response=applicant.waitForResponse(r=>r.url().endsWith("/auth/otp"));
      await applicant.locator('form button[type="submit"]').tap();
      assert.equal((await response).status(),202);
      const input=applicant.locator("input[autocomplete=one-time-code]");
      await input.waitFor();
      if(signup)await check(applicant,"professional-code");
      await input.fill(codes.get(phone));
      await button(applicant,signup?"تأیید و ارسال درخواست":"تأیید و ورود به پنل").click();
    }
    await manager.goto("/admin");
    await field("phone").waitFor();
    await check(manager,"admin-login");
    await field("phone").fill("0"+admin.phone);
    await field("password").fill(admin.password);
    await field("password").press("Enter");
    await field("code").waitFor();
    await check(manager,"admin-code");
    await field("code").fill(codes.get(admin.phone));
    await press("تأیید و ورود");
    await manager.getByText("وضعیت فعلی سامانه").waitFor();
    await check(manager,"admin-empty");
    await verifyView(manager,"admin","article");
    await manager.setViewportSize({width:320,height:568});
    await button(manager,"منوی مدیریت").tap();
    await check(manager,"admin-menu");
    await manager.setViewportSize({width:320,height:568});
    await manager.keyboard.press("Escape");
    await manager.getByRole("navigation").waitFor({state:"hidden"});
    await menu("مراجعان");
    await manager.getByText("موردی پیدا نشد.").waitFor();
    await applicant.goto("/signup");
    const roomSize = () => applicant.evaluate(() => {
      const scene = document.querySelector("main > div[aria-hidden=true] > span");
      const image = getComputedStyle(scene, "::before");
      return [scene.clientWidth, scene.clientHeight, image.backgroundImage, image.width, image.height];
    });
    const next = () => button(applicant, "مرحله بعد").tap();
    await applicant.getByRole("link",{name:"ثبت‌نام روان‌شناس"}).waitFor();
    const signupRoom = await roomSize();
    await applicant.getByRole("link",{name:"ثبت‌نام روان‌شناس"}).tap();
    await applicant.locator('[name=fullName]').waitFor();
    assert.deepEqual(await roomSize(), signupRoom);
    await check(applicant,"professional");
    await verifyView(applicant,"professional","[name=license]");
    const details={fullName:"روان‌شناس نمونه "+"آزمایشی ".repeat(8),specialty:"مشاوره آزمایشی",license:"۰۰۱۲۳۴۵۶",
      degree:"کارشناسی ارشد",field:"مشاوره",province:"تهران",city:"تهران",pricePerHour:"۷۰۰۰۰۰"};
    const fillSection = async keys => {
      for (const key of keys) await applicant.locator("[name="+key+"]").fill(details[key]);
    };
    await fillSection(["fullName","license"]);
    await next();
    await fillSection(["degree","field","specialty"]);
    await button(applicant,"قبلی").tap();
    assert.equal(await applicant.locator("[name=license]").inputValue(),details.license);
    await next();
    assert.equal(await applicant.locator("[name=degree]").inputValue(),details.degree);
    await next();
    await fillSection(["province","city","pricePerHour"]);
    await applicant.locator("[name=accept]").check();
    await button(applicant,"ادامه و تأیید موبایل").tap();
    await otp(true);
    const pending=applicant.getByRole("heading",{name:"در انتظار بررسی"});
    await pending.waitFor();
    await check(applicant,"professional-pending");
    await menu("روان‌شناسان");
    await field("state").selectOption("PENDING");
    await press("اعمال فیلتر");
    await button(manager,"بررسی حساب").waitFor();
    await check(manager,"admin-doctors");
    await press("بررسی حساب");
    await manager.locator("select").filter({has:manager.locator('option[value="DOCUMENT"]')}).selectOption("DOCUMENT");
    await field("source").selectOption("INTERNAL");
    await field("result").selectOption("INCOMPLETE");
    const submitReview=async()=>{
      await field("internalNote").fill("آزمون داخلی نمایشی");
      await field("message").fill("پیام نمونه برای درخواست آزمایشی");
      await press("ثبت تصمیم");
    };
    await submitReview();
    await manager.getByRole("dialog").waitFor();
    await check(manager,"admin-confirm");
    await manager.setViewportSize({width:320,height:568});
    await confirm();
    await fixtures(phone);
    await applicant.goto("/login");
    await otp(false);
    await next();
    await next();
    await applicant.locator("[name=evidence]").waitFor();
    await check(applicant,"professional-correction");
    await applicant.locator("[name=evidence]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:png});
    await applicant.locator("[name=accept]").check();
    await button(applicant,"ارسال برای بررسی مجدد").click();
    await pending.waitFor();
    await press("بازگشت به فهرست");
    await press("بررسی حساب");
    await press("بررسی تصویر پروانه");
    await confirm();
    await manager.getByAltText("تصویر پروانه مورد بررسی").waitFor();
    await check(manager,"admin-review");
    await press("بستن مدرک");
    await field("source").selectOption("PCO_PORTAL");
    await field("licenseChecked").fill("۱۲۳۴۵۶");
    await field("validThrough").fill("2098-01-01");
    for(const box of await manager.locator("[type=checkbox]").all())await box.check();
    await submitReview();
    await confirm();
    await manager.getByText("بررسی پروانه · تأیید شده").waitFor();
    await applicant.reload();
    await applicant.waitForURL("**/doctor-dashboard");
    await menu("مراجعان");
    await check(manager,"admin-patients");
    await press("بعدی");
    await manager.getByText("صفحه ۲",{exact:false}).waitFor();
    await manager.getByRole("button",{name:"بررسی حساب",exact:true}).first().click();
    await field("reason").waitFor();
    await check(manager,"admin-patient");
    await manager.getByLabel("یادداشت داخلی بدون اطلاعات بالینی").fill("نمونه درخواست پشتیبانی");
    await press("ثبت پیگیری");
    await confirm();
    await manager.getByLabel("اعلان درون پنل").fill("آزمون اعلان مدیریت");
    await press("ارسال اعلان");
    await confirm();
    for(const [section,key] of [["نمای کلی","overview"],["نوبت‌ها","appointments"],["تراکنش‌ها","transactions"],
      ["پیگیری پرداخت","orders"],["اعلان‌ها","notices"],["پشتیبانی","support"],["تاریخچه مدیریت","audit"],
      ["بازبینی دسترسی‌ها","access"],["نظارت بر نظرها","comments"],["رسانه و مجوز","media"],["محتوای سایت","content"],["پرسش‌نامه","questionnaire"]]){
      await menu(section);
      assert.equal(await manager.getByRole("alert").count(),0,section);
      await check(manager,"admin-"+key);
      if(key==="support"){
        await field("note").fill("پیگیری انجام شد");await press("بستن درخواست");await confirm();
      }
      if(key==="content"){
        await field("message").fill("پیام عمومی نمونه");await press("انتشار اطلاعیه");await confirm();
        await manager.getByText("پیام عمومی نمونه").waitFor();
      }
    }
    await field("title").fill("پرسش‌نامه آزمایشی");
    await manager.getByLabel("متن سؤال").fill("پرسش نمونه");
    await manager.getByLabel("گزینه‌ها").fill("گزینه اول\nگزینه دوم");
    await press("انتشار نسخهٔ جدید");
    await confirm();
    await button(manager,"غیرفعال کردن نسخه").waitFor();
    await menu("خروج مدیر");
    await field("phone").waitFor();
    assert.deepEqual(faults,[]);
    console.info("PASS Chrome touch: admin MFA, protected menu, registration, correction, evidence, review, restoration, pagination, case, notice, publication and logout");
  }catch(error){
    for(const ctx of browser?.contexts()??[])for(const page of ctx.pages())console.warn(new URL(page.url()).pathname,await page.locator("h1,h2,[role=alert]").allTextContents());
    throw error;
  }finally{
    await browser?.close();
    await site.close();
  }
}
