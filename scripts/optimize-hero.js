const fs = require("fs");
const path = require("path");
const https = require("https");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
const SRC_URL =
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1920&q=85";

function fetchBuffer(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "User-Agent": "IMLC-Optimizer/1.0" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return fetchBuffer(res.headers.location).then(resolve).catch(reject);
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      })
      .on("error", reject);
  });
}

async function run() {
  fs.mkdirSync(ASSETS, { recursive: true });
  console.log("Downloading hero source…");
  const buf = await fetchBuffer(SRC_URL);

  const sizes = [
    { name: "hero-bg-640.webp", width: 640, quality: 72 },
    { name: "hero-bg-960.webp", width: 960, quality: 75 },
    { name: "hero-bg-1440.webp", width: 1440, quality: 78 },
    { name: "hero-bg-1920.webp", width: 1920, quality: 80 }
  ];

  for (const s of sizes) {
    const out = path.join(ASSETS, s.name);
    await sharp(buf).resize(s.width, null, { withoutEnlargement: true }).webp({ quality: s.quality }).toFile(out);
    const kb = Math.round(fs.statSync(out).size / 1024);
    console.log(`  ${s.name} — ${kb} KB`);
  }
  console.log("Hero images ready.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});