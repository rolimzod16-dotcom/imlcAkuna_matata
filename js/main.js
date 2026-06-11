(function () {
  "use strict";

  const THEME_KEY = "imlc-theme";

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeIcon(theme);
  }

  function updateThemeIcon(theme) {
    const btn = document.querySelector(".theme-toggle");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function initReveals() {
    const reveals = document.querySelectorAll(".reveal:not(.visible)");
    if (!reveals.length) return;
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      reveals.forEach((el) => observer.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("visible"));
    }
  }

  function initApp() {
    initTheme();

    const themeBtn = document.querySelector(".theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem(THEME_KEY, next);
        updateThemeIcon(next);
      });
    }

    const header = document.querySelector(".header");
    if (header) {
      window.addEventListener("scroll", () => {
        header.classList.toggle("scrolled", window.scrollY > 40);
      });
    }

    const navToggle = document.querySelector(".nav-toggle");
    const mobileNav = document.querySelector(".mobile-nav");
    if (navToggle && mobileNav) {
      navToggle.addEventListener("click", () => {
        mobileNav.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", mobileNav.classList.contains("open"));
      });
      mobileNav.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => mobileNav.classList.remove("open"));
      });
    }

    initReveals();

    document.querySelectorAll(".faq-question").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const wasOpen = item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach((i) => i.classList.remove("open"));
        if (!wasOpen) item.classList.add("open");
      });
    });

    document.querySelectorAll("[data-modal]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        const id = trigger.getAttribute("data-modal");
        if (id === "modal-placement") return;
        const modal = document.getElementById(id);
        if (modal) modal.classList.add("open");
      });
    });

    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay || e.target.closest(".modal-close")) {
          overlay.classList.remove("open");
        }
      });
    });

    document.querySelectorAll("form[data-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const msg = form.querySelector(".form-success");
        const lang = typeof window.IMLC_getLang === "function" ? window.IMLC_getLang() : (localStorage.getItem("imlc-lang") === "tj" ? "tj" : localStorage.getItem("imlc-lang") === "en" ? "en" : "ru");
        const dict = lang === "tj" ? (window.IMLC_LOCALE_TJ || {}) : lang === "en" ? (window.IMLC_LOCALE_EN || {}) : (window.IMLC_LOCALE_RU || {});

        const fd = new FormData(form);
        const modal = form.closest(".modal-overlay");
        let type = "contact";
        if (modal?.id === "modal-trial") type = "trial";
        else if (modal?.id === "modal-register") type = "register";

        const payload = {
          full_name: fd.get("name") || fd.get("full_name") || (form.querySelector("input[type=text]")?.value),
          phone: fd.get("phone") || form.querySelector("input[type=tel]")?.value,
          email: fd.get("email") || form.querySelector("input[type=email]")?.value,
          message: fd.get("message") || form.querySelector("textarea")?.value,
          course: fd.get("course") || form.querySelector("select")?.value
        };

        if (typeof window.IMLC_postRequest === "function") {
          window.IMLC_postRequest(type, payload);
        } else {
          fetch("/api/public/request", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type, ...payload })
          }).catch(() => {});
        }

        if (msg) {
          msg.textContent = dict["form.success"] || "";
          msg.hidden = false;
        }
        form.reset();
        setTimeout(() => { if (msg) msg.hidden = true; }, 5000);
      });
    });

    const chatBtn = document.querySelector(".float-btn.chat");
    const chatWidget = document.querySelector(".chat-widget");
    const chatClose = document.querySelector(".chat-close");
    if (chatBtn && chatWidget) {
      chatBtn.addEventListener("click", () => chatWidget.classList.toggle("open"));
      if (chatClose) chatClose.addEventListener("click", () => chatWidget.classList.remove("open"));
    }

    const chatForm = document.querySelector(".chat-widget-footer");
    if (chatForm) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = chatForm.querySelector("input");
        if (!input || !input.value.trim()) return;
        const body = document.querySelector(".chat-widget-body");
        const userMsg = document.createElement("div");
        userMsg.className = "chat-msg";
        userMsg.style.marginLeft = "auto";
        userMsg.style.borderRadius = "12px 12px 4px 12px";
        userMsg.style.background = "var(--blue-600)";
        userMsg.style.color = "#fff";
        userMsg.textContent = input.value.trim();
        body.appendChild(userMsg);
        input.value = "";
        body.scrollTop = body.scrollHeight;
        setTimeout(() => {
          const reply = document.createElement("div");
          reply.className = "chat-msg";
          const lang = typeof window.IMLC_getLang === "function" ? window.IMLC_getLang() : (localStorage.getItem("imlc-lang") === "tj" ? "tj" : localStorage.getItem("imlc-lang") === "en" ? "en" : "ru");
          const dict = lang === "tj" ? (window.IMLC_LOCALE_TJ || {}) : lang === "en" ? (window.IMLC_LOCALE_EN || {}) : (window.IMLC_LOCALE_RU || {});
          reply.textContent = dict["chat.reply"] || "";
          body.appendChild(reply);
          body.scrollTop = body.scrollHeight;
        }, 800);
      });
    }

    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav a, .mobile-nav a").forEach((link) => {
      const href = link.getAttribute("href");
      if (href === currentPath || (currentPath === "" && href === "index.html")) {
        link.classList.add("active");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("imlc-header")) initApp();
  });
  document.addEventListener("imlc-cms-rendered", initReveals);

  window.IMLCInit = initApp;
})();