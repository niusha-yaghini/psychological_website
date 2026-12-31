import { toEnglishDigits } from "../../../../utils/digits";
import { FiBell, FiCalendar, FiMoon } from "react-icons/fi";
import { useState } from "react";
import { doctorShape } from "../../../../demo/propTypes";
import PropTypes from "prop-types";

import styles from "./DoctorSettings.module.css";

// ============================================
// COMPONENT: Doctor Settings
// ============================================
const days = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const hours = Array.from({ length: 14 }, (_, i) => String(i + 8).padStart(2, "0") + ":00")
  .map(value => value.replace(/\d/g, n => "۰۱۲۳۴۵۶۷۸۹"[Number(n)]));

function DoctorSettings({ preferences, updatePreference, profile, saveSchedule }) {
  const [draft, setDraft] = useState(null);
  const [closed, setClosed] = useState("");
  const [busy, setBusy] = useState(false);
  const choices = (key, list) => list.map(value => (
    <label key={value}>
      <input type="checkbox" checked={draft[key].includes(value)}
        onChange={() => setDraft(prev => ({ ...prev, [key]: prev[key].includes(value)
          ? prev[key].filter(item => item !== value) : [...prev[key], value] }))} />
      {value}
    </label>
  ));
  return (
    <div className={styles.pageContent}>
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>تنظیمات</h2>
        </div>
      </div>
      <div className={styles.settingsList}>
        <div className={styles.settingItem}>
          <span><FiBell />نمایش اعلان‌ها</span>
          <label className={styles.switch}>
            <input aria-label="نمایش اعلان‌ها" type="checkbox" checked={preferences.notificationsEnabled}
              onChange={(event) => updatePreference("notificationsEnabled", event.target.checked)}
            />
            <span className={styles.switchSlider}></span>
          </label>
        </div>
        <div className={styles.settingItem}>
          <span><FiCalendar />زمان‌بندی جلسات</span>
          <button className={styles.settingBtn} disabled={busy} onClick={() => {setClosed((profile.closedDates || []).join("، ")); setDraft(draft ? null :
            { availableDays: profile.availableDays, availableTimes: profile.availableTimes,
              maxSessionHours: profile.maxSessionHours ?? 3, breakHours: profile.breakHours ?? 0,
              pricePerHour: String(profile.pricePerHour) }); }}>{draft ? "انصراف" : "مدیریت"}</button>
        </div>
        {draft && <form className={styles.schedule} onSubmit={async event => {
          event.preventDefault();
          setBusy(true);
          try { if (await saveSchedule({ ...draft, pricePerHour:Number(toEnglishDigits(draft.pricePerHour)), closedDates: closed.trim().split(/[,،\s]+/).filter(Boolean) })) setDraft(null); }
          finally { setBusy(false); }
        }}>
          <p>ساعت شروع جلسات یک‌ساعته به وقت تهران است. تغییر برنامه روی نوبت‌های ثبت‌شده اثری ندارد.</p>
          <fieldset><legend>روزهای کاری</legend>{choices("availableDays", days)}</fieldset>
          <div className={styles.policy}>
            <label>مشاورهٔ فردی آنلاین · تومان برای هر ساعت
              <input required inputMode="numeric" pattern="[0-9۰-۹٠-٩]{1,9}" value={draft.pricePerHour}
                onChange={e => setDraft({...draft,pricePerHour:e.target.value})}/>
            </label>
            <label>حداکثر مدت هر جلسه
              <select value={draft.maxSessionHours} onChange={e => setDraft({...draft,maxSessionHours:Number(e.target.value)})}>
                <option value="1">۱ ساعت</option><option value="2">۲ ساعت</option><option value="3">۳ ساعت</option>
              </select>
            </label>
            <label>استراحت بین دو نوبت
              <select value={draft.breakHours} onChange={e => setDraft({...draft,breakHours:Number(e.target.value)})}>
                <option value="0">بدون فاصله</option><option value="1">۱ ساعت</option>
              </select>
            </label>
          </div>
          <small>تغییرات برای نوبت‌های جدید است. زمان و مبلغ جلسات ثبت‌شده حفظ می‌شود.</small>
          <fieldset><legend>ساعت‌های مشترک روزهای انتخابی</legend>{choices("availableTimes", hours)}</fieldset>
          <label>تعطیلی‌های موردی
            <input value={closed} onChange={e => setClosed(e.target.value)} placeholder="۱۴۰۶/۰۱/۰۱، ۱۴۰۶/۰۱/۰۲" />
          </label>
          <small>تاریخ‌های شمسی را با ویرگول جدا کنید. برای باز کردن یک روز، تاریخ آن را بردارید.</small>
          <button className={styles.settingBtn} disabled={busy || !(Number(toEnglishDigits(draft.pricePerHour)) > 0 && Number(toEnglishDigits(draft.pricePerHour)) <= 715827882) || Boolean(draft.availableDays.length) !== Boolean(draft.availableTimes.length)}>ذخیره برنامه</button>
        </form>}
        <div className={styles.settingItem}>
          <span><FiMoon />حالت شب</span>
          <label className={styles.switch}>
            <input aria-label="حالت شب" type="checkbox" checked={preferences.darkMode}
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
  profile: doctorShape.isRequired,
  saveSchedule: PropTypes.func.isRequired,
  preferences: PropTypes.shape({
    notificationsEnabled: PropTypes.bool.isRequired,
    darkMode: PropTypes.bool.isRequired,
  }).isRequired,
  updatePreference: PropTypes.func.isRequired,
};

export default DoctorSettings;
