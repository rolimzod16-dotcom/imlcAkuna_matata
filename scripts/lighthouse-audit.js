const fs = require("fs");
const path = require("path");

const CHROME =
  process.env.CHROME_PATH ||
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";

const PAGES = [
  { name: "Home", path: "/ru/" },
  { name: "About", path: "/ru/about.html" },
  { name: "Courses", path: "/ru/courses.html" },
  { name: "Exams", path: "/ru/exams.html" },
  { name: "Teachers", path: "/ru/teachers.html" },
  { name: "Study Abroad", path: "/ru/study-abroad.html" },
  { name: "Contact", path: "/ru/contact.html" },
  { name: "Privacy", path: "/ru/privacy.html" },
  { name: "Terms", path: "/ru/terms.html" },
  { name: "Cookies", path: "/ru/cookies.html" },
  { name: "Disclaimer", path: "/ru/disclaimer.html" }
];

const BASE = process.env.AUDIT_URL || "http://127.0.0.1:3001";

const PROFILES = [
  {
    label: "mobile",
    formFactor: "mobile",
    screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 3, disabled: false }
  },
  {
    label: "desktop",
    formFactor: "desktop",
    screenEmulation: { mobile: false, width: 1366, height: 768, deviceScaleFactor: 1, disabled: false }
  }
];

async function auditPage(lighthouse, chromeLauncher, profile, page) {
  const chrome = await chromeLauncher.launch({
    chromePath: CHROME,
    chromeFlags: ["--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
  });
  try {
    const url = BASE + page.path;
    const runner = await lighthouse(url, {
      logLevel: "error",
      output: "json",
      port: chrome.port,
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      formFactor: profile.formFactor,
      screenEmulation: profile.screenEmulation
    });
    const c = runner.lhr.categories;
    if (runner.lhr.runtimeError) {
      return { page: page.name, error: runner.lhr.runtimeError.message };
    }
    return {
      page: page.name,
      performance: Math.round((c.performance?.score || 0) * 100),
      accessibility: Math.round((c.accessibility?.score || 0) * 100),
      bestPractices: Math.round((c["best-practices"]?.score || 0) * 100),
      seo: Math.round((c.seo?.score || 0) * 100)
    };
  } finally {
    try {
      await chrome.kill();
    } catch (_) {}
  }
}

async function run() {
  const lighthouse = (await import("lighthouse")).default;
  const chromeLauncher = await import("chrome-launcher");
  const summary = { generatedAt: new Date().toISOString(), baseUrl: BASE, profiles: {} };

  for (const profile of PROFILES) {
    const rows = [];
    for (const page of PAGES) {
      process.stdout.write(`[${profile.label}] ${page.name}… `);
      const row = await auditPage(lighthouse, chromeLauncher, profile, page);
      rows.push(row);
      if (row.error) console.log("FAILED:", row.error);
      else console.log(`P:${row.performance} A:${row.accessibility} BP:${row.bestPractices} SEO:${row.seo}`);
    }
    const ok = rows.filter((r) => !r.error);
    summary.profiles[profile.label] = {
      pages: rows,
      averages: ok.length
        ? {
            performance: Math.round(ok.reduce((s, r) => s + r.performance, 0) / ok.length),
            accessibility: Math.round(ok.reduce((s, r) => s + r.accessibility, 0) / ok.length),
            bestPractices: Math.round(ok.reduce((s, r) => s + r.bestPractices, 0) / ok.length),
            seo: Math.round(ok.reduce((s, r) => s + r.seo, 0) / ok.length)
          }
        : null
    };
  }

  const out = path.join(__dirname, "..", "lighthouse-perf-summary.json");
  fs.writeFileSync(out, JSON.stringify(summary, null, 2));
  console.log("\nAverages:");
  if (summary.profiles.mobile.averages) {
    console.log("Mobile P:", summary.profiles.mobile.averages.performance);
    console.log("Desktop P:", summary.profiles.desktop.averages.performance);
  }
  console.log("Written to lighthouse-perf-summary.json");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});