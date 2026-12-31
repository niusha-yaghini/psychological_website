import {useState} from "react";
import {useAdmin,readForm,text,date,money,number} from "./shared";
import {toEnglishDigits} from "../../utils/digits";
import s from "../Clinic.module.css";
import TrainingFile from "./TrainingFile";
import ui from "./Admin.module.css";

function Review(){
  const {data:{user,state,evidenceEnabled},ask}=useAdmin();
  const app=user.doctor.application;
  const [image,setImage]=useState("");
  const actions=state==="PENDING"?["APPROVE","CORRECT",...(evidenceEnabled?["DOCUMENT"]:[]),"REJECT"]:
    state==="VERIFIED"?[app.visible?"HIDE":"SHOW","SUSPEND","RECHECK"]:
    state==="REVOKED"||state==="CORRECTION"?[]:["RECHECK"];
  if(app.reservedLicense && state!=="REVOKED")actions.push("REVOKE");
  const [action,choose]=useState(actions[0]);
  const approve=action==="APPROVE";
  function submit(e){
    e.preventDefault();
    const values=readForm(e);
    ask(text(action)+" · "+user.doctor.fullName,"review",{...values,action,doctorId:app.doctorId,revision:app.revision,
      ...(approve&&{identityMatched:true,scopeMatched:true,result:"MATCH",licenseChecked:toEnglishDigits(values.licenseChecked)})});
  }
  return <section className={s.card}>
    <div className={s.line}><h2>بررسی پروانه · {text(state)}</h2><a href="https://my.pcoiran.ir/member/" target="_blank" rel="noreferrer">استعلام از سامانه رسمی ↗</a></div>
    <p>شماره پروانه <bdi>{app.license}</bdi> · عضویت {app.membership??"—"} · {app.visible?"نمایش عمومی مشروط به اعتبار":"پنهان"}</p>
    <p>{app.degree} · {app.field} · {app.province} · {app.city}</p>
    <p>{user.doctor.specialty} · {money(user.doctor.pricePerHour)} در ساعت</p>
    {user.doctor.bio&&<p>{user.doctor.bio}</p>}
    <p>ثبت موافقت {date(app.acceptedAt)} · پایان اعتبار {app.validUntil?date(+new Date(app.validUntil)-1):"—"}</p>
    {app.evidence&&state==="PENDING"&&(image?<><img className={s.evidence} src={"data:image/jpeg;base64,"+image} alt="تصویر پروانه مورد بررسی"/>
      <button onClick={()=>setImage("")}>بستن مدرک</button></>:<button onClick={()=>ask("مشاهده مدرک برای احراز صلاحیت","evidence",{doctorId:app.doctorId},r=>setImage(r.image))}>بررسی تصویر پروانه</button>)}
    <p className={s.callout}>نام، مالکیت شماره موبایل و پروانه، اعتبار، محدودیت‌ها و حوزه فعالیت را مستقلاً بررسی کنید. در صورت ابهام یا قطع سامانه، تأیید نکنید.</p>
    {app.developmentOnly?<p>نمونه محلی، تصمیم‌گیری غیرفعال است.</p>:actions.length>0&&<form className={s.stack} onSubmit={submit}>
      <div className={s.grid}>
        <label>تصمیم<select value={action} onChange={e=>choose(e.target.value)}>{actions.map(k=><option key={k} value={k}>{text(k)}</option>)}</select></label>
        <label>مرجع بررسی<select name="source" key={action} required defaultValue=""><option value="">انتخاب کنید</option>
          <option value="PCO_PORTAL">درگاه رسمی سازمان</option><option value="PCO_DIRECT">پاسخ مستقیم سازمان</option>
          {!approve&&<option value="INTERNAL">پیگیری داخلی</option>}</select></label>
        {approve?<><label>شماره پروانه مشاهده‌شده<input name="licenseChecked" inputMode="numeric" maxLength={40} required/></label>
          <label>آخرین روز اعتبار (میلادی)<input name="validThrough" type="date" required/></label></>:
          <label>نتیجه<select name="result" required defaultValue="" key={action}><option value="">انتخاب کنید</option>{(action==="REJECT"?["MISMATCH","INVALID","EXPIRED","RESTRICTED"]:
            ["INCOMPLETE","UNAVAILABLE","MISMATCH","INVALID","EXPIRED","RESTRICTED","OPERATIONAL"]).map(k=><option key={k} value={k}>{text(k)}</option>)}</select></label>}
      </div>
      {approve&&<><label className={s.check}><input type="checkbox" required/>هویت و مالکیت پروانه را تطبیق دادم.</label>
        <label className={s.check}><input type="checkbox" required/>فعال بودن پروانه، حوزه و مجاز بودن خدمات را احراز کردم.</label></>}
      <label>یادداشت داخلی بررسی<textarea name="internalNote" minLength={3} maxLength={800} required/></label>
      <label>پیام قابل مشاهده برای متقاضی<textarea name="message" minLength={3} maxLength={800} required/></label>
      <button>ثبت تصمیم</button>
    </form>}
    <details><summary>سوابق تصمیم‌ها</summary>{app.reviews.map(r=><div key={r.id}><strong>{text(r.decision)} · {text(r.result)}</strong>
      <p>{r.internalNote}</p><small>{r.source} · مدیر {r.reviewerId} · {date(r.createdAt)}</small></div>)}</details>
  </section>;
}
export default function Account(){
  const {data:{user,appointments,paid,earned,history,training,licenseOnly},ask}=useAdmin();
  const {patient,doctor}=user;
  if(licenseOnly) return doctor.application?<Review/>:<p>درخواست پروانه موجود نیست.</p>;
  const facts = patient ? [
    ["ایمیل",patient.email],["جنسیت",({male:"مرد",female:"زن"})[patient.gender]||patient.gender],
    ["تاریخ تولد",patient.birthDate&&new Date(patient.birthDate).toLocaleDateString("fa-IR",{timeZone:"UTC"})],
    ["نشانی",patient.address],["تماس اضطراری",patient.emergencyContact],["نسبت",patient.emergencyRelation],
  ] : [
    ["تخصص",doctor.specialty],["تجربه",number(doctor.experienceYears)+" سال"],["تعرفه ساعتی",money(doctor.pricePerHour)],
    ["روزهای فعالیت",doctor.availableDays?.join("، ")],["ساعت‌های کار",doctor.availableTimes?.join("، ")],
    ["تعطیلی‌ها",doctor.closedDates?.join("، ")],
  ];
  const name=user.patient?.fullName??user.doctor?.fullName;
  const state=user.isActive?"تعلیق حساب":"فعال‌سازی حساب";
  return <div className={s.stack}>
    <section className={s.card+" "+ui.profile}>
      <div className={s.line}>
        <div><h2>{name}</h2><small>{text(user.role)} · شناسه {number(user.id)} · عضویت {date(user.createdAt)}</small></div>
        <div><bdi>{/^9\d{9}$/.test(user.phone)?"0"+user.phone:user.phone}</bdi> · {user.isVerified?"شماره تأیید شده":"تأیید نشده"}</div>
      </div>
      <div className={ui.balances}>
        <div><small>نوبت‌ها</small><strong>{appointments.map(a=>text(a.status)+" "+number(a._count)).join("، ")||"بدون نوبت"}</strong></div>
        <div><small>مجموع پرداخت‌ها</small><strong>{money(paid)}</strong></div>
        <div><small>جلسات تکمیل و پرداخت‌شده</small><strong>{money(earned)}</strong></div>
      </div>
      <dl className={ui.facts}>{facts.map(([label,value])=>
        <div key={label}><dt>{label}</dt><dd><bdi>{value||"—"}</bdi></dd></div>)}</dl>
    </section>
    {training&&<TrainingFile key={user.id}/>}
    <section className={s.card}>
      <p className={s.callout}>تعلیق یا محدودیت حرفه‌ای باعث لغو خودکار نوبت یا بازپرداخت نمی‌شود. نوبت‌های بعدی را بررسی و پیگیری کنید.</p>
      {user.isVerified&&<form className={s.filters} onSubmit={e=>{e.preventDefault();ask(state+" · "+name,"action/account",
        {...readForm(e),userId:user.id,active:!user.isActive,updatedAt:user.updatedAt});}}>
        <label>علت تغییر وضعیت<select name="reason" required defaultValue=""><option value="">انتخاب کنید</option>
          <option value="REQUEST">درخواست کاربر</option><option value="SAFETY">ایمنی</option><option value="SUPPORT">پشتیبانی</option><option value="IDENTITY">بررسی هویت</option>
        </select></label><button className={s.secondary}>{state}</button>
      </form>}
    </section>
    {user.doctor?.application&&<Review/>}
    <div className={s.grid}>
      <form className={s.card} onSubmit={e=>{e.preventDefault();ask("ارسال پیام به "+name,"action/notice",{...readForm(e),userId:user.id});}}>
        <label>اعلان درون پنل<textarea name="note" minLength={3} maxLength={600} required/></label><button>ارسال اعلان</button>
      </form>
      <form className={s.card} onSubmit={e=>{
        e.preventDefault();const {appointmentId,...rest}=readForm(e);
        ask("ثبت پیگیری برای "+name,"action/support",{...rest,userId:user.id,...(appointmentId&&{appointmentId:Number(toEnglishDigits(appointmentId))})});
      }}>
        <label>موضوع پیگیری<select name="category">{["ACCOUNT","COMPLAINT","PAYMENT","APPOINTMENT","ERASURE"].map(k=><option value={k} key={k}>{text(k)}</option>)}</select></label>
        <label>شناسه نوبت (اختیاری)<input name="appointmentId" inputMode="numeric"/></label>
        <label>یادداشت داخلی بدون اطلاعات بالینی<textarea name="note" minLength={3} maxLength={600} required/></label>
        <button>ثبت پیگیری</button>
      </form>
    </div>
    {history.map(c=><article className={s.card} key={c.id}>{text(c.category)} · {c.note}<p>{c.resolution}</p></article>)}
  </div>;
}
