import PropTypes from "prop-types";
import styles from "./ProgressView.module.css";
import { appointmentShape, exerciseShape } from "../../../../demo/propTypes";

function ProgressView({ appointments, groups, upcoming }) {
  const exercises = groups.flatMap(group => group.exercises);
  const done = exercises.filter(item => item.completed).length;
  const percentage = exercises.length ? Math.round(done * 100 / exercises.length) : 0;
  const fa = value => value.toLocaleString("fa-IR");
  const stats = [
    ["جلسات انجام‌شده", appointments.filter(row => row.status === "completed").length],
    ["نوبت‌های پیش‌رو", upcoming],
    ["تمرین‌های انجام‌شده", done],
    ["تمرین‌های باقی‌مانده", exercises.length - done],
  ];
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage / 100);
  return <section className={styles.pageContent}>
    <div className={styles.pageHeader}><div className={styles.headerInfo}>
      <h2>پیشرفت من</h2><p>خلاصه جلسات و انجام تمرین‌ها</p>
    </div></div>
    <div className={styles.statsGrid}>{stats.map(([title, value]) => <div key={title} className={styles.statCard}>
      <div className={styles.statInfo}><span className={styles.statValue}>{fa(value)}</span>
        <span className={styles.statLabel}>{title}</span></div>
    </div>)}</div>
    {!exercises.length ? <p>هنوز تمرینی برای شما ثبت نشده است.</p> : <div className={styles.progressMainSection}>
      <div className={styles.progressCircleWrapper}>
          <div className={styles.progressCircle}>
            <svg viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#e8e0d8"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="url(#progressGradient)"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />
              <defs>
                <linearGradient
                  id="progressGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#2d7d6e" />
                  <stop offset="100%" stopColor="#4caf84" />
                </linearGradient>
              </defs>
            </svg>
            <div className={styles.progressCenter}>
              <span className={styles.progressPercent}>{fa(percentage)}٪</span>
              <span className={styles.progressLabel}>تکمیل تمرین‌ها</span>
            </div>
          </div>


        <p>{fa(done)} از {fa(exercises.length)} تمرین انجام شده است.</p>
      </div>
      <div className={styles.progressDetails}>
        {groups.map(group => {
          const count = group.exercises.filter(item => item.completed).length;
          const appointment = appointments.find(item => item.id === group.appointmentId);
          return <div key={group.appointmentId}>
            <p>{appointment?.date} · {appointment?.doctor}</p>
            <progress aria-label={"تمرین‌های جلسه " + appointment?.date} value={count} max={group.exercises.length || 1} />
            <span> {fa(count)} از {fa(group.exercises.length)}</span>
          </div>;
        })}
      </div>
    </div>}
  </section>;
}
ProgressView.propTypes = {
  upcoming: PropTypes.number.isRequired, appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  groups: PropTypes.arrayOf(PropTypes.shape({ appointmentId: PropTypes.number, exercises: PropTypes.arrayOf(exerciseShape) })).isRequired,
};
export default ProgressView;
