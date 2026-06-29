/* IMLC SEO configuration — https://modernlanguagess.center */
(function (global) {
  const SITE_URL = "https://modernlanguagess.center";
  const SITE_NAME = "International Modern Language Center";
  const ORG_NAME = "International Modern Language Center";
  const LOGO_URL = `${SITE_URL}/assets/logo.png`;
  const LASTMOD = "2026-06-06";

  const LANGS = [
    { code: "ru", hreflang: "ru", ogLocale: "ru_RU" },
    { code: "tj", hreflang: "tg", ogLocale: "tg_TJ" },
    { code: "en", hreflang: "en", ogLocale: "en_US" }
  ];

  const PAGES = [
    { file: "index.html", slug: "", i18n: "index", priority: "1.0", changefreq: "weekly" },
    { file: "about.html", slug: "about.html", i18n: "about", priority: "0.8", changefreq: "monthly" },
    { file: "courses.html", slug: "courses.html", i18n: "courses", priority: "0.9", changefreq: "weekly" },
    { file: "teachers.html", slug: "teachers.html", i18n: "teachers", priority: "0.7", changefreq: "monthly" },
    { file: "study-abroad.html", slug: "study-abroad.html", i18n: "studyAbroad", priority: "0.8", changefreq: "monthly" },
    { file: "contact.html", slug: "contact.html", i18n: "contact", priority: "0.8", changefreq: "monthly" },
    { file: "exams.html", slug: "exams.html", i18n: "exams", priority: "0.9", changefreq: "weekly" },
    { file: "privacy.html", slug: "privacy.html", i18n: "privacy", priority: "0.3", changefreq: "yearly" },
    { file: "terms.html", slug: "terms.html", i18n: "terms", priority: "0.3", changefreq: "yearly" },
    { file: "cookies.html", slug: "cookies.html", i18n: "cookies", priority: "0.3", changefreq: "yearly" },
    { file: "disclaimer.html", slug: "disclaimer.html", i18n: "disclaimer", priority: "0.3", changefreq: "yearly" }
  ];

  function pageUrl(lang, slug) {
    if (!slug || slug === "index.html") return `${SITE_URL}/${lang}/`;
    return `${SITE_URL}/${lang}/${slug}`;
  }

  function getPageFromBody() {
    const i18nPage = document.body?.dataset?.i18nPage;
    if (i18nPage) return PAGES.find((p) => p.i18n === i18nPage) || PAGES[0];
    const file = document.body?.dataset?.page || "index.html";
    return PAGES.find((p) => p.file === file) || PAGES[0];
  }

  global.IMLC_SEO = {
    SITE_URL,
    SITE_NAME,
    ORG_NAME,
    LOGO_URL,
    LASTMOD,
    LANGS,
    PAGES,
    pageUrl,
    getPageFromBody,
    ADDRESS: {
      street: "47 Friendship of Peoples Street, 4th floor, office 25, Auchan TC",
      locality: "Dushanbe",
      region: "Dushanbe",
      country: "TJ",
      postalCode: "734000"
    },
    PHONE: "+992-50-189-0152",
    EMAIL: "info@modernlanguagess.center",
    GEO: { latitude: 38.5745, longitude: 68.7838 },
    SAME_AS: ["https://t.me/imlc_dushanbe", "https://wa.me/992501890152"]
  };
})(window);