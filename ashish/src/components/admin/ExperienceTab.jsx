import React, { useState } from "react";
import { SPRITES } from "../../utils/adminApi";

export function ExperienceTab({ portfolio, onSaveSection, toast }) {
  const [exps, setExps] = useState(() =>
    (portfolio.experience || []).map(x => ({ ...x, pointsStr: (x.points || []).join("\n") }))
  );
  const [edus, setEdus] = useState(() => [...(portfolio.education || [])]);
  const [achs, setAchs] = useState(() => [...(portfolio.achievements || [])]);

  async function saveExperience() {
    const payload = exps.map(x => {
      const { pointsStr, ...rest } = x;
      return {
        ...rest,
        points: (pointsStr || "").split("\n").map(s => s.trim()).filter(Boolean)
      };
    });
    try {
      await onSaveSection("experience", payload, "Experience saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function saveEduAndAch() {
    try {
      await onSaveSection("education", edus, null);
      await onSaveSection("achievements", achs, "Education & Achievements saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Work Experience ({exps.length})</h2>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              type="button"
              onClick={() =>
                setExps(prev => [
                  {
                    save: `SAVE_0${prev.length + 1}`,
                    period: "2026 – Present",
                    current: true,
                    role: "Software Engineer",
                    company: "COMPANY NAME",
                    place: "India",
                    summary: "",
                    pointsStr: ""
                  },
                  ...prev
                ])
              }
            >
              + Add Job
            </button>
            <button className="btn btn-primary" type="button" onClick={saveExperience}>
              Save Experience
            </button>
          </div>
        </div>

        <div className="item-list">
          {exps.map((x, idx) => (
            <div className="item-box" key={idx}>
              <div className="item-box-head">
                <div className="item-box-title">
                  {x.role} @ {x.company}
                </div>
                <button
                  className="btn btn-sm btn-danger"
                  type="button"
                  onClick={() => setExps(prev => prev.filter((_, i) => i !== idx))}
                >
                  Delete
                </button>
              </div>

              <div className="grid-3">
                <div className="field">
                  <label>Role</label>
                  <input
                    type="text"
                    value={x.role || ""}
                    onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Company</label>
                  <input
                    type="text"
                    value={x.company || ""}
                    onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, company: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Period</label>
                  <input
                    type="text"
                    value={x.period || ""}
                    onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, period: e.target.value } : it)))}
                  />
                </div>
              </div>

              <div className="grid-3">
                <div className="field">
                  <label>Location</label>
                  <input
                    type="text"
                    value={x.place || ""}
                    onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, place: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Save Slot Tag</label>
                  <input
                    type="text"
                    value={x.save || ""}
                    onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, save: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Current Role?</label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 8 }}>
                    <input
                      type="checkbox"
                      checked={!!x.current}
                      onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, current: e.target.checked } : it)))}
                    />{" "}
                    Currently working here
                  </label>
                </div>
              </div>

              <div className="field">
                <label>Summary</label>
                <textarea
                  rows="2"
                  value={x.summary || ""}
                  onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, summary: e.target.value } : it)))}
                />
              </div>
              <div className="field">
                <label>Bullet Points (one per line)</label>
                <textarea
                  rows="4"
                  value={x.pointsStr}
                  onChange={e => setExps(p => p.map((it, i) => (i === idx ? { ...it, pointsStr: e.target.value } : it)))}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Education &amp; Achievements</h2>
          </div>
          <button className="btn btn-primary" type="button" onClick={saveEduAndAch}>
            Save Education &amp; Awards
          </button>
        </div>

        {edus.map((ed, idx) => (
          <div className="item-box" style={{ marginBottom: 14 }} key={idx}>
            <div className="grid-2">
              <div className="field">
                <label>Degree</label>
                <input
                  type="text"
                  value={ed.degree || ""}
                  onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, degree: e.target.value } : it)))}
                />
              </div>
              <div className="field">
                <label>School / University</label>
                <input
                  type="text"
                  value={ed.school || ""}
                  onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, school: e.target.value } : it)))}
                />
              </div>
            </div>
            <div className="grid-3">
              <div className="field">
                <label>Years</label>
                <input
                  type="text"
                  value={ed.years || ""}
                  onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, years: e.target.value } : it)))}
                />
              </div>
              <div className="field">
                <label>Score Label</label>
                <input
                  type="text"
                  value={ed.scoreLabel || "CGPA"}
                  onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, scoreLabel: e.target.value } : it)))}
                />
              </div>
              <div className="field">
                <label>Score</label>
                <input
                  type="text"
                  value={ed.score || ""}
                  onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, score: e.target.value } : it)))}
                />
              </div>
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                rows="2"
                value={ed.desc || ""}
                onChange={e => setEdus(p => p.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it)))}
              />
            </div>
          </div>
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0 10px" }}>
          <strong>Achievements ({achs.length})</strong>
          <button
            className="btn btn-sm"
            type="button"
            onClick={() =>
              setAchs(p => [...p, { sprite: "trophy", year: "2026", org: "Organization", title: "Award Title", desc: "Description" }])
            }
          >
            + Add Award
          </button>
        </div>
        <div className="item-list">
          {achs.map((a, idx) => (
            <div className="item-box" key={idx}>
              <div className="grid-3">
                <div className="field">
                  <label>Title</label>
                  <input
                    type="text"
                    value={a.title || ""}
                    onChange={e => setAchs(p => p.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Org</label>
                  <input
                    type="text"
                    value={a.org || ""}
                    onChange={e => setAchs(p => p.map((it, i) => (i === idx ? { ...it, org: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Year &amp; Sprite</label>
                  <div className="grid-2">
                    <input
                      type="text"
                      value={a.year || ""}
                      onChange={e => setAchs(p => p.map((it, i) => (i === idx ? { ...it, year: e.target.value } : it)))}
                    />
                    <select
                      value={a.sprite || "trophy"}
                      onChange={e => setAchs(p => p.map((it, i) => (i === idx ? { ...it, sprite: e.target.value } : it)))}
                    >
                      {SPRITES.map(s => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                <div className="field" style={{ flex: 1, margin: 0 }}>
                  <label>Description</label>
                  <input
                    type="text"
                    value={a.desc || ""}
                    onChange={e => setAchs(p => p.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it)))}
                  />
                </div>
                <button
                  className="btn btn-sm btn-danger"
                  type="button"
                  onClick={() => setAchs(p => p.filter((_, i) => i !== idx))}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
