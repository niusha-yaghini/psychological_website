import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const matrix = [[320,568],[360,800],[375,667],[390,844],[414,896],[600,960],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080],[2560,1440],[568,320],[767,960],[769,960],[1023,720],[1025,720],[480,800],[481,800],[900,900],[479,800],[991,750],[992,750],[993,750],[901,900],[599,960],[601,960]];
export async function inspect(page, label, faults) {
  const dir = process.env.RK_VISUAL_DIR;
  if (dir) mkdirSync(dir, {recursive:true});
  for (const [width,height] of matrix) {
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    await page.waitForTimeout(55);
    const metrics = await page.evaluate(()=>{
      const overflow = document.documentElement.scrollWidth - innerWidth;
      const rtl = document.documentElement.dir === "rtl" || getComputedStyle(document.body).direction === "rtl";
      const elements = Array.from(document.querySelectorAll("button,input,select,textarea,[role=dialog],a[href]"));
      const outside=elements.filter(el=>{
        const r=el.getBoundingClientRect();
        return r.width>0 && (r.right>innerWidth+2 || r.left< -2) && !el.closest("aside");
      }).map(el=>el.tagName+"."+String(el.className).slice(0,50));
      const dialog=document.querySelector("dialog[open],[role=dialog]");
      const panel=dialog?.getBoundingClientRect();
      const clippedDialog=panel && panel.width>0 ? (panel.left< -2||panel.top< -2||panel.bottom>innerHeight+2||panel.right>innerWidth+2):false;
      const internal=Array.from(document.querySelectorAll("main,section,article,div,form,nav")).filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+3&&getComputedStyle(el).overflowX==="visible")
        .map(el=>String(el.className).split(" ")[0]).filter(Boolean);
      return {overflow,rtl,clippedDialog,internal:[...new Set(internal)].slice(-6),outside:[...new Set(outside)].slice(0,8)};
    });
    const row={label,width,height,...metrics};
    if(dir) appendFileSync(join(dir,"samples.ndjson"),JSON.stringify(row)+"\n");
    if(metrics.overflow>1||!metrics.rtl || metrics.clippedDialog) faults.push(label+" "+width+" overflow "+metrics.overflow+" rtl "+metrics.rtl);
    if(dir && [320,390,768,1440].includes(width)){
      const shot=await page.screenshot({animations:"disabled",caret:"hide"});
      writeFileSync(join(dir,label+"-"+width+".png"),shot);
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await page.waitForTimeout(300);
}
