/**
 * Generates sitemap.xml with multilingual URLs and hreflang alternates.
 * Run: node scripts/generate-sitemap.js
 */
const fs = require("fs");
const path = require("path");

const SITE_URL = "https://modernlanguagess.center";
const LASTMOD = new Date().toISOString().split("T")[0];

const LANGS = [
  { code: "ru", hreflang: "ru" },
  { code: "tj", hreflang: "tg" },
  { code: "en", hreflang: "en" }
];

const ROOT = path.join(__dirname, "..");
const EXCLUDE = ["admin.html"];

const htmlFiles = fs.readdirSync(ROOT)
  .filter(f => f.endsWith(".html") && !EXCLUDE.includes(f))
  .sort();

function getMeta(slug) {
  if (!slug) {
    return { priority: "1.0", changefreq: "weekly" };
  }
  if (slug === "index.html") {
    return { priority: "1.0", changefreq: "weekly" };
  }
  const highPriority = ["courses.html", "exams.html", "blog.html"];
  if (highPriority.includes(slug)) {
    return { priority: "0.9", changefreq: "weekly" };
  }
  const mediumPriority = [
    "about.html",
    "teachers.html",
    "study-abroad.html",
    "contact.html",
    "faq.html",
    "results.html"
  ];
  if (mediumPriority.includes(slug)) {
    return { priority: "0.8", changefreq: "monthly" };
  }
  if (slug.startsWith("blog-")) {
    return { priority: "0.6", changefreq: "weekly" };
  }
  const lowPriority = ["privacy.html", "terms.html", "cookies.html", "disclaimer.html"];
  if (lowPriority.includes(slug)) {
    return { priority: "0.3", changefreq: "yearly" };
  }
  return { priority: "0.5", changefreq: "monthly" };
}

const PAGES = htmlFiles.map(f => {
  const slug = f === "index.html" ? "" : f;
  const meta = getMeta(slug || f);
  return { slug, ...meta };
});

function pageUrl(lang, slug) {
  if (!slug) return `${SITE_URL}/${lang}/`;
  return `${SITE_URL}/${lang}/${slug}`;
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
xml += `<urlset\nxmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\nxmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

for (const page of PAGES) {
  for (const lang of LANGS) {
    const loc = pageUrl(lang.code, page.slug);
    xml += `  <url>\n`;
    xml += `    <loc>${esc(loc)}</loc>\n`;
    xml += `    <lastmod>${LASTMOD}</lastmod>\n`;
    xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
    xml += `    <priority>${page.priority}</priority>\n`;
    for (const alt of LANGS) {
      xml += `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${esc(pageUrl(alt.code, page.slug))}"/>\n`;
    }
    xml += `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(pageUrl("ru", page.slug))}"/>\n`;
    xml += `  </url>\n`;
  }
}

xml += `</urlset>\n`;

const out = path.join(__dirname, "..", "sitemap.xml");
fs.writeFileSync(out, xml);
console.log("Generated sitemap.xml with", PAGES.length * LANGS.length, "URLs");