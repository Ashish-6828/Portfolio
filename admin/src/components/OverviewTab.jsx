import React from "react";
import { PORTFOLIO_URL } from "../utils/adminApi";

export function OverviewTab({ overview, onNavigate }) {
  const s = overview?.stats || {};
  const logs = overview?.recentLogs || [];

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Theme</div>
          <div className="stat-val accent" style={{ fontSize: 24, marginTop: 12 }}>
            {s.activeTheme}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Featured Projects</div>
          <div className="stat-val">{s.featuredProjects ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Workbench Items</div>
          <div className="stat-val">{s.workbenchItems ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Skills / 3D Keys</div>
          <div className="stat-val">
            {s.skillAreas ?? 0} / {s.keyboardKeys ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Unread Enquiries</div>
          <div className="stat-val" style={{ color: s.unreadEnquiries ? "var(--danger)" : "var(--accent)" }}>
            {s.unreadEnquiries ?? 0}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Quick Actions</h2>
            <p className="card-sub">Switch frontend color themes, edit projects, or check incoming messages.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => onNavigate("themes")}>
            Change Color Theme
          </button>
          <button className="btn" onClick={() => onNavigate("profile")}>
            Update Profile &amp; Photo
          </button>
          <button className="btn" onClick={() => onNavigate("featured")}>
            Manage Projects
          </button>
          <button className="btn" onClick={() => onNavigate("enquiries")}>
            View Enquiries ({s.totalEnquiries ?? 0})
          </button>
          <a className="btn" href={PORTFOLIO_URL} target="_blank" rel="noopener">
            Open Live Site ↗
          </a>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Recent Activity</h2>
            <p className="card-sub">Latest edits and form submissions</p>
          </div>
        </div>
        <div className="log-list">
          {logs.length ? (
            logs.map(l => (
              <div className="log-row" key={l.id}>
                <div>
                  <span className="log-action">{l.action}</span> — {l.detail}
                </div>
                <span className="log-time">{new Date(l.created_at).toLocaleString()}</span>
              </div>
            ))
          ) : (
            <div className="field-hint">No activity logged yet.</div>
          )}
        </div>
      </div>
    </>
  );
}
