import { readFileSync } from "node:fs";
import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { eligibleDoctor } from "../services/professional.js";

const pages = new Map([
  ["/plans","امکانات پنل روان‌شناسان"], ["/","کلینیک روان‌شناسی"], ["/doctors","انتخاب روان‌شناس"],
  ["/workshops","کارگاه‌ها"], ["/podcasts","پادکست‌ها"],
]);
const internal = /^\/(?:admin|professional|login|signup(?:\/details)?|patient-dashboard|doctor-dashboard|payments\/[^/]+|(?:workshops|podcasts)\/[^/]+)$/;
const escape = (s:string) => s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const limit = 10000;

export function site(file:string, origin:string) {
  const router = Router();
  const shell = readFileSync(file,"utf8");
  if (!/<title>[^<]+<\/title>/.test(shell)) throw new Error("Invalid SPA template");
  const xml = escape(origin);
  router.get("/robots.txt", (_req,res) => {
    res.type("text").send("User-agent: *\nDisallow: /api/\nSitemap: "+origin+"/sitemap.xml\n");
  });
  router.get(/^\/sitemap(?:-(\d{1,5}))?\.xml$/, async (req,res) => {
    const page = Number(req.params[0]);
    const where = eligibleDoctor();
    res.type("application/xml");
    if (!req.params[0]) {
      const count = await prisma.doctor.count({where});
      const links = Array.from({length:Math.max(1,Math.ceil(count/limit))},(_,i) =>
        "<sitemap><loc>"+xml+"/sitemap-"+(i+1)+".xml</loc></sitemap>");
      res.send('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+links.join("")+'</sitemapindex>');
      return;
    }
    if (!page || page>50000) { res.sendStatus(404); return; }
    const rows = await prisma.doctor.findMany({where,select:{id:true},orderBy:{id:"asc"},take:limit,skip:(page-1)*limit});
    if (!rows.length && page>1) { res.sendStatus(404); return; }
    const paths = [...(page===1?pages.keys():[]),...rows.map(d=>"/doctors/"+d.id)];
    res.send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
      paths.map(path=>"<url><loc>"+xml+path+"</loc></url>").join("")+"</urlset>");
  });
  router.get(/^(?!\/api(?:\/|$)).*/, async (req,res) => {
    const path = req.path.replace(/\/+$/,"") || "/";
    const id = Number(/^\/doctors\/([1-9]\d{0,9})$/.exec(path)?.[1]);
    const doctor = id && id<=2147483647 ? await prisma.doctor.findFirst({
      where:{id,...eligibleDoctor()},select:{fullName:true,specialty:true,image:true},
    }) : null;
    const label = doctor?.fullName || pages.get(path);
    const found = label || internal.test(path);
    const title = escape((label || (found?"حساب کاربری":"صفحه پیدا نشد"))+" | روان‌کوک");
    let head = "<title>"+title+"</title>";
    if (label) {
      const description = escape(doctor ? "معرفی "+label+"، "+doctor.specialty+"، مشاهده زمان‌های آزاد و رزرو جلسه در روان‌کوک." : label+" در روان‌کوک");
      const image = doctor?.image && /^\/images\/[\p{L}\d._ /-]+\.(png|jpe?g|webp)$/iu.test(doctor.image)
        && !doctor.image.includes("..") ? doctor.image : "/images/logo/logo2.png";
      const url = escape(origin+path);
      head += '<link rel="canonical" href="'+url+'"><meta name="description" content="'+description+'">'+
        '<meta property="og:type" content="'+(doctor?"profile":"website")+'"><meta property="og:title" content="'+title+'">'+
        '<meta property="og:description" content="'+description+'"><meta property="og:url" content="'+url+'">'+
        '<meta property="og:image" content="'+escape(new URL(image,origin).href)+'"><meta name="twitter:card" content="summary">';
    } else {
      res.set("X-Robots-Tag","noindex, nofollow");
      head += '<meta name="robots" content="noindex,nofollow">';
    }
    res.set("Content-Security-Policy","default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; form-action 'self'");
    res.status(found?200:404).type("html").send(shell.replace(/<title>[^<]+<\/title>/,()=>head));
  });
  return router;
}
