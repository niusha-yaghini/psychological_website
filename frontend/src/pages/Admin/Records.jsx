import { toPersianDigits } from "../../utils/digits";
import {mediaUrl} from "../Landing/content";
import PropTypes from "prop-types";
import { toEnglishDigits } from "../../utils/digits";
import {useAdmin,readForm,text,date,money,number} from "./shared";
import s from "../Clinic.module.css";
import ui from "./Admin.module.css";

export function Overview(){
  const {data:d,navigate}=useAdmin();
  const count=(rows,key,field="status")=>rows.find(row=>row[field]===key)?._count??0;
  const total=rows=>rows.reduce((sum,row)=>sum+row._count,0);
  const metrics=[
    ["حساب‌های ثبت‌شده",total(d.users)],["حساب فعال",d.active],["مراجعان",count(d.users,"PATIENT","role")],
    ["روان‌شناسان",count(d.users,"DOCTOR","role")],["دارای تأیید فعال",d.verified],["منتظر بررسی",d.pending],
    ["رد، تعلیق یا لغو",d.restricted],["پروانه منقضی",d.expired],
  ];
  const periods=[["عضو جدید",d.registered],["تعداد نوبت‌ها",total(d.appointments)],["نوبت آینده",d.upcoming],
    ...["CONFIRMED","COMPLETED","CANCELLED","NO_SHOW"].map(key=>[text(key),count(d.appointments,key)]),
    ["تراکنش ناموفق",count(d.volumes,"FAILED")],["پرداخت در انتظار",count(d.orders,"PENDING")],
    ["پرداخت نیازمند بررسی",count(d.orders,"REVIEW")],["پرداخت ناموفق",count(d.orders,"FAILED")]];
  const boxes=rows=><div className={s.tiles}>{rows.map(([label,value])=><article key={label} className={s.card}>
    <span>{label}</span><strong>{number(value)}</strong></article>)}</div>;
  return <><section className={ui.summary}>
      <div><h2>وضعیت فعلی سامانه</h2><p>{date(d.checkedAt)}</p></div>
      <div className={ui.quick}>
        <button onClick={()=>navigate("patients")}>پرونده مراجعان</button>
        <button onClick={()=>navigate("doctors")}>بررسی روان‌شناسان</button>
      </div>
    </section>{boxes(metrics)}
    <h2>فعالیت در بازه انتخابی</h2><p>مبنای بازه، تاریخ ثبت حساب، زمان نوبت و تاریخ ایجاد رکورد مالی است.</p>{boxes(periods)}
    <section className={s.card}><h2>حجم تراکنش‌های پرداخت‌شده</h2>
      <strong>{money(d.volumes.find(r=>r.status==="PAID")?._sum.amount)}</strong><p>این مبلغ درآمد پلتفرم یا تسویه با درمانگران را نشان نمی‌دهد.</p></section>
    <section className={s.callout}><h2>پیگیری عملیات</h2>
      <p>درخواست باز {number(d.openCases)} · پرداخت عقب‌افتاده {number(d.late)} · نتیجه ثبت‌نشده پس از مهلت {number(d.missing)}</p>
      <p>آخرین پاسخ پایگاه داده {date(d.checkedAt)} · دریافت مدرک {d.evidenceEnabled?"فعال":"غیرفعال"}</p>
    </section>
    <section className={s.card}><h2>وضعیت همین پردازش سرور</h2>
      {d.queue&&<section>
        <h3>صف پرداخت و ارسال</h3>
        <p>قدیمی‌ترین سفارش باز {d.queue.oldest?date(d.queue.oldest):"ندارد"} · تعداد تلاش‌های سفارش‌های باز {number(d.queue.attempts)}</p>
        <p>نیازمند بررسی مالی {number(d.queue.reviewCount)} · ارسال ناموفق نهایی {number(d.queue.dead)}</p>
        <button onClick={()=>navigate("orders")}>بررسی سفارش‌ها</button>
      </section>}
      <p>از {date(d.health.since)} · خطاهای سمت سرور {number(d.health.serverErrors)}</p>
      {[["پیگیری نوبت‌ها",d.health.followups],["نگهداری و تطبیق",d.health.maintenance]].map(([label,task])=><p key={label}>{label} · {task.startedAt?"آخرین پایان اجرا «"+date(task.finishedAt)+"» · خطاها "+number(task.failures):"اجرایی ثبت نشده"}</p>)}
      <h2>آخرین رویدادهای مدیریت در بازه</h2>{d.recent.map((row,i)=><p key={i}>{text(row.action)} · {date(row.createdAt)}</p>)}
    </section></>;
}
const actions = { MATCH:"تطبیق واریز", REFUND:"بازپرداخت", PAYOUT:"تسویه با روان‌شناس", REVERSE:"اصلاح ثبت قبلی" };

function Ledger({row}) {
  const {ask} = useAdmin();
  const reversible = row.entries.filter(e => e.kind !== "REVERSE" && !row.entries.some(r => r.reversesId === e.id));
  function submit(e) {
    e.preventDefault();
    const form = readForm(e);
    const previous = reversible.find(v => v.id === Number(form.kind));
    const kind = previous ? "REVERSE" : form.kind;
    const amount = previous?.amount ?? Number(toEnglishDigits(form.amount));
    ask(actions[kind]+" · "+money(amount)+" · "+row.id,"action/ledger",{
      order:row.id,kind,amount,reference:toEnglishDigits(form.reference),
      ...(previous && {reversesId:previous.id}),
    });
  }
  return <details>
    <summary>تطبیق و گردش مالی · {row.matched ? "تطبیق شده" : "در انتظار تطبیق"}</summary>
    <p>بازپرداخت {money(row.refunded)} · تسویه {money(row.settled)} · مانده {money(row.matched-row.refunded-row.settled)}</p>
    {row.entries.map(e => <p key={e.id}>#{number(e.id)} {actions[e.kind]} {money(e.amount)} · {date(e.createdAt)}
      {e.reversesId && " · اصلاح ردیف "+number(e.reversesId)}</p>)}
    <p>فقط عملیات انجام‌شده در بانک را ثبت کنید. ثبت در این بخش وجهی منتقل نمی‌کند. اصلاح، کل ردیف انتخابی را معکوس می‌کند.</p>
    {row.provider === "sandbox" && <p>شناسهٔ تطبیق آزمایشی <bdi style={{overflowWrap:"anywhere"}}>test-{row.id}</bdi></p>}
    <form onSubmit={submit} className={s.stack}>
      <label>عملیات<select name="kind" required>
        {!row.matched ? <option value="MATCH">{actions.MATCH}</option> : <>
          <option value="REFUND">{actions.REFUND}</option>
          {row.status === "PAID" && <option value="PAYOUT">{actions.PAYOUT} پس از اتمام جلسه</option>}
        </>}
        {reversible.map(e => <option key={e.id} value={e.id}>اصلاح ردیف {number(e.id)} · {actions[e.kind]}</option>)}
      </select></label>
      <label>مبلغ به تومان<input inputMode="numeric" name="amount" required defaultValue={row.amount}/></label>
      <label>شناسهٔ یکتای عملیات بانکی<input dir="ltr" name="reference" required minLength={4} maxLength={120}/></label>
      <button>بررسی و تأیید ثبت</button>
    </form>
  </details>;
}
Ledger.propTypes = {row:PropTypes.object.isRequired};

export function Records(){
  const {data,page,navigate,ask,userId}=useAdmin();
  const scopes={OWNER:"مدیر اصلی",FINANCE:"مالی",SUPPORT:"پشتیبانی",LICENSE:"ارزیاب پروانه",MODERATOR:"ناظر نظرها",DISABLED:"مسدود"};
  const person=["patients","doctors"].includes(page);
  return <div className={person?ui.directory:s.stack}>
    {page==="orders" && data.journal && <section className={s.card}>
      <h2>گردش دفتر مالی</h2>
      <p>بر اساس زمان ثبت عملیات در بازهٔ انتخابی، برای همهٔ سفارش‌ها و با احتساب اصلاحات. برای تطبیق روزانه، ابتدا و انتهای بازه را یک روز انتخاب کنید.</p>
      <p>دریافت تطبیق‌شده {money(data.journal.matched)} · بازپرداخت {money(data.journal.refunded)} · سهم سامانه ۰ تومان</p>
      <p>خالص {money(data.journal.matched-data.journal.refunded)} · تسویه {money(data.journal.settled)}</p>
    </section>}
    {page==="notices"&&<p>وضعیت پیام‌های سیستمی درون پنل. برای ارسال پیام، جزئیات حساب را باز کنید.</p>}
    {!data.items.length&&<p className={s.callout}>موردی پیدا نشد.</p>}
    {data.items.map(row=>{
      if(page==="media")return <article key={row.updatedAt+row.id} className={s.card}>
        <h2>{row.title}</h2>
        <p>تاریخ انتشار {date(row.publishedAt,true)} · {row.hasTranscript?"متن ثبت شده":"بدون متن"}</p>
        {mediaUrl(row.audioUrl) && <audio controls preload="none" style={{maxWidth:"100%"}} src={row.audioUrl}
          onError={e=>{e.currentTarget.nextElementSibling.hidden=false;}}/>}
        <p hidden role="alert">پخش ممکن نشد. نشانی فایل را بررسی کنید.</p>
        <form className={s.stack} onSubmit={e=>{e.preventDefault();
          ask("ثبت وضعیت پخش "+row.title,"action/media",{...readForm(e),id:row.id,updatedAt:row.updatedAt});}}>
          <label>نشانی صوت (برای توقف پخش خالی بگذارید)<input dir="ltr" maxLength={500} name="audioUrl" defaultValue={row.audioUrl ?? ""}/></label>
          <label>مجوز انتشار (عنوان عمومی، بدون اطلاعات محرمانه)<input name="mediaLicense" maxLength={200} defaultValue={row.mediaLicense ?? ""}/></label>
          <small>پیش از انتشار، حق استفاده و پخش فایل را بررسی کنید. با توقف پخش، متن قسمت همچنان قابل خواندن است.</small>
          <button>ثبت وضعیت پخش</button>
        </form>
      </article>;
      if(page==="comments")return <article className={s.card} key={row.id}>
        <h2>نظر شماره {number(row.id)}</h2><p>{row.comment}</p>
        <div className={s.actions}>{["APPROVED","REJECTED"].map(status=><button key={status}
          onClick={()=>ask("تصمیم دربارهٔ نظر "+number(row.id),"action/moderate",{reviewId:row.id,status})}>
          {status==="APPROVED"?"تأیید نظر":"رد نظر"}</button>)}</div>
      </article>;
      if(page==="access")return <article className={s.card} key={row.id}>
        <h2>مدیر {number(row.id)} · {scopes[row.adminCredential.scope]} · انتهای شماره {row.ending}</h2>
        <p>مهلت بازبینی {date(row.adminCredential.reviewUntil)}</p>
        {row.id!==userId && <form className={s.stack} onSubmit={e=>{e.preventDefault();
          const {scope}=readForm(e);ask("مدیر "+number(row.id)+" · "+scopes[scope],"action/access",{userId:row.id,scope});}}>
          <label>دسترسی برای ۹۰ روز<select name="scope" required defaultValue="">
            <option value="">انتخاب نقش</option>
            {Object.keys(scopes).filter(key=>key!=="OWNER").map(key=><option key={key} value={key}>{scopes[key]}</option>)}
          </select></label>
          <button>ثبت دسترسی و پایان نشست‌های قبلی</button>
        </form>}
      </article>;
      const relation=row.appointment??row;
      return <article key={row.id} className={s.card}>
        <div className={s.line}>
          <strong>{row.name??row.title??text(row.category??row.action??row.status)}</strong>
          <bdi style={{overflowWrap:"anywhere"}}>#{row.id}</bdi>
        </div>
        {person&&<div className={s.line}><p>{row.active?"فعال":"غیرفعال"} · {row.verified?"شماره تأیید شده":"شماره تأیید نشده"} {row.professional&&" · "+text(row.professional)}</p>
          <button onClick={()=>navigate(page,row.id)}>بررسی حساب</button></div>}
        {relation.patient&&<p>مراجع {relation.patient.fullName} · روان‌شناس {relation.doctor?.fullName??"—"}</p>}
        {page==="appointments"&&<>
          <p>{date(row.startAt,true)} · {number(row.durationMinutes)} دقیقه · {text(row.transactions[0]?.status)}</p>
          {row.cancelledAt&&<p>لغو {date(row.cancelledAt)} توسط {row.cancelledBy==="doctor"?"روان‌شناس":"مراجع"}</p>}
          {row.noShowAt&&<p>زمان ثبت نتیجهٔ معوق {date(row.noShowAt)} · تعیین تکلیف {date(row.resolvedAt)}</p>}
          <button className={s.secondary} onClick={()=>navigate("patients",row.patient.userId)}>پیگیری حساب مراجع</button>
        </>}
        {row.entries && ["PAID","REVIEW"].includes(row.status) && <Ledger row={row}/>}
        {row.amount!=null&&<p>{money(row.amount)} {row.paidAt&&" · پرداخت "+date(row.paidAt)} {row.holdUntil&&" · مهلت "+date(row.holdUntil)} {row.attempts!=null&&" · تلاش "+number(row.attempts)} {row.nextCheck&&" · بررسی بعدی "+date(row.nextCheck)}</p>}
        {row.appointmentId&&<p>نوبت شماره {number(row.appointmentId)}</p>}
        {page==="audit"&&<><p>مدیر {row.adminId??"—"} · {row.entity} {row.target} · {text(row.reason)}</p><small><bdi>{row.requestId}</bdi></small></>}
        {row.userId&&<p>شناسه کاربر {number(row.userId)}</p>}
        {page==="support"&&<>
          <p>{row.note}</p>
          <p>{row.visible?"درخواست کاربر":"یادداشت داخلی"} · {row.priority==="HIGH"?"اولویت بالا":"عادی"}
            {row.escalated?" · ارجاع به مدیر اصلی":""} · {row.assignedTo?"مسئول "+number(row.assignedTo):"بدون مسئول"}</p>
          {row.dueAt&&!row.resolvedAt&&<p>هدف پاسخ {date(row.dueAt)} {Date.parse(row.dueAt)<Date.now()?" · مهلت گذشته":""}</p>}
          {row.messages?.map(m=><p key={m.id}>{m.staff?"پشتیبانی":"کاربر"} · {date(m.createdAt)} · {m.body}</p>)}
          {!row.resolvedAt&&<div className={s.actions}>
            <button onClick={()=>ask("بر عهده گرفتن درخواست","action/triage",{id:row.id,priority:row.priority,escalate:false})}>پذیرش در شیفت من</button>
            <button onClick={()=>ask("پیگیری با اولویت بالا","action/triage",{id:row.id,priority:"HIGH",escalate:false})}>اولویت بالا · ۴ ساعت</button>
            {!row.escalated&&<button onClick={()=>ask("ارجاع به مدیر اصلی","action/triage",{id:row.id,priority:"HIGH",escalate:true})}>ارجاع به مدیر</button>}
          </div>}
          {row.recovery&&<p>بازیابی · {({PENDING:"منتظر احراز",APPROVED:"تغییر انجام شد",DISPUTED:"اعتراض، توقف تغییر",EXPIRED:"منقضی",DECLINED:"رد شد"})[row.recovery.state]} · {date(row.recovery.expiresAt)}</p>}
          {row.recovery?.newPhone&&Date.parse(row.recovery.expiresAt)>Date.now()&&<form className={s.stack} onSubmit={e=>{
            e.preventDefault();ask("تغییر شماره و خروج همهٔ دستگاه‌ها","action/change-phone",{id:row.id,newPhone:row.recovery.newPhone,verifiedInPerson:true});
          }}>
            <p>شماره تازه <bdi dir="ltr">{toPersianDigits("0"+row.recovery.newPhone)}</bdi> · تأیید پیامک به تنهایی کافی نیست.</p>
            <label><input type="checkbox" required/> اصل مدرک را حضوری با صاحب حساب و سوابق مستقل تطبیق دادم. واگذاری شماره و اعتراض احتمالی را بررسی کردم.</label>
            <button>تغییر شماره و بستن نشست‌ها</button>
          </form>}
          {row.resolvedAt?<p>بسته شده در {date(row.resolvedAt)} {!row.messages?.length&&row.resolution}</p>:
            <form className={s.stack} onSubmit={e=>{e.preventDefault();ask("بستن درخواست شماره "+row.id,"action/resolve",{...readForm(e),id:row.id});}}>
              <label>نتیجهٔ غیرپزشکی برای کاربر، بدون کد، رمز یا شماره<textarea required minLength={3} maxLength={600} name="note"/></label>
              <button>{row.recovery?.state==="PENDING"?"رد تغییر شماره و بستن درخواست":"بستن درخواست"}</button>
            </form>}</>}
        {page==="orders" && data.journal && <section className={s.card}>
      <h2>گردش دفتر مالی</h2>
      <p>بر اساس زمان ثبت عملیات در بازهٔ انتخابی، برای همهٔ سفارش‌ها و با احتساب اصلاحات. برای تطبیق روزانه، ابتدا و انتهای بازه را یک روز انتخاب کنید.</p>
      <p>دریافت تطبیق‌شده {money(data.journal.matched)} · بازپرداخت {money(data.journal.refunded)} · سهم سامانه ۰ تومان</p>
      <p>خالص {money(data.journal.matched-data.journal.refunded)} · تسویه {money(data.journal.settled)}</p>
    </section>}
    {page==="notices"&&<p>{row.readAt?"خوانده شده "+date(row.readAt):"ثبت شده، خوانده نشده"}</p>}
        {row.createdAt&&<small>{date(row.createdAt)}</small>}
      </article>;
    })}
  </div>;
}
