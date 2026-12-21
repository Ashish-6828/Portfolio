import React, { useCallback, useEffect, useRef, useState } from "react";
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

export function AdminApp() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [tab, setTab] = useState("overview");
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
      setPortfolio(null);
      if (notify) toast("Logged out");
    },
    [toast]
  );

  const loadAll = useCallback(async () => {
    const [ov, pf, eq] = await Promise.all([
      adminApi("/api/admin/overview", {}, () => logout(false)),
      adminApi("/api/admin/portfolio", {}, () => logout(false)),
      adminApi("/api/admin/enquiries", {}, () => logout(false))
    ]);
    setOverview(ov);
    setPortfolio(pf.data);
    setThemes(pf.themes || []);
    setEnquiries(eq.enquiries || []);
  }, [logout]);

  useEffect(() => {
    if (token) {
      loadAll().catch(() => {});
    }
  }, [token, loadAll]);

  async function handleLogin(username, password) {
    const res = await adminApi("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    toast("Welcome back!");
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

  const unread = enquiries.filter(e => e.status === "unread").length;
  const navGroups = [
    {
      label: "General",
      items: [
        { id: "overview", label: "Dashboard" },
        { id: "themes", label: "Appearance & Themes" },
        { id: "enquiries", label: "Enquiries Inbox", badge: unread || null }
      ]
    },
    {
      label: "Portfolio Content",
      items: [
        { id: "profile", label: "Profile, Hero & Meta" },
        { id: "about", label: "About & Marquee" },
        { id: "featured", label: "Featured Projects" },
        { id: "workbench", label: "Workbench Projects" },
        { id: "skills", label: "Skills & 3D Keyboard" },
        { id: "experience", label: "Experience & Education" },
        { id: "contact", label: "Links, Contact & Footer" }
      ]
    },
    {
      label: "System",
      items: [
        { id: "chatbot", label: "AI Chatbot (Lakshmi)" },
        { id: "system", label: "Security & Backup" }
      ]
    }
  ];

  const tabTitle = navGroups.flatMap(g => g.items).find(i => i.id === tab)?.label || "Dashboard";

  return (
    <>
      {!token || !portfolio ? (
        <LoginPage onLogin={handleLogin} toast={toast} />
      ) : (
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
                  <button
                    key={it.id}
                    className={`nav-item${tab === it.id ? " active" : ""}`}
                    onClick={() => {
                      setTab(it.id);
                      setSidebarOpen(false);
                    }}
                  >
                    <span>{it.label}</span>
                    {it.badge ? <span className="nav-pill">{it.badge}</span> : null}
                  </button>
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
                <h1>{tabTitle}</h1>
              </div>
              <div className="topbar-actions">
                <span className="chip">Theme: {overview?.stats?.activeTheme || ""}</span>
                <a className="btn btn-sm" href={PORTFOLIO_URL} target="_blank" rel="noopener">
                  Preview Frontend ↗
                </a>
              </div>
            </header>

            <main className="content">
              {tab === "overview" && <OverviewTab overview={overview} onNavigate={setTab} />}
              {tab === "themes" && (
                <ThemesTab portfolio={portfolio} themes={themes} onUpdateTheme={handleUpdateTheme} toast={toast} />
              )}
              {tab === "enquiries" && (
                <EnquiriesTab
                  enquiries={enquiries}
                  onSetStatus={handleEnquiryStatus}
                  onDelete={handleEnquiryDelete}
                  toast={toast}
                />
              )}
              {tab === "profile" && (
                <ProfileTab
                  portfolio={portfolio}
                  onSaveSection={handleSaveSection}
                  toast={toast}
                  onUnauthorized={() => logout(false)}
                />
              )}
              {tab === "about" && <AboutTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
              {tab === "featured" && (
                <FeaturedTab
                  portfolio={portfolio}
                  onSaveSection={handleSaveSection}
                  toast={toast}
                  onUnauthorized={() => logout(false)}
                />
              )}
              {tab === "workbench" && (
                <WorkbenchTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />
              )}
              {tab === "skills" && <SkillsTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
              {tab === "experience" && (
                <ExperienceTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />
              )}
              {tab === "contact" && <ContactTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
              {tab === "chatbot" && <ChatbotTab portfolio={portfolio} onSaveSection={handleSaveSection} toast={toast} />}
              {tab === "system" && (
                <SystemTab onReload={loadAll} onUnauthorized={() => logout(false)} toast={toast} />
              )}
            </main>
          </div>
        </div>
      )}

      <div className={`toast${toastState.show ? " show" : ""}${toastState.err ? " err" : ""}`} aria-live="polite">
        {toastState.msg}
      </div>
    </>
  );
}
