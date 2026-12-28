import { useEffect, useState } from "react";
import styles from "./Feedback.module.css";



export default function Feedback() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let timer;
    const onMessage = event => {
      clearTimeout(timer);
      setMessage(event.detail);
      timer = setTimeout(() => setMessage(""), 6500);
    };
    window.addEventListener("rk-feedback", onMessage);
    return () => { clearTimeout(timer); window.removeEventListener("rk-feedback", onMessage); };
  }, []);
  return <div role="status" aria-live="polite" dir="rtl">
    {message && <div className={styles.notice}>{message}
      <button type="button" aria-label="بستن پیام" onClick={() => setMessage("")}>×</button>
    </div>}
  </div>;
}

