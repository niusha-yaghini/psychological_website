import { openHelp } from "../Help/content";
import { useState } from "react";
import PropTypes from "prop-types";
import { FiHelpCircle } from "react-icons/fi";
import { visitAction } from "../../services/visits";
import { toPersianDigits } from "../../utils/digits";
import s from "./VisitHelp.module.css";

export default function VisitHelp({ userId, code, appointmentId, issue, children, support }) {
  const [ticket, setTicket] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = support ?? ticket;
  if (!userId) return null;
  async function open() {
    setBusy(true);
    setError("");
    try {
      setTicket(await visitAction(userId, "visit-help", code ? { kind:"payment", code } :
        { kind:"appointment", appointmentId, issue }));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className={s.help}>
    {current ? <span role="status">درخواست {toPersianDigits(current.id)}‌
      {current.resolvedAt ? " پاسخ داده شد. " + current.resolution : " در حال پیگیری است. پاسخ در بخش پیگیری در دسترس است."}</span> :
      <button type="button" onClick={open} disabled={busy}><FiHelpCircle aria-hidden="true"/>{busy ? "در حال ثبت…" : children}</button>}
    {current&&<button type="button" onClick={()=>openHelp("tickets",current.id)}>پیگیری و مشاهدهٔ پاسخ</button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
VisitHelp.propTypes = {
  userId: PropTypes.number, code: PropTypes.string, appointmentId: PropTypes.number,
  issue: PropTypes.string, children: PropTypes.node, support: PropTypes.object,
};
