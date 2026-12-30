import PropTypes from "prop-types";
import styles from "./Sidebar.module.css";

import { FiChevronsRight, FiLogOut, FiMoreHorizontal } from "react-icons/fi";
import { toPersianDigits } from "../../utils/digits";

function Sidebar({
  logo,
  isCollapsed,
  onToggle,
  activeTab,
  setActiveTab,
  menuItems,
  bottomMenuItems,
  onLogout,
  onMore,
  moreActive,
}) {
  return (
    <aside
      className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}
    >
      {/* ===== SIDEBAR HEADER ===== */}
      <div className={styles.sidebarHeader}>
        <div className={styles.logoWrapper}>
          <img src={logo} alt="روان کوک" className={styles.logoImage} />
        </div>

        <button className={styles.collapseBtn} aria-label={isCollapsed ? "باز کردن منو" : "جمع کردن منو"} aria-expanded={!isCollapsed} onClick={onToggle}>
          <FiChevronsRight aria-hidden="true" />
        </button>
      </div>

      {/* ===== MAIN MENU ===== */}
      <nav className={styles.sidebarNav}>
        <ul className={styles.navList}>
          {menuItems.map((item, index) => (
            <li key={item.id} className={onMore && index >= 5 ? styles.desktopOnly : undefined}>
              <button
                className={`${styles.navItem} ${
                  activeTab === item.id ? styles.active : ""
                }`}
                aria-current={activeTab === item.id ? "page" : undefined} aria-label={item.label} title={item.label} onClick={() => setActiveTab(item.id)}
              >
                <span className={styles.navIcon}>{item.icon}</span>

                <span className={styles.navLabel}>{item.label}</span>
                <span className={styles.mobileLabel}>{item.shortLabel ?? item.label}</span>
                {item.badge && <span className={styles.navBadge}>{toPersianDigits(item.badge)}</span>}
              </button>
            </li>
          ))}
          {onMore && <li className={styles.more}>
            <button className={`${styles.navItem} ${moreActive ? styles.active : ""}`}
              aria-haspopup="dialog" onClick={onMore}>
              <span className={styles.navIcon}><FiMoreHorizontal /></span>بیشتر
            </button>
          </li>}
        </ul>
      </nav>

      {/* ===== BOTTOM MENU ===== */}
      <div className={styles.sidebarFooter}>
        <ul className={styles.navList}>
          {bottomMenuItems.map((item) => (
            <li key={item.id}>
              <button
                className={`${styles.navItem} ${
                  activeTab === item.id ? styles.active : ""
                }`}
                aria-current={activeTab === item.id ? "page" : undefined} aria-label={item.label} title={item.label} onClick={() => setActiveTab(item.id)}
              >
                <span className={styles.navIcon}>{item.icon}</span>

                <span className={styles.navLabel}>{item.label}</span>
              </button>
            </li>
          ))}

          {/* ===== LOGOUT ===== */}
          <li>
            <button className={styles.navItem} data-logout aria-label="خروج" title="خروج" onClick={onLogout}>
              <span className={styles.navIcon}>
                <FiLogOut />
              </span>

              <span className={styles.navLabel}>خروج</span>
            </button>
          </li>
        </ul>
      </div>
    </aside>
  );
}

Sidebar.propTypes = {
  logo: PropTypes.string.isRequired,
  isCollapsed: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  activeTab: PropTypes.string.isRequired,
  setActiveTab: PropTypes.func.isRequired,
  menuItems: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, label: PropTypes.string, shortLabel: PropTypes.string, icon: PropTypes.node, badge: PropTypes.node })).isRequired,
  bottomMenuItems: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, label: PropTypes.string, icon: PropTypes.node, badge: PropTypes.node })).isRequired,
  onLogout: PropTypes.func.isRequired,
  onMore: PropTypes.func,
  moreActive: PropTypes.bool,
};

export default Sidebar;
