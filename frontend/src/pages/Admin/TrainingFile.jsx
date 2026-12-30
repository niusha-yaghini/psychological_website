import { useState } from "react";
import { FiBookOpen, FiChevronDown, FiLock } from "react-icons/fi";
import { useAdmin, text, date, money, number } from "./shared";
import s from "./Admin.module.css";

const day = value => value ? new Date(value).toLocaleDateString("fa-IR",{timeZone:"UTC"}) : "—";

export default function TrainingFile() {
  const {data:{user},ask} = useAdmin();
  const [file,setFile] = useState(null);
  const [tab,setTab] = useState("visits");
  const name = user.patient?.fullName ?? user.doctor?.fullName;
  if (!file) return (
    <section className={s.unlock}>
      <div>
        <h2><FiLock aria-hidden="true"/> پروندهٔ آزمایشی</h2>
        <p>برای مشاهدهٔ سوابق جلسات، تمرین‌ها و داروها رمز مدیر را دوباره وارد کنید. این دسترسی ثبت می‌شود.</p>
      </div>
      <button onClick={()=>ask("مشاهدهٔ پروندهٔ آزمایشی "+name,"training-file",{userId:user.id},setFile)}>
        <FiBookOpen aria-hidden="true"/> مشاهده پرونده
      </button>
    </section>
  );
  const {personal,visits,medications,orders,responses,registrations,notices,settings,notes}=file;
  const tabs={visits:"جلسات",medications:"داروها",notes:"یادداشت‌ها",...(personal && {responses:"پرسش‌نامه و کارگاه‌ها"}),
    orders:"پرداخت‌ها",notices:"اعلان‌ها و تنظیمات"};
  const counterpart=row=>user.patient?row.doctor.fullName:row.patient.fullName;
  return (
    <section className={s.file}>
      <div className={s.fileHeader}>
        <h2>پروندهٔ آزمایشی {name}</h2>
        <button onClick={()=>{setFile(null);setTab("visits");}}>بستن پرونده</button>
      </div>
      {personal && <dl className={s.facts}>
        {Object.entries({occupation:"شغل",education:"تحصیلات",diagnosis:"موضوع مراجعه",treatmentPlan:"هدف",
          allergies:"حساسیت‌ها",specialNotes:"توضیحات"}).map(([field,label])=>
          <div key={field}><dt>{label}</dt><dd>{String(personal[field]||"—").replace(/^موضوع مراجعه: /,"")}</dd></div>)}
      </dl>}
      <div role="group" aria-label="بخش‌های پرونده" className={s.switcher}>
        {Object.entries(tabs).map(([key,title])=>
          <button key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}>{title}</button>)}
      </div>
      {tab==="visits" && <>
        {!visits.length && <p>جلسه‌ای ثبت نشده است.</p>}
        {visits.map(v=><details className={s.visit} key={v.id}>
          <summary>
            <strong>{counterpart(v)}</strong><span>{date(v.startAt,true)}</span>
            <span data-state={v.status}>{text(v.status)}</span><FiChevronDown aria-hidden="true"/>
          </summary>
          <div>
            <p>{v.type} · {v.isOnline?"آنلاین":"حضوری"} · {number(v.durationMinutes)} دقیقه · {money(v.price)}</p>
            {v.transactions.map((t,i)=><p key={i}>{text(t.status)} · {money(t.amount)} · {date(t.paidAt)}</p>)}
            {v.cancelledAt && <p>لغو توسط {v.cancelledBy==="doctor"?"روان‌شناس":"مراجع"} · {v.cancelReason}</p>}
            {v.noShowAt && <p>عدم حضور · {date(v.noShowAt)} {v.resolvedAt && " · تعیین تکلیف "+date(v.resolvedAt)}</p>}
            {v.sessionNote && <><h3>یادداشت جلسه</h3><p>{v.sessionNote.content}</p></>}
            {v.exercises.map((e,i)=><div key={i}>
              <h3>تمرین · {e.title}</h3>
              <p>{e.description} · {number(e.progress)}٪ · مهلت {day(e.dueDate)}</p>
              {Array.isArray(e.instructions) && e.instructions.map((line,n)=><p key={n}>{String(line)}</p>)}
            </div>)}
            {v.review && <p>امتیاز {number(v.review.rating)} از ۵ · {v.review.comment || "بدون متن"}</p>}
          </div>
        </details>)}
      </>}
      {tab==="medications" && medications.map((m,i)=><article key={i}>
        <h3>{m.name} · {m.isActive?"فعال":m.courseCompleted?"پایان دوره":"متوقف"}</h3>
        <p>{counterpart(m)} · {m.dosage} · {m.frequency}</p>
        <p>از {day(m.startDate)} {m.endDate && "تا "+day(m.endDate)} · {m.notes}</p>
      </article>)}
      {tab==="notes" && <>
        {notes.map((n,i)=><article key={i}><h3>{n.doctor} · {n.patient}</h3><p>{n.note}</p></article>)}
        {visits.filter(v=>v.sessionNote).map(v=><article key={v.id}>
          <strong>{counterpart(v)} · {date(v.startAt,true)}</strong><p>{v.sessionNote.content}</p>
        </article>)}
      </>}
      {tab==="responses" && <>
        {responses.map((r,i)=><article key={i}>
          <h3>پاسخ‌های ثبت‌شده · {date(r.at)}</h3>
          {r.answers.map((a,j)=><p key={j}><strong>{a.title}</strong> {a.answer}</p>)}
        </article>)}
        <h3>کارگاه‌های مراجع</h3>
        {!registrations.length && <p>ثبت‌نامی انجام نشده است.</p>}
        {registrations.map((r,i)=><p key={i}>{r.workshop.title} · {date(r.registeredAt)} · {r.cancelledAt?"لغوشده":"ثبت‌نام شده"}</p>)}
      </>}
      {tab==="orders" && orders.map((o,i)=><article key={i}>
        <strong>{counterpart(o)} · {money(o.amount)} · {text(o.status)}</strong>
        <p>تاریخ درخواست {date(o.createdAt)} · نوبت {date(o.startAt,true)}</p>
      </article>)}
      {tab==="notices" && <>
        {settings && <p>اعلان‌ها {settings.notificationsEnabled?"فعال":"غیرفعال"} · یادآور جلسه {(settings.notificationSettings?.sessionReminder?.enabled??settings.sessionReminders)?"فعال":"غیرفعال"} · حالت تیره {(settings.displaySettings?.darkMode??settings.darkMode)?"فعال":"غیرفعال"}</p>}
        {notices.map(n=><article key={n.id}><strong>{n.title}</strong> · {date(n.createdAt)} · {n.readAt?"خوانده شده":"خوانده نشده"}<p>{n.message}</p></article>)}
      </>}
    </section>
  );
}
