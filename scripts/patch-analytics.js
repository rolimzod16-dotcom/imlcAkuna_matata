const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const GA_SNIPPET = `  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-HQ0X37ZXZ1"></script>
  <script src="/js/analytics.min.js"></script>
`;

const PUBLIC_PAGES = [
  "index.html",
  "about.html",
  "courses.html",
  "exams.html",
  "teachers.html",
  "study-abroad.html",
  "contact.html",
  "privacy.html",
  "terms.html",
  "cookies.html",
  "disclaimer.html"
];

let patched = 0;
for (const file of PUBLIC_PAGES) {
  const fp = path.join(ROOT, file);
  let html = fs.readFileSync(fp, "utf8");
  if (html.includes("G-HQ0X37ZXZ1")) {
    console.log("skip (already has GA):", file);
    continue;
  }
  if (!html.includes("<head>")) {
    console.warn("no <head> in", file);
    continue;
  }
  html = html.replace("<head>", "<head>\n" + GA_SNIPPET);
  fs.writeFileSync(fp, html);
  patched++;
  console.log("patched:", file);
}
console.log(`Done. Patched ${patched} file(s).`);