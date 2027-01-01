import { CancellationPolicy, Waiting } from "../../components/Dashboard/VisitOptions";
import { receiptPath } from "../../services/visits";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import { FiArrowRight, FiCalendar, FiCheckCircle, FiChevronLeft, FiChevronRight,
  FiClock, FiRefreshCw, FiStar, FiVideo } from "react-icons/fi";
import PublicHeader from "./PublicHeader";
import { dashboardPath, mediaUrl, number } from "./content";
import { doctorPath } from "./doctorPaths";
import { getDoctorProfile } from "../../services/landing.service";
import { submitBooking } from "../../services/workspace.service";
import { toPersianDigits as digits } from "../../utils/digits";
import styles from "./Landing.module.css";
import s from "./DoctorProfile.module.css";

const months = "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split(" ");
function shortDate(date) {
  const [, month, day] = date.split("/").map(Number);
  return number(day) + " " + months[month - 1];
}

function Introduction({ doctor }) {
  const [failed, setFailed] = useState(false);
  const image = mediaUrl(doctor.image);
  return <section className={s.intro} aria-labelledby="doctor-name">
    <div className={s.canopy} aria-hidden="true" />
    <div className={s.identity}>
      <div className={s.portrait} aria-hidden="true">
        {image && !failed ? <img src={image} alt="" onError={() => setFailed(true)} /> :
          doctor.fullName.trim().split(/\s+/).slice(-2).map(w => w[0]).join(" ")}
      </div>
      <div>
        <h1 id="doctor-name">{doctor.fullName}</h1>
        <p>{doctor.specialty}</p>
      </div>
    </div>
    <div className={s.facts}>
      <span><FiCheckCircle />{doctor.verified ? "پروانه تأیید شده" : "پروفایل آزمایشی"}</span>
      {doctor.experienceYears > 0 && <span>{number(doctor.experienceYears)} سال تجربه</span>}
      {doctor.ratingCount > 0 && <span><FiStar />{number(Math.round(doctor.averageRating * 10) / 10)} از ۵ ({number(doctor.ratingCount)} امتیاز)</span>}
    </div>
    {doctor.bio && <details className={s.bio} open={doctor.bio.length < 300}>
      <summary>دربارهٔ من</summary><p>{doctor.bio}</p>
    </details>}
    <div className={s.service}><span><FiVideo /> مشاورهٔ فردی آنلاین · ۱۸ سال به بالا</span><span><FiClock /> ۶۰ دقیقه</span></div>
    {doctor.pricePerHour > 0 && <div className={s.price}>هزینهٔ جلسه <strong>{number(doctor.pricePerHour)} تومان</strong></div>}
  </section>;
}
Introduction.propTypes = { doctor: PropTypes.object.isRequired };

function Schedule({ doctor, booking, setBooking, account, restoring, reload }) {
  const entry=useLocation();
  const via=new URLSearchParams(entry.search).get("via");
  const channel=via==="personal"?"PERSONAL":via==="workshop"?"WORKSHOP":via==="content"?"CONTENT":
    entry.state?.channel==="DIRECTORY"?"DIRECTORY":"DIRECT";
  const days = doctor.availability;
  const saved = booking?.id === doctor.id ? booking : null;
  const match = days.findIndex(d => d.date === saved?.date);
  const [index, setIndex] = useState(Math.max(0, match));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const receipt = useRef(null);
  useEffect(() => { if (result) receipt.current?.focus(); }, [result]);
  const day = days[index];
  const selected = saved && day?.date === saved.date && day.times.includes(saved.time) ? saved?.time : "";
  const changed = saved && (!selected || saved.amount !== doctor.pricePerHour);
  const canBook = !account || (account.role === "PATIENT" && !account.limited);
  const page = Math.floor(index / 3) * 3;

  function chooseDay(next) {
    setIndex(next);
    setBooking(null);
    setError("");
  }

  async function pay() {
    if (!selected || busy || !canBook || changed || !account) return;
    setBusy(true);
    setError("");
    const endTime = String(Number(selected.slice(0, 2)) + 1).padStart(2, "0") + ":00";
    try {
      const status = await submitBooking(account.demoId ?? account.userId, {
        channel:saved.channel, requestId: saved.requestId, doctorId: doctor.id, date: day.date,
        startTime: selected, endTime, type: "جلسه مشاوره فردی", typeKey: "individual",
        expectedAmount: saved.amount,
      });
      setResult({ code:saved.requestId, paid: status === "PAID", time: selected });
      setBooking(null);
    } catch (e) {
      if (e.code === "PRICE_CHANGED" || e.code?.endsWith("OVERLAP") || e.code === "PAYMENT_PENDING" || e.status === 400) {
        setBooking(null);
        reload(e.message);
      } else {
        setError(e.message);
      }
    } finally {
      setBusy(false);
    }
  }

  if (result) return <section className={s.panel} role="status" ref={receipt} tabIndex={-1}>
    <FiCheckCircle className={s.success} />
    <h2>{result.paid ? "نوبت شما ثبت شد" : "در انتظار تأیید پرداخت"}</h2>
    <p>{doctor.fullName}، {day.weekday} {shortDate(day.date)}، ساعت {digits(result.time)}</p>
    {account?.userId && !account.demoId && <Link className={s.signup} to={receiptPath(result.code)}>مشاهدهٔ رسید و کد پیگیری</Link>}
    {!result.paid && <p>پیش از پرداخت دوباره، وضعیت سفارش را در سابقهٔ پرداخت بررسی کنید.</p>}
    <Link className={s.action} to="/patient-dashboard" state={{ tab: result.paid ? "appointments" : "payments" }}>
      {result.paid ? "مشاهدهٔ نوبت‌های من" : "مشاهدهٔ سابقهٔ پرداخت"}
    </Link>
  </section>;

  return <section className={s.panel} aria-labelledby="slot-title" aria-busy={busy}>
    <div className={s.top}>
      <h2 id="slot-title"><FiCalendar /> انتخاب وقت جلسه</h2>
      <button type="button" title="به‌روزرسانی زمان‌ها" aria-label="به‌روزرسانی زمان‌ها" disabled={busy} onClick={() => reload("")}><FiRefreshCw /></button>
    </div>
    {canBook && account?.userId && !account.demoId && <Waiting hasSlots={days.length > 0} userId={account.userId} doctorId={doctor.id}/>}
    {!canBook ? <><p>رزرو جلسه فقط با حساب مراجع امکان‌پذیر است.</p>
      <Link className={s.action} to={dashboardPath(account)}>بازگشت به پنل</Link></> :
    !day ? <><p>برای چهار هفتهٔ آینده وقت آزادی اعلام نشده است.</p>
      {!account && <Link className={s.signup} to={"/login?doctor="+doctor.id}>ورود برای اطلاع از اولین وقت آزاد</Link>}
      <Link className={s.action} to="/doctors">دیدن روان‌شناسان دیگر</Link></> : <>
      <p className={s.hint}>روزهای دارای وقت آزاد در چهار هفتهٔ آینده، به وقت تهران</p>
      {changed && <p role="alert">{selected ? "تعرفه تغییر کرده است. پس از بررسی مبلغ جدید، ساعت را دوباره انتخاب کنید." :
        "زمان انتخابی دیگر آزاد نیست. لطفاً ساعت دیگری انتخاب کنید."}</p>}
      <div className={s.days} role="group" aria-label="روزهای آزاد">
        <button disabled={busy || !page} onClick={() => chooseDay(page - 3)} aria-label="روزهای قبل"><FiChevronRight /></button>
        {days.slice(page, page + 3).map((d, i) =>
          <button key={d.date} disabled={busy} aria-pressed={index === page + i}
            onClick={() => chooseDay(page + i)}>{d.weekday}<strong>{shortDate(d.date)}</strong></button>)}
        <button disabled={busy || page + 3 >= days.length} onClick={() => chooseDay(page + 3)} aria-label="روزهای بعد"><FiChevronLeft /></button>
      </div>
      <h3 aria-live="polite">ساعت‌های آزاد {day.weekday} {shortDate(day.date)}</h3>
      <div className={s.times}>
        {day.times.map(time => <button key={time} disabled={busy} aria-pressed={time === selected && !changed}
          onClick={() => {
            setError("");
            setBooking({ channel, id: doctor.id, date: day.date, time, amount: doctor.pricePerHour, requestId: crypto.randomUUID() });
          }}><bdi dir="ltr">{digits(time)}</bdi></button>)}
      </div>
      <div className={s.summary} aria-live="polite">
        {selected && !changed ? <>
          <strong>{day.weekday} {shortDate(day.date)}، ساعت {digits(selected)}</strong>
          <strong>{number(doctor.pricePerHour)} تومان</strong>
        </> : "برای ادامه یک ساعت انتخاب کنید."}
      </div>
      {selected && !changed && <><CancellationPolicy date={day.date} time={selected}/><p className={s.hint}>کارمزد سامانه صفر است. مبلغ بالا تعرفهٔ جلسه است.</p></>}
      {error && <p role="alert">{error}</p>}
      {restoring || !selected || changed ? <button disabled className={s.action}>ادامهٔ رزرو</button> :
        !account ? <>
          <Link className={s.action} to={"/login?doctor=" + doctor.id}>ورود و ادامهٔ رزرو</Link>
          <Link className={s.signup} to={"/signup?doctor=" + doctor.id}>حساب ندارید؟ ثبت‌نام و ادامهٔ رزرو</Link>
        </> :
        <button className={s.action} onClick={pay} disabled={busy}>
          {busy ? "در حال بررسی پرداخت…" : doctor.simulatedPayment ? "ثبت نوبت آزمایشی بدون برداشت وجه" : "پرداخت و ثبت نوبت"}
        </button>}
      <p className={s.note}>انتخاب ساعت به‌تنهایی نوبت را قطعی نمی‌کند.</p>
    </>}
  </section>;
}
const props = {
  account: PropTypes.object, restoring: PropTypes.bool, booking: PropTypes.object, setBooking: PropTypes.func.isRequired,
};
Schedule.propTypes = { ...props, doctor: PropTypes.object.isRequired, reload: PropTypes.func.isRequired };

export default function DoctorProfile(props) {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const reload = message => {
    setNotice(message);
    setVersion(v => v + 1);
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    setError("");
    setDoctor(null);
    if (!doctorPath(id)) { setError("این پروفایل در دسترس نیست."); return; }
    getDoctorProfile(id, controller.signal).then(setDoctor).catch(e => {
      if (!controller.signal.aborted) setError(e.message);
    });
    return () => controller.abort();
  }, [id, version]);
  useEffect(() => {
    const title = document.title;
    if (doctor) document.title = doctor.fullName + " | روان‌کوک";
    return () => { document.title = title; };
  }, [doctor]);

  return <div className={styles.landing}>
    <PublicHeader page="doctors" account={props.account} />
    <main className={s.page}>
      <div className={s.wrap}>
        <Link className={s.back} to={doctor ? "/doctors#doctor-" + doctor.id : "/doctors"}><FiArrowRight /> بازگشت به فهرست روان‌شناسان</Link>
        {notice && <p role="alert">{notice}</p>}
        {error ? <div className={s.panel}><p role="alert">{error}</p>
          <button className={s.action} onClick={() => reload("")}>تلاش دوباره</button></div> :
          !doctor ? <p role="status">در حال دریافت پروفایل و وقت‌های آزاد…</p> :
          <div className={s.grid}>
            <Introduction doctor={doctor} />
            <Schedule {...props} doctor={doctor} reload={reload} />
          </div>}
      </div>
    </main>
  </div>;
}
DoctorProfile.propTypes = props;
