import { useFilter } from "../../../../components/Dashboard/navigation";
import { FiCalendar, FiClock, FiUser, FiVideo } from "react-icons/fi";
import FilterTabs from "../../../../components/Dashboard/FilterTabs";
import { notify } from "../../../../components/notify";
import { canCancelAppointment, canCompleteAppointment, historicalDisposition, historicalLabels } from "../../../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { useMemo } from "react";
import { appointmentShape } from "../../../../demo/propTypes";
import styles from "./Appointments.module.css";

const resolutionTime = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran",
});

// ============================================
// COMPONENT: Appointments Management
// ============================================
function AppointmentsManagement({
  appointmentId,
  appointments,
  changeAppointmentStatus,
  getAppointmentMoment,
  getDisplayStatus,
  isNotCompleted,
  getOriginalStatusInfo,
  isFinalizedStatus,
  getRelativeDateLabel,
  toPersianDigits,
}) {
  const [activeFilter, setActiveFilter] = useFilter("status",["all","confirmed","completed","not-completed"],"all");
  // ===== مرتب‌سازی نوبت‌ها (جدیدترین اول) =====
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      if (a.id === appointmentId) return -1;
      if (b.id === appointmentId) return 1;
      const momentA = getAppointmentMoment(a);
      const momentB = getAppointmentMoment(b);
      return momentB - momentA; // جدیدترین اول
    });
  }, [appointments, appointmentId, getAppointmentMoment]);

  // ===== ثبت انجام =====
  const handleComplete = async (app) => {
    if (window.confirm(`آیا جلسه ${app.patient} برگزار شده است؟`)) {
      if (!await changeAppointmentStatus(app.id, app.status, "completed")) return;
      notify(`جلسه ${app.patient} به عنوان برگزار شده ثبت شد.`);
    }
  };

  // ===== لغو نوبت توسط روانشناس =====
  const handleDoctorCancel = async (app) => {
    if (
      window.confirm(
        `آیا از لغو جلسه ${app.patient} اطمینان دارید؟ لغو قطعی است و باعث بازپرداخت خودکار نمی‌شود.`,
      )
    ) {
      if (!await changeAppointmentStatus(app.id, app.status, "cancelled")) return;
      notify(`جلسه ${app.patient} با موفقیت لغو شد.`);
    }
  };

  const filters = [
    { id: "all", label: "همه", rows: sortedAppointments },
    { id: "confirmed", label: "تأیید شده", rows: sortedAppointments.filter(item => getDisplayStatus(item) === "confirmed") },
    { id: "completed", label: "برگزار شده", rows: sortedAppointments.filter(item => getDisplayStatus(item) === "completed") },
    { id: "not-completed", label: "لغو یا در انتظار نتیجه", rows: sortedAppointments.filter(isNotCompleted) },
  ];
  const filteredAppointments = filters.find(item => item.id === activeFilter).rows;

  return (
    <div className={styles.pageContent}>
      <h2>مدیریت نوبت‌ها</h2>
      <FilterTabs label="وضعیت نوبت" value={activeFilter} onChange={setActiveFilter}
        options={filters.map(({ id, label, rows }) => ({ id, label, count: rows.length }))} />

      {/* ===== لیست نوبت‌ها ===== */}
      <div className={styles.appointmentsList}>
        {filteredAppointments.length > 0 ? (
          filteredAppointments.map((app) => {
            const displayStatus = getDisplayStatus(app);
            const history = historicalDisposition(app);
            const originalStatus = history ? { label: historicalLabels[history], className: "statusCancelled" } : getOriginalStatusInfo(displayStatus);

            // ===== چک کردن گذشته =====
            const isPast = isFinalizedStatus(displayStatus);

            // ===== وضعیت برگزار نشده =====
            const isAwaitingConfirmation = displayStatus === "awaiting-confirmation";

            return (
              <div
                key={app.id}
                className={`${styles.appointmentCard} ${
                  isPast ? styles.pastAppointment : ""
                }`}
              >
                {/* ===== نوار وضعیت ===== */}
                <div className={styles.appointmentStatusBar}>
                  {app.id === appointmentId && <strong>نوبت انتخاب‌شده</strong>}
                  {/* Badge وضعیت اصلی */}
                  <span className={styles[originalStatus.className]}>
                    {originalStatus.label}
                  </span>

                  {/* Badge "برگزار نشده" */}
                  {isAwaitingConfirmation && (
                    <span className={styles.awaitingBadge}>
                      فرصت ثبت نتیجه تا یک ساعت پس از پایان جلسه
                    </span>
                  )}

                  {/* Badge آنلاین */}
                  {app.isOnline && (
                    <span className={styles.onlineBadge}><FiVideo />آنلاین</span>
                  )}

                  {/* Badge لغو */}
                  {app.status === "cancelled" && !history && (
                    <span className={styles.cancelBadge}>
                      {app.cancelledBy === "user" || app.cancelledBy === "PATIENT"
                        ? "لغو توسط بیمار"
                        : app.cancelledBy ? "لغو توسط روانشناس" : "لغو شده"}
                    </span>
                  )}
                </div>

                {/* ===== محتوای اصلی ===== */}
                <div className={styles.appointmentBody}>
                  <div className={styles.appointmentInfo}>
                    <h3><FiUser />{app.patient}</h3>
                    <div className={styles.appointmentMeta}>
                      <span>{app.type}</span>
                      <span><FiCalendar />{getRelativeDateLabel(app)}</span>
                      <span><FiClock /><bdi dir="ltr">{toPersianDigits(app.time)}</bdi></span>
                    </div>

                    {app.price && (
                      <div className={styles.appointmentPrice}>
                        {toPersianDigits(app.price.toLocaleString("en-US"))}{" "}
                        تومان
                      </div>
                    )}

                    {app.resolvedAt && Number.isFinite(Date.parse(app.resolvedAt)) && (
                      <p>زمان ثبت نتیجه: {resolutionTime.format(new Date(app.resolvedAt))}</p>
                    )}
                    {app.status === "cancelled" && app.cancelReason && (
                      <div className={styles.cancelReason}>
                        <span>دلیل لغو:</span>
                        <span>{app.cancelReason}</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.appointmentActions}>
                    {(app.status === "no-show" || canCancelAppointment(app, "doctor")) && (
                      <button className={styles.btnDoctorCancel} onClick={() => handleDoctorCancel(app)}>
                        {app.status === "no-show" ? "ثبت نتیجه به‌عنوان لغوشده" : "لغو نوبت"}
                      </button>
                    )}
                    {canCompleteAppointment(app) && (
                      <button className={styles.btnComplete} onClick={() => handleComplete(app)}>
                        {app.status === "no-show" ? "ثبت نتیجه به‌عنوان انجام‌شده" : "ثبت انجام جلسه"}
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })
        ) : (
          <div className={styles.emptyState}>
            <FiCalendar />
            <h3>هیچ نوبتی در این دسته وجود ندارد</h3>
          </div>
        )}
      </div>

    </div>
  );
}

AppointmentsManagement.propTypes = {
  appointmentId: PropTypes.number,
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  changeAppointmentStatus: PropTypes.func.isRequired,
  getAppointmentMoment: PropTypes.func.isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  isNotCompleted: PropTypes.func.isRequired,
  getOriginalStatusInfo: PropTypes.func.isRequired,
  isFinalizedStatus: PropTypes.func.isRequired,
  getRelativeDateLabel: PropTypes.func.isRequired,
  toPersianDigits: PropTypes.func.isRequired,
};

export default AppointmentsManagement;
