import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiAward, FiClock, FiFileText, FiMapPin, FiRefreshCw, FiUserCheck } from "react-icons/fi";
import AuthLayout, { AuthLandscape } from "../Auth/AuthLayout";
import controls from "../Auth/Login/Login.module.css";
import PhoneVerification from "../Auth/PhoneVerification/PhoneVerification";
import { protectedRequest } from "../../services/auth.service";
import { toEnglishDigits } from "../../utils/digits";
import page from "./Professional.module.css";

const sections = [
  {
    title: "مشخصات و پروانهٔ اشتغال",
    icon: FiUserCheck,
    fields: [
      ["fullName", "نام و نام خانوادگی", 150, "مطابق پروانه"],
      ["license", "شماره پروانه", 40, "مثلاً ۱۲۳۴۵"],
      ["membership", "شماره عضویت", 40, "مثلاً ۶۷۸۹۰"],
    ],
  },
  {
    title: "تحصیلات و تخصص",
    icon: FiAward,
    fields: [
      ["degree", "مدرک تحصیلی", 80, "مثلاً کارشناسی ارشد"],
      ["field", "رشته تحصیلی", 120, "مثلاً روان‌شناسی بالینی"],
      ["specialty", "حوزه تخصص", 150, "مطابق پروانه"],
    ],
  },
  {
    title: "محل فعالیت و تعرفه",
    icon: FiMapPin,
    fields: [
      ["province", "استان", 80, "مثلاً فارس"],
      ["city", "شهر", 80, "مثلاً شیراز"],
      ["pricePerHour", "تعرفه هر ساعت", 9, "مثلاً ۵۰۰۰۰۰"],
    ],
  },
];
const fields = sections.flatMap(section => section.fields);
const numeric = new Set(["license", "membership", "pricePerHour"]);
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
  const [invalid, setInvalid] = useState(null);
  useEffect(()=>{
    if(!account) return;
    const ctrl=new AbortController();
    protectedRequest(account.userId,"application",{signal:ctrl.signal})
      .then(r=>setStatus(r.data)).catch(e=>{if(!ctrl.signal.aborted)setError(e.message);});
    return ()=>ctrl.abort();
  },[account]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [details, status?.state]);
  if(details) return <PhoneVerification mode="professional" {...verification}
    onVerified={input=>verification.onVerified({...input,application:details})} onEdit={()=>{setDraft(details);setDetails(null);}}/>;

  async function submit(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    setError("");
    setInvalid(null);
    const showError = (key, message) => {
      setInvalid({key, message});
      event.currentTarget.elements.namedItem(key).focus();
    };
    const values={accept:form.has("accept")};
    for(const [key,label] of fields){
      const value=form.get(key).trim();
      if(key==="membership"&&!value) continue;
      if(numeric.has(key)){
        const number=toEnglishDigits(value).replace(/[ -]/g,"");
        if(!/^\d+$/.test(number)||/^0+$/.test(number)||(key==="pricePerHour" && Number(number)>715827882)){
          return showError(key, label+" معتبر وارد کنید.");
        }
        values[key]=key==="pricePerHour"?Number(number):number;
      } else {
        if(value.length<2 || !/\p{L}/u.test(value)) return showError(key, label+" را کامل وارد کنید.");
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
  const editable = !account || ["MISSING", "CORRECTION"].includes(status?.state);
  const StatusIcon = status?.state === "PENDING" ? FiClock : FiFileText;
  return (
    <AuthLayout wide={editable}>
      <div className={page.intro}>
        <div className={page.title}>
          <div className={page.brand}>
            <AuthLandscape />
            همکاری با روان‌کوک
          </div>
          {account ? (
            <button type="button" onClick={logout}>خروج</button>
          ) : (
            <Link to="/signup">ثبت‌نام مراجع <FiArrowLeft aria-hidden="true" /></Link>
          )}
        </div>
        <h1>{account ? "وضعیت درخواست همکاری" : <>ثبت‌نام <em>روان‌شناس</em></>}</h1>
        {editable && (
          <p>
            {account
              ? "اطلاعات خود را مطابق پروانهٔ اشتغال تکمیل کنید."
              : "اطلاعات را مطابق پروانهٔ اشتغال وارد کنید. پس از تأیید موبایل، درخواست شما بررسی می‌شود."}
          </p>
        )}
      </div>

      {account && !status && !error && <p role="status">در حال دریافت درخواست…</p>}
      {status && (
        <section className={page.status} aria-live="polite">
          <h2><StatusIcon aria-hidden="true" />{states[status.state]}</h2>
          {status.applicantMessage ? <p>{status.applicantMessage}</p> : status.state === "PENDING" && (
            <p>درخواست شما ثبت شد. برای پذیرش مراجع، ابتدا باید پروانهٔ اشتغال شما تأیید شود.</p>
          )}
          <button type="button" onClick={() => window.location.reload()}>
            <FiRefreshCw aria-hidden="true" /> بررسی دوباره وضعیت
          </button>
        </section>
      )}
      {editable && (
        <form className={page.form} onSubmit={submit} key={status?.revision}>
          {sections.map(({title, icon: Icon, fields: inputs}) => (
            <fieldset key={title}>
              <legend><span><Icon aria-hidden="true" />{title}</span></legend>
              <div className={page.grid}>
                {inputs.map(([key, label, max, placeholder]) => (
                  <label className={page.field} key={key}>
                    <span>{label} {key === "membership" && <small>(اختیاری)</small>}</span>
                    <span className={page.control}>
                      <input
                        name={key}
                        required={key !== "membership"}
                        maxLength={max}
                        placeholder={placeholder}
                        defaultValue={draft?.[key] ?? status?.[key] ?? ""}
                        readOnly={key === "license" && status?.lockedLicense}
                        inputMode={numeric.has(key) ? "numeric" : "text"}
                        dir={numeric.has(key) ? "ltr" : "rtl"}
                        aria-invalid={invalid?.key === key}
                        aria-describedby={invalid?.key === key ? "field-error" : undefined}
                        onChange={() => { if (invalid?.key === key) setInvalid(null); }}
                      />
                      {key === "pricePerHour" && <span className={page.unit}>تومان</span>}
                    </span>
                    {invalid?.key === key && (
                      <span id="field-error" role="alert" className={page.error}>{invalid.message}</span>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          {status?.documentRequested && (
            <label className={page.upload}>
              تصویر پروانه
              <span>فقط JPEG یا PNG تا ۲ مگابایت، بدون مدارک هویتی اضافه</span>
              <input type="file" name="evidence" accept="image/png,image/jpeg" required />
            </label>
          )}
          <label className={page.consent}>
            <input type="checkbox" name="accept" required />
            <span>صحت اطلاعات را تأیید می‌کنم و با نگهداری و بررسی آن‌ها برای احراز صلاحیت و نمایش نام، تخصص و تعرفه پس از تأیید موافقم.</span>
          </label>
          {error && <p role="alert" className={page.error}>{error}</p>}
          <button className={controls.btnVerification} type="submit" disabled={busy}>
            {busy ? "در حال ارسال…" : account ? "ارسال برای بررسی مجدد" : "ادامه و تأیید موبایل"}
            <FiArrowLeft aria-hidden="true" />
          </button>
        </form>
      )}
      {!editable && error && <p role="alert" className={page.error}>{error}</p>}
      {!account && (
        <p className={page.follow}>
          قبلاً درخواست داده‌اید؟ <Link to="/login">ورود و پیگیری درخواست</Link>
        </p>
      )}
    </AuthLayout>
  );
}
Professional.propTypes={account:PropTypes.shape({userId:PropTypes.number}),verification:PropTypes.shape({onVerified:PropTypes.func}),logout:PropTypes.func};
