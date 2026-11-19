import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing/Landing";
import Login from "./pages/Auth/Login/Login";
import Signup from "./pages/Auth/Signup/Signup";
import PhoneVerification from "./pages/Auth/PhoneVerification/PhoneVerification";
import PatientDashboard from "./pages/PatientDashboard/PatientDashboard";
import DoctorDashboard from "./pages/DrDashboard/DrDashboard";

import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onboardingAnswers, setOnboardingAnswers] = useState(null);

  // ===== بررسی وضعیت لاگین =====
  useEffect(() => {
    const loggedIn = localStorage.getItem("userLoggedIn");
    if (loggedIn) {
      try {
        const userData = JSON.parse(loggedIn);
        setUser({
          ...userData,
          role: userData.role || "patient", // پیش‌فرض: مشتری
        });
      } catch (error) {
        console.error("خطا در خواندن اطلاعات کاربر:", error);
      }
    }
    setLoading(false);
  }, []);

  // ===== خروج از حساب =====
  const handleLogout = () => {
    localStorage.removeItem("userLoggedIn");
    setUser(null);
  };

  // ===== نمایش لودینگ =====
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="app">
      <Routes>
        {/* صفحه اصلی */}
        <Route path="/" element={<Landing />} />
        {/* صفحات احراز هویت */}
        <Route path="/login" element={<Login />} />
        <Route
          path="/signup"
          element={<Signup onComplete={setOnboardingAnswers} />}
        />
        <Route
          path="/signup/details"
          element={
            onboardingAnswers === null ? (
              <Navigate to="/signup" replace />
            ) : (
              <PhoneVerification mode="signup" answers={onboardingAnswers} />
            )
          }
        />
        {/* ===== پنل مشتری ===== */}
        <Route
          path="/patient-dashboard"
          element={
            user ? (
              <PatientDashboard user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* ===== پنل روانشناس (برای آینده) ===== */}
        <Route
          path="/doctor-dashboard"
          element={
            user && user.role === "doctor" ? (
              <DoctorDashboard user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* اگر مسیر اشتباه بود */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
