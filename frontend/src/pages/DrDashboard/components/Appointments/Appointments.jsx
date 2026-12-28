import { notify } from "../../../../components/notify";
import { canCancelAppointment, canCompleteAppointment, historicalDisposition, historicalLabels } from "../../../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { useState, useMemo } from "react";
import { appointmentShape } from "../../../../demo/propTypes";
import styles from "./Appointments.module.css";

const resolutionTime = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran",
});

// ============================================
// COMPONENT: Appointments Management
// ============================================
function AppointmentsManagement({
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
  const [activeFilter, setActiveFilter] = useState("all");
  // ===== مرتب‌سازی نوبت‌ها (جدیدترین اول) =====
  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => {
      const momentA = getAppointmentMoment(a);
      const momentB = getAppointmentMoment(b);
      return momentB - momentA; // جدیدترین اول
    });
  }, [appointments, getAppointmentMoment]);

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
        `آیا از لغو جلسه ${app.patient} اطمینان دارید؟ این عمل قابل بازگشت نیست.`,
      )
    ) {
      if (!await changeAppointmentStatus(app.id, app.status, "cancelled")) return;
      notify(`جلسه ${app.patient} با موفقیت لغو شد.`);
    }
  };

  // ===== فیلتر کردن =====
  const getFilteredAppointments = () => {
    if (activeFilter === "all") return sortedAppointments;
    if (activeFilter === "not-completed") {
      return sortedAppointments.filter((item) => isNotCompleted(item));
    }
    return sortedAppointments.filter(
      (item) => getDisplayStatus(item) === activeFilter,
    );
  };

  const filteredAppointments = getFilteredAppointments();

  // ===== تعریف فیلترها =====
  const filters = [
    { id: "all", label: "همه" },
    { id: "confirmed", label: "تأیید شده" },
    { id: "completed", label: "برگزار شده" },
    // { id: "cancelled", label: "لغو شده" },
    { id: "not-completed", label: "برگزار نشده" },
  ];

  return (
    <div className={styles.pageContent}>
      {/* ===== هدر ===== */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>مدیریت نوبت‌ها</h2>
          <p>مدیریت نوبت‌های رزرو شده</p>
        </div>
      </div>

      {/* ===== فیلترها ===== */}
      <div className={styles.filterTabs}>
        {filters.map((filter) => (
          <button
            key={filter.id}
            className={`${styles.filterTab} ${
              activeFilter === filter.id ? styles.active : ""
            }`}
            onClick={() => setActiveFilter(filter.id)}
          >
            {filter.label}
            <span className={styles.filterCount}>
              {
                sortedAppointments.filter((item) => {
                  if (filter.id === "all") return true;
                  if (filter.id === "not-completed")
                    return isNotCompleted(item);
                  return getDisplayStatus(item) === filter.id;
                }).length
              }
            </span>
          </button>
        ))}
      </div>

      {/* ===== لیست نوبت‌ها ===== */}
      <div className={styles.appointmentsList}>
        {filteredAppointments.length > 0 ? (
          filteredAppointments.map((app) => {
            const displayStatus = getDisplayStatus(app);
            const history = historicalDisposition(app);
            const originalStatus = history ? { label: historicalLabels[history], className: "statusCancelled" } : getOriginalStatusInfo(app.status);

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
                  {/* Badge وضعیت اصلی */}
                  <span
                    className={`${styles.statusBadge} ${
                      styles[originalStatus.className]
                    }`}
                  >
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
                    <span className={styles.onlineBadge}>آنلاین</span>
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
                    <h4>{app.type}</h4>

                    <div className={styles.appointmentMeta}>
                      <span className={styles.metaItem}>👤 {app.patient}</span>
                      <span className={styles.metaDivider}>•</span>
                      <span className={styles.metaItem}>
                        {getRelativeDateLabel(app)}
                      </span>
                      <span className={styles.metaDivider}>•</span>
                      <span className={styles.metaItem}>
                        {toPersianDigits(
                          app.time,
                        )}
                      </span>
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
            <span className={styles.emptyIcon}>📭</span>
            <h3>هیچ نوبتی در این دسته وجود ندارد</h3>
          </div>
        )}
      </div>

    </div>
  );
}

AppointmentsManagement.propTypes = {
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
