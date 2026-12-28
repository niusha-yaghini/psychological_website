import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const matrix = [[320,568],[360,800],[375,667],[390,844],[414,896],[600,960],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080],[2560,1440],[568,320],[767,960],[769,960],[1023,720],[1025,720],[480,800],[481,800],[900,900]];
export async function inspect(page, label, faults) {
  const dir = process.env.RK_VISUAL_DIR;
  if (dir) mkdirSync(dir, {recursive:true});
  for (const [width,height] of matrix) {
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    await page.waitForTimeout(90);
    const metrics = await page.evaluate(()=>{
      const overflow = document.documentElement.scrollWidth - innerWidth;
      const rtl = document.documentElement.dir === "rtl" || getComputedStyle(document.body).direction === "rtl";
      const elements = Array.from(document.querySelectorAll("button,input,select,textarea,[role=dialog],a[href]"));
      const outside=elements.filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width>0 && (r.right>innerWidth+2 || r.left< -2) && !el.closest("aside");
      }).map(el=>el.tagName+"."+String(el.className).slice(0,50));
      return {overflow,rtl,outside:[...new Set(outside)].slice(0,8)};
    });
    const row={label,width,height,...metrics};
    if(dir) appendFileSync(join(dir,"samples.ndjson"),JSON.stringify(row)+"\n");
    if(metrics.overflow>1||!metrics.rtl) faults.push(label+" "+width+" overflow "+metrics.overflow+" rtl "+metrics.rtl);
    if(dir && [320,390,768,1440].includes(width)){
      const shot=await page.screenshot({animations:"disabled",caret:"hide"});
      writeFileSync(join(dir,label+"-"+width+".png"),shot);
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await page.waitForTimeout(300);
}
