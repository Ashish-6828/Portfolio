import React, { useState } from "react";
import { SPRITES } from "../../utils/adminApi";

export function WorkbenchTab({ portfolio, onSaveSection, toast }) {
  const [cats, setCats] = useState(() =>
    (portfolio.workbench || []).map(c => ({
      ...c,
      items: (c.items || []).map(it => ({
        ...it,
        linksStr: (it.links || []).map(l => `${l.label} | ${l.href}`).join("\n")
      }))
    }))
  );

  function updateCat(ci, key, val) {
    setCats(prev => prev.map((c, i) => (i === ci ? { ...c, [key]: val } : c)));
  }

  function updateItem(ci, ii, key, val) {
    setCats(prev =>
      prev.map((c, i) =>
        i === ci
          ? { ...c, items: c.items.map((it, j) => (j === ii ? { ...it, [key]: val } : it)) }
          : c
      )
    );
  }

  function addItem(ci) {
    setCats(prev =>
      prev.map((c, i) =>
        i === ci
          ? {
              ...c,
              items: [{ name: "New Project", what: "Short description", stack: "React", linksStr: "" }, ...c.items]
            }
          : c
      )
    );
  }

  function removeItem(ci, ii) {
    setCats(prev =>
      prev.map((c, i) => (i === ci ? { ...c, items: c.items.filter((_, j) => j !== ii) } : c))
    );
  }

  function addCat() {
    setCats(prev => [...prev, { title: "New Category", note: "Notes", sprite: "screen", items: [] }]);
  }

  function removeCat(ci) {
    setCats(prev => prev.filter((_, i) => i !== ci));
  }

  async function saveAll() {
    const payload = cats.map(c => ({
      title: c.title,
      note: c.note,
      sprite: c.sprite,
      items: c.items.map(it => ({
        name: it.name,
        what: it.what,
        stack: it.stack,
        links: (it.linksStr || "")
          .split("\n")
          .map(l => l.trim())
          .filter(Boolean)
          .map(line => {
            const [label, href] = line.split("|").map(s => s.trim());
            return href ? { label: label || "Link", href } : null;
          })
          .filter(Boolean)
      }))
    }));
    try {
      await onSaveSection("workbench", payload, "Workbench projects saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Workbench Categories ({cats.length})</h2>
          <p className="card-sub">Stacked archive cards below Featured Work</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" type="button" onClick={addCat}>
            + Add Category
          </button>
          <button className="btn btn-primary" type="button" onClick={saveAll}>
            Save All
          </button>
        </div>
      </div>

      <div className="item-list">
        {cats.map((c, ci) => (
          <div className="item-box" key={ci}>
            <div className="item-box-head">
              <div className="item-box-title">
                {c.title} <span className="chip">{c.items.length} items</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn btn-sm" type="button" onClick={() => addItem(ci)}>
                  + Add Item
                </button>
                <button className="btn btn-sm btn-danger" type="button" onClick={() => removeCat(ci)}>
                  Delete Category
                </button>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label>Category Title</label>
                <input type="text" value={c.title || ""} onChange={e => updateCat(ci, "title", e.target.value)} />
              </div>
              <div className="field">
                <label>Note</label>
                <input type="text" value={c.note || ""} onChange={e => updateCat(ci, "note", e.target.value)} />
              </div>
              <div className="field">
                <label>Sprite</label>
                <select value={c.sprite || "screen"} onChange={e => updateCat(ci, "sprite", e.target.value)}>
                  {SPRITES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="item-list" style={{ marginTop: 10 }}>
              {c.items.map((it, ii) => (
                <div className="item-box" style={{ background: "var(--bg-card)" }} key={ii}>
                  <div className="grid-3">
                    <div className="field">
                      <label>Project Name</label>
                      <input type="text" value={it.name || ""} onChange={e => updateItem(ci, ii, "name", e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Stack</label>
                      <input type="text" value={it.stack || ""} onChange={e => updateItem(ci, ii, "stack", e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Links (Label | URL per line)</label>
                      <textarea rows="1" value={it.linksStr || ""} onChange={e => updateItem(ci, ii, "linksStr", e.target.value)} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                    <div className="field" style={{ flex: 1, margin: 0 }}>
                      <label>Description</label>
                      <input type="text" value={it.what || ""} onChange={e => updateItem(ci, ii, "what", e.target.value)} />
                    </div>
                    <button className="btn btn-sm btn-danger" type="button" onClick={() => removeItem(ci, ii)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
