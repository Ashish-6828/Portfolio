import React, { useState } from "react";
import { SPRITES, TONES, uploadAssetFile } from "../../utils/adminApi";

export function FeaturedTab({ portfolio, onSaveSection, toast, onUnauthorized }) {
  const [list, setList] = useState(() =>
    (portfolio.featured || []).map(p => ({
      ...p,
      stackStr: (p.stack || []).join(", "),
      linksStr: (p.links || []).map(l => (l.primary ? "* " : "") + l.label + " | " + l.href).join("\n")
    }))
  );

  function updateField(idx, key, val) {
    setList(prev => prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  }

  function addProject() {
    setList(prev => [
      {
        kind: "Web app",
        status: "Live",
        title: "New Project",
        tagline: "short tagline",
        sprite: "screen",
        tone: "neon",
        desc: "Describe what this project does.",
        image: "",
        stackStr: "React, Node.js",
        linksStr: ""
      },
      ...prev
    ]);
  }

  function move(idx, dir) {
    setList(prev => {
      const next = [...prev];
      const target = idx + dir;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function remove(idx) {
    setList(prev => prev.filter((_, i) => i !== idx));
  }

  async function handleImageUpload(idx, file) {
    if (!file) return;
    try {
      const url = await uploadAssetFile(file, onUnauthorized);
      updateField(idx, "image", url);
      toast("Cover uploaded! Click Save All.");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function saveAll() {
    const payload = list.map(p => {
      const { stackStr, linksStr, ...rest } = p;
      const links = (linksStr || "")
        .split("\n")
        .map(l => l.trim())
        .filter(Boolean)
        .map(line => {
          const primary = line.startsWith("*");
          const clean = primary ? line.slice(1).trim() : line;
          const [label, href] = clean.split("|").map(s => s.trim());
          return href ? { label: label || "Link", href, ...(primary ? { primary: true } : {}) } : null;
        })
        .filter(Boolean);
      return {
        ...rest,
        image: rest.image || undefined,
        stack: (stackStr || "").split(",").map(s => s.trim()).filter(Boolean),
        links
      };
    });
    try {
      await onSaveSection("featured", payload, "Featured projects saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Featured Projects ({list.length})</h2>
          <p className="card-sub">Horizontal scrolling showcase cards in the Work section</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" type="button" onClick={addProject}>
            + Add Project
          </button>
          <button className="btn btn-primary" type="button" onClick={saveAll}>
            Save All
          </button>
        </div>
      </div>

      <div className="item-list">
        {list.map((p, idx) => (
          <div className="item-box" key={idx}>
            <div className="item-box-head">
              <div className="item-box-title">
                <span>
                  #{idx + 1} {p.title}
                </span>
                <span className="chip">{p.kind}</span>
                <span className="chip">{p.tone}</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {idx > 0 && (
                  <button className="btn btn-sm" type="button" onClick={() => move(idx, -1)}>
                    ↑
                  </button>
                )}
                {idx < list.length - 1 && (
                  <button className="btn btn-sm" type="button" onClick={() => move(idx, 1)}>
                    ↓
                  </button>
                )}
                <button className="btn btn-sm btn-danger" type="button" onClick={() => remove(idx)}>
                  Delete
                </button>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label>Title</label>
                <input type="text" value={p.title || ""} onChange={e => updateField(idx, "title", e.target.value)} />
              </div>
              <div className="field">
                <label>Kind</label>
                <input type="text" value={p.kind || ""} onChange={e => updateField(idx, "kind", e.target.value)} />
              </div>
              <div className="field">
                <label>Status</label>
                <input type="text" value={p.status || ""} onChange={e => updateField(idx, "status", e.target.value)} />
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label>Tagline</label>
                <input type="text" value={p.tagline || ""} onChange={e => updateField(idx, "tagline", e.target.value)} />
              </div>
              <div className="field">
                <label>Card Tone</label>
                <select value={p.tone || "neon"} onChange={e => updateField(idx, "tone", e.target.value)}>
                  {TONES.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Pixel Sprite</label>
                <select value={p.sprite || "screen"} onChange={e => updateField(idx, "sprite", e.target.value)}>
                  {SPRITES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label>Description</label>
              <textarea value={p.desc || ""} onChange={e => updateField(idx, "desc", e.target.value)} />
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Tech Stack (comma separated)</label>
                <input type="text" value={p.stackStr} onChange={e => updateField(idx, "stackStr", e.target.value)} />
              </div>
              <div className="field">
                <label>Cover Image URL (optional, overrides sprite)</label>
                <div className="upload-row">
                  <input
                    type="text"
                    style={{ flex: 1 }}
                    value={p.image || ""}
                    onChange={e => updateField(idx, "image", e.target.value)}
                    placeholder="/uploads/..."
                  />
                  <input type="file" accept="image/*" onChange={e => handleImageUpload(idx, e.target.files?.[0])} />
                </div>
              </div>
            </div>

            <div className="field">
              <label>Links (format: Label | https://url per line, prefix * for primary)</label>
              <textarea rows="2" value={p.linksStr} onChange={e => updateField(idx, "linksStr", e.target.value)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
