(function () {
  "use strict";

  const POLL_MS = 30000;
  let lastUpdated = null;
  let pollTimer = null;

  const LANG = () => (typeof window.IMLC_getLang === "function" ? window.IMLC_getLang() : (localStorage.getItem("imlc-lang") === "tj" ? "tj" : localStorage.getItem("imlc-lang") === "en" ? "en" : "ru"));

  function t(obj) {
    if (!obj) return "";
    return obj[LANG()] || obj.ru || obj.en || "";
  }

  function courseI18n(course, key) {
    return t({ ru: course.i18n?.ru?.[key], tj: course.i18n?.tj?.[key], en: course.i18n?.en?.[key] });
  }

  function teacherI18n(teacher, key) {
    return t({ ru: teacher.i18n?.ru?.[key], tj: teacher.i18n?.tj?.[key], en: teacher.i18n?.en?.[key] });
  }

  function optimizePhotoUrl(url) {
    if (!url || !url.includes("unsplash.com")) return url;
    return url.replace(/w=\d+/, "w=280").replace(/q=\d+/, "q=65");
  }

  function localeDict() {
    const lang = LANG();
    if (lang === "tj") return window.IMLC_LOCALE_TJ || {};
    if (lang === "en") return window.IMLC_LOCALE_EN || {};
    return window.IMLC_LOCALE_RU || {};
  }

  function localeLabel(key) {
    return localeDict()[key] || "";
  }

  function formatPrice(amount, short) {
    const lang = LANG();
    if (lang === "en") {
      const period = short ? "/mo" : "/month";
      return `${amount} TJS${period}`;
    }
    const period = short
      ? (lang === "tj" ? "/моҳ" : "/мес")
      : (lang === "tj" ? "/моҳ" : "/месяц");
    return `${amount} TJS${period}`;
  }

  function buildPricingTexts(p) {
    const lang = LANG();
    const group = formatPrice(p.group);
    const individual = formatPrice(p.individual);
    const ielts = formatPrice(p.ielts);
    const toefl = formatPrice(p.toefl);
    const groupShort = formatPrice(p.group, true);
    const individualShort = formatPrice(p.individual, true);

    if (lang === "tj") {
      return {
        group,
        individual,
        ielts,
        toefl,
        groupShort,
        individualShort,
        pricingNote: `Тарифҳои ${p.group} ва ${p.individual} TJS барои англисӣ, русӣ, чинӣ, кореягӣ ва олмонӣ амал мекунанд.`,
        whyDesc: `Таълими пешбарда аз ${p.group} TJS/моҳ бо пардохти қисмҳо.`,
        faqPayment: `Бале, барои ҳамаи курсҳо нақшаи пардохти моҳона мавҷуд аст: гурӯҳӣ — ${p.group} TJS, инфиродӣ — ${p.individual} TJS, IELTS ва TOEFL — ${p.ielts} TJS. Барои тафсилот бо офис тамос гиред.`,
        contactFaqPayment: `Бале, барои ҳамаи курсҳо нақшаи пардохти моҳона мавҷуд аст: гурӯҳӣ — ${p.group} TJS, инфиродӣ — ${p.individual} TJS, IELTS ва TOEFL — ${p.ielts} TJS.`,
        langDesc: `Гурӯҳӣ — ${groupShort} · Инфиродӣ — ${individualShort}`
      };
    }

    if (lang === "en") {
      return {
        group,
        individual,
        ielts,
        toefl,
        groupShort,
        individualShort,
        pricingNote: `Rates of ${p.group} and ${p.individual} TJS apply to English, Russian, Chinese, Korean, and German courses.`,
        whyDesc: `Premium education from ${p.group} TJS/month with flexible payment plans.`,
        faqPayment: `Yes, monthly payment plans are available for all courses: group — ${p.group} TJS, individual — ${p.individual} TJS, IELTS and TOEFL — ${p.ielts} TJS. Contact our office for details.`,
        contactFaqPayment: `Yes, monthly payment plans are available for all courses: group — ${p.group} TJS, individual — ${p.individual} TJS, IELTS and TOEFL — ${p.ielts} TJS.`,
        langDesc: `Group — ${groupShort} · Individual — ${individualShort}`
      };
    }

    return {
      group,
      individual,
      ielts,
      toefl,
      groupShort,
      individualShort,
      pricingNote: `Тарифы ${p.group} и ${p.individual} TJS действуют для английского, русского, китайского, корейского и немецкого языков.`,
      whyDesc: `Премиальное обучение от ${p.group} TJS/месяц с рассрочкой платежа.`,
      faqPayment: `Да, для всех курсов доступен ежемесячный план оплаты: групповые — ${p.group} TJS, индивидуальные — ${p.individual} TJS, IELTS и TOEFL — ${p.ielts} TJS. За подробностями обращайтесь в офис.`,
      contactFaqPayment: `Да, для всех курсов доступен ежемесячный план оплаты: групповые — ${p.group} TJS, индивидуальные — ${p.individual} TJS, IELTS и TOEFL — ${p.ielts} TJS.`,
      langDesc: `Групповые — ${groupShort} · Индивидуальные — ${individualShort}`
    };
  }

  function setI18nText(key, value) {
    if (!value) return;
    document.querySelectorAll(`[data-i18n="${key}"]`).forEach((el) => { el.textContent = value; });
  }

  function telegramLabel(url) {
    if (!url) return "";
    const m = String(url).match(/t\.me\/([^/?#]+)/i);
    return m ? "@" + m[1] : url;
  }

  function whatsappHref(settings) {
    if (settings.social?.whatsapp) return settings.social.whatsapp;
    const digits = String(settings.whatsapp || settings.phone || "").replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }

  function applyContactSettings(settings) {
    const phone = settings.phone || "";
    const whatsapp = settings.whatsapp || phone;
    const email = settings.email || "";
    const address = t(settings.address);
    const waHref = whatsappHref(settings);
    const tgHref = settings.social?.telegram || "";
    const tgLabel = telegramLabel(tgHref);

    document.querySelectorAll("[data-cms-phone]").forEach((el) => {
      el.textContent = phone;
      if (el.tagName === "A") el.href = "tel:" + phone.replace(/\s/g, "");
    });

    document.querySelectorAll("[data-cms-whatsapp]").forEach((el) => {
      if (waHref) {
        if (el.tagName === "A") el.href = waHref;
        if (!el.dataset.cmsKeepText) el.textContent = whatsapp;
      }
    });

    document.querySelectorAll("[data-cms-telegram]").forEach((el) => {
      if (tgHref) {
        if (el.tagName === "A") el.href = tgHref;
        if (!el.dataset.cmsKeepText) el.textContent = tgLabel;
      }
    });

    document.querySelectorAll("[data-cms-email]").forEach((el) => {
      el.textContent = email;
      if (el.tagName === "A") el.href = "mailto:" + email;
    });

    document.querySelectorAll("[data-cms-address]").forEach((el) => {
      el.textContent = address;
    });

    if (address) setI18nText("contact.address", address);
  }

  function postRequest(type, data) {
    fetch("/api/public/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, ...data })
    }).catch(() => {});
  }

  window.IMLC_postRequest = postRequest;

  async function loadCMS() {
    try {
      const res = await fetch("/api/public/content");
      if (!res.ok) return;
      const data = await res.json();
      lastUpdated = data.updatedAt || lastUpdated;
      window.IMLC_CMS_DATA = data;
      applyCMS(data);
    } catch (_) { /* offline / static */ }
  }

  function applyCMS(data) {
    if (!data) return;

    if (data.settings) {
      applyContactSettings(data.settings);
    }

    applyPricing(data);
    applyStats(data);

    if (data.translations) {
      const lang = LANG();
      const overrides = data.translations[lang] || {};
      Object.entries(overrides).forEach(([key, val]) => {
        document.querySelectorAll(`[data-i18n="${key}"]`).forEach((el) => { el.textContent = val; });
      });
    }

    renderPartners(data);
    renderTestimonials(data);
    renderCourses(data);
    renderTeachers(data);
    renderCoursesPage(data);

    document.dispatchEvent(new Event("imlc-cms-rendered"));
  }

  function applyPricing(data) {
    if (!data.pricing) return;
    const p = data.pricing;
    window.IMLC_CMS_PRICING = p;

    const labels = buildPricingTexts(p);
    const attrMap = {
      "[data-cms-price-group]": labels.group,
      "[data-cms-price-individual]": labels.individual,
      "[data-cms-price-ielts]": labels.ielts,
      "[data-cms-price-toefl]": labels.toefl
    };
    Object.entries(attrMap).forEach(([sel, val]) => {
      document.querySelectorAll(sel).forEach((el) => { el.textContent = val; });
    });

    const i18nMap = {
      "pricing.group.price": labels.group,
      "pricing.individual.price": labels.individual,
      "pricing.ielts.price": labels.ielts,
      "pricing.toefl.price": labels.toefl,
      "courses.price.group": labels.group,
      "courses.price.individual": labels.individual,
      "exams.ielts.price": labels.ielts,
      "exams.toefl.price": labels.toefl
    };
    Object.entries(i18nMap).forEach(([key, val]) => setI18nText(key, val));

    setI18nText("pricing.note", labels.pricingNote);
    setI18nText("why.6desc", labels.whyDesc);
    setI18nText("faq.4.a", labels.faqPayment);
    setI18nText("contact.faq.3.a", labels.contactFaqPayment);
  }

  function applyStats(data) {
    if (!data.stats) return;
    const s = data.stats;
    const statMap = {
      "[data-cms-stat-students]": String(s.activeStudents).replace(/\B(?=(\d{3})+(?!\d))/g, " "),
      "[data-cms-stat-total]": String(s.totalStudents).replace(/\B(?=(\d{3})+(?!\d))/g, " "),
      "[data-cms-stat-teachers]": s.teachers + "+",
      "[data-cms-stat-ielts]": s.ieltsPass,
      "[data-cms-stat-partners]": s.partners + "+"
    };
    Object.entries(statMap).forEach(([sel, val]) => {
      document.querySelectorAll(sel).forEach((el) => { el.textContent = val; });
    });

    const lang = LANG();
    const teacherCount = s.teachers + "+";
    document.querySelectorAll("[data-cms-teachers-subtitle]").forEach((el) => {
      if (lang === "tj") {
        el.textContent = `${teacherCount} мутахассиси сертификатдошта барои панҷ забони асосӣ.`;
      } else if (lang === "en") {
        el.textContent = `Over ${teacherCount} certified specialists across five major languages.`;
      } else {
        el.textContent = `Более ${teacherCount} сертифицированных специалистов по пяти основным языкам.`;
      }
    });
  }

  function renderPartners(data) {
    const section = document.getElementById("partners-section");
    if (!section || !data.partners?.length) return;
    const ps = data.partnersSection || {};
    const label = section.querySelector("[data-cms-partners-label]");
    const title = section.querySelector("[data-cms-partners-title]");
    const desc = section.querySelector("[data-cms-partners-desc]");
    if (label) label.textContent = t(ps.label) || label.textContent;
    if (title) title.textContent = t(ps.title) || title.textContent;
    if (desc) desc.textContent = t(ps.desc) || desc.textContent;

    const track = section.querySelector(".partners-track");
    if (!track) return;
    const items = [...data.partners].sort((a, b) => a.order - b.order);
    track.innerHTML = items.concat(items).map((p) => {
      const inner = p.logo
        ? `<img src="${optimizePhotoUrl(p.logo)}" alt="${p.name}" loading="lazy" decoding="async" fetchpriority="low" width="140" height="48">`
        : `<span class="partner-name">${p.name}</span>`;
      return p.url
        ? `<a href="${p.url}" class="partner-item" target="_blank" rel="noopener">${inner}</a>`
        : `<div class="partner-item">${inner}</div>`;
    }).join("");
  }

  function renderTestimonials(data) {
    const grid = document.getElementById("cms-testimonials");
    if (!grid || !data.testimonials?.length) return;
    grid.innerHTML = data.testimonials.map((item) => {
      const i = item.i18n || {};
      return `<article class="card testimonial-card reveal">
        <div class="stars">${"★".repeat(item.rating || 5)}</div>
        <p>"${t({ ru: i.ru?.quote, tj: i.tj?.quote, en: i.en?.quote })}"</p>
        <div class="testimonial-author">
          ${item.photo ? `<img src="${optimizePhotoUrl(item.photo)}" alt="" width="48" height="48" loading="lazy" decoding="async" style="border-radius:50%;object-fit:cover">` : ""}
          <div><strong>${t({ ru: i.ru?.name, tj: i.tj?.name, en: i.en?.name })}</strong><span>${t({ ru: i.ru?.role, tj: i.tj?.role, en: i.en?.role })}</span></div>
        </div></article>`;
    }).join("");
  }

  function renderCourses(data) {
    const grid = document.getElementById("cms-courses");
    if (!grid || !data.courses?.length) return;
    grid.innerHTML = data.courses.map((c) => {
      const gp = c.groupPrice ?? data.pricing?.group;
      const ip = c.individualPrice ?? data.pricing?.individual;
      const lang = LANG();
      const priceText = lang === "tj"
        ? `Гурӯҳӣ — ${formatPrice(gp, true)} · Инфиродӣ — ${formatPrice(ip, true)}`
        : lang === "en"
          ? `Group — ${formatPrice(gp, true)} · Individual — ${formatPrice(ip, true)}`
          : `Групповые — ${formatPrice(gp, true)} · Индивидуальные — ${formatPrice(ip, true)}`;
      return `<a href="courses.html#${c.slug}" class="card lang-card reveal">
        <div class="flag">${c.flag || "📚"}</div>
        <h3>${courseI18n(c, "name")}</h3>
        <p>${priceText}</p>
      </a>`;
    }).join("");
  }

  function renderTeachers(data) {
    const grid = document.getElementById("cms-teachers");
    if (!grid || !data.teachers?.length) return;
    grid.innerHTML = data.teachers.map((teacher) => {
      const name = teacherI18n(teacher, "name");
      const role = teacherI18n(teacher, "role");
      const bio = teacherI18n(teacher, "bio");
      const photo = optimizePhotoUrl(teacher.photo || "");
      const tags = (teacher.tags || []).map((tag) => `<span class="tag">${tag}</span>`).join("");
      const edu = teacher.education ? `<p style="font-size:0.8rem;margin:0.25rem 0"><strong>Образование:</strong> ${teacher.education}</p>` : '';
      const certs = (teacher.certificates || []).length ? `<p style="font-size:0.8rem;margin:0.25rem 0"><strong>Сертификаты:</strong> ${(teacher.certificates || []).join(', ')}</p>` : '';
      const achievements = (teacher.achievements || []).length ? `<p style="font-size:0.8rem;margin:0.25rem 0"><strong>Достижения:</strong> ${(teacher.achievements || []).join('; ')}</p>` : '';
      const approach = teacher.approach ? `<p style="font-size:0.8rem;margin:0.25rem 0"><strong>Подход к обучению:</strong> ${teacher.approach}</p>` : '';
      const longBio = teacher.fullBio ? teacherI18n(teacher, 'fullBio') || bio : bio;
      return `<article class="card teacher-card reveal">
        ${photo ? `<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="${photo}" alt="${name}" loading="lazy" decoding="async" fetchpriority="low" width="320" height="320" class="lazy-cms-img">` : ""}
        <div class="info">
          <h3>${name}</h3>
          <p style="color:var(--gold-600);font-weight:600;font-size:0.85rem">${role}</p>
          <p style="font-size:0.85rem;color:var(--text-muted);margin:0.5rem 0">${longBio}</p>
          ${edu}
          ${certs}
          ${achievements}
          ${approach}
          <div class="langs">${tags}</div>
        </div>
      </article>`;
    }).join("");
    observeLazyImages(grid);
  }

  function observeLazyImages(root) {
    if (!root) return;
    const imgs = root.querySelectorAll("img.lazy-cms-img[data-src]");
    if (!imgs.length) return;
    const load = (img) => {
      if (!img.dataset.src) return;
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
      img.classList.remove("lazy-cms-img");
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              load(e.target);
              io.unobserve(e.target);
            }
          });
        },
        { rootMargin: "120px 0px", threshold: 0.01 }
      );
      imgs.forEach((img) => io.observe(img));
    } else {
      imgs.forEach(load);
    }
  }

  function renderCoursesPage(data) {
    const container = document.getElementById("cms-courses-page");
    const nav = document.getElementById("cms-courses-nav");
    if (!container || !data.courses?.length) return;

    const pricing = data.pricing || {};
    const labels = buildPricingTexts(pricing);
    const thType = localeLabel("courses.th.type");
    const thPrice = localeLabel("courses.th.price");
    const thSchedule = localeLabel("courses.th.schedule");
    const typeGroup = localeLabel("courses.type.group");
    const typeIndividual = localeLabel("courses.type.individual");
    const scheduleWeekly = localeLabel("courses.schedule.weekly3");

    if (nav) {
      nav.innerHTML = data.courses.map((c) =>
        `<a href="#${c.slug}" class="tag">${c.flag || "📚"} <span>${courseI18n(c, "name")}</span></a>`
      ).join("");
    }

    container.innerHTML = data.courses.map((c) => {
      const gp = c.groupPrice ?? pricing.group;
      const ip = c.individualPrice ?? pricing.individual;
      const groupPrice = formatPrice(gp);
      const individualPrice = formatPrice(ip);
      const schedule = c.schedule || scheduleWeekly;
      return `<article class="course-block reveal" id="${c.slug}">
        <div class="course-header">
          <span class="flag" aria-hidden="true">${c.flag || "📚"}</span>
          <div>
            <h2>${courseI18n(c, "name")}</h2>
            <p style="color:var(--text-muted)">${courseI18n(c, "desc")}</p>
            ${courseI18n(c, "program") ? `<p><strong>Программа:</strong> ${courseI18n(c, "program")}</p>` : ''}
            ${courseI18n(c, "levels") ? `<p><strong>Уровни:</strong> ${courseI18n(c, "levels")}</p>` : ''}
            ${courseI18n(c, "benefits") ? `<p><strong>Преимущества:</strong> ${courseI18n(c, "benefits")}</p>` : ''}
            ${courseI18n(c, "whoFor") ? `<p><strong>Кому подходит:</strong> ${courseI18n(c, "whoFor")}</p>` : ''}
            ${courseI18n(c, "results") ? `<p><strong>Результаты:</strong> ${courseI18n(c, "results")}</p>` : ''}
          </div>
        </div>
        <div class="table-scroll" role="region" tabindex="0" aria-label="Course pricing">
          <table class="course-table">
            <thead>
              <tr>
                <th>${thType}</th>
                <th>${thPrice}</th>
                <th>${thSchedule}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${typeGroup}</td>
                <td data-cms-course-group="${c.slug}">${groupPrice}</td>
                <td>${schedule}</td>
              </tr>
              <tr>
                <td>${typeIndividual}</td>
                <td data-cms-course-individual="${c.slug}">${individualPrice}</td>
                <td>${schedule}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>`;
    }).join("");

    document.querySelectorAll("[data-cms-pricing-note]").forEach((el) => {
      el.textContent = labels.pricingNote;
    });
  }

  async function pollVersion() {
    try {
      const res = await fetch("/api/public/version");
      if (!res.ok) return;
      const { updatedAt } = await res.json();
      if (updatedAt && lastUpdated && updatedAt !== lastUpdated) loadCMS();
      if (updatedAt) lastUpdated = updatedAt;
    } catch (_) { /* offline */ }
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(pollVersion, POLL_MS);
  }

  function init() {
    const start = () => loadCMS().then(startPolling);
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1800 });
    else setTimeout(start, 50);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("imlc-lang-change", loadCMS);
  document.addEventListener("imlc-layout-ready", () => {
    if (window.IMLC_CMS_DATA?.settings) applyContactSettings(window.IMLC_CMS_DATA.settings);
  });
  window.addEventListener("storage", (e) => {
    if (e.key === "imlc-cms-updated") loadCMS();
  });
  window.IMLC_reloadCMS = loadCMS;
})();