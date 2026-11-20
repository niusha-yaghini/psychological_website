import PropTypes from "prop-types";
import React from "react";
import styles from "./DoctorSettings.module.css";

// ============================================
// COMPONENT: Doctor Settings
// ============================================
function DoctorSettings({ preferences, updatePreference }) {
  return (
    <div className={styles.pageContent}>
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>تنظیمات</h2>
          <p>تنظیمات حساب کاربری</p>
        </div>
      </div>
      <div className={styles.settingsList}>
        <div className={styles.settingItem}>
          <span>اعلان‌ها</span>
          <label className={styles.switch}>
            <input type="checkbox" checked={preferences.notificationsEnabled}
              onChange={(event) => updatePreference("notificationsEnabled", event.target.checked)}
            />
            <span className={styles.switchSlider}></span>
          </label>
        </div>
        <div className={styles.settingItem}>
          <span>زمانبندی جلسات</span>
          <button className={styles.settingBtn}>مدیریت</button>
        </div>
        <div className={styles.settingItem}>
          <span>حالت شب</span>
          <label className={styles.switch}>
            <input type="checkbox" checked={preferences.darkMode}
              onChange={(event) => updatePreference("darkMode", event.target.checked)}
            />
            <span className={styles.switchSlider}></span>
          </label>
        </div>
      </div>
    </div>
  );
}

DoctorSettings.propTypes = {
  preferences: PropTypes.shape({
    notificationsEnabled: PropTypes.bool.isRequired,
    darkMode: PropTypes.bool.isRequired,
  }).isRequired,
  updatePreference: PropTypes.func.isRequired,
};

export default DoctorSettings;
