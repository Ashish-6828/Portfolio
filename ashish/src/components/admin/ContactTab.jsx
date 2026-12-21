import React, { useState } from "react";
import { ICONS } from "../../utils/adminApi";

export function ContactTab({ portfolio, onSaveSection, toast }) {
  const [config, setConfig] = useState({ ...portfolio.config });
  const contactSec = portfolio.sections?.contact || {};
  const [title, setTitle] = useState(contactSec.title || "");
  const [titleNeon, setTitleNeon] = useState(contactSec.titleNeon || "");
  const [sub, setSub] = useState(contactSec.sub || "");
  const [topicsStr, setTopicsStr] = useState((contactSec.topics || []).join(", "));
  const [links, setLinks] = useState(() => [...(portfolio.links || [])]);
  const [footer, setFooter] = useState({
    ...portfolio.footer,
    wordsStr: (portfolio.footer?.words || ["EAT,", "SLEEP,", "BUILD,", "REPEAT."]).join(", ")
  });

  async function handleSubmit(e) {
    e.preventDefault();
    const nextSections = {
      ...portfolio.sections,
      contact: {
        ...contactSec,
        title,
        titleNeon,
        sub,
        topics: topicsStr.split(",").map(s => s.trim()).filter(Boolean)
      }
    };
    const nextLinks = links.map(l => {
      const obj = { label: l.label, text: l.text };
      if (l.icon) obj.icon = l.icon;
      if (l.href && l.href.trim()) obj.href = l.href.trim();
      if (l.copy && l.copy.trim()) obj.copy = l.copy.trim();
      if (l.footerOnly) obj.footerOnly = true;
      return obj;
    });
    const nextFooter = {
      ...footer,
      words: footer.wordsStr.split(",").map(s => s.trim()).filter(Boolean)
    };
    delete nextFooter.wordsStr;

    try {
      await onSaveSection("config", config, null);
      await onSaveSection("sections", nextSections, null);
      await onSaveSection("links", nextLinks, null);
      await onSaveSection("footer", nextFooter, "Contact, Links & Footer saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Direct Contact Details</h2>
            <p className="card-sub">Shown in Navbar Email, Contact sidebar, Floating WhatsApp &amp; Footer</p>
          </div>
          <button className="btn btn-primary" type="submit">
            Save All
          </button>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Email Address</label>
            <input
              type="email"
              value={config.email || ""}
              onChange={e => setConfig({ ...config, email: e.target.value })}
              placeholder="you@domain.com"
            />
          </div>
          <div className="field">
            <label>Phone Number</label>
            <input
              type="text"
              value={config.phone || ""}
              onChange={e => setConfig({ ...config, phone: e.target.value })}
              placeholder="+91 ..."
            />
          </div>
          <div className="field">
            <label>WhatsApp Number (digits with country code)</label>
            <input
              type="text"
              value={config.whatsapp || ""}
              onChange={e => setConfig({ ...config, whatsapp: e.target.value })}
              placeholder="919876543210"
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label>Contact Section Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label>Contact Neon Highlight Title</label>
            <input type="text" value={titleNeon} onChange={e => setTitleNeon(e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label>Contact Subtitle</label>
          <textarea rows="2" value={sub} onChange={e => setSub(e.target.value)} />
        </div>
        <div className="field">
          <label>Enquiry Topic Chips (comma separated)</label>
          <input type="text" value={topicsStr} onChange={e => setTopicsStr(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Social Links ({links.length})</h2>
          </div>
          <button
            className="btn btn-sm"
            type="button"
            onClick={() => setLinks(p => [...p, { label: "Website", text: "Visit", href: "https://", icon: "github" }])}
          >
            + Add Link
          </button>
        </div>

        <div className="item-list">
          {links.map((lk, idx) => (
            <div className="item-box" key={idx}>
              <div className="grid-3">
                <div className="field">
                  <label>Label</label>
                  <input
                    type="text"
                    value={lk.label || ""}
                    onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Display Text</label>
                  <input
                    type="text"
                    value={lk.text || ""}
                    onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, text: e.target.value } : it)))}
                  />
                </div>
                <div className="field">
                  <label>Icon</label>
                  <select
                    value={lk.icon || ""}
                    onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, icon: e.target.value } : it)))}
                  >
                    {ICONS.map(ic => (
                      <option key={ic} value={ic}>
                        {ic || "(None)"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-3">
                <div className="field">
                  <label>URL (href)</label>
                  <input
                    type="text"
                    value={lk.href || ""}
                    onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, href: e.target.value } : it)))}
                    placeholder="https://..."
                  />
                </div>
                <div className="field">
                  <label>Copy Username (optional)</label>
                  <input
                    type="text"
                    value={lk.copy || ""}
                    onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, copy: e.target.value } : it)))}
                  />
                </div>
                <div className="field" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 20 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={!!lk.footerOnly}
                      onChange={e => setLinks(p => p.map((it, i) => (i === idx ? { ...it, footerOnly: e.target.checked } : it)))}
                    />{" "}
                    Footer Only
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setLinks(p => p.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Footer</h2>
          </div>
        </div>
        <div className="grid-3">
          <div className="field">
            <label>Big Words (comma separated)</label>
            <input type="text" value={footer.wordsStr} onChange={e => setFooter({ ...footer, wordsStr: e.target.value })} />
          </div>
          <div className="field">
            <label>3D Anchor Slot Text</label>
            <input type="text" value={footer.slot || ""} onChange={e => setFooter({ ...footer, slot: e.target.value })} />
          </div>
          <div className="field">
            <label>Credit Line</label>
            <input type="text" value={footer.credit || ""} onChange={e => setFooter({ ...footer, credit: e.target.value })} />
          </div>
        </div>
        <button className="btn btn-primary" type="submit">
          Save Links, Contact &amp; Footer
        </button>
      </div>
    </form>
  );
}
