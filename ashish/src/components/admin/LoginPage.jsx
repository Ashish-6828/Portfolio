import React, { useState } from "react";

export function LoginPage({ onLogin, toast }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      toast(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-logo">&lt;Ashish/K&gt;</div>
        <p className="login-sub">Sign in to manage portfolio content, color themes, and enquiries.</p>
        <div className="field">
          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password"
            required
            autoComplete="current-password"
          />
        </div>
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 6 }} type="submit" disabled={busy}>
          {busy ? "Signing in..." : "Sign In →"}
        </button>
        <div className="login-hint">
          Default credentials: admin / ashish@123
          <br />
          Change your password anytime in Security &amp; Backup.
        </div>
      </form>
    </div>
  );
}
