const http = require("http");
const chromeLauncher = require("chrome-launcher");
const puppeteer = require("puppeteer-core");

const BASE = process.env.IMLC_BASE || "http://127.0.0.1:3001";

function get(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve({ status: res.statusCode, body: data }));
      })
      .on("error", reject);
  });
}

async function launchBrowser() {
  const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless", "--no-sandbox"] });
  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${chrome.port}`,
    defaultViewport: null
  });
  return { browser, chrome };
}

async function checkPage(page, label) {
  const result = await page.evaluate(() => {
    const header = document.querySelector(".header");
    const logo = document.querySelector(".logo-img");
    const navLinks = Array.from(document.querySelectorAll(".nav a")).map((a) => a.textContent.trim());
    const mobileNav = document.querySelector(".mobile-nav");
    const navToggle = document.querySelector(".nav-toggle");
    const langBtns = Array.from(document.querySelectorAll(".header .lang-switcher button")).map((b) =>
      b.textContent.trim()
    );
    const cta = document.querySelector(".header-cta");
    const logoBox = logo ? logo.getBoundingClientRect() : null;
    const navEl = document.querySelector(".nav");
    return {
      hasHeader: !!header,
      logoSrc: logo?.getAttribute("src") || "",
      logoVisible: !!(logoBox && logoBox.width > 0 && logoBox.height > 0),
      navLinks,
      navDisplay: navEl ? getComputedStyle(navEl).display : "none",
      toggleDisplay: navToggle ? getComputedStyle(navToggle).display : "none",
      langBtns,
      hasCta: !!cta,
      mobileNavExists: !!mobileNav
    };
  });
  console.log(`\n[${label}]`, JSON.stringify(result, null, 2));
  return result;
}

async function verify() {
  const home = await get(`${BASE}/ru/`);
  if (home.status !== 200) throw new Error(`Home status ${home.status}`);

  const { browser, chrome } = await launchBrowser();
  try {
    const desktop = await browser.newPage();
    await desktop.setViewport({ width: 1280, height: 800 });
    await desktop.goto(`${BASE}/ru/`, { waitUntil: "networkidle2", timeout: 30000 });
    await desktop.waitForSelector(".header .logo-img", { timeout: 10000 });
    const desktopResult = await checkPage(desktop, "desktop");
    await desktop.screenshot({ path: "scripts/header-desktop.png" });

    const mobile = await browser.newPage();
    await mobile.setViewport({ width: 390, height: 844 });
    await mobile.goto(`${BASE}/ru/`, { waitUntil: "networkidle2", timeout: 30000 });
    await mobile.waitForSelector(".header .logo-img", { timeout: 10000 });
    const mobileResult = await checkPage(mobile, "mobile");
    await mobile.screenshot({ path: "scripts/header-mobile.png" });

    await mobile.click(".nav-toggle");
    await mobile.waitForSelector(".mobile-nav.open", { timeout: 5000 });
    const mobileOpen = await mobile.evaluate(() => ({
      mobileOpen: document.querySelector(".mobile-nav")?.classList.contains("open"),
      mobileLinks: Array.from(document.querySelectorAll(".mobile-nav a")).map((a) => a.textContent.trim()).length
    }));
    console.log("\n[mobile-menu-open]", JSON.stringify(mobileOpen, null, 2));

    const pages = ["courses.html", "exams.html", "teachers.html", "study-abroad.html", "about.html", "contact.html"];
    const linkChecks = [];
    for (const p of pages) {
      const res = await get(`${BASE}/ru/${p}`);
      linkChecks.push({ page: p, status: res.status });
    }
    console.log("\nLink checks:", linkChecks);

    const pass =
      desktopResult.hasHeader &&
      desktopResult.logoVisible &&
      desktopResult.logoSrc.includes("logo.png") &&
      desktopResult.navLinks.length >= 7 &&
      desktopResult.langBtns.length >= 3 &&
      desktopResult.hasCta &&
      desktopResult.navDisplay === "flex" &&
      mobileResult.hasHeader &&
      mobileResult.logoVisible &&
      mobileResult.mobileNavExists &&
      mobileResult.toggleDisplay !== "none" &&
      mobileOpen.mobileOpen &&
      mobileOpen.mobileLinks >= 7 &&
      linkChecks.every((c) => c.status === 200);

    console.log(pass ? "\nPASS: Header restoration verified" : "\nFAIL: Header verification failed");
    process.exit(pass ? 0 : 1);
  } finally {
    await browser.disconnect();
    await chrome.kill();
  }
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});