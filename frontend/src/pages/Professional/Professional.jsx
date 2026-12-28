import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import PhoneVerification from "../Auth/PhoneVerification/PhoneVerification";
import { protectedRequest } from "../../services/auth.service";
import { toEnglishDigits } from "../../utils/digits";
import logo from "../../../public/images/logo/logo2.png";
import s from "../Clinic.module.css";

const fields = [
  ["fullName","نام و نام خانوادگی مطابق پروانه",150],["specialty","حوزه تخصص طبق پروانه",150],
  ["license","شماره پروانه اشتغال",40],["membership","شماره عضویت (اختیاری)",40],
  ["degree","مدرک تحصیلی",80],["field","رشته تحصیلی",120],
  ["province","استان فعالیت",80],["city","شهر فعالیت",80],["pricePerHour","تعرفه هر ساعت (تومان)",9],
];
const states={PENDING:"در انتظار بررسی",CORRECTION:"نیاز به اصلاح",REJECTED:"رد شده",SUSPENDED:"دسترسی حرفه‌ای تعلیق شده",
  EXPIRED:"اعتبار پروانه پایان یافته",REVOKED:"دسترسی حرفه‌ای لغو شده",MISSING:"تکمیل مشخصات حرفه‌ای",VERIFIED:"تأیید شده"};
function readImage(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(",")[1]);
    reader.onerror=()=>reject(new Error("خواندن تصویر ممکن نشد."));
    reader.readAsDataURL(file);
  });
}

export default function Professional({account,verification,logout}){
  const [status,setStatus]=useState(null);
  const [details,setDetails]=useState(null);
  const [draft,setDraft]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    if(!account) return;
    const ctrl=new AbortController();
    protectedRequest(account.userId,"application",{signal:ctrl.signal})
      .then(r=>setStatus(r.data)).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);});
    return ()=>ctrl.abort();
  },[account]);
  if(details) return <PhoneVerification mode="professional" {...verification}
    onVerified={input=>verification.onVerified({...input,application:details})} onEdit={()=>{setDraft(details);setDetails(null);}}/>;

  async function submit(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    setError("");
    const values={accept:form.has("accept")};
    for(const [key,label] of fields){
      const value=form.get(key).trim();
      if(key==="membership"&&!value) continue;
      if(["license","membership","pricePerHour"].includes(key)){
        const number=toEnglishDigits(value).replace(/[ -]/g,"");
        if(!/^\d+$/.test(number)||/^0+$/.test(number)||(key==="pricePerHour" && Number(number)>715827882)){
          setError(label+" معتبر وارد کنید.");return;
        }
        values[key]=key==="pricePerHour"?Number(number):number;
      } else {
        if(value.length<2 || !/\p{L}/u.test(value)){setError(label+" را کامل وارد کنید.");return;}
        values[key]=value;
      }
    }
    if(!account){setDetails(values);return;}
    setBusy(true);
    try{
      if(status.documentRequested){
        const file=form.get("evidence");
        if(!file?.size||file.size>2097152||!["image/png","image/jpeg"].includes(file.type))throw new Error("تصویر PNG یا JPEG تا دو مگابایت انتخاب کنید.");
      }
      const evidence=status.documentRequested?await readImage(form.get("evidence")):undefined;
      const response=await protectedRequest(account.userId,"application",{method:"POST",
        body:JSON.stringify({revision:status.revision,details:values,evidence})});
      setStatus(response.data);
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <main dir="rtl" lang="fa" className={s.shell}>
    <section className={s.paper}>
      <header className={s.line}><Link to="/"><img className={s.brand} src={logo} alt="روان‌کوک"/></Link>
        {account?<button className={s.secondary} onClick={logout}>خروج</button>:<Link to="/signup">ثبت‌نام مراجع</Link>}</header>
      <h1>{account?"وضعیت درخواست حرفه‌ای":"ثبت‌نام روان‌شناس"}</h1>
      {account&&!status&&!error&&<p role="status">در حال دریافت درخواست…</p>}
      {status&&<div className={s.callout}><h2>{states[status.state]}</h2>
        <p>{status.applicantMessage}</p>
        <button className={s.secondary} onClick={()=>window.location.reload()}>بررسی دوباره وضعیت</button></div>}
      {(!account||["MISSING","CORRECTION"].includes(status?.state))&&<>
        <p>اطلاعات را مطابق پروانه وارد کنید. پس از تأیید موبایل، مدیر درخواست شما را بررسی می‌کند. عضویت به‌تنهایی برای پذیرش مراجع کافی نیست.</p>
        <form onSubmit={submit} key={status?.revision}>
          <div className={s.grid}>{fields.map(([key,label,max])=><label key={key}>{label}
            <input name={key} required={key!=="membership"} maxLength={max} defaultValue={draft?.[key]??status?.[key]??""}
              readOnly={key==="license"&&status?.lockedLicense}
              inputMode={["license","membership","pricePerHour"].includes(key)?"numeric":"text"}/></label>)}</div>
          {status?.documentRequested&&<label>تصویر پروانه (فقط JPEG یا PNG تا ۲ مگابایت، بدون مدارک هویتی اضافه)
            <input type="file" name="evidence" accept="image/png,image/jpeg" required/></label>}
          <label className={s.check}><input type="checkbox" name="accept" required/>صحت اطلاعات را تأیید می‌کنم و با نگهداری و بررسی آن‌ها برای احراز صلاحیت و نمایش نام، تخصص و تعرفه پس از تأیید موافقم.</label>
          <button disabled={busy}>{account?"ارسال برای بررسی مجدد":"ادامه و تأیید موبایل"}</button>
        </form>
      </>}
      {error&&<p role="alert" className={s.error}>{error}</p>}
      {!account&&<p><Link to="/login">قبلاً درخواست داده‌ام، ورود و پیگیری</Link></p>}
    </section>
  </main>;
}
Professional.propTypes={account:PropTypes.shape({userId:PropTypes.number}),verification:PropTypes.shape({onVerified:PropTypes.func}),logout:PropTypes.func};
