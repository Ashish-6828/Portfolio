import React, { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { PORTFOLIO_URL, TOKEN_KEY, adminApi } from "../utils/adminApi";
import { LoginPage } from "./LoginPage";
import { OverviewTab } from "./OverviewTab";
import { ThemesTab } from "./ThemesTab";
import { ProfileTab } from "./ProfileTab";
import { AboutTab } from "./AboutTab";
import { FeaturedTab } from "./FeaturedTab";
import { WorkbenchTab } from "./WorkbenchTab";
import { SkillsTab } from "./SkillsTab";
import { ExperienceTab } from "./ExperienceTab";
import { ContactTab } from "./ContactTab";
import { EnquiriesTab } from "./EnquiriesTab";
import { ChatbotTab } from "./ChatbotTab";
import { SystemTab } from "./SystemTab";

function ProtectedRoute({ status, children }) {
  if (status === "checking") {
    return (
      <div className="login-wrap">
        <div className="login-card" style={{ textAlign: "center" }}>
          <div className="brand-title" style={{ marginBottom: 8 }}>&lt;Ashish/K&gt;</div>
          <p className="login-sub" style={{ margin: 0 }}>Verifying admin session...</p>
        </div>
      </div>
    );
  }
  if (status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }
  return children;
}

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/themes": "Appearance & Themes",
  "/enquiries": "Enquiries Inbox",
  "/profile": "Profile, Hero & Meta",
  "/about": "About & Marquee",
  "/featured": "Featured Projects",
  "/workbench": "Workbench Projects",
  "/skills": "Skills & 3D Keyboard",
  "/experience": "Experience & Education",
  "/contact": "Links, Contact & Footer",
  "/chatbot": "AI Chatbot (Lakshmi)",
  "/system": "Security & Backup"
};

export function AdminApp() {
  const navigate = useNavigate();
  const location = useLocation();

  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [authStatus, setAuthStatus] = useState(() =>
    localStorage.getItem(TOKEN_KEY) ? "checking" : "unauthenticated"
  );
  const [adminUser, setAdminUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [themes, setThemes] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastState, setToastState] = useState({ show: false, msg: "", err: false });
  const timerRef = useRef(0);

  const toast = useCallback((msg, err = false) => {
    setToastState({ show: true, msg, err });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToastState(prev => ({ ...prev, show: false })), 3200);
  }, []);

  const logout = useCallback(
    (notify = true) => {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setAdminUser(null);
      setPortfolio(null);
      setOverview(null);
      setEnquiries([]);
      setAuthStatus("unauthenticated");
      navigate("/login", { replace: true });
      if (notify) toast("Logged out");
    },
    [navigate, toast]
  );

  const loadAll = useCallback(async () => {
    const [me, ov, pf, eq] = await Promise.all([
      adminApi("/api/auth/me", {}, () => logout(false)),
      adminApi("/api/admin/overview", {}, () => logout(false)),
      adminApi("/api/admin/portfolio", {}, () => logout(false)),
      adminApi("/api/admin/enquiries", {}, () => logout(false))
    ]);
    setAdminUser(me.user);
    setOverview(ov);
    setPortfolio(pf.data);
    setThemes(pf.themes || []);
    setEnquiries(eq.enquiries || []);
    setAuthStatus("authenticated");
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setAuthStatus("unauthenticated");
      return;
    }
    setAuthStatus("checking");
    loadAll().catch(() => {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
      setAdminUser(null);
      setPortfolio(null);
      setAuthStatus("unauthenticated");
    });
  }, [token, loadAll]);

  async function handleLogin(email, password) {
    const res = await adminApi("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, username: email, password })
    });
    localStorage.setItem(TOKEN_KEY, res.token);
    setAdminUser(res.user);
    setToken(res.token);
    navigate("/dashboard", { replace: true });
    toast(`Signed in as ${res.user.email || res.user.username}`);
  }

  async function handleSaveSection(key, value, message) {
    await adminApi(
      `/api/admin/section/${key}`,
      { method: "PUT", body: JSON.stringify({ value }) },
      () => logout(false)
    );
    setPortfolio(prev => ({ ...prev, [key]: value }));
    const ov = await adminApi("/api/admin/overview", {}, () => logout(false));
    setOverview(ov);
    if (message) toast(message);
  }

  async function handleUpdateTheme(body) {
    const res = await adminApi(
      "/api/admin/theme",
      { method: "PUT", body: JSON.stringify(body) },
      () => logout(false)
    );
    setPortfolio(prev => ({ ...prev, settings: res.settings }));
    const ov = await adminApi("/api/admin/overview", {}, () => logout(false));
    setOverview(ov);
    return res;
  }

  async function handleEnquiryStatus(id, status) {
    await adminApi(
      `/api/admin/enquiries/${id}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      () => logout(false)
    );
    await loadAll();
  }

  async function handleEnquiryDelete(id) {
    await adminApi(`/api/admin/enquiries/${id}`, { method: "DELETE" }, () => logout(false));
    await loadAll();
  }

  const handleNavigateTab = useCallback(
    tabId => {
      const target = tabId === "overview" ? "/dashboard" : `/${tabId}`;
      navigate(target);
      setSidebarOpen(false);
    },
    [navigate]
  );

  const unread = enquiries.filter(e => e.status === "unread").length;
  const navGroups = [
    {
      label: "General",
      items: [
        { to: "/dashboard", label: "Dashboard" },
        { to: "/themes", label: "Appearance & Themes" },
        { to: "/enquiries", label: "Enquiries Inbox", badge: unread || null }
      ]
    },
    {
      label: "Portfolio Content",
      items: [
        { to: "/profile", label: "Profile, Hero & Meta" },
        { to: "/about", label: "About & Marquee" },
        { to: "/featured", label: "Featured Projects" },
        { to: "/workbench", label: "Workbench Projects" },
        { to: "/skills", label: "Skills & 3D Keyboard" },
        { to: "/experience", label: "Experience & Education" },
        { to: "/contact", label: "Links, Contact & Footer" }
      ]
    },
    {
      label: "System",
      items: [
        { to: "/chatbot", label: "AI Chatbot (Lakshmi)" },
        { to: "/system", label: "Security & Backup" }
      ]
    }
  ];

  const pageTitle = ROUTE_TITLES[location.pathname] || "Dashboard";

  const dashboardLayout = portfolio ? (
    <div className="layout">
      <aside className={`sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="brand">
          <span className="brand-title">{portfolio.meta?.logo || "<Ashish/K>"}</span>
          <span className="brand-badge">ADMIN</span>
        </div>
        {navGroups.map(g => (
          <div className="nav-group" key={g.label}>
            <div className="nav-group-label">{g.label}</div>
            {g.items.map(it => (
              <NavLink
                key={it.to}
                to={it.to}
                className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span>{it.label}</span>
                {it.badge ? <span className="nav-pill">{it.badge}</span> : null}
              </NavLink>
            ))}
          </div>
        ))}
        <div className="sidebar-foot">
          <a className="btn" href={PORTFOLIO_URL} target="_blank" rel="noopener">
            Open Live Portfolio ↗
          </a>
          <button className="btn btn-danger" type="button" onClick={() => logout()}>
            Logout
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="btn btn-sm mobile-toggle"
              type="button"
              onClick={() => setSidebarOpen(s => !s)}
            >
              ☰
            </button>
            <h1>{pageTitle}</h1>
          </div>
          <div className="topbar-actions">
            {(adminUser?.email || adminUser?.username) && (
              <span className="chip">{adminUser.email || adminUser.username}</span>
            )}
            <span className="chip">Theme: {overview?.stats?.activeTheme || ""}</span>
            <a className="btn btn-sm" href={PORTFOLIO_URL} target="_blank" rel="noopener">
              Preview Frontend ↗
            </a>
          </div>
        </header>

        <main className="content">
          <Routes>
            <Route path="/dashboard" element={<OverviewTab overview={overview} onNavigate={handleNavigateTab} />} />
            <Route
              path="/themes"
              element={
                <ThemesTab portfolio={portfolio} themes={themes} onUpdateTheme={handleUpdateTheme} toast={toast} />
              }
            />
            <Route
              path="/enquiries"
              element={
                <EnquiriesTab
                  enquiries={enquiries}
                  onSetStatus={handleEnquiryStatus}
                  onDelete={handleEnquiryDelete}
                  toast={toast}
                />
              }
            />
            <Route
              path="/profile"
              element={
                <ProfileTab
                  portfolio={portfolio}
                  onSaveSection={handleSaveSection}
                  toast={toast}
                  onUnauthorized={() => logout(false)}
                />
              }
            />
            <Route
              path="/about"
              element={<AboutTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/featured"
              element={
                <FeaturedTab
                  portfolio={portfolio}
                  onSaveSection={handleSaveSection}
                  toast={toast}
                  onUnauthorized={() => logout(false)}
                />
              }
            />
            <Route
              path="/workbench"
              element={<WorkbenchTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/skills"
              element={<SkillsTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/experience"
              element={<ExperienceTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/contact"
              element={<ContactTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/chatbot"
              element={<ChatbotTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
            />
            <Route
              path="/system"
              element={<SystemTab onReload={loadAll} onUnauthorized={() => logout(false)} toast={toast} />}
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  ) : null;

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            authStatus === "authenticated" ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onLogin={handleLogin} toast={toast} />
            )
          }
        />
        <Route
          path="/*"
          element={<ProtectedRoute status={authStatus}>{dashboardLayout}</ProtectedRoute>}
        />
      </Routes>

      <div className={`toast${toastState.show ? " show" : ""}${toastState.err ? " err" : ""}`} aria-live="polite">
        {toastState.msg}
      </div>
    </>
  );
}
