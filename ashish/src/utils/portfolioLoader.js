import seedData from "../../db/seedData.json";

export const DEFAULT_PORTFOLIO = seedData;

const isObj = v => Boolean(v && typeof v === "object" && !Array.isArray(v));

function deepMerge(base, patch) {
  if (!isObj(base) || !isObj(patch)) return patch ?? base;
  const out = { ...base };
  for (const k of Object.keys(patch)) {
    out[k] = deepMerge(base[k], patch[k]);
  }
  return out;
}

export function resolveAssetUrl(url) {
  if (!url) return url;
  if (/^(https?:|data:|blob:|\/\/|\/)/.test(url)) return url;
  return "/" + url.replace(/^\.?\//, "");
}

function hydratePortfolio(raw) {
  const merged = deepMerge(DEFAULT_PORTFOLIO, raw);
  const profile = {
    ...merged.profile,
    portraitUrl: resolveAssetUrl(merged.profile?.portrait),
    avatarUrl: resolveAssetUrl(merged.profile?.avatar)
  };
  const featured = (merged.featured || []).map(p => ({
    ...p,
    image: resolveAssetUrl(p.image),
    screenshots: (p.screenshots || []).map(s => ({ ...s, url: resolveAssetUrl(s.url) }))
  }));
  const nav =
    Array.isArray(merged.nav) && merged.nav.length
      ? merged.nav
      : [
          { id: "work", href: "#work", label: "Work" },
          { id: "skills", href: "#skills", label: "Skills" },
          { id: "experience", href: "#experience", label: "Experience" },
          { id: "education", href: "#education", label: "Education" },
          { id: "contact", href: "#contact", label: "Contact" }
        ];

  return {
    ...merged,
    config: {
      ...(merged.config || {}),
      contactEndpoint: merged.config?.contactEndpoint || "/api/contact"
    },
    profile,
    featured,
    nav,
    educationRest: merged.educationRest || [],
    clickSoundUrl: resolveAssetUrl("assets/sounds/key-click.wav")
  };
}

export function applyPortfolioTheme(data) {
  if (!data) return;
  window.__PORTFOLIO_UI__ = data.uiSettings || {};
  const th = data.theme;
  if (!th) return;

  window.__PORTFOLIO_THEME__ = th;
  try {
    localStorage.setItem("portfolio_theme_cache", JSON.stringify(th));
  } catch {}
  const root = document.documentElement;
  root.dataset.portfolioTheme = th.id || "default-butter";
  root.dataset.heroMode = th.heroMode || "light";
  root.dataset.kbGrayscale = th.colors?.keyboardGrayscale ? "true" : "false";
  root.dataset.forceDark = th.forceDark ? "true" : "false";

  const c = th.colors || {};
  const vars = {
    "--t-butter": c.butter,
    "--t-butter-2": c.butter2,
    "--t-cream": c.cream,
    "--t-white": c.white,
    "--t-ink": c.ink,
    "--t-ink-2": c.ink2,
    "--t-ink-3": c.ink3,
    "--t-neon": c.neon,
    "--t-neon-dim": c.neonDim,
    "--t-muted": c.muted,
    "--t-dark-muted": c.darkMuted,
    "--t-dark-fg": c.darkFg,
    "--t-name-shadow": c.nameShadow,
    "--t-tag-bg": c.tagBg,
    "--t-tag-fg": c.tagFg,
    "--t-tape-bg": c.tapeBg,
    "--t-tape-fg": c.tapeFg,
    "--t-tape-shadow": c.tapeShadow,
    "--t-btn-bg": c.btnBg,
    "--t-btn-fg": c.btnFg,
    "--t-btn-shadow": c.btnShadow,
    "--t-sticker-bg": c.stickerBg,
    "--t-sticker-fg": c.stickerFg,
    "--t-sticker-border": c.stickerBorder,
    "--t-portrait-stage": c.portraitStageBg,
    "--t-portrait-win-bar": c.portraitWinBar,
    "--t-portrait-win-bar-fg": c.portraitWinBarText,
    "--t-boot-bg": c.ink
  };

  for (const [k, v] of Object.entries(vars)) {
    if (v) root.style.setProperty(k, v);
  }
  const htmlBg = th.forceDark ? c.ink : c.butter;
  if (htmlBg) root.style.backgroundColor = htmlBg;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", th.forceDark ? c.ink || "#0B0B09" : c.butter || "#FFF4C2");
  }

  if (th.forceDark) {
    document.body.classList.add("is-dark");
  } else {
    document.body.classList.remove("is-dark");
  }
}

export async function loadPortfolio() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch("/api/portfolio", {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (!res.ok) throw new Error("API responded " + res.status);
    const json = await res.json();
    const raw = isObj(json) && isObj(json.data) ? json.data : json;
    if (!isObj(raw)) throw new Error("Invalid portfolio payload");
    return { data: hydratePortfolio(raw), source: "api" };
  } catch (err) {
    console.warn("[portfolio] API failed, using built-in fallback:", err.message);
    return { data: hydratePortfolio(DEFAULT_PORTFOLIO), source: "fallback" };
  } finally {
    clearTimeout(timer);
  }
}
