import React, { useEffect, useState } from "react";
import { PORTFOLIO_URL } from "../utils/adminApi";

const COLOR_FIELDS = [
  ["butter", "Page Background"],
  ["ink", "Primary Ink / Dark BG"],
  ["neon", "Primary Accent / Neon"],
  ["neonDim", "Secondary Accent"],
  ["tapeBg", "Name Tape BG"],
  ["tapeFg", "Name Tape Text"],
  ["btnBg", "Primary Button BG"],
  ["btnFg", "Primary Button Text"],
  ["stickerBg", "Sticker Badge BG"],
  ["portraitStageBg", "Portrait Canvas BG"]
];

export function ThemesTab({ portfolio, themes, onUpdateTheme, toast }) {
  const settings = portfolio.settings || {
    themeId: "default-butter",
    customColors: {},
    enableSound: true,
    enableTrail: true,
    enable3DKeyboard: true
  };
  const activeId = settings.themeId || "default-butter";
  const activeTheme = themes.find(t => t.id === activeId) || themes[0];
  const custom = settings.customColors || {};

  const [colors, setColors] = useState({});
  const [enable3DKeyboard, setEnable3DKeyboard] = useState(settings.enable3DKeyboard !== false);
  const [enableTrail, setEnableTrail] = useState(settings.enableTrail !== false);
  const [enableSound, setEnableSound] = useState(settings.enableSound !== false);

  useEffect(() => {
    const init = {};
    COLOR_FIELDS.forEach(([k]) => {
      init[k] = custom[k] || activeTheme?.colors?.[k] || "#3bff5b";
    });
    setColors(init);
    setEnable3DKeyboard(settings.enable3DKeyboard !== false);
    setEnableTrail(settings.enableTrail !== false);
    setEnableSound(settings.enableSound !== false);
  }, [activeId, JSON.stringify(custom), settings.enable3DKeyboard, settings.enableTrail, settings.enableSound]);

  async function selectPreset(themeId) {
    try {
      const res = await onUpdateTheme({ themeId, customColors: {} });
      toast(`Theme changed to "${res.theme.name}"`);
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function resetOverrides() {
    try {
      await onUpdateTheme({ customColors: {} });
      toast("Custom color overrides cleared");
    } catch (err) {
      toast(err.message, true);
    }
  }

  async function saveCustom(e) {
    e.preventDefault();
    const customColors = {};
    for (const [k] of COLOR_FIELDS) {
      const val = colors[k];
      if (val && val.toLowerCase() !== (activeTheme?.colors?.[k] || "").toLowerCase()) {
        customColors[k] = val;
      }
    }
    if (customColors.neon) {
      customColors.keyboardRing = customColors.neon;
      customColors.nameShadow = customColors.neon;
      customColors.trailPrimary = customColors.neon;
    }
    try {
      await onUpdateTheme({ customColors, enable3DKeyboard, enableTrail, enableSound });
      toast("Appearance settings saved!");
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Frontend UI Color Themes</h2>
            <p className="card-sub">
              Select a preset theme below to instantly restyle the live portfolio frontend (without altering layout).
            </p>
          </div>
          <a className="btn btn-sm" href={PORTFOLIO_URL} target="_blank" rel="noopener">
            Preview Live ↗
          </a>
        </div>

        <div className="themes-grid">
          {themes.map(th => {
            const c = th.colors;
            const isActive = th.id === activeId;
            const nameColor =
              th.id === "synthwave-violet" || th.id === "cyber-matrix"
                ? c.neon
                : th.heroMode === "dark"
                ? "#fff"
                : c.ink;

            return (
              <div
                key={th.id}
                className={`theme-card${isActive ? " active" : ""}`}
                onClick={() => selectPreset(th.id)}
              >
                <div
                  className="theme-preview"
                  style={{ background: c.butter, color: th.heroMode === "dark" ? c.darkFg : c.ink }}
                >
                  <div className="tp-left">
                    <span className="tp-tag" style={{ background: c.tagBg, color: c.tagFg }}>
                      Hi, I&apos;m
                    </span>
                    <div className="tp-name" style={{ color: nameColor, textShadow: `2px 2px 0 ${c.nameShadow}` }}>
                      Ashish
                    </div>
                    <span
                      className="tp-tape"
                      style={{ background: c.tapeBg, color: c.tapeFg, boxShadow: `2px 2px 0 ${c.tapeShadow}` }}
                    >
                      Kumar Yadav.
                    </span>
                    <div className="tp-btns">
                      <span
                        className="tp-btn"
                        style={{ background: c.btnBg, color: c.btnFg, boxShadow: `2px 2px 0 ${c.btnShadow}` }}
                      >
                        SEE MY WORK
                      </span>
                    </div>
                  </div>
                  <div
                    className="tp-right"
                    style={{
                      borderColor: th.heroMode === "dark" && th.id !== "noir-mono" ? c.neon : c.ink,
                      background: c.portraitWinBar
                    }}
                  >
                    <div className="tp-winbar" style={{ background: c.portraitWinBar, borderColor: c.ink }}>
                      <i style={{ background: c.neon }} />
                      <i style={{ background: c.ink }} />
                    </div>
                    <div className="tp-stage" style={{ background: c.portraitStageBg }}>
                      <div
                        className="tp-sil"
                        style={{
                          background: c.portraitSil,
                          boxShadow: c.portraitSilStroke ? `0 0 0 2px ${c.portraitSilStroke}` : undefined
                        }}
                      />
                      <span
                        className="tp-sticker"
                        style={{ background: c.stickerBg, color: c.stickerFg, borderColor: c.stickerBorder }}
                      >
                        DEV
                      </span>
                    </div>
                  </div>
                </div>
                <div className="theme-meta">
                  <div>
                    <div className="theme-name">{th.name}</div>
                    <div className="theme-sub">{th.subtitle}</div>
                    <div className="theme-swatches">
                      {th.swatches.map(sw => (
                        <span key={sw} className="swatch" style={{ background: sw }} title={sw} />
                      ))}
                    </div>
                  </div>
                  {isActive ? (
                    <span className="active-badge">ACTIVE</span>
                  ) : (
                    <button className="btn btn-sm" type="button">
                      Apply
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Fine-Tune Colors (Optional Overrides)</h2>
            <p className="card-sub">
              Customize individual palette tokens on top of the selected &ldquo;{activeTheme?.name}&rdquo; preset.
            </p>
          </div>
          <button className="btn btn-sm" type="button" onClick={resetOverrides}>
            Reset Overrides
          </button>
        </div>

        <form onSubmit={saveCustom}>
          <div className="color-grid">
            {COLOR_FIELDS.map(([k, label]) => (
              <div className="color-item" key={k}>
                <label>{label}</label>
                <input
                  type="color"
                  value={colors[k] || "#3bff5b"}
                  onChange={e => setColors(prev => ({ ...prev, [k]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <div style={{ marginTop: 20 }}>
            <div className="toggle-row">
              <div>
                <strong>3D Mechanical Keyboard</strong>
                <div className="field-hint">Render the interactive Three.js 3D keyboard canvas in background</div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={enable3DKeyboard}
                  onChange={e => setEnable3DKeyboard(e.target.checked)}
                />
                <span className="slider" />
              </label>
            </div>
            <div className="toggle-row">
              <div>
                <strong>Pixel Cursor Trail</strong>
                <div className="field-hint">Show themed pixel trail behind mouse cursor</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={enableTrail} onChange={e => setEnableTrail(e.target.checked)} />
                <span className="slider" />
              </label>
            </div>
            <div className="toggle-row">
              <div>
                <strong>Keyboard Click Sound</strong>
                <div className="field-hint">Enable synthesized/WAV mechanical switch sounds on hover/click</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={enableSound} onChange={e => setEnableSound(e.target.checked)} />
                <span className="slider" />
              </label>
            </div>
          </div>

          <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>
            Save Appearance Settings
          </button>
        </form>
      </div>
    </>
  );
}
