import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiAlertCircle, FiCheckCircle, FiClock, FiPrinter, FiRefreshCw } from "react-icons/fi";
import PropTypes from "prop-types";
import PublicHeader from "../Landing/PublicHeader";
import VisitHelp from "../../components/Dashboard/VisitHelp";
import { getVisits, receiptPath } from "../../services/visits";
import { toPersianDigits as fa } from "../../utils/digits";
import s from "./PaymentResult.module.css";

const messages = {
  PAID: ["پرداخت تأیید شد", "مشخصات نوبت و آخرین وضعیت آن را در این رسید می‌بینید.", FiCheckCircle],
  PENDING: ["در انتظار پاسخ درگاه", "در حال بررسی خودکار هستیم. پرداخت را تکرار نکنید. می‌توانید بعداً از سابقهٔ پرداخت پیگیری کنید.", FiClock],
  FAILED: ["پرداخت ناموفق بود", "برای این سفارش نوبتی ثبت نشد. اگر مبلغی کسر شده، درخواست پیگیری ثبت کنید.", FiAlertCircle],
  REVIEW: ["پرداخت نیازمند بررسی است", "نوبت قطعی نشده است. پرداخت را تکرار نکنید و برای پیگیری درخواست بدهید.", FiAlertCircle],
};
const states = { CONFIRMED:"تأیید شده", CANCELLED:"لغو شده", COMPLETED:"انجام شده", NO_SHOW:"در انتظار تعیین نتیجه" };
const instant = date => new Date(date).toLocaleString("fa-IR",{timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"});

export default function PaymentResult({ account, restoring }) {
  const { code } = useParams();
  const [row, setRow] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const patient = account?.role === "PATIENT" && !account.limited;
  const valid = receiptPath(code);
  useEffect(() => {
    window.scrollTo(0,0);
    if (!patient || !valid) return;
    const controller = new AbortController();
    let timer;
    let count = 0;
    async function check() {
      try {
        const data = await getVisits(account.userId, "payments/" + code, controller.signal);
        if (controller.signal.aborted) return;
        setRow(data);
        setError("");
        if (data.status === "PENDING" && ++count < 30) timer = setTimeout(check, 6000);
      } catch (e) {
        if (!controller.signal.aborted) setError(e.status === 404 ?
          "سفارشی در این حساب پیدا نشد. اگر از بانک برگشته‌اید ابتدا حساب و سابقهٔ پرداخت را بررسی کنید." : e.message);
      }
    }
    void check();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [account?.userId, code, patient, retry, valid]);
  const [title, detail, Icon] = messages[row?.status] ?? messages.REVIEW;
  return <>
    <PublicHeader account={account}/>
    <main className={s.page}>
      <article className={s.card} aria-live="polite">
        {!valid ? <h1>نشانی رسید معتبر نیست</h1> : restoring ? <p>در حال بررسی حساب…</p> :
          !patient ? <><h1>پیگیری پرداخت</h1><p>برای مشاهدهٔ رسید با حساب مراجع پرداخت‌کننده وارد شوید.</p>
            {!account && <Link to={"/login?receipt=" + code}>ورود و مشاهدهٔ رسید</Link>}</> :
            <>
              {!row && !error && <p>در حال دریافت نتیجه از سرور…</p>}
              {row && <>
                <header data-paid={row.status === "PAID"}><Icon/><h1>{title}</h1></header>
                <p>{detail}</p>
                {row.simulated && <strong>آزمایشی، بدون برداشت وجه</strong>}
                <dl>
                  <dt>روان‌شناس</dt><dd>{row.doctor}</dd>
                  <dt>مبلغ سفارش</dt><dd>{row.amount.toLocaleString("fa-IR")} تومان</dd>
                  <dt>بازپرداخت ثبت‌شده</dt><dd>{row.refunded.toLocaleString("fa-IR")} تومان</dd>
                  <dt>زمان ثبت به وقت تهران</dt><dd>{instant(row.createdAt)}</dd>
                  {row.paidAt && <><dt>زمان تأیید</dt><dd>{instant(row.paidAt)}</dd></>}
                  {row.holdUntil && <><dt>پایان مهلت رزرو موقت</dt><dd>{instant(row.holdUntil)}</dd></>}
                  <dt>زمان جلسه</dt><dd>{fa(row.date)}، <bdi>{fa(row.time)}</bdi> تا <bdi>{fa(row.endTime)}</bdi></dd>
                  {row.appointmentId && <><dt>نوبت {fa(row.appointmentId)}</dt><dd>{states[row.appointmentStatus]}</dd></>}
                  <dt>کد پیگیری</dt><dd dir="ltr">{row.code}</dd>
                </dl>
                {row.appointmentStatus === "CANCELLED" && <p>لغو نوبت باعث بازپرداخت خودکار نمی‌شود.</p>}
                <VisitHelp userId={account.userId} code={code} support={row.support}>ثبت درخواست پیگیری مالی</VisitHelp>
              </>}
              {error && <p role="alert">{error} تا روشن شدن وضعیت، پرداخت را تکرار نکنید.</p>}
              <nav>
                <Link to="/patient-dashboard" state={{tab:"payments"}}>سابقهٔ پرداخت</Link>
                {row?.appointmentId && <Link to="/patient-dashboard" state={{tab:"appointments"}}>نوبت‌های من</Link>}
                <button onClick={() => { setError(""); setRetry(v=>v+1); }}><FiRefreshCw/> بررسی دوباره</button>
                {row && <button onClick={() => window.print()}><FiPrinter/> چاپ رسید</button>}
              </nav>
            </>}
      </article>
    </main>
  </>;
}
PaymentResult.propTypes = { account:PropTypes.object, restoring:PropTypes.bool };
