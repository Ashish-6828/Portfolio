const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const {
  initDatabase,
  closeDatabase,
  getDbStatus,
  seedPortfolioSections,
  getAllSections,
  getSection,
  saveSection,
  getPublicPortfolio,
  getThemeBootstrap,
  getAdminByEmail,
  getAdminEmail,
  getAdminById,
  updateAdminPassword,
  createEnquiry,
  getEnquiries,
  countEnquiries,
  updateEnquiryStatus,
  deleteEnquiry,
  logActivity,
  getRecentLogs
} = require("./db/database");
const { THEMES } = require("./db/themes");

const PORT = Number(process.env.PORT || 5000);
const UPLOAD_DIR = path.join(__dirname, "uploads");
const DIST_DIR = process.env.FRONTEND_DIST_DIR || path.join(__dirname, "..", "frontend", "dist");
const SECRET_FILE = path.join(__dirname, "db", ".jwt_secret");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(SECRET_FILE, secret, "utf8");
  return secret;
}

const JWT_SECRET = getJwtSecret();

const app = express();

const DEFAULT_ORIGINS = [
  "https://aashishkumaryadav.netlify.app",
  "https://ashishadmin.netlify.app",
  "https://portfolio-do9x.onrender.com",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5000"
];
const EXTRA_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(s => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const ALLOWED_ORIGINS = new Set([...DEFAULT_ORIGINS, ...EXTRA_ORIGINS]);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, "");
      if (ALLOWED_ORIGINS.has(clean)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "5mb" }));

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".png").toLowerCase().replace(/[^a-z0-9.]/g, "");
    const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"].includes(ext) ? ext : ".png";
    const base = path.basename(file.originalname || "file", path.extname(file.originalname || ""))
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .slice(0, 32) || "asset";
    cb(null, `${base}-${Date.now()}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(png|jpeg|jpg|webp|avif|gif|svg\+xml)$/i.test(file.mimetype || "");
    cb(ok ? null : new Error("Only image files are allowed"), ok);
  }
});

// Simple in-memory rate limiter for contact form and login
const contactRateMap = new Map();
function checkContactRateLimit(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxReqs = 5;
  const entries = (contactRateMap.get(ip) || []).filter(ts => now - ts < windowMs);
  if (entries.length >= maxReqs) return false;
  entries.push(now);
  contactRateMap.set(ip, entries);
  return true;
}

const loginRateMap = new Map();
function checkLoginRateLimit(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxReqs = 10;
  const entries = (loginRateMap.get(ip) || []).filter(ts => now - ts < windowMs);
  if (entries.length >= maxReqs) return false;
  entries.push(now);
  loginRateMap.set(ip, entries);
  return true;
}

// Auth middleware — enforces single authorized admin Gmail + role
function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const adminEmail = getAdminEmail();
    if (!payload || payload.role !== "admin" || String(payload.email || "").toLowerCase() !== adminEmail) {
      return res.status(403).json({ error: "Unauthorized admin account" });
    }
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

// ---------- PUBLIC API ----------

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: getDbStatus(), time: new Date().toISOString() });
});

app.get("/api/portfolio", async (_req, res) => {
  try {
    const data = await getPublicPortfolio();
    res.json({ ok: true, data });
  } catch (err) {
    console.error("[api/portfolio]", err);
    res.status(500).json({ error: "Failed to load portfolio data" });
  }
});

app.post("/api/contact", async (req, res) => {
  try {
    const body = req.body || {};
    // Honeypot check
    if (body.company && String(body.company).trim() !== "") {
      return res.json({ ok: true, message: "Thanks, your message is in." });
    }

    const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "";
    if (!checkContactRateLimit(ip)) {
      return res.status(429).json({ error: "Too many messages sent. Please wait a few minutes before trying again." });
    }

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const topic = String(body.type || body.topic || "General").trim();
    const message = String(body.message || "").trim();

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return res.status(400).json({ error: "Please provide a valid name, email, and message." });
    }

    const id = await createEnquiry({ name, email, phone, topic, message, ip });
    await logActivity("ENQUIRY_RECEIVED", `From ${name} (${email}) — ${topic}`);
    res.status(201).json({ ok: true, id });
  } catch (err) {
    console.error("[api/contact]", err);
    res.status(500).json({ error: "Failed to save message" });
  }
});

function buildPortfolioFacts(data) {
  const p = data.profile || {};
  const cfg = data.config || {};
  const lines = [];
  lines.push(`Name: ${p.name}. Role: ${p.role}. Based in ${p.location}.`);
  if (p.availability?.text) lines.push(`Availability: ${p.availability.text}.`);
  if (p.tagline) lines.push(`Tagline: ${p.tagline}`);
  if (p.approach) lines.push(`Approach: ${p.approach}`);
  for (const exp of data.experience || []) {
    const meta = [exp.employmentType, exp.workMode].filter(Boolean).join(", ");
    lines.push(
      `Experience: ${exp.role} at ${exp.company} (${exp.place}${meta ? ", " + meta : ""}), ${exp.period}. ${[exp.summary, ...(exp.points || [])].filter(Boolean).join(" ")}`
    );
  }
  for (const edu of data.education || []) {
    lines.push(`Education: ${edu.degree}, ${edu.school} (${edu.years})${edu.score ? `, ${edu.scoreLabel} ${edu.score}` : ""}. ${edu.desc || ""}`);
  }
  for (const ach of data.achievements || []) {
    lines.push(`Achievement: ${ach.title} (${ach.year}) — ${ach.desc}`);
  }
  for (const sk of data.skills || []) {
    lines.push(`Skills — ${sk.area}: ${(sk.tools || []).join(", ")}.`);
  }
  for (const pr of data.featured || []) {
    lines.push(`Featured Project: ${pr.title} (${pr.kind}). ${pr.desc} Stack: ${(pr.stack || []).join(", ")}.`);
  }
  for (const cat of data.workbench || []) {
    for (const item of cat.items || []) {
      lines.push(`Project: ${item.name}. ${item.what}${item.stack ? " Stack: " + item.stack : ""}`);
    }
  }
  if (cfg.email) lines.push(`Email: ${cfg.email}`);
  if (cfg.phone || cfg.whatsapp) lines.push(`Phone/WhatsApp: ${cfg.whatsapp || cfg.phone}`);
  return lines.join("\n");
}

function localChatFallback(question, data) {
  const q = String(question || "").toLowerCase();
  const p = data.profile || {};
  const cfg = data.config || {};
  const chat = data.chat || {};
  const allProjects = [
    ...(data.featured || []).map(x => ({ name: x.title, text: x.desc, stack: (x.stack || []).join(", ") })),
    ...(data.workbench || []).flatMap(c => (c.items || []).map(i => ({ name: i.name, text: i.what, stack: i.stack || "" })))
  ];

  for (const proj of allProjects) {
    const cleanName = proj.name.toLowerCase().replace(/[^a-z0-9 ]/g, "");
    const firstWord = cleanName.split(" ")[0];
    if (q.includes(cleanName) || (firstWord.length > 4 && q.includes(firstWord))) {
      return `**${proj.name}**: ${proj.text}${proj.stack ? `\nBuilt with ${proj.stack}.` : ""}`;
    }
  }

  if (/\b(bot|ai|real|human|robot)\b/.test(q)) {
    return `I'm ${chat.name || "Lakshmi"}, an AI assistant that answers from ${p.shortName}'s portfolio. For anything important, the enquiry form at the bottom of the page reaches ${p.shortName} directly.`;
  }
  if (/(hire|freelance|available|contact|email|reach|talk|call|whatsapp|phone|work together|opportunit)/.test(q)) {
    return `${p.availability?.text ? p.availability.text + ". " : ""}The best way is the enquiry form at the bottom of this page.${cfg.email ? " You can also email him at " + cfg.email + "." : ""}${cfg.whatsapp || cfg.phone ? " Phone / WhatsApp: " + (cfg.whatsapp || cfg.phone) + "." : ""}`;
  }
  if (/(experience|work now|currently|job|company|employ|role|where do you work)/.test(q)) {
    const list = (data.experience || []).map(e => `**${e.role}** at ${e.company} (${e.period})`).join("\n");
    return list || "Check the Experience section for full work history.";
  }
  if (/(skill|stack|tech|tools|language|framework|know|use)/.test(q)) {
    return (data.skills || []).map(s => `**${s.area}**: ${(s.tools || []).join(", ")}`).join("\n");
  }
  if (/(project|built|build|make|portfolio|app|work on|made)/.test(q)) {
    return `A few highlights:\n${(data.featured || []).slice(0, 5).map(pr => `**${pr.title}**: ${pr.tagline}`).join("\n")}\nAsk me about any of them, or scroll to the Work section for the full list.`;
  }
  if (/(educat|college|degree|study|studied|cgpa|university|b\.e)/.test(q)) {
    return (data.education || []).map(e => `${e.degree}, ${e.school} (${e.years}) — ${e.scoreLabel} ${e.score}`).join("\n");
  }
  if (/(where|location|based|live|from)/.test(q)) {
    return `${p.shortName} is based in ${p.location}.`;
  }
  if (/^(hi|hello|hey|yo|vanakkam|hola|sup|namaste)\b/.test(q)) {
    return chat.greeting || `Hi! I'm ${chat.name || "Lakshmi"}, ${p.shortName}'s AI assistant.`;
  }
  return `I can tell you about ${p.shortName}'s work, projects, skills, education or how to reach him.`;
}

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body || {};
    const list = Array.isArray(messages) ? messages : [];
    const lastUserMsg = [...list].reverse().find(m => m && m.role === "user")?.text || "";

    const { data } = await getAllSections();
    const chat = data.chat || {};
    const profile = data.profile || {};

    if (chat.geminiKey && String(chat.geminiKey).trim()) {
      const model = encodeURIComponent(chat.model || "gemini-2.5-flash");
      const systemPrompt = [
        `You are ${chat.name || "Lakshmi"}, the friendly AI assistant on the portfolio website of ${profile.name}, a ${profile.role} from ${profile.location}.`,
        `Talk about ${profile.shortName} in third person ("he", "his"). Keep replies concise (2-5 sentences).`,
        `Use ONLY the facts below:`,
        buildPortfolioFacts(data)
      ].join("\n");

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": String(chat.geminiKey).trim()
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: list.slice(-12).map(m => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: String(m.text || "") }] })),
          generationConfig: { temperature: 0.6, maxOutputTokens: 500 }
        })
      });

      if (resp.ok) {
        const json = await resp.json();
        const reply = (json.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
        if (reply) return res.json({ reply, source: "gemini" });
      }
    }

    const reply = localChatFallback(lastUserMsg, data);
    res.json({ reply, source: "facts" });
  } catch (err) {
    console.error("[api/chat]", err);
    res.status(500).json({ error: "Chat error" });
  }
});

// ---------- AUTH API ----------

app.post("/api/auth/login", async (req, res) => {
  try {
    const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "";
    if (!checkLoginRateLimit(ip)) {
      return res.status(429).json({ error: "Too many login attempts. Please wait 15 minutes and try again." });
    }

    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return res.status(400).json({ error: "Gmail and password are required" });
    }
    if (!/^[^\s@]+@gmail\.com$/i.test(cleanEmail)) {
      return res.status(400).json({ error: "Only the authorized @gmail.com admin account is allowed" });
    }

    const user = await getAdminByEmail(cleanEmail);
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      return res.status(401).json({ error: "Invalid admin Gmail or password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: "admin" },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
    await logActivity("ADMIN_LOGIN", `Admin ${user.email} logged in`);
    res.json({ ok: true, token, user: { id: user.id, email: user.email, role: "admin" } });
  } catch (err) {
    console.error("[api/auth/login]", err);
    res.status(500).json({ error: "Login failed" });
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ ok: true, user: { id: req.user.id, email: req.user.email, role: req.user.role } });
});

app.post("/api/auth/password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }
    const user = await getAdminById(req.user.id);
    if (!user || !bcrypt.compareSync(String(currentPassword), user.password_hash)) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }
    const hash = bcrypt.hashSync(String(newPassword), 10);
    await updateAdminPassword(user.id, hash);
    await logActivity("PASSWORD_CHANGED", `Admin password updated`);
    res.json({ ok: true });
  } catch (err) {
    console.error("[api/auth/password]", err);
    res.status(500).json({ error: "Failed to update password" });
  }
});

// ---------- ADMIN API ----------

const ALLOWED_SECTIONS = new Set([
  "meta",
  "config",
  "chat",
  "profile",
  "nav",
  "hero",
  "marquee",
  "approach",
  "sections",
  "experience",
  "education",
  "achievements",
  "links",
  "footer",
  "skills",
  "keyboard",
  "featured",
  "workbench",
  "settings"
]);

app.get("/api/admin/overview", requireAuth, async (_req, res) => {
  try {
    const [{ data, lastUpdated }, { unreadCount, totalEnquiries }, recentLogs] = await Promise.all([
      getAllSections(),
      countEnquiries(),
      getRecentLogs(12)
    ]);
    const settings = data.settings || { themeId: "default-butter" };
    const activeTheme = THEMES[settings.themeId] || THEMES["default-butter"];

    res.json({
      ok: true,
      stats: {
        featuredProjects: (data.featured || []).length,
        workbenchCategories: (data.workbench || []).length,
        workbenchItems: (data.workbench || []).reduce((acc, c) => acc + (c.items?.length || 0), 0),
        skillAreas: (data.skills || []).length,
        keyboardKeys: (data.keyboard || []).length,
        experiences: (data.experience || []).length,
        unreadEnquiries: unreadCount,
        totalEnquiries,
        activeTheme: activeTheme.name,
        activeThemeId: activeTheme.id,
        lastUpdated
      },
      recentLogs
    });
  } catch (err) {
    console.error("[api/admin/overview]", err);
    res.status(500).json({ error: "Failed to load overview" });
  }
});

app.get("/api/admin/portfolio", requireAuth, async (_req, res) => {
  try {
    const { data, lastUpdated } = await getAllSections();
    res.json({
      ok: true,
      data,
      themes: Object.values(THEMES),
      lastUpdated
    });
  } catch (err) {
    console.error("[api/admin/portfolio]", err);
    res.status(500).json({ error: "Failed to load portfolio" });
  }
});

app.put("/api/admin/section/:key", requireAuth, async (req, res) => {
  try {
    const key = req.params.key;
    if (!ALLOWED_SECTIONS.has(key)) {
      return res.status(400).json({ error: `Unknown section key: ${key}` });
    }
    const value = req.body?.value !== undefined ? req.body.value : req.body;
    if (value === undefined) {
      return res.status(400).json({ error: "Missing section payload" });
    }
    const updatedAt = await saveSection(key, value);
    await logActivity("SECTION_UPDATED", `Updated '${key}'`);
    res.json({ ok: true, key, updatedAt });
  } catch (err) {
    console.error("[api/admin/section]", err);
    res.status(500).json({ error: "Failed to update section" });
  }
});

app.put("/api/admin/theme", requireAuth, async (req, res) => {
  try {
    const { themeId, customColors, enableSound, enableTrail, enable3DKeyboard } = req.body || {};
    if (themeId && !THEMES[themeId]) {
      return res.status(400).json({ error: "Invalid themeId" });
    }
    const current = (await getSection("settings")) || {
      themeId: "default-butter",
      customColors: {},
      enableSound: true,
      enableTrail: true,
      enable3DKeyboard: true
    };

    const next = {
      ...current,
      ...(themeId !== undefined ? { themeId } : {}),
      ...(customColors !== undefined ? { customColors } : {}),
      ...(enableSound !== undefined ? { enableSound: !!enableSound } : {}),
      ...(enableTrail !== undefined ? { enableTrail: !!enableTrail } : {}),
      ...(enable3DKeyboard !== undefined ? { enable3DKeyboard: !!enable3DKeyboard } : {})
    };

    const updatedAt = await saveSection("settings", next);
    await logActivity("THEME_UPDATED", `Theme set to ${next.themeId}`);
    res.json({ ok: true, settings: next, theme: THEMES[next.themeId], updatedAt });
  } catch (err) {
    console.error("[api/admin/theme]", err);
    res.status(500).json({ error: "Failed to update theme" });
  }
});

app.post("/api/admin/upload", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image uploaded" });
  }
  const url = `/uploads/${req.file.filename}`;
  await logActivity("FILE_UPLOADED", url);
  res.json({ ok: true, url, filename: req.file.filename });
});

app.get("/api/admin/enquiries", requireAuth, async (_req, res) => {
  try {
    const rows = await getEnquiries();
    res.json({ ok: true, enquiries: rows });
  } catch (err) {
    console.error("[api/admin/enquiries]", err);
    res.status(500).json({ error: "Failed to load enquiries" });
  }
});

app.patch("/api/admin/enquiries/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || "").trim();
    if (!["unread", "read", "replied", "archived"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    await updateEnquiryStatus(id, status);
    await logActivity("ENQUIRY_STATUS", `Enquiry #${id} marked as ${status}`);
    res.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/enquiries/:id PATCH]", err);
    res.status(500).json({ error: "Failed to update enquiry" });
  }
});

app.delete("/api/admin/enquiries/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await deleteEnquiry(id);
    await logActivity("ENQUIRY_DELETED", `Enquiry #${id} deleted`);
    res.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/enquiries/:id DELETE]", err);
    res.status(500).json({ error: "Failed to delete enquiry" });
  }
});

app.get("/api/admin/export", requireAuth, async (_req, res) => {
  try {
    const { data } = await getAllSections();
    res.setHeader("Content-Disposition", 'attachment; filename="portfolio-backup.json"');
    res.json(data);
  } catch (err) {
    console.error("[api/admin/export]", err);
    res.status(500).json({ error: "Failed to export backup" });
  }
});

app.post("/api/admin/import", requireAuth, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== "object") {
      return res.status(400).json({ error: "Invalid backup JSON" });
    }
    let count = 0;
    for (const [key, val] of Object.entries(payload)) {
      if (ALLOWED_SECTIONS.has(key) && val !== undefined) {
        await saveSection(key, val);
        count++;
      }
    }
    await logActivity("DATA_IMPORTED", `Imported ${count} sections`);
    res.json({ ok: true, importedSections: count });
  } catch (err) {
    console.error("[api/admin/import]", err);
    res.status(500).json({ error: "Failed to import backup" });
  }
});

app.post("/api/admin/reset", requireAuth, async (_req, res) => {
  try {
    await seedPortfolioSections(true);
    await logActivity("DATA_RESET", "Reset portfolio content to default seed");
    res.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/reset]", err);
    res.status(500).json({ error: "Failed to reset data" });
  }
});

// ---------- STATIC SERVING & SSR THEME/META INJECTION ----------

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

function resolvePublicAsset(url) {
  if (!url) return "/assets/avatar.png";
  if (/^(https?:|data:|blob:|\/\/|\/)/.test(url)) return url;
  return "/" + String(url).replace(/^\.?\//, "");
}

function sanitizeColor(val, fallback) {
  const s = String(val || "").trim();
  return /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/.test(s) ? s : fallback;
}

function buildThemeStyleString(theme) {
  const c = theme?.colors || {};
  const map = {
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
    "--t-boot-bg": c.ink || (theme?.forceDark ? "#0b0b09" : "#0b0b09")
  };
  const decls = [];
  for (const [k, v] of Object.entries(map)) {
    const clean = sanitizeColor(v, "");
    if (clean) decls.push(`${k}:${clean}`);
  }
  const htmlBg = sanitizeColor(theme?.forceDark ? c.ink : c.butter, "#0b0b09");
  decls.push(`background-color:${htmlBg}`);
  return decls.join(";");
}

async function sendPortfolioHtml(_req, res) {
  const indexPath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexPath)) {
    return res.status(503).send("Frontend build missing. Run `npm run build` in the frontend directory.");
  }

  let html = fs.readFileSync(indexPath, "utf8");
  try {
    const { theme, meta, profile, uiSettings } = await getThemeBootstrap();
    const c = theme?.colors || {};
    const themeColor = sanitizeColor(theme?.forceDark ? c.ink : c.butter, "#FFF4C2");
    const themeId = escapeAttr(theme?.id || "default-butter");
    const heroMode = escapeAttr(theme?.heroMode || "light");
    const kbGray = c.keyboardGrayscale ? "true" : "false";
    const forceDark = theme?.forceDark ? "true" : "false";
    const styleStr = buildThemeStyleString(theme);
    const avatarUrl = resolvePublicAsset(profile?.avatar);
    const title = meta?.title || "Ashish Kumar Yadav | Software Engineer";
    const description = meta?.description || "";

    html = html.replace(
      /<html\b([^>]*)>/i,
      `<html$1 data-portfolio-theme="${themeId}" data-hero-mode="${heroMode}" data-kb-grayscale="${kbGray}" data-force-dark="${forceDark}" data-ssr-theme="true" style="${escapeAttr(styleStr)}">`
    );

    if (theme?.forceDark) {
      html = html.replace(/<body\b([^>]*)class="([^"]*)"/i, (_m, pre, cls) => {
        const classes = cls.split(/\s+/).filter(Boolean);
        if (!classes.includes("is-dark")) classes.push("is-dark");
        return `<body${pre}class="${classes.join(" ")}"`;
      });
    }

    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`);
    html = html.replace(
      /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="theme-color" content="${escapeAttr(themeColor)}">`
    );
    if (description) {
      html = html.replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escapeAttr(description)}">`
      );
      html = html.replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${escapeAttr(description)}">`
      );
      html = html.replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:description" content="${escapeAttr(description)}">`
      );
    }
    html = html.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeAttr(title)}">`
    );
    html = html.replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeAttr(title)}">`
    );
    html = html.replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeAttr(avatarUrl)}">`
    );
    html = html.replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeAttr(avatarUrl)}">`
    );
    html = html.replace(
      /<link\s+rel="icon"\s+[^>]*>/i,
      `<link rel="icon" type="image/png" href="${escapeAttr(avatarUrl)}">`
    );
    html = html.replace(
      /<link\s+rel="apple-touch-icon"\s+[^>]*>/i,
      `<link rel="apple-touch-icon" href="${escapeAttr(avatarUrl)}">`
    );

    const bootstrapScript = `<script>window.__PORTFOLIO_THEME__=${safeJsonForScript(theme)};window.__PORTFOLIO_META__=${safeJsonForScript(meta)};window.__PORTFOLIO_UI__=${safeJsonForScript(uiSettings)};try{localStorage.setItem("portfolio_theme_cache",${safeJsonForScript(JSON.stringify(theme))});}catch(e){}</script>`;
    html = html.replace("</head>", `${bootstrapScript}\n</head>`);
  } catch (err) {
    console.error("[ssr bootstrap]", err);
  }

  res.setHeader("Cache-Control", "no-store");
  res.type("html").send(html);
}

app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(DIST_DIR, { index: false }));

app.get("/", sendPortfolioHtml);
app.get("/index.html", sendPortfolioHtml);

// Block /admin route on public server (admin runs from standalone admin/ app)
app.use("/admin", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Return JSON 404 for unknown API routes instead of SPA HTML
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found" });
});

app.use(sendPortfolioHtml);

// Error handler (including Multer)
app.use((err, _req, res, _next) => {
  console.error("[server error]", err);
  res.status(400).json({ error: err.message || "Bad request" });
});

async function start() {
  try {
    await initDatabase();
    const server = app.listen(PORT, () => {
      console.log(`Portfolio server running at http://localhost:${PORT}`);
      console.log("Admin dashboard is hosted separately from the admin/ folder.");
    });
    const shutdown = async () => {
      server.close();
      await closeDatabase();
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (err) {
    console.error("[startup] Failed to start server:", err.message || err);
    process.exit(1);
  }
}

start();
