/* IMLC SEO runtime — hreflang, canonical, Open Graph, Twitter, JSON-LD */
(function (global) {
  const cfg = () => global.IMLC_SEO;
  const dict = (lang) => {
    if (lang === "tj") return global.IMLC_LOCALE_TJ || {};
    if (lang === "en") return global.IMLC_LOCALE_EN || {};
    return global.IMLC_LOCALE_RU || {};
  };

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

  function setLink(rel, href, attrs) {
    if (!href) return;
    const key = `${rel}:${attrs?.hreflang || ""}`;
    let el = document.querySelector(`link[data-seo-key="${key}"]`);
    if (!el) {
      el = document.createElement("link");
      el.setAttribute("rel", rel);
      el.dataset.seoKey = key;
      document.head.appendChild(el);
    }
    el.setAttribute("href", href);
    if (attrs?.hreflang) el.setAttribute("hreflang", attrs.hreflang);
    else el.removeAttribute("hreflang");
  }

  function applyHreflang(page, lang) {
    const { LANGS, pageUrl, SITE_URL } = cfg();
    LANGS.forEach((l) => setLink("alternate", pageUrl(l.code, page.slug), { hreflang: l.hreflang }));
    setLink("alternate", pageUrl("ru", page.slug), { hreflang: "x-default" });
    setLink("canonical", pageUrl(lang, page.slug));


  }

  function applyOpenGraph(page, lang, d) {
    const { SITE_NAME, LOGO_URL, pageUrl, LANGS } = cfg();
    const title = d[`meta.${page.i18n}.ogTitle`] || d[`meta.${page.i18n}.title`];
    const desc = d[`meta.${page.i18n}.ogDescription`] || d[`meta.${page.i18n}.description`];
    const url = pageUrl(lang, page.slug);
    const current = LANGS.find((l) => l.code === lang) || LANGS[0];

    setMetaProperty("og:type", "website");
    setMetaProperty("og:site_name", SITE_NAME);
    setMetaProperty("og:url", url);
    setMetaProperty("og:title", title);
    setMetaProperty("og:description", desc);
    setMetaProperty("og:image", LOGO_URL);
    setMetaProperty("og:locale", current.ogLocale);
    LANGS.filter((l) => l.code !== lang).forEach((l) => setMetaProperty("og:locale:alternate", l.ogLocale));
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", desc);
    setMeta("twitter:image", LOGO_URL);
  }

  function structuredData(page, lang, d) {
    const C = cfg();
    const desc = d[`meta.${page.i18n}.description`] || d["meta.index.description"];
    const url = C.pageUrl(lang, page.slug);

    const graph = [
      {
        "@type": "EducationalOrganization",
        "@id": `${C.SITE_URL}/#organization`,
        name: C.ORG_NAME,
        alternateName: "IMLC",
        url: C.SITE_URL,
        logo: C.LOGO_URL,
        image: C.LOGO_URL,
        description: desc,
        telephone: C.PHONE,
        email: C.EMAIL,
        address: {
          "@type": "PostalAddress",
          streetAddress: C.ADDRESS.street,
          addressLocality: C.ADDRESS.locality,
          addressRegion: C.ADDRESS.region,
          postalCode: C.ADDRESS.postalCode,
          addressCountry: C.ADDRESS.country
        },
        areaServed: { "@type": "Country", name: "Tajikistan" },
        sameAs: C.SAME_AS
      },
      {
        "@type": "Organization",
        "@id": `${C.SITE_URL}/#org`,
        name: C.ORG_NAME,
        url: C.SITE_URL,
        logo: C.LOGO_URL
      },
      {
        "@type": "LocalBusiness",
        "@id": `${C.SITE_URL}/#localbusiness`,
        name: C.ORG_NAME,
        image: C.LOGO_URL,
        url: C.SITE_URL,
        telephone: C.PHONE,
        email: C.EMAIL,
        priceRange: "$$",
        address: {
          "@type": "PostalAddress",
          streetAddress: C.ADDRESS.street,
          addressLocality: C.ADDRESS.locality,
          addressCountry: C.ADDRESS.country
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: C.GEO.latitude,
          longitude: C.GEO.longitude
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          opens: "08:00",
          closes: "20:00"
        }
      },
      {
        "@type": "WebSite",
        "@id": `${C.SITE_URL}/#website`,
        url: C.SITE_URL,
        name: C.ORG_NAME,
        publisher: { "@id": `${C.SITE_URL}/#organization` },
        inLanguage: ["ru", "tg", "en"]
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: d[`meta.${page.i18n}.title`],
        description: desc,
        isPartOf: { "@id": `${C.SITE_URL}/#website` },
        about: { "@id": `${C.SITE_URL}/#organization` },
        inLanguage: lang === "tj" ? "tg" : lang
      }
    ];

    let el = document.getElementById("imlc-structured-data");
    if (!el) {
      el = document.createElement("script");
      el.type = "application/ld+json";
      el.id = "imlc-structured-data";
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  }

  function applySeo(lang) {
    if (!cfg() || !document.body) return;
    const page = cfg().getPageFromBody();
    const d = dict(lang);
    applyHreflang(page, lang);
    applyOpenGraph(page, lang, d);
    structuredData(page, lang, d);
    setMeta("robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
  }

  global.IMLC_applySeo = applySeo;

  document.addEventListener("imlc-lang-change", (e) => applySeo(e.detail?.lang || global.IMLC_getLang?.() || "ru"));
  function bootSeo() {
    const lang = global.IMLC_getLang?.() || "ru";
    applySeo(lang);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSeo);
  } else {
    bootSeo();
  }
})(window);