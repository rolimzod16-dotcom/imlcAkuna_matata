const fs = require("fs");
const path = require("path");
const { minify: minifyJs } = require("terser");
const CleanCSS = require("clean-css");

const ROOT = path.join(__dirname, "..");

const JS_FILES = [
  "js/analytics.js",
  "js/seo-config.js",
  "js/locale-ru.js",
  "js/locale-tj.js",
  "js/locale-en.js",
  "js/i18n-engine.js",
  "js/seo.js",
  "js/layout.js",
  "js/main.js",
  "js/cms-loader.js",
  "js/locale-loader.js",
  "js/placement-banks.js",
  "js/placement-test.js"
];

const CSS_FILES = ["css/main.css", "css/placement-test.css"];

async function minifyFile(rel) {
  const src = path.join(ROOT, rel);
  const ext = path.extname(rel);
  const out = src.replace(ext, ".min" + ext);
  const code = fs.readFileSync(src, "utf8");

  if (ext === ".js") {
    const result = await minifyJs(code, { compress: true, mangle: true, format: { comments: false } });
    if (result.error) throw result.error;
    fs.writeFileSync(out, result.code);
  } else {
    const result = new CleanCSS({ level: 2 }).minify(code);
    if (result.errors.length) throw new Error(result.errors.join("\n"));
    fs.writeFileSync(out, result.styles);
  }

  const before = Buffer.byteLength(code);
  const after = fs.statSync(out).size;
  console.log(`${rel} → ${path.basename(out)} (${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB)`);
}

async function run() {
  for (const f of JS_FILES) {
    if (fs.existsSync(path.join(ROOT, f))) await minifyFile(f);
  }
  for (const f of CSS_FILES) {
    if (fs.existsSync(path.join(ROOT, f))) await minifyFile(f);
  }
  console.log("Minification complete.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});