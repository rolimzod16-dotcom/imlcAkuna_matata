const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const AUTH_FILE = path.join(__dirname, "data", "auth.json");
const SECRET = process.env.ADMIN_SECRET || "imlc-cms-secret-2026";
const sessions = new Map();

function ensureAuth() {
  const dir = path.dirname(AUTH_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(AUTH_FILE)) {
    const hash = hashPassword("admin123");
    fs.writeFileSync(AUTH_FILE, JSON.stringify({ username: "admin", ...hash }, null, 2));
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, passwordHash: hash };
}

function verifyPassword(password, salt, passwordHash) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(passwordHash));
}

function readAuth() {
  ensureAuth();
  return JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
}

function writeAuth(data) {
  fs.writeFileSync(AUTH_FILE, JSON.stringify(data, null, 2));
}

function createToken(username) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${username}:${exp}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  const token = Buffer.from(`${payload}:${sig}`).toString("base64url");
  sessions.set(token, { username, exp });
  return token;
}

function validateToken(token) {
  if (!token) return null;
  const cached = sessions.get(token);
  if (cached && cached.exp > Date.now()) return cached.username;
  try {
    const raw = Buffer.from(token, "base64url").toString();
    const [username, expStr, sig] = raw.split(":");
    const payload = `${username}:${expStr}`;
    const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
    if (sig !== expected || Number(expStr) < Date.now()) return null;
    sessions.set(token, { username, exp: Number(expStr) });
    return username;
  } catch {
    return null;
  }
}

function login(username, password) {
  const auth = readAuth();
  if (username !== auth.username) return null;
  if (!verifyPassword(password, auth.salt, auth.passwordHash)) return null;
  return { token: createToken(username), username };
}

function changePassword(currentPassword, newPassword) {
  const auth = readAuth();
  if (!verifyPassword(currentPassword, auth.salt, auth.passwordHash)) {
    throw new Error("Current password is incorrect");
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error("New password must be at least 6 characters");
  }
  const hash = hashPassword(newPassword);
  writeAuth({ username: auth.username, ...hash });
  return true;
}

function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const user = validateToken(token);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  req.adminUser = user;
  next();
}

ensureAuth();

module.exports = { login, changePassword, requireAdmin, validateToken };