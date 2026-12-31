import { useState } from "react";
import PropTypes from "prop-types";
import moment from "moment-jalaali";
import {
  FiArrowLeft, FiBell, FiCalendar, FiChevronLeft, FiClipboard,
  FiClock, FiCreditCard, FiMapPin, FiPlus, FiUser, FiVideo,
} from "react-icons/fi";
import { appointmentShape, doctorShape, notificationShape, patientProfileShape } from "../../../../demo/propTypes";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { toPersianDigits as fa } from "../../../../utils/digits";
import { mediaUrl } from "../../../Landing/content";
import styles from "./DashboardOverview.module.css";

const noticeIcons = {
  exercise: FiClipboard,
  payment: FiCreditCard,
  cancelled: FiCalendar,
  reminder: FiClock,
  booking: FiCalendar,
};

function DashboardOverview({ appointments, doctors, getDisplayStatus, notifications, profile, setActiveTab }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const now = moment.utc(clinicWallTime());
  const upcoming = appointments.filter(a => ["confirmed", "ongoing"].includes(getDisplayStatus(a, now)))
    .sort((a, b) => a.clinicStartMs - b.clinicStartMs);
  const next = upcoming[0];
  const date = next && moment.utc(next.clinicStartMs);
  const ongoing = date && !now.isBefore(date);
  const photo = next && mediaUrl(doctors.find(d => d.id === next.doctorId)?.image);
  const { completedExercises, totalExercises } = profile.userStats;
  const stats = [
    { label: "جلسات پیش‌رو", value: upcoming.length, tab: "appointments", view: "confirmed" },
    { label: "جلسات برگزارشده", value: appointments.filter(a => a.status === "completed").length, tab: "appointments", view: "completed" },
    { label: "تمرین‌های انجام‌شده", value: completedExercises, total: totalExercises, tab: "exercise" },
    { label: "پیام‌های خوانده‌نشده", value: notifications.filter(n => !n.isRead).length, tab: "messages", view: "unread" },
  ];

  return (
    <div className={styles.dashboardContent}>
      <section className={styles.welcome}>
        <h2>سلام {profile.formData.firstName}، خوش اومدی</h2>
        <p>{next ? "در «نوبت‌های من» زمان را مدیریت کنید و از «جلسات آنلاین» وارد جلسه شوید." :
          completedExercises < totalExercises ? "تمرین‌های باقی‌مانده را به انتخاب خودت انجام بده." : "برای شروع، روان‌شناس و زمان مناسب خودت را انتخاب کن."}</p>
        {!next && (completedExercises < totalExercises ?
          <button className={styles.primary} onClick={()=>setActiveTab("exercise")}><FiClipboard/>مشاهده تمرین‌ها</button> :
          <button className={styles.primary} onClick={() => setActiveTab("appointments", "book")}>
            <FiPlus />انتخاب روان‌شناس و رزرو نوبت جدید
          </button>)}
      </section>

      <section className={styles.panel}>
        <div className={styles.heading}>
          <h3>{ongoing ? "جلسه در حال برگزاری" : "جلسه بعدی شما"}</h3>
          <button onClick={() => setActiveTab("appointments")}>همه نوبت‌ها <FiArrowLeft /></button>
        </div>
        {next ? (
          <>
            <div className={styles.session}>
              <span className={styles.portrait}>
                {photo && photo !== failedPhoto
                  ? <img src={photo} alt="" onError={() => setFailedPhoto(photo)} />
                  : <FiUser />}
              </span>
              <div className={styles.detail}>
                <h4>{next.doctor}</h4>
                <p>{next.type}</p>
              </div>
              <span className={styles.mode}>
                {next.isOnline ? <><FiVideo /> آنلاین</> : <><FiMapPin /> حضوری</>}
              </span>
            </div>
            <div className={styles.sessionFooter}>
              <div className={styles.when}>
                <span><FiCalendar />{fa(date.format("dddd، jD jMMMM jYYYY"))}</span>
                <span><FiClock /><bdi dir="ltr">{fa(next.time)}</bdi></span>
              </div>
              {ongoing && next.isOnline && next.meetingLink ?
                <a className={styles.primary} href={next.meetingLink} target="_blank" rel="noopener noreferrer">ورود به جلسه <FiVideo/></a> :
              <button className={styles.primary} onClick={() => next.isOnline ? setActiveTab("sessions") : setActiveTab("appointments", "confirmed")}>
                {ongoing && next.isOnline ? "پیگیری لینک جلسه" : "مشاهده جلسه"} <FiArrowLeft />
              </button>}
            </div>
          </>
        ) : (
          <div className={styles.empty}><FiCalendar />
            <strong>نوبت پیش‌رو ندارید.</strong>
            <span>با رزرو نوبت، زمان و جزئیات جلسه اینجا نمایش داده می‌شود.</span>
          </div>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.heading}>
          <h3>پیام‌های اخیر</h3>
          <button onClick={() => setActiveTab("messages")}>همه پیام‌ها <FiArrowLeft /></button>
        </div>
        {notifications.length ? (
          <ul className={styles.activity}>
            {notifications.slice(0, 3).map(item => {
              const Icon = noticeIcons[item.type] ?? FiBell;
              const sent = item.createdAt && moment.utc(clinicWallTime(new Date(item.createdAt)));
              return (
                <li key={item.id}>
                  <span className={styles.icon}><Icon /></span>
                  <div className={styles.detail}>
                    <div className={styles.noticeTitle}>
                      <h4>{item.title}{!item.isRead && <span aria-label="خوانده‌نشده" role="img" />}</h4>
                      <span>{fa(sent ? sent.format(now.isSame(sent, "day") ? "HH:mm" : "jD jMMMM") : item.time)}</span>
                    </div>
                    <p>{item.message}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className={styles.empty}><FiBell />
            <strong>پیامی برای نمایش نیست.</strong>
            <span>یادآوری جلسه‌ها و تمرین‌ها را اینجا می‌بینید.</span>
          </div>
        )}
      </section>

      {stats.some(stat => stat.value || stat.total) && (
        <nav className={styles.stats} aria-label="خلاصه فعالیت‌ها">
          {stats.map(({ label, value, total, tab, view }) => (
            <button key={label} className={styles.stat} onClick={() => setActiveTab(tab, view)}>
              <strong>{fa(value)}{total > 0 && <small> از {fa(total)}</small>}</strong>
              <span>{label}</span>
              <FiChevronLeft aria-hidden="true" />
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

DashboardOverview.propTypes = {
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  doctors: PropTypes.arrayOf(doctorShape).isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  notifications: PropTypes.arrayOf(notificationShape).isRequired,
  profile: patientProfileShape.isRequired,
  setActiveTab: PropTypes.func.isRequired,
};

export default DashboardOverview;
