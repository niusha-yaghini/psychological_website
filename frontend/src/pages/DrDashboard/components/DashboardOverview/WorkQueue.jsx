import { useState } from "react";
import moment from "moment-jalaali";
import PropTypes from "prop-types";
import { appointmentShape } from "../../../../demo/propTypes";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { toPersianDigits as fa } from "../../../../utils/digits";
import s from "./WorkQueue.module.css";

export default function WorkQueue({appointments,changeAppointmentStatus,reviewExercise,setActiveTab}){
  const [busy,setBusy]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [message,setMessage]=useState("");
  const now=clinicWallTime();
  const tasks=appointments.flatMap(a=>{
    const rows=[];
    if(a.status==="confirmed" && a.isOnline && !a.meetingLink && a.clinicEndMs>now)
      rows.push({a,kind:"link",rank:a.clinicStartMs<=now+3600000?0:2});
    if(a.status==="no-show" || (a.status==="confirmed" && a.clinicEndMs<=now))
      rows.push({a,kind:"result",rank:1});
    for(const ex of a.exercises ?? []) if(!ex.reviewed && (ex.feedback || ex.difficult || ex.completed))
      rows.push({a,kind:"exercise",rank:ex.difficult?1:3,ex});
    return rows;
  }).sort((x,y)=>x.rank-y.rank || x.a.clinicStartMs-y.a.clinicStartMs);
  async function act(a,status,ex) {
    if(busy) return;
    if(!ex && !window.confirm(status==="completed"?"برگزاری این جلسه را تأیید می‌کنید؟":"لغو قطعی ثبت شود؟ بازپرداخت خودکار انجام نمی‌شود.")) return;
    setBusy(true);
    try {
      const saved=await (ex ? reviewExercise(a.id,ex) : changeAppointmentStatus(a.id,a.status,status));
      setMessage(saved===false?"ثبت نشد. وضعیت جدید را بررسی کنید.":"تغییر ثبت شد.");
    } finally { setBusy(false); }
  }
  if(!tasks.length && !message) return null;
  return <section className={s.queue} aria-label="کارهای نیازمند اقدام">
    <h3>نیازمند اقدام · {fa(tasks.length)}</h3>
    <p role="status">{message}</p>
    {(expanded?tasks:tasks.slice(0,4)).map(({a,kind,ex})=><article key={a.id+kind+(ex?.id??"")}>
      <div>
        <strong>{kind==="link"?"لینک جلسه آماده نیست":kind==="result"?"در انتظار تعیین نتیجه":"بررسی تمرین"}</strong>
        <p>{a.patient} · {fa(moment.utc(a.clinicStartMs).format("jYYYY/jMM/jDD [ساعت] HH:mm"))}</p>
        {ex && <p>{ex.title} · {ex.completed?"انجام شده":"تکمیل نشده"} {ex.difficult && "· انجام تمرین سخت بوده"}<br/>{ex.feedback}</p>}
      </div>
      <div>
        {kind==="link" ? <button onClick={()=>setActiveTab("sessions",a.id)}>افزودن لینک</button>
          : ex ? <button disabled={busy} onClick={()=>act(a,null,ex)}>بررسی شد</button>
          : <><button disabled={busy} onClick={()=>act(a,"completed")}>ثبت برگزاری</button>
            {a.status==="no-show" && <button disabled={busy} onClick={()=>act(a,"cancelled")}>ثبت لغو</button>}</>}
      </div>
    </article>)}
    {tasks.length>4 && <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"نمایش کمتر":"همهٔ موارد"}</button>}
  </section>;
}
WorkQueue.propTypes={appointments:PropTypes.arrayOf(appointmentShape),changeAppointmentStatus:PropTypes.func,
  reviewExercise:PropTypes.func,setActiveTab:PropTypes.func};
