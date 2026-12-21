import React, { useState } from "react";
import { ICONS, SPRITES } from "../../utils/adminApi";

export function SkillsTab({ portfolio, onSaveSection, toast }) {
  const [skills, setSkills] = useState(() =>
    (portfolio.skills || []).map(sk => ({ ...sk, toolsStr: (sk.tools || []).join(", ") }))
  );
  const [keys, setKeys] = useState(() => [...(portfolio.keyboard || [])]);

  function updateSkill(idx, k, val) {
    setSkills(prev => prev.map((s, i) => (i === idx ? { ...s, [k]: val } : s)));
  }

  function updateKey(idx, k, val) {
    setKeys(prev => prev.map((item, i) => (i === idx ? { ...item, [k]: val } : item)));
  }

  async function saveSkills() {
    const payload = skills.map(sk => ({
      area: sk.area,
      sprite: sk.sprite,
      tools: sk.toolsStr.split(",").map(s => s.trim()).filter(Boolean)
    }));
    try {
      await onSaveSection("skills", payload, "Skills saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function saveKeys() {
    const payload = keys.map(k => {
      const obj = { tool: k.tool, cap: k.cap || "#3BFF5B" };
      if (k.icon) obj.icon = k.icon;
      if (k.text) obj.text = k.text;
      if (k.sub) obj.sub = k.sub;
      return obj;
    });
    try {
      await onSaveSection("keyboard", payload, "3D Keyboard keys saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Skill Categories ({skills.length})</h2>
            <p className="card-sub">Synced live with the 3D keyboard hover &amp; scroll highlights</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              type="button"
              onClick={() => setSkills(prev => [...prev, { area: "New Area", sprite: "screen", toolsStr: "Tool 1" }])}
            >
              + Add Category
            </button>
            <button className="btn btn-primary" type="button" onClick={saveSkills}>
              Save Skills
            </button>
          </div>
        </div>

        <div className="item-list">
          {skills.map((sk, idx) => (
            <div className="item-box" key={idx}>
              <div className="grid-3">
                <div className="field">
                  <label>Area Name</label>
                  <input type="text" value={sk.area || ""} onChange={e => updateSkill(idx, "area", e.target.value)} />
                </div>
                <div className="field">
                  <label>Sprite</label>
                  <select value={sk.sprite || "screen"} onChange={e => updateSkill(idx, "sprite", e.target.value)}>
                    {SPRITES.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ justifyContent: "flex-end" }}>
                  <button
                    className="btn btn-sm btn-danger"
                    type="button"
                    onClick={() => setSkills(prev => prev.filter((_, i) => i !== idx))}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label>Tools (comma separated — match keyboard tool names for 3D highlight)</label>
                <input type="text" value={sk.toolsStr} onChange={e => updateSkill(idx, "toolsStr", e.target.value)} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>3D Keyboard Keys ({keys.length})</h2>
            <p className="card-sub">Each entry renders a physical 3D keycap in the Three.js scene</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              type="button"
              onClick={() => setKeys(prev => [...prev, { tool: "New Tool", text: "NEW", cap: "#3BFF5B" }])}
            >
              + Add Key
            </button>
            <button className="btn btn-primary" type="button" onClick={saveKeys}>
              Save Keys
            </button>
          </div>
        </div>

        <div className="grid-3">
          {keys.map((k, idx) => (
            <div className="item-box" key={idx}>
              <div className="item-box-head">
                <span className="item-box-title">{k.tool}</span>
                <button
                  className="btn btn-sm btn-danger"
                  type="button"
                  onClick={() => setKeys(prev => prev.filter((_, i) => i !== idx))}
                >
                  ×
                </button>
              </div>
              <div className="field">
                <label>Tool Name</label>
                <input type="text" value={k.tool || ""} onChange={e => updateKey(idx, "tool", e.target.value)} />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Icon</label>
                  <select value={k.icon || ""} onChange={e => updateKey(idx, "icon", e.target.value)}>
                    {ICONS.map(ic => (
                      <option key={ic} value={ic}>
                        {ic || "(Text Only)"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Keycap Color</label>
                  <input
                    type="color"
                    value={k.cap || "#3BFF5B"}
                    onChange={e => updateKey(idx, "cap", e.target.value)}
                    style={{ height: 38, width: "100%" }}
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Text Label</label>
                  <input type="text" value={k.text || ""} onChange={e => updateKey(idx, "text", e.target.value)} />
                </div>
                <div className="field">
                  <label>Sub Label</label>
                  <input type="text" value={k.sub || ""} onChange={e => updateKey(idx, "sub", e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
