import {useState,useEffect} from "react";
import PropTypes from "prop-types";
import {Link} from "react-router-dom";
import {FiCheckCircle,FiCircle} from "react-icons/fi";
import {openHelp} from "../../../components/Help/content";
import {getVisits,visitAction} from "../../../services/visits";
import {toPersianDigits as fa} from "../../../utils/digits";
import s from "./Partnership.module.css";

const tiers={BRONZE:"برنزی",SILVER:"نقره‌ای",GOLD:"طلایی"};
const steps=[["profile","معرفی و تعرفه"],["settings","برنامهٔ کاری"],["appointments","نخستین نوبت"],["exercises","ثبت تمرین"]];
const sources={RETURN:"سابقهٔ قبلی",DIRECTORY:"فهرست سایت",PERSONAL:"لینک شخصی",DIRECT:"ورود مستقیم",WORKSHOP:"کارگاه",CONTENT:"محتوای آموزشی",UNKNOWN:"نامشخص"};
const status={COMPLETED:"برگزارشده",CONFIRMED:"تأییدشده",CANCELLED:"لغوشده",NO_SHOW:"در انتظار تعیین نتیجه"};
const money=n=>n.toLocaleString("fa-IR")+" تومان";
function Objection({userId,id}){
  const [message,setMessage]=useState("");
  const [sent,setSent]=useState(false);
  const [busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault();
    setBusy(true);
    try{
      const {id:ticket}=await visitAction(userId,"help",{action:"new",category:"SETTLEMENT",appointmentId:id,
        note:"درخواست بازبینی مبدأ رزرو · "+new FormData(e.target).get("reason")});
      setSent(true);
      setMessage("درخواست شمارهٔ "+fa(String(ticket))+" ثبت شد.");
    }catch(err){setMessage(err.message);}finally{setBusy(false);}
  }
  return <details><summary>اعتراض به مبدأ رزرو</summary>
    {sent?<button onClick={()=>openHelp("tickets")}>پیگیری درخواست‌ها</button>:
      <form onSubmit={submit}><select name="reason" aria-label="دلیل اعتراض" required defaultValue="">
        <option value="" disabled>دلیل اعتراض</option>
        {["مراجع قبلی من بوده","از لینک شخصی آمده","مبدأ اشتباه است"].map(t=><option key={t}>{t}</option>)}
      </select><button disabled={busy}>ثبت اعتراض</button></form>}
    <p role="status">{message}</p></details>;
}
Objection.propTypes={userId:PropTypes.number,id:PropTypes.number};

export default function Partnership({userId,setActiveTab,financial}){
  const [data,setData]=useState(null);
  const [error,setError]=useState("");
  const [retry,setRetry]=useState(0);
  const [pages,setPages]=useState([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const cursor=pages.at(-1);
  useEffect(()=>{
    const ctrl=new AbortController();
    setData(null);setError("");
    getVisits(userId,"partnership"+(cursor?"?before="+cursor:""),ctrl.signal).then(d=>{
      if(!ctrl.signal.aborted)setData(d);
    }).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);});
    return ()=>ctrl.abort();
  },[userId,retry,cursor]);
  async function save(change){
    setBusy(true);setMessage("");
    try{
      await visitAction(userId,"partnership",change);
      setData({...data,...(change.action==="guide"?{dismissed:change.dismissed}:{preference:change.tier})});
      setMessage(change.action==="prefer"?"انتخاب آزمایشی ذخیره شد. دسترسی و هزینه تغییر نکرد.":"راهنما به‌روز شد.");
    }catch(err){setMessage(err.message);}finally{setBusy(false);}
  }
  if(error)return <div role="alert" className={s.box}>{error} <button onClick={()=>setRetry(retry+1)}>تلاش دوباره</button></div>;
  if(!data)return <p role="status">دریافت شرایط همکاری…</p>;
  const url=window.location.origin+"/doctors/"+data.doctorId+"?via=personal";
  return <section className={s.box}>
    <header><h2>{financial?"صورت‌حساب آزمایشی رزروها":"پنل "+tiers[data.tier]}</h2>
      <Link to="/plans#compare">شرایط و مقایسهٔ پلن‌ها</Link></header>
    <p>حق اشتراک و سهم سامانه صفر است. تعرفهٔ جلسه جداست.</p>
    {financial?<>
      <p>مبلغ خالص فقط جلسهٔ برگزارشده و پرداخت‌شده، پس از کسر بازگشت وجه است. این گزارش تأیید واریز به حساب شما نیست.</p>
      {!data.statement.length&&<p>هنوز رزروی با پرداخت از سامانه ندارید.</p>}
      {data.statement.map(a=><article key={a.appointmentId}>
        <b>نوبت {fa(String(a.appointmentId))} · {fa(a.date)} ساعت {fa(a.time)}</b>
        <p>{status[a.status]} · {sources[a.origin]} · تعرفه {money(a.amount)} · بازگشت وجه {money(a.refunded)} · خالص {money(a.net)} · سهم سایت {money(a.fee)}</p>
        <Objection id={a.appointmentId} userId={userId}/>
      </article>)}
      {pages.length>0&&<button onClick={()=>setPages(pages.slice(0,-1))}>جدیدتر</button>}
      {data.next&&<button onClick={()=>setPages([...pages,data.next])}>قدیمی‌تر</button>}
    </>:<>
      {!data.dismissed&&<><h3>راهنمای شروع</h3>
        <div className={s.steps}>{steps.map(([tab,label],i)=><button key={tab} onClick={()=>setActiveTab(tab)}>
          {data.progress[i]?<FiCheckCircle aria-label="انجام شده"/>:<FiCircle aria-label="در انتظار"/>}{label}</button>)}</div></>}
      <button disabled={busy} onClick={()=>save({action:"guide",dismissed:!data.dismissed})}>{data.dismissed?"نمایش راهنمای شروع":"بستن راهنما"}</button>
      <details><summary>لینک شخصی و انتخاب پلن آینده</summary>
        {data.listed?<label>لینک مستقیم پروفایل برای مراجعان شما
          <input readOnly dir="ltr" value={url} onFocus={e=>e.target.select()}/>
          <button onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage("لینک کپی شد.");}catch{setMessage("متن لینک را انتخاب و کپی کنید.");}}}>کپی لینک</button></label>:<p>لینک پس از انتشار پروفایل نمایش داده می‌شود.</p>}
        <p>این انتخاب آزمایشی است و تعهد خرید ندارد. تعرفه و پایان دوره هنوز اعلام نشده است.</p>
        <select aria-label="ترجیح پلن آینده" disabled={busy} value={data.preference??""} onChange={e=>save({action:"prefer",tier:e.target.value||null})}>
          <option value="">بدون انتخاب</option>{Object.entries(tiers).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select>
        <button onClick={()=>setActiveTab("financial")}>مبدأ رزروها و اعتراض</button>
      </details>
    </>}
    <p role="status">{message}</p>
  </section>;
}
Partnership.propTypes={userId:PropTypes.number,setActiveTab:PropTypes.func,financial:PropTypes.bool};
