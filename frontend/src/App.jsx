import { lazy, Suspense, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing/Landing";
import Login from "./pages/Auth/Login/Login";
import Signup from "./pages/Auth/Signup/Signup";
import PhoneVerification from "./pages/Auth/PhoneVerification/PhoneVerification";

import "./App.css";

const DemoWorkspace = import.meta.env.DEV
  ? lazy(() => import("./demo/DemoWorkspace"))
  : null;

function App() {
  const [onboardingAnswers, setOnboardingAnswers] = useState(null);

  const renderRoutes = (workspace = {}) => (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={workspace.login ?? <Login />} />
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
      <Route
        path="/patient-dashboard"
        element={workspace.patient ?? <Navigate to="/login" replace />}
      />
      <Route
        path="/doctor-dashboard"
        element={workspace.doctor ?? <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  return (
    <div className="app">
      {DemoWorkspace ? (
        <Suspense fallback={<div className="loading-container"><div className="spinner" /></div>}>
          <DemoWorkspace
            renderRoutes={renderRoutes}
            clearOnboarding={() => setOnboardingAnswers(null)}
          />
        </Suspense>
      ) : renderRoutes()}
    </div>
  );
}

export default App;
