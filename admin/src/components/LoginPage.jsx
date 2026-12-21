import React, { useState } from "react";

export function LoginPage({ onLogin, toast }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/i.test(cleanEmail)) {
      toast("Please enter your authorized @gmail.com address", true);
      return;
    }
    setBusy(true);
    try {
      await onLogin(cleanEmail, password);
    } catch (err) {
      toast(err.message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-brand">
          <span className="brand-title">&lt;Ashish/K&gt;</span>
          <span className="brand-badge">ADMIN</span>
        </div>
        <h1>Admin Sign In</h1>
        <p className="login-sub">Authorized single-admin Gmail access only.</p>

        <div className="field">
          <label>Admin Gmail</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="name@gmail.com"
            required
            autoComplete="email"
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
          {busy ? "Signing in..." : "Sign In with Gmail →"}
        </button>
      </form>
    </div>
  );
}
