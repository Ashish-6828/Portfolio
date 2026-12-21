import React, { useState } from "react";
import { uploadAssetFile } from "../../utils/adminApi";

export function ProfileTab({ portfolio, onSaveSection, toast, onUnauthorized }) {
  const [meta, setMeta] = useState({ ...portfolio.meta });
  const [profile, setProfile] = useState({
    ...portfolio.profile,
    availability: portfolio.profile?.availability || { open: false, text: "" }
  });
  const [hero, setHero] = useState({
    ...portfolio.hero,
    stickerStr: (portfolio.hero?.sticker || []).join(", ")
  });
  const [saving, setSaving] = useState(false);

  const imgSrc = path => (!path ? "" : path.startsWith("/") || path.startsWith("http") ? path : "/" + path);

  async function handleUpload(e, field) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadAssetFile(file, onUnauthorized);
      setProfile(prev => ({ ...prev, [field]: url }));
      toast(`${field === "portrait" ? "Portrait" : "Avatar"} uploaded! Click Save to apply.`);
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextHero = {
        ...hero,
        sticker: hero.stickerStr.split(",").map(s => s.trim()).filter(Boolean)
      };
      delete nextHero.stickerStr;

      await onSaveSection("meta", meta, null);
      await onSaveSection("profile", { ...profile, resume: profile.resume || null }, null);
      await onSaveSection("hero", nextHero, "Profile, Hero & Meta updated!");
    } catch (err) {
      toast(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Site Meta &amp; Navbar</h2>
            <p className="card-sub">Browser tab title, SEO description, boot screen &amp; logo</p>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Navbar Logo</label>
            <input type="text" value={meta.logo || ""} onChange={e => setMeta({ ...meta, logo: e.target.value })} />
          </div>
          <div className="field">
            <label>Initials (Boot)</label>
            <input type="text" value={meta.initials || ""} onChange={e => setMeta({ ...meta, initials: e.target.value })} />
          </div>
          <div className="field">
            <label>Version &amp; Year</label>
            <div className="grid-2">
              <input type="text" value={meta.version || ""} onChange={e => setMeta({ ...meta, version: e.target.value })} />
              <input type="text" value={meta.year || ""} onChange={e => setMeta({ ...meta, year: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label>Page Title</label>
            <input type="text" value={meta.title || ""} onChange={e => setMeta({ ...meta, title: e.target.value })} />
          </div>
          <div className="field">
            <label>Boot Status Line</label>
            <input type="text" value={meta.bootLine || ""} onChange={e => setMeta({ ...meta, bootLine: e.target.value })} />
          </div>
        </div>

        <div className="field">
          <label>SEO Description</label>
          <textarea value={meta.description || ""} onChange={e => setMeta({ ...meta, description: e.target.value })} />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Personal Profile &amp; Portrait</h2>
            <p className="card-sub">Name, role, location, availability badge &amp; portrait photo</p>
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Full Name</label>
            <input type="text" value={profile.name || ""} onChange={e => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div className="field">
            <label>Big Display First Name</label>
            <input type="text" value={profile.firstName || ""} onChange={e => setProfile({ ...profile, firstName: e.target.value })} />
          </div>
          <div className="field">
            <label>Tape Second Name</label>
            <input type="text" value={profile.restName || ""} onChange={e => setProfile({ ...profile, restName: e.target.value })} />
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Short Name</label>
            <input type="text" value={profile.shortName || ""} onChange={e => setProfile({ ...profile, shortName: e.target.value })} />
          </div>
          <div className="field">
            <label>Role</label>
            <input type="text" value={profile.role || ""} onChange={e => setProfile({ ...profile, role: e.target.value })} />
          </div>
          <div className="field">
            <label>Location</label>
            <input type="text" value={profile.location || ""} onChange={e => setProfile({ ...profile, location: e.target.value })} />
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Coordinates</label>
            <input type="text" value={profile.coords || ""} onChange={e => setProfile({ ...profile, coords: e.target.value })} />
          </div>
          <div className="field">
            <label>Timezone (IANA)</label>
            <input type="text" value={profile.timezone || ""} onChange={e => setProfile({ ...profile, timezone: e.target.value })} />
          </div>
          <div className="field">
            <label>Timezone Label</label>
            <input type="text" value={profile.timezoneLabel || ""} onChange={e => setProfile({ ...profile, timezoneLabel: e.target.value })} />
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label>Portrait Photo URL (or upload below)</label>
            <input type="text" value={profile.portrait || ""} onChange={e => setProfile({ ...profile, portrait: e.target.value })} />
            <div className="upload-row" style={{ marginTop: 6 }}>
              <img className="upload-preview" src={imgSrc(profile.portrait)} alt="" onError={e => (e.target.style.opacity = 0.25)} />
              <input type="file" accept="image/*" onChange={e => handleUpload(e, "portrait")} />
            </div>
            <span className="field-hint">Tip: If no photo exists at this path, the themed pixel-art silhouette renders automatically.</span>
          </div>
          <div className="field">
            <label>Avatar / Favicon URL (or upload below)</label>
            <input type="text" value={profile.avatar || ""} onChange={e => setProfile({ ...profile, avatar: e.target.value })} />
            <div className="upload-row" style={{ marginTop: 6 }}>
              <img className="upload-preview" src={imgSrc(profile.avatar)} alt="" onError={e => (e.target.style.opacity = 0.25)} />
              <input type="file" accept="image/*" onChange={e => handleUpload(e, "avatar")} />
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label>Portrait Window Filename</label>
            <input type="text" value={profile.portraitFile || ""} onChange={e => setProfile({ ...profile, portraitFile: e.target.value })} />
          </div>
          <div className="field">
            <label>Resume PDF URL (optional)</label>
            <input type="text" value={profile.resume || ""} onChange={e => setProfile({ ...profile, resume: e.target.value })} placeholder="https://..." />
          </div>
        </div>

        <div className="toggle-row">
          <div>
            <strong>Available for Work Badge</strong>
            <div className="field-hint">Show live green indicator in hero &amp; contact section</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={!!profile.availability?.open}
              onChange={e => setProfile({ ...profile, availability: { ...profile.availability, open: e.target.checked } })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="field">
          <label>Availability Text</label>
          <input
            type="text"
            value={profile.availability?.text || ""}
            onChange={e => setProfile({ ...profile, availability: { ...profile.availability, text: e.target.value } })}
            placeholder="e.g. Open to full-time roles & freelance"
          />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Hero Section</h2>
            <p className="card-sub">Supports ==highlight== and [[dotted underline]] syntax in statement</p>
          </div>
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Greeting Tag</label>
            <input type="text" value={hero.hi || ""} onChange={e => setHero({ ...hero, hi: e.target.value })} />
          </div>
          <div className="field">
            <label>Meta Location Line</label>
            <input type="text" value={hero.meta || ""} onChange={e => setHero({ ...hero, meta: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label>Hero Statement</label>
          <textarea value={hero.statement || ""} onChange={e => setHero({ ...hero, statement: e.target.value })} />
        </div>
        <div className="grid-3">
          <div className="field">
            <label>Corner Arc Text</label>
            <input type="text" value={hero.arcText || ""} onChange={e => setHero({ ...hero, arcText: e.target.value })} />
          </div>
          <div className="field">
            <label>Sticker Lines (comma separated)</label>
            <input type="text" value={hero.stickerStr} onChange={e => setHero({ ...hero, stickerStr: e.target.value })} />
          </div>
          <div className="field">
            <label>Primary &amp; Secondary CTA</label>
            <div className="grid-2">
              <input type="text" value={hero.primaryCta || ""} onChange={e => setHero({ ...hero, primaryCta: e.target.value })} />
              <input type="text" value={hero.secondaryCta || ""} onChange={e => setHero({ ...hero, secondaryCta: e.target.value })} />
            </div>
          </div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Profile & Hero"}
        </button>
      </div>
    </form>
  );
}
