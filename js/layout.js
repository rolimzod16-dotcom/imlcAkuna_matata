(function () {
  const NAV = [
    { href: "index.html", key: "nav.home" },
    { href: "courses.html", key: "nav.courses" },
    { href: "exams.html", key: "nav.exams" },
    { href: "teachers.html", key: "nav.teachers" },
    { href: "study-abroad.html", key: "nav.abroad" },
    { href: "about.html", key: "nav.about" },
    { href: "results.html", key: "nav.results" },
    { href: "faq.html", key: "nav.faq" },
    { href: "blog.html", key: "nav.blog" },
    { href: "contact.html", key: "nav.contact" }
  ];

  function currentLang() {
    if (typeof window.IMLC_getLang === "function") return window.IMLC_getLang();
    const m = location.pathname.match(/^\/(ru|tj|en)(\/|$)/);
    if (m) return m[1];
    const stored = localStorage.getItem("imlc-lang");
    if (stored === "tj" || stored === "en") return stored;
    return "ru";
  }

  function currentDict() {
    const lang = currentLang();
    if (lang === "tj") return window.IMLC_LOCALE_TJ || {};
    if (lang === "en") return window.IMLC_LOCALE_EN || {};
    return window.IMLC_LOCALE_RU || {};
  }

  function defaultLabel(key) {
    const d = currentDict();
    return d[key] != null ? d[key] : (window.IMLC_LOCALE_RU || {})[key] || "";
  }

  function pageHref(href) {
    if (typeof window.IMLC_langUrl === "function") return window.IMLC_langUrl(href, currentLang());
    return href;
  }

  function courseOptions() {
    const keys = [
      "course.option.english",
      "course.option.russian",
      "course.option.chinese",
      "course.option.korean",
      "course.option.german",
      "course.option.ielts",
      "course.option.toefl"
    ];
    return keys.map((k) => `<option data-i18n="${k}">${defaultLabel(k)}</option>`).join("");
  }

  function levelOptions() {
    const levels = ["level.a1", "level.a2", "level.b1", "level.b2", "level.c1", "level.notsure"];
    return levels.map((k) => `<option data-i18n="${k}">${defaultLabel(k)}</option>`).join("");
  }

  function navLinks(active) {
    return NAV.map(
      (n) =>
        `<a href="${pageHref(n.href)}" data-imlc-href="${n.href}" data-i18n="${n.key}"${n.href === active ? ' class="active"' : ""}>${defaultLabel(n.key)}</a>`
    ).join("");
  }

  function langButtons() {
    const lang = currentLang();
    return [
      { code: "tj", key: "lang.btn.tj", label: "Тоҷикӣ" },
      { code: "ru", key: "lang.btn.ru", label: "Русский" },
      { code: "en", key: "lang.btn.en", label: "English" }
    ].map((b) =>
      `<button type="button" data-lang="${b.code}" class="${b.code === lang ? "active" : ""}" data-i18n="${b.key}">${defaultLabel(b.key) || b.label}</button>`
    ).join("");
  }

  function renderHeader(active) {
    return `<header class="header" role="banner"><div class="container header-inner">
      <a href="${pageHref("index.html")}" data-imlc-href="index.html" class="logo" data-i18n-aria="a11y.logo">
        <img src="/assets/logo-official.jpg" alt="International Modern Language Center" class="logo-img" width="232" height="217" decoding="async" fetchpriority="high">
      </a>
      <nav class="nav" data-i18n-aria="a11y.nav">${navLinks(active)}</nav>
      <div class="header-actions">
        <div class="lang-switcher lang-switcher-3" role="group" data-i18n-aria="a11y.langSwitcher">
          ${langButtons()}
        </div>
        <button type="button" class="theme-toggle" data-i18n-aria="a11y.themeToggle">🌙</button>
        <button type="button" class="nav-toggle" id="nav-toggle" aria-controls="mobile-nav-panel" aria-expanded="false" data-i18n-aria="a11y.menuOpen">
          <span class="nav-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
        <a href="#" class="btn btn-primary btn-sm header-cta" data-modal="modal-trial" data-i18n="cta.trial">Записаться на пробный урок</a>
      </div></div></header>
      <div class="mobile-nav-overlay" id="mobile-nav-overlay" hidden></div>
      <nav class="mobile-nav" id="mobile-nav-panel" data-i18n-aria="a11y.nav" aria-hidden="true">
        ${navLinks(active)}
        <div class="mobile-nav-lang" role="group" data-i18n-aria="a11y.langSwitcher">${langButtons()}</div>
        <a href="#" class="btn btn-primary btn-block-mobile" data-modal="modal-trial" data-i18n="cta.trial">Записаться на пробный урок</a>
      </nav>`;
  }

  function renderFooter() {
    return `<footer class="footer"><div class="container footer-grid">
      <div><a href="${pageHref("index.html")}" data-imlc-href="index.html" class="logo logo--footer">
        <img src="/assets/logo.png" alt="International Modern Language Center" class="logo-img logo-img--footer" width="220" height="64" decoding="async"></a>
      <p style="margin-top:1rem;font-size:0.9rem;opacity:0.8" data-i18n="footer.desc"></p></div>
      <div><h4 data-i18n="footer.courses">Курсы</h4>
        <a href="${pageHref("courses.html#english")}" data-imlc-href="courses.html#english" data-i18n="footer.link.english">Английский</a>
        <a href="${pageHref("courses.html#chinese")}" data-imlc-href="courses.html#chinese" data-i18n="footer.link.chinese">Китайский</a>
        <a href="${pageHref("courses.html#german")}" data-imlc-href="courses.html#german" data-i18n="footer.link.german">Немецкий</a>
        <a href="${pageHref("exams.html")}" data-imlc-href="exams.html" data-i18n="footer.link.ielts">Подготовка к IELTS</a></div>
      <div><h4 data-i18n="footer.resources">Ресурсы</h4>
        <a href="${pageHref("teachers.html")}" data-imlc-href="teachers.html" data-i18n="footer.link.teachers">Преподаватели</a>
        <a href="${pageHref("study-abroad.html")}" data-imlc-href="study-abroad.html" data-i18n="footer.link.abroad">Обучение за рубежом</a>
        <a href="${pageHref("results.html")}" data-imlc-href="results.html">Наши результаты</a>
        <a href="${pageHref("exams.html")}" data-imlc-href="exams.html" data-i18n="footer.link.exams">Экзамены</a></div>
      <div><h4 data-i18n="footer.legal">Правовая информация</h4>
        <a href="${pageHref("privacy.html")}" data-imlc-href="privacy.html" data-i18n="footer.privacy">Политика конфиденциальности</a>
        <a href="${pageHref("terms.html")}" data-imlc-href="terms.html" data-i18n="footer.terms">Условия использования</a>
        <a href="${pageHref("cookies.html")}" data-imlc-href="cookies.html" data-i18n="footer.cookies">Политика cookie</a>
        <a href="${pageHref("disclaimer.html")}" data-imlc-href="disclaimer.html" data-i18n="footer.disclaimer">Отказ от ответственности</a>
        <a href="${pageHref("contact.html")}" data-imlc-href="contact.html" data-i18n="nav.contact">Контакты</a></div>
    </div><div class="container footer-bottom">
      <p>© 2026 IMLC, <span data-i18n="contact.city">Душанбе</span>, <span data-i18n="contact.country">Таджикистан</span>. <span data-i18n="footer.rights">Все права защищены.</span></p>
    </div></footer>`;
  }

  function renderWidgets() {
    const opts = courseOptions();
    return `<div class="float-actions">
      <a href="https://wa.me/992501890152" class="float-btn whatsapp" target="_blank" rel="noopener" data-cms-whatsapp data-cms-keep-text="true" data-i18n-aria="a11y.whatsapp">💬</a>
      <a href="https://t.me/imlc_dushanbe" class="float-btn telegram" target="_blank" rel="noopener" data-cms-telegram data-cms-keep-text="true" data-i18n-aria="a11y.telegram">✈️</a>
      <button type="button" class="float-btn chat" data-i18n-aria="a11y.chat">💭</button>
    </div>
    <div class="chat-widget" role="dialog" data-i18n-aria="a11y.chat">
      <div class="chat-widget-header"><span data-i18n="chat.title">Чат IMLC</span> <button type="button" class="chat-close" style="background:none;border:none;color:#fff;cursor:pointer;font-size:1.2rem" data-i18n-aria="a11y.modalClose">×</button></div>
      <div class="chat-widget-body"><div class="chat-msg" data-i18n="chat.greeting"></div></div>
      <form class="chat-widget-footer"><input type="text" data-i18n="chat.placeholder"><button type="submit" class="btn btn-primary btn-sm" data-i18n="chat.send">Отправить</button></form>
    </div>
    <div class="modal-overlay" id="modal-trial" role="dialog" aria-modal="true"><div class="modal">
      <button type="button" class="modal-close" data-i18n-aria="a11y.modalClose">×</button>
      <h2 style="margin-bottom:1rem" data-i18n="cta.trial"></h2>
      <form data-form><div class="form-group"><label data-i18n="form.name"></label><input type="text" name="name" autocomplete="name" required></div>
      <div class="form-group"><label data-i18n="form.phone"></label><input type="tel" name="phone" inputmode="tel" autocomplete="tel" required></div>
      <div class="form-group"><label data-i18n="form.course"></label>
        <select required data-i18n-options="form"><option value="" data-i18n="form.select">${defaultLabel("form.select")}</option>${opts}</select></div>
      <button type="submit" class="btn btn-gold" style="width:100%" data-i18n="cta.trial"></button>
      <p class="form-success" hidden style="margin-top:1rem;color:var(--blue-600);font-weight:600"></p></form></div></div>
    <div class="modal-overlay" id="modal-register" role="dialog" aria-modal="true"><div class="modal">
      <button type="button" class="modal-close" data-i18n-aria="a11y.modalClose">×</button>
      <h2 style="margin-bottom:1rem" data-i18n="cta.register"></h2>
      <form data-form><div class="form-row"><div class="form-group"><label data-i18n="form.name"></label><input type="text" name="name" autocomplete="name" required></div>
      <div class="form-group"><label data-i18n="form.email"></label><input type="email" name="email" inputmode="email" autocomplete="email" required></div></div>
      <div class="form-group"><label data-i18n="form.phone"></label><input type="tel" name="phone" inputmode="tel" autocomplete="tel" required></div>
      <div class="form-group"><label data-i18n="form.course"></label><select data-i18n-options="form">${opts}</select></div>
      <div class="form-group"><label data-i18n="form.level"></label><select>${levelOptions()}</select></div>
      <button type="submit" class="btn btn-primary" style="width:100%" data-i18n="cta.register"></button>
      <p class="form-success" hidden style="margin-top:1rem;color:var(--blue-600);font-weight:600"></p></form></div></div>
    <div class="placement-overlay" id="placement-overlay" role="dialog" aria-modal="true" style="display:none;">
      <div class="placement-panel">
        <div class="placement-header">
          <h2 class="placement-title"></h2>
          <button type="button" class="placement-close" data-i18n-aria="a11y.modalClose">×</button>
        </div>
        <div class="placement-body"></div>
      </div>
    </div>`;
  }

  function injectPlacementAssets() {
    if (!document.querySelector('link[href="/css/placement-test.min.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/css/placement-test.min.css";
      document.head.appendChild(link);
    }
    function loadTestScript() {
      if (document.querySelector('script[src="/js/placement-test.min.js"]')) {
        document.dispatchEvent(new Event("imlc-placement-ready"));
        return;
      }
      const script = document.createElement("script");
      script.src = "/js/placement-test.min.js";
      script.onload = () => document.dispatchEvent(new Event("imlc-placement-ready"));
      document.body.appendChild(script);
    }
    if (window.IMLC_PLACEMENT_BANKS) {
      loadTestScript();
    } else if (!document.querySelector('script[src="/js/placement-banks.min.js"]')) {
      const banks = document.createElement("script");
      banks.src = "/js/placement-banks.min.js";
      banks.onload = loadTestScript;
      document.body.appendChild(banks);
    }
  }

  window.IMLC_loadPlacement = injectPlacementAssets;

  function mountLayout() {
    const page = document.body.dataset.page || "index.html";
    const headerEl = document.getElementById("imlc-header");
    const footerEl = document.getElementById("imlc-footer");
    const widgetsEl = document.getElementById("imlc-widgets");
    if (headerEl) headerEl.innerHTML = renderHeader(page);
    if (footerEl) footerEl.innerHTML = renderFooter();
    if (widgetsEl) widgetsEl.innerHTML = renderWidgets();
    if (typeof setLanguage === "function") {
      setLanguage(currentLang());
    }
    document.dispatchEvent(new Event("imlc-layout-ready"));
    if (typeof window.IMLCInit === "function") window.IMLCInit();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountLayout);
  } else {
    mountLayout();
  }
})();