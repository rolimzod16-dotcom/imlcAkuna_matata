require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const adminApi = require("./admin-api");
const publicApi = require("./public-api");
const { getCMS } = require("./cms-store");
const { isConfigured } = require("./telegram");

const app = express();
const PORT = process.env.PORT || 3001;
const ROOT = path.join(__dirname, "..");
const ADMIN_DIR = path.join(ROOT, "admin");

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.use("/api/public", publicApi);
app.use("/api/admin", adminApi);

// Legacy placement admin routes redirect to new admin API
app.post("/api/admin/login", (req, res) => {
  res.status(410).json({ error: "Use POST /api/admin/auth/login with username and password" });
});

app.use((req, res, next) => {
  const match = req.path.match(/^\/(tj|ru|en)(\/.*)?$/);
  if (match) {
    const rest = match[2] || "/";
    req.url = rest === "/" ? "/index.html" : rest;
  }
  next();
});

app.use("/uploads", express.static(path.join(ROOT, "uploads")));
app.use(express.static(ROOT));
app.use("/admin", express.static(ADMIN_DIR));

app.get("/admin", (req, res) => {
  res.sendFile(path.join(ADMIN_DIR, "index.html"));
});

app.get("/admin/*", (req, res, next) => {
  const file = path.join(ADMIN_DIR, req.path.replace("/admin/", ""));
  if (fs.existsSync(file) && !fs.statSync(file).isDirectory()) return res.sendFile(file);
  res.sendFile(path.join(ADMIN_DIR, "index.html"));
});

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  const pagePath = req.path.replace(/^\/(tj|ru|en)/, "") || "/";
  const file = path.join(ROOT, pagePath === "/" ? "index.html" : pagePath);
  if (file.endsWith(".html") && fs.existsSync(file)) return res.sendFile(file);
  next();
});

getCMS();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`IMLC server listening on port ${PORT}`);
  console.log(`Admin panel http://localhost:${PORT}/admin`);
  console.log(`Login: admin / admin123`);
  console.log(`Telegram notifications: ${isConfigured() ? "enabled" : "disabled (set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_IDS)"}`);
});