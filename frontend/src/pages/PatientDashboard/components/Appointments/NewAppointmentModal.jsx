import {useAvailability} from "./useAvailability";
import { CancellationPolicy } from "../../../../components/Dashboard/VisitOptions";
import { notify } from "../../../../components/notify";
import { demo } from "../../../../services/auth.service";
import PropTypes from "prop-types";
import { bookingSlotShape, doctorShape } from "../../../../demo/propTypes";
import { slotsForClinician } from "../../../../demo/bookingAvailability";
import {PanelPages} from "../../../../services/panelPages";
import { useState, useEffect, useRef, useContext } from "react";
import styles from "./Appointments.module.css";
import {clinicWallTime} from "../../../../demo/appointmentLifecycle";
import moment from "moment-jalaali";
export default function NewAppointmentModal({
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

  const pages=useContext(PanelPages);
  const [loadingMore,setLoadingMore]=useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    dialog.current?.querySelector("button")?.focus();
    return () => opener?.focus();
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState(1); // 1: انتخاب روانشناس | 2: انتخاب زمان | 3: تأیید
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTimes, setSelectedTimes] = useState([]);
  const appointmentType = "individual";
  const [weekOffset, setWeekOffset] = useState(0); // ← جدید (0 = این هفته، 1 = هفته بعد، ...)

  const {slots,stale,refresh}=useAvailability(loadBookingSlots,step>1?selectedDoctor?.id:null,weekOffset);
  const refreshing=step>1&&!slots;
  const busySlots=demo?slotsForClinician(slots??bookingSlots,selectedDoctor?.id):[];
  const openTimes=day=>slots?.availability?.find(d=>d.weekday===day)?.times??[];
  const unavailable=time=>demo?isTimeAlreadyBooked(busySlots,selectedDate,time,weekOffset):
    !openTimes(selectedDate).some(t=>toPersianDigits(t)===toPersianDigits(time));
  const currentDoctor = doctors.find(row => row.id === selectedDoctor?.id);
  const serviceChanged = selectedDoctor && (!currentDoctor ||
    (!demo && slots && ["pricePerHour","maxSessionHours","breakHours"].some(k=>slots[k]!==selectedDoctor[k])) ||
    currentDoctor.pricePerHour !== selectedDoctor.pricePerHour ||
    currentDoctor.maxSessionHours !== selectedDoctor.maxSessionHours ||
    currentDoctor.breakHours !== selectedDoctor.breakHours ||
    currentDoctor.availableDays.join() !== selectedDoctor.availableDays.join() ||
    currentDoctor.availableTimes.join() !== selectedDoctor.availableTimes.join());
  const selectedUnavailable = selectedTimes.some(unavailable);

  const days=demo?selectedDoctor?.availableDays:slots?.availability.map(d=>d.weekday);
  const times=demo?selectedDoctor?.availableTimes:openTimes(selectedDate).map(toPersianDigits);
  const sortedAvailableDays = [...(days || [])].sort(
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
                      {!demo&&<span className={styles.dayTag}>مشاهدهٔ وقت‌های آزاد در گام بعد</span>}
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
              {pages?.data.doctorCursor&&<button type="button" className={styles.btnNext} disabled={loadingMore} onClick={async()=>{
                setLoadingMore(true);
                try{await pages.load({section:"doctors",before:pages.data.doctorCursor});}
                catch{notify("دریافت فهرست ممکن نشد. دوباره تلاش کنید.");}
                finally{setLoadingMore(false);}
              }}>{loadingMore?"در حال دریافت…":"نمایش متخصصان بیشتر"}</button>}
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
                  const closed = !demo?!openTimes(day).length:busySlots.some(slot => slot.status === "closed" &&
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
                  {times?.map((time) => {
                    const isPast = !isTimeSelectable(
                      time,
                      selectedDate,
                      weekOffset,
                    );
                    const isBooked = unavailable(time);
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
        {stale?<p role="alert">دریافت زمان‌ها انجام نشد. <button type="button" onClick={refresh}>تلاش دوباره</button></p>:
          refreshing?<p role="status">در حال بررسی وقت‌های آزاد…</p>:
          !demo&&step===2&&!slots?.availability.length?<p role="status">این هفته وقت آزادی وجود ندارد. هفتهٔ دیگری را انتخاب کنید.</p>:null}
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
                  createdAt: toPersianDigits(moment.utc(clinicWallTime()).format("jYYYY/jMM/jDD")),
                  price: finalPrice,
                  duration: selectedTimes.length,
                };

                setSubmitting(true);
                try {
                  if (await onSuccess(newAppointment) === false) {
                    refresh();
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
