import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import VisitHelp from "./VisitHelp";
import s from "./VisitOptions.module.css";

function Preview() {
  const video = useRef(null);
  const meter = useRef(null);
  const [error,setError] = useState("");
  useEffect(() => {
    let stream, context, frame, stopped = false;
    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      if (context && context.state !== "closed") void context.close();
    };
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio:true, video:true });
        if (stopped) return stop();
        video.current.srcObject = stream;
        context = new AudioContext();
        const analyser = context.createAnalyser();
        context.createMediaStreamSource(stream).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        const update = () => {
          if (stopped) return;
          analyser.getFloatTimeDomainData(samples);
          meter.current.value = Math.sqrt(samples.reduce((sum,x) => sum+x*x,0)/samples.length)*6;
          frame = requestAnimationFrame(update);
        };
        update();
      } catch {
        if (!stopped) setError("دسترسی ممکن نشد. اتصال دستگاه‌ها و مجوز دوربین و میکروفن مرورگر را بررسی کنید.");
        stop();
      }
    }
    void start();
    return stop;
  },[]);
  if (error) return <p role="alert">{error}</p>;
  return <>
    <video muted playsInline autoPlay ref={video} aria-label="پیش‌نمایش دوربین"/>
    <label>صحبت کنید و حرکت نشانگر صدا را بررسی کنید.<meter ref={meter} max="1" value="0"/></label>
  </>;
}

export default function DeviceCheck({userId, appointmentId, ongoing, ready, refresh}) {
  const [open,setOpen] = useState(false);
  const checked = useRef(false);
  useEffect(() => {
    if (ongoing && !ready && !checked.current) {
      checked.current = true;
      void refresh?.();
    }
  },[ongoing, ready, refresh]);
  useEffect(() => {
    const close = () => { if (document.hidden) setOpen(false); };
    document.addEventListener("visibilitychange", close);
    return () => document.removeEventListener("visibilitychange",close);
  },[]);
  return <div className={s.actions} style={{maxWidth:"19rem",textAlign:"start",marginBottom:12}}>
    <button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "پایان آزمایش" : "آزمایش دوربین و میکروفن"}</button>
    {open && <div className={s.options}>
      آزمایش روی همین دستگاه انجام می‌شود. صدا و تصویر ذخیره یا ارسال نمی‌شود.
      <Preview/>
    </div>}
    {ongoing && <div className={s.options}>
      {!ready && <><p>جلسه شروع شده اما لینک هنوز آماده نیست.</p>
        {refresh && <button onClick={refresh}>دریافت دوبارهٔ لینک</button>}</>}
      <VisitHelp userId={userId} appointmentId={appointmentId} issue={ready ? "CONNECTION" : "LINK"}>
        {ready ? "گزارش مشکل اتصال" : "پیگیری لینک با پشتیبانی"}
      </VisitHelp>
    </div>}
  </div>;
}
DeviceCheck.propTypes = {userId:PropTypes.number, appointmentId:PropTypes.number, ongoing:PropTypes.bool,
  ready:PropTypes.bool, refresh:PropTypes.func};
