import React, { useState } from "react";

export function AboutTab({ portfolio, onSaveSection, toast }) {
  const [techStr, setTechStr] = useState((portfolio.marquee?.tech || []).join(", "));
  const [mottosStr, setMottosStr] = useState((portfolio.marquee?.mottos || []).join(", "));
  const [label, setLabel] = useState(portfolio.approach?.label || "");
  const [lead, setLead] = useState(portfolio.approach?.lead || "");
  const [col1, setCol1] = useState(portfolio.approach?.columns?.[0] || "");
  const [col2, setCol2] = useState(portfolio.approach?.columns?.[1] || "");
  const [stats, setStats] = useState(
    (portfolio.approach?.stats || []).map(st => ({
      rawValue: JSON.stringify(st.value),
      text: st.text,
      neon: !!st.neon
    }))
  );

  async function handleSubmit(e) {
    e.preventDefault();
    const nextMarquee = {
      tech: techStr.split(",").map(s => s.trim()).filter(Boolean),
      mottos: mottosStr.split(",").map(s => s.trim()).filter(Boolean)
    };
    const nextStats = stats.map(st => {
      let val;
      try {
        val = JSON.parse(st.rawValue);
      } catch {
        val = [st.rawValue];
      }
      return { value: val, text: st.text, neon: st.neon };
    });
    const nextApproach = {
      label,
      lead,
      columns: [col1, col2].filter(Boolean),
      stats: nextStats
    };
    try {
      await onSaveSection("marquee", nextMarquee, null);
      await onSaveSection("approach", nextApproach, "About & Marquee saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Marquee Ticker Bands</h2>
            <p className="card-sub">Scrolling tech keywords and mottos below the hero</p>
          </div>
          <button className="btn btn-primary" type="submit">
            Save Changes
          </button>
        </div>
        <div className="field">
          <label>Tech Items (comma separated)</label>
          <textarea value={techStr} onChange={e => setTechStr(e.target.value)} />
        </div>
        <div className="field">
          <label>Mottos (comma separated)</label>
          <input type="text" value={mottosStr} onChange={e => setMottosStr(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Approach / About Section</h2>
            <p className="card-sub">Supports **bold** markdown inside paragraphs</p>
          </div>
        </div>
        <div className="field">
          <label>Section Label</label>
          <input type="text" value={label} onChange={e => setLabel(e.target.value)} />
        </div>
        <div className="field">
          <label>Lead Statement</label>
          <textarea value={lead} onChange={e => setLead(e.target.value)} />
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Column 1</label>
            <textarea value={col1} onChange={e => setCol1(e.target.value)} />
          </div>
          <div className="field">
            <label>Column 2</label>
            <textarea value={col2} onChange={e => setCol2(e.target.value)} />
          </div>
        </div>

        <div className="card-head" style={{ marginTop: 16 }}>
          <div>
            <h2>Stat Cards (4 Boxes)</h2>
          </div>
        </div>
        <div className="grid-2">
          {stats.map((st, idx) => (
            <div className="item-box" key={idx}>
              <div className="field">
                <label>Stat #{idx + 1} Value (JSON parts or number)</label>
                <input
                  type="text"
                  value={st.rawValue}
                  onChange={e => setStats(stats.map((x, i) => (i === idx ? { ...x, rawValue: e.target.value } : x)))}
                />
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  type="text"
                  value={st.text}
                  onChange={e => setStats(stats.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))}
                />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={st.neon}
                  onChange={e => setStats(stats.map((x, i) => (i === idx ? { ...x, neon: e.target.checked } : x)))}
                />{" "}
                Highlight Neon Card
              </label>
            </div>
          ))}
        </div>

        <button className="btn btn-primary" type="submit" style={{ marginTop: 16 }}>
          Save About &amp; Marquee
        </button>
      </div>
    </form>
  );
}
