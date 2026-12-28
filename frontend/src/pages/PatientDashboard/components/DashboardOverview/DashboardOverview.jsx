import { appointmentShape, notificationShape, patientProfileShape } from "../../../../demo/propTypes";
import PropTypes from "prop-types";
import moment from "moment-jalaali";
import styles from "./DashboardOverview.module.css";

// ============================================
// COMPONENT: Dashboard Overview
// ============================================
function DashboardOverview({ appointments, getDisplayStatus, notifications, profile, setActiveTab }) {
  const next = appointments.filter(a => ["confirmed", "ongoing"].includes(getDisplayStatus(a)))
    .sort((a,b) => a.clinicStartMs - b.clinicStartMs)[0];
  const date = next && moment.utc(next.clinicStartMs);
  const { completedExercises, totalExercises } = profile.userStats;
  // ===== آمار بر اساس داده‌های واقعی =====
  const stats = [
    {
      label: "جلسات برگزار شده",
      value: appointments.filter((a) => a.status === "completed").length,
    },
    {
      label: "جلسات پیش‌رو",
      value: appointments.filter((a) => {
        const displayStatus = getDisplayStatus(a);
        return displayStatus === "confirmed";
      }).length,
    },
    { label: "تمارین انجام‌شده", value: completedExercises + " از " + totalExercises },
    { label: "پیام‌های خوانده‌نشده", value: notifications.filter(n => !n.isRead).length },
  ];

  return (
    <div className={styles.dashboardContent}>
      {/* ===== ستون راست ===== */}
      <div className={styles.mainColumn}>
        <div className={styles.welcomeBanner}>
          <div className={styles.welcomeText}>
            <h2>سلام {profile.formData.firstName}</h2>
            <p>خوش برگشتی! امروز چطور می‌تونیم بهت کمک کنیم؟</p>
          </div>
        </div>

        {/* آمار */}
        <div className={styles.statsGrid}>
          {stats.map((stat, index) => (
            <div key={index} className={styles.statCard}>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* جلسه بعدی */}
        <div className={styles.sideColumn}>
          <div className={styles.sectionCard}>
            <h3>جلسه بعدی شما</h3>
            {!next ? <p>نوبت پیش‌رو ندارید.</p> : <div className={styles.nextSession}>
              <div className={styles.sessionDate}>
                <span className={styles.dateDay}>{date.format("dddd")}</span>
                <span className={styles.dateNumber}>{date.format("jD")}</span>
                <span className={styles.dateMonth}>{date.format("jMMMM")}</span>
              </div>

              <div className={styles.sessionInfo}>
                <h4>{next.type}</h4>
                <p>{next.time}</p>
                <p>{next.doctor}</p>
              </div>

              <button className={styles.sessionBtn} onClick={() => setActiveTab("sessions")}>مشاهده جلسه</button>
            </div>}
          </div>
        </div>
      </div>

      {/* ===== ستون چپ ===== */}
      <div className={styles.sectionCard}>
        <h3>فعالیت‌های اخیر</h3>

        <div className={styles.activityList}>
          {!notifications.length && <p>هنوز فعالیتی ثبت نشده است.</p>}
          {notifications.slice(0, 3).map(item => (
            <div className={styles.activityItem} key={item.id}>
              <span className={styles.activityIcon}>📅</span>
              <div className={styles.activityInfo}><p>{item.title}</p><span>{item.time}</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

DashboardOverview.propTypes = {
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  notifications: PropTypes.arrayOf(notificationShape).isRequired,
  profile: patientProfileShape.isRequired,
  setActiveTab: PropTypes.func.isRequired,
};

export default DashboardOverview;
