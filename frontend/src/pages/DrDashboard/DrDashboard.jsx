import { clinicWallTime, historicalDisposition, historicalLabels } from "../../demo/appointmentLifecycle";
import PropTypes from "prop-types";
import { appointmentShape, doctorShape, notificationShape, patientShape } from "../../demo/propTypes";
import { useState, useEffect, useMemo } from "react";
import styles from "./DrDashboard.module.css";

import Sidebar from "./components/Sidebar/Sidebar";
import DashboardOverview from "./components/DashboardOverview/DashboardOverview";
import AppointmentsManagement from "./components/Appointments/Appointments";
import SessionsManagement from "./components/Sessions/Sessions";
import CalendarView from "./components/CalendarView/CalendarView";
import PatientsList from "./components/Patients/PatientsList";
import ExercisesManagement from "./components/Exercises/Exercises";
import NotificationDropdown from "./components/NotificationDropdown/NotificationDropdown";
import Notifications from "./components/Notifications/Notifications";
import FinancialView from "./components/FinancialView/FinancialView";
import DoctorProfile from "./components/Profile/DoctorProfile";
import DoctorSettings from "./components/Settings/DoctorSettings";

import {
  FaHome,
  FaCalendarAlt,
  FaCalendarWeek,
  FaVideo,
  FaUsers,
  FaClipboardList,
  FaCommentDots,
  FaUserCircle,
  FaCog,
  FaMoneyBillWave,
} from "react-icons/fa";

import logo from "../../../public/images/logo/logo2.png";

import moment from "moment-jalaali";

moment.loadPersian({ usePersianDigits: false, dialect: "persian" });

// ============================================
// توابع کمکی (Global Helpers)
// ============================================

// ===== تبدیل اعداد فارسی به انگلیسی =====
const toEnglishDigits = (str) => {
  if (!str) return str;
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const englishDigits = "0123456789";
  return String(str).replace(
    /[۰-۹]/g,
    (d) => englishDigits[persianDigits.indexOf(d)],
  );
};

// ===== تبدیل اعداد انگلیسی به فارسی =====
const toPersianDigits = (str) => {
  if (str === null || str === undefined) return str;
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const englishDigits = "0123456789";
  return String(str).replace(
    /[0-9]/g,
    (d) => persianDigits[englishDigits.indexOf(d)],
  );
};

// ===== ساخت moment از تاریخ و ساعت نوبت =====
const getAppointmentMoment = (appointment) => {
  const date = toEnglishDigits(appointment?.date ?? "");
  const time = toEnglishDigits(appointment?.startTime ?? appointment?.time ?? "").split(" - ")[0];
  const dateParts = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(date);
  const timeParts = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!dateParts || !timeParts) return moment.invalid();
  const [, year, month, day] = dateParts;
  const [, hours, minutes] = timeParts;

  return moment(
    `${year}/${month.padStart(2, "0")}/${day.padStart(2, "0")} ${hours.padStart(2, "0")}:${minutes}`,
    "jYYYY/jMM/jDD HH:mm",
    true,
  );
};

// ===== چک کردن اینکه نوبت امروز است =====
const isAppointmentToday = (appointment) => {
  const appointmentMoment = getAppointmentMoment(appointment);
  if (!appointmentMoment.isValid()) return false;
  return appointmentMoment.isSame(moment(), "day");
};


// ===== چک کردن اینکه نوبت کمتر از ۲۴ ساعت تا شروع فاصله داره =====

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
  profile,
  preferences,
  updatePreference,
  onLogout,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const { notificationCreatedAt = {}, readNotificationIds = [] } = preferences;
  const setReadNotificationIds = (update) =>
    updatePreference("readNotificationIds", (previous = []) =>
      typeof update === "function" ? update(previous) : update,
    );

  // ===== زمان فعلی (برای محاسبه‌ی نوتیفیکیشن‌های dynamic) =====
  const [currentTime, setCurrentTime] = useState(moment());

  // ===== تیک هر ۱ دقیقه برای آپدیت نوتیفیکیشن‌های زمان‌محور =====
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(moment());
    }, 60000); // هر ۶۰ ثانیه

    return () => clearInterval(interval);
  }, []);

  // ===== علامت‌گذاری اعلان به عنوان خوانده شده =====
  const markNotificationAsRead = (id) => {
    // اعلان‌های ذخیره‌شده
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id
          ? { ...notification, isRead: true }
          : notification,
      ),
    );

    // اعلان‌های Dynamic و وضعیت نمایشی مشترک
    setReadNotificationIds((prev) =>
      prev.includes(id) ? prev : [...prev, id],
    );
  };

  // ===== علامت‌گذاری همه اعلان‌ها به عنوان خوانده شده =====
  const markAllNotificationsAsRead = () => {
    // اعلان‌های ذخیره‌شده
    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        isRead: true,
      })),
    );

    // تمام اعلان‌های فعلی، شامل Dynamic
    setReadNotificationIds(derivedNotifications.map((n) => n.id));
  };

  // ===== محاسبه تعداد نوبت‌های پیش‌رو (برای badge) =====
  const upcomingAppointmentsCount = useMemo(() => {
    return appointments.filter((app) => {
      const displayStatus = getDisplayStatus(app);
      return displayStatus === "confirmed";
    }).length;
  }, [appointments]);

  // ===== نوتیفیکیشن‌های dynamic (مشتق از state) =====
  const derivedNotifications = useMemo(() => {
    const result = [...notifications]; // نوتیفیکیشن‌های stored (از seed یا بک‌اند)

    // ==========================================
    // نوتیفیکیشن ۱: لینک جلسه تنظیم نشده
    // ==========================================
    // جلسه بعدی رو پیدا کن
    const nextSession = appointments
      .filter((a) => {
        const displayStatus = getDisplayStatus(a);
        return displayStatus === "confirmed" || displayStatus === "ongoing";
      })
      .sort((a, b) => {
        const momentA = getAppointmentMoment(a);
        const momentB = getAppointmentMoment(b);
        return momentA - momentB;
      })[0];

    if (nextSession && !nextSession.meetingLink) {
      const startMoment = getAppointmentMoment(nextSession);
      const diffMinutes = startMoment.diff(currentTime, "minutes");

      // اگه بین ۰ تا ۶۰ دقیقه مونده و لینک نداره
      if (diffMinutes > 0 && diffMinutes < 60) {
        result.push({
          id: `link-reminder-${nextSession.id}`,
          appointmentId: nextSession.id,
          type: "reminder",
          title: "لینک جلسه تنظیم نشده",
          message: `جلسه با ${nextSession.patient} کمتر از ${toPersianDigits(Math.ceil(diffMinutes))} دقیقه دیگر شروع می‌شود. لطفاً لینک را وارد کنید.`,
          // time: "الان",
          time: currentTime.format("jYYYY/jMM/jDD - HH:mm"),
          isRead: false,
        });
      }
    }

    return result.map((notification) => {
      const createdAt = notification.createdAt ?? notificationCreatedAt[notification.id];

      return {
        ...notification,
        time: createdAt
          ? toPersianDigits(moment(createdAt).format("jYYYY/jMM/jDD - HH:mm"))
          : toPersianDigits(currentTime.format("jYYYY/jMM/jDD - HH:mm")),

        isRead:
          notification.isRead || readNotificationIds.includes(notification.id),
      };
    });
  }, [
    appointments,
    notifications,
    currentTime,
    readNotificationIds,
    notificationCreatedAt,
  ]);

  // ===== ثبت زمان ایجاد اعلان‌های جدید =====
  useEffect(() => {
    const missingNotifications = derivedNotifications.filter(
      (notification) => !notification.createdAt && !notificationCreatedAt[notification.id],
    );

    if (missingNotifications.length === 0) return;

    const now = Date.now();
    const updatedTimestamps = { ...notificationCreatedAt };

    missingNotifications.forEach((notification) => {
      updatedTimestamps[notification.id] = now;
    });

    updatePreference("notificationCreatedAt", updatedTimestamps);
  }, [derivedNotifications, notificationCreatedAt, updatePreference]);

  // ===== تعداد اعلان‌های خوانده نشده =====
  const unreadNotificationsCount = useMemo(() => {
    return derivedNotifications.filter((n) => !n.isRead).length;
  }, [derivedNotifications]);

  const menuItems = [
    {
      id: "dashboard",
      label: "داشبورد",
      icon: <FaHome />,
    },
    {
      id: "appointments",
      label: "نوبت‌ها",
      icon: <FaCalendarAlt />,
      badge:
        upcomingAppointmentsCount > 0 ? upcomingAppointmentsCount : undefined,
    },
    {
      id: "sessions",
      label: "جلسات آنلاین",
      icon: <FaVideo />,
    },
    {
      id: "calendar",
      label: "تقویم",
      icon: <FaCalendarWeek />,
    },
    {
      id: "patients",
      label: "بیماران من",
      icon: <FaUsers />,
    },
    {
      id: "exercises",
      label: "تمارین",
      icon: <FaClipboardList />,
    },
    {
      id: "messages",
      label: "اعلان‌ها",
      icon: <FaCommentDots />,
      badge:
        unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
    },
    {
      id: "financial",
      label: "مالی",
      icon: <FaMoneyBillWave />,
    },
  ];

  const bottomMenuItems = [
    {
      id: "profile",
      label: "پروفایل",
      icon: <FaUserCircle />,
    },
    {
      id: "settings",
      label: "تنظیمات",
      icon: <FaCog />,
    },
  ];

  const renderContent = () => {
    switch (activeTab) {
      default:
      case "dashboard":
        return (
          <DashboardOverview
            appointments={appointments}
            toPersianDigits={toPersianDigits}
            getAppointmentMoment={getAppointmentMoment}
            isAppointmentToday={isAppointmentToday}
            getStatusInfo={getStatusInfo}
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
          <SessionsManagement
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
          <PatientsList
            patients={patients}
            setPatients={setPatients}
            appointments={appointments}
            setAppointments={setAppointments}
            moment={moment}
            toPersianDigits={toPersianDigits}
            getAppointmentMoment={getAppointmentMoment}
            getDisplayStatus={getDisplayStatus}
            getDisplayStatusInfo={getDisplayStatusInfo}
            doctorName={profile.name}
          />
        );
      case "exercises":
        return (
          <ExercisesManagement
            patients={patients}
            appointments={appointments}
            setAppointments={setAppointments}
            moment={moment}
            toEnglishDigits={toEnglishDigits}
            toPersianDigits={toPersianDigits}
            getDisplayStatus={getDisplayStatus}
            getAppointmentMoment={getAppointmentMoment}
            doctorName={profile.name}
          />
        );
      case "messages":
        return (
          <Notifications
            notifications={derivedNotifications}
            onMarkAsRead={markNotificationAsRead}
            onMarkAllAsRead={markAllNotificationsAsRead}
            toPersianDigits={toPersianDigits}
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
            profile={profile}
            patients={patients}
            appointments={appointments}
            toPersianDigits={toPersianDigits}
          />
        );
      case "settings":
        return <DoctorSettings preferences={preferences} updatePreference={updatePreference} />;
    }
  };

  return (
    <div className={styles.dashboardContainer}>
      {/* ===== SIDEBAR ===== */}
      <Sidebar
        logo={logo}
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed((prev) => !prev)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        menuItems={menuItems}
        bottomMenuItems={bottomMenuItems}
        onLogout={onLogout}
      />

      {/* ===== MAIN CONTENT ===== */}
      <main className={styles.mainContent}>
        <header className={styles.mainHeader}>
          <div className={styles.headerLeft}>
            <h1 className={styles.pageTitle}>
              {menuItems.find((item) => item.id === activeTab)?.label ||
                "داشبورد"}
            </h1>
          </div>

          <div className={styles.headerRight}>
            <NotificationDropdown
              notifications={derivedNotifications}
              onMarkAsRead={markNotificationAsRead}
              onMarkAllAsRead={markAllNotificationsAsRead}
              onViewAll={() => setActiveTab("messages")}
              toPersianDigits={toPersianDigits}
            />
          </div>
        </header>

        <div className={styles.contentArea}>{renderContent()}</div>
      </main>
    </div>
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
  profile: doctorShape.isRequired,
  preferences: PropTypes.shape({
    notificationCreatedAt: PropTypes.objectOf(PropTypes.number),
    readNotificationIds: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.number, PropTypes.string])),
    notificationsEnabled: PropTypes.bool.isRequired,
    darkMode: PropTypes.bool.isRequired,
  }).isRequired,
  updatePreference: PropTypes.func.isRequired,
  onLogout: PropTypes.func.isRequired,
};

export default DoctorDashboard;
