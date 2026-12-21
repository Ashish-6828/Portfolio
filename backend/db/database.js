const path = require("path");
const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");
const { THEMES } = require("./themes");

const DB_PATH = path.join(__dirname, "portfolio.sqlite");
const SEED_PATH = path.join(__dirname, "seedData.json");

const db = new DatabaseSync(DB_PATH);

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS portfolio_sections (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      topic TEXT DEFAULT 'General',
      message TEXT NOT NULL,
      status TEXT DEFAULT 'unread',
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      detail TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  // Seed default admin user if none exists
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM admin_users").get().cnt;
  if (adminCount === 0) {
    const defaultPassword = process.env.ADMIN_PASSWORD || "ashish@123";
    const hash = bcrypt.hashSync(defaultPassword, 10);
    db.prepare("INSERT INTO admin_users (username, password_hash, created_at) VALUES (?, ?, ?)").run(
      "admin",
      hash,
      now
    );
  }

  // Seed portfolio sections if empty
  const sectionCount = db.prepare("SELECT COUNT(*) AS cnt FROM portfolio_sections").get().cnt;
  if (sectionCount === 0) {
    seedPortfolioSections();
  }
}

function seedPortfolioSections(force = false) {
  const seed = JSON.parse(fs.readFileSync(SEED_PATH, "utf8"));
  const now = new Date().toISOString();

  const defaultSettings = {
    themeId: "default-butter",
    customColors: {},
    enableSound: true,
    enableTrail: true,
    enable3DKeyboard: true
  };

  const sectionsMap = {
    ...seed,
    settings: defaultSettings
  };

  const upsert = db.prepare(
    force
      ? "INSERT OR REPLACE INTO portfolio_sections (key, value, updated_at) VALUES (?, ?, ?)"
      : "INSERT OR IGNORE INTO portfolio_sections (key, value, updated_at) VALUES (?, ?, ?)"
  );

  for (const [key, value] of Object.entries(sectionsMap)) {
    upsert.run(key, JSON.stringify(value), now);
  }
}

function getAllSections() {
  const rows = db.prepare("SELECT key, value, updated_at FROM portfolio_sections").all();
  const data = {};
  let lastUpdated = null;
  for (const row of rows) {
    try {
      data[row.key] = JSON.parse(row.value);
    } catch {
      data[row.key] = null;
    }
    if (!lastUpdated || row.updated_at > lastUpdated) {
      lastUpdated = row.updated_at;
    }
  }
  return { data, lastUpdated };
}

function getSection(key) {
  const row = db.prepare("SELECT value FROM portfolio_sections WHERE key = ?").get(key);
  if (!row) return null;
  return JSON.parse(row.value);
}

function saveSection(key, value) {
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO portfolio_sections (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
  ).run(key, JSON.stringify(value), now);
  return now;
}

function getPublicPortfolio() {
  const { data } = getAllSections();
  const settings = data.settings || { themeId: "default-butter", customColors: {} };
  const baseTheme = THEMES[settings.themeId] || THEMES["default-butter"];
  const mergedTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      ...(settings.customColors || {})
    }
  };

  // Strip sensitive fields like geminiKey before sending publicly
  const safeChat = data.chat ? { ...data.chat } : {};
  delete safeChat.geminiKey;
  safeChat.endpoint = "/api/chat";

  const safeConfig = data.config ? { ...data.config } : {};
  safeConfig.contactEndpoint = "/api/contact";

  return {
    meta: data.meta,
    config: safeConfig,
    chat: safeChat,
    profile: data.profile,
    nav: data.nav,
    hero: data.hero,
    marquee: data.marquee,
    approach: data.approach,
    sections: data.sections,
    experience: data.experience,
    education: data.education,
    achievements: data.achievements,
    links: data.links,
    footer: data.footer,
    skills: data.skills,
    keyboard: data.keyboard,
    featured: data.featured,
    workbench: data.workbench,
    theme: mergedTheme,
    uiSettings: {
      enableSound: settings.enableSound !== false,
      enableTrail: settings.enableTrail !== false,
      enable3DKeyboard: settings.enable3DKeyboard !== false
    }
  };
}

function getThemeBootstrap() {
  const settings = getSection("settings") || { themeId: "default-butter", customColors: {} };
  const baseTheme = THEMES[settings.themeId] || THEMES["default-butter"];
  const mergedTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      ...(settings.customColors || {})
    }
  };
  return {
    theme: mergedTheme,
    meta: getSection("meta") || {},
    profile: getSection("profile") || {},
    uiSettings: {
      enableSound: settings.enableSound !== false,
      enableTrail: settings.enableTrail !== false,
      enable3DKeyboard: settings.enable3DKeyboard !== false
    }
  };
}

function logActivity(action, detail = "") {
  db.prepare("INSERT INTO activity_logs (action, detail, created_at) VALUES (?, ?, ?)").run(
    action,
    detail,
    new Date().toISOString()
  );
}

module.exports = {
  db,
  initDatabase,
  seedPortfolioSections,
  getAllSections,
  getSection,
  saveSection,
  getPublicPortfolio,
  getThemeBootstrap,
  logActivity
};
