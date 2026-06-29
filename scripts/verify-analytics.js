const chromeLauncher = require("chrome-launcher");
const puppeteer = require("puppeteer-core");

const BASE = process.env.IMLC_BASE || "http://127.0.0.1:3001";
const GA_ID = "G-HQ0X37ZXZ1";

const URLS = [
  "/ru/",
  "/en/",
  "/tj/",
  "/ru/contact.html",
  "/ru/courses.html",
  "/ru/about.html",
  "/ru/exams.html",
  "/ru/teachers.html",
  "/ru/study-abroad.html",
  "/ru/privacy.html"
];

async function verify() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless", "--no-sandbox"] });
  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${chrome.port}`,
    defaultViewport: null
  });

  const results = [];
  try {
    for (const url of URLS) {
      const page = await browser.newPage();
      const gaRequests = [];
      page.on("request", (req) => {
        const u = req.url();
        if (u.includes("googletagmanager.com/gtag/js") || u.includes("google-analytics.com/g/collect")) {
          gaRequests.push(u);
        }
      });

      const res = await page.goto(`${BASE}${url}`, { waitUntil: "networkidle2", timeout: 30000 });
      await page.waitForFunction(() => typeof window.gtag === "function", { timeout: 10000 });

      const state = await page.evaluate((id) => {
        const headHtml = document.head.innerHTML;
        const hasGtagScript = !!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${id}"]`);
        const hasAnalyticsScript = !!document.querySelector('script[src="/js/analytics.min.js"]');
        const dl = window.dataLayer || [];
        const hasConfig = dl.some((e) => Array.isArray(e) && e[0] === "config" && e[1] === id);
        const hasJs = dl.some((e) => Array.isArray(e) && e[0] === "js");
        return {
          hasGtagScript,
          hasAnalyticsScript,
          hasGtagFn: typeof window.gtag === "function",
          dataLayerLength: dl.length,
          hasConfig,
          hasJs,
          headHasId: headHtml.includes(id)
        };
      }, GA_ID);

      results.push({
        url,
        status: res.status(),
        gaRequests: gaRequests.length,
        ...state,
        pass:
          res.status() === 200 &&
          state.hasGtagScript &&
          state.hasAnalyticsScript &&
          state.hasGtagFn &&
          state.hasConfig &&
          state.hasJs &&
          gaRequests.length > 0
      });
      await page.close();
    }
  } finally {
    await browser.disconnect();
    try {
      await chrome.kill();
    } catch (_) {}
  }

  console.log(JSON.stringify(results, null, 2));
  const allPass = results.every((r) => r.pass);
  console.log(allPass ? "\nPASS: GA4 tracking verified on all pages" : "\nFAIL: GA4 verification failed");
  process.exit(allPass ? 0 : 1);
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});