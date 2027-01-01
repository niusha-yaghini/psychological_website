import {useContext,useState} from "react";
import {useLocation} from "react-router-dom";
import moment from "moment-jalaali";
import {PanelPages} from "../../services/panelPages";
import {toEnglishDigits,toPersianDigits} from "../../utils/digits";
import styles from "./HistoryTools.module.css";

const pages=[
  ["visitCursor","appointments","نوبت‌های بیشتر"],
  ["exerciseCursor","exercises","تمرین‌های بیشتر"],
  ["noticeCursor","notifications","اعلان‌های بیشتر"],
  ["peopleCursor","patients","مراجعان بیشتر"],
  ["doctorCursor","doctors","متخصصان بیشتر"]
];
function gregorian(raw){
  if(!raw)return;
  const value=toEnglishDigits(raw.trim());
  const parsed=moment.utc(value,"jYYYY/jMM/jDD");
  if(!parsed.isValid()||toEnglishDigits(parsed.format("jYYYY/jMM/jDD"))!==value)
    throw new Error("تاریخ شمسی را مانند ۱۴۰۵/۰۱/۰۱ وارد کنید.");
  return toEnglishDigits(parsed.format("YYYY-MM-DD"));
}
export default function HistoryTools(){
  const ctx=useContext(PanelPages);
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState(null);
  const {search,state}=useLocation();
  const tab=new URLSearchParams(search).get("tab")||state?.tab;
  if(!ctx||["calendar","financial"].includes(tab))return null;
  const {data,load}=ctx;
  const more=pages.filter(([key])=>data[key]);
  if(!more.length&&!matches&&!status)return null;
  async function request(body,filter=false){
    setBusy(true);setStatus("");
    try{
      const result=await load(body,filter);
      if(filter)setMatches({body,rows:result[body.section],cursor:result.visitCursor||result.peopleCursor});
      setStatus(filter?"نتایج جست‌وجو":"سوابق به فهرست‌های پنل اضافه شد.");
    }catch(e){setStatus(e.message);}
    finally{setBusy(false);}
  }
  function submit(e){
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.currentTarget));
    try{
      const from=gregorian(values.from),until=gregorian(values.until);
      if(from&&until&&from>until)throw new Error("تاریخ پایان پیش از شروع است.");
      void request({section:tab==="patients"?"patients":"appointments",q:values.q.trim(),from,until},true);
    }catch(error){setStatus(error.message);}
  }
  return <details className={styles.tools}>
    <summary>سوابق بیشتر و جست‌وجو · فهرست‌های پنل بخشی از سوابق را نشان می‌دهند</summary>
    <div>{more.map(([key,section,label])=><button key={key} disabled={busy} onClick={()=>request({section,before:data[key]})}>{label}</button>)}</div>
    <form onSubmit={submit}>
      <label>{tab==="patients"?"نام مراجع":"نام طرف جلسه"}<input name="q" maxLength={75} autoComplete="off"/></label>
      {tab!=="patients"&&<>{[["from","از تاریخ شمسی"],["until","تا تاریخ شمسی"]].map(([name,label])=><label key={name}>{label}
        <input name={name} placeholder="۱۴۰۵/۰۱/۰۱" dir="ltr" maxLength={10}/></label>)}</>}
      <button disabled={busy}>جست‌وجوی سوابق</button>
    </form>
    <p role="status">{busy?"در حال دریافت…":status}</p>
    {matches&&<>{!matches.rows.length&&<p>نتیجه‌ای پیدا نشد.</p>}
      {matches.rows.map(item=><p key={item.id}>{item.name||[data.patients?item.patient:item.doctor,item.date,item.startTime].join(" · ")} · شماره {toPersianDigits(item.id)}</p>)}
      {matches.cursor&&<button disabled={busy} onClick={()=>request({...matches.body,before:matches.cursor},true)}>صفحهٔ بعد</button>}
    </>}
  </details>;
}
