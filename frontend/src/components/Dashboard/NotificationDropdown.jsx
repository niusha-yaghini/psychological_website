import {useContext} from "react";
import {PanelPages} from "../../services/panelPages";
import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { FiArrowLeft, FiBell } from "react-icons/fi";
import { notificationShape } from "../../demo/propTypes";
import { toPersianDigits as fa } from "../../utils/digits";
import styles from "./NotificationDropdown.module.css";

function NotificationDropdown({ notifications, onMarkAsRead, onMarkAllAsRead, onViewAll, formatNotificationTime, viewAllLabel = "مشاهده همه پیام‌ها" }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    function closeOutside(event) {
      if (!dropdownRef.current?.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [isOpen]);

  const pages=useContext(PanelPages);
  const total=pages?.data.unread;
  const unread = notifications.filter(n => !n.isRead);
  return (
    <div className={styles.wrapper} ref={dropdownRef} onKeyDown={event => {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
        trigger.current.focus();
      }
    }}>
      <button ref={trigger} aria-label="اعلان‌ها" aria-expanded={isOpen}
        className={styles.bell} onClick={() => setIsOpen(!isOpen)}>
        <FiBell />
        {(total??unread.length) > 0 && <span>{fa(total??unread.length)}</span>}
      </button>
      {isOpen && (
        <section className={styles.menu} aria-label="اعلان‌های تازه">
          <div className={styles.header}>
            <strong>اعلان‌ها</strong>
            {(total??unread.length)>0 &&
              <button onClick={pages?.readAll??onMarkAllAsRead}>خواندن همه</button>}
          </div>
          <div className={styles.list}>
            {unread.length ? unread.slice(0, 5).map(item => (
              <button key={item.id} className={styles.item} onClick={() => onMarkAsRead(item.id)}>
                <strong>{item.title}</strong>
                <span>{formatNotificationTime(item)}</span>
                <span>{item.message}</span>
              </button>
            )) : <p>اعلان جدیدی ندارید.</p>}
          </div>
          <button className={styles.all} onClick={() => { setIsOpen(false); onViewAll(); }}>
            {viewAllLabel} <FiArrowLeft />
          </button>
        </section>
      )}
    </div>
  );
}

NotificationDropdown.propTypes = {
  notifications: PropTypes.arrayOf(notificationShape).isRequired,
  onMarkAsRead: PropTypes.func.isRequired,
  onMarkAllAsRead: PropTypes.func.isRequired,
  onViewAll: PropTypes.func.isRequired,
  viewAllLabel: PropTypes.string,
  formatNotificationTime: PropTypes.func.isRequired,
};

export default NotificationDropdown;
