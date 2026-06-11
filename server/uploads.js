const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const ALLOWED = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/svg+xml": ".svg",
  "image/webp": ".webp"
};
const MAX_SIZE = 5 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const ct = req.headers["content-type"] || "";
    if (!ct.includes("multipart/form-data")) {
      return reject(new Error("Expected multipart/form-data"));
    }
    const boundary = ct.split("boundary=")[1];
    if (!boundary) return reject(new Error("Missing boundary"));

    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const buf = Buffer.concat(chunks);
        const parts = buf.toString("binary").split("--" + boundary);
        const fields = {};
        let file = null;

        for (const part of parts) {
          if (!part || part === "--\r\n" || part === "--") continue;
          const idx = part.indexOf("\r\n\r\n");
          if (idx === -1) continue;
          const header = part.slice(0, idx);
          const body = part.slice(idx + 4).replace(/\r\n$/, "");

          const nameMatch = header.match(/name="([^"]+)"/);
          const filenameMatch = header.match(/filename="([^"]+)"/);
          const typeMatch = header.match(/Content-Type:\s*([^\r\n]+)/i);

          if (filenameMatch) {
            const mime = (typeMatch?.[1] || "").trim().toLowerCase();
            if (!ALLOWED[mime]) throw new Error("Invalid file type. Allowed: PNG, JPG, SVG, WEBP");
            const data = Buffer.from(body, "binary");
            if (data.length > MAX_SIZE) throw new Error("File too large (max 5MB)");
            file = { field: nameMatch?.[1], filename: filenameMatch[1], mime, data };
          } else if (nameMatch) {
            fields[nameMatch[1]] = body;
          }
        }
        resolve({ fields, file });
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function saveUpload(file, subfolder = "") {
  const ext = ALLOWED[file.mime] || path.extname(file.filename).toLowerCase();
  const name = crypto.randomUUID() + ext;
  const dir = path.join(UPLOAD_DIR, subfolder);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const full = path.join(dir, name);
  fs.writeFileSync(full, file.data);
  return "/uploads/" + (subfolder ? subfolder + "/" : "") + name;
}

function deleteUpload(urlPath) {
  if (!urlPath || !urlPath.startsWith("/uploads/")) return;
  const full = path.join(__dirname, "..", urlPath.replace(/^\//, ""));
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

function listUploads() {
  function walk(dir, base = "") {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).flatMap((f) => {
      const full = path.join(dir, f);
      const rel = base ? base + "/" + f : f;
      if (fs.statSync(full).isDirectory()) return walk(full, rel);
      return [{ path: "/uploads/" + rel, name: f, size: fs.statSync(full).size, modified: fs.statSync(full).mtime.toISOString() }];
    });
  }
  return walk(UPLOAD_DIR);
}

module.exports = { parseMultipart, saveUpload, deleteUpload, listUploads, UPLOAD_DIR, ALLOWED };