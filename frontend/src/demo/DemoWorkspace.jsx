import { bookingFailureMessage } from "./bookingAvailability";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Login from "../pages/Auth/Login/Login";
import PatientDashboard from "../pages/PatientDashboard/PatientDashboard";
import DoctorDashboard from "../pages/DrDashboard/DrDashboard";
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
  const [viewPreferences, setViewPreferences] = useState({});
  const navigate = useNavigate();

  const logout = () => {
    clearDemoSelection(sessionStorage);
    active.current = null;
    setAccount(null);
    setData(null);
    setError("");
    setBookingError("");
    setViewPreferences({});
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

  const login = async (phone) => {
    const match = await loginDemo(phone);
    saveDemoSelection(sessionStorage, phone);
    const selection = { phone, data: null };
    active.current = selection;
    clearOnboarding();
    setData(null);
    setViewPreferences({});
    setAccount(match);
    navigate(match.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard", { replace: true });
    void refresh(selection);
    return true;
  };

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const phone = readDemoSelection(sessionStorage);
      try {
        if (!phone) return;
        const match = await loginDemo(phone);
        const snapshot = await fetchWorkspace(phone);
        if (cancelled) return;
        active.current = { phone, data: snapshot };
        setData(snapshot);
        setAccount(match);
      } catch {
        if (!cancelled) clearDemoSelection(sessionStorage);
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
        if (active.current === selection) setBookingError(bookingFailureMessage(error.code));
        return false;
      }
      if (selection !== active.current) return false;
      selection.data = snapshot;
      setData(snapshot);
      setError("");
      return true;
    }).catch(() => {
      if (selection === active.current) setError("ذخیره تغییرات امکان‌پذیر نیست. دوباره تلاش کنید.");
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

  useEffect(() => {
    if (!account) return;
    const selection = active.current;
    let stopped = false;
    let timer;
    async function poll() {
      queue.current = queue.current.then(async () => {
        if (stopped || selection !== active.current) return;
        try {
          const snapshot = await fetchWorkspace(selection.phone);
          if (stopped || selection !== active.current) return;
          const recoveringInitialLoad = !selection.data;
          selection.data = snapshot;
          setData(snapshot);
          if (recoveringInitialLoad) setError("");
        } catch {
          // Keep the last snapshot. The next poll retries without hiding action errors.
        }
      });
      await queue.current;
      if (!stopped) timer = setTimeout(poll, 15_000);
    }
    timer = setTimeout(poll, 15_000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [account]);

  const routes = { login: <Login onDemoLogin={login} /> };
  if (restoring) {
    const loading = <p role="status">در حال بررسی ورود نمایشی…</p>;
    return renderRoutes({ login: loading, patient: loading, doctor: loading });
  }
  if (!account) return renderRoutes(routes);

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
      if (key === "notificationCreatedAt" || key === "readNotificationIds") {
        setViewPreferences((previous) => ({ ...previous, [key]: typeof update === "function" ? update(previous[key]) : update }));
        return;
      }
      return commit((fresh) => preferenceCommands(fresh.preferences, key, update));
    };
    const shared = {
      ...data,
      changeAppointmentStatus,
      setAppointments: (update) => commit((fresh) => appointmentCommands(fresh.appointments, update)),
      setNotifications: (update) => commit((fresh) => notificationCommands(fresh.notifications, update)),
      preferences: { ...data.preferences, ...viewPreferences },
      updatePreference,
      onLogout: logout,
    };
    dashboard = (
      <>
        {error && <p role="alert" dir="rtl">{error}</p>}
        {account.role === "PATIENT" ? (
          <PatientDashboard key={account.userId} {...shared}
            loadBookingSlots={loadBookingSlots}
            bookingError={bookingError}
            clearBookingError={() => setBookingError("")}
            setExercises={(update) => commit((fresh) => progressCommands(fresh.exerciseGroups, update))}
            saveProfile={(row) => commit(() => [{ kind: "profile", row }])}
          />
        ) : (
          <DoctorDashboard key={account.userId} {...shared}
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
