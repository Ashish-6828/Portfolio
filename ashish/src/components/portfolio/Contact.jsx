import React, { useRef, useState } from "react";
import { ArrowIcon, BrandIcon, cleanDigits, formatPhone } from "./Shared";

const DIRECT_ICONS = {
  email: "M3 5h18v14H3zM3 6l9 7 9-7",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2",
  resume: "M6 2h9l4 4v16H6zM14 2v5h5M9 12h7M9 16h7",
  avail: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2"
};

const DirectLineIcon = ({ name }) => (
  <svg className="direct-ico-line" viewBox="0 0 24 24" aria-hidden="true">
    <path d={DIRECT_ICONS[name]} />
  </svg>
);

const DirectItem = ({ icon, children }) => (
  <li>
    <i className="direct-ico">{icon}</i>
    <div className="direct-row">{children}</div>
  </li>
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Contact({ data }) {
  const cfg = data.config || {};
  const sec = data.sections.contact;
  const formCfg = sec.form || {};
  const profile = data.profile || {};

  const formRef = useRef(null);
  const [invalid, setInvalid] = useState({});
  const [status, setStatus] = useState({ cls: "", text: "" });
  const [sending, setSending] = useState(false);

  const sentMsg = sec.sent || "Thanks, your message is in. I'll get back to you soon.";
  const failMsg = sec.failed || "That didn't go through. Please try again, or email me directly.";

  function onSubmit(e) {
    e.preventDefault();
    const form = formRef.current;
    const fd = new FormData(form);
    const errs = {};
    ["name", "email", "message"].forEach(k => {
      const val = String(fd.get(k) || "").trim();
      if (!val || (k === "email" && !EMAIL_RE.test(val))) errs[k] = true;
    });
    setInvalid(errs);
    if (Object.keys(errs).length) {
      setStatus({ cls: "err", text: "Please fill in your name, a valid email and a message." });
      return;
    }

    const ok = () => {
      setStatus({ cls: "ok", text: sentMsg });
      form.reset();
    };
    const fail = () => setStatus({ cls: "err", text: failMsg });

    if (cfg.contactEndpoint) {
      setSending(true);
      setStatus({ cls: "", text: "Sending…" });
      fetch(cfg.contactEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries()))
      })
        .then(async res => {
          if (res.ok) return ok();
          const body = await res.json().catch(() => ({}));
          setStatus({ cls: "err", text: res.status === 429 && body.error ? body.error : failMsg });
        })
        .catch(fail)
        .finally(() => setSending(false));
    } else if (cfg.email) {
      const body = `Name: ${fd.get("name")}\nEmail: ${fd.get("email")}\nPhone: ${fd.get("phone") || "-"}\nAbout: ${fd.get("type")}\n\n${fd.get("message")}`;
      window.location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(`[Portfolio] ${fd.get("type")} — ${fd.get("name")}`)}&body=${encodeURIComponent(body)}`;
      ok();
    } else {
      fail();
    }
  }

  const fieldCls = k => `field${invalid[k] ? " invalid" : ""}`;
  const phoneHref = cfg.whatsapp
    ? `https://wa.me/${cleanDigits(cfg.whatsapp)}`
    : cfg.phone
    ? `tel:+${cleanDigits(cfg.phone)}`
    : "";

  return (
    <section className="contact" id="contact" data-theme="dark">
      <div className="wrap">
        <div className="sec-label" data-reveal="">
          <span>[05]</span> {sec.label}
        </div>
        <h2 className="contact-title" data-reveal="">
          {sec.title}
          {sec.titleNeon && (
            <>
              <br />
              <span className="neon-text">{sec.titleNeon}</span>
            </>
          )}
        </h2>
        <p className="sec-sub contact-sub" data-reveal="">
          {sec.sub}
        </p>

        <div className="contact-grid">
          <form className="form" id="form" noValidate data-reveal="" ref={formRef} onSubmit={onSubmit}>
            <div className="field-row">
              <label className={fieldCls("name")}>
                <span className="field-label">
                  {formCfg.nameLabel || "Your name"} <em>*</em>
                </span>
                <input
                  type="text"
                  name="name"
                  placeholder={formCfg.namePlaceholder || "What should I call you?"}
                  required
                  autoComplete="name"
                />
              </label>
              <label className={fieldCls("email")}>
                <span className="field-label">
                  {formCfg.emailLabel || "Email"} <em>*</em>
                </span>
                <input
                  type="email"
                  name="email"
                  placeholder={formCfg.emailPlaceholder || "Where can I reply?"}
                  required
                  autoComplete="email"
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">{formCfg.phoneLabel || "Phone or WhatsApp"}</span>
              <input
                type="tel"
                name="phone"
                placeholder={formCfg.phonePlaceholder || "If you'd rather talk"}
                autoComplete="tel"
              />
            </label>

            <fieldset className="field chips">
              <legend className="field-label">{formCfg.topicLabel || "What's this about?"}</legend>
              {(sec.topics || []).map((topic, i) => (
                <label key={topic}>
                  <input type="radio" name="type" value={topic} defaultChecked={i === 0} />
                  <span>{topic}</span>
                </label>
              ))}
            </fieldset>

            <label className={fieldCls("message")}>
              <span className="field-label">
                {formCfg.messageLabel || "Message"} <em>*</em>
              </span>
              <textarea
                name="message"
                rows="5"
                placeholder={formCfg.messagePlaceholder || "Tell me a little about what you need"}
                required
              />
            </label>

            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            />

            <div className="form-foot">
              <button className="btn btn-neon" type="submit" data-magnetic="" disabled={sending}>
                <span>{sec.button || "Send message"}</span>
                <ArrowIcon />
              </button>
              <p className={`form-status${status.cls ? " " + status.cls : ""}`} id="formStatus" role="status" aria-live="polite">
                {status.text}
              </p>
            </div>
          </form>

          <aside className="direct" data-reveal="">
            <div className="direct-label">{sec.directHeading || "Reach me directly"}</div>
            <ul className="direct-list">
              {profile.availability?.text && (
                <DirectItem icon={<DirectLineIcon name="avail" />}>
                  <span>Availability</span>
                  <div className="direct-avail">
                    {profile.availability.open && <i className="blink" aria-hidden="true" />}
                    {profile.availability.text}
                  </div>
                </DirectItem>
              )}
              {cfg.email && (
                <DirectItem icon={<DirectLineIcon name="email" />}>
                  <span>Email</span>
                  <a data-config="email" href={`mailto:${cfg.email}`}>
                    {cfg.email}
                  </a>
                </DirectItem>
              )}
              {(cfg.phone || cfg.whatsapp) && (
                <DirectItem icon={cfg.whatsapp ? <BrandIcon name="whatsapp" /> : <DirectLineIcon name="phone" />}>
                  <span>Phone / WhatsApp</span>
                  <a
                    data-config="phone"
                    href={phoneHref}
                    target={cfg.whatsapp ? "_blank" : undefined}
                    rel={cfg.whatsapp ? "noopener" : undefined}
                  >
                    {formatPhone(cfg.phone || cfg.whatsapp)}
                  </a>
                </DirectItem>
              )}
              {profile.resume && (
                <DirectItem icon={<DirectLineIcon name="resume" />}>
                  <span>Resume</span>
                  <a href={profile.resume} target="_blank" rel="noopener">
                    View / Download ↗
                  </a>
                </DirectItem>
              )}
              {(data.links || [])
                .filter(l => l.href)
                .map(lk => (
                  <DirectItem
                    key={lk.label}
                    icon={lk.icon ? <BrandIcon name={lk.icon} /> : <b>{String(lk.label || "").slice(0, 2).toUpperCase()}</b>}
                  >
                    <span>{lk.label}</span>
                    <a href={lk.href} target="_blank" rel="noopener">
                      {lk.text} ↗
                    </a>
                  </DirectItem>
                ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
