import React, { useState } from "react";

export function EnquiriesTab({ enquiries, onSetStatus, onDelete, toast }) {
  const [filter, setFilter] = useState("all");
  const rows = enquiries.filter(r => filter === "all" || r.status === filter);

  async function handleStatus(id, st) {
    try {
      await onSetStatus(id, st);
      toast("Enquiry updated");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function handleDelete(id) {
    try {
      await onDelete(id);
      toast("Enquiry deleted");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Contact Form Enquiries ({enquiries.length})</h2>
          <p className="card-sub">Messages sent from your portfolio&apos;s #contact form</p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["all", "unread", "read", "replied"].map(st => (
            <button
              key={st}
              className={`btn btn-sm${filter === st ? " btn-primary" : ""}`}
              type="button"
              onClick={() => setFilter(st)}
            >
              {st.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="item-list">
        {rows.length ? (
          rows.map(r => (
            <div className="item-box" key={r.id}>
              <div className="item-box-head">
                <div className="item-box-title">
                  <span>{r.name}</span>
                  <span className={`chip ${r.status}`}>{r.status}</span>
                  <span className="chip">{r.topic}</span>
                </div>
                <span className="log-time">{new Date(r.created_at).toLocaleString()}</span>
              </div>
              <div style={{ fontFamily: "var(--f-mono)", fontSize: 12.5, color: "var(--info)", marginBottom: 8 }}>
                {r.email} {r.phone ? ` · ${r.phone}` : ""}
              </div>
              <p style={{ margin: "0 0 12px", whiteSpace: "pre-wrap", color: "#e2e8f0" }}>{r.message}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <a
                  className="btn btn-sm btn-primary"
                  href={`mailto:${r.email}?subject=${encodeURIComponent("Re: " + r.topic)}`}
                >
                  Reply via Email ↗
                </a>
                <button className="btn btn-sm" type="button" onClick={() => handleStatus(r.id, "read")}>
                  Mark Read
                </button>
                <button className="btn btn-sm" type="button" onClick={() => handleStatus(r.id, "replied")}>
                  Mark Replied
                </button>
                <button className="btn btn-sm btn-danger" type="button" onClick={() => handleDelete(r.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="field-hint">No enquiries matching filter &ldquo;{filter}&rdquo;.</div>
        )}
      </div>
    </div>
  );
}
