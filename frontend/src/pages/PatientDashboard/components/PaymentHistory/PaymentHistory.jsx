import { useFilter,usePageNumber } from "../../../../components/Dashboard/navigation";
import VisitHelp from "../../../../components/Dashboard/VisitHelp";
import { Link } from "react-router-dom";
import { getVisits, receiptPath } from "../../../../services/visits";
import { useState, useEffect } from "react";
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

function PaymentHistory({ payments = [], userId }) {
  const [filter, setFilter] = useFilter("payment",["",...Object.keys(statuses)],"",["page"]);
  const [page, setPage] = usePageNumber("page",1,1,100000);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const latest = payments[0]?.status;
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const signal = controller.signal;
    setError("");
    setResult(null);
    getVisits(userId, "payments?page=" + page + (filter ? "&status=" + filter : ""), signal)
      .then(value => { if (!signal.aborted) setResult(value); })
      .catch(e => { if (!signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [userId, page, filter, retry, latest]);
  const available = Object.keys(statuses);
  const selected = available.includes(filter) ? filter : "";
  const visible = userId ? result?.items : selected ? payments.filter(order => order.status === selected) : payments;

  return (
    <section className={styles.history}>
      <header className={styles.header}>
        <div>
          <h2>سابقه پرداخت</h2>
          <p>{!userId && payments.length === 50 ? "۵۰ تراکنش اخیر رزرو نوبت" : "تراکنش‌های رزرو نوبت، از جدید به قدیم"}</p>
        </div>
        {(available.length > 1 || selected) && (
          <select aria-label="وضعیت پرداخت" value={selected} onChange={event => { setFilter(event.target.value); }}>
            <option value="">همه وضعیت‌ها</option>
            {available.map(key => <option key={key} value={key}>{statuses[key].label}</option>)}
          </select>
        )}
      </header>

      {error ? <p role="alert">{error} <button onClick={() => setRetry(retry+1)}>تلاش دوباره</button></p> :
        !visible ? <p role="status">در حال دریافت پرداخت‌ها…</p> : visible.length ? (
        <div className={styles.list}>
          <div className={styles.columns} aria-hidden="true">
            <span>مبلغ</span><span>زمان ثبت تراکنش</span><span>زمان نوبت</span><span>وضعیت پرداخت</span>
          </div>
          <ul aria-label="تراکنش‌ها">
            {visible.map(order => {
              const { label, icon: Icon } = statuses[order.status] ?? { label: "نامشخص", icon: FiAlertCircle };
              const created = moment.utc(clinicWallTime(new Date(order.createdAt)));
              return (
                <li className={styles.row} key={order.code || order.createdAt + order.date + order.time}>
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
                  {order.code && <div className={styles.details}>
                    <strong>{order.doctor}</strong>
                    {order.simulated && <span>آزمایشی</span>}
                    {order.appointmentStatus === "CANCELLED" && <span>نوبت لغو شده</span>}
                    {order.refunded > 0 && <span>بازپرداخت ثبت‌شده {order.refunded.toLocaleString("fa-IR")} تومان</span>}
                    {order.status !== "PAID" && <VisitHelp userId={userId} code={order.code} support={order.support}>ثبت درخواست پیگیری مالی</VisitHelp>}
                    <Link to={receiptPath(order.code)}>رسید و پیگیری <bdi>{order.code}</bdi></Link>
                  </div>}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className={styles.empty}>
          <FiCreditCard aria-hidden="true" />
          <h3>{selected ? "پرداختی با این مشخصات پیدا نشد." : "هنوز پرداختی ثبت نشده است."}</h3>
          <p>بعد از اولین پرداخت، مبلغ و وضعیت آن را اینجا می‌بینید.</p>
        </div>
      )}
      {(page > 1 || result?.more) && <nav className={styles.details} aria-label="صفحات تراکنش‌ها">
        <button disabled={page === 1} onClick={() => setPage(page-1)}>قبلی</button>
        صفحهٔ {fa(page)}
        <button disabled={!result?.more} onClick={() => setPage(page+1)}>بعدی</button>
      </nav>}
    </section>
  );
}

PaymentHistory.propTypes = {
  userId: PropTypes.number,
  payments: PropTypes.arrayOf(PropTypes.shape({
    date: PropTypes.string,
    time: PropTypes.string,
    createdAt: PropTypes.string.isRequired,
    amount: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
  })),
};

export default PaymentHistory;
