import {useEffect, useState} from "react";
import {Link, useLocation} from "react-router-dom";
import PropTypes from "prop-types";
import {FiArrowLeft, FiCalendar, FiCheckCircle, FiClipboard, FiVideo, FiUserCheck} from "react-icons/fi";
import {getVisits} from "../../services/visits";
import {openHelp} from "../../components/Help/content";
import PublicHeader from "../Landing/PublicHeader";
import landing from "../Landing/Landing.module.css";
import s from "./Plans.module.css";

const steps=[
  [FiUserCheck,"درخواست همکاری","مشخصات حرفه‌ای را ثبت کنید. نتیجهٔ بررسی و درخواست اصلاح مدارک را در حساب خود ببینید."],
  [FiCalendar,"برنامهٔ کاری","پس از تأیید، معرفی و تعرفه را بررسی کنید. روزها، ساعت‌های پذیرش و تعطیلی‌ها را در تقویم تنظیم کنید."],
  [FiVideo,"روز جلسه","نوبت امروز را باز کنید. پیش از جلسه لینک را ثبت کنید و پس از پایان، نتیجهٔ واقعی را مشخص کنید."],
  [FiClipboard,"پیگیری","یادداشت خصوصی را جدا بنویسید. فقط تمرینی را که مراجع باید ببیند در بخش تمرین‌ها ثبت کنید."],
];
const cards=[
  ["برنزی","برای شروع کار مستقل","مدیریت نوبت‌ها","تقویم پایه و تعطیلی‌ها","یادداشت و تمرین پایه"],
  ["نقره‌ای","برای پیگیری منظم‌تر","همهٔ امکانات برنزی","گزارش مالی","قالب تمرین و تکرار · در برنامه"],
  ["طلایی","برای مدیریت یکپارچهٔ مطب","نوبت‌ها، جلسات و تمرین‌ها","تقویم و گزارش مالی","همگام‌سازی بیرونی و دستیار · در برنامه"]
];
const rows=[
  ["پروفایل و نوبت‌ها","دارد","دارد","دارد"],["تقویم پایه و تعطیلی","دارد","دارد","دارد"],
  ["نتیجه، یادداشت و تمرین پایه","دارد","دارد","دارد"],
  ["قالب و تکرار تمرین · در برنامه","ندارد","دارد","دارد"],
  ["گزارش مالی","پایه","پیشرفته","پیشرفته"],
  ["تقویم بیرونی · در برنامه","ندارد","ندارد","اختیاری"],
  ["دستیار محدود · در برنامه","ندارد","ندارد","اختیاری"],
];
const answers=[
  ["آیا جلسه هم رایگان است؟","خیر. اشتراک پنل رایگان است. مراجع تعرفهٔ تعیین‌شده برای جلسه را پیش از پرداخت می‌بیند."],
  ["کارمزد رزرو چقدر است؟","فعلاً صفر تومان است. برای نمونه، از یک جلسهٔ ۵۰۰ هزار تومانی چه از فهرست سایت و چه با لینک شخصی، سهم سامانه صفر است."],
  ["چطور مبدأ رزرو مشخص می‌شود؟","سابقهٔ هر نوبت با همین متخصص، حتی لغوشده، اولویت دارد. برای اولین رزرو، مسیر انتخاب همان وقت ثبت می‌شود. لینک شخصی و ورود مستقیم جدا هستند. این نشانه‌ها دلیل قطعی جذب نیستند. برای مراجع قبلی خارج از سایت، از بخش مالی درخواست اصلاح بدهید. فهرست مراجعان لازم نیست."],
  ["تا چه زمانی رایگان است؟","تاریخ پایان، تعرفهٔ بعدی، دورهٔ انتساب و مهلت اعتراض آینده هنوز اعلام نشده است. در این دوره محدودیت زمانی برای درخواست بررسی ندارید. تغییر شرایط، زمان و گزینه‌های ادامه پیشاپیش اعلام می‌شوند."],
  ["چه مدارکی لازم است؟","اطلاعات هویتی و حرفه‌ای، مدرک تحصیلی و شماره پروانه لازم است. تصویر مدرک را فقط در صورت درخواست در فرم امن بارگذاری کنید. دسترسی حرفه‌ای به تأیید و اعتبار پروانه وابسته است."],
  ["چه امکاناتی فعال است؟","برنامهٔ کاری، نوبت، لینک جلسه، ثبت نتیجه، یادداشت، تمرین و گزارش مالی فعال‌اند. موارد «در برنامه» هنوز ارائه نمی‌شوند."],
  ["چطور پلن را تغییر بدهم؟","فعلاً می‌توانید در پنل، پلن دلخواه آینده را انتخاب یا انتخابتان را حذف کنید. این انتخاب آزمایشی است. بدون پذیرش صریح خریدی انجام نمی‌شود. تغییر طرح سوابق مجاز، نوبت‌ها و تمرین جاری را حذف نمی‌کند."],
];

function Preview(){
  const [slot,setSlot]=useState("");
  const [stage,setStage]=useState(0);
  return <section id="preview" className={s.preview}>
    <div><small>نمونهٔ تعاملی · بدون ثبت اطلاعات</small><h2>یک جلسه را امتحان کنید</h2>
      <p>یکی از سه زمان ساختگی را انتخاب کنید. بعد، ثبت نتیجه و ارسال تمرین را از دید روان‌شناس ببینید.</p>
      <button onClick={()=>{setStage(0);setSlot("");}}>شروع دوباره</button></div>
    <div className={s.mock}>
      <b><FiCalendar/> تقویم نمونه · شنبه</b>
      <div className={s.times}>{["۱۰:۰۰","۱۳:۰۰","۱۶:۰۰"].map(t=><button key={t} disabled={stage>0} aria-pressed={slot===t} onClick={()=>setSlot(t)}>{t}</button>)}</div>
      <p aria-live="polite">{[slot?"ساعت "+slot+" انتخاب شد.":"سه وقت آزاد برای یک جلسهٔ آنلاین","نوبت نمونه رزرو شد. فرض کنید جلسه اکنون پایان یافته است.","نتیجه ثبت شد. تمرین نمونه را برای مراجع بفرستید.","در پنل مراجع · تمرین «ثبت فعالیت روزانه» دریافت شد."][stage]}</p>
      {stage<3?<button className={s.primary} disabled={!slot} onClick={()=>setStage(stage+1)}>{["رزرو نمونه","ثبت نتیجهٔ برگزارشده","ارسال تمرین نمونه"][stage]}</button>:<button onClick={()=>{setStage(0);setSlot("");}}>انتخاب نوبت بعدی</button>}
    </div>
  </section>;
}

export default function Plans({account,restoring,sessionError}){
  const {hash}=useLocation();
  const [state,setState]=useState("");
  const [retry,setRetry]=useState(0);
  const doctor=account?.role==="DOCTOR";
  useEffect(()=>{
    const ctrl=new AbortController();
    if(doctor&&!account.demoId) getVisits(account.userId,account.limited?"application":"partnership",ctrl.signal)
      .then(data=>{if(!ctrl.signal.aborted)setState(data.state||data.tier);})
      .catch(()=>{if(!ctrl.signal.aborted)setState("ERROR");});
    return ()=>ctrl.abort();
  },[account?.userId,account?.limited,account?.demoId,doctor,retry]);
  useEffect(()=>{
    const previous=document.title;
    document.title="امکانات پنل روان‌شناسان | روان‌کوک";
    if(hash==="#compare"||hash==="#preview")document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0,0);
    return ()=>{document.title=previous;};
  },[hash]);
  const cta=sessionError?<button onClick={()=>window.location.reload()}>ارتباط با حساب برقرار نشد. تلاش دوباره</button>:restoring||(doctor&&!state&&!account.demoId)?<span role="status">بررسی وضعیت حساب…</span>:
    state==="ERROR"?<button onClick={()=>{setState("");setRetry(retry+1);}}>تلاش دوباره برای دریافت وضعیت</button>:
    account&&!doctor?<p>اکنون با حساب مراجع وارد شده‌اید. برای همکاری، از حساب خارج شوید و با شمارهٔ حرفه‌ای مجزا درخواست دهید.</p>:
    <Link className={s.primary} to={doctor&&!account.limited?"/doctor-dashboard":"/professional"}>
      {!doctor?"درخواست همکاری":account.limited?(["MISSING","CORRECTION"].includes(state)?"تکمیل مدارک":"پیگیری درخواست"):
        state==="GOLD"?"ورود به پنل طلایی":"ورود به پنل"} <FiArrowLeft aria-hidden="true"/></Link>;
  return <div className={landing.landing}><PublicHeader page="plans" account={account}/>
    <main className={s.page}>
      <section className={s.hero}><span>همکاری با روان‌کوک</span>
        <h1>امکانات پنل روان‌شناسان</h1>
        <p>در دورهٔ آزمایشی، بدون پرداخت حق اشتراک از امکانات فعال پنل طلایی استفاده کنید. برای شروع، درخواست همکاری ثبت کنید. پس از تأیید مدارک، زمان‌های آزاد خود را مشخص کنید و نوبت‌ها را از پنل مدیریت کنید. تعرفهٔ جلسه از هزینهٔ اشتراک جداست.</p>
        <div className={s.actions}>{cta}<Link to="#compare">مقایسهٔ پلن‌ها</Link><Link to="#preview">دیدن نمونه</Link></div>
      </section>
      <h2>از درخواست تا پیگیری جلسه</h2>
      <ol className={s.steps}>{steps.map(([Icon,title,body],i)=><li key={title}><Icon aria-hidden="true"/><h3>{"۱۲۳۴"[i]} · {title}</h3><p>{body}</p></li>)}</ol>
      <Preview/>
      <section id="compare"><h2>مقایسهٔ پلن‌ها</h2>
        <p>در دورهٔ آزمایشی از پنل طلایی رایگان استفاده کنید. برنز و نقره فقط برای مقایسهٔ پیشنهادی پس از این دوره هستند.</p>
        <div className={s.cards}>{cards.map(([name,desc,...perks],i)=><article key={name}>
          {i===2&&<span className={s.seal}>فعلاً رایگان</span>}<h3>{name}</h3><p>{desc}</p>
          <ul>{perks.map(item=><li key={item}><FiCheckCircle aria-hidden="true"/>{item}</li>)}</ul>
          <strong>{i===2?"اشتراک رایگان · جلسه با تعرفه":"برای مقایسه"}</strong>
        </article>)}</div>
        <table><caption>تقسیم‌بندی پیشنهادی امکانات بعد از دورهٔ آزمایشی</caption>
          <thead><tr>{["امکان","برنزی","نقره‌ای","طلایی"].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
          <tbody>{rows.map(([label,...values])=><tr key={label}><th scope="row">{label}</th>{values.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody>
        </table>
        <div className={s.actions}>{cta}</div>
      </section>
      <section><h2>شرایط همکاری و پرسش‌های متداول</h2><p>نسخهٔ ۱ · اشتراک و کارمزد صفر است. برای پرسش بیشتر، «کمک و پشتیبانی» را باز کنید.</p>
        {answers.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <button onClick={()=>openHelp("faq")}>کمک و پشتیبانی همکاری</button>
      </section>
    </main></div>;
}
Plans.propTypes={sessionError:PropTypes.string,account:PropTypes.object,restoring:PropTypes.bool};
