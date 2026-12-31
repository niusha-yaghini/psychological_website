import { useFilter } from "./navigation";
import FilterTabs from "./FilterTabs";
import { notificationShape } from "../../demo/propTypes";
import PropTypes from "prop-types";

import styles from "./Notifications.module.css";

// ============================================
// COMPONENT: Messages Content (Notification Center)
// ============================================
function Notifications({
  initialFilter = "all",
  notifications,
  title,
  onMarkAsRead,
  onMarkAllAsRead,
  formatNotificationTime,
}) {
  const [filter, setFilter] = useFilter("read",["all","unread","read"],initialFilter); // all | unread | read


  const getFilteredNotifications = () => {
    if (filter === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    if (filter === "read") {
      return notifications.filter((n) => n.isRead);
    }
    return notifications;
  };

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className={styles.pageContent}>
      {/* هدر بخش */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <h2>{title}</h2>
          <p>رویدادها و یادآوری‌های مهم شما</p>
        </div>
        {unreadCount > 0 && (
          <button className={styles.markAllBtn} onClick={onMarkAllAsRead}>
            علامت‌گذاری همه به‌عنوان خوانده‌شده
          </button>
        )}
      </div>

      <FilterTabs label={`وضعیت ${title}`} value={filter} onChange={setFilter} options={[
        { id: "all", label: "همه", count: notifications.length },
        { id: "unread", label: "خوانده نشده", count: unreadCount },
        { id: "read", label: "خوانده شده", count: notifications.length - unreadCount },
      ]} />

      {/* لیست اعلانات */}
      <div className={styles.notificationsList}>
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map((notification) => {

            return (
              <div
                key={notification.id}
                className={`${styles.notificationCard} ${
                  !notification.isRead ? styles.unread : ""
                }`}
                role="button" tabIndex={0}
                onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onMarkAsRead(notification.id); } }}
                onClick={() => onMarkAsRead(notification.id)}
              >
                {/* محتوای اصلی */}
                <div className={styles.notificationContent}>
                  <div className={styles.notificationHeader}>
                    <h4 className={styles.notificationTitle}>
                      {!notification.isRead && (
                        <span className={styles.unreadDot}></span>
                      )}
                      {notification.title}
                    </h4>
                    <span className={styles.notificationTime}>
                      {formatNotificationTime(notification)}
                    </span>
                  </div>
                  <p className={styles.notificationMessage}>
                    {notification.message}
                  </p>
                </div>

                {!notification.isRead && (
                  <div className={styles.unreadIndicator}></div>
                )}
              </div>
            );
          })
        ) : (
          <div className={styles.emptyState}>
            <h3>هیچ اعلانی وجود ندارد</h3>
            <p>
              {filter === "unread"
                ? "همه اعلان‌ها را خوانده‌اید. "
                : filter === "read"
                  ? "هنوز اعلان خوانده شده‌ای وجود ندارد."
                  : "هنوز اعلانی دریافت نکرده‌اید."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

Notifications.propTypes = {
  initialFilter: PropTypes.oneOf(["all", "unread", "read"]),
  notifications: PropTypes.arrayOf(notificationShape).isRequired,
  title: PropTypes.string.isRequired,
  onMarkAsRead: PropTypes.func.isRequired,
  onMarkAllAsRead: PropTypes.func.isRequired,
  formatNotificationTime: PropTypes.func.isRequired,
};

export default Notifications;
