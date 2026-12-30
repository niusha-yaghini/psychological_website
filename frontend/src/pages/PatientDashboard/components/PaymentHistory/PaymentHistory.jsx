import { useState } from "react";
import PropTypes from "prop-types";
import moment from "moment-jalaali";
import { FiAlertCircle, FiCheckCircle, FiClock, FiCreditCard, FiXCircle } from "react-icons/fi";
import { clinicWallTime } from "../../../../demo/appointmentLifecycle";
import { toPersianDigits as fa } from "../../../../utils/digits";
import styles from "./PaymentHistory.module.css";

const statuses = {
  PAID: { label: "پرداخت‌شده", icon: FiCheckCircle },
  PENDING: { label: "در انتظار تأیید بانک", icon: FiClock },
  FAILED: { label: "ناموفق", icon: FiXCircle },
  REVIEW: { label: "نیاز به پیگیری با پشتیبانی", icon: FiAlertCircle },
};

function PaymentHistory({ payments = [] }) {
  const [filter, setFilter] = useState("");
  const available = Object.keys(statuses).filter(key => payments.some(order => order.status === key));
  const selected = available.includes(filter) ? filter : "";
  const visible = selected ? payments.filter(order => order.status === selected) : payments;

  return (
    <section className={styles.history}>
      <header className={styles.header}>
        <div>
          <h2>سابقه پرداخت</h2>
          <p>{payments.length === 50 ? "۵۰ تراکنش اخیر رزرو نوبت" : "تراکنش‌های رزرو نوبت، از جدید به قدیم"}</p>
        </div>
        {(available.length > 1 || selected) && (
          <select aria-label="وضعیت پرداخت" value={selected} onChange={event => setFilter(event.target.value)}>
            <option value="">همه وضعیت‌ها</option>
            {available.map(key => <option key={key} value={key}>{statuses[key].label}</option>)}
          </select>
        )}
      </header>

      {payments.length ? (
        <div className={styles.list}>
          <div className={styles.columns} aria-hidden="true">
            <span>مبلغ</span><span>زمان ثبت تراکنش</span><span>زمان نوبت</span><span>وضعیت پرداخت</span>
          </div>
          <ul aria-label="تراکنش‌ها">
            {visible.map(order => {
              const { label, icon: Icon } = statuses[order.status] ?? { label: "نامشخص", icon: FiAlertCircle };
              const created = moment.utc(clinicWallTime(new Date(order.createdAt)));
              return (
                <li className={styles.row} key={order.createdAt + order.date + order.time}>
                  <strong>{order.amount.toLocaleString("fa-IR")} <small>تومان</small></strong>
                  <div className={styles.date}>
                    <span>زمان ثبت تراکنش</span>
                    <time dateTime={order.createdAt}>{fa(created.format("jYYYY/jMM/jDD"))} <bdi dir="ltr">{fa(created.format("HH:mm"))}</bdi></time>
                  </div>
                  <div className={styles.date}>
                    <span>زمان نوبت</span>
                    {order.date ? <span>{fa(order.date)} <bdi dir="ltr">{fa(order.time)}</bdi></span> : "—"}
                  </div>
                  <span className={styles.status} data-status={order.status}><Icon aria-hidden="true" />{label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className={styles.empty}>
          <FiCreditCard aria-hidden="true" />
          <h3>هنوز پرداختی ثبت نشده است.</h3>
          <p>بعد از اولین پرداخت، مبلغ و وضعیت آن را اینجا می‌بینید.</p>
        </div>
      )}
    </section>
  );
}

PaymentHistory.propTypes = {
  payments: PropTypes.arrayOf(PropTypes.shape({
    date: PropTypes.string,
    time: PropTypes.string,
    createdAt: PropTypes.string.isRequired,
    amount: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
  })),
};

export default PaymentHistory;
