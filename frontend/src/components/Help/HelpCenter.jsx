import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { FiHelpCircle, FiX, FiLifeBuoy, FiShield, FiChevronLeft } from "react-icons/fi";
import { apiRequest } from "../../services/api";
import { getVisits, visitAction } from "../../services/visits";
import { toPersianDigits as fa, toEnglishDigits } from "../../utils/digits";
import { leaveDraft } from "../Dashboard/navigation";
import { faq, categories, policy } from "./content";
import s from "./HelpCenter.module.css";

const normalize=value=>value.replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s‌]/g,"").toLowerCase();
const date=(value,wall=false)=>new Date(value).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short",timeZone:wall?"UTC":"Asia/Tehran"});
const warning="رمز، کد پیامکی، شماره تلفن و کارت، شرح بالینی یا اطلاعات دیگران را ننویسید.";
const pages={faq:"پرسش‌های پرتکرار",tickets:"پیگیری درخواست‌ها",new:"درخواست پشتیبانی",privacy:"حریم خصوصی و شرایط",phone:"تغییر شماره و بازیابی",urgent:"کمک فوری"};
const recovery={PENDING:"منتظر احراز هویت حضوری",APPROVED:"شماره تغییر کرد",DISPUTED:"اعتراض ثبت شد",DECLINED:"تغییر رد شد",EXPIRED:"مهلت پایان یافت"};

export default function HelpCenter({account}){
  const {pathname,search,state}=useLocation();
  const tab=new URLSearchParams(search).get("tab") || state?.tab;
  const title=pathname.startsWith("/payments/") || tab==="payments" ? "راهنمای پرداخت" :
    ["/login","/signup","/signup/details","/professional"].includes(pathname) ? "راهنمای ورود" :
    tab==="sessions" ? "راهنمای جلسه" : tab==="appointments" || pathname.startsWith("/doctors/") ? "راهنمای رزرو":"کمک و پشتیبانی";
  const [start,setStart]=useState(null);
  const trigger=useRef(null);
  const launcher=useRef(null);
  useEffect(()=>{
    const el=launcher.current;
    let frame;
    function position(){
      frame=null;
      const rect=el.getBoundingClientRect();
      if(!rect.width)return;
      // Check underlying actions, always starting at the preferred bottom edge.
      const bottom=rect.bottom+Number(el.dataset.lift||0);
      let lift=0;
      for(;lift<bottom-rect.height-60;lift+=52){
        const blocked=[rect.left+6,rect.left+rect.width/2,rect.right-6].some(x=>
          [6,rect.height/2,rect.height-6].some(d=>document.elementsFromPoint(x,bottom-lift-d)
            .some(node=>!el.contains(node)&&node.closest("button,a,input,select,textarea,label,summary,[role=button],[role=gridcell]"))));
        if(!blocked)break;
      }
      el.dataset.lift=String(lift);
      el.style.transform="translateY(-"+lift+"px)";
    }
    function schedule(){if(frame==null)frame=requestAnimationFrame(position);}
    const observer=new ResizeObserver(schedule);
    observer.observe(document.body);
    const changes=new MutationObserver(schedule);
    changes.observe(document.querySelector(".app")||document.body,{childList:true,subtree:true});
    window.addEventListener("scroll",schedule,true);
    window.addEventListener("resize",schedule);
    return ()=>{
      observer.disconnect();changes.disconnect();cancelAnimationFrame(frame);
      window.removeEventListener("scroll",schedule,true);
      window.removeEventListener("resize",schedule);
    };
  },[]);
  const show=detail=>{trigger.current=document.activeElement;setStart(detail);};
  useEffect(()=>{
    const handle=e=>show(e.detail);
    window.addEventListener("rk:help",handle);
    return ()=>window.removeEventListener("rk:help",handle);
  },[]);
  return <>
    <button type="button" ref={launcher} className={s.launch} aria-label={title} aria-haspopup="dialog" onClick={()=>show({page:"faq"})}>
      <FiHelpCircle aria-hidden="true"/><span>کمک</span>
    </button>
    {start && <Panel start={start} account={account} title={title} close={()=>{setStart(null);const el=trigger.current;requestAnimationFrame(()=>el?.focus());}}/>}
  </>;
}
HelpCenter.propTypes={account:PropTypes.object};

function Panel({account,start,title,close}){
  const uid=account?.demoId?null:account?.userId;
  const [view,setView]=useState(start);
  const [role,setRole]=useState(account?.role==="DOCTOR"?1:0);
  const [search,setSearch]=useState("");
  const [info,setInfo]=useState({});
  const [data,setData]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState("");
  const dialog=useRef(null);
  const heading=useRef(null);
  const {page,category,ticket,before}=view;
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    const controller=new AbortController();
    apiRequest("/auth/help/info",{signal:controller.signal}).then(r=>setInfo(r.data)).catch(()=>setInfo({failed:true}));
    return ()=>{controller.abort();el.close();};
  },[]);
  useEffect(()=>{
    heading.current.focus();
    dialog.current.querySelector("."+s.scroll).scrollTop=0;
    if(!uid || !["tickets","new","privacy"].includes(view.page)) return;
    const controller=new AbortController();
    getVisits(uid,"help"+(ticket?"?ticket="+ticket:before?"?before="+before:""),controller.signal)
      .then(d=>{if(!controller.signal.aborted)setData(d);})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);});
    return ()=>controller.abort();
  },[uid,view,ticket,before]);

  function go(page,extra={}){
    setError("");setData(null);setSent("");setView({page,...extra});
  }
  const contact=category=>go("new",{category});
  const link=(to,label)=> <Link to={to} onClick={e=>{if(!leaveDraft())e.preventDefault();else close();}}>{label} <FiChevronLeft/></Link>;
  async function perform(task){
    if(busy)return;
    setBusy(true);setError("");
    try{await task();}catch(e){setError(e.status===400 && page!=="phone"?"متن را بازبینی کنید. حداقل سه نویسه بنویسید و کد یا عدد طولانی را حذف کنید.":e.message);}
    finally{setBusy(false);}
  }
  function send(e,action,id){
    e.preventDefault();
    const body=Object.fromEntries(new FormData(e.currentTarget));
    if(body.appointmentId)body.appointmentId=Number(body.appointmentId);
    else delete body.appointmentId;
    perform(async()=>{
      const result=await visitAction(uid,"help",{action,id,...body});
      go("tickets",{ticket:result.id});
      setSent(action==="object"?"اعتراض ثبت شد.":"درخواست شمارهٔ "+fa(result.id)+" ثبت شد.");
    });
  }
  function recover(e){
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.currentTarget));
    const normalizePhone=value=>toEnglishDigits(value).replace(/[\s-]/g,"").replace(/^(?:\+98|0098|0)(?=9\d{9}$)/,"");
    const oldNumber=normalizePhone(values.oldPhone);
    const newNumber=normalizePhone(values.newPhone);
    if(![oldNumber,newNumber].every(n=>/^9\d{9}$/.test(n))){
      setError("هر دو شماره را کامل و با پیش‌شمارهٔ موبایل ایران وارد کنید.");return;
    }
    if(oldNumber===newNumber){setError("شمارهٔ تازه باید با شمارهٔ قبلی تفاوت داشته باشد.");return;}
    const request=async(path,body)=>apiRequest("/auth/recovery/"+path,{method:"POST",body:JSON.stringify(body)});
    perform(async()=>{
      if(!values.code){
        await request("start",{phone:values.newPhone});
        setSent("code");
      }else{
        await request("request",{...values,code:toEnglishDigits(values.code)});
        setSent("done");
      }
    });
  }
  const relevant={"راهنمای پرداخت":"PAYMENT","راهنمای جلسه":"APPOINTMENT","راهنمای رزرو":"APPOINTMENT","راهنمای ورود":"ACCOUNT"}[title];
  const questions=faq[role].filter(q=>normalize(q.slice(0,2).join(" ")).includes(normalize(search))).sort((a,b)=>Number(b[2]===relevant)-Number(a[2]===relevant));
  const dashboard=account?.role==="DOCTOR"?"/doctor-dashboard":"/patient-dashboard";
  const hours=<p className={s.muted}>پشتیبانی غیراضطراری · {info.hours ? "به وقت تهران، "+fa(info.hours) : "ساعت شیفت هنوز اعلام نشده است."} پاسخ فوری تضمین نمی‌شود.</p>;
  const note=<label>شرح کوتاه<textarea required name="note" minLength={3} maxLength={600} rows={4} placeholder="فقط موضوع و اقدام مورد انتظار را بنویسید."/><small>{warning}</small></label>;
  return <dialog dir="rtl" ref={dialog} className={s.panel} aria-labelledby="help-title" onCancel={e=>{e.preventDefault();close();}}>
    <header>
      {page!=="faq"&&<button disabled={busy} onClick={()=>go("faq")}>راهنما</button>}
      <h2 id="help-title" ref={heading} tabIndex={-1}>{page==="faq"?title:pages[page]}</h2>
      <button aria-label="بستن راهنما" onClick={close}><FiX/></button>
    </header>
    <div className={s.scroll}>
      {page==="faq"&&<>
        <div className={s.row}><button className={s.primary} onClick={()=>contact(title==="راهنمای پرداخت"?"PAYMENT":title==="راهنمای جلسه"||title==="راهنمای رزرو"?"APPOINTMENT":"ACCOUNT")}><FiLifeBuoy/>ثبت درخواست</button>
          <button onClick={()=>go("tickets")}>پیگیری درخواست‌ها</button>
          <button className={s.urgent} onClick={()=>go("urgent")}>کمک فوری</button></div>
        {hours}
        <label>جست‌وجو در پرسش‌ها<input type="search" value={search} placeholder="مثلاً لغو، لینک یا پیامک" onChange={e=>setSearch(e.target.value)}/></label>
        <div className={s.row}>{["مراجع","روان‌شناس"].map((text,i)=><button key={text} aria-pressed={role===i} onClick={()=>setRole(i)}>{text}</button>)}</div>
        {!questions.length&&<p>پرسشی پیدا نشد. عبارت کوتاه‌تری بنویسید یا درخواست ثبت کنید.</p>}
        {questions.map(([q,a,cat,label,dest])=><details key={q}><summary>{q}</summary><p>{a}</p>
          <small>بازبینی ۱۰ دی ۱۴۰۵</small>
          <div className={s.row}>{dest?.startsWith("/")?link(dest,label):
            dest && !pages[dest]?link(!uid?"/login":account.limited?"/professional":dashboard+"?tab="+dest,!uid?"ورود برای "+label:label):
            <button onClick={()=>dest?go(dest):contact(cat)}>{label}</button>}
            {dest&&<button onClick={()=>contact(cat)}>حل نشد؟ ثبت درخواست</button>}</div>
        </details>)}
      </>}
      {page==="urgent"&&<section className={s.alert}>
        <h3>اگر خطر فوری وجود دارد</h3>
        <p>همین حالا با خدمات اضطراری محل خود تماس بگیرید. برای دریافت پاسخ سایت صبر نکنید. اینجا مرکز مداخله در بحران نیست.</p>
        {info.resource&&<a href={info.resource} target="_blank" rel="noreferrer">منبع محلی تأییدشدهٔ کلینیک</a>}
        <a href="https://www.who.int/news-room/questions-and-answers/item/suicide" target="_blank" rel="noreferrer">راهنمای سازمان جهانی بهداشت (انگلیسی)</a>
        <p>برای ثبت تخلف غیراضطراری، گزارش فقط به مدیریت ارجاع می‌شود.</p>
        <button onClick={()=>contact("COMPLAINT")}>گزارش رفتار نامناسب</button>
      </section>}
      {page==="privacy"&&<>
        <h3>شرایط استفاده · نسخهٔ ۱</h3>
        <p>رزرو فقط برای جلسهٔ فردی بزرگسالان ۱۸ سال به بالا است. پذیرش کودک، نوجوان، زوج و خانواده فعال نیست. خدمت اضطراری ارائه نمی‌دهیم. مبلغ پیش از پرداخت اعلام می‌شود. لغو مراجع فقط بیش از ۲۴ ساعت پیش از شروع ممکن است و بازپرداخت خودکار نیست.</p>
        <p>پاسخ‌های ثبت‌نام و متن نظر اختیاری‌اند. متن نظر با اجازهٔ جداگانه برای بررسی ارسال می‌شود. پیامک ورود مستقل از یادآوری است.</p>
        {policy.map(([name,text])=><details key={name}><summary>{name}</summary><p>{text}</p></details>)}
        <p>این موارد مبنای رسیدگی دستی‌اند. زمان قطعی پاک‌سازی و چرخهٔ پشتیبان هنوز اعلام نشده است. اگر نگهداری الزامی باشد، مدیر درخواست را برای تصمیم مسئول مربوط پیگیری می‌کند.</p>
        <div className={s.row}>{["ACCESS","CORRECT","RESTRICT","ERASURE"].map(c=><button key={c} onClick={()=>contact(c)}>{categories[c]}</button>)}</div>
        {uid && account.role==="PATIENT" && data&&<section>
          <h3>یادآوری پیامکی · نسخهٔ ۱</h3>
          <p>برای دریافت پیامک، یادآوری جلسه را هم در تنظیمات روشن کنید. پیام شامل موضوع یا لینک نیست. پیامک ورود تغییری نمی‌کند.</p>
          {!info.sms&&data.sms&&<small>ارسال موقتاً غیرفعال است. می‌توانید رضایت قبلی را لغو کنید.</small>}
          <button disabled={busy||(!info.sms&&!data.sms)} onClick={()=>perform(async()=>{
            await visitAction(uid,"help",{action:"sms",accepted:!data.sms,version:1});setData({...data,sms:!data.sms});
          })}>{data.sms?"لغو رضایت پیامکی":info.sms?"با دریافت یادآوری پیامکی موافقم":"ارسال یادآوری پیامکی غیرفعال است"}</button>
        </section>}
      </>}
      {page==="phone"&&<>
        <p>اگر سیم‌کارت را از دست داده‌اید یا شماره واگذار شده، از شمارهٔ تازه و متعلق به خودتان استفاده کنید. کد فقط دسترسی به شمارهٔ تازه را تأیید می‌کند.</p>
        <p>درخواست تا ۷۲ ساعت اعتبار دارد. تغییر فقط پس از احراز هویت حضوری توسط مدیر انجام می‌شود. به حساب قبلی اطلاع داده می‌شود و پس از تغییر همهٔ نشست‌ها بسته می‌شوند. برای اعتراض، از پیگیری درخواست‌ها یا مراجعهٔ حضوری استفاده کنید.</p>
        {sent==="done"?<p role="status">اگر حساب و شمارهٔ تازه واجد شرایط باشند، درخواست برای بررسی ثبت شده است. برای احراز هویت به کلینیک مراجعه کنید.</p>:
          <form onSubmit={recover}>
            <label>شمارهٔ قبلی<input dir="ltr" required type="tel" name="oldPhone" readOnly={sent==="code"} maxLength={32}/></label>
            <label>شمارهٔ تازه<input dir="ltr" required type="tel" name="newPhone" readOnly={sent==="code"} maxLength={32}/></label>
            {sent==="code"&&<><label>کد تأیید شمارهٔ تازه<input dir="ltr" required name="code" inputMode="numeric" minLength={6} maxLength={6} autoComplete="one-time-code"/></label>
              <small>کد را به هیچ‌کس ندهید. برای دریافت دوباره، پس از ۹۰ ثانیه شماره را بررسی و دوباره ارسال کنید.</small>
              <button type="button" disabled={busy} onClick={()=>{setError("");setSent("");}}>ویرایش شماره‌ها</button></>}
            <button className={s.primary} disabled={busy}>{sent==="code"?"ثبت درخواست بررسی هویت":"ارسال کد به شمارهٔ تازه"}</button>
          </form>}
        {hours}<button onClick={()=>go("tickets")}>پیگیری درخواست‌ها</button>
      </>}
      {["tickets","new"].includes(page)&&<>
        {hours}
        {!uid?<><p>برای محافظت از اطلاعات، ثبت و پیگیری درخواست به ورود نیاز دارد.</p>{link("/login","ورود به حساب")}</>:
          !data?!error&&<p role="status">در حال دریافت…</p>:page==="new"?
          <form onSubmit={e=>send(e,"new")}>
            <label>موضوع درخواست<select name="category" defaultValue={category}>{Object.entries(categories).map(([key,text])=><option key={key} value={key}>{text}</option>)}</select></label>
            {data.visits.length>0&&<label>نوبت مرتبط (اختیاری)<select name="appointmentId"><option value="">بدون نوبت</option>
              {data.visits.map(v=><option key={v.id} value={v.id}>{fa(v.id)} · {date(v.startAt,true)}</option>)}</select></label>}
            {note}<small>گزارش رفتار نامناسب و درخواست اطلاعات فقط به مدیریت ارجاع می‌شود.</small>
            <button className={s.primary} disabled={busy}>ارسال درخواست</button>
          </form>:<>
            {sent&&<strong role="status">{sent}</strong>}
            {!data.items.length&&<p>درخواستی برای نمایش وجود ندارد.</p>}
            {data.items.map(item=><details key={item.id} open={!!ticket}>
              <summary>{fa(item.id)} · {categories[item.category]||"تغییر شماره"} · {item.resolvedAt?"پاسخ داده شد":item.assigned?"در حال بررسی":item.escalated?"ارجاع به مدیر":"ثبت شده"}</summary>
              <small>{date(item.createdAt)} {item.appointmentId&&" · نوبت "+fa(item.appointmentId)}</small><p>{item.note}</p>
              {item.messages.map(m=><section key={m.id}><small>{m.staff?"پشتیبانی":"شما"} · {date(m.createdAt)}</small><p>{m.body}</p></section>)}
              {item.resolution&&!item.messages.length&&<p>{item.resolution}</p>}
              {item.recovery&&<><p>{recovery[item.recovery.state]} · پایان مهلت {date(item.recovery.expiresAt)}</p>
                {["PENDING","APPROVED"].includes(item.recovery.state)&&<form onSubmit={e=>send(e,"object",item.id)}><button disabled={busy} className={s.urgent}>این درخواست از من نیست؛ ثبت اعتراض</button></form>}</>}
              {item.resolvedAt&&<form onSubmit={e=>send(e,"reopen",item.id)}>{note}<button disabled={busy}>بازگشایی درخواست</button></form>}
            </details>)}
            <div className={s.row}>
              {data.more&&<button onClick={()=>go("tickets",{before:data.items.at(-1).id})}>قدیمی‌تر</button>}
              <button onClick={()=>go("tickets")}>{ticket||before?"همهٔ درخواست‌ها":"تازه‌سازی"}</button>
              <button onClick={()=>contact("ACCOUNT")}>درخواست تازه</button>
            </div>
          </>}
      </>}
      {busy&&<p role="status">در حال ارسال…</p>}
      {error&&<p role="alert" className={s.alert}>{error} {!data&&page!=="phone"&&<button onClick={()=>go(page,view)}>تلاش دوباره</button>}</p>}
      {info.failed&&<small>دریافت ساعت و منابع محلی ممکن نشد.</small>}
      <footer className={s.row} inert={busy?true:undefined}>
        {page!=="privacy"&&<button onClick={()=>go("privacy")}><FiShield/>حریم خصوصی و شرایط</button>}
        {page!=="phone"&&<button onClick={()=>go("phone")}>تغییر شماره و بازیابی</button>}
      </footer>
    </div>
  </dialog>;
}
Panel.propTypes={account:PropTypes.object,start:PropTypes.object.isRequired,title:PropTypes.string.isRequired,close:PropTypes.func.isRequired};
