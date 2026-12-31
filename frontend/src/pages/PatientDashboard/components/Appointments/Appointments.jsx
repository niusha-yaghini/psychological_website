import { useFilter } from "../../../../components/Dashboard/navigation";
import { Link } from "react-router-dom";
import { receiptPath } from "../../../../services/visits";
import { VisitOptions, CancellationPolicy } from "../../../../components/Dashboard/VisitOptions";
import DialogOverlay from "../../../../components/DialogOverlay";
import { notify } from "../../../../components/notify";
import { demo } from "../../../../services/auth.service";
import { historicalDisposition, historicalLabels } from "../../../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { bookingSlotShape, appointmentShape, doctorShape } from "../../../../demo/propTypes";
import { slotsForClinician } from "../../../../demo/bookingAvailability";
import { useState, useEffect, useRef } from "react";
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
        createdAt: toPersianDigits(moment().format("jYYYY/jMM/jDD")),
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
function NewAppointmentModal({
  clearBookingError,
  simulatedPayment,
  onClose,
  onSuccess,
  bookingSlots,
  loadBookingSlots,
  bookingError,
  doctors,
  helpers,
}) {
  const {
    formatPrice,
    WEEK_DAYS_ORDER,
    areTimesConsecutive,
    canAddTime,
    timeToMinutes,
    toPersianDigits,
    isDayPast,
    getDayOfMonthFromWeekDay,
    isTimeSelectable,
    isTimeAlreadyBooked,
    getDateFromWeekDay,
  } = helpers;

  const dialog = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    dialog.current?.querySelector("button")?.focus();
    return () => opener?.focus();
  }, []);

  const [currentSlots, setCurrentSlots] = useState(null);
  const [stale, setStale] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    let pending = false;
    async function poll() {
      if (document.hidden || pending || controller.signal.aborted) return;
      clearTimeout(timer);
      pending = true;
      try {
        const slots = await loadBookingSlots(controller.signal);
        if (!controller.signal.aborted) { setCurrentSlots(slots); setStale(false); }
      } catch {
        if (!controller.signal.aborted) setStale(true);
      } finally {
        pending = false;
        if (!controller.signal.aborted) {
          setRefreshing(false);
          timer = setTimeout(poll, 7000);
        }
      }
    }
    void poll();
    window.addEventListener("focus", poll);
    document.addEventListener("visibilitychange", poll);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("focus", poll);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [loadBookingSlots, refreshVersion]);

  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState(1); // 1: انتخاب روانشناس | 2: انتخاب زمان | 3: تأیید
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTimes, setSelectedTimes] = useState([]);
  const appointmentType = "individual";
  const [weekOffset, setWeekOffset] = useState(0); // ← جدید (0 = این هفته، 1 = هفته بعد، ...)

  const busySlots = slotsForClinician(currentSlots ?? bookingSlots, selectedDoctor?.id);
  const currentDoctor = doctors.find(row => row.id === selectedDoctor?.id);
  const serviceChanged = selectedDoctor && (!currentDoctor ||
    currentDoctor.pricePerHour !== selectedDoctor.pricePerHour ||
    currentDoctor.maxSessionHours !== selectedDoctor.maxSessionHours ||
    currentDoctor.breakHours !== selectedDoctor.breakHours ||
    currentDoctor.availableDays.join() !== selectedDoctor.availableDays.join() ||
    currentDoctor.availableTimes.join() !== selectedDoctor.availableTimes.join());
  const selectedUnavailable = selectedTimes.some(time =>
    isTimeAlreadyBooked(busySlots, selectedDate, time, weekOffset),
  );

  const sortedAvailableDays = [...(selectedDoctor?.availableDays || [])].sort(
    (a, b) => WEEK_DAYS_ORDER[a] - WEEK_DAYS_ORDER[b],
  );



  // ===== مدیریت کلیک روی ساعت =====
  const handleTimeClick = (time) => {
    const isSelected = selectedTimes.includes(time);

    if (isSelected) {
      // ===== حذف ساعت =====
      const newTimes = selectedTimes.filter((t) => t !== time);

      if (areTimesConsecutive(newTimes)) {
        setSelectedTimes(newTimes);
      } else {
        notify("با حذف این ساعت، ساعت‌های باقی‌مانده پشت سر هم نیستند.");
      }
    } else {
      // ===== اضافه کردن ساعت =====
      if (
        selectedTimes.length < (selectedDoctor?.maxSessionHours ?? 3) && canAddTime(time, selectedTimes, selectedDoctor?.availableTimes || [])
      ) {
        // مرتب‌سازی بر اساس دقیقه
        const newTimes = [...selectedTimes, time].sort(
          (a, b) => timeToMinutes(a) - timeToMinutes(b),
        );
        setSelectedTimes(newTimes);
      } else {
        if (selectedTimes.length >= (selectedDoctor?.maxSessionHours ?? 3)) {
          notify("حداکثر مدت مجاز این جلسه را انتخاب کرده‌اید.");
        } else {
          notify("ساعت‌ها باید پشت سر هم (با فاصله ۱ ساعت) باشند.");
        }
      }
    }
  };

  // ===== محاسبه ساعت شروع و پایان =====
  const getFinalTimeRange = () => {
    if (selectedTimes.length === 0) return null;

    // ===== مرتب‌سازی بر اساس دقیقه =====
    const sortedTimes = [...selectedTimes].sort(
      (a, b) => timeToMinutes(a) - timeToMinutes(b),
    );

    const startTime = sortedTimes[0];
    const lastTime = sortedTimes[sortedTimes.length - 1];

    // ===== محاسبه ساعت پایان (۱ ساعت بعد از آخرین ساعت) =====
    const lastMinutes = timeToMinutes(lastTime);
    const endMinutes = lastMinutes + 60;
    const endHours = Math.floor(endMinutes / 60) % 24;
    const endTime = `${String(endHours).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;

    return {
      start: startTime,
      end: toPersianDigits(endTime),
      count: selectedTimes.length,
    };
  };

  // ===== محاسبه قیمت نهایی =====
  const getFinalPrice = () => {
    if (!selectedDoctor?.pricePerHour) return 0;
    return selectedDoctor.pricePerHour * selectedTimes.length;
  };


  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContainer} role="dialog" aria-modal="true" aria-label="رزرو نوبت" ref={dialog}
        onKeyDown={event => {
          if (event.key === "Escape" && !submitting) onClose();
          if (event.key !== "Tab") return;
          const controls = dialog.current.querySelectorAll("button:not(:disabled), [tabindex='0']");
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && event.target === first) { event.preventDefault(); last?.focus(); }
          if (!event.shiftKey && event.target === last) { event.preventDefault(); first?.focus(); }
        }}>
        {/* هدر مودال */}
        <div className={styles.modalHeader}>
          <h2>رزرو نوبت جدید</h2>
          <button className={styles.modalClose} aria-label="بستن" onClick={onClose} disabled={submitting}>
            ✕
          </button>
        </div>

        {/* Progress Steps */}
        <div className={styles.modalSteps}>
          <div
            className={`${styles.stepItem} ${step >= 1 ? styles.active : ""}`}
          >
            <span className={styles.stepNumber}>۱</span>
            <span className={styles.stepLabel}>انتخاب روانشناس</span>
          </div>
          <div className={styles.stepLine} />
          <div
            className={`${styles.stepItem} ${step >= 2 ? styles.active : ""}`}
          >
            <span className={styles.stepNumber}>۲</span>
            <span className={styles.stepLabel}>انتخاب زمان</span>
          </div>
          <div className={styles.stepLine} />
          <div
            className={`${styles.stepItem} ${step >= 3 ? styles.active : ""}`}
          >
            <span className={styles.stepNumber}>۳</span>
            <span className={styles.stepLabel}>تأیید نهایی</span>
          </div>
        </div>

        {/* ===== مرحله ۱: انتخاب روانشناس ===== */}
        {step === 1 && (
          <div className={styles.modalStep}>
            <p className={styles.stepDescription}>
              {doctors.length ? "لطفاً روانشناس مورد نظر خود را انتخاب کنید:" : "در حال حاضر روان‌شناسی برای رزرو در دسترس نیست."}
            </p>
            <div className={styles.doctorsGrid}>
              {/* {doctors.map((doctor) => ( */}
              {(doctors || []).map((doctor) => (
                <div
                  key={doctor.id}
                  className={`${styles.doctorCard} ${
                    selectedDoctor?.id === doctor.id ? styles.selected : ""
                  }`}
                  role="button" tabIndex={0} aria-pressed={selectedDoctor?.id === doctor.id}
                  onKeyDown={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.currentTarget.click(); } }}
                  onClick={() => { setSelectedDoctor(doctor); setSelectedDate(null); setSelectedTimes([]); }}
                >
                  <div className={styles.doctorImage}>
                    <img src={doctor.image} alt={doctor.name} />
                  </div>
                  <div className={styles.doctorInfo}>
                    <h4>{doctor.name}</h4>
                    <span className={styles.doctorSpecialty}>
                      {doctor.specialty}
                    </span>
                    <div className={styles.doctorMeta}>
                      {doctor.experience > 0 && <span>{toPersianDigits(doctor.experience)} سال تجربه</span>}
                      {doctor.rating > 0 && <span>امتیاز {toPersianDigits(doctor.rating)}</span>}
                    </div>
                    {/* ===== قیمت ===== */}
                    <div className={styles.doctorPrice}>
                      {formatPrice(doctor.pricePerHour)} تومان / ساعت
                    </div>
                    <div className={styles.doctorDays}>
                      {/* {doctor.availableDays.map((day) => ( */}
                      {(doctor.availableDays || []).map((day) => (
                        <span key={day} className={styles.dayTag}>
                          {day}
                        </span>
                      ))}
                    </div>
                  </div>
                  {selectedDoctor?.id === doctor.id && (
                    <span className={styles.selectedCheck}>✓</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== مرحله ۲: انتخاب زمان ===== */}
        {step === 2 && (
          <div className={styles.modalStep}>
            <p className={styles.stepDescription}>
              {selectedDoctor?.name} - روز و ساعت مورد نظر را انتخاب کنید:
            </p>

            {/* ===== انتخاب هفته ===== */}
            <div className={styles.weekSelector}>
              <button
                className={styles.weekNavBtn}
                onClick={() => { setSelectedTimes([]); setSelectedDate(null); setWeekOffset(weekOffset - 1); }}
                disabled={weekOffset === 0}
                title="هفته قبل"
              >
                →
              </button>

              <span className={styles.weekLabel}>
                {weekOffset === 0 && "هفته جاری"}
                {weekOffset === 1 && "هفته آینده"}
                {weekOffset === 2 && "۲ هفته آینده"}
                {weekOffset === 3 && "۳ هفته آینده"}
                {weekOffset > 3 && `${toPersianDigits(weekOffset)} هفته آینده`}
              </span>

              <button
                className={styles.weekNavBtn}
                onClick={() => { setSelectedTimes([]); setSelectedDate(null); setWeekOffset(weekOffset + 1); }}
                disabled={weekOffset >= 4}
                title="هفته بعد"
              >
                ←
              </button>
            </div>

            <div className={styles.dateTimeSection}>
              {/* ===== انتخاب روز ===== */}
              <div className={styles.dateGrid}>
                {sortedAvailableDays.map((day) => {
                  const closed = busySlots.some(slot => slot.status === "closed" &&
                    toPersianDigits(slot.date) === toPersianDigits(getDateFromWeekDay(day, weekOffset)));
                  const isDisabled = closed || isDayPast(day, weekOffset);
                  return (
                    <button
                      key={day}
                      className={`${styles.dateBtn} ${
                        selectedDate === day ? styles.selected : ""
                      } ${isDisabled ? styles.disabled : ""}`}
                      onClick={() => {
                        if (!isDisabled) {
                          if (selectedDate !== day) {
                            setSelectedTimes([]);
                          }
                          setSelectedDate(day);
                        }
                      }}
                      disabled={isDisabled}
                    >
                      <span className={styles.dateDay}>{day}{closed ? " (تعطیل)" : ""}</span>
                      <span className={styles.dateNum}>
                        {getDayOfMonthFromWeekDay(day, weekOffset)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* ===== انتخاب ساعت ===== */}
              {selectedDate && (
                <div className={styles.timeGrid}>
                  {selectedDoctor?.availableTimes?.map((time) => {
                    const isPast = !isTimeSelectable(
                      time,
                      selectedDate,
                      weekOffset,
                    );
                    const isBooked = isTimeAlreadyBooked(
                      busySlots,
                      selectedDate,
                      time,
                      weekOffset,
                    );
                    const isSelected = selectedTimes.includes(time);
                    const isDisabled = isPast || isBooked || (!isSelected && selectedTimes.length >= (selectedDoctor?.maxSessionHours ?? 3));

                    return (
                      <button
                        key={time}
                        className={`${styles.timeBtn} ${
                          isSelected ? styles.selected : ""
                        } ${isDisabled ? styles.disabled : ""}`}
                        onClick={() => !isDisabled && handleTimeClick(time)}
                        disabled={isDisabled}
                        title={isBooked ? "این بازه رزرو شده یا در انتظار تأیید است" : ""}
                      >
                        {time}
                        {isBooked && (
                          <span className={styles.bookedLabel}>رزرو شده</span>
                        )}
                      </button>
                    );
                  })}

                  <div className={styles.timeHint}>
                    حداکثر {toPersianDigits(selectedDoctor?.maxSessionHours ?? 3)} ساعت <strong>پشت سر هم</strong> را میتوانید انتخاب
                    کنید.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== مرحله ۳: تأیید نهایی ===== */}
        {step === 3 && (
          <div className={styles.modalStep}>
            <div className={styles.confirmBox}>
              {/* <div className={styles.confirmIcon}>
                <img src={confirmIcon} alt="تأیید" />
              </div> */}
              <h3>اطلاعات نوبت شما</h3>
              <div className={styles.confirmDetails}>
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>روانشناس:</span>
                  <span className={styles.confirmValue}>
                    {selectedDoctor?.name}
                  </span>
                </div>
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>تخصص:</span>
                  <span className={styles.confirmValue}>
                    {selectedDoctor?.specialty}
                  </span>
                </div>
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>نوع جلسه:</span>
                  <span className={styles.confirmValue}>
                    {appointmentType === "individual" && "جلسه مشاوره فردی · ۱۸ سال به بالا"}
                    {appointmentType === "couple" && "جلسه زوج درمانی"}
                    {appointmentType === "teen" && "جلسه مشاوره نوجوان"}
                  </span>
                </div>
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>تاریخ:</span>
                  <span className={styles.confirmValue}>
                    {selectedDate} -{" "}
                    {toPersianDigits(
                      getDateFromWeekDay(selectedDate, weekOffset),
                    )}{" "}
                    {/* ← weekOffset اضافه شد */}
                  </span>
                </div>

                {/* ===== ساعت شروع تا پایان ===== */}
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>ساعت:</span>
                  <span className={styles.confirmValue}>
                    {(() => {
                      const range = getFinalTimeRange();
                      if (!range) return "—";
                      if (range.count === 1) {
                        // اگه ۱ ساعت بود، همون فرمت قبلی
                        return `${range.start} - ${range.end}`;
                      }
                      // اگه چند ساعت بود
                      return `${range.start} تا ${range.end} (${toPersianDigits(range.count)} ساعت)`;
                    })()}
                  </span>
                </div>

                {/* ===== قیمت ===== */}
                <div className={styles.confirmItem}>
                  <span className={styles.confirmLabel}>هزینه جلسه:</span>
                  <span className={styles.confirmValuePrice}>
                    {formatPrice(getFinalPrice())} تومان
                  </span>
                </div>
              </div>
              <CancellationPolicy date={getDateFromWeekDay(selectedDate,weekOffset)} time={getFinalTimeRange().start}/>
              <p className={styles.confirmNote}>
                کارمزد سامانه صفر است. مبلغ بالا تعرفهٔ جلسه است.{" "}
                {demo || simulatedPayment ? "پرداخت در این محیط نمایشی است. مبلغی دریافت نمی‌شود." : "ثبت نوبت پس از تأیید پرداخت انجام می‌شود."}
              </p>
            </div>
          </div>
        )}

        {/* دکمه‌های ناوبری */}
        {step > 1 && serviceChanged && <p role="alert">
          برنامه یا تعرفهٔ روان‌شناس تغییر کرده است.
          <button type="button" onClick={() => {setSelectedDoctor(null);setSelectedDate(null);setSelectedTimes([]);setStep(1);clearBookingError();}}>مشاهدهٔ برنامهٔ جدید</button>
        </p>}
        {stale && <p role="status">به‌روزرسانی زمان‌ها انجام نشد. تلاش مجدد خودکار است.</p>}
        {bookingError && <p role="alert">{bookingError}</p>}
        {selectedUnavailable && <p role="status">زمان انتخاب‌شده دیگر آزاد نیست. زمان دیگری انتخاب کنید.</p>}
        <div className={styles.modalFooter}>
          {step > 1 && (
            <button
              className={styles.btnPrev} disabled={submitting}
              onClick={() => { if (selectedUnavailable) setSelectedTimes([]); setStep(step - 1); }}
            >
              قبلی
            </button>
          )}
          {step < 3 ? (
            <button
              className={styles.btnNext}
              disabled={step === 2 && (selectedUnavailable || serviceChanged)}
              onClick={() => {
                if (step === 1 && !selectedDoctor) {
                  notify("لطفاً یک روانشناس انتخاب کنید.");
                  return;
                }
                if (
                  step === 2 &&
                  (!selectedDate || selectedTimes.length === 0)
                ) {
                  notify("لطفاً تاریخ و حداقل یک ساعت را انتخاب کنید.");
                  return;
                }
                if (step === 2) setRequestId(crypto.randomUUID());
                setStep(step + 1);
              }}
            >
              {step === 1 ? "انتخاب زمان" : "مرحله بعد"}
            </button>
          ) : (
            <button
              className={styles.btnConfirm}
              disabled={submitting || refreshing || selectedUnavailable || serviceChanged}
              onClick={async () => {
                const persianDate = getDateFromWeekDay(
                  selectedDate,
                  weekOffset,
                );
                const range = getFinalTimeRange();
                const fullTime = `${range.start} - ${range.end}`;
                const finalPrice = getFinalPrice();

                const typeNames = {
                  individual: "جلسه مشاوره فردی",
                  couple: "جلسه زوج درمانی",
                  teen: "جلسه مشاوره نوجوان",
                };

                // ===== مرتب‌سازی ساعت‌ها =====
                const sortedHours = [...selectedTimes].sort(
                  (a, b) => timeToMinutes(a) - timeToMinutes(b),
                );

                const newAppointment = {
                  requestId,
                  ...(demo && { demoPayment: "success" }),
                  typeKey: appointmentType,
                  type: typeNames[appointmentType] || "جلسه مشاوره فردی",
                  doctor: selectedDoctor?.name,
                  doctorId: selectedDoctor?.id,
                  date: toPersianDigits(persianDate),
                  time: toPersianDigits(fullTime),
                  hours: sortedHours.map(toPersianDigits), // ← آرایه ساعت‌ها
                  // startTime: sortedHours[0],
                  // endTime: toPersianDigits(range.end),
                  startTime: toPersianDigits(sortedHours[0]),
                  endTime: toPersianDigits(range.end),

                  isOnline: true,
                  cancelledBy: null,
                  cancelReason: null,
                  createdAt: toPersianDigits(moment().format("jYYYY/jMM/jDD")),
                  price: finalPrice,
                  duration: selectedTimes.length,
                };

                setSubmitting(true);
                try {
                  if (await onSuccess(newAppointment) === false) {
                    setRefreshing(true);
                    setRefreshVersion(version => version + 1);
                    return;
                  }
                  onClose();
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {demo ? "پرداخت نمایشی و ثبت نوبت" : "پرداخت و ثبت نوبت"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

NewAppointmentModal.propTypes = {
  clearBookingError: PropTypes.func.isRequired,
  simulatedPayment: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
  doctors: PropTypes.arrayOf(doctorShape).isRequired,
  helpers: PropTypes.objectOf(PropTypes.oneOfType([PropTypes.func, PropTypes.object, PropTypes.string])).isRequired,
  bookingSlots: PropTypes.arrayOf(bookingSlotShape).isRequired,
  loadBookingSlots: PropTypes.func.isRequired,
  bookingError: PropTypes.string.isRequired,
};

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
