const fs = require("fs");
const path = require("path");

const CHROME =
  process.env.CHROME_PATH ||
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";

const PAGES = [
  { name: "Home", url: "http://localhost:3001/ru/" },
  { name: "About", url: "http://localhost:3001/ru/about.html" },
  { name: "Courses", url: "http://localhost:3001/ru/courses.html" },
  { name: "Exams", url: "http://localhost:3001/ru/exams.html" },
  { name: "Teachers", url: "http://localhost:3001/ru/teachers.html" },
  { name: "Study Abroad", url: "http://localhost:3001/ru/study-abroad.html" },
  { name: "Contact", url: "http://localhost:3001/ru/contact.html" },
  { name: "Privacy", url: "http://localhost:3001/ru/privacy.html" },
  { name: "Terms", url: "http://localhost:3001/ru/terms.html" },
  { name: "Cookies", url: "http://localhost:3001/ru/cookies.html" },
  { name: "Disclaimer", url: "http://localhost:3001/ru/disclaimer.html" }
];

async function run() {
  const lighthouse = (await import("lighthouse")).default;
  const chromeLauncher = await import("chrome-launcher");

  const chrome = await chromeLauncher.launch({
    chromePath: CHROME,
    chromeFlags: ["--headless", "--no-sandbox", "--disable-gpu"]
  });

  const options = {
    logLevel: "error",
    output: "json",
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    port: chrome.port,
    formFactor: "mobile",
    screenEmulation: {
      mobile: true,
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      disabled: false
    },
    emulatedUserAgent:
      "Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
  };

  const results = [];

  for (const page of PAGES) {
    process.stdout.write(`Auditing ${page.name}... `);
    try {
      const runnerResult = await lighthouse(page.url, options);
      const cats = runnerResult.lhr.categories;
      const row = {
        page: page.name,
        url: page.url,
        performance: Math.round((cats.performance?.score || 0) * 100),
        accessibility: Math.round((cats.accessibility?.score || 0) * 100),
        bestPractices: Math.round((cats["best-practices"]?.score || 0) * 100),
        seo: Math.round((cats.seo?.score || 0) * 100)
      };
      results.push(row);
      console.log(
        `P:${row.performance} A:${row.accessibility} BP:${row.bestPractices} SEO:${row.seo}`
      );
    } catch (err) {
      console.log(`FAILED (${err.message})`);
      results.push({ page: page.name, url: page.url, error: err.message });
    }
  }

  try {
    await chrome.kill();
  } catch (_) { /* Windows temp cleanup */ }

  const outDir = path.join(__dirname, "..");
  const summary = {
    generatedAt: new Date().toISOString(),
    device: "Mobile (390×844, Pixel 5 UA)",
    pages: results
  };
  const averages = results.filter((r) => !r.error);
  if (averages.length) {
    summary.averages = {
      performance: Math.round(
        averages.reduce((s, r) => s + r.performance, 0) / averages.length
      ),
      accessibility: Math.round(
        averages.reduce((s, r) => s + r.accessibility, 0) / averages.length
      ),
      bestPractices: Math.round(
        averages.reduce((s, r) => s + r.bestPractices, 0) / averages.length
      ),
      seo: Math.round(averages.reduce((s, r) => s + r.seo, 0) / averages.length)
    };
  }

  fs.writeFileSync(
    path.join(outDir, "lighthouse-mobile-summary.json"),
    JSON.stringify(summary, null, 2)
  );
  console.log("\nSummary written to lighthouse-mobile-summary.json");
  console.log(JSON.stringify(summary.averages || {}, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});