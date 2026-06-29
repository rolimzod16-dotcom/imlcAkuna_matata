(function () {
  "use strict";

  function pathLang() {
    const m = location.pathname.match(/^\/(ru|tj|en)(\/|$)/);
    return m ? m[1] : null;
  }

  function storedLang() {
    const s = localStorage.getItem("imlc-lang");
    return s === "tj" || s === "en" || s === "ru" ? s : "ru";
  }

  function currentLang() {
    return pathLang() || storedLang();
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.defer = true;
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to load " + src));
      document.head.appendChild(el);
    });
  }

  async function loadLocales(lang) {
    const files = ["/js/locale-ru.min.js"];
    if (lang !== "ru") files.push("/js/locale-" + lang + ".min.js");
    for (const file of files) await loadScript(file);
  }

  async function boot() {
    const lang = currentLang();
    await loadLocales(lang);

    const chain = [
      "/js/i18n-engine.min.js",
      "/js/seo.min.js",
      "/js/layout.min.js",
      "/js/cms-loader.min.js",
      "/js/main.min.js"
    ];

    for (const file of chain) await loadScript(file);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();