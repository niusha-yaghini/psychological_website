import { receiptReturn } from "../services/visits";
import Feedback from "../components/Feedback";
import { doctorReturn } from "../pages/Landing/doctorPaths";
import { demo, session, logoutAccount, requestCode, verifyCode } from "../services/auth.service";
import { bookingFailureMessage } from "./bookingAvailability";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Login from "../pages/Auth/Login/Login";
import { lazy } from "react";
const Professional = lazy(() => import("../pages/Professional/Professional"));
const PatientDashboard = lazy(() => import("../pages/PatientDashboard/PatientDashboard"));
const DoctorDashboard = lazy(() => import("../pages/DrDashboard/DrDashboard"));
import { fetchBookingSlots, fetchWorkspace, loginDemo } from "./workspace.service";
import { clearDemoSelection, readDemoSelection, saveDemoSelection } from "./demoSession";
import { appointmentCommands, notificationCommands, patientCommands, preferenceCommands, progressCommands, submitAppointmentStatus } from "./workspaceCommands";

export default function DemoWorkspace({ renderRoutes, clearOnboarding }) {
  const active = useRef(null);
  const queue = useRef(Promise.resolve());
  const [account, setAccount] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const [bookingError, setBookingError] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const logout = async () => {
    if (demo) clearDemoSelection(sessionStorage);
    else {
      try { await logoutAccount(account?.userId); }
      catch { setError("خروج انجام نشد. دوباره تلاش کنید."); return; }
    }
    active.current = null;
    setAccount(null);
    setData(null);
    setError("");
    setBookingError("");
    clearOnboarding();
    window.location.replace("/");
  };

  const refresh = (selection) => {
    queue.current = queue.current.then(async () => {
      if (!selection || active.current !== selection) return;
      try {
        const snapshot = await fetchWorkspace(selection.phone);
        if (active.current !== selection) return;
        selection.data = snapshot;
        setData(snapshot);
        setError("");
      } catch {
        if (active.current === selection) setError("دریافت داده‌های پنل امکان‌پذیر نیست.");
      }
    });
    return queue.current;
  };

  const enter = (match, phone) => {
    if (demo) saveDemoSelection(sessionStorage, phone);
    const selection = { phone, data: null };
    setError("");
    setStale(false);
    active.current = selection;
    clearOnboarding();
    setData(null);
    setAccount(match);
    const id = location.state?.workshopId;
    const afterLogin = (match.role === "PATIENT" && receiptReturn(location.search)) || doctorReturn(location.search) || (Number.isSafeInteger(id) && id > 0 ? "/workshops/" + id : null);
    navigate(match.limited ? "/professional" : afterLogin || (match.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard"), { replace: true });
    return true;
  };

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      let phone = demo ? readDemoSelection(sessionStorage) : null;
      try {
        if (demo && !phone) return;
        const match = demo ? await loginDemo(phone) : await session();
        if (!demo) phone = match.userId;
        if (cancelled) return;
        active.current = { phone, data: null };
        setAccount(match);
      } catch (error) {
        if (!cancelled && demo) clearDemoSelection(sessionStorage);
        if (!cancelled && !demo && error.status !== 401) setError(error.message);
      } finally {
        if (!cancelled) setRestoring(false);
      }
    }
    void restore();
    return () => { cancelled = true; };
  }, []);

  const loadBookingSlots = useCallback(signal => fetchBookingSlots(active.current?.phone, signal), []);

  const commit = (getCommands) => {
    const selection = active.current;
    queue.current = queue.current.then(async () => {
      if (selection !== active.current || !selection?.data) return false;
      const commands = getCommands(selection.data);
      if (!commands.length) return false;
      const booking = commands.some(command => command.kind === "booking");
      if (booking) setBookingError("");
      let snapshot;
      try {
        snapshot = await fetchWorkspace(selection.phone, commands);
      } catch (error) {
        if (!booking) throw error;
        if (active.current === selection) setBookingError(demo || error.code?.endsWith("OVERLAP") ? bookingFailureMessage(error.code) : error.message);
        return false;
      }
      if (selection !== active.current) return false;
      selection.data = snapshot;
      setData(snapshot);
      setError("");
      return true;
    }).catch(error => {
      if (selection === active.current) setError(error.status ? error.message : "ذخیره تغییرات امکان‌پذیر نیست. دوباره تلاش کنید.");
      return false;
    });
    return queue.current;
  };

  const changeAppointmentStatus = (appointmentId, expectedStatus, status, cancelReason) => {
    const selection = active.current;
    queue.current = queue.current.then(async () => {
      if (selection !== active.current || !selection?.data) return false;
      const result = await submitAppointmentStatus(
        selection.data.appointments, { appointmentId, expectedStatus, status, cancelReason },
        commands => fetchWorkspace(selection.phone, commands),
        () => fetchWorkspace(selection.phone),
      );
      if (selection !== active.current) return false;
      if (result.snapshot) {
        selection.data = result.snapshot;
        setData(result.snapshot);
      }
      const messages = {
        "already-applied": "این وضعیت قبلاً ثبت شده است.",
        conflict: "وضعیت نوبت تغییر کرده است. دوباره بررسی کنید.",
        failed: "ذخیره تغییرات امکان‌پذیر نیست. دوباره تلاش کنید.",
      };
      setError(messages[result.outcome] ?? "");
      return result.outcome === "applied";
    });
    return queue.current;
  };

  const dashboardActive = ["/patient-dashboard", "/doctor-dashboard"].includes(location.pathname.replace(/\/+$/, "").toLowerCase());
  useEffect(() => {
    if (!account || account.limited || !dashboardActive) return;
    const selection = active.current;
    let stopped = false;
    let timer;
    let loading = false;
    async function poll() {
      if (loading || stopped) return;
      clearTimeout(timer);
      if (document.hidden) { timer = setTimeout(poll, 15_000); return; }
      loading = true;
      queue.current = queue.current.then(async () => {
        if (stopped || selection !== active.current) return;
        try {
          const snapshot = await fetchWorkspace(selection.phone);
          if (stopped || selection !== active.current) return;
          const recoveringInitialLoad = !selection.data;
          selection.data = snapshot;
          setData(snapshot);
          setStale(false);
          if (recoveringInitialLoad) setError("");
        } catch {
          if (!stopped && !selection.data) setError("دریافت داده‌های پنل امکان‌پذیر نیست.");
          else if (!stopped) setStale(true);
        }
      });
      await queue.current;
      loading = false;
      if (!stopped) timer = setTimeout(poll, 15_000);
    }
    timer = setTimeout(poll, 0);
    document.addEventListener('visibilitychange', poll);
    return () => {
      document.removeEventListener('visibilitychange', poll);
      stopped = true;
      clearTimeout(timer);
    };
  }, [account, dashboardActive]);

  const verification = purpose => ({
    onRequestCode: phone => requestCode(phone, purpose),
    onVerified: async input => {
      const match = await verifyCode({ ...input, purpose });
      enter(match, match.userId);
    },
  });
  const routes = demo
    ? { login: <Login onDemoLogin={async phone => enter(await loginDemo(phone), phone)} /> }
    : { professional:<Professional verification={verification("professional")} />, login: <>{!account && error && <p role="alert">{error}</p>}<Login {...verification("login")} /></>, signup: verification("signup") };
  if (restoring) {
    const loading = <p role="status">در حال بررسی ورود…</p>;
    return renderRoutes({ restoring:true, professional:loading, login: loading, patient: loading, doctor: loading });
  }
  if (!account) return renderRoutes(routes);

  routes.account = demo ? { ...account, demoId: active.current.phone } : account;
  if (!demo) {
    routes.destination = account.limited ? "/professional" : (account.role === "PATIENT" && receiptReturn(location.search)) || doctorReturn(location.search) ||
      (account.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard");
    routes.login = <Navigate to={routes.destination} replace />;
    if (account.limited) return renderRoutes({ ...routes, doctor:routes.login, patient:routes.login,
      professional:<Professional key={account.userId} account={account} logout={logout}/> });
    routes.professional = routes.login;
  }
  let dashboard;
  if (!data) {
    dashboard = error ? (
      <main lang="fa" dir="rtl">
        <p role="alert">{error}</p>
        <button type="button" onClick={() => refresh(active.current)}>تلاش دوباره</button>
        <button type="button" onClick={logout}>بازگشت به ورود</button>
      </main>
    ) : <p role="status">در حال دریافت داده‌های پنل…</p>;
  } else {
    const updatePreference = (key, update) => {
      return commit((fresh) => preferenceCommands(fresh.preferences, key, update));
    };
    const shared = {
      ...data,
      userId: demo ? undefined : account.userId,
      changeAppointmentStatus,
      setAppointments: (update) => commit((fresh) => appointmentCommands(fresh.appointments, update)),
      setNotifications: (update) => commit((fresh) => notificationCommands(fresh.notifications, update)),
      preferences: data.preferences,
      updatePreference,
      onLogout: logout,
    };
    dashboard = (
      <>
        <Feedback />
        {stale && <p role="status">به‌روزرسانی پنل انجام نشد. تلاش دوباره ادامه دارد.</p>}
        {error && <p role="alert" dir="rtl">{error}</p>}
        {account.role === "PATIENT" ? (
          <PatientDashboard refreshVisits={() => refresh(active.current)} key={account.userId} {...shared}
            loadBookingSlots={loadBookingSlots}
            bookingError={bookingError}
            clearBookingError={() => setBookingError("")}
            setExercises={(update) => commit((fresh) => progressCommands(fresh.exerciseGroups, update))}
            saveProfile={(row) => commit(() => [{ kind: "profile", row }])}
          />
        ) : (
          <DoctorDashboard reviewExercise={(appointmentId,ex)=>commit(()=>[{kind:"exercise-review",row:{appointmentId,id:ex.id,version:ex.version}}])} key={account.userId} {...shared}
            saveSchedule={row => commit(() => [{ kind: "schedule", row }])}
            saveProfile={row => commit(() => [{ kind: "doctor-profile", row }])}
            setPatients={(update) => commit((fresh) => patientCommands(fresh.patients, update))}
          />
        )}
      </>
    );
  }
  routes[account.role === "PATIENT" ? "patient" : "doctor"] = dashboard;
  return renderRoutes(routes);
}

DemoWorkspace.propTypes = {
  renderRoutes: PropTypes.func.isRequired,
  clearOnboarding: PropTypes.func.isRequired,
};
