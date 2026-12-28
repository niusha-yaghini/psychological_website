import PropTypes from "prop-types";
import { useMemo, useState } from "react";
import styles from "./DoctorProfile.module.css";
import doctorAvatar from "../../../../../public/images/Patient_Panel/usericon.png";

// ============================================
// COMPONENT: Doctor Profile
// ============================================
function DoctorProfile({ profile, patients, appointments, toPersianDigits, onSave }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    const activePatients = patients.filter((p) => p.status === "active").length;

    const completedSessions = appointments.filter(
      (a) => a.status === "completed",
    ).length;

    return {
      activePatients,
      completedSessions,
    };
  }, [patients, appointments]);

  return (
    <div className={styles.pageContent}>
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>👤 پروفایل</h2>
          <p>اطلاعات شخصی شما</p>
        </div>
        <button className={styles.editBtn} disabled={saving} onClick={() => setDraft(draft === null ? profile.bio ?? "" : null)}>
          {draft === null ? "ویرایش معرفی" : "لغو"}
        </button>
      </div>
      <div className={styles.profileCard}>
        <div className={styles.profileAvatar}>
          <img src={doctorAvatar} alt="" />
        </div>
        <div className={styles.profileInfo}>
          <h3>{profile.name}</h3>
          <p>{profile.specialty}</p>
          {draft === null ? <p>{profile.bio}</p> : <form onSubmit={async event => {
            event.preventDefault();
            setSaving(true);
            try { if (await onSave({ bio: draft })) setDraft(null); }
            finally { setSaving(false); }
          }}>
            <label>معرفی عمومی
              <textarea value={draft} rows={5} maxLength={3000} onChange={event => setDraft(event.target.value)} />
            </label>
            <button className={styles.editBtn} disabled={saving}>ذخیره</button>
          </form>}
          <div className={styles.profileStats}>
            <span>{toPersianDigits(stats.activePatients)} بیمار فعال</span>
            <span>
              {toPersianDigits(stats.completedSessions)} جلسه برگزار شده
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

DoctorProfile.propTypes = {
  profile: PropTypes.shape({ name: PropTypes.string, specialty: PropTypes.string, bio: PropTypes.string }).isRequired,
  patients: PropTypes.array.isRequired, appointments: PropTypes.array.isRequired,
  toPersianDigits: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired,
};
export default DoctorProfile;
