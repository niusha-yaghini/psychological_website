import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import PropTypes from "prop-types";
import {protectedRequest} from "../../services/auth.service";
import styles from "./Library.module.css";

export default function Registration({account, workshop, phone}) {
  const [count,setCount] = useState(workshop.registered);
  const [registrations, setRegistrations] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const patientId = account?.role === "PATIENT" ? account.userId : null;
  useEffect(() => {
    let live = true;
    if (patientId) protectedRequest(patientId, "workshops").then(({ data }) => {
      if (live) setRegistrations(data);
    }).catch(() => { if (live) setNotice("دریافت ثبت‌نام‌های شما انجام نشد. صفحه را دوباره بارگذاری کنید."); });
    return () => { live = false; };
  }, [patientId]);

  async function reserve(workshopId, register) {
    if (busy || (!register && !window.confirm("ثبت‌نام این کارگاه لغو شود؟"))) return;
    setBusy(true);
    setNotice("");
    try {
      const { data } = await protectedRequest(patientId, "workshops", {
        method: "POST", body: JSON.stringify({ workshopId, register }),
      });
      setRegistrations(prev => [...prev.filter(id => id !== workshopId), ...(data.enrolled ? [workshopId] : [])]);
      setCount(data.registered);
      setNotice(data.enrolled ? "ثبت‌نام شما انجام شد." : "ثبت‌نام شما لغو شد.");
    } catch (error) { setNotice(error.message || "تغییر ثبت‌نام انجام نشد."); }
    finally { setBusy(false); }
  }

  return <>
    {registrations?.includes(workshop.id) ?
      workshop.isUpcoming ? <button className={styles.action} disabled={busy} onClick={()=>reserve(workshop.id,false)}>لغو ثبت‌نام من</button> : <p>در این کارگاه ثبت‌نام کرده‌اید.</p>
      : !workshop.isUpcoming ? <p>ثبت‌نام این کارگاه پایان یافته است.</p>
      : workshop.price > 0 ? <p>ثبت‌نام آنلاین کارگاه پولی فعلاً فعال نیست.</p>
      : workshop.capacity > 0 && count >= workshop.capacity ? <p>ظرفیت این کارگاه تکمیل است.</p>
      : workshop.registrationOpen ? <>
        <p>ظرفیت باقی‌مانده {Math.max(0, workshop.capacity - count).toLocaleString("fa-IR")} نفر</p>
        {!account ? <Link className={styles.action} to="/login" state={{workshopId:workshop.id}}>ورود برای ثبت‌نام</Link>
          : patientId ? <button className={styles.action} disabled={!registrations || busy || count >= workshop.capacity}
              onClick={()=>reserve(workshop.id,true)}>ثبت‌نام رایگان</button>
          : <p>ثبت‌نام ویژهٔ حساب مراجع است.</p>}
      </> : <p>{workshop.isUpcoming ? phone ? "برای ثبت‌نام تماس بگیرید " + phone : "ثبت‌نام آنلاین فعال نیست." : "ثبت‌نام این کارگاه پایان یافته است."}</p>}
    <p role="status">{notice}</p>
  </>;
}
Registration.propTypes = {account:PropTypes.object, workshop:PropTypes.object.isRequired, phone:PropTypes.string};
