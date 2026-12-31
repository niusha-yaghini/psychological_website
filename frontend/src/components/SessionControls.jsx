import { openHelp } from "./Help/content";
import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { protectedRequest } from "../services/auth.service";
import styles from "./SessionControls.module.css";

export default function SessionControls({ userId }) {
  const [info, setInfo] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    protectedRequest(userId, "sessions", { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setInfo(data); })
      .catch(() => { if (!controller.signal.aborted) setMessage("دریافت اطلاعات نشست‌ها انجام نشد."); });
    return () => controller.abort();
  }, [userId]);
  async function revoke() {
    setSaving(true);
    try {
      await protectedRequest(userId, "sessions/revoke-others", { method: "POST", body: "{}" });
      setInfo({ ...info, others: 0 });
      setMessage("نشست‌های دیگر بسته شدند.");
    } catch {
      setMessage("خروج از دستگاه‌های دیگر انجام نشد. دوباره تلاش کنید.");
    } finally { setSaving(false); }
  }
  return <section className={styles.box}>
    <h3>نشست‌های ورود</h3>
    {info?.expiresAt && <p>اعتبار این نشست تا {new Date(info.expiresAt).toLocaleString("fa-IR", { timeZone: "Asia/Tehran", dateStyle: "short", timeStyle: "short" })} به وقت تهران</p>}
    {info && <p>تعداد نشست‌های دیگر شما ‌{info.others.toLocaleString("fa-IR")}</p>}
    {!!info?.others && <button type="button" disabled={saving} onClick={revoke}>خروج از سایر نشست‌ها</button>}
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
      <button type="button" onClick={()=>openHelp("phone")}>تغییر شمارهٔ ورود</button>
      <button type="button" onClick={()=>openHelp("tickets")}>پیگیری درخواست‌ها</button>
    </div>
    <div role="status">{message}</div>
  </section>;
}
SessionControls.propTypes = { userId: PropTypes.number.isRequired };

