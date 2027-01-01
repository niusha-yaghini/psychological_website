import Partnership from "./components/Partnership";
import { toEnglishDigits, toPersianDigits } from "../../utils/digits";
import SessionControls from "../../components/SessionControls";
import { clinicWallTime, historicalDisposition, historicalLabels } from "../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { appointmentShape, doctorShape, notificationShape, patientShape } from "../../demo/propTypes";
import { usePanel } from "../../components/Dashboard/navigation";
import { lazy, Suspense, useMemo } from "react";
import DashboardLayout from "../../components/Dashboard/DashboardLayout";
import DashboardOverview from "./components/DashboardOverview/DashboardOverview";
import AppointmentsManagement from "./components/Appointments/Appointments";
import SessionsManagement from "./components/Sessions/Sessions";
import CalendarView from "./components/CalendarView/CalendarView";
import PatientsList from "./components/Patients/PatientsList";
import ExercisesManagement from "./components/Exercises/Exercises";
import NotificationDropdown from "../../components/Dashboard/NotificationDropdown";
import Notifications from "../../components/Dashboard/Notifications";
const FinancialView = lazy(() => import("./components/FinancialView/FinancialView"));
import DoctorProfile from "./components/Profile/DoctorProfile";
import DoctorSettings from "./components/Settings/DoctorSettings";

import { FiBell, FiCalendar, FiCheckSquare, FiCreditCard, FiGrid, FiUsers, FiVideo, FiClock } from "react-icons/fi";

import moment from "moment-jalaali";

moment.loadPersian({ usePersianDigits: false, dialect: "persian" });

// ============================================
// توابع کمکی (Global Helpers)
// ============================================



// ===== ساخت moment از تاریخ و ساعت نوبت =====
const getAppointmentMoment = appointment => moment.utc(appointment.clinicStartMs);

// ===== نمایش تاریخ نوبت (همیشه تاریخ کامل) =====
const getRelativeDateLabel = (appointment) => {
  if (typeof appointment?.date !== "string") return "تاریخ نامشخص";
  const date = moment(toEnglishDigits(appointment.date), "jYYYY/jMM/jDD", true);
  return date.isValid() ? toPersianDigits(appointment.date) : "تاریخ نامشخص";
};

// ===== تبدیل نوع جلسه به برچسب فارسی =====
const getTypeLabel = (typeKey) => {
  const map = {
    individual: "فردی",
    couple: "زوج",
    teen: "نوجوان",
    family: "خانواده",
  };
  return map[typeKey] || "فردی";
};

// ===== تبدیل وضعیت به اطلاعات نمایشی =====
const getStatusInfo = (status) => {
  const map = {
    "no-show": { label: "در انتظار تعیین نتیجه توسط روان‌شناس", className: "statusPending" },
    ongoing: { label: "در حال برگزاری", className: "statusConfirmed" },
    "awaiting-confirmation": { label: "در انتظار ثبت نتیجه", className: "statusPending" },
    confirmed: { label: "تأیید شده", className: "statusConfirmed" },
    completed: { label: "برگزار شده", className: "statusCompleted" },
    cancelled: { label: "لغو شده", className: "statusCancelled" },
  };
  return map[status] || { label: "وضعیت نامشخص" };
};

// ===== محاسبه وضعیت نمایشی نوبت (پنل دکتر) =====
const getDisplayStatus = (appointment) => {
  // ===== حالت‌های پایه =====
  if (appointment.status === "cancelled") {
    const history = historicalDisposition(appointment);
    return history === "no-show" ? "legacy-no-show" : history ?? "cancelled";
  }
  if (appointment.status === "completed") return "completed";
  if (appointment.status === "no-show") return "no-show";

  const now = clinicWallTime();
  if (now >= appointment.clinicEndMs) return "awaiting-confirmation";
  if (now >= appointment.clinicStartMs) return "ongoing";
  return appointment.status;
};

// ===== تبدیل وضعیت نمایشی به اطلاعات نمایشی =====
const getDisplayStatusInfo = (displayStatus) => {
  const map = {
    confirmed: { label: "تأیید شده", className: "statusConfirmed" },
    ongoing: { label: "در حال برگزاری", className: "sessionOngoing" },
    completed: { label: "برگزار شده", className: "statusCompleted" },
    cancelled: { label: "لغو شده", className: "statusCancelled" },
    "no-show": { label: "در انتظار تعیین نتیجه توسط روان‌شناس", className: "statusPending" },
    "legacy-no-show": { label: historicalLabels["no-show"], className: "statusNoShow" },
    "legacy-pending": { label: historicalLabels["legacy-pending"], className: "statusCancelled" },
    "awaiting-confirmation": {
      label: "منتظر تأیید انجام",
      className: "statusAwaitingConfirmation",
    },
  };
  return map[displayStatus] || { label: "وضعیت نامشخص" };
};

// ===== چک کردن اینکه جلسه «برگزار نشده» است =====
const isNotCompleted = (appointment) => {
  const displayStatus = getDisplayStatus(appointment);
  return displayStatus === "cancelled" || displayStatus === "no-show" || displayStatus === "legacy-no-show" || displayStatus === "legacy-pending";
};

// ===== دریافت اطلاعات وضعیت اصلی (badge اول) =====
const getOriginalStatusInfo = getStatusInfo;

// ===== چک کردن اینکه نوبت به وضعیت نهایی رسیده (برای کمرنگ شدن) =====
const isFinalizedStatus = (displayStatus) => {
  return (
    displayStatus === "completed" ||
    displayStatus === "cancelled" ||
    displayStatus === "legacy-no-show"
  );
};

// ============================================
// COMPONENT: DoctorDashboard Content
// ============================================
function DoctorDashboard({
  appointments,
  setAppointments,
  changeAppointmentStatus,
  patients,
  setPatients,
  notifications,
  setNotifications,
  profile, saveProfile, saveSchedule, reviewExercise,
  preferences,
  updatePreference,
  onLogout, userId,
}) {
  const {activeTab,appointmentId,setActiveTab} = usePanel(true);
  const markNotificationAsRead = (id) => setNotifications(prev =>
    prev.map(item => item.id === id ? { ...item, isRead: true } : item));
  const markAllNotificationsAsRead = () => setNotifications(prev =>
    prev.map(item => ({ ...item, isRead: true })));

  // ===== محاسبه تعداد نوبت‌های پیش‌رو (برای badge) =====
  const upcomingAppointmentsCount = useMemo(() => {
    return appointments.filter((app) => {
      const displayStatus = getDisplayStatus(app);
      return displayStatus === "confirmed";
    }).length;
  }, [appointments]);

  // ===== نوتیفیکیشن‌های dynamic (مشتق از state) =====
  const derivedNotifications = useMemo(() => notifications.map(item => ({
    ...item,
    time: item.createdAt
      ? toPersianDigits(moment.utc(clinicWallTime(new Date(item.createdAt))).format("jYYYY/jMM/jDD - HH:mm"))
      : item.time,
  })), [notifications]);

  const unreadNotificationsCount = useMemo(() => {
    return derivedNotifications.filter((n) => !n.isRead).length;
  }, [derivedNotifications]);

  const menuItems = [
    { id: "dashboard", label: "داشبورد", icon: <FiGrid /> },
    { id: "appointments", label: "نوبت‌ها", icon: <FiClock />, badge: upcomingAppointmentsCount || undefined },
    { id: "sessions", label: "جلسات آنلاین", shortLabel: "جلسات", icon: <FiVideo /> },
    { id: "calendar", label: "تقویم", icon: <FiCalendar /> },
    { id: "patients", label: "بیماران من", shortLabel: "بیماران", icon: <FiUsers /> },
    { id: "exercises", label: "تمارین", icon: <FiCheckSquare /> },
    { id: "messages", label: "اعلان‌ها", icon: <FiBell />, badge: unreadNotificationsCount || undefined },
    { id: "financial", label: "مالی", icon: <FiCreditCard /> },
  ];

  const renderContent = () => {
    switch (activeTab) {
      default:
      case "dashboard":
        return (
          <DashboardOverview reviewExercise={reviewExercise} changeAppointmentStatus={changeAppointmentStatus} getDisplayStatus={getDisplayStatus} setActiveTab={setActiveTab}
            appointments={appointments}
            name={profile.name}
            activePatientsCount={
              patients.filter((p) => p.status === "active")
                .length
            }
            exercisesSentCount={appointments.reduce((sum, row) => sum + row.exercises.length, 0)}
          />
        );
      case "appointments":
        return (
          <AppointmentsManagement
            appointmentId={appointmentId}
            appointments={appointments}
            changeAppointmentStatus={changeAppointmentStatus}
            getAppointmentMoment={getAppointmentMoment}
            getDisplayStatus={getDisplayStatus}
            isNotCompleted={isNotCompleted}
            getOriginalStatusInfo={getOriginalStatusInfo}
            isFinalizedStatus={isFinalizedStatus}
            getRelativeDateLabel={getRelativeDateLabel}
            toPersianDigits={toPersianDigits}
          />
        );
      case "sessions":
        return (
          <SessionsManagement changeAppointmentStatus={changeAppointmentStatus}
            appointmentId={appointmentId}
            key={appointmentId}
            appointments={appointments}
            setAppointments={setAppointments}
            getDisplayStatus={getDisplayStatus}
            getAppointmentMoment={getAppointmentMoment}
            toPersianDigits={toPersianDigits}
            getTypeLabel={getTypeLabel}
            moment={moment}
          />
        );
      case "calendar":
        return (
          <CalendarView
            onAppointments={() => setActiveTab("appointments")}
            appointments={appointments}
            moment={moment}
            toEnglishDigits={toEnglishDigits}
            toPersianDigits={toPersianDigits}
            getDisplayStatus={getDisplayStatus}
            getDisplayStatusInfo={getDisplayStatusInfo}
          />
        );
      case "patients":
        return (
          <PatientsList userId={userId}
            patients={patients}
            setPatients={setPatients}
            appointments={appointments}
            setAppointments={setAppointments}
            moment={moment}
            toPersianDigits={toPersianDigits}
            getAppointmentMoment={getAppointmentMoment}
            getDisplayStatus={getDisplayStatus}
            getDisplayStatusInfo={getDisplayStatusInfo}
          />
        );
      case "exercises":
        return (
          <ExercisesManagement doctorName={profile.name}
            patients={patients}
            appointments={appointments}
            setAppointments={setAppointments}
            moment={moment}
            toEnglishDigits={toEnglishDigits}
            toPersianDigits={toPersianDigits}
            getDisplayStatus={getDisplayStatus}
            getAppointmentMoment={getAppointmentMoment}
          />
        );
      case "messages":
        return (
          <Notifications title="اعلان‌ها"
            notifications={derivedNotifications}
            onMarkAsRead={markNotificationAsRead}
            onMarkAllAsRead={markAllNotificationsAsRead}
            formatNotificationTime={item => item.time}
          />
        );
      case "financial":
        return (
          <FinancialView
            appointments={appointments}
            setAppointments={setAppointments}
            moment={moment}
            getAppointmentMoment={getAppointmentMoment}
            getDisplayStatus={getDisplayStatus}
            toPersianDigits={toPersianDigits}
          />
        );
      case "profile":
        return (
          <DoctorProfile
            profile={profile} onSave={saveProfile}
            patients={patients}
            appointments={appointments}
            toPersianDigits={toPersianDigits}
          />
        );
      case "settings":
        return <DoctorSettings profile={profile} saveSchedule={saveSchedule} preferences={preferences} updatePreference={updatePreference} />;
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab} menuItems={menuItems}
      fullName={profile.name} darkMode={preferences.darkMode} onLogout={onLogout}
      notificationBell={preferences.notificationsEnabled && <NotificationDropdown
        notifications={derivedNotifications}
        onMarkAsRead={markNotificationAsRead}
        onMarkAllAsRead={markAllNotificationsAsRead}
        onViewAll={() => setActiveTab("messages")}
        viewAllLabel="مشاهده همه اعلان‌ها"
        formatNotificationTime={item => item.time}
      />}>
      <Suspense fallback={<p role="status">در حال دریافت محتوا…</p>}>
        {userId && activeTab==="dashboard" && <Partnership userId={userId} setActiveTab={setActiveTab}/>}
        {renderContent()}
        {userId && activeTab==="financial" && <Partnership key="finance" financial userId={userId} setActiveTab={setActiveTab}/>}
        {userId && activeTab === "settings" && <SessionControls userId={userId} />}
      </Suspense>
    </DashboardLayout>
  );
}

DoctorDashboard.propTypes = {
  appointments: PropTypes.arrayOf(appointmentShape).isRequired,
  setAppointments: PropTypes.func.isRequired,
  changeAppointmentStatus: PropTypes.func.isRequired,
  patients: PropTypes.arrayOf(patientShape).isRequired,
  setPatients: PropTypes.func.isRequired,
  notifications: PropTypes.arrayOf(notificationShape).isRequired,
  setNotifications: PropTypes.func.isRequired,
  reviewExercise: PropTypes.func,
  saveSchedule: PropTypes.func.isRequired,
  saveProfile: PropTypes.func.isRequired,
  profile: doctorShape.isRequired,
  preferences: PropTypes.shape({
    notificationsEnabled: PropTypes.bool.isRequired,
    darkMode: PropTypes.bool.isRequired,
  }).isRequired,
  updatePreference: PropTypes.func.isRequired,
  userId: PropTypes.number,
  onLogout: PropTypes.func.isRequired,
};

export default DoctorDashboard;
