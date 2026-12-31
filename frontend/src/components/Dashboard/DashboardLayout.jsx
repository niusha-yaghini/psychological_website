import HistoryTools from "./HistoryTools";
import { useState } from "react";
import PropTypes from "prop-types";
import moment from "moment-jalaali";
import { FiArrowRight, FiBookOpen, FiCalendar, FiChevronDown, FiLogOut, FiSettings, FiUser, FiX } from "react-icons/fi";
import { clinicWallTime } from "../../demo/appointmentLifecycle";
import { toPersianDigits } from "../../utils/digits";
import DialogOverlay from "../DialogOverlay";
import Sidebar from "./Sidebar";
import styles from "./DashboardLayout.module.css";

const accountItems = [
  { id: "profile", label: "پروفایل", icon: <FiUser /> },
  { id: "settings", label: "تنظیمات", icon: <FiSettings /> },
];

export default function DashboardLayout({
  activeTab, setActiveTab, menuItems, onLogout, fullName, initials, darkMode,
  showWorkshops, notificationBell, children,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [dialog, setDialog] = useState(null);
  const moreItems = menuItems.length > 6 ? menuItems.slice(5) : [];
  const isMore = dialog === "more";
  const navigate = id => {
    setDialog(null);
    setActiveTab(id);
  };

  return (
    <div className={styles.dashboardContainer} data-night={darkMode}>
      <Sidebar
        logo="/images/logo/logo2.png"
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed(prev => !prev)}
        activeTab={activeTab}
        setActiveTab={navigate}
        menuItems={menuItems}
        bottomMenuItems={accountItems}
        onLogout={onLogout}
        onMore={moreItems.length ? () => setDialog("more") : undefined}
        moreActive={moreItems.some(item => item.id === activeTab)}
      />
      <main className={styles.mainContent}>
        <header className={styles.mainHeader}>
          <div className={styles.headerTitle}>
            {activeTab === "dashboard"
              ? <h1 className={styles.pageTitle}>داشبورد</h1>
              : <button className={styles.back} onClick={() => navigate("dashboard")}>
                  <FiArrowRight /> داشبورد
                </button>}
            <span className={styles.today}><FiCalendar />
              {toPersianDigits(moment.utc(clinicWallTime()).format("dddd، jD jMMMM jYYYY"))}
            </span>
          </div>
          <div className={styles.headerRight}>
            {showWorkshops && <a className={styles.workshops} href="/workshops"><FiBookOpen />کارگاه‌ها</a>}
            {notificationBell}
            <button className={styles.account} aria-haspopup="dialog" aria-label="منوی حساب کاربری"
              aria-expanded={dialog === "account"} onClick={() => setDialog("account")}>
              <span className={styles.initials}>{initials || <FiUser />}</span>
              <span className={styles.name}>{fullName}</span><FiChevronDown />
            </button>
          </div>
        </header>
        <div className={styles.contentArea}><HistoryTools key={window.location.search}/>{children}</div>
      </main>
      {dialog && (
        <DialogOverlay label={isMore ? "گزینه‌های بیشتر" : "حساب کاربری"} className={styles.accountOverlay}
          onClick={event => { if (event.target === event.currentTarget) setDialog(null); }}>
          <div className={styles.accountMenu} data-more={isMore}>
            <div>{isMore ? "گزینه‌های بیشتر" : fullName}
              <button aria-label="بستن" onClick={() => setDialog(null)}><FiX /></button>
            </div>
            {(isMore ? [...moreItems, ...accountItems] : accountItems).map(item => (
              <button key={item.id} onClick={() => navigate(item.id)}
                aria-current={activeTab === item.id ? "page" : undefined}>
                {item.icon}{item.label}
                {item.badge && <strong>{toPersianDigits(item.badge)}</strong>}
              </button>
            ))}
            <button onClick={onLogout}><FiLogOut />خروج</button>
          </div>
        </DialogOverlay>
      )}
    </div>
  );
}

DashboardLayout.propTypes = {
  activeTab: PropTypes.string.isRequired,
  setActiveTab: PropTypes.func.isRequired,
  menuItems: Sidebar.propTypes.menuItems,
  onLogout: PropTypes.func.isRequired,
  fullName: PropTypes.string,
  initials: PropTypes.string,
  darkMode: PropTypes.bool,
  showWorkshops: PropTypes.bool,
  notificationBell: PropTypes.node,
  children: PropTypes.node.isRequired,
};
