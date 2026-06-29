const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

const PAGES = [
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

const CMS_PAGES = new Set(["index.html", "courses.html", "exams.html", "teachers.html"]);

const OLD_HEAD = `  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONT_URL}" rel="stylesheet">
  <link rel="stylesheet" href="css/main.css">`;

const NEW_HEAD = `  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" href="/css/main.min.css" as="style">
  <link rel="preload" href="/assets/logo.png" as="image" type="image/png">
  <link rel="stylesheet" href="/css/main.min.css">
  <link rel="preload" as="style" href="${FONT_URL}" onload="this.onload=null;this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="${FONT_URL}"></noscript>`;

const OLD_SCRIPTS = [
  `  <script src="js/seo-config.js" defer></script>
  <script src="js/locale-ru.js" defer></script>
  <script src="js/locale-tj.js" defer></script>
  <script src="js/locale-en.js" defer></script>
  <script src="js/seo.js" defer></script>
  <script src="js/i18n-engine.js" defer></script>
  <script src="js/layout.js" defer></script>
  <script src="js/main.js" defer></script>`,
  `  <script src="js/seo-config.js" defer></script>
  <script src="js/locale-ru.js" defer></script>
  <script src="js/locale-tj.js" defer></script>
  <script src="js/locale-en.js" defer></script>
  <script src="js/seo.js" defer></script>
  <script src="js/i18n-engine.js" defer></script>
  <script src="js/cms-loader.js" defer></script>
  <script src="js/layout.js" defer></script>
  <script src="js/main.js" defer></script>`
];

const NEW_SCRIPTS = `  <script src="/js/seo-config.min.js" defer></script>
  <script src="/js/locale-loader.min.js" defer></script>`;

function patch(file) {
  const fp = path.join(ROOT, file);
  let html = fs.readFileSync(fp, "utf8");
  let changed = false;

  if (html.includes(OLD_HEAD)) {
    html = html.replace(OLD_HEAD, NEW_HEAD);
    changed = true;
  }

  for (const block of OLD_SCRIPTS) {
    if (html.includes(block)) {
      html = html.replace(block, NEW_SCRIPTS);
      changed = true;
      break;
    }
  }

  if (file === "index.html") {
    html = html.replace(/\s*<link rel="preconnect" href="https:\/\/images\.unsplash\.com" crossorigin>\n/, "\n");
    html = html.replace(/\s*<link rel="stylesheet" href="css\/placement-test\.css">\n/, "");
    html = html.replace(/\s*<script src="js\/placement-banks\.js" defer><\/script>\n/, "");
    html = html.replace(/\s*<script src="js\/placement-test\.js" defer><\/script>\n/, "");
    html = html.replace(/\s*<script src="js\/cms-loader\.js" defer><\/script>\n/, "");
    if (!html.includes("hero-bg-960.webp")) {
      html = html.replace(
        NEW_HEAD,
        NEW_HEAD +
          `\n  <link rel="preload" href="/assets/hero-bg-960.webp" as="image" type="image/webp" media="(max-width: 768px)">` +
          `\n  <link rel="preload" href="/assets/hero-bg-1440.webp" as="image" type="image/webp" media="(min-width: 769px)">`
      );
    }
    if (!html.includes('data-cms="true"')) {
      html = html.replace(/<body([^>]*)data-page="index.html"/, '<body$1data-page="index.html" data-cms="true"');
    }
    html = html.replace(/w=600&q=80/g, "w=400&q=75");
    changed = true;
  }

  if (CMS_PAGES.has(file) && file !== "index.html" && !html.includes('data-cms="true"')) {
    html = html.replace(/<body([^>]*)data-page="/, '<body$1data-cms="true" data-page="');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(fp, html);
    console.log("Patched", file);
  } else {
    console.log("Skipped (already patched?)", file);
  }
}

PAGES.forEach(patch);