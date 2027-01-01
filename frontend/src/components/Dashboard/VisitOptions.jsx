import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import moment from "moment-jalaali";
import { clinicWallTime } from "../../demo/appointmentLifecycle";
import { appointmentShape } from "../../demo/propTypes";
import { toEnglishDigits, toPersianDigits as fa } from "../../utils/digits";
import { getDoctorProfile } from "../../services/landing.service";
import { getVisits, visitAction } from "../../services/visits";
import VisitHelp from "./VisitHelp";
import s from "./VisitOptions.module.css";

export function CancellationPolicy({ start, date, time }) {
  const cutoff = (start ?? moment.utc(toEnglishDigits(date + " " + time), "jYYYY/jMM/jDD HH:mm").valueOf()) - 86400000;
  return <p className={s.note}>{cutoff > clinicWallTime() ?
    <>لغو یا تغییر زمان فقط پیش از <strong>{fa(moment.utc(cutoff).format("jYYYY/jMM/jDD [ساعت] HH:mm"))}</strong> به وقت تهران ممکن است.</> :
    "به‌دلیل فاصلهٔ ۲۴ ساعت یا کمتر تا جلسه، امکان لغو یا تغییر زمان ندارید."} لغو باعث بازپرداخت خودکار نمی‌شود.</p>;
}
CancellationPolicy.propTypes = { start: PropTypes.number, date: PropTypes.string, time: PropTypes.string };

export function Waiting({ userId, doctorId, hasSlots }) {
  const [expiry,setExpiry] = useState(null);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    getVisits(userId,"waiting",c.signal).then(rows => {
      if (!c.signal.aborted) setExpiry(rows.find(r => r.doctorId === doctorId)?.expiresAt);
    }).catch(e => { if (!c.signal.aborted) setError(e.message); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [userId,doctorId]);
  async function toggle() {
    setBusy(true);
    setError("");
    try { setExpiry((await visitAction(userId,"waiting",{doctorId, enabled:!expiry})).expiresAt); }
    catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (hasSlots && !expiry) return null;
  return <div className={s.actions}>
    <button disabled={busy} onClick={toggle}>{expiry ? "لغو اطلاع‌رسانی" : "اولین وقت آزاد را خبرم کن"}</button>
    <small role="status">{error || (expiry ? "فعال تا " + new Date(expiry).toLocaleDateString("fa-IR",{timeZone:"Asia/Tehran"}) :
      "تا ۱۴ روز، یک‌بار از طریق اعلان پنل. نوبت خودکار رزرو نمی‌شود.")}</small>
  </div>;
}
Waiting.propTypes = { hasSlots:PropTypes.bool, userId: PropTypes.number.isRequired, doctorId: PropTypes.number.isRequired };

function MoveVisit({ appointment:a, userId, refreshVisits }) {
  const [slots,setSlots] = useState(null);
  const [index,setIndex] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [reload,setReload] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    getDoctorProfile(a.doctorId,c.signal).then(({availability}) => {
      if (c.signal.aborted) return;
      const hours = (a.clinicEndMs - a.clinicStartMs) / 3600000;
      setSlots(availability.flatMap(({date,weekday,times}) =>
        times.filter((t,i) => {
          const block = times.slice(i,i+hours);
          return block.length === hours && block.every((v,k) => Number(v.split(":")[0]) === Number(t.split(":")[0])+k);
        }).map(startTime => ({date,weekday,startTime}))));
    }).catch(e => { if (!c.signal.aborted) setError(e.message); });
    return () => c.abort();
  }, [a.doctorId,a.clinicEndMs,a.clinicStartMs,reload]);
  const slot = slots?.[index];
  async function save() {
    setBusy(true);
    try {
      await visitAction(userId,"move-visit",{appointmentId:a.id, expectedStart:a.clinicStartMs,
        date:slot.date,startTime:slot.startTime});
      await refreshVisits();
    } catch(e) {
      setError(e.message);
      setBusy(false);
      void refreshVisits();
    }
  }
  return <div className={s.options}>
    {error ? <p role="alert">{error}</p> : !slots ? <p role="status">در حال بررسی تقویم…</p> :
      !slots.length ? <p>در چهار هفتهٔ آینده زمانی با این مدت آزاد نیست.</p> :
      <>
        <label>زمان جایگزین به وقت تهران
          <select disabled={busy} value={index} onChange={e => setIndex(e.target.value)}>
            <option value="">انتخاب روز و ساعت</option>
            {slots.map((v,i) => <option key={i} value={i}>{v.weekday} {fa(v.date)} ساعت {fa(v.startTime)}</option>)}
          </select>
        </label>
        <p>تا ثبت موفق، نوبت قبلی محفوظ است. مدت و مبلغ تغییر نمی‌کند و پرداخت دیگری لازم نیست.</p>
        {slot && <CancellationPolicy date={slot.date} time={slot.startTime}/>}
        <button disabled={!slot || busy} onClick={save}>{busy ? "در حال ثبت…" : "تأیید تغییر زمان"}</button>
      </>}
    {(error || slots?.length === 0) && <button onClick={() => {setError("");setSlots(null);setIndex("");setReload(reload+1);}}>بررسی دوباره</button>}
  </div>;
}
MoveVisit.propTypes = { appointment:appointmentShape, userId:PropTypes.number, refreshVisits:PropTypes.func };

function Feedback({userId,id}){
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  async function send(e){
    e.preventDefault();
    const answer=new FormData(e.target).get("reason");
    if(answer==="-")return;
    const reason=answer==="REMOVE"?null:answer;
    setBusy(true);
    try{
      await visitAction(userId,"return-feedback",{appointmentId:id,reason});
      setMessage(reason?"پاسخ شما ثبت شد.":"پاسخ حذف شد.");
    }catch(err){setMessage(err.message);}finally{setBusy(false);}
  }
  return <details className={s.options}><summary>اگر فعلاً رزرو نمی‌کنید، دلیلش چیست؟ (اختیاری)</summary>
    <p>پاسخ برای بهبود خدمات به این نوبت متصل می‌شود. به روان‌شناس نمایش داده نمی‌شود و روی دسترسی شما اثری ندارد.</p>
    <form onSubmit={send}><select name="reason" required defaultValue="-" aria-label="دلیل رزرو نکردن">
      <option disabled value="-">انتخاب کنید</option><option value="TIME">زمان مناسب نبود</option>
      <option value="PRICE">هزینه</option><option value="TECH">مشکل فنی</option>
      <option value="DONE">نیازی به جلسه ندارم</option><option value="OTHER">سایر</option>
      <option value="REMOVE">حذف پاسخ قبلی</option>
    </select><button disabled={busy}>تأیید انتخاب</button></form><p role="status">{message}</p></details>;
}
Feedback.propTypes={userId:PropTypes.number,id:PropTypes.number};

export function VisitOptions({ appointment:a, userId, refreshVisits, movable }) {
  const [open,setOpen] = useState(false);
  const pending = a.status === "no-show" || (a.status === "confirmed" && a.clinicEndMs <= clinicWallTime());
  return <div className={s.actions}>
    {a.needsContinuity && <p className={s.note}>برگزاری جلسه نیاز به بررسی کلینیک دارد. برای هماهنگی جایگزین، پیام‌های پشتیبانی را بررسی کنید. <Link to="/doctors">مشاهدهٔ روان‌شناسان دیگر</Link></p>}
    {a.status === "confirmed" && a.clinicStartMs > clinicWallTime() && <CancellationPolicy start={a.clinicStartMs}/>}
    {movable && !a.needsContinuity && a.isOnline !== false && <button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "بستن تقویم" : "تغییر زمان"}</button>}
    {(pending || a.status !== "confirmed") && <Link to={"/doctors/"+a.doctorId}>رزرو دوباره با همین روان‌شناس</Link>}
    {(pending || a.status === "cancelled") && <VisitHelp userId={userId} appointmentId={a.id} issue={pending ? "OUTCOME" : "CANCELLATION"}>
      {pending ? "پیگیری نتیجهٔ جلسه" : "پیگیری لغو نوبت"}
    </VisitHelp>}
    {a.canGiveFeedback && userId && <Feedback userId={userId} id={a.id}/>}
    {open && movable && <MoveVisit appointment={a} userId={userId} refreshVisits={refreshVisits}/>}
  </div>;
}
VisitOptions.propTypes = { ...MoveVisit.propTypes, movable:PropTypes.bool };
