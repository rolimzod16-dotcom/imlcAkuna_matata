/* IMLC i18n engine — Russian, Tajik & English */
(function (global) {
  const SUPPORTED = ["ru", "tj", "en"];

  function getDict(lang) {
    const ru = global.IMLC_LOCALE_RU || {};
    const tj = global.IMLC_LOCALE_TJ || {};
    const en = global.IMLC_LOCALE_EN || {};
    if (lang === "tj") return tj;
    if (lang === "en") return en;
    return ru;
  }

  function getLangFromPath() {
    const m = global.location?.pathname?.match(/^\/(ru|tj|en)(\/|$)/);
    return m ? m[1] : null;
  }

  function getCurrentLang() {
    const pathLang = getLangFromPath();
    if (pathLang) return pathLang;
    const stored = global.localStorage?.getItem("imlc-lang");
    if (stored === "tj" || stored === "en" || stored === "ru") return stored;
    return "ru";
  }

  function langUrl(href, lang) {
    if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return href;
    }
    const l = lang || getCurrentLang();
    let clean = href.replace(/^\//, "").replace(/^(ru|tj|en)\//, "");
    const hashIdx = clean.indexOf("#");
    const hash = hashIdx >= 0 ? clean.slice(hashIdx) : "";
    if (hashIdx >= 0) clean = clean.slice(0, hashIdx);
    if (!clean || clean === "index.html") return `/${l}/${hash || ""}`.replace(/\/$/, "") || `/${l}/`;
    return `/${l}/${clean}${hash}`;
  }

  function updateDocumentLinks(lang) {
    document.querySelectorAll("a[href]").forEach((a) => {
      let href = a.dataset.imlcHref || a.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      if (!a.dataset.imlcHref) a.dataset.imlcHref = href;
      href = href.replace(/^\/(ru|tj|en)\//, "");
      if (/\.html$/.test(href) || href === "index.html" || href.endsWith("/") || !href.includes(".")) {
        a.setAttribute("href", langUrl(href, lang));
      }
    });
    if (global.IMLC_SEO) {
      const page = global.IMLC_SEO.getPageFromBody();
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) canonical.setAttribute("href", global.IMLC_SEO.pageUrl(lang, page.slug));
    }
  }

  function t(lang, key) {
    const dict = getDict(lang);
    return dict[key] != null ? dict[key] : "";
  }

  function applyMeta(lang) {
    const page = document.body.dataset.i18nPage || "index";
    const dict = getDict(lang);
    const titleKey = `meta.${page}.title`;
    const descKey = `meta.${page}.description`;
    const kwKey = `meta.${page}.keywords`;
    const ogTitleKey = `meta.${page}.ogTitle`;
    const ogDescKey = `meta.${page}.ogDescription`;

    if (dict[titleKey]) document.title = dict[titleKey];
    setMeta("description", dict[descKey]);
    setMeta("keywords", dict[kwKey]);
    setMetaProperty("og:title", dict[ogTitleKey] || dict[titleKey]);
    setMetaProperty("og:description", dict[ogDescKey] || dict[descKey]);
    const ogLocale = lang === "tj" ? "tg_TJ" : lang === "en" ? "en_US" : "ru_RU";
    setMetaProperty("og:locale", ogLocale);
    document.documentElement.lang = lang === "tj" ? "tg" : lang;
  }

  function setMeta(name, content) {
    if (!content) return;
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("name", name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setMetaProperty(prop, content) {
    if (!content) return;
    let el = document.querySelector(`meta[property="${prop}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("property", prop);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function applyI18n(lang) {
    if (!SUPPORTED.includes(lang)) lang = "ru";
    const dict = getDict(lang);
    if (!Object.keys(dict).length && lang !== "ru") {
      applyI18n("ru");
      return;
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = dict[key];
      if (val == null) return;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        if (el.hasAttribute("data-i18n-placeholder") || el.type === "text" || el.type === "tel" || el.type === "email") {
          el.placeholder = val;
        }
      } else if (el.tagName === "OPTION") {
        el.textContent = val;
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (dict[key]) el.innerHTML = dict[key];
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (dict[key]) el.setAttribute("aria-label", dict[key]);
    });

    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const key = el.getAttribute("data-i18n-alt");
      if (dict[key]) el.setAttribute("alt", dict[key]);
    });

    document.querySelectorAll("select[data-i18n-options]").forEach((sel) => {
      const prefix = sel.getAttribute("data-i18n-options");
      sel.querySelectorAll("option[data-i18n]").forEach((opt) => {
        const k = opt.getAttribute("data-i18n");
        if (dict[k]) opt.textContent = dict[k];
      });
      const first = sel.querySelector("option[value='']");
      if (first && dict[`${prefix}.select`]) first.textContent = dict[`${prefix}.select`];
    });

    applyMeta(lang);
    if (typeof global.IMLC_applySeo === "function") global.IMLC_applySeo(lang);
    updateDocumentLinks(lang);
    const mapFrame = document.querySelector(".map-wrap iframe");
    if (mapFrame && dict["a11y.map"]) mapFrame.setAttribute("title", dict["a11y.map"]);
    document.documentElement.setAttribute("data-lang", lang);
    document.querySelectorAll(".lang-switcher button, .mobile-nav-lang button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });
    localStorage.setItem("imlc-lang", lang);

    const pathLang = getLangFromPath();
    const pagePath = location.pathname.replace(/^\/(ru|tj|en)/, "") || "/";
    const targetPath = langUrl(pagePath === "/" ? "index.html" : pagePath.replace(/^\//, ""), lang);
    if (pathLang !== lang && !location.pathname.startsWith("/admin")) {
      history.replaceState(null, "", targetPath);
    }

    document.dispatchEvent(new CustomEvent("imlc-lang-change", { detail: { lang } }));
  }

  global.IMLC_I18N = { ru: () => getDict("ru"), tj: () => getDict("tj"), en: () => getDict("en") };
  global.IMLC_SUPPORTED_LANGS = SUPPORTED;
  global.setLanguage = applyI18n;
  global.IMLC_t = t;
  global.IMLC_getLang = getCurrentLang;
  global.IMLC_langUrl = langUrl;

  function bindSwitcher() {
    if (global._imlcLangSwitcherBound) return;
    // Event delegation: robust for dynamic/re-rendered switchers (desktop + mobile), no per-button clone/re-bind needed
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".lang-switcher button[data-lang], .mobile-nav-lang button[data-lang]");
      if (btn) {
        applyI18n(btn.dataset.lang);
      }
    });
    global._imlcLangSwitcherBound = true;
  }

  function init() {
    const pathLang = getLangFromPath();
    const lang = pathLang || getCurrentLang();
    applyI18n(lang);
    bindSwitcher();
  }

  document.addEventListener("imlc-lang-change", bindSwitcher);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  document.addEventListener("imlc-layout-ready", init);
})(window);