import { Component, lazy, Suspense, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import Landing from "./pages/Landing/Landing";
import PublicHeader from "./pages/Landing/PublicHeader";
import Login from "./pages/Auth/Login/Login";
import Signup from "./pages/Auth/Signup/Signup";
import PhoneVerification from "./pages/Auth/PhoneVerification/PhoneVerification";

import "./App.css";

const Admin = lazy(() => import('./pages/Admin/Admin'));
const DemoWorkspace = lazy(() => import("./demo/DemoWorkspace"));

class ScreenBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? (
      <main role="alert">
        <p>نمایش این صفحه امکان‌پذیر نیست.</p>
        <button onClick={() => window.location.reload()}>بارگذاری دوباره</button>
        <a href="/">بازگشت به خانه</a>
      </main>
    ) : this.props.children;
  }
}

ScreenBoundary.propTypes = { children: PropTypes.node.isRequired };

function App() {
  const [onboardingAnswers, setOnboardingAnswers] = useState(null);

  const location = useLocation();
  if (location.pathname.replace(/\/+$/, "") === "/admin") {
    return <ScreenBoundary><Suspense fallback={<main role="status">در حال بارگذاری…</main>}><Admin /></Suspense></ScreenBoundary>;
  }

  const renderRoutes = (workspace = {}) => (
    <Routes>
      <Route path="/" element={<Landing account={workspace.account} />} />
      <Route path="/doctors" element={<Landing key="doctors" page="doctors" account={workspace.account} />} />
      <Route path="/workshops" element={<Landing key="workshops" page="workshops" account={workspace.account} />} />
      <Route path="/workshops/:id" element={<Landing key={location.pathname} page="workshops" account={workspace.account} />} />
      <Route path="/podcasts" element={<Landing key="podcasts" page="podcasts" account={workspace.account} />} />
      <Route path="/podcasts/:id" element={<Landing key={location.pathname} page="podcasts" account={workspace.account} />} />
      <Route element={<><PublicHeader key={location.pathname} account={workspace.account} /><Outlet /></>}>
        <Route path="/professional" element={workspace.professional ?? <Navigate to="/login" replace />} />
        <Route path="/login" element={workspace.login ?? <Login />} />
        <Route
          path="/signup"
          element={workspace.destination ? <Navigate to={workspace.destination} replace /> : <Signup onComplete={setOnboardingAnswers} verification={workspace.signup} />}
        />
        <Route
          path="/signup/details"
          element={
            workspace.destination ? <Navigate to={workspace.destination} replace /> : onboardingAnswers === null ? (
              <Navigate to="/signup" replace />
            ) : (
              <PhoneVerification mode="signup" {...workspace.signup} {...onboardingAnswers} />
            )
          }
        />
      </Route>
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
    <ScreenBoundary><div className="app">
        <Suspense fallback={<div className="loading-container"><div className="spinner" /></div>}>
          <DemoWorkspace
            renderRoutes={renderRoutes}
            clearOnboarding={() => setOnboardingAnswers(null)}
          />
        </Suspense>
    </div></ScreenBoundary>
  );
}

export default App;
