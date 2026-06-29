const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.join(__dirname, "..");
const { getCMS, saveCMS } = require("../server/cms-store");

const TEST = {
  phone: "+992 90 999 8877",
  whatsapp: "+992909998877",
  email: "test-contact@imlc.tj",
  address: {
    ru: "Тестовый адрес 99, Душанбе",
    tj: "Суроғаи тестӣ 99, Душанбе",
    en: "Test Address 99, Dushanbe"
  },
  social: {
    whatsapp: "https://wa.me/992909998877",
    telegram: "https://t.me/imlc_test_channel",
    facebook: "",
    instagram: ""
  }
};

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, body }));
    }).on("error", reject);
  });
}

async function run() {
  const cms = getCMS();
  const backup = JSON.parse(JSON.stringify(cms.settings));
  cms.settings = { ...cms.settings, ...TEST };
  saveCMS(cms);
  console.log("1. Saved test contact settings to cms.json");

  const api = await get("http://127.0.0.1:3001/api/public/content");
  if (api.status !== 200) throw new Error("API not reachable — start server first");
  const data = JSON.parse(api.body);
  const s = data.settings;
  const checks = [
    ["phone", s.phone === TEST.phone],
    ["email", s.email === TEST.email],
    ["whatsapp link", s.social?.whatsapp === TEST.social.whatsapp],
    ["telegram link", s.social?.telegram === TEST.social.telegram],
    ["address.ru", s.address?.ru === TEST.address.ru]
  ];
  console.log("2. Public API /api/public/content:");
  checks.forEach(([k, ok]) => console.log(`   ${ok ? "PASS" : "FAIL"} ${k}: ${ok ? "ok" : JSON.stringify(s)}`));

  const contactHtml = fs.readFileSync(path.join(ROOT, "contact.html"), "utf8");
  const htmlAttrs = ["data-cms-phone", "data-cms-email", "data-cms-address", "data-cms-whatsapp", "data-cms-telegram"];
  console.log("3. contact.html CMS hooks:");
  htmlAttrs.forEach((a) => console.log(`   ${contactHtml.includes(a) ? "PASS" : "FAIL"} ${a}`));

  const loader = fs.readFileSync(path.join(ROOT, "js", "cms-loader.js"), "utf8");
  console.log("4. cms-loader.js:");
  console.log(`   ${loader.includes("applyContactSettings") ? "PASS" : "FAIL"} applyContactSettings`);
  console.log(`   ${loader.includes("imlc-layout-ready") ? "PASS" : "FAIL"} layout-ready re-apply`);

  const localeLoader = fs.readFileSync(path.join(ROOT, "js", "locale-loader.js"), "utf8");
  console.log("5. locale-loader.js:");
  console.log(`   ${localeLoader.includes('"/js/cms-loader.min.js"') && !localeLoader.includes("needsCms") ? "PASS" : "FAIL"} cms-loader on all pages`);

  cms.settings = backup;
  saveCMS(cms);
  console.log("6. Restored original contact settings in cms.json");

  const failed = checks.filter(([, ok]) => !ok).length;
  if (failed) process.exit(1);
  console.log("\nAll automated checks passed.");
}

run().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});