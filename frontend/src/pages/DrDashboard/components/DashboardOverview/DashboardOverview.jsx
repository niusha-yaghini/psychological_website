import PropTypes from "prop-types";
import { useFilter } from "../../../../components/Dashboard/navigation";
import WorkQueue from "./WorkQueue";
import moment from "moment-jalaali";
import { FiArrowLeft, FiCalendar, FiCheckSquare, FiChevronLeft, FiClock, FiMapPin, FiUsers, FiVideo } from "react-icons/fi";
import { appointmentShape } from "../../../../demo/propTypes";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { toPersianDigits as fa } from "../../../../utils/digits";
import styles from "./DashboardOverview.module.css";

const format = (ms, pattern) => fa(moment.utc(ms).format(pattern));
const dayMs = 86_400_000;

export default function DashboardOverview({
  changeAppointmentStatus, reviewExercise, name, appointments, getDisplayStatus, setActiveTab, activePatientsCount, exercisesSentCount,
}) {
  // Clinic times are Tehran wall-clock values encoded as UTC.
  const today = moment.utc(clinicWallTime()).startOf("day").valueOf();
  const [offset, chooseDay] = useFilter("day",["0","1","2","3","4","5","6"],"0");
  const selected=today+Number(offset)*dayMs;
  const day = selected >= today && selected < today + 7 * dayMs ? selected : today;
  const agenda = appointments.filter(a => a.status === "confirmed")
    .sort((a, b) => a.clinicStartMs - b.clinicStartMs);
  const onDay = start => agenda.filter(a => a.clinicStartMs >= start && a.clinicStartMs < start + dayMs);
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = today + i * dayMs;
    return { start, sessions: onDay(start) };
  });
  const sessions = days.find(item => item.start === day).sessions;
  const next = agenda.find(a => a.clinicStartMs >= day + dayMs);
  const todayCount = days[0].sessions.length;
  const stats = [
    { label: "نوبت‌های پیش رو", count: agenda.filter(a => getDisplayStatus(a) === "confirmed").length, icon: <FiCalendar />, tab: "appointments" },
    { label: "بیماران فعال", count: activePatientsCount, icon: <FiUsers />, tab: "patients" },
    { label: "تمرین‌های ارسال‌شده", count: exercisesSentCount, icon: <FiCheckSquare />, tab: "exercises" },
  ];

  function renderSession(session) {
    const status = getDisplayStatus(session);
    const awaiting = status === "awaiting-confirmation";
    const ongoing = status === "ongoing";
    const canJoin = ongoing && session.isOnline && /^https:\/\//i.test(session.meetingLink ?? "");
    return (
      <li className={styles.session} key={session.id}>
        <div className={styles.time}>
          <strong>{format(session.clinicStartMs, "HH:mm")}</strong>
          <span>{format(session.clinicEndMs, "HH:mm")}</span>
        </div>
        <div className={styles.person}>
          <strong>{session.patient}</strong>
          <span>{session.isOnline ? <><FiVideo />آنلاین</> : <><FiMapPin />حضوری</>}
            {ongoing && <b>در حال برگزاری</b>}
          </span>
        </div>
        {canJoin
          ? <a className={styles.primary} href={session.meetingLink} target="_blank" rel="noopener noreferrer">ورود به جلسه</a>
          : <button className={styles.manage} onClick={() => setActiveTab(
              awaiting || !session.isOnline ? "appointments" : "sessions", session.id
            )}>{awaiting ? "ثبت نتیجه" : "مدیریت جلسه"}<FiChevronLeft /></button>}
      </li>
    );
  }

  return (
    <div className={styles.overview}>
      <section className={styles.welcome}>
        <h2>سلام {name}</h2>
        <p>{todayCount ? `امروز ${fa(todayCount)} جلسه در برنامه دارید.` : format(today, "امروز dddd، jD jMMMM jYYYY")}</p>
        <button className={styles.primary} onClick={() => setActiveTab("calendar")}><FiCalendar />مشاهده تقویم</button>
      </section>

      <WorkQueue appointments={appointments} changeAppointmentStatus={changeAppointmentStatus}
        reviewExercise={reviewExercise} setActiveTab={setActiveTab}/>
      <section className={styles.card} aria-label="برنامه جلسات">
        <header>
          <h3>برنامه جلسات</h3>
          <button className={styles.all} onClick={() => setActiveTab("appointments")}>همه نوبت‌ها <FiArrowLeft /></button>
        </header>
        <div className={styles.week} role="group" aria-label="انتخاب روز">
          {days.map(({ start, sessions }, i) => (
            <button key={start} aria-pressed={day === start} onClick={() => chooseDay(String((start-today)/dayMs))}
              aria-label={`${format(start, "dddd jD jMMMM")}، ${fa(sessions.length)} جلسه`}
              data-busy={sessions.length > 0}>
              <span>{i === 0 ? "امروز" : format(start, "dddd")}</span>
              <strong>{format(start, "jD")}</strong>
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {sessions.length ? (
            <>
              <p className={styles.date}>{format(day, "dddd، jD jMMMM")}</p>
              <ul>{sessions.map(renderSession)}</ul>
            </>
          ) : (
            <>
              <p className={styles.empty}><FiClock />{format(day, "dddd jD jMMMM")} جلسه‌ای ندارید.</p>
              {next && <>
                <p className={styles.date}>جلسه بعدی · {format(next.clinicStartMs, "dddd، jD jMMMM")}</p>
                <ul>{renderSession(next)}</ul>
              </>}
            </>
          )}
        </div>
      </section>

      <section className={styles.card}>
        <header><h3>در یک نگاه</h3></header>
        {stats.map(item => (
          <button className={styles.stat} key={item.tab} onClick={() => setActiveTab(item.tab)}>
            <span>{item.icon}</span>{item.label}<strong>{fa(item.count)}</strong><FiChevronLeft />
          </button>
        ))}
      </section>
    </div>
  );
}

DashboardOverview.propTypes = {
  changeAppointmentStatus:PropTypes.func,reviewExercise:PropTypes.func,
  name: PropTypes.string.isRequired,
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  setActiveTab: PropTypes.func.isRequired,
  activePatientsCount: PropTypes.number.isRequired,
  exercisesSentCount: PropTypes.number.isRequired,
};
