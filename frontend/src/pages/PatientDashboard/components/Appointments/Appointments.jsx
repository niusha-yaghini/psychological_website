import NewAppointmentModal from "./NewAppointmentModal";
import { useFilter } from "../../../../components/Dashboard/navigation";
import { Link } from "react-router-dom";
import { receiptPath } from "../../../../services/visits";
import { VisitOptions, CancellationPolicy } from "../../../../components/Dashboard/VisitOptions";
import DialogOverlay from "../../../../components/DialogOverlay";
import { notify } from "../../../../components/notify";
import { demo } from "../../../../services/auth.service";
import { clinicWallTime,historicalDisposition, historicalLabels } from "../../../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { bookingSlotShape, appointmentShape, doctorShape } from "../../../../demo/propTypes";

import { useState } from "react";
import styles from "./Appointments.module.css";
import FilterTabs from "../../../../components/Dashboard/FilterTabs";

import moment from "moment-jalaali";
moment.loadPersian({
  usePersianDigits: false,
  dialect: "persian",
});

// import confirmIcon from "../../../../../public/images/Patient_Panel/confirm_icon.png";

// ============================================
// COMPONENT: Appointments Content
// ============================================
function AppointmentsManagement({
  userId, simulatedPayment, refreshVisits,
  initialView,
  appointments,
  setAppointments,
  changeAppointmentStatus,
  doctors,
  bookingSlots,
  loadBookingSlots,
  bookingError,
  clearBookingError,
  helpers,
}) {
  const {
    toPersianDigits,
    getDisplayStatus,
    canCancel,
    isCancelDisabled,
    isAppointmentPast,
    isNotCompleted,
    formatPrice,
    toEnglishDigits,
  } = helpers;

  const [activeFilter, setActiveFilter] = useFilter("status",["all","confirmed","completed","not-completed"],initialView === "book" ? "all" : initialView ?? "all");
  const [confirmation, setConfirmation] = useState(null);
  const [showModal, setShowModal] = useState(initialView === "book");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const convertPersianToNumber = (persianDate) => {
    if (!persianDate) return 0;

    const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
    const englishDigits = "0123456789";

    const normalized = persianDate.replace(
      /[۰-۹]/g,
      (d) => englishDigits[persianDigits.indexOf(d)],
    );

    const parts = normalized.split("/");

    if (parts.length !== 3) return 0;

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    return year * 10000 + month * 100 + day;
  };

  // ===== تابع تبدیل زمان به عدد برای مقایسه =====
  const getTimeValue = (timeString) => {
    if (!timeString) return 0;

    const [start] = timeString.split(" - ");
    const [hours, minutes] = toEnglishDigits(start).split(":");

    return Number(hours) * 60 + Number(minutes);
  };

  // ===== دریافت اطلاعات وضعیت اصلی (Badge اول) =====
  const getOriginalStatusInfo = (status) => {
    const statusMap = {
      confirmed: {
        label: "تأیید شده",
        className: styles.statusConfirmed,
      },
      completed: {
        label: "انجام شده",
        className: styles.statusCompleted,
      },
      "no-show": { label: "در انتظار تعیین نتیجه توسط روان‌شناس", className: styles.statusPending },
      cancelled: {
        label: "لغو شده",
        className: styles.statusCancelled,
      },
    };
    return statusMap[status] || { label: "وضعیت نامشخص" };
  };

  // ===== مرتب‌سازی نوبت‌ها بر اساس تاریخ (جدیدترین اول) =====
  const sortedAppointments = [...appointments].sort((a, b) => {
    const dateA = convertPersianToNumber(a.date);
    const dateB = convertPersianToNumber(b.date);

    // مقایسه تاریخ‌ها (جدیدترین اول)
    if (dateA !== dateB) {
      return dateB - dateA; // عدد بزرگتر = تاریخ جدیدتر
    }

    // اگر تاریخ برابر بود، بر اساس زمان
    const timeA = getTimeValue(a.time);
    const timeB = getTimeValue(b.time);
    return timeA - timeB;
  });

  const groups = {
    all: sortedAppointments,
    confirmed: sortedAppointments.filter(item => getDisplayStatus(item) === "confirmed"),
    completed: sortedAppointments.filter(item => getDisplayStatus(item) === "completed"),
    "not-completed": sortedAppointments.filter(isNotCompleted),
  };
  const filteredAppointments = groups[activeFilter];

  const handleCancelAppointment = (appointmentId) => {
    const appointment = appointments.find((a) => a.id === appointmentId);
    if (!appointment) return;

    const displayStatus = getDisplayStatus(appointment);

    // ===== اگه منقضی شده یا انجام نشده، نمیشه لغو کرد =====
    if (displayStatus !== "confirmed") {
      notify("امکان لغو این نوبت وجود ندارد.");
      return;
    }

    // ===== چک کردن قانون ۲۴ ساعت =====
    if (!canCancel(appointment)) {
      notify("برای لغو نوبت باید بیش از ۲۴ ساعت باقی مانده باشد.");
      return;
    }

    setSelectedAppointmentId(appointmentId);
    setCancelReason("");
    setShowCancelModal(true);
  };

  // ===== تأیید لغو نوبت =====
  const confirmCancelAppointment = async () => {
    if (!selectedAppointmentId) return;

    if (!await changeAppointmentStatus(
      selectedAppointmentId, "confirmed", "cancelled", cancelReason.trim() || null,
    )) return;

    setShowCancelModal(false);
    setSelectedAppointmentId(null);
    setCancelReason("");
    notify("نوبت با موفقیت لغو شد.");
  };

  // ===== تابع رزرو نوبت جدید =====
  const handleNewAppointment = async (newAppointment) => {
    if (await setAppointments((prev) => [
      {
        ...newAppointment,
        cancelledBy: null,
        cancelReason: null,
        createdAt: toPersianDigits(moment.utc(clinicWallTime()).format("jYYYY/jMM/jDD")),
      },
      ...prev,
    ]) === false) return false;
    setShowModal(false);
    setActiveFilter("all");
    setConfirmation(newAppointment.requestId);
  };

  const filters = [
    { id: "all", label: "همه" },
    { id: "confirmed", label: "تأیید شده" },
    { id: "completed", label: "انجام شده" },
    { id: "not-completed", label: "انجام نشده" },
  ].map(option => ({ ...option, count: groups[option.id].length }));

  return (
    <div className={styles.pageContent}>
      {/* هدر بخش */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>نوبت‌های من</h2>
          <p>زمان و وضعیت نوبت‌های شما</p>
        </div>
        <button
          className={styles.newAppointmentBtn}
          onClick={() => setShowModal(true)}
        >
          <span>+</span>
          رزرو نوبت جدید
        </button>
      </div>

      {confirmation && <div className={styles.confirmation} role="status">
        <strong>{demo || simulatedPayment ? "نوبت آزمایشی ثبت شد. مبلغی دریافت نشد." : "پرداخت تأیید و نوبت ثبت شد."}</strong>
        {userId && <Link to={receiptPath(confirmation)}>مشاهدهٔ رسید</Link>}
        <button type="button" aria-label="بستن پیام ثبت نوبت" onClick={() => setConfirmation(null)}>×</button>
      </div>}
      <FilterTabs label="وضعیت نوبت" options={filters} value={activeFilter} onChange={setActiveFilter} />

      {/* لیست نوبت‌ها */}
      <div className={styles.appointmentsList}>
        {filteredAppointments.length > 0 ? (
          filteredAppointments.map((appointment) => {
            const status = getDisplayStatus(appointment);
            const badge = getOriginalStatusInfo(status === "awaiting-confirmation" ? "no-show" : appointment.status);
            const isCancellable = canCancel(appointment);
            const isPast = isAppointmentPast(appointment);

            return (
              <div
                key={appointment.id}
                className={`${styles.appointmentCard} ${
                  isPast ? styles.pastAppointment : ""
                }`}
              >
                {/* وضعیت */}
                <div className={styles.appointmentStatusBar}>
                  <span
                    className={`${styles.statusBadge} ${
                      badge.className
                    }`}
                  >
                    {historicalLabels[historicalDisposition(appointment)] ?? badge.label}
                  </span>

                  {appointment.isOnline && (
                    <span className={styles.onlineBadge}>آنلاین</span>
                  )}
                  {appointment.status === "cancelled" && !historicalDisposition(appointment) && (
                    <span className={styles.cancelBadge}>
                      {appointment.cancelledBy === "user" || appointment.cancelledBy === "PATIENT"
                        ? "لغو توسط شما"
                        : appointment.cancelledBy ? "لغو توسط روانشناس" : "لغو شده"}
                    </span>
                  )}

                  {getDisplayStatus(appointment) === "awaiting-confirmation" && (
                    <span className={styles.cancelBadge}>در انتظار ثبت انجام</span>
                  )}
                </div>

                {/* محتوای اصلی */}
                <div className={styles.appointmentBody}>
                  <div className={styles.appointmentInfo}>
                    <h4>{appointment.type}</h4>
                    <div className={styles.appointmentMeta}>
                      <span className={styles.metaItem}>
                        {appointment.doctor}
                      </span>
                      <span className={styles.metaDivider}>•</span>
                      <span className={styles.metaItem}>
                        {appointment.date}
                      </span>
                      <span className={styles.metaDivider}>•</span>
                      <span className={styles.metaItem}>
                        <bdi dir="ltr">{appointment.time}</bdi>
                      </span>
                    </div>

                    {/* ===== قیمت (اگه وجود داشت) ===== */}
                    {appointment.price && (
                      <div className={styles.appointmentPrice}>
                        {formatPrice(appointment.price)} تومان
                      </div>
                    )}

                    {/* نمایش دلیل لغو */}
                    {appointment.status === "cancelled" &&
                      appointment.cancelReason && (
                        <div className={styles.cancelReason}>
                          <span>دلیل لغو:</span>
                          <span>{appointment.cancelReason}</span>
                        </div>
                      )}
                  </div>

                  {/* دکمه‌های اکشن */}
                  <div className={styles.appointmentActions}>
                    {/* ===== وضعیت تأیید شده (فقط اگه آینده باشه) ===== */}
                    {appointment.status === "confirmed" && !isPast && (
                      <>
                        {isCancellable && (
                          <button
                            className={styles.btnCancel}
                            onClick={() =>
                              handleCancelAppointment(appointment.id)
                            }
                          >
                            لغو نوبت
                          </button>
                        )}
                        {isCancelDisabled(appointment) && (
                          <button className={styles.btnCancelDisabled} disabled>
                            لغو غیرفعال (۲۴ ساعت یا کمتر)
                          </button>
                        )}
                      </>
                    )}

                  </div>
                </div>
                {userId && <VisitOptions key={appointment.clinicStartMs} appointment={appointment} userId={userId}
                  refreshVisits={refreshVisits} movable={isCancellable}/>}
              </div>
            );
          })
        ) : (
          <div className={styles.emptyState}>
            <h3>{appointments.length ? "نوبتی در این دسته ندارید." : "هنوز نوبتی رزرو نکرده‌اید."}</h3>
            <p>{appointments.length ? "برای دیدن بقیه نوبت‌ها، «همه» را انتخاب کنید." : "برای انتخاب روان‌شناس و زمان جلسه، «رزرو نوبت جدید» را بزنید."}</p>
          </div>
        )}
      </div>

      {/* ===== مودال لغو نوبت ===== */}
      {showCancelModal && (
        <DialogOverlay label="لغو نوبت" className={styles.modalOverlay}>
          <div className={styles.cancelModal}>
            <div className={styles.modalHeader}>
              <h3>لغو نوبت</h3>
              <button
                className={styles.modalClose}
                onClick={() => setShowCancelModal(false)}
              >
                ✕
              </button>
            </div>

            <div className={styles.cancelModalBody}>
              <p className={styles.cancelWarning}>
                آیا از لغو این نوبت اطمینان دارید؟
              </p>
              <CancellationPolicy start={appointments.find(a => a.id === selectedAppointmentId)?.clinicStartMs}/>
              <p className={styles.cancelHint}>
                (اختیاری) در صورت تمایل، دلیل لغو را وارد کنید:
              </p>
              <textarea
                className={styles.cancelTextarea}
                placeholder="دلیل لغو (اختیاری)..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows="3"
              />
            </div>

            <div className={styles.modalFooter}>
              <button
                className={styles.btnCancelModalSecondary}
                onClick={() => setShowCancelModal(false)}
              >
                انصراف
              </button>
              <button
                className={styles.btnCancelModalPrimary}
                onClick={confirmCancelAppointment}
              >
                تأیید لغو
              </button>
            </div>
          </div>
        </DialogOverlay>
      )}

      {/* مودال رزرو نوبت */}
      {showModal && <NewAppointmentModal clearBookingError={clearBookingError} simulatedPayment={simulatedPayment}
        onClose={() => { clearBookingError(); setShowModal(false); }}
        onSuccess={handleNewAppointment}
        bookingSlots={bookingSlots}
        loadBookingSlots={loadBookingSlots}
        bookingError={bookingError}
        doctors={doctors}
        helpers={helpers}
      />}
    </div>
  );
}

// ============================================
// COMPONENT: New Appointment Modal
// ============================================
AppointmentsManagement.propTypes = {
  userId: PropTypes.number, simulatedPayment: PropTypes.bool, refreshVisits: PropTypes.func,
  initialView: PropTypes.oneOf(["confirmed", "completed", "book"]),
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  setAppointments: PropTypes.func.isRequired,
  doctors: PropTypes.arrayOf(doctorShape).isRequired,
  helpers: PropTypes.objectOf(PropTypes.oneOfType([PropTypes.func, PropTypes.object, PropTypes.string])).isRequired,
  clearBookingError: PropTypes.func.isRequired,
  changeAppointmentStatus: PropTypes.func.isRequired,
  bookingSlots: PropTypes.arrayOf(bookingSlotShape).isRequired,
  loadBookingSlots: PropTypes.func.isRequired,
  bookingError: PropTypes.string.isRequired,
};

export default AppointmentsManagement;
