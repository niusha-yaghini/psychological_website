import { FiArrowRight, FiFolder, FiSearch, FiUser } from "react-icons/fi";
import DialogOverlay from "../../../../components/DialogOverlay";
import { notify } from "../../../../components/notify";
import { patientShape, appointmentShape } from "../../../../demo/propTypes";
import PropTypes from "prop-types";
import { useState, useMemo, useEffect, useRef } from "react";

import styles from "./PatientsList.module.css";

import { visitAction } from "../../../../services/visits";
import { useDetail, useDraft, leaveDraft } from "../../../../components/Dashboard/navigation";

// ============================================
// COMPONENT: Patients List (Split View)
// ============================================
function PatientsList({
  patients,
  setPatients,
  appointments,
  setAppointments,
  moment,
  toPersianDigits,
  getAppointmentMoment,
  getDisplayStatus,
  getDisplayStatusInfo,
  userId,
}) {
  const [selectedPatientId, setSelectedPatientId] = useDetail();
  const returnButton = useRef(null);
  const patientButton = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("info"); // info | sessions | notes | general

  // ===== State های مودال یادداشت =====
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [selectedAppointmentForNote, setSelectedAppointmentForNote] =
    useState(null);

  // const [expandedAppointmentId, setExpandedAppointmentId] = useState(null);

  const [expandedAppointmentId, setExpandedAppointmentId] = useState(null);

  const [generalNotesInput, setGeneralNotesInput] = useState("");

  const [chart,setChart] = useState(null);
  const [error,setError] = useState("");
  const [retry,setRetry] = useState(0);
  const filteredPatients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return patients.filter((p) => {
      if (!query) return true;
      return p.name.toLowerCase().includes(query);
    });
  }, [patients, searchQuery]);

  // ===== بیمار انتخاب‌شده =====
  const selectedPatient = chart?.id === selectedPatientId ? chart : null;
  useEffect(() => {
    let live = true;
    setChart(null);
    setError("");
    setShowNoteModal(false);
    setActiveTab("info");
    if (selectedPatientId) {
      if (!userId) setError("مشاهدهٔ پرونده نیاز به ورود حرفه‌ای دارد.");
      else visitAction(userId,"chart",{patientId:selectedPatientId}).then(value=>{
        if (live) setChart(value);
      }).catch(e=>{ if(live) setError(e.message); });
    }
    return () => {live=false;};
  }, [selectedPatientId,userId,retry]);
  const dirty = Boolean(selectedPatient && generalNotesInput !== (selectedPatient.doctorNotes || ""));
  useDraft(dirty || (showNoteModal && noteInput !== (selectedAppointmentForNote?.sessionNotes?.summary || "")));

  // ===== نوبت‌های بیمار انتخاب‌شده =====
  const patientAppointments = useMemo(() => {
    if (!selectedPatient) return [];
    return appointments
      .filter((a) => a.patientId === selectedPatient.id)
      .sort((a, b) => {
        const momentA = getAppointmentMoment(a);
        const momentB = getAppointmentMoment(b);
        return momentB - momentA; // جدیدترین اول
      });
  }, [appointments, selectedPatient, getAppointmentMoment]);

  // ===== آمار بیمار =====
  const patientStats = useMemo(() => {
    if (!selectedPatient) {
      return { total: 0, completed: 0, cancelled: 0, noShow: 0 };
    }

    const completed = patientAppointments.filter(
      (a) => getDisplayStatus(a) === "completed",
    ).length;

    const cancelled = patientAppointments.filter(
      (a) => getDisplayStatus(a) === "cancelled",
    ).length;

    const noShow = patientAppointments.filter(
      (a) => getDisplayStatus(a) === "legacy-no-show",
    ).length;

    return {
      total: patientAppointments.length,
      completed,
      cancelled,
      noShow,
    };
    // }, [patientAppointments]);
  }, [patientAppointments, getDisplayStatus, selectedPatient]);

  // ===== یادداشت‌های بیمار (از جلسات) =====
  const patientSessionNotes = useMemo(() => {
    return patientAppointments.filter((a) => a.sessionNotes?.summary);
  }, [patientAppointments]);

  // ==========================================
  // توابع
  // ==========================================
  const handleSelectPatient = (patientId, trigger) => {
    patientButton.current = trigger;
    if (!setSelectedPatientId(patientId)) return;
    setActiveTab("info");
    setExpandedAppointmentId(null);
  };

  // ===== بستن پرونده (موبایل) =====
  const handleCloseRecord = () => {
    setSelectedPatientId(null);
  };

  useEffect(() => {
    if (returnButton.current?.getClientRects().length) {
      window.scrollTo({ top: 0, behavior: "instant" });
      returnButton.current.focus({ preventScroll: true });
    } else if (!selectedPatientId) {
      patientButton.current?.focus();
    }
  }, [selectedPatientId]);

  // ===== باز کردن مودال یادداشت =====
  const handleOpenNoteModal = (appointment) => {
    setSelectedAppointmentForNote(appointment);
    setNoteInput(appointment.sessionNotes?.summary || "");
    setShowNoteModal(true);
  };

  // ===== ذخیره یادداشت =====
  const handleSaveNote = async () => {
    if (!noteInput.trim()) {
      notify("لطفاً متن یادداشت را وارد کنید.");
      return;
    }

    if (await setAppointments((prev) =>
      prev.map((item) =>
        item.id === selectedAppointmentForNote.id
          ? {
              ...item,
              sessionNotes: {
                version:selectedAppointmentForNote.sessionNotes?.version ?? 0,
                summary: noteInput.trim(),
                createdAt:
                  item.sessionNotes?.createdAt ||
                  toPersianDigits(moment().format("jYYYY/jMM/jDD")),
                updatedAt: toPersianDigits(moment().format("jYYYY/jMM/jDD")),
              },
            }
          : item,
      ),
    ) === false) return;

    setShowNoteModal(false);
    setNoteInput("");
    setSelectedAppointmentForNote(null);
    notify("یادداشت با موفقیت ذخیره شد.");
  };

  // ===== ذخیره توضیحات کلی =====
  const handleSaveGeneralNotes = async () => {
    if (!selectedPatient) return;

    if (await setPatients((prev) =>
      prev.map((p) =>
        p.id === selectedPatient.id
          ? {
              ...p,
              version:selectedPatient.version,
              doctorNotes: generalNotesInput.trim(),
              doctorNotesUpdatedAt: toPersianDigits(
                moment().format("jYYYY/jMM/jDD"),
              ),
            }
          : p,
      ),
    ) === false) return;

    setChart({...selectedPatient,version:selectedPatient.version+1,doctorNotes:generalNotesInput.trim(),
      doctorNotesUpdatedAt:toPersianDigits(moment().format("jYYYY/jMM/jDD"))});
    notify("توضیحات با موفقیت ذخیره شد.");
  };

  // ===== وقتی بیمار عوض میشه، مقدار textarea رو ست کن =====
  useEffect(() => {
    if (selectedPatient) {
      setGeneralNotesInput(selectedPatient.doctorNotes || "");
    } else {
      setGeneralNotesInput("");
    }
  }, [selectedPatient]);

  const tabs = [
    { id: "info", label: "اطلاعات فردی" },
    { id: "medications", label: "تاریخچه دارویی" },
    { id: "sessions", label: "تاریخچه جلسات" },
    { id: "notes", label: "یادداشت‌ها و تمارین" },
    { id: "general", label: "توضیحات کلی" },
    { id: "history", label: "تاریخچه تغییرات" },
  ];

  // ==========================================
  // رندر
  // ==========================================
  return (
    <div className={styles.pageContent}>
      {/* ===== هدر ===== */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>بیماران من</h2>
          {!selectedPatient && <p>برای دیدن پرونده، نام بیمار را انتخاب کنید.</p>}
        </div>
      </div>

      {/* ===== Split Layout ===== */}
      <div className={styles.patientsLayout}>
        <div
          className={`${styles.patientSidebar} ${
            selectedPatient ? styles.sidebarHiddenMobile : ""
          }`}
        >
          {/* جستجو */}
          <div className={styles.patientSearchBox}>
            <FiSearch />
            <input
              type="text"
              aria-label="جستجو در بیماران"
              className={styles.patientSearchInput}
              placeholder="جستجو با نام مراجع"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className={styles.patientSearchClear}
                onClick={() => setSearchQuery("")}
                title="پاک کردن"
              >
                ✕
              </button>
            )}
          </div>

          {/* تعداد بیماران */}
          <div className={styles.patientCount}>
            {toPersianDigits(filteredPatients.length)} بیمار
          </div>

          {/* لیست بیماران */}
          <div className={styles.patientList}>
            {filteredPatients.length > 0 ? (
              filteredPatients.map((patient) => {
                const isSelected = selectedPatientId === patient.id;

                // ===== تعداد جلسات این بیمار =====
                const patientSessionsCount = appointments.filter(
                  (a) => a.patientId === patient.id,
                ).length;

                return (
                  <button
                    key={patient.id}
                    className={`${styles.patientListItem} ${
                      isSelected ? styles.patientListItemActive : ""
                    }`}
                    aria-pressed={isSelected}
                    onClick={event => handleSelectPatient(patient.id, event.currentTarget)}
                  >
                    <div className={styles.patientListAvatar}><FiUser /></div>
                    <div className={styles.patientListInfo}>
                      <span className={styles.patientListName}>
                        {patient.name}
                      </span>
                      <span className={styles.patientListMeta}>
                        {toPersianDigits(patientSessionsCount)} جلسه
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className={styles.patientListEmpty}>
                <p>بیماری یافت نشد</p>
              </div>
            )}
          </div>
        </div>

        {/* ===== Patient Record - پنل راست ===== */}
        {selectedPatientId && !selectedPatient ? <div className={styles.patientRecordPanel} role="status">
          <p>{error || "در حال دریافت پرونده…"}</p>
          {error && <button onClick={()=>setRetry(retry+1)}>تلاش دوباره</button>}
          <button onClick={handleCloseRecord}>بازگشت به فهرست</button>
        </div> : selectedPatient ? (
          <div className={styles.patientRecordPanel}>
            <div className={styles.patientRecordHeader}>
              {/* دکمه بستن (فقط موبایل) */}
              <button
                className={styles.patientRecordCloseBtn}
                ref={returnButton}
                onClick={handleCloseRecord}
                aria-label="بازگشت به لیست"
              >
                <FiArrowRight />
              </button>

              <div className={styles.patientRecordAvatar}><FiUser /></div>

              <div className={styles.patientRecordHeaderInfo}>
                <h3>{selectedPatient.name}</h3>
                <div className={styles.patientRecordMeta}>
                  {selectedPatient.phone && <span><bdi dir="ltr">{toPersianDigits(selectedPatient.phone)}</bdi> · </span>}
                  <span>{toPersianDigits(patientStats.total)} جلسه</span>
                </div>
              </div>
            </div>

            {/* تب‌ها */}
            <div className={styles.patientRecordTabs}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`${styles.patientRecordTab} ${
                    activeTab === tab.id ? styles.patientRecordTabActive : ""
                  }`}
                  aria-pressed={activeTab === tab.id}
                  onClick={() => {if (dirty && !leaveDraft()) return; setActiveTab(tab.id);}}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* محتوای تب */}
            <div key={selectedPatient.id + activeTab} className={styles.patientRecordContent}>
              {/* ===== تب 1: اطلاعات فردی ===== */}
              {activeTab === "info" && (
                <div className={styles.patientInfoTab}>
                  <div className={styles.infoGrid}>
                    <div className={styles.infoItem}>
                      <label>نام کامل</label>
                      <p>{selectedPatient.name}</p>
                    </div>
                    <div className={styles.infoItem}>
                      <label>جنسیت</label>
                      <p>
                        {selectedPatient.gender === "male" ? "آقا" : selectedPatient.gender === "female" ? "خانم" : "—"}
                      </p>
                    </div>
                    <div className={styles.infoItem}>
                      <label>شماره تماس</label>
                      <p>{selectedPatient.phone ? toPersianDigits(selectedPatient.phone) : "—"}</p>
                    </div>
                    <div className={styles.infoItem}>
                      <label>ایمیل</label>
                      <p>{selectedPatient.email || "—"}</p>
                    </div>
                    <div className={styles.infoItem}>
                      <label>تاریخ تولد</label>
                      <p>{selectedPatient.birthDate || "—"}</p>
                    </div>
                    <div className={styles.infoItem}>
                      <label>تاریخ عضویت</label>
                      <p>{selectedPatient.joinDate || "—"}</p>
                    </div>
                    <div className={styles.infoItemFull}>
                      <label>آدرس</label>
                      <p>{selectedPatient.address || "—"}</p>
                    </div>
                  </div>

                  {/* تماس اضطراری */}
                  <div className={styles.emergencySection}>
                    <h4>تماس اضطراری</h4>
                    <div className={styles.emergencyGrid}>
                      <div className={styles.infoItem}>
                        <label>شماره تماس</label>
                        <p>{selectedPatient.emergencyContact || "—"}</p>
                      </div>
                      <div className={styles.infoItem}>
                        <label>نسبت</label>
                        <p>{selectedPatient.emergencyRelation || "—"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ===== تب 2: تاریخچه دارویی ===== */}
              {activeTab === "medications" && (
                <div className={styles.patientMedicationsTab}>
                  {selectedPatient.reportedMedications && <p style={{overflowWrap:"anywhere"}}><strong>گزارش مراجع، بدون تجویز</strong> · {selectedPatient.reportedMedications}</p>}
                  <p>سوابق قبلی، فقط برای مطالعه. ثبت یا تغییر دستور دارویی در این پنل فعال نیست.</p>
                  {selectedPatient.medications &&
                  selectedPatient.medications.length > 0 ? (
                    <>
                      {/* آمار */}
                      <div className={styles.medicationsStats}>
                        <div className={styles.medStatBox}>
                          <span className={styles.medStatNumber}>
                            {toPersianDigits(
                              selectedPatient.medications.length,
                            )}
                          </span>
                          <span className={styles.medStatLabel}>کل داروها</span>
                        </div>
                        <div
                          className={`${styles.medStatBox} ${styles.medStatActive}`}
                        >
                          <span className={styles.medStatNumber}>
                            {toPersianDigits(
                              selectedPatient.medications.filter(
                                (m) => m.status === "active",
                              ).length,
                            )}
                          </span>
                          <span className={styles.medStatLabel}>
                            در حال مصرف
                          </span>
                        </div>
                        <div
                          className={`${styles.medStatBox} ${styles.medStatStopped}`}
                        >
                          <span className={styles.medStatNumber}>
                            {toPersianDigits(
                              selectedPatient.medications.filter(
                                (m) => m.status === "stopped",
                              ).length,
                            )}
                          </span>
                          <span className={styles.medStatLabel}>قطع شده</span>
                        </div>
                      </div>


                      <div className={styles.medicationsList}>
                        {selectedPatient.medications.map((med) => (
                          <div
                            key={med.id}
                            className={`${styles.medicationCard} ${
                              med.status === "active"
                                ? styles.medicationActive
                                : med.status === "stopped"
                                  ? styles.medicationStopped
                                  : styles.medicationCompleted
                            }`}
                          >
                            <div className={styles.medicationHeader}>
                              <div className={styles.medicationName}>
                                {med.name}
                              </div>
                              <span
                                className={`${styles.medicationStatusBadge} ${
                                  med.status === "active"
                                    ? styles.statusMedActive
                                    : med.status === "stopped"
                                      ? styles.statusMedStopped
                                      : styles.statusMedCompleted
                                }`}
                              >
                                {med.status === "active" && "در حال مصرف"}
                                {med.status === "stopped" && "قطع شده"}
                                {med.status === "completed" && "تمام شده"}
                              </span>
                            </div>

                            <div className={styles.medicationGrid}>
                              <div className={styles.medicationItem}>
                                <label>دوز</label>
                                <p>{med.dosage}</p>
                              </div>
                              <div className={styles.medicationItem}>
                                <label>نحوه‌ی مصرف</label>
                                <p>{med.frequency}</p>
                              </div>
                              <div className={styles.medicationItem}>
                                <label>شروع</label>
                                <p>{med.startDate}</p>
                              </div>
                              <div className={styles.medicationItem}>
                                <label>پایان</label>
                                <p>{med.endDate || "در حال مصرف"}</p>
                              </div>
                              <div className={styles.medicationItemFull}>
                                <label>تجویزکننده</label>
                                <p>{med.prescribedBy}</p>
                              </div>

                              {med.notes && (
                                <div className={styles.medicationItemFull}>
                                  <label>توضیحات</label>
                                  <p>{med.notes}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className={styles.emptyState}>
                      <h3>هیچ دارویی ثبت نشده</h3>
                      <p>برای این بیمار هیچ دارویی در پرونده ثبت نشده است.</p>

                    </div>
                  )}
                </div>
              )}

              {/* ===== تب 3: تاریخچه جلسات ===== */}
              {activeTab === "sessions" && (
                <div className={styles.patientSessionsTab}>
                  {/* آمار */}
                  <div className={styles.patientStatsGrid}>
                    <div className={styles.patientStatBox}>
                      <span className={styles.patientStatNumber}>
                        {toPersianDigits(patientStats.total)}
                      </span>
                      <span className={styles.patientStatLabel}>کل جلسات</span>
                    </div>
                    <div
                      className={`${styles.patientStatBox} ${styles.patientStatSuccess}`}
                    >
                      <span className={styles.patientStatNumber}>
                        {toPersianDigits(patientStats.completed)}
                      </span>
                      <span className={styles.patientStatLabel}>
                        برگزار شده
                      </span>
                    </div>
                    <div
                      className={`${styles.patientStatBox} ${styles.patientStatDanger}`}
                    >
                      <span className={styles.patientStatNumber}>
                        {toPersianDigits(patientStats.cancelled)}
                      </span>
                      <span className={styles.patientStatLabel}>کنسل شده</span>
                    </div>
                    <div
                      className={`${styles.patientStatBox} ${styles.patientStatWarning}`}
                    >
                      <span className={styles.patientStatNumber}>
                        {toPersianDigits(patientStats.noShow)}
                      </span>
                      <span className={styles.patientStatLabel}>
                        برگزار نشده
                      </span>
                    </div>
                  </div>

                  {/* لیست جلسات */}
                  <div className={styles.patientSessionsList}>
                    {patientAppointments.length > 0 ? (
                      patientAppointments.map((appointment) => {
                        const displayStatus = getDisplayStatus(appointment);
                        const isCompleted = displayStatus === "completed";
                        const isCancelled = displayStatus === "cancelled";
                        const isNoShow = displayStatus === "legacy-no-show";

                        return (
                          <div
                            key={appointment.id}
                            className={styles.patientSessionItem}
                          >
                            {/* هدر */}
                            <div className={styles.patientSessionHeader}>
                              <div className={styles.patientSessionDateBox}>
                                <span className={styles.patientSessionDate}>
                                  {appointment.date}
                                </span>
                                <span className={styles.patientSessionTime}>
                                  {toPersianDigits(
                                    appointment.startTime ||
                                      appointment.time.split(" - ")[0],
                                  )}
                                </span>
                              </div>

                              <span
                                className={`${styles.patientSessionStatus} ${
                                  isCompleted
                                    ? styles.statusSuccess
                                    : isCancelled
                                      ? styles.statusDanger
                                      : isNoShow
                                        ? styles.statusWarning
                                        : styles.statusInfo
                                }`}
                              >
                                {getDisplayStatusInfo(displayStatus).label}
                              </span>
                            </div>

                            {/* جزئیات */}
                            <div className={styles.patientSessionMeta}>
                              <span>{appointment.type}</span>
                              <span>•</span>
                              <span>
                                {toPersianDigits(appointment.duration)} ساعت
                              </span>
                              {isCancelled && appointment.cancelReason && (
                                <>
                                  <span>•</span>
                                  <span className={styles.cancelReasonText}>
                                    دلیل: {appointment.cancelReason}
                                  </span>
                                </>
                              )}
                            </div>

                            {/* یادداشت */}
                            {isCompleted &&
                              appointment.sessionNotes?.summary && (
                                <div className={styles.patientSessionNote}>
                                  <div
                                    className={styles.patientSessionNoteHeader}
                                  >
                                    <span>خلاصه جلسه</span>
                                    <span
                                      className={styles.patientSessionNoteDate}
                                    >
                                      {appointment.sessionNotes.updatedAt ||
                                        appointment.sessionNotes.createdAt}
                                    </span>
                                  </div>
                                  <p>{appointment.sessionNotes.summary}</p>
                                </div>
                              )}

                            {/* دکمه ثبت یادداشت */}
                            {isCompleted && (
                              <button
                                className={styles.patientSessionNoteBtn}
                                onClick={() => handleOpenNoteModal(appointment)}
                              >
                                {appointment.sessionNotes?.summary
                                  ? "ویرایش یادداشت"
                                  : "ثبت یادداشت"}
                              </button>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className={styles.emptyState}>
                        <p>هیچ جلسه‌ای برای این بیمار ثبت نشده است.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ===== تب ۳: یادداشت‌ها و تمارین ===== */}
              {activeTab === "notes" && (
                <div className={styles.patientNotesTab}>
                  {patientSessionNotes.length > 0 ? (
                    patientSessionNotes.map((appointment) => {
                      const isExpanded =
                        expandedAppointmentId === appointment.id;

                      return (
                        <div
                          key={appointment.id}
                          className={`${styles.patientNoteCard} ${
                            isExpanded ? styles.patientNoteCardExpanded : ""
                          }`}
                        >
                          {/* هدر (کلیک‌پذیر) */}
                          <button
                            className={styles.patientNoteHeaderBtn}
                            onClick={() =>
                              setExpandedAppointmentId(
                                isExpanded ? null : appointment.id,
                              )
                            }
                          >
                            <div className={styles.patientNoteHeaderInfo}>
                              <span className={styles.patientNoteDate}>
                                {appointment.date}
                              </span>
                              <span className={styles.patientNoteSessionType}>
                                {appointment.type}
                              </span>
                            </div>

                            <div className={styles.patientNoteHeaderRight}>
                              {appointment.exercises?.length > 0 && (
                                <span
                                  className={styles.patientNoteExercisesCount}
                                >
                                  {/* 🎯{" "} */}
                                  {toPersianDigits(
                                    appointment.exercises.length,
                                  )}{" "}
                                  تمرین
                                </span>
                              )}
                              <span className={styles.expandIcon}>
                                {isExpanded ? "▲" : "▼"}
                              </span>
                            </div>
                          </button>

                          {/* محتوای گسترده */}
                          {isExpanded && (
                            <div className={styles.patientNoteExpandedContent}>
                              {/* ===== بخش یادداشت ===== */}
                              {appointment.sessionNotes?.summary && (
                                <div className={styles.patientNoteSection}>
                                  <div
                                    className={styles.patientNoteSectionTitle}
                                  >
                                    <span>خلاصه جلسه</span>
                                    <button
                                      className={styles.patientNoteEditBtn}
                                      onClick={() =>
                                        handleOpenNoteModal(appointment)
                                      }
                                    >
                                      ویرایش
                                    </button>
                                  </div>
                                  <p className={styles.patientNoteFullText}>
                                    {appointment.sessionNotes.summary}
                                  </p>
                                </div>
                              )}

                              {/* ===== بخش تمارین ===== */}
                              {appointment.exercises?.length > 0 && (
                                <div className={styles.patientNoteSection}>
                                  <div
                                    className={styles.patientNoteSectionTitle}
                                  >
                                    <span>تمارین تعیین‌شده</span>
                                  </div>
                                  <div className={styles.patientExercisesList}>
                                    {appointment.exercises.map((exercise) => (
                                      <div
                                        key={exercise.id}
                                        className={styles.patientExerciseItem}
                                      >
                                        <div
                                          className={styles.patientExerciseIcon}
                                        >
                                          {exercise.icon || "📋"}
                                        </div>
                                        <div
                                          className={
                                            styles.patientExerciseContent
                                          }
                                        >
                                          <span
                                            className={
                                              styles.patientExerciseTitle
                                            }
                                          >
                                            {exercise.title}
                                          </span>
                                          <span
                                            className={
                                              styles.patientExerciseDesc
                                            }
                                          >
                                            {exercise.description}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* اگه هیچی نبود */}
                              {!appointment.sessionNotes?.summary &&
                                (!appointment.exercises ||
                                  appointment.exercises.length === 0) && (
                                  <div className={styles.patientNoteEmpty}>
                                    یادداشت و تمرینی برای این جلسه ثبت نشده است.
                                  </div>
                                )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className={styles.emptyState}>
                      <span className={styles.emptyIcon}>📝</span>
                      <p>هنوز یادداشت یا تمرینی برای این بیمار ثبت نشده است.</p>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تب ۵: توضیحات کلی ===== */}
              {activeTab === "history" && <section className={styles.patientMedicationsTab}>
                <h3>۳۰ تغییر اخیر تا زمان باز کردن پرونده</h3>
                {!selectedPatient.revisions?.length && <p>تغییری ثبت نشده است.</p>}
                {selectedPatient.revisions?.map(r=><article key={r.id} className={styles.medicationCard}>
                  <strong>{{note:"یادداشت","exercise-delete":"حذف تمرین","exercise-review":"بررسی تمرین","exercise-progress":"بازخورد یا انجام تمرین",exercise:"ثبت یا ویرایش تمرین"}[r.action]}</strong>
                  <p>{r.subject==="general"?"توضیحات کلی":(r.subject.startsWith("session:")?"جلسه ":"تمرین ")+toPersianDigits(r.subject.split(":")[1])}
                    {" · نسخهٔ "}{toPersianDigits(r.version+Number(r.subject.startsWith("exercise:")))} · {r.author}</p>
                  <time>{new Date(r.createdAt).toLocaleString("fa-IR",{timeZone:"Asia/Tehran"})}</time>
                </article>)}
              </section>}
              {activeTab === "general" && (
                <div className={styles.patientGeneralTab}>
                  <p className={styles.generalTabHint}>
                    این توضیحات فقط برای شما قابل مشاهده است و در پرونده‌ی بیمار
                    ذخیره می‌شود.
                  </p>

                  <div className={styles.formGroup}>
                    <textarea
                      className={styles.generalNotesTextarea}
                      value={generalNotesInput}
                      onChange={(e) => setGeneralNotesInput(e.target.value)}
                      placeholder="توضیحات کلی درباره‌ی این بیمار..."
                      rows="10"
                      maxLength="3000"
                    />
                  </div>

                  <div className={styles.generalTabFooter}>
                    <span className={styles.generalTabDate}>
                      {selectedPatient.doctorNotesUpdatedAt
                        ? `آخرین به‌روزرسانی: ${selectedPatient.doctorNotesUpdatedAt}`
                        : "هنوز ذخیره نشده"}
                    </span>
                    <button
                      className={styles.btnSaveGeneral}
                      onClick={handleSaveGeneralNotes}
                    >
                      ذخیره توضیحات
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.patientRecordEmpty}>
            <FiFolder />
            <h3>یک بیمار را انتخاب کنید</h3>

          </div>
        )}
      </div>

      {/* ===== مودال یادداشت جلسه ===== */}
      {showNoteModal && selectedAppointmentForNote && (
        <DialogOverlay label="یادداشت جلسه" className={styles.modalOverlay}>
          <div className={styles.noteModal}>
            <div className={styles.modalHeader}>
              <h3>📝 یادداشت جلسه</h3>
              <button
                className={styles.modalClose}
                onClick={() => {
                  if (!leaveDraft()) return;
                  setShowNoteModal(false);
                  setNoteInput("");
                  setSelectedAppointmentForNote(null);
                }}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.noteSessionInfo}>
                <p>
                  جلسه با <strong>{selectedAppointmentForNote.patient}</strong>
                </p>
                <span className={styles.noteSessionDate}>
                  {selectedAppointmentForNote.date} •{" "}
                  {toPersianDigits(
                    selectedAppointmentForNote.startTime ||
                      selectedAppointmentForNote.time.split(" - ")[0],
                  )}
                </span>
              </div>

              <div className={styles.formGroup}>
                <label>خلاصه جلسه:</label>
                <textarea
                  className={styles.noteTextarea}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="خلاصه‌ای از مباحث مطرح شده، وضعیت بیمار، پیشرفت‌ها و توصیه‌های جلسه..."
                  rows="8"
                  maxLength="2000"
                  autoFocus
                />
                <span className={styles.noteCharCount}>
                  {toPersianDigits(noteInput.length)} / ۲۰۰۰
                </span>
              </div>

              <p className={styles.noteHint}>
                این یادداشت در پرونده‌ی بیمار ذخیره خواهد شد و فقط برای شما قابل
                مشاهده است.
              </p>
            </div>

            <div className={styles.modalFooter}>
              <button
                className={styles.btnCancelModal}
                onClick={() => {
                  if (!leaveDraft()) return;
                  setShowNoteModal(false);
                  setNoteInput("");
                  setSelectedAppointmentForNote(null);
                }}
              >
                انصراف
              </button>
              <button
                className={styles.btnConfirmModal}
                onClick={handleSaveNote}
              >
                ذخیره یادداشت
              </button>
            </div>
          </div>
        </DialogOverlay>
      )}
    </div>
  );
}

PatientsList.propTypes = {
  patients: PropTypes.arrayOf(patientShape).isRequired,
  setPatients: PropTypes.func.isRequired,
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  setAppointments: PropTypes.func.isRequired,
  moment: PropTypes.func.isRequired,
  toPersianDigits: PropTypes.func.isRequired,
  getAppointmentMoment: PropTypes.func.isRequired,
  getDisplayStatus: PropTypes.func.isRequired,
  getDisplayStatusInfo: PropTypes.func.isRequired,
  userId: PropTypes.number,
};

export default PatientsList;
