import {useEffect,useState,useRef} from "react";
import {FiHome,FiUsers,FiBriefcase,FiCalendar,FiCreditCard,FiCheckSquare,FiList,FiGlobe,FiBell,FiHelpCircle,FiShield,FiLogOut,FiMenu} from "react-icons/fi";
import {adminRequest} from "../../services/admin.service";
import {toEnglishDigits} from "../../utils/digits";
import logo from "../../../public/images/logo/logo2.png";
import {AdminContext,readForm,states,text,titles,number} from "./shared";
import {Overview,Records} from "./Records";
import Account from "./Account";
import {Content,Questionnaire} from "./Content";
import s from "../Clinic.module.css";
import ui from "./Admin.module.css";

const passwordMinLength = import.meta.env.DEV ? 6 : 14;
const icons=[FiHome,FiUsers,FiBriefcase,FiCalendar,FiCreditCard,FiCheckSquare,FiList,FiGlobe,FiBell,FiHelpCircle,FiShield];
export default function Admin(){
  const [session,setSession]=useState();
  const [challenge,setChallenge]=useState(null);
  const [requested,setPage]=useState("overview");
  const page=session?.pages && !session.pages.includes(requested) ? session.pages[0] : requested;
  const [target,setTarget]=useState(null);
  const [filters,setFilters]=useState({});
  const [revision,reload]=useState(0);
  const [data,setData]=useState(null);
  const [menu,setMenu]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(null);
  const [modalError,setModalError]=useState("");
  const dialog=useRef();
  const userId=session?.userId;
  const configuration=["content","questionnaire"].includes(page);
  const url=target?"account/"+target:configuration?"configuration":(page==="overview"?"overview":"list/"+page)+"?"+new URLSearchParams(filters);
  useEffect(()=>{
    let mounted=true;
    adminRequest("session").then(r=>{if(mounted)setSession(r);}).catch(e=>{
      if(!mounted)return;
      if(e.status!==401)setError(e.message);
      setSession(null);
    });
    return ()=>{mounted=false;};
  },[]);
  useEffect(()=>{
    if(!userId)return;
    const expire=()=>window.location.reload();
    const until=Math.min(Date.parse(session.expiresAt),session.pages ? Date.parse(session.reviewUntil):Infinity);
    const timer=setTimeout(expire,Math.max(0,until-Date.now()));
    return ()=>clearTimeout(timer);
  },[userId,session]);
  useEffect(()=>{
    if(!userId)return;
    const controller=new AbortController();
    setData(null);setError("");
    adminRequest(url,{userId,signal:controller.signal}).then(value=>{
      if(!controller.signal.aborted)setData(value);
    }).catch(e=>{
      if(controller.signal.aborted)return;
      if(e.status===401)window.location.reload();
      else setError(e.message);
    });
    return ()=>controller.abort();
  },[url,userId,revision,page]);
  useEffect(()=>{if(confirm)dialog.current.showModal();},[confirm]);
  useEffect(()=>{
    if(!menu)return;
    function dismiss(event){
      if(event.key==="Escape"){
        setMenu(false);
        document.querySelector('[aria-controls="admin-nav"]')?.focus();
      }
    }
    document.addEventListener("keydown",dismiss);
    return ()=>document.removeEventListener("keydown",dismiss);
  },[menu]);
  async function login(event){
    event.preventDefault();if(busy)return;
    const values=readForm(event);
    setError("");setBusy(true);
    try{
      if(!challenge){
        await adminRequest("challenge",{body:values});setChallenge(values);
      }else{
        await adminRequest("verify",{body:{...challenge,code:toEnglishDigits(values.code)}});
        setChallenge(null);setSession(await adminRequest("session"));
      }
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  function navigate(section,id=null){
    setMenu(false);setSuccess("");setError("");setData(null);setPage(section);setTarget(id);
    if(!id && section!==page)setFilters({});
    reload(v=>v+1);window.scrollTo(0,0);
  }
  function ask(title,path,payload,callback){
    setModalError("");setConfirm({title,path,payload,callback});
  }
  async function submit(event){
    event.preventDefault();if(busy)return;
    const {password}=readForm(event);
    setBusy(true);setModalError("");
    try{
      const result=await adminRequest(confirm.path,{userId,body:{password,data:confirm.payload}});
      if(confirm.callback)confirm.callback(result);
      else {reload(v=>v+1);setSuccess("تغییر با موفقیت ثبت شد.");window.scrollTo(0,0);}
      setConfirm(null);
    }catch(e){if(e.status===401)window.location.reload();else setModalError(e.message);}finally{setBusy(false);}
  }
  const update=next=>{setSuccess("");setFilters(next);};
  if(session===undefined)return <main className={s.shell} role="status">بررسی نشست مدیریت…</main>;
  if(!session)return <main className={s.shell+" "+ui.login} dir="rtl"><section className={s.paper+" "+s.signin}>
    <a href="/"><img className={s.brand} src={logo} alt="روان‌کوک"/></a><h1>ورود به مدیریت</h1>
    <p>{challenge?"کد تأیید ارسال‌شده را وارد کنید.":"ورود فقط برای مدیران مجاز است."}</p>
    <form className={s.stack} onSubmit={login} key={challenge?"verify":"login"}>
      {challenge?<label>کد تأیید مدیریت<input name="code" dir="ltr" required inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={6}/></label>:<>
        <label>شماره موبایل مدیر<input name="phone" dir="ltr" required autoComplete="username" inputMode="tel" maxLength={32}/></label>
        <label>رمز مدیریت<input name="password" dir="ltr" type="password" required autoComplete="current-password" minLength={passwordMinLength} maxLength={128}/></label></>}
      <button disabled={busy}>{challenge?"تأیید و ورود":"دریافت کد تأیید"}</button>
      {challenge&&<button type="button" className={s.secondary} onClick={()=>setChallenge(null)}>بازگشت به ورود</button>}
    </form>{error&&<p role="alert" className={s.error}>{error}</p>}
  </section></main>;
  const dateRange=["appointments","transactions","orders","audit","overview"].includes(page);
  return <AdminContext.Provider value={{page,filters,data,navigate,update,ask,userId}}>
    <main className={s.panel+" "+ui.console} dir="rtl">
      <aside className={s.nav}>
        <div className={s.line}><a href="/"><img src={logo} alt="روان‌کوک" className={s.brand}/></a>
          <button className={s.menuToggle} aria-expanded={menu} aria-controls="admin-nav" onClick={()=>setMenu(!menu)}><FiMenu/> منوی مدیریت</button></div>
        <nav id="admin-nav" aria-label="مدیریت" className={menu?s.open:""}>
          {Object.entries(titles).map(([key,label],i)=>{if(session.pages && !session.pages.includes(key))return null;const Icon=icons[i]??FiShield;return <button key={key} aria-current={key===page?"page":undefined}
            onClick={()=>{setFilters({});navigate(key);}}><Icon/>{label}</button>;})}
          <button onClick={async()=>{try{await adminRequest("logout",{userId,body:{}});window.location.reload();}catch(e){setError(e.message);}}}><FiLogOut/>خروج مدیر</button>
        </nav>
      </aside>
      <div className={s.body}>
        <header className={s.line}><div><small>مدیریت روان‌کوک</small><h1>{target?"بررسی حساب":titles[page]}</h1></div>
          <button className={s.secondary} onClick={()=>navigate(page)}>{target?"بازگشت به فهرست":"به‌روزرسانی"}</button></header>
        {!target&&!configuration&&<form className={s.filters} key={page} onSubmit={e=>{
          e.preventDefault();update(Object.fromEntries(Object.entries(readForm(e)).filter(([,v])=>v)));
        }}>
          {page!=="overview"&&<>
            <label>جست‌وجو<input name="q" type="search" defaultValue={filters.q} placeholder={["notices","support"].includes(page)?"شناسه":"نام یا شناسه"}/></label>
            {states[page]&&<label>وضعیت<select name="state" defaultValue={filters.state}><option value="">همه</option>
              {states[page].map(v=><option key={v} value={v}>{text(v)}</option>)}</select></label>}
            <label>ترتیب شناسه<select name="sort" defaultValue={filters.sort}><option value="desc">نزولی</option><option value="asc">صعودی</option></select></label>
          </>}
          {dateRange&&<><label>از تاریخ (میلادی)<input type="date" name="from" defaultValue={filters.from}/></label>
            <label>تا تاریخ (میلادی)<input type="date" name="to" defaultValue={filters.to}/></label></>}
          <button>اعمال فیلتر</button>
        </form>}
        {error?<p className={s.error} role="alert">{error}</p>:success&&<p className={s.callout} role="status">{success}</p>}
        {!data&&!error?<p role="status">در حال دریافت اطلاعات…</p>:!data?null:target?<Account/>:page==="overview"?<Overview/>:
          page==="content"?<Content/>:page==="questionnaire"?<Questionnaire/>:<Records/>}
        {data?.items&&<div className={s.actions}><button disabled={data.page===1} onClick={()=>update({...filters,page:data.page-1})}>قبلی</button>
          صفحه {number(data.page)}<button disabled={!data.more} onClick={()=>update({...filters,page:data.page+1})}>بعدی</button></div>}
      </div>
      {confirm&&<dialog ref={dialog} aria-labelledby="admin-confirm" className={s.dialog} onCancel={e=>{if(busy)e.preventDefault();else setConfirm(null);}}>
        <h2 id="admin-confirm">{confirm.title}</h2><p>این اقدام در تاریخچه مدیریت ثبت می‌شود.</p>
        <form onSubmit={submit} className={s.stack}><label>تأیید رمز مدیر<input type="password" autoComplete="current-password" name="password" required minLength={passwordMinLength} maxLength={128} dir="ltr"/></label>
        {modalError&&<p role="alert" className={s.error}>{modalError}</p>}
        <div className={s.actions}><button disabled={busy}>تأیید نهایی</button><button className={s.secondary} type="button" disabled={busy} onClick={()=>setConfirm(null)}>انصراف</button></div></form>
      </dialog>}
    </main>
  </AdminContext.Provider>;
}
