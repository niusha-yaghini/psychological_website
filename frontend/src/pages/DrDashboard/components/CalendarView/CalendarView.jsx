import {useReport} from "../../../../components/Dashboard/useReport";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import DialogOverlay from "../../../../components/DialogOverlay";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { appointmentShape } from "../../../../demo/propTypes";
import PropTypes from "prop-types";
import { useLayoutEffect, useRef, useState, useMemo } from "react";
import styles from "./CalendarView.module.css";

// ============================================
// COMPONENT: Calendar View (Weekly)
// ============================================
const emptyWeek=[];
function CalendarView({
  onAppointments,
  appointments,
  moment,
  toEnglishDigits,
  toPersianDigits,
  getDisplayStatus,
  getDisplayStatusInfo,
}) {
  // ===== State ها =====
  const [weekOffset, setWeekOffset] = useState(0); // 0 = این هفته
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const calendar = useRef(null);

  // ===== ساعت‌های تقویم (۸:۰۰ تا ۲۱:۳۰) =====
  const CALENDAR_HOURS = useMemo(() => {
    const hours = [];
    for (let h = 8; h <= 21; h++) {
      hours.push(`${String(h).padStart(2, "0")}:۰۰`);
      hours.push(`${String(h).padStart(2, "0")}:۳۰`);
    }
    return hours;
  }, []);

  // ===== روزهای هفته =====
  const todayJalali = moment.utc(clinicWallTime()).format("jYYYY/jMM/jDD");
  const weekDays = useMemo(() => {
    const [y, m, d] = toEnglishDigits(todayJalali).split("/").map(Number);

    const todayDate = moment.utc(`${y}/${m}/${d}`, "jYYYY/jMM/jDD");

    // ===== تبدیل روز هفته میلادی به ترتیب ایرانی =====
    const gregorianDayOfWeek = todayDate.day();
    const persianDayOfWeek =
      gregorianDayOfWeek === 6 ? 0 : gregorianDayOfWeek + 1;

    // ===== پیدا کردن شنبه این هفته =====
    const saturday = todayDate.clone().subtract(persianDayOfWeek, "days");

    // ===== اعمال weekOffset =====
    const targetSaturday = saturday.clone().add(weekOffset, "weeks");

    // ===== ساخت ۷ روز =====
    const days = [];
    const dayNames = [
      "شنبه",
      "یکشنبه",
      "دوشنبه",
      "سه‌شنبه",
      "چهارشنبه",
      "پنجشنبه",
      "جمعه",
    ];

    for (let i = 0; i < 7; i++) {
      const date = targetSaturday.clone().add(i, "days");
      days.push({
        dayName: dayNames[i],
        date: date.format("jYYYY/jMM/jDD"), // ← انگلیسی
        datePersian: toPersianDigits(date.format("jYYYY/jMM/jDD")), // ← جدید: فارسی
        dayOfMonth: toPersianDigits(date.format("jDD")),
        month: toPersianDigits(date.format("jMM")),
        dateObject: date,
        isToday: date.isSame(todayDate, "day"),
      });
    }

    return days;
  }, [weekOffset, moment, toEnglishDigits, toPersianDigits, todayJalali]);

  useLayoutEffect(() => {
    const grid = calendar.current;
    const today = grid.querySelector('[aria-current="date"]');
    grid.scrollLeft = 0;
    if (!today || grid.scrollWidth <= grid.clientWidth) return;
    const cell = today.getBoundingClientRect();
    grid.scrollLeft = cell.left + cell.width / 2 - grid.getBoundingClientRect().left - grid.clientWidth / 2;
  }, [weekDays]);

  // ===== بازه‌ی نمایش هفته =====
  const weekRangeLabel = useMemo(() => {
    if (weekDays.length === 0) return "";
    const first = weekDays[0];
    const last = weekDays[6];
    return `${first.dayOfMonth} ${first.dateObject.format("jMMMM")} تا ${last.dayOfMonth} ${last.dateObject.format("jMMMM")} ${first.dateObject.format("jYYYY")}`;
  }, [weekDays]);

  const report=useReport({section:"calendar",from:weekDays[0].dateObject.toISOString().slice(0,10)});
  const visible=report?report.items??emptyWeek:appointments;
  const appointmentsByDay = useMemo(() => {
    const map = {};

    weekDays.forEach((day) => {
      map[day.datePersian] = visible.filter(
        (a) => toPersianDigits(a.date) === day.datePersian,
      );
    });

    return map;
  }, [visible, weekDays, toPersianDigits]);

  // ===== گرفتن رنگ بر اساس وضعیت =====
  const getStatusColorClass = (appointment) => {
    const displayStatus = getDisplayStatus(appointment);

    if (["cancelled", "legacy-no-show", "legacy-pending"].includes(displayStatus)) {
      return styles.calendarCellCancelled;
    }
    if (displayStatus === "completed") {
      return styles.calendarCellCompleted;
    }
    if (["awaiting-confirmation", "no-show"].includes(displayStatus)) {
      return styles.calendarCellPending;
    }
    // confirmed یا ongoing یا awaiting-confirmation
    return styles.calendarCellConfirmed;
  };

  // ===== محاسبه‌ی position جلسه در ستون روز =====
  const getEventPosition = (appointment) => {
    const CALENDAR_START_HOUR = 8; // ۸:۰۰ صبح
    const SLOT_HEIGHT = 30; // هر ۳۰ دقیقه = 30px

    // ===== گرفتن ساعت شروع و پایان =====
    const startTime = toEnglishDigits(
      appointment.startTime || appointment.time.split(" - ")[0],
    );
    const endTime = toEnglishDigits(
      appointment.endTime || appointment.time.split(" - ")[1],
    );

    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);

    if (isNaN(startH) || isNaN(endH)) return { top: null, height: 0 };

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const calendarStartMinutes = CALENDAR_START_HOUR * 60; // ۴۸۰

    // ===== اگه جلسه قبل از ۸ صبح باشه، از ۸ شروع کن =====
    const effectiveStart = Math.max(startMinutes, calendarStartMinutes);

    // ===== محاسبه‌ی top (نسبت به ۸:۰۰) =====
    const minutesFromStart = effectiveStart - calendarStartMinutes;
    const top = (minutesFromStart / 30) * SLOT_HEIGHT;

    // ===== محاسبه‌ی ارتفاع =====
    const durationMinutes = endMinutes - effectiveStart;
    const height = (durationMinutes / 30) * SLOT_HEIGHT - 2; // ← منهای ۲ برای gap

    return { top, height };
  };

  return (
    <div className={styles.pageContent}>
      {report?.loading&&<p role="status">در حال دریافت تقویم هفته…</p>}
      {report?.error&&<p role="alert">{report.error} <button type="button" onClick={report.retry}>تلاش دوباره</button></p>}
      {/* ===== هدر ===== */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>تقویم من</h2>
          <p>برای لغو یا ثبت نتیجه، به <button onClick={onAppointments}>نوبت‌ها</button> بروید.</p>
        </div>

        {/* ناوبری هفته */}
        <div className={styles.calendarNav}>
          <button
            className={styles.calendarNavBtn}
            onClick={() => setWeekOffset(weekOffset - 1)}
            aria-label="هفته قبل" title="هفته قبل"
          >
            <FiChevronRight />
          </button>

          <span className={styles.calendarWeekLabel}>{toPersianDigits(weekRangeLabel)}</span>

          <button
            className={styles.calendarNavBtn}
            onClick={() => setWeekOffset(weekOffset + 1)}
            aria-label="هفته بعد" title="هفته بعد"
          >
            <FiChevronLeft />
          </button>

          {weekOffset !== 0 && (
            <button
              className={styles.calendarTodayBtn}
              onClick={() => setWeekOffset(0)}
            >
              امروز
            </button>
          )}
        </div>
      </div>

      {/* ===== راهنمای رنگ‌ها ===== */}
      <div className={styles.calendarLegend}>
        <span className={styles.calendarLegendItem}>
          <span
            className={`${styles.legendDot} ${styles.legendConfirmed}`}
          ></span>
          تأیید شده
        </span>
        <span className={styles.calendarLegendItem}>
          <span
            className={`${styles.legendDot} ${styles.legendPending}`}
          ></span>
          در انتظار ثبت انجام
        </span>
        <span className={styles.calendarLegendItem}>
          <span
            className={`${styles.legendDot} ${styles.legendCompleted}`}
          ></span>
          برگزار شده
        </span>
        <span className={styles.calendarLegendItem}>
          <span
            className={`${styles.legendDot} ${styles.legendCancelled}`}
          ></span>
          لغو شده / برگزار نشده
        </span>
      </div>

      {/* ===== گرید تقویم ===== */}
      <p className={styles.scrollHint} id="calendar-scroll-hint">برای دیدن روزهای دیگر، تقویم را به چپ یا راست بکشید.</p>
      <div ref={calendar} className={styles.calendarWrapper} role="region" aria-label="تقویم هفتگی" aria-describedby="calendar-scroll-hint" tabIndex={0}>
        <div className={styles.calendarGrid}>
          {/* ===== ردیف هدر (روزها) ===== */}
          <div className={styles.calendarHeaderRow}>
            <div className={styles.calendarTimeHeader}></div>
            {weekDays.map((day) => (
              <div
                key={day.date}
                aria-current={day.isToday ? "date" : undefined}
                className={`${styles.calendarDayHeader} ${
                  day.isToday ? styles.calendarDayHeaderToday : ""
                }`}
              >
                <span className={styles.calendarDayName}>{day.dayName}</span>
                <span className={styles.calendarDayDate}>{day.dayOfMonth}</span>
              </div>
            ))}
          </div>

          {/* ===== بدنه‌ی تقویم ===== */}
          <div className={styles.calendarBody}>
            {/* ستون ساعت‌ها */}
            <div className={styles.calendarTimeColumn}>
              {CALENDAR_HOURS.map((hour) => (
                <div key={hour} className={styles.calendarTimeCell}>
                  {hour.endsWith(":۰۰") ? toPersianDigits(hour) : ""}
                </div>
              ))}
            </div>

            {/* ستون‌های روزها */}
            <div className={styles.calendarDaysColumns}>
              {weekDays.map((day) => (
                <div key={day.date} className={styles.calendarDayColumn}>
                  {/* لایه‌ی پس‌زمینه (۲۸ سلول خالی) */}
                  <div className={styles.calendarDayBg}>
                    {CALENDAR_HOURS.map((hour) => (
                      <div key={hour} className={styles.calendarBgCell} />
                    ))}
                  </div>

                  {/* لایه‌ی جلسات */}
                  <div className={styles.calendarDayEvents}>
                    {(appointmentsByDay[day.datePersian] || []).map(
                      (appointment) => {
                        const { top, height } = getEventPosition(appointment);
                        if (top === null) return null;

                        const colorClass = getStatusColorClass(appointment);

                        return (
                          <button
                            key={appointment.id}
                            className={`${styles.calendarEvent} ${colorClass}`}
                            style={{ top: `${top}px`, height: `${height}px` }}
                            onClick={() => setSelectedAppointment(appointment)}
                          >
                            <span className={styles.calendarEventPatient}>
                              {appointment.patient}
                            </span>
                            <span className={styles.calendarEventTime}>
                              {toPersianDigits(
                                appointment.startTime ||
                                  appointment.time.split(" - ")[0],
                              )}
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ===== مودال جزئیات جلسه ===== */}
      {selectedAppointment && (
        <CalendarAppointmentModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          toPersianDigits={toPersianDigits}
          getDisplayStatus={getDisplayStatus}
          getDisplayStatusInfo={getDisplayStatusInfo}
        />
      )}
    </div>
  );
}

// ============================================
// COMPONENT: Calendar Appointment Modal
// ============================================
function CalendarAppointmentModal({
  appointment,
  onClose,
  toPersianDigits,
  getDisplayStatus,
  getDisplayStatusInfo,
}) {
  const displayStatus = getDisplayStatus(appointment);
  const statusInfo = getDisplayStatusInfo(displayStatus);

  return (
    <DialogOverlay label="جزئیات جلسه" className={styles.modalOverlay} onClick={onClose}>
      <div
        className={styles.calendarAppointmentModal}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <h3>جزئیات جلسه</h3>
          <button className={styles.modalClose} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.calendarModalRow}>
            <span className={styles.calendarModalLabel}>بیمار:</span>
            <span className={styles.calendarModalValue}>
              {appointment.patient}
            </span>
          </div>

          <div className={styles.calendarModalRow}>
            <span className={styles.calendarModalLabel}>نوع جلسه:</span>
            <span className={styles.calendarModalValue}>
              {appointment.type}
            </span>
          </div>

          <div className={styles.calendarModalRow}>
            <span className={styles.calendarModalLabel}>تاریخ:</span>
            <span className={styles.calendarModalValue}>
              {appointment.date}
            </span>
          </div>

          <div className={styles.calendarModalRow}>
            <span className={styles.calendarModalLabel}>ساعت:</span>
            <span className={styles.calendarModalValue}>
              {toPersianDigits(
                appointment.startTime || appointment.time.split(" - ")[0],
              )}{" "}
              -{" "}
              {toPersianDigits(
                appointment.endTime || appointment.time.split(" - ")[1],
              )}
            </span>
          </div>

          <div className={styles.calendarModalRow}>
            <span className={styles.calendarModalLabel}>وضعیت:</span>
            <span
              className={`${styles.calendarModalStatus} ${
                displayStatus === "confirmed"
                  ? styles.statusConfirmed
                  : ["awaiting-confirmation", "no-show"].includes(displayStatus)
                    ? styles.statusPending
                    : displayStatus === "completed"
                      ? styles.statusCompleted
                      : styles.statusCancelled
              }`}
            >
              {statusInfo.label}
            </span>
          </div>

          {appointment.isOnline && (
            <div className={styles.calendarModalRow}>
              <span className={styles.calendarModalLabel}>نوع برگزاری:</span>
              <span className={styles.calendarModalValue}>جلسه آنلاین</span>
            </div>
          )}
        </div>

        <div className={styles.modalFooter}>
          <button className={styles.btnCancelModal} onClick={onClose}>
            بستن
          </button>
        </div>
      </div>
    </DialogOverlay>
  );
}

CalendarView.propTypes = {
  onAppointments: PropTypes.func.isRequired,
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  moment: PropTypes.func.isRequired,
  toEnglishDigits: PropTypes.func.isRequired,
  toPersianDigits: PropTypes.func.isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  getDisplayStatusInfo: PropTypes.func.isRequired,
};

CalendarAppointmentModal.propTypes = {
  appointment: appointmentShape.isRequired,
  onClose: PropTypes.func.isRequired,
  toPersianDigits: PropTypes.func.isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  getDisplayStatusInfo: PropTypes.func.isRequired,
};

export default CalendarView;
