import React, { useState } from "react";
import { TOKEN_KEY, adminApi } from "../../utils/adminApi";

export function SystemTab({ onReload, onUnauthorized, toast }) {
  const [cur, setCur] = useState("");
  const [nextPw, setNextPw] = useState("");

  async function handlePw(e) {
    e.preventDefault();
    try {
      await adminApi(
        "/api/auth/password",
        { method: "POST", body: JSON.stringify({ currentPassword: cur, newPassword: nextPw }) },
        onUnauthorized
      );
      setCur("");
      setNextPw("");
      toast("Password updated!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function handleExport() {
    const token = localStorage.getItem(TOKEN_KEY) || "";
    const res = await fetch("/api/admin/export", { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "portfolio-backup.json";
    a.click();
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      await adminApi("/api/admin/import", { method: "POST", body: JSON.stringify(json) }, onUnauthorized);
      await onReload();
      toast("Backup imported successfully!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function handleReset() {
    if (!window.confirm("Reset all portfolio content & theme back to defaults?")) return;
    try {
      await adminApi("/api/admin/reset", { method: "POST" }, onUnauthorized);
      await onReload();
      toast("Portfolio reset to defaults");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <div className="grid-2">
      <form className="card" onSubmit={handlePw}>
        <div className="card-head">
          <div>
            <h2>Change Admin Password</h2>
          </div>
        </div>
        <div className="field">
          <label>Current Password</label>
          <input type="password" value={cur} onChange={e => setCur(e.target.value)} required />
        </div>
        <div className="field">
          <label>New Password (min 6 chars)</label>
          <input type="password" value={nextPw} onChange={e => setNextPw(e.target.value)} minLength={6} required />
        </div>
        <button className="btn btn-primary" type="submit">
          Update Password
        </button>
      </form>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Backup &amp; Restore</h2>
            <p className="card-sub">Export or import all portfolio data as JSON</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          <button className="btn" type="button" onClick={handleExport}>
            Download JSON Backup
          </button>
          <button className="btn btn-danger" type="button" onClick={handleReset}>
            Reset to Default Seed
          </button>
        </div>
        <div className="field">
          <label>Restore from JSON Backup</label>
          <input type="file" accept=".json,application/json" onChange={handleImport} />
        </div>
      </div>
    </div>
  );
}
