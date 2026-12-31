import { useFilter } from "../../../../components/Dashboard/navigation";
import { CancellationPolicy } from "../../../../components/Dashboard/VisitOptions";
import DeviceCheck from "../../../../components/Dashboard/DeviceCheck";
import DialogOverlay from "../../../../components/DialogOverlay";
import { notify } from "../../../../components/notify";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { appointmentShape } from "../../../../demo/propTypes";
import PropTypes from "prop-types";
import { canCancelAppointment } from "../../../../demo/appointmentLifecycle";
import { useState, useEffect } from "react";
import moment from "moment-jalaali";
import styles from "./Sessions.module.css";
import FilterTabs from "../../../../components/Dashboard/FilterTabs";

// ============================================
// COMPONENT: Sessions Content
// ============================================
// function SessionsContent({ appointments, setAppointments }) {
function SessionsManagement({
  userId, refreshVisits,
  appointments,
  setAppointments,
  changeAppointmentStatus,
  getDisplayStatus,
  getAppointmentMoment,
  isSessionOngoing,
  toPersianDigits,
}) {

  const [activeTab, setActiveTab] = useFilter("period",["upcoming","past"],"upcoming");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  // ===== Stateهای مودال نظر =====
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [textConsent,setTextConsent]=useState(false);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ===== باز کردن مودال نظر =====
  const handleOpenReviewModal = (session) => {
    setSelectedSession(session);
    setRating(0);
    setHoverRating(0);
    setComment("");
    setTextConsent(false);
    setShowReviewModal(true);
  };

  // ===== بستن مودال نظر =====
  const handleCloseReviewModal = () => {
    setShowReviewModal(false);
    setSelectedSession(null);
    setRating(0);
    setHoverRating(0);
    setComment("");
    setTextConsent(false);
  };

  // ===== ثبت نظر =====
  const handleSubmitReview = async () => {
    if (!rating) {
      notify("لطفاً امتیاز خود را انتخاب کنید.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (await setAppointments((prev) =>
        prev.map((item) =>
          item.id === selectedSession.id
            ? {
                ...item,
                hasReview: true,
                review: {
                  id: Date.now(),
                  rating: rating,
                  comment: comment.trim() || "",
                  ...(comment.trim() && textConsent && {textConsentVersion:1}),
                  date: toPersianDigits(moment.utc(clinicWallTime()).format("jYYYY/jMM/jDD")),
                  doctorId: item.doctorId,
                  doctorName: item.doctor,
                  isApproved: false,
                },
              }
            : item,
        ),
      ) === false) return;

      notify("نظر شما ثبت شد.");
      handleCloseReviewModal();
    } finally {
      setIsSubmitting(false);
    }
  };

  const [, setClockTick] = useState(0);
  const now = moment.utc(clinicWallTime());

  const upcomingSessions = appointments
    .filter((appointment) => getDisplayStatus(appointment, now) === "confirmed")
    .map((session) => ({ session, start: getAppointmentMoment(session) }))
    .filter(({ session, start }) => {
      if (!start.isValid()) return true;

      const end = start.clone().add((session.duration || 1) * 60, "minutes");
      return now.isBefore(end);
    })
    .sort((a, b) => {
      const aTime = a.start.isValid() ? a.start.valueOf() : Infinity;
      const bTime = b.start.isValid() ? b.start.valueOf() : Infinity;
      return aTime === bTime ? 0 : aTime - bTime;
    });

  const pastSessions = appointments
    .filter((appointment) => appointment.status === "completed")
    .map((session) => ({ session, start: getAppointmentMoment(session) }))
    .sort((a, b) => {
      const aTime = a.start.isValid() ? a.start.valueOf() : -Infinity;
      const bTime = b.start.isValid() ? b.start.valueOf() : -Infinity;
      return aTime === bTime ? 0 : bTime - aTime;
    });

  const next = upcomingSessions.find(({ start }) => start.isValid());
  const nextSession = next?.session;
  const isNextOngoing = nextSession ? isSessionOngoing(nextSession, now) : false;
  const meetingLink = nextSession?.meetingLink;
  const canJoin = isNextOngoing && /^https?:\/\/[^\s]+$/i.test(meetingLink ?? "");
  const hasNextSession = Boolean(nextSession);

  useEffect(() => {
    if (!hasNextSession) return;

    const interval = setInterval(() => setClockTick((tick) => tick + 1), 1000);
    return () => clearInterval(interval);
  }, [hasNextSession]);

  const secondsUntilStart = next
    ? Math.max(0, Math.ceil(next.start.diff(now) / 1000))
    : 0;
  const timeLeft = {
    days: Math.floor(secondsUntilStart / 86400),
    hours: Math.floor((secondsUntilStart % 86400) / 3600),
    minutes: Math.floor((secondsUntilStart % 3600) / 60),
    seconds: secondsUntilStart % 60,
  };

  const canCancelSession = (appointment) => canCancelAppointment(appointment, "patient");

  // ===== باز کردن مودال لغو =====
  const handleCancelSession = (appointment) => {
    setSelectedAppointmentId(appointment.id);
    setCancelReason("");
    setShowCancelModal(true);
  };

  // ===== تأیید لغو =====
  const confirmCancelSession = async () => {
    const selectedAppointment = appointments.find(
      (item) => item.id === selectedAppointmentId,
    );

    if (
      !selectedAppointment ||
      !canCancelSession(selectedAppointment)
    ) {
      setShowCancelModal(false);
      setSelectedAppointmentId(null);
      setCancelReason("");
      notify("لغو این جلسه دیگر امکان‌پذیر نیست. زمان و وضعیت نوبت را بررسی کنید.");
      return;
    }

    if (!await changeAppointmentStatus(
      selectedAppointmentId, "confirmed", "cancelled", cancelReason.trim() || null,
    )) return;

    setShowCancelModal(false);
    setSelectedAppointmentId(null);
    setCancelReason("");
    notify("جلسه با موفقیت لغو شد.");
  };

  // ============================================
  // رندر
  // ============================================
  return (
    <div className={styles.pageContent}>
      {/* هدر بخش */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>جلسات آنلاین</h2>
          <p>مدیریت و شرکت در جلسات مجازی</p>
        </div>
      </div>

      <FilterTabs label="زمان جلسات" value={activeTab} onChange={setActiveTab} options={[
        { id: "upcoming", label: "جلسات پیش‌رو", count: upcomingSessions.length },
        { id: "past", label: "تاریخچه جلسات", count: pastSessions.length },
      ]} />

      {/* لیست جلسات */}
      <div className={styles.sessionsList}>
        {/* ===== جلسه بعدی - کارت ویژه ===== */}
        {activeTab === "upcoming" && nextSession && (
          <div
            className={`${styles.nextSessionBanner} ${
              isNextOngoing ? styles.nextSessionOngoing : ""
            }`}
          >
            <div className={styles.nextSessionContent}>
              <span className={styles.nextSessionLabel}>
                {isNextOngoing ? "در حال برگزاری" : "جلسه بعدی شما"}
              </span>
              <h3>{nextSession.type}</h3>
              <p>با {nextSession.doctor}</p>
              <div className={styles.nextSessionTime}>
                <span>{nextSession.date}</span>
                <span>•</span>
                <bdi dir="ltr">{nextSession.time || nextSession.startTime}</bdi>
              </div>
            </div>

            <div className={styles.nextSessionTimerEnterContainer}>
              <DeviceCheck key={nextSession.id} userId={userId} appointmentId={nextSession.id}
                ongoing={isNextOngoing} ready={canJoin} refresh={refreshVisits}/>
              {canJoin ? (
                <a
                  href={meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.btnNextSession} ${styles.btnNextSessionOngoing}`}
                >
                  ورود به جلسه
                  <span>←</span>
                </a>
              ) : (
                <button
                  className={styles.btnNextSessionDisabled}
                  disabled
                  title={isNextOngoing
                    ? "لینک جلسه هنوز ثبت نشده است"
                    : "در زمان برگزاری جلسه فعال می‌شود"}
                >
                  ورود به جلسه
                  <span>←</span>
                </button>
              )}

              {!isNextOngoing && (
                <div className={styles.nextSessionTimer}>
                  <span className={styles.timerLabel}>تا شروع جلسه</span>
                  <div className={styles.timerDigits}>
                    <span className={styles.timerDigit}>
                      {toPersianDigits(String(timeLeft.seconds).padStart(2, "0"))}
                      <span className={styles.timerUnit}>ثانیه</span>
                    </span>
                    <span className={styles.timerSeparator}>:</span>
                    <span className={styles.timerDigit}>
                      {toPersianDigits(String(timeLeft.minutes).padStart(2, "0"))}
                      <span className={styles.timerUnit}>دقیقه</span>
                    </span>
                    <span className={styles.timerSeparator}>:</span>
                    <span className={styles.timerDigit}>
                      {toPersianDigits(String(timeLeft.hours).padStart(2, "0"))}
                      <span className={styles.timerUnit}>ساعت</span>
                    </span>
                    <span className={styles.timerSeparator}>:</span>
                    <span className={styles.timerDigit}>
                      {toPersianDigits(String(timeLeft.days).padStart(2, "0"))}
                      <span className={styles.timerUnit}>روز</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== لیست جلسات پیش‌رو ===== */}
        {activeTab === "upcoming" &&
          (upcomingSessions.length > 0 ? (
            upcomingSessions.map(({ session, start }) => {
              // جلسه بعدی رو توی کارت ویژه نشون دادیم، اینجا رد کن
              if (nextSession && session.id === nextSession.id) return null;

              const hasValidTime = start.isValid();
              const canCancel = canCancelSession(session);
              const isDisabled = !hasValidTime || now.isBefore(start);

              return (
                <div key={session.id} className={styles.sessionCard}>
                  {/* هدر کارت */}
                  <div className={styles.sessionCardHeader}>
                    <div className={styles.sessionDoctor}>
                      <div>
                        <h4>{session.doctor}</h4>
                        <span className={styles.sessionType}>
                          {session.type}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`${styles.sessionStatus} ${styles.sessionUpcoming}`}
                    >
                      <span className={styles.statusDot}></span>
                      تأیید شده
                    </span>
                  </div>

                  {/* جزئیات */}
                  <div className={styles.sessionDetails}>
                    <div className={styles.sessionMeta}>
                      <div className={styles.metaGroup}>
                        <span>{hasValidTime ? session.date : "تاریخ نامشخص"}</span>
                      </div>
                      <span>•</span>
                      <div className={styles.metaGroup}>
                        <span>
                          {hasValidTime
                            ? <bdi dir="ltr">{session.time || session.startTime}</bdi>
                            : "ساعت نامشخص"}
                        </span>
                      </div>
                      <span>•</span>
                      <div className={styles.metaGroup}>
                        <span>جلسه آنلاین</span>
                      </div>
                    </div>
                  </div>

                  {/* دکمه‌های اکشن */}
                  <div className={styles.sessionActions}>
                    {canCancel ? (
                      <button
                        className={styles.btnCancelSession}
                        onClick={() => handleCancelSession(session)}
                      >
                        لغو نوبت
                      </button>
                    ) : isDisabled ? (
                      <button className={styles.btnCancelDisabled} disabled>
                        {hasValidTime
                          ? "لغو غیرفعال (۲۴ ساعت یا کمتر)"
                          : "لغو غیرفعال (زمان جلسه نامشخص است)"}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          ) : (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>🎥</span>
              <h3>هیچ جلسه پیش‌رویی ندارید</h3>
              <p>برای رزرو جلسه، به بخش «نوبت‌های من» بروید.</p>
            </div>
          ))}

        {/* ===== لیست تاریخچه جلسات ===== */}
        {activeTab === "past" &&
          (pastSessions.length > 0 ? (
            pastSessions.map(({ session, start }) => (
              <div key={session.id} className={styles.sessionCard}>
                {/* هدر کارت */}
                <div className={styles.sessionCardHeader}>
                  <div className={styles.sessionDoctor}>
                    <div>
                      <h4>{session.doctor}</h4>
                      <span className={styles.sessionType}>{session.type}</span>
                    </div>
                  </div>
                  <span
                    className={`${styles.sessionStatus} ${styles.sessionCompleted}`}
                  >
                    <span className={styles.statusDot}></span>
                    انجام شده
                  </span>
                </div>

                {/* جزئیات */}
                <div className={styles.sessionDetails}>
                  <div className={styles.sessionMeta}>
                    <div className={styles.metaGroup}>
                      <span>{start.isValid() ? session.date : "تاریخ نامشخص"}</span>
                    </div>
                    <span>•</span>
                    <div className={styles.metaGroup}>
                      <span>
                        {start.isValid()
                          ? <bdi dir="ltr">{session.time || session.startTime}</bdi>
                          : "ساعت نامشخص"}
                      </span>
                    </div>
                    <span>•</span>
                    <div className={styles.metaGroup}>
                      <span>جلسه آنلاین</span>
                    </div>
                  </div>
                </div>

                {/* دکمه‌های اکشن */}
                <div className={styles.sessionActions}>
                  <span>ضبط جلسه در دسترس نیست.</span>

                  {/* ===== دکمه ثبت نظر ===== */}
                  {session.hasReview ? (
                    <span className={styles.reviewSubmitted}>
                      {{ PENDING: "نظر شما در انتظار بررسی است.", APPROVED: "نظر شما تأیید شد.",
                        REJECTED: "نظر شما تأیید نشد." }[session.reviewStatus] || "امتیاز شما ثبت شد."}
                    </span>
                  ) : (
                    <button
                      className={styles.btnReview}
                      onClick={() => handleOpenReviewModal(session)}
                    >
                      ثبت نظر
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>🎥</span>
              <h3>هنوز جلسه برگزار شده‌ای وجود ندارد</h3>
              <p>جلسات انجام شده شما در اینجا نمایش داده می‌شوند.</p>
            </div>
          ))}
      </div>

      {/* ===== مودال لغو ===== */}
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
                آیا از لغو این جلسه اطمینان دارید؟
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
                onClick={confirmCancelSession}
              >
                تأیید لغو
              </button>
            </div>
          </div>
        </DialogOverlay>
      )}

      {/* ===== مودال ثبت نظر ===== */}
      {showReviewModal && selectedSession && (
        <DialogOverlay label="ثبت نظر" className={styles.modalOverlay}>
          <div className={styles.reviewModal}>
            {/* هدر */}
            <div className={styles.modalHeader}>
              <h3>ثبت نظر</h3>
              <button
                className={styles.modalClose}
                onClick={handleCloseReviewModal}
              >
                ✕
              </button>
            </div>

            {/* محتوا */}
            <div className={styles.reviewModalBody}>
              {/* اطلاعات جلسه */}
              <div className={styles.reviewSessionInfo}>
                <span className={styles.reviewSessionIcon}>🧑‍⚕️</span>
                <div>
                  <h4>{selectedSession.doctor}</h4>
                  {/* <p>{selectedSession.type}</p> */}
                  <p className={styles.reviewSessionDate}>
                    {selectedSession.date}
                  </p>
                </div>
              </div>

              {/* سوال */}
              <p className={styles.reviewQuestion}>
                تجربه‌ات از این جلسه چطور بود؟
              </p>

              {/* ستاره‌ها */}
              <div className={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`${styles.starBtn} ${
                      star <= (hoverRating || rating) ? styles.starActive : ""
                    }`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`${star} ستاره`}
                  >
                    ★
                  </button>
                ))}
          
              </div>

              {/* کامنت */}
              <div className={styles.reviewInputGroup}>
                <label className={styles.reviewLabel}>
                  نظرت رو بنویس{" "}
                  <span className={styles.optionalTag}>(اختیاری)</span>
                </label>
                <textarea
                  className={styles.reviewTextarea}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows="4"
                  maxLength="500"
                />
                <span className={styles.charCount}>
                  {toPersianDigits(comment.length)} / ۵۰۰
                </span>
              </div>

              {/* یادداشت */}
              <p className={styles.reviewNote}>
                متن نظر اختیاری است. اطلاعات هویتی و درمانی را ننویسید.
                {comment.trim()&&<label><input type="checkbox" checked={textConsent} onChange={e=>setTextConsent(e.target.checked)}/> با ارسال متن برای بررسی موافقم. متن فعلاً عمومی نمی‌شود.</label>}
              </p>
            </div>

            {/* دکمه‌ها */}
            <div className={styles.modalFooter}>
              <button
                className={styles.btnCancelModalSecondary}
                onClick={handleCloseReviewModal}
                disabled={isSubmitting}
              >
                انصراف
              </button>
              <button
                className={styles.btnSubmitReview}
                onClick={handleSubmitReview}
                disabled={isSubmitting || !rating || (!!comment.trim()&&!textConsent)}
              >
                {isSubmitting ? (
                  <>
                    <span className={styles.spinner}></span>
                    در حال ارسال...
                  </>
                ) : (
                  <>
                    <span>ثبت نظر</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </DialogOverlay>
      )}
    </div>
  );
}

SessionsManagement.propTypes = {
  userId: PropTypes.number, refreshVisits: PropTypes.func,
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  setAppointments: PropTypes.func.isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  getAppointmentMoment: PropTypes.func.isRequired,
  isSessionOngoing: PropTypes.func.isRequired,
  toPersianDigits: PropTypes.func.isRequired, changeAppointmentStatus: PropTypes.func.isRequired };

export default SessionsManagement;
