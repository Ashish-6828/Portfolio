import React, { Fragment, useState } from "react";
import { BRAND_ICONS, LINE_ICONS } from "../../data/icons";
import { SPRITES } from "../../data/sprites";

export const pad2 = n => (n < 10 ? "0" : "") + n;

export const cleanDigits = val => String(val || "").replace(/\D/g, "");

export function formatPhone(val) {
  const raw = String(val || "").trim();
  const d = cleanDigits(raw);
  if (d.length === 12 && d.startsWith("91")) {
    return "+91 " + d.slice(2, 7) + " " + d.slice(7);
  }
  if (d.length === 10) {
    return d.slice(0, 5) + " " + d.slice(5);
  }
  return raw;
}

const RICH_RE = /(==(.+?)==|\[\[(.+?)\]\]|\*\*(.+?)\*\*)/g;

export function RichText({ text }) {
  if (!text) return null;
  const parts = [];
  let last = 0;
  let match;
  let key = 0;
  RICH_RE.lastIndex = 0;
  while ((match = RICH_RE.exec(text))) {
    if (match.index > last) {
      parts.push(<Fragment key={key++}>{text.slice(last, match.index)}</Fragment>);
    }
    if (match[2] !== undefined) {
      parts.push(<mark key={key++}>{match[2]}</mark>);
    } else if (match[3] !== undefined) {
      parts.push(
        <span className="u-px" key={key++}>
          {match[3]}
        </span>
      );
    } else {
      parts.push(<strong key={key++}>{match[4]}</strong>);
    }
    last = RICH_RE.lastIndex;
  }
  if (last < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  }
  return parts;
}

export function PixelSprite({ name }) {
  const grid = SPRITES[name];
  if (!grid) return null;
  const rects = [];
  for (let y = 0; y < 12; y++) {
    const row = (grid[y] || "").slice(0, 12);
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== "." && ch !== " ") {
        rects.push(
          <rect key={`${x}:${y}`} className={`sp-${ch}`} x={x} y={y} width="1.02" height="1.02" />
        );
      }
    }
  }
  return (
    <svg className="sprite-svg" viewBox="0 0 12 12" aria-hidden="true">
      {rects}
    </svg>
  );
}

export function ToolIcon({ tool, keyboard }) {
  const kbItem = (keyboard || []).find(k => k.tool === tool && k.icon);
  if (kbItem && BRAND_ICONS[kbItem.icon]) {
    return (
      <svg className="ti ti-brand" viewBox="0 0 24 24" aria-hidden="true">
        <path d={BRAND_ICONS[kbItem.icon]} />
      </svg>
    );
  }
  if (LINE_ICONS[tool]) {
    return (
      <svg className="ti ti-line" viewBox="0 0 24 24" aria-hidden="true">
        <path d={LINE_ICONS[tool]} />
      </svg>
    );
  }
  return null;
}

export function BrandIcon({ name }) {
  const d = BRAND_ICONS[name];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true">
      <path d="M4 1h2v1H4zM4 8h2v1H4zM6 2h1v1H6zM6 7h1v1H6zM7 3h1v1H7zM7 6h1v1H7zM8 4h1v2H8zM1 4h7v2H1z" />
    </svg>
  );
}

export function CompanyLogo({ src, alt = "", className = "co-logo", size = 96 }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  const finalSrc = String(src).includes("/image/upload/")
    ? String(src).replace("/image/upload/", `/image/upload/c_fit,w_${size},h_${size},q_auto,f_auto/`)
    : src;
  return <img className={className} src={finalSrc} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
