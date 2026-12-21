import React, { useEffect, useRef, useState } from "react";
import { BrandIcon, cleanDigits, formatPhone } from "./Shared";

function CopySocialButton({ link }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const onCopy = () => {
    const done = () => {
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link.copy).then(done, done);
    } else {
      done();
    }
  };

  return (
    <button
      className={`social${copied ? " is-copied" : ""}`}
      type="button"
      data-copy={link.copy}
      aria-label={`${link.label}: ${link.copy} (copy username)`}
      data-icon={link.icon}
      onClick={onCopy}
    >
      {link.icon ? <BrandIcon name={link.icon} /> : <b className="social-txt">{String(link.label || "").slice(0, 2).toUpperCase()}</b>}
      <span>{copied ? `Copied ${link.copy}` : `${link.label} · ${link.copy}`}</span>
    </button>
  );
}

export function Footer({ data }) {
  const ft = data.footer;
  const cfg = data.config || {};
  const words = Array.isArray(ft.words) && ft.words.length ? ft.words : ["EAT,", "SLEEP,", "BUILD,", "REPEAT."];
  const links = (data.links || []).filter(l => l.href || l.copy);

  return (
    <footer className="foot" data-theme="dark">
      <div className="wrap foot-grid">
        <div className="foot-words" aria-label={ft.wordsLabel || "Eat, sleep, build, repeat."}>
          {words.map((w, i) => (
            <span key={i} className={w.startsWith("BUILD") ? "neon-text" : undefined}>
              {w}
            </span>
          ))}
        </div>
        <div className="foot-slot" id="footAnchor" aria-hidden="true">
          <span>{ft.slot}</span>
        </div>
      </div>

      {links.length > 0 && (
        <div className="wrap foot-social">
          <div className="socials">
            {links.map(lk =>
              lk.copy ? (
                <CopySocialButton key={lk.label} link={lk} />
              ) : (
                <a
                  key={lk.label}
                  className="social"
                  href={lk.href}
                  target="_blank"
                  rel="noopener"
                  aria-label={lk.label}
                  data-icon={lk.icon || undefined}
                >
                  {lk.icon ? (
                    <BrandIcon name={lk.icon} />
                  ) : (
                    <b className="social-txt">{String(lk.label || "").slice(0, 2).toUpperCase()}</b>
                  )}
                  <span>{lk.label}</span>
                </a>
              )
            )}
          </div>
        </div>
      )}

      <div className="wrap foot-bar">
        <span className="foot-credit">{ft.credit || `Designed & developed by ${data.profile.name}`}</span>
        <span className="foot-contact">
          {(cfg.phone || cfg.whatsapp) && (
            <a href={`tel:+${cleanDigits(cfg.phone || cfg.whatsapp)}`}>{formatPhone(cfg.phone || cfg.whatsapp)}</a>
          )}
          {cfg.email && <a href={`mailto:${cfg.email}`}>{cfg.email}</a>}
        </span>
      </div>
    </footer>
  );
}
