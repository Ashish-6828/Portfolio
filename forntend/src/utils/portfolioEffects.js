import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createScope, initKeyboard3D } from "./keyboard3d";

gsap.registerPlugin(ScrollTrigger);

export function initPortfolioEffects(data) {
  const scope = createScope();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const qs = (sel, root) => (root || document).querySelector(sel);
  const qsa = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const pad2 = n => (n < 10 ? "0" : "") + n;
  const htmlEl = document.documentElement;
  const bodyEl = document.body;

  if (!reducedMotion) htmlEl.classList.add("js-anim");
  scope.add(() => htmlEl.classList.remove("js-anim"));

  const kb = initKeyboard3D({ keys: data.keyboard, soundUrl: data.clickSoundUrl, scope });

  // Skills <-> 3D keyboard hover/click sync
  const inventoryEl = qs("#inventory");
  if (inventoryEl && data.skills) {
    const skillRows = qsa(".skill-row", inventoryEl);
    skillRows.forEach(row => {
      const area = data.skills[+row.getAttribute("data-area")];
      if (!area) return;
      scope.on(row, "pointerenter", () => {
        if (kb) kb.highlight(area.tools);
        row.classList.add("is-lit");
      });
      scope.on(row, "pointerleave", () => {
        if (kb) kb.clear();
        row.classList.remove("is-lit");
      });
      qsa(".tool", row).forEach(toolEl => {
        scope.on(toolEl, "pointerenter", () => {
          if (kb) kb.highlight([toolEl.getAttribute("data-tool")]);
        });
        scope.on(toolEl, "pointerleave", () => {
          if (kb) kb.highlight(area.tools);
        });
      });
    });

    const findToolEl = name =>
      inventoryEl.querySelector(`.tool[data-tool="${String(name).replace(/"/g, '\\"')}"]`);

    if (kb) {
      kb.onKeyHover(tool => {
        qsa(".tool.is-lit", inventoryEl).forEach(el => el.classList.remove("is-lit"));
        skillRows.forEach(el => el.classList.remove("is-key"));
        if (!tool) return;
        const tEl = findToolEl(tool);
        if (tEl) {
          tEl.classList.add("is-lit");
          tEl.closest(".skill-row")?.classList.add("is-key");
        }
      });
      kb.onKeyClick(tool => {
        const tEl = findToolEl(tool);
        if (tEl) {
          tEl.classList.remove("is-flash");
          void tEl.offsetWidth;
          tEl.classList.add("is-flash");
        }
      });
    }
  }

  // Live IST clock
  const clockFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: data.profile?.timezone || "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  const clockEls = qsa("[data-clock]");
  const updateClock = () => {
    const str = clockFmt.format(new Date());
    clockEls.forEach(el => { el.textContent = str; });
  };
  updateClock();
  scope.interval(updateClock, 1000);

  // Scramble text effect
  function scrambleText(el, duration = 900) {
    const finalTxt = el.getAttribute("data-final") || el.textContent;
    el.setAttribute("data-final", finalTxt);
    if (reducedMotion) {
      el.textContent = finalTxt;
      return;
    }
    const start = performance.now();
    const chars = "█▓▒░<>/\\[]{}=+*#01";
    const step = now => {
      if (!scope.alive) {
        el.textContent = finalTxt;
        return;
      }
      const p = Math.min(1, (now - start) / duration);
      let out = "";
      for (let i = 0; i < finalTxt.length; i++) {
        const ch = finalTxt[i];
        out += ch === " " || i / finalTxt.length < p ? ch : chars[(Math.random() * chars.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = finalTxt;
    };
    requestAnimationFrame(step);
  }

  // Interactive Portrait Pixelation Canvas
  const portrait = (() => {
    const frame = qs("#portraitFrame");
    const cv = qs("#portraitCanvas");
    const readout = qs("#pxReadout");
    if (!cv) return { setPx() {}, intro() {} };

    const ctx = cv.getContext("2d");
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");
    let imgSource = null;
    let hoverPt = null;
    let dirty = true;
    let dpr = 1;
    const state = { px: 64, scrollPx: 0 };

    function buildThemedFallback() {
      const tc = window.__PORTFOLIO_THEME__?.colors || {};
      const c = document.createElement("canvas");
      c.width = 40;
      c.height = 50;
      const g = c.getContext("2d");
      g.fillStyle = tc.portraitStageBg || "#FFE98A";
      g.fillRect(0, 0, 40, 50);

      for (let y = 0; y < 50; y++) {
        for (let x = 0; x < 40; x++) {
          if ((x * 7 + y * 13) % 29 === 0) {
            g.fillStyle = tc.portraitDot || "#FFF4C2";
            g.fillRect(x, y, 1, 1);
          }
        }
      }

      g.fillStyle = tc.portraitSquare || "#3BFF5B";
      g.fillRect(4, 6, 6, 6);
      g.fillRect(31, 30, 4, 4);

      const isSil = (x, y) => {
        const hx = (x - 20) / 8.2;
        const hy = (y - 19) / 10;
        const head = hx * hx + hy * hy < 1;
        const bx = (x - 20) / 17;
        const by = (y - 50) / 15;
        const body = bx * bx + by * by < 1 && y > 36;
        const neck = Math.abs(x - 20) < 4 && y > 26 && y < 38;
        return head || body || neck;
      };

      if (tc.portraitSilStroke) {
        g.fillStyle = tc.portraitSilStroke;
        for (let y = 0; y < 50; y++) {
          for (let x = 0; x < 40; x++) {
            if (!isSil(x, y) && (isSil(x - 1, y) || isSil(x + 1, y) || isSil(x, y - 1) || isSil(x, y + 1))) {
              g.fillRect(x, y, 1, 1);
            }
          }
        }
      }

      g.fillStyle = tc.portraitSil || "#0B0B09";
      for (let y = 0; y < 50; y++) {
        for (let x = 0; x < 40; x++) {
          if (isSil(x, y)) g.fillRect(x, y, 1, 1);
        }
      }

      g.fillStyle = tc.portraitSquare || "#3BFF5B";
      g.fillRect(12, 41, 3, 3);
      return c;
    }

    const img = new Image();
    if (/^https?:\/\//i.test(data.profile.portraitUrl || "")) img.crossOrigin = "anonymous";
    img.onload = () => {
      imgSource = img;
      dirty = true;
    };
    img.onerror = () => {
      imgSource = buildThemedFallback();
      frame?.classList.add("no-photo");
      dirty = true;
    };
    img.src = data.profile.portraitUrl;

    scope.add(() => {
      img.onload = img.onerror = null;
      frame?.classList.remove("no-photo");
    });

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      dirty = true;
    }
    resizeCanvas();
    scope.on(window, "resize", resizeCanvas);

    const topPad = () => (imgSource instanceof HTMLImageElement ? 10 * dpr : 0);
    function cropRect() {
      const sw = imgSource.width;
      const sh = imgSource.height;
      const cw = cv.width;
      const ch = cv.height;
      const scale = Math.max(cw / sw, ch / sh);
      const rw = cw / scale;
      const rh = ch / scale;
      return [(sw - rw) / 2, (sh - rh) * 0.3, rw, rh];
    }

    function drawPixelated(pxSize, rx, ry, rw, rh) {
      const [sx, sy, sw, sh] = cropRect();
      const cw = cv.width;
      const ch = cv.height;
      const dw = Math.max(1, Math.ceil(cw / pxSize));
      const dh = Math.max(1, Math.ceil(ch / pxSize));
      off.width = dw;
      off.height = dh;
      offCtx.imageSmoothingEnabled = true;
      offCtx.drawImage(imgSource, sx, sy, sw, sh, 0, 0, dw, dh);
      ctx.imageSmoothingEnabled = false;
      if (rx === undefined) {
        ctx.drawImage(off, 0, 0, dw, dh, 0, topPad(), dw * pxSize, dh * pxSize);
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.drawImage(off, 0, 0, dw, dh, 0, topPad(), dw * pxSize, dh * pxSize);
        ctx.restore();
      }
    }

    function renderLoop() {
      if (!dirty || !imgSource) return;
      dirty = false;
      const isFallback = !(imgSource instanceof HTMLImageElement);
      let px = Math.max(1, (state.px + state.scrollPx) * dpr);
      if (isFallback) px = Math.max(px, cv.width / 40);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (px <= 1.2) {
        const [sx, sy, sw, sh] = cropRect();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(imgSource, sx, sy, sw, sh, 0, topPad(), cv.width, cv.height);
      } else {
        drawPixelated(px);
      }
      if (hoverPt && !isFallback) {
        const cell = 14 * dpr;
        const box = 150 * dpr;
        const bx = Math.round((hoverPt.x * dpr - box / 2) / cell) * cell;
        const by = Math.round((hoverPt.y * dpr - box / 2) / cell) * cell;
        drawPixelated(cell, bx, by, box, box);
        ctx.lineWidth = 3 * dpr;
        ctx.strokeStyle = window.__PORTFOLIO_THEME__?.colors?.neon || "#3BFF5B";
        ctx.strokeRect(bx, by, box, box);
        ctx.fillStyle = "#0B0B09";
        ctx.fillRect(bx, by + box, 96 * dpr, 20 * dpr);
        ctx.fillStyle = window.__PORTFOLIO_THEME__?.colors?.neon || "#3BFF5B";
        ctx.font = `${10 * dpr}px "Space Grotesk", sans-serif`;
        ctx.fillText(`X${Math.round(hoverPt.x)} Y${Math.round(hoverPt.y)}`, bx + 6 * dpr, by + box + 14 * dpr);
      }
      if (readout) readout.textContent = `PX ${Math.max(1, Math.round(px / dpr))}`;
    }
    scope.loop(renderLoop, true);

    const stageEl = cv.parentElement;
    if (finePointer && stageEl) {
      scope.on(stageEl, "pointermove", e => {
        const r = cv.getBoundingClientRect();
        hoverPt = { x: e.clientX - r.left, y: e.clientY - r.top };
        dirty = true;
      });
      scope.on(stageEl, "pointerleave", () => {
        hoverPt = null;
        dirty = true;
      });
    }

    return {
      intro() {
        if (reducedMotion) {
          state.px = 1;
          dirty = true;
        } else {
          gsap.to(state, {
            px: 1,
            duration: 1.8,
            ease: "steps(14)",
            delay: 0.2,
            onUpdate: () => { dirty = true; }
          });
        }
      },
      setPx(val) {
        state.scrollPx = val;
        dirty = true;
      }
    };
  })();

  // Portrait 3D tilt
  (() => {
    const frame = qs("#portraitFrame");
    const hero = qs("#hero");
    if (!frame || !hero || !finePointer || reducedMotion) return;
    let rx = 0, ry = 0, tx = 0, ty = 0;
    scope.on(hero, "pointermove", e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 14;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 10;
    });
    scope.on(hero, "pointerleave", () => { tx = 0; ty = 0; });
    scope.loop(() => {
      rx += (ty - rx) * 0.08;
      ry += (tx - ry) * 0.08;
      frame.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }, true);
    scope.add(() => { frame.style.transform = ""; });
  })();

  // Magnetic buttons
  if (finePointer && !reducedMotion) {
    qsa("[data-magnetic]").forEach(el => {
      scope.on(el, "pointermove", e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      scope.on(el, "pointerleave", () => { el.style.transform = ""; });
    });
  }

  // Pixel cursor trail
  (() => {
    const cv = qs("#trail");
    if (!cv) return;
    if (!finePointer || reducedMotion || window.__PORTFOLIO_UI__?.enableTrail === false) {
      cv.style.display = "none";
      return;
    }
    cv.style.display = "";
    const ctx = cv.getContext("2d");
    const dots = [];
    let lastCell = null;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = window.innerWidth * dpr;
      cv.height = window.innerHeight * dpr;
    };
    resize();
    scope.on(window, "resize", resize);
    scope.on(
      window,
      "pointermove",
      e => {
        const gx = Math.floor(e.clientX / 14);
        const gy = Math.floor(e.clientY / 14);
        const key = `${gx}:${gy}`;
        if (key !== lastCell) {
          lastCell = key;
          dots.push({ x: gx * 14, y: gy * 14, life: 1 });
          if (dots.length > 60) dots.shift();
        }
      },
      { passive: true }
    );
    scope.loop(() => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const dark = bodyEl.classList.contains("is-dark");
      const tc = window.__PORTFOLIO_THEME__?.colors || {};
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.life -= 0.045;
        if (d.life <= 0) {
          dots.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = d.life * (dark ? 0.9 : 0.75);
        ctx.fillStyle =
          i % 3 === 0
            ? dark
              ? tc.darkFg || "#F6F3E4"
              : tc.trailSecondary || "#0B0B09"
            : tc.trailPrimary || "#3BFF5B";
        const sz = 14 * (0.35 + d.life * 0.65);
        const off = (14 - sz) / 2;
        ctx.fillRect((d.x + off) * dpr, (d.y + off) * dpr, sz * dpr, sz * dpr);
      }
      ctx.globalAlpha = 1;
    }, true);
  })();

  // Mobile nav burger
  const burgerEl = qs("#burger");
  const mnavEl = qs("#mnav");
  const closeMenu = () => {
    if (mnavEl && burgerEl) {
      mnavEl.classList.remove("is-open");
      burgerEl.setAttribute("aria-expanded", "false");
    }
  };
  if (burgerEl && mnavEl) {
    scope.on(burgerEl, "click", () => {
      const open = !mnavEl.classList.contains("is-open");
      mnavEl.classList.toggle("is-open", open);
      burgerEl.setAttribute("aria-expanded", String(open));
    });
  }

  // Smooth scroll via Lenis
  let lenis = null;
  if (!reducedMotion) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = t => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    scope.add(() => {
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    });
  }

  qsa("[data-link]").forEach(el => {
    scope.on(el, "click", e => {
      const href = el.getAttribute("href");
      if (!href || !href.startsWith("#")) return;
      const target = href === "#top" ? 0 : qs(href);
      if (target !== null) {
        e.preventDefault();
        closeMenu();
        if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        else if (target === 0) window.scrollTo({ top: 0, behavior: "smooth" });
        else target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // Scroll nav state & marquee loop
  const navEl = qs("#nav");
  const fabsEl = qs("#fabs");
  const footBarEl = qs(".foot-social") || qs(".foot-bar");
  const marquees = qsa("[data-marquee]").map(el => ({
    el,
    dir: parseFloat(el.getAttribute("data-marquee")) || 1,
    x: 0
  }));
  let lastY = 0;
  let velY = 0;

  const onScroll = () => {
    const y = window.scrollY;
    navEl?.classList.toggle("is-scrolled", y > 40);
    navEl?.classList.remove("is-hidden");
    velY = y - lastY;
    lastY = y;
    if (fabsEl && footBarEl) {
      const lift = Math.max(0, window.innerHeight - footBarEl.getBoundingClientRect().top);
      fabsEl.style.setProperty("--fab-lift", lift + "px");
    }
  };
  scope.on(window, "scroll", onScroll, { passive: true });
  scope.on(window, "resize", onScroll);
  onScroll();

  scope.loop(() => {
    const boost = Math.min(Math.abs(velY) * 0.6, 30);
    velY *= 0.9;
    marquees.forEach(m => {
      const half = m.el.scrollWidth / 2;
      if (!half) return;
      m.x -= m.dir * (reducedMotion ? 0 : 0.6 + boost);
      if (m.x < -half) m.x += half;
      if (m.x > 0) m.x -= half;
      m.el.style.transform = `translate3d(${m.x}px,0,0)`;
    });
  }, true);

  function setThemeMode(mode) {
    const th = window.__PORTFOLIO_THEME__;
    const dark = th?.forceDark ? true : mode === "dark";
    bodyEl.classList.toggle("is-dark", dark);
    const metaTheme = qs('meta[name="theme-color"]');
    const tc = th?.colors || {};
    if (metaTheme) metaTheme.setAttribute("content", dark ? tc.ink || "#0B0B09" : tc.butter || "#FFF4C2");
  }

  function setActiveNav(id) {
    qsa(".nav-links a").forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
  }

  // GSAP Context
  const ctx = gsap.context(() => {
    bodyEl.classList.add("is-booting");
    const bootGrid = qs("#bootGrid");
    const cells = [];
    const bootEl = qs("#boot");
    if (bootGrid) {
      const cols = window.innerWidth < 700 ? 8 : 14;
      const rows = Math.ceil((cols * window.innerHeight) / window.innerWidth);
      bootGrid.style.gridTemplateColumns = `repeat(${cols},1fr)`;
      bootGrid.style.gridTemplateRows = `repeat(${rows},1fr)`;
      for (let i = 0; i < cols * rows; i++) {
        const cell = document.createElement("i");
        bootGrid.appendChild(cell);
        cells.push(cell);
      }
      bootEl?.classList.add("has-grid");
      scope.add(() => {
        bootGrid.innerHTML = "";
        bootEl?.classList.remove("has-grid");
      });
    }

    const counter = { n: 0 };
    const bootNum = qs("#bootNum");
    const bootBar = qs("#bootBar");
    const bootTl = gsap.timeline({ paused: true });

    const revealHero = () => {
      const letters = qsa("#nameBig span");
      gsap.timeline()
        .from(letters, {
          yPercent: 110,
          rotate: i => (i % 2 ? 1 : -1) * 12,
          autoAlpha: 0,
          duration: 0.9,
          ease: "back.out(1.6)",
          stagger: 0.06
        })
        .to("[data-hero-in]", { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.09 }, 0.25)
        .from(".hero-visual", { y: 80, rotate: 4, autoAlpha: 0, duration: 1.1, ease: "power4.out" }, 0.1)
        .from(".sticker", { scale: 0, autoAlpha: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.1 }, 0.8);

      qsa(".name-tape [data-scramble]").forEach(el => {
        scope.timeout(() => scrambleText(el, 1100), 500);
      });
      portrait.intro();
    };

    bootTl
      .to(counter, {
        n: 100,
        duration: reducedMotion ? 0.1 : 1.3,
        ease: "steps(20)",
        onUpdate: () => {
          const val = Math.round(counter.n);
          if (bootNum) bootNum.textContent = pad2(val);
          if (bootBar) bootBar.style.width = val + "%";
        }
      })
      .to(".boot-ui", { autoAlpha: 0, duration: 0.2 })
      .add(() => {
        bodyEl.classList.add("boot-done");
        revealHero();
      })
      .to(cells, { autoAlpha: 0, duration: 0.01, stagger: { each: 0.006, from: "random" } }, "<")
      .add(() => {
        if (bootEl) bootEl.style.display = "none";
        bodyEl.classList.remove("is-booting");
        ScrollTrigger.refresh();
      });

    scope.add(() => {
      if (bootEl) bootEl.style.display = "";
      bodyEl.classList.remove("boot-done");
    });

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))]).then(() => {
      if (scope.alive) bootTl.play();
    });

    gsap.to("#nameBig span", {
      y: i => [-40, 30, -70, 50, -20, 80][i % 6],
      rotate: i => [-6, 4, -3, 8, -5, 3][i % 6],
      ease: "none",
      scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: 0.6 }
    });

    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px)", () => {
      const st = ScrollTrigger.create({
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: self => portrait.setPx(Math.round(self.progress * 26))
      });
      return () => {
        st.kill();
        portrait.setPx(0);
      };
    });

    gsap.to(".hero-visual", {
      yPercent: -12,
      ease: "none",
      scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true }
    });

    mm.add("(min-width: 901px)", () => {
      const track = qs("#hworkTrack");
      const bar = qs("#workBar");
      const idxEl = qs("#workIdx");
      const cards = qsa(".pcard", track);
      if (!track || !cards.length) return;
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: "#hwork",
          start: "top top",
          end: () => "+=" + dist(),
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: self => {
            if (bar) bar.style.width = self.progress * 100 + "%";
            if (idxEl) {
              const idx = Math.min(cards.length, Math.max(1, Math.round(self.progress * (cards.length - 1)) + 1));
              idxEl.textContent = pad2(idx);
            }
          }
        }
      });
      cards.forEach(card => {
        const sp = card.querySelector(".pcard-sprite");
        if (sp) {
          gsap.from(sp, {
            rotate: -25,
            scale: 0.6,
            ease: "none",
            scrollTrigger: { trigger: card, containerAnimation: tween, start: "left right", end: "center center", scrub: true }
          });
        }
      });
      return () => gsap.set(track, { clearProps: "transform" });
    });

    mm.add("(max-width: 900px)", () => {
      qsa(".pcard").forEach(card => {
        gsap.from(card, {
          y: 60,
          autoAlpha: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: card, start: "top 88%" }
        });
      });
    });

    mm.add("(min-width: 901px)", () => {
      const scards = qsa(".scard");
      scards.forEach((card, i) => {
        const next = scards[i + 1];
        if (next) {
          gsap.to(card.querySelector(".scard-inner"), {
            scale: 0.93,
            "--dim": 0.36,
            ease: "none",
            scrollTrigger: {
              trigger: next,
              start: "top bottom",
              end: () => "top " + (parseFloat(getComputedStyle(next).top) || 100) + "px",
              scrub: true,
              invalidateOnRefresh: true
            }
          });
        }
      });
    });

    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      onEnter: els => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, overwrite: true })
    });

    qsa(".sec-title [data-scramble]").forEach(el => {
      el.setAttribute("data-final", el.textContent);
      ScrollTrigger.create({ trigger: el, start: "top 85%", once: true, onEnter: () => scrambleText(el, 900) });
    });

    const wordsEl = qs("[data-words]");
    if (wordsEl) {
      gsap.to(wordsEl.querySelectorAll(".w"), {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: { trigger: wordsEl, start: "top 80%", end: "bottom 40%", scrub: true }
      });
    }

    qsa("[data-count]").forEach(el => {
      const target = parseFloat(el.getAttribute("data-count"));
      const st = { v: 0 };
      ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () => {
          gsap.to(st, {
            v: target,
            duration: 1.4,
            ease: `steps(${Math.min(target, 24)})`,
            onUpdate: () => { el.textContent = Math.round(st.v); }
          });
        }
      });
      scope.add(() => { el.textContent = "0"; });
    });

    if (kb) {
      qsa(".skill-row").forEach(row => {
        const area = data.skills[+row.getAttribute("data-area")];
        if (!area) return;
        ScrollTrigger.create({
          trigger: row,
          start: "top 58%",
          end: "bottom 58%",
          onToggle: self => {
            if (self.isActive) {
              qsa(".skill-row.is-focus").forEach(r => r.classList.remove("is-focus"));
              row.classList.add("is-focus");
              kb.setFocus(area.tools);
            }
          }
        });
      });
      ScrollTrigger.create({
        trigger: "#inventory",
        start: "top 58%",
        end: "bottom 58%",
        onToggle: self => {
          if (!self.isActive) {
            qsa(".skill-row.is-focus").forEach(r => r.classList.remove("is-focus"));
            kb.clearFocus();
          }
        }
      });
    }

    gsap.set(".skill-sprite", { scale: 0, rotate: -90 });
    ScrollTrigger.batch(".skill-sprite", {
      start: "top 88%",
      once: true,
      onEnter: els => gsap.to(els, { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.06 })
    });

    gsap.to("#expFill", {
      height: "100%",
      ease: "none",
      scrollTrigger: { trigger: ".exp-list", start: "top 60%", end: "bottom 60%", scrub: true }
    });

    gsap.from(".foot-words span", {
      xPercent: i => [-30, 20, -15][i % 3],
      autoAlpha: 0,
      ease: "none",
      scrollTrigger: { trigger: ".foot", start: "top 90%", end: "center 70%", scrub: true }
    });

    qsa("[data-theme]").forEach(el => {
      ScrollTrigger.create({
        trigger: el,
        start: "top 50%",
        end: "bottom 50%",
        onToggle: self => {
          if (self.isActive) setThemeMode(el.getAttribute("data-theme"));
        }
      });
    });

    Array.from(new Set([...(data.nav || []).map(n => n.id), "about", "work", "skills", "experience", "education", "contact"]))
      .filter(Boolean)
      .forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          ScrollTrigger.create({
            trigger: el,
            start: "top 50%",
            end: "bottom 50%",
            onToggle: self => { if (self.isActive) setActiveNav(id); }
          });
        }
      });

    ScrollTrigger.create({
      trigger: "#hero",
      start: "top top",
      end: "bottom 50%",
      onToggle: self => { if (self.isActive) setActiveNav(""); }
    });

    setThemeMode("light");
    scope.add(() => mm.revert());
  });

  scope.add(() => {
    ctx.revert();
    setThemeMode("light");
  });

  const refresh = () => ScrollTrigger.refresh();
  if (document.readyState === "complete") scope.timeout(refresh, 0);
  else scope.on(window, "load", refresh);

  return () => scope.dispose();
}
