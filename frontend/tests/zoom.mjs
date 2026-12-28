import {chromium,firefox,webkit} from "playwright-core";
import {appendFileSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";

// Only called by the isolated browser fixtures with their own synthetic account.
export async function verifyView(source,label,ready){
  const dir=process.env.RK_VISUAL_DIR;
  const origin=new URL(source.url());
  assert.equal(origin.hostname,"localhost");
  async function visit(ctx,engine,expected){
    try{
      await ctx.route("**/*",r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
      await ctx.addCookies(await source.context().cookies(origin.origin));
      const page=ctx.pages()[0]??await ctx.newPage();
      page.setDefaultTimeout(12000);
      await page.goto(origin.href);
      await page.locator(ready).first().waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(250);
      const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,ratio:devicePixelRatio,
        rtl:getComputedStyle(document.body).direction==="rtl",overflow:document.documentElement.scrollWidth-innerWidth}));
      if(dir)appendFileSync(join(dir,"browser.ndjson"),JSON.stringify({label,engine,expected,...metrics})+"\n");
      assert.ok(metrics.rtl&&metrics.overflow<=1,engine+" "+label+" "+metrics.width+" overflow "+metrics.overflow);
      if(expected)assert.ok(Math.abs(expected-metrics.ratio)<0.01,"Chrome zoom did not apply");
    }finally{await ctx.clearCookies();await ctx.close();}
  }
  if(process.env.RK_ZOOM){
    for(const ratio of [0.8,1,1.25,1.5,2]){
      const path=mkdtempSync(join(tmpdir(),"rk-zoom-"));
      try{
        mkdirSync(join(path,"Default"));
        writeFileSync(join(path,"Default","Preferences"),JSON.stringify({partition:{default_zoom_level:{x:Math.log(ratio)/Math.log(1.2)}},profile:{default_zoom_level:Math.log(ratio)/Math.log(1.2)}}));
        const ctx=await chromium.launchPersistentContext(path,{channel:"chrome",headless:true,
          viewport:null,args:["--window-size=1366,768"]});
        await visit(ctx,"chrome",ratio);
      }finally{rmSync(path,{recursive:true,force:true,maxRetries:4});}
    }
  }
  for(const name of (process.env.RK_ENGINES||"").split(",").filter(Boolean)){
    const engine={firefox,webkit,edge:chromium}[name];
    const other=await engine.launch({headless:true,...(name==="edge"&&{channel:"msedge"})});
    try{
      for(const width of [320,768,1440]){
        const ctx=await other.newContext({viewport:{width,height:width===320?568:900},hasTouch:width===320});
        await visit(ctx,name);
      }
    }finally{await other.close();}
  }
}
