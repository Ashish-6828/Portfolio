import * as THREE from "three";
import { BRAND_ICONS } from "../data/icons";

export function createScope() {
  const cleanups = [];
  let alive = true;
  return {
    get alive() {
      return alive;
    },
    on(target, event, handler, opts) {
      target.addEventListener(event, handler, opts);
      cleanups.push(() => target.removeEventListener(event, handler, opts));
    },
    loop(fn, immediate = false) {
      let rafId = 0;
      const tick = ts => {
        if (!alive) return;
        fn(ts);
        rafId = requestAnimationFrame(tick);
      };
      if (immediate) tick(performance.now());
      else rafId = requestAnimationFrame(tick);
      cleanups.push(() => cancelAnimationFrame(rafId));
    },
    interval(fn, ms) {
      const id = setInterval(fn, ms);
      cleanups.push(() => clearInterval(id));
    },
    timeout(fn, ms) {
      const id = setTimeout(fn, ms);
      cleanups.push(() => clearTimeout(id));
    },
    add(fn) {
      cleanups.push(fn);
    },
    dispose() {
      alive = false;
      while (cleanups.length) {
        try {
          cleanups.pop()();
        } catch {}
      }
    }
  };
}

export function initKeyboard3D({ keys, soundUrl, scope }) {
  const ui = window.__PORTFOLIO_UI__ || {};
  const canvas = document.getElementById("scene");
  if (!canvas) return null;
  if (ui.enable3DKeyboard === false) {
    canvas.style.display = "none";
    return null;
  }
  canvas.style.display = "";
  if (!keys || !keys.length) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0, 0);
  if ("outputColorSpace" in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const themeColors = window.__PORTFOLIO_THEME__?.colors || {};
  const ringHex = themeColors.keyboardRing || "#3BFF5B";

  const scene = new THREE.Scene();
  const fov = 35;
  const camZ = 22;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 140);
  camera.position.set(0, 0, camZ);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a30, 1.25));
  const dir1 = new THREE.DirectionalLight(0xffffff, 1.6);
  dir1.position.set(4, 10, 12);
  scene.add(dir1);
  const dir2 = new THREE.DirectionalLight(0xfff4c2, 0.45);
  dir2.position.set(-8, -2, 8);
  scene.add(dir2);

  let seed = 20261128;
  const rand = () => {
    seed = (seed * 16807) % 0x7fffffff;
    return (seed - 1) / 0x7ffffffe;
  };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wrap = (v, m) => ((v % m) + m) % m;
  const lum = hex => {
    const c = new THREE.Color(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  };

  function roundedRect(w, h, r) {
    const sh = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    sh.moveTo(x + r, y);
    sh.lineTo(x + w - r, y);
    sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + h - r);
    sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h);
    sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r);
    sh.quadraticCurveTo(x, y, x + r, y);
    return sh;
  }

  const cols = 7;
  const rows = Math.ceil(keys.length / cols);
  const baseW = cols + 0.62;
  const baseH = rows + 0.62;

  const keyGeo = new THREE.ExtrudeGeometry(roundedRect(0.8, 0.8, 0.14), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 6
  });
  keyGeo.rotateX(-Math.PI / 2);
  keyGeo.computeBoundingBox();
  const bb = keyGeo.boundingBox;
  const keyHeight = bb.max.y - bb.min.y;
  (() => {
    const pos = keyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = 1 - 0.16 * ((y - bb.min.y) / keyHeight);
      pos.setX(i, pos.getX(i) * t);
      pos.setZ(i, pos.getZ(i) * t);
      pos.setY(i, y - bb.min.y);
    }
    pos.needsUpdate = true;
    keyGeo.computeVertexNormals();
  })();

  const topPlaneGeo = new THREE.PlaneGeometry(0.56, 0.56);
  topPlaneGeo.rotateX(-Math.PI / 2);

  const ringTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const ctx = cv.getContext("2d");
    const x = 46, y = 46, w = 164, h = 164, r = 30;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };
    ctx.strokeStyle = ringHex;
    ctx.shadowColor = ringHex;
    [[34, 12], [16, 9], [0, 6]].forEach(([blur, lw]) => {
      ctx.shadowBlur = blur;
      ctx.lineWidth = lw;
      trace();
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(cv);
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  const ringGeo = new THREE.PlaneGeometry(1.66, 1.66);
  ringGeo.rotateX(-Math.PI / 2);

  const audio = (() => {
    let ctx = null;
    let noiseBuf = null;
    let muted = ui.enableSound === false;
    let decoded = null;
    let rawBuf = null;

    try {
      const saved = localStorage.getItem("kb-muted");
      if (saved === "1") muted = true;
      else if (saved === "0" && ui.enableSound !== false) muted = false;
    } catch {}

    if (window.fetch && location.protocol !== "file:") {
      fetch(soundUrl)
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(b => {
          rawBuf = b;
          tryDecode();
        })
        .catch(() => {});
    }

    function tryDecode() {
      if (rawBuf && ctx && !decoded) {
        const b = rawBuf;
        rawBuf = null;
        const ok = buf => {
          decoded = buf;
        };
        const p = ctx.decodeAudioData(b, ok, () => {});
        if (p && p.then) p.then(ok).catch(() => {});
      }
    }

    function ensureCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        const len = Math.floor(ctx.sampleRate * 0.06);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      tryDecode();
      return ctx;
    }

    const unlock = () => {
      const c = ensureCtx();
      if (c && c.state === "suspended") c.resume().catch(() => {});
    };
    ["pointerdown", "keydown", "touchstart"].forEach(ev => {
      scope.on(window, ev, unlock, { passive: true, capture: true });
    });

    function bandNoise(c, t, freq, gain, dur) {
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      f.Q.value = 1.1;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(8e-4, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(c.destination);
      s.start(t);
      s.stop(t + dur + 0.01);
    }

    function sinePing(c, t, freq, gain, dur) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, t);
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(6e-4, t + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.01);
    }

    function clickNoise(c, t, freq, gain, dur) {
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1800;
      const pk = c.createBiquadFilter();
      pk.type = "peaking";
      pk.frequency.value = freq;
      pk.Q.value = 6;
      pk.gain.value = 14;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(6e-4, t + dur);
      s.connect(hp);
      hp.connect(pk);
      pk.connect(g);
      g.connect(c.destination);
      s.start(t);
      s.stop(t + dur + 0.01);
    }

    function trigger(type) {
      if (decoded) {
        const s = ctx.createBufferSource();
        const g = ctx.createGain();
        s.buffer = decoded;
        s.playbackRate.value = 0.96 + Math.random() * 0.08;
        g.gain.value = type === "press" ? 0.9 : 0.4;
        s.connect(g);
        g.connect(ctx.destination);
        if (type === "press") s.start(0, 0.04);
        else s.start(0, 0.04, 0.12);
      } else {
        const t = ctx.currentTime + 0.005;
        const jitter = 0.94 + Math.random() * 0.12;
        if (type === "press") {
          clickNoise(ctx, t, 2600 * jitter, 0.3, 0.014);
          sinePing(ctx, t, 3100 * jitter, 0.06, 0.03);
          bandNoise(ctx, t + 0.006, 900 * jitter, 0.14, 0.03);
          clickNoise(ctx, t + 0.062, 3300 * jitter, 0.12, 0.01);
        } else {
          clickNoise(ctx, t, 3400 * jitter, 0.14, 0.008);
          sinePing(ctx, t, 3900 * jitter, 0.025, 0.018);
        }
      }
    }

    return {
      play(type) {
        if (muted) return;
        const c = ensureCtx();
        if (!c) return;
        if (c.state === "running") trigger(type);
        else if (type === "press") {
          c.resume().then(() => { if (c.state === "running") trigger(type); }).catch(() => {});
        }
      },
      setMuted(v) {
        muted = !!v;
        try { localStorage.setItem("kb-muted", muted ? "1" : "0"); } catch {}
      },
      isMuted() { return muted; },
      dispose() {
        if (ctx && ctx.close) ctx.close().catch(() => {});
      }
    };
  })();

  const baseGeo = new THREE.ExtrudeGeometry(roundedRect(baseW, baseH, 0.38), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 4,
    curveSegments: 10
  });
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.computeBoundingBox();
  baseGeo.translate(0, -baseGeo.boundingBox.max.y + 0.12, 0);

  const baseMesh = new THREE.Mesh(
    baseGeo,
    new THREE.MeshStandardMaterial({ color: 0x151513, roughness: 0.55, metalness: 0.15 })
  );
  const glowGeo = new THREE.ShapeGeometry(roundedRect(baseW + 0.34, baseH + 0.34, 0.5), 10);
  glowGeo.rotateX(-Math.PI / 2);
  const glowMesh = new THREE.Mesh(
    glowGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(ringHex), transparent: true, opacity: 0.9, side: 2 })
  );
  glowMesh.position.y = -0.62;
  baseMesh.add(glowMesh);
  scene.add(baseMesh);

  function drawKeycap(def, cv) {
    const s = cv.width;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, s, s);
    const darkCap = lum(def.cap) < 0.55;
    const isVeryDark = ["#111110", "#181717", "#20232A"].includes((def.cap || "").toUpperCase());
    ctx.fillStyle = darkCap ? (isVeryDark && def.text ? ringHex : "#FFFFFF") : "#0B0B09";

    if (def.icon && BRAND_ICONS[def.icon]) {
      const scale = (s * (def.sub ? 0.56 : 0.68)) / 24;
      ctx.save();
      ctx.translate((s - 24 * scale) / 2, (s - 24 * scale) / 2 - (def.sub ? s * 0.08 : 0));
      ctx.scale(scale, scale);
      ctx.fill(new Path2D(BRAND_ICONS[def.icon]));
      ctx.restore();
      if (def.sub) {
        ctx.font = `600 ${Math.round(s * 0.13)}px "Space Grotesk", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(def.sub, s / 2, s * 0.86);
      }
    } else {
      const label = def.text || def.tool;
      let fontSize = s * 0.5;
      ctx.font = `${fontSize}px "Jersey 25", "Silkscreen", monospace`;
      const width = ctx.measureText(label).width;
      if (width > s * 0.86) {
        fontSize *= (s * 0.86) / width;
        ctx.font = `${fontSize}px "Jersey 25", "Silkscreen", monospace`;
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, s / 2, s / 2 + fontSize * 0.04);
    }
  }

  const keyItems = [];
  const emissiveBase = new THREE.Color(ringHex);

  keys.forEach((def, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(def.cap),
      roughness: 0.42,
      metalness: 0.02,
      emissive: 0
    });
    const mesh = new THREE.Mesh(keyGeo, mat);

    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    drawKeycap(def, cv);
    const tex = new THREE.CanvasTexture(cv);
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const top = new THREE.Mesh(
      topPlaneGeo,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    top.position.y = keyHeight + 0.004;
    mesh.add(top);

    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.02;
    ring.renderOrder = 2;
    ring.raycast = () => {};
    mesh.add(ring);

    mesh.userData.index = idx;
    scene.add(mesh);

    const side = rand() < 0.5 ? -1 : 1;
    keyItems.push({
      def,
      mesh,
      mat,
      cv,
      tex,
      ring,
      ringMat,
      ringA: 0,
      lift: 0,
      bounce: 0,
      local: new THREE.Vector3(col - (cols - 1) / 2, 0, row - (rows - 1) / 2),
      sx: side * (0.37 + rand() * 0.15),
      sy: rand() * 1.3,
      sz: rand() < 0.45 ? -26 + rand() * 10 : -8 + rand() * 7,
      par: 0.25 + rand() * 0.9,
      size: 0.7 + rand() * 0.6,
      spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.4),
      ph: rand() * Math.PI * 2,
      delay: rand(),
      press: 0,
      pulse: 0
    });
  });

  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('64px "Jersey 25"'),
      document.fonts.load('600 20px "Space Grotesk"')
    ])
      .then(() => {
        keyItems.forEach(item => {
          drawKeycap(item.def, item.cv);
          item.tex.needsUpdate = true;
        });
      })
      .catch(() => {});
  }

  // Floating ambient cubes
  const cubeCount = 30;
  const cubes = [];
  for (let i = 0; i < cubeCount; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    cubes.push({
      sx: side * (0.32 + rand() * 0.24),
      sy: rand() * 1.3,
      sz: -14 + rand() * 9,
      par: 0.15 + rand() * 0.6,
      ph: rand() * 6.28,
      role: rand() < 0.5
    });
  }
  const instMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), cubeCount);
  instMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instMesh.frustumCulled = false;
  scene.add(instMesh);

  const cInk = new THREE.Color(themeColors.ink || 0x0b0b09);
  const cLight = new THREE.Color(themeColors.darkFg || 0xf6f3e4);
  const cAccent = new THREE.Color(ringHex);
  const cTmp = new THREE.Color();

  function updateCubeColors(darkProgress) {
    for (let i = 0; i < cubeCount; i++) {
      cTmp.copy(cubes[i].role ? cAccent : cInk);
      if (!cubes[i].role) cTmp.lerp(cLight, darkProgress);
      instMesh.setColorAt(i, cTmp);
    }
    instMesh.instanceColor.needsUpdate = true;
  }
  updateCubeColors(0);

  let W = 1;
  let H = 1;
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  resize();
  scope.on(window, "resize", resize);

  const ptr = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 };
  scope.on(
    window,
    "pointermove",
    e => {
      ptr.x = (e.clientX / W) * 2 - 1;
      ptr.y = (e.clientY / H) * 2 - 1;
      ptr.px = e.clientX;
      ptr.py = e.clientY;
    },
    { passive: true }
  );

  const portraitEl = document.getElementById("portraitFrame");
  const dockEl = document.getElementById("kbDock");
  const footEl = document.getElementById("footAnchor");
  const heroSlot = document.getElementById("kbHeroSlot");
  const tipEl = document.getElementById("kbTip");

  let highlighted = {};
  let focused = {};
  let hoveredIdx = -1;
  const hoverCbs = [];
  const clickCbs = [];

  const toMap = arr => {
    const m = {};
    (arr || []).forEach(v => { m[v] = true; });
    return m;
  };

  scope.on(window, "pointerdown", e => {
    if (hoveredIdx < 0 || e.button > 0) return;
    const item = keyItems[hoveredIdx];
    item.bounce = 1;
    audio.play("press");
    clickCbs.forEach(cb => cb(item.def.tool));
  });

  const pose = { x: 0, y: 0, s: 1, rx: 0.9, ry: -0.35, rz: 0.12, mode: "", init: false };
  let darkVal = 0;
  let lastDarkVal = 0;
  const q1 = new THREE.Quaternion();
  const e1 = new THREE.Euler();
  const q2 = new THREE.Quaternion();
  const e2 = new THREE.Euler();
  const vTarget = new THREE.Vector3();
  const vScatter = new THREE.Vector3();
  const vFinal = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const meshes = keyItems.map(k => k.mesh);
  const clock = new THREE.Clock();
  let elapsed = 0;
  let pulseTimer = 0.6;
  let frontZ = null;
  let lastBlur = 0;

  function renderFrame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += reducedMotion ? 0 : dt;

    const pxToWorld = (2 * Math.tan((fov * Math.PI) / 360) * camZ) / H;
    const worldW = W * pxToWorld;
    const worldH = H * pxToWorld;
    const scrollY = window.scrollY || window.pageYOffset;

    let scatter = clamp(scrollY / (H * 0.75), 0, 1);
    let slotRect = null;
    if (W < 900 && heroSlot) {
      slotRect = heroSlot.getBoundingClientRect();
      if (slotRect.width > 0) {
        const cy = slotRect.top + slotRect.height / 2;
        scatter = clamp((H * 0.15 - cy) / (H * 0.5), 0, 1);
      } else slotRect = null;
    }

    let dockW = 0;
    let dockRect = null;
    if (dockEl) {
      dockRect = dockEl.getBoundingClientRect();
      if (dockRect.width > 0) {
        const dist = Math.abs(dockRect.top + dockRect.height / 2 - H / 2);
        dockW = clamp((H * 0.62 - dist) / (H * 0.3), 0, 1);
      }
    }

    let footW = 0;
    let footRect = null;
    if (footEl) {
      footRect = footEl.getBoundingClientRect();
      footW = clamp(1 - (footRect.top + footRect.height / 2 - H * 0.5) / (H * 0.7), 0, 1);
    }

    const explode = scatter * (1 - dockW) * (1 - footW);
    let target = null;
    let mode = "hero";

    if (dockW > 0.01 && dockRect) {
      mode = "dock";
      target = {
        x: dockRect.left + dockRect.width / 2,
        y: dockRect.top + dockRect.height * 0.5,
        s: dockRect.width * (W < 900 ? 0.78 : 0.9),
        rx: 0.92,
        ry: -0.42,
        rz: 0.1
      };
    } else if (footW > 0.01 && footRect) {
      mode = "foot";
      target = {
        x: footRect.left + footRect.width / 2,
        y: footRect.top + footRect.height / 2,
        s: footRect.width * 0.95,
        rx: 0.9,
        ry: 0.38,
        rz: -0.08
      };
    } else if (slotRect) {
      target = {
        x: slotRect.left + slotRect.width / 2,
        y: slotRect.top + slotRect.height / 2,
        s: Math.min(slotRect.width * 0.78, 500),
        rx: 0.86,
        ry: -0.3,
        rz: 0.08
      };
    } else if (portraitEl) {
      const pr = portraitEl.getBoundingClientRect();
      target =
        W < 900
          ? { x: pr.left + pr.width * 0.5, y: pr.bottom - pr.height * 0.12, s: pr.width * 0.92, rx: 0.85, ry: -0.25, rz: 0.08 }
          : { x: pr.left - pr.width * 0.13, y: pr.bottom - pr.height * 0.13, s: pr.width * 0.8, rx: 0.86, ry: -0.38, rz: 0.12 };
    }

    if (target) {
      const tx = (target.x - W / 2) * pxToWorld;
      const ty = -(target.y - H / 2) * pxToWorld;
      const ts = target.s * pxToWorld;
      if (!pose.init || explode > 0.92 || (mode !== pose.mode && explode > 0.6)) {
        pose.x = tx; pose.y = ty; pose.s = ts;
        pose.rx = target.rx; pose.ry = target.ry; pose.rz = target.rz;
        pose.init = true; pose.mode = mode;
      } else {
        pose.x += (tx - pose.x) * 0.25;
        pose.y += (ty - pose.y) * 0.25;
        pose.s += (ts - pose.s) * 0.2;
        pose.rx += (target.rx - pose.rx) * 0.06;
        pose.ry += (target.ry - pose.ry) * 0.06;
        pose.rz += (target.rz - pose.rz) * 0.06;
        pose.mode = mode;
      }
    }

    const isFront = explode < 0.5;
    if (isFront !== frontZ) {
      canvas.style.zIndex = isFront ? 4 : 1;
      frontZ = isFront;
    }

    const blurVal = explode > 0.03 ? Math.pow(explode, 1.2) * 3.5 : 0;
    if (Math.abs(blurVal - lastBlur) > 0.15 || (blurVal === 0 && lastBlur !== 0)) {
      canvas.style.filter = blurVal ? `blur(${blurVal.toFixed(2)}px)` : "none";
      lastBlur = blurVal;
    }

    const isDark = document.body.classList.contains("is-dark") ? 1 : 0;
    darkVal += (isDark - darkVal) * Math.min(1, dt * 4);
    if (Math.abs(darkVal - lastDarkVal) > 0.01) {
      updateCubeColors(darkVal);
      lastDarkVal = darkVal;
    }

    ptr.sx += (ptr.x - ptr.sx) * 0.05;
    ptr.sy += (ptr.y - ptr.sy) * 0.05;

    const unitScale = pose.s / baseW;
    const sway = pose.mode === "dock" ? Math.sin(elapsed * 0.6) * 0.07 : Math.sin(elapsed * 0.5) * 0.04;
    e1.set(pose.rx + ptr.sy * 0.12, pose.ry + sway + ptr.sx * 0.22, pose.rz, "XYZ");
    q1.setFromEuler(e1);
    const bob = Math.sin(elapsed * 1.1) * unitScale * 0.12;

    let hitIdx = -1;
    if (finePointer && explode < 0.08 && ptr.px >= 0 && pose.mode !== "foot" && !document.body.classList.contains("kb-block")) {
      ndc.set((ptr.px / W) * 2 - 1, -(ptr.py / H) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length) hitIdx = hits[0].object.userData.index;
    }

    if (hitIdx !== hoveredIdx) {
      hoveredIdx = hitIdx;
      if (hoveredIdx >= 0) audio.play("hover");
      document.body.classList.toggle("kb-hover", hoveredIdx >= 0);
      hoverCbs.forEach(cb => cb(hoveredIdx >= 0 ? keyItems[hoveredIdx].def.tool : null));
      if (tipEl) {
        tipEl.classList.toggle("is-on", hoveredIdx >= 0);
        if (hoveredIdx >= 0) tipEl.textContent = keyItems[hoveredIdx].def.tool;
      }
    }
    if (tipEl && hoveredIdx >= 0) {
      tipEl.style.transform = `translate(${ptr.px + 16}px,${ptr.py + 18}px)`;
    }

    const anyActive = hoveredIdx >= 0 || Object.keys(highlighted).length > 0;
    pulseTimer -= dt;
    if (pulseTimer <= 0 && explode < 0.1 && !anyActive && !reducedMotion) {
      keyItems[(rand() * keyItems.length) | 0].pulse = 1;
      pulseTimer = 0.14 + rand() * 0.32;
    }

    for (let i = 0; i < keyItems.length; i++) {
      const item = keyItems[i];
      const prog = easeInOut(clamp(explode * 1.45 - item.delay * 0.45, 0, 1));
      const isHov = i === hoveredIdx;
      const isHi = !!highlighted[item.def.tool];
      const isFoc = !!focused[item.def.tool];

      item.pulse = Math.max(0, item.pulse - dt * 4.5);
      item.bounce = Math.max(0, item.bounce - dt * 3.2);
      const targetLift = isHov ? 1 : isHi ? 0.85 : isFoc ? 0.7 : item.pulse * 0.4;
      item.lift += (targetLift - item.lift) * Math.min(1, dt * 14);

      const yOffset = 0.36 * item.lift + 0.26 * Math.sin(item.bounce * Math.PI);
      item.ringA += ((isHov || isHi || isFoc ? 1 : 0) - item.ringA) * Math.min(1, dt * 9);
      item.ringMat.opacity = item.ringA * (1 - prog) * (0.78 + 0.22 * Math.sin(elapsed * 5 + i));
      item.ring.visible = item.ringMat.opacity > 0.01;
      item.ring.position.y = 0.14 - yOffset;
      item.ring.scale.setScalar(1 + 0.05 * Math.sin(elapsed * 5 + i) * item.ringA);

      vTarget.set(item.local.x, yOffset, item.local.z).multiplyScalar(unitScale).applyQuaternion(q1);
      vTarget.x += pose.x;
      vTarget.y += pose.y + bob;

      const depthRatio = (camZ - item.sz) / camZ;
      const spanH = worldH * 1.3 * depthRatio;
      vScatter.set(
        item.sx * worldW * depthRatio + Math.sin(elapsed * 0.3 + item.ph) * 0.4,
        wrap(item.sy * spanH + scrollY * pxToWorld * item.par, spanH) - spanH / 2 + Math.cos(elapsed * 0.4 + item.ph) * 0.3,
        item.sz
      );
      vFinal.copy(vTarget).lerp(vScatter, prog);
      item.mesh.position.copy(vFinal);

      e2.set(item.spin.x * elapsed + item.ph, item.spin.y * elapsed + item.ph, item.spin.z * elapsed);
      q2.setFromEuler(e2);
      item.mesh.quaternion.copy(q1).slerp(q2, prog);

      const scatterScale = Math.max(0.5, pxToWorld * 46) * item.size;
      item.mesh.scale.setScalar(unitScale + (scatterScale - unitScale) * prog);

      const em = isHov || isHi ? 0.12 : isFoc ? 0.06 : item.pulse * 0.08;
      item.mat.emissive.copy(emissiveBase).multiplyScalar(em);
    }

    const baseFade = easeInOut(clamp(explode * 1.7, 0, 1));
    baseMesh.visible = baseFade < 0.995;
    if (baseMesh.visible) {
      baseMesh.position.set(pose.x, pose.y + bob, 0);
      e2.set(0.6 * baseFade, 1.2 * baseFade, -0.4 * baseFade);
      q2.setFromEuler(e2);
      baseMesh.quaternion.copy(q1).multiply(q2);
      baseMesh.scale.setScalar(unitScale * (1 - baseFade));
    }

    const cubeSpan = worldH * 1.3;
    for (let i = 0; i < cubeCount; i++) {
      const c = cubes[i];
      dummy.position.set(
        c.sx * worldW * 1.4,
        wrap(c.sy * cubeSpan + scrollY * pxToWorld * c.par, cubeSpan) - cubeSpan / 2,
        c.sz
      );
      dummy.rotation.set(elapsed * 0.6 + c.ph, elapsed * 0.4 + c.ph, 0);
      dummy.scale.setScalar(Math.max(0.08, pxToWorld * 5));
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }
    instMesh.instanceMatrix.needsUpdate = true;

    camera.position.x = ptr.sx * 0.5;
    camera.position.y = -ptr.sy * 0.35;
    camera.lookAt(camera.position.x * 0.5, camera.position.y * 0.5, 0);
    renderer.render(scene, camera);
  }

  scope.loop(renderFrame);
  scope.add(() => {
    audio.dispose();
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = obj.material ? [].concat(obj.material) : [];
      mats.forEach(m => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    });
    ringTex.dispose();
    renderer.dispose();
    canvas.style.zIndex = "";
    canvas.style.filter = "";
    document.body.classList.remove("kb-hover");
  });

  return {
    highlight: arr => { highlighted = toMap(arr); },
    clear: () => { highlighted = {}; },
    setFocus: arr => { focused = toMap(arr); },
    clearFocus: () => { focused = {}; },
    onKeyHover: cb => hoverCbs.push(cb),
    onKeyClick: cb => clickCbs.push(cb),
    setMuted: audio.setMuted,
    isMuted: audio.isMuted
  };
}
