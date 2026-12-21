const path = require("path");
const fs = require("fs");
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const { THEMES } = require("./themes");

const SEED_PATH = path.join(__dirname, "seedData.json");
const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || "ak6921584@gmail.com").trim().toLowerCase();

let client = null;
let database = null;
let connected = false;
let activeDbName = "";

function resolveDbName(uri) {
  if (process.env.MONGODB_DB_NAME && process.env.MONGODB_DB_NAME.trim()) {
    return process.env.MONGODB_DB_NAME.trim();
  }
  try {
    const parsed = new URL(uri);
    const fromPath = (parsed.pathname || "").replace(/^\/+/, "").trim();
    if (fromPath) return fromPath;
  } catch {}
  return "ashish_portfolio";
}

function getDb() {
  if (!database) {
    throw new Error("MongoDB is not initialized. Call initDatabase() first.");
  }
  return database;
}

function col(name) {
  return getDb().collection(name);
}

async function nextId(sequenceName) {
  const res = await col("counters").findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  const doc = res?.value ?? res;
  return Number(doc?.seq || 1);
}

async function initDatabase() {
  if (connected && database) return database;

  const uri = (process.env.MONGODB_URI || "").trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Add it to backend/.env or your hosting environment variables."
    );
  }

  activeDbName = resolveDbName(uri);
  client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000
  });

  await client.connect();
  database = client.db(activeDbName);
  await database.command({ ping: 1 });
  connected = true;

  await Promise.all([
    col("portfolio_sections").createIndex({ key: 1 }, { unique: true }),
    col("admin_users").createIndex({ email: 1 }, { unique: true, sparse: true }),
    col("enquiries").createIndex({ id: 1 }, { unique: true }),
    col("activity_logs").createIndex({ id: 1 }, { unique: true })
  ]);

  const now = new Date().toISOString();

  // Enforce single admin account bound to ADMIN_EMAIL (migrate existing admin hash in place)
  const existingAdmins = await col("admin_users").find({}).sort({ id: 1 }).toArray();
  if (existingAdmins.length === 0) {
    const defaultPassword = process.env.ADMIN_PASSWORD || "ashish@123";
    const hash = bcrypt.hashSync(defaultPassword, 10);
    await col("admin_users").insertOne({
      id: 1,
      email: ADMIN_EMAIL,
      username: ADMIN_EMAIL,
      role: "admin",
      password_hash: hash,
      created_at: now
    });
    await col("counters").updateOne(
      { _id: "admin_users" },
      { $max: { seq: 1 } },
      { upsert: true }
    );
  } else {
    const primary = existingAdmins.find(a => (a.email || "").toLowerCase() === ADMIN_EMAIL) || existingAdmins[0];
    await col("admin_users").updateOne(
      { _id: primary._id },
      {
        $set: {
          id: 1,
          email: ADMIN_EMAIL,
          username: ADMIN_EMAIL,
          role: "admin"
        }
      }
    );
    // Remove any extra admin accounts so strictly one admin exists
    await col("admin_users").deleteMany({ _id: { $ne: primary._id } });
  }

  // Seed portfolio sections if empty
  const sectionCount = await col("portfolio_sections").countDocuments();
  if (sectionCount === 0) {
    await seedPortfolioSections(false);
  }

  console.log(`[db] Connected to MongoDB Atlas (database: ${activeDbName})`);
  return database;
}

function getDbStatus() {
  return {
    type: "mongodb",
    connected,
    database: activeDbName
  };
}

async function closeDatabase() {
  if (client) {
    await client.close();
    client = null;
    database = null;
    connected = false;
  }
}

async function seedPortfolioSections(force = false) {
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

  const ops = Object.entries(sectionsMap).map(([key, value]) => ({
    updateOne: {
      filter: { key },
      update: force
        ? { $set: { key, value, updated_at: now } }
        : { $setOnInsert: { key, value, updated_at: now } },
      upsert: true
    }
  }));

  if (ops.length) {
    await col("portfolio_sections").bulkWrite(ops);
  }
}

async function getAllSections() {
  const rows = await col("portfolio_sections")
    .find({}, { projection: { _id: 0, key: 1, value: 1, updated_at: 1 } })
    .toArray();
  const data = {};
  let lastUpdated = null;
  for (const row of rows) {
    data[row.key] = row.value ?? null;
    if (!lastUpdated || (row.updated_at && row.updated_at > lastUpdated)) {
      lastUpdated = row.updated_at;
    }
  }
  return { data, lastUpdated };
}

async function getSection(key) {
  const row = await col("portfolio_sections").findOne(
    { key },
    { projection: { _id: 0, value: 1 } }
  );
  return row ? row.value : null;
}

async function saveSection(key, value) {
  const now = new Date().toISOString();
  await col("portfolio_sections").updateOne(
    { key },
    { $set: { key, value, updated_at: now } },
    { upsert: true }
  );
  return now;
}

function mergeTheme(settings) {
  const s = settings || { themeId: "default-butter", customColors: {} };
  const baseTheme = THEMES[s.themeId] || THEMES["default-butter"];
  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      ...(s.customColors || {})
    }
  };
}

async function getPublicPortfolio() {
  const { data } = await getAllSections();
  const settings = data.settings || { themeId: "default-butter", customColors: {} };
  const mergedTheme = mergeTheme(settings);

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

async function getThemeBootstrap() {
  const [settingsDoc, metaDoc, profileDoc] = await col("portfolio_sections")
    .find(
      { key: { $in: ["settings", "meta", "profile"] } },
      { projection: { _id: 0, key: 1, value: 1 } }
    )
    .toArray()
    .then(rows => {
      const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
      return [map.settings, map.meta, map.profile];
    });

  const settings = settingsDoc || { themeId: "default-butter", customColors: {} };
  return {
    theme: mergeTheme(settings),
    meta: metaDoc || {},
    profile: profileDoc || {},
    uiSettings: {
      enableSound: settings.enableSound !== false,
      enableTrail: settings.enableTrail !== false,
      enable3DKeyboard: settings.enable3DKeyboard !== false
    }
  };
}

async function getAdminByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || normalized !== ADMIN_EMAIL) return null;
  return col("admin_users").findOne({ email: normalized }, { projection: { _id: 0 } });
}

function getAdminEmail() {
  return ADMIN_EMAIL;
}

async function getAdminById(id) {
  return col("admin_users").findOne({ id: Number(id) }, { projection: { _id: 0 } });
}

async function updateAdminPassword(id, passwordHash) {
  await col("admin_users").updateOne(
    { id: Number(id) },
    { $set: { password_hash: passwordHash } }
  );
}

async function createEnquiry({ name, email, phone, topic, message, ip }) {
  const id = await nextId("enquiries");
  const now = new Date().toISOString();
  await col("enquiries").insertOne({
    id,
    name,
    email,
    phone,
    topic,
    message,
    status: "unread",
    ip,
    created_at: now
  });
  return id;
}

async function getEnquiries() {
  return col("enquiries")
    .find({}, { projection: { _id: 0 } })
    .sort({ id: -1 })
    .toArray();
}

async function countEnquiries() {
  const [unreadCount, totalEnquiries] = await Promise.all([
    col("enquiries").countDocuments({ status: "unread" }),
    col("enquiries").countDocuments()
  ]);
  return { unreadCount, totalEnquiries };
}

async function updateEnquiryStatus(id, status) {
  await col("enquiries").updateOne({ id: Number(id) }, { $set: { status } });
}

async function deleteEnquiry(id) {
  await col("enquiries").deleteOne({ id: Number(id) });
}

async function logActivity(action, detail = "") {
  const id = await nextId("activity_logs");
  await col("activity_logs").insertOne({
    id,
    action,
    detail,
    created_at: new Date().toISOString()
  });
}

async function getRecentLogs(limit = 12) {
  return col("activity_logs")
    .find({}, { projection: { _id: 0 } })
    .sort({ id: -1 })
    .limit(limit)
    .toArray();
}

module.exports = {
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
};
