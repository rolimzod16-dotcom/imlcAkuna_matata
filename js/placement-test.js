(function () {
  "use strict";

  const LANGS = [
    { code: "en", flag: "🇬🇧", nameKey: "placement.lang.en" },
    { code: "ru", flag: "🇷🇺", nameKey: "placement.lang.ru" },
    { code: "zh", flag: "🇨🇳", nameKey: "placement.lang.zh" },
    { code: "de", flag: "🇩🇪", nameKey: "placement.lang.de" }
  ];

  const TYPE_KEYS = {
    grammar: "placement.type.grammar",
    vocabulary: "placement.type.vocabulary",
    reading: "placement.type.reading",
    completion: "placement.type.completion",
    usage: "placement.type.usage"
  };

  const LEVEL_KEYS = {
    A1: "placement.level.a1",
    A2: "placement.level.a2",
    B1: "placement.level.b1",
    B2: "placement.level.b2",
    C1: "placement.level.c1"
  };

  const TYPE_LABELS = {
    en: { grammar: "Grammar", vocabulary: "Vocabulary", reading: "Reading comprehension", completion: "Sentence completion", usage: "Language usage" },
    ru: { grammar: "Грамматика", vocabulary: "Лексика", reading: "Понимание текста", completion: "Завершение предложений", usage: "Употребление языка" },
    zh: { grammar: "语法", vocabulary: "词汇", reading: "阅读理解", completion: "完成句子", usage: "语言运用" },
    de: { grammar: "Grammatik", vocabulary: "Wortschatz", reading: "Leseverständnis", completion: "Satzergänzung", usage: "Sprachgebrauch" }
  };

  const STORAGE_KEY = "imlc-placement-submissions";

  let state = {
    step: "lang",
    language: null,
    questions: [],
    answerKey: {},
    current: 0,
    answers: {},
    timerInterval: null,
    timeLeft: 0,
    startTime: null,
    result: null,
    contact: null
  };

  function uiLang() {
    if (typeof window.IMLC_getLang === "function") return window.IMLC_getLang();
    const stored = localStorage.getItem("imlc-lang");
    if (stored === "tj" || stored === "en") return stored;
    return "ru";
  }

  function t(key) {
    const lang = uiLang();
    const dict = lang === "tj" ? (window.IMLC_LOCALE_TJ || {}) : lang === "en" ? (window.IMLC_LOCALE_EN || {}) : (window.IMLC_LOCALE_RU || {});
    return dict[key] || (window.IMLC_LOCALE_EN || {})[key] || (window.IMLC_LOCALE_RU || {})[key] || key;
  }

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function getBanks() {
    return window.IMLC_PLACEMENT_BANKS || {};
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickQuestions(language, min, max) {
    const bank = getBanks()[language];
    if (!bank || bank.length < min) {
      throw new Error("Question bank unavailable");
    }
    const count = min + Math.floor(Math.random() * (max - min + 1));
    const byType = {};
    bank.forEach((q) => {
      if (!byType[q.type]) byType[q.type] = [];
      byType[q.type].push(q);
    });
    const types = Object.keys(byType);
    const perType = Math.floor(count / types.length);
    let selected = [];
    types.forEach((type) => {
      selected = selected.concat(shuffle(byType[type]).slice(0, perType));
    });
    const remaining = count - selected.length;
    if (remaining > 0) {
      const ids = new Set(selected.map((q) => q.id));
      selected = selected.concat(shuffle(bank.filter((q) => !ids.has(q.id))).slice(0, remaining));
    }
    return shuffle(selected).slice(0, count);
  }

  function shuffleOptions(question) {
    const indexed = question.options.map((text, i) => ({ text, was: i }));
    const shuffled = shuffle(indexed);
    return {
      options: shuffled.map((o) => o.text),
      correct: shuffled.findIndex((o) => o.was === question.correct)
    };
  }

  function scoreFromPercent(percent) {
    if (percent <= 20) return "A1";
    if (percent <= 40) return "A2";
    if (percent <= 60) return "B1";
    if (percent <= 80) return "B2";
    return "C1";
  }

  function buildTest(language) {
    const picked = pickQuestions(language, 40, 60);
    const answerKey = {};
    const questions = picked.map((q) => {
      const { options, correct } = shuffleOptions(q);
      answerKey[q.id] = correct;
      return {
        id: q.id,
        type: q.type,
        level: q.level,
        question: q.question,
        options,
        ...(q.passage ? { passage: q.passage } : {})
      };
    });
    return { questions, answerKey };
  }

  function scoreTest(language, answers, answerKey, examInterest) {
    const bank = getBanks()[language] || [];
    const bankMap = {};
    bank.forEach((q) => { bankMap[q.id] = q; });

    const typeScores = {};
    let correct = 0;
    const questionIds = Object.keys(answerKey);

    questionIds.forEach((id) => {
      const meta = bankMap[id] || { type: "grammar", level: "A1" };
      const expected = answerKey[id];
      const userAnswer = answers[id];
      const isCorrect = Number(userAnswer) === expected;
      if (isCorrect) correct++;
      if (!typeScores[meta.type]) typeScores[meta.type] = { correct: 0, total: 0 };
      typeScores[meta.type].total++;
      if (isCorrect) typeScores[meta.type].correct++;
    });

    const total = questionIds.length;
    const scorePercent = Math.round((correct / total) * 1000) / 10;
    const level = scoreFromPercent(scorePercent);
    const labels = TYPE_LABELS[language] || TYPE_LABELS.en;

    const strengths = [];
    const weaknesses = [];
    Object.entries(typeScores).forEach(([type, data]) => {
      const pct = Math.round((data.correct / data.total) * 100);
      const label = labels[type] || type;
      if (pct >= 70) strengths.push(`${label} (${pct}%)`);
      else if (pct < 50) weaknesses.push(`${label} (${pct}%)`);
    });

    if (!strengths.length) {
      const best = Object.entries(typeScores).sort((a, b) => b[1].correct / b[1].total - a[1].correct / a[1].total)[0];
      if (best) {
        const pct = Math.round((best[1].correct / best[1].total) * 100);
        strengths.push(`${labels[best[0]] || best[0]} (${pct}%)`);
      }
    }
    if (!weaknesses.length) {
      const worst = Object.entries(typeScores).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0];
      if (worst) {
        const pct = Math.round((worst[1].correct / worst[1].total) * 100);
        if (pct < 70) weaknesses.push(`${labels[worst[0]] || worst[0]} (${pct}%)`);
      }
    }

    const pricing = window.IMLC_CMS_PRICING || { group: 300, individual: 600, ielts: 1000, toefl: 1000 };
    const lang = uiLang();
    const period = lang === "tj" ? "/моҳ" : "/month";
    const fmt = (n) => `${n} TJS${period}`;
    const recommended = [
      { type: "group", price: fmt(pricing.group) },
      { type: "individual", price: fmt(pricing.individual) }
    ];
    if (language === "en" && examInterest) {
      recommended.push({ type: "ielts", price: fmt(pricing.ielts) });
      recommended.push({ type: "toefl", price: fmt(pricing.toefl) });
    }

    return {
      language,
      score_percent: scorePercent,
      level,
      correct_count: correct,
      total_questions: total,
      strengths,
      weaknesses,
      recommended_courses: recommended,
      type_scores: typeScores
    };
  }

  function saveSubmission(contact, result, timeSpent) {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      list.unshift({
        id: Date.now(),
        created_at: new Date().toISOString(),
        full_name: contact.full_name,
        phone: contact.phone,
        whatsapp: contact.whatsapp,
        exam_interest: contact.exam_interest,
        time_spent_seconds: timeSpent,
        ...result
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (_) { /* localStorage unavailable */ }

    fetch("/api/public/placement-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: contact.full_name,
        phone: contact.phone,
        whatsapp: contact.whatsapp,
        exam_interest: contact.exam_interest,
        time_spent_seconds: timeSpent,
        ...result
      })
    }).catch(() => {});
  }

  function getOverlay() {
    return document.getElementById("placement-overlay");
  }

  function resetState() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state = {
      step: "lang",
      language: null,
      questions: [],
      answerKey: {},
      current: 0,
      answers: {},
      timerInterval: null,
      timeLeft: 0,
      startTime: null,
      result: null,
      contact: null
    };
  }

  function openPlacement() {
    resetState();
    const overlay = getOverlay();
    if (!overlay) return;
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    render();
  }

  function closePlacement() {
    const overlay = getOverlay();
    if (!overlay) return;
    overlay.classList.remove("open");
    document.body.style.overflow = "";
    if (state.timerInterval) clearInterval(state.timerInterval);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function startTimer(minutes) {
    state.timeLeft = minutes * 60;
    state.startTime = Date.now();
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
      state.timeLeft--;
      const timerEl = document.querySelector(".placement-timer");
      if (timerEl) {
        timerEl.textContent = `⏱ ${formatTime(state.timeLeft)}`;
        timerEl.classList.toggle("warning", state.timeLeft < 300);
      }
      if (state.timeLeft <= 0) {
        clearInterval(state.timerInterval);
        state.step = "contact";
        render();
      }
    }, 1000);
  }

  function getTimeSpent() {
    return state.startTime ? Math.round((Date.now() - state.startTime) / 1000) : 0;
  }

  function startTest(lang) {
    state.language = lang;
    try {
      const { questions, answerKey } = buildTest(lang);
      state.questions = questions;
      state.answerKey = answerKey;
      state.current = 0;
      state.answers = {};
      state.step = "test";
      render();
      startTimer(45);
    } catch (err) {
      state.step = "error";
      state.errorMsg = t("placement.bankError");
      render();
    }
  }

  function submitResults(formData) {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.contact = formData;
    state.result = scoreTest(state.language, state.answers, state.answerKey, formData.exam_interest);
    saveSubmission(formData, state.result, getTimeSpent());
    state.step = "results";
    render();
  }

  function renderLangSelect(body) {
    body.appendChild(el("p", "", t("placement.selectLang")));
    const grid = el("div", "placement-lang-grid");
    LANGS.forEach((lang) => {
      const btn = el("button", "placement-lang-btn", `<span class="flag">${lang.flag}</span><span>${t(lang.nameKey)}</span>`);
      btn.type = "button";
      btn.addEventListener("click", () => startTest(lang.code));
      grid.appendChild(btn);
    });
    body.appendChild(grid);
    const intro = el("p", "", t("placement.intro"));
    intro.style.color = "var(--text-muted)";
    intro.style.fontSize = "0.9rem";
    intro.style.marginTop = "1rem";
    body.appendChild(intro);
  }

  function renderTest(body) {
    const q = state.questions[state.current];
    if (!q) return;

    const answered = Object.keys(state.answers).length;
    const total = state.questions.length;
    const pct = Math.round((answered / total) * 100);

    const meta = el("div", "placement-meta");
    meta.innerHTML = `<span class="placement-timer">⏱ ${formatTime(state.timeLeft)}</span><span>${t("placement.question")} ${state.current + 1} / ${total}</span>`;
    body.appendChild(meta);

    const progWrap = el("div", "placement-progress-wrap");
    progWrap.innerHTML = `<div class="placement-progress-label"><span>${t("placement.progress")}</span><span>${answered} / ${total}</span></div><div class="placement-progress-bar"><div class="placement-progress-fill" style="width:${pct}%"></div></div>`;
    body.appendChild(progWrap);

    const dots = el("div", "placement-nav-dots");
    state.questions.forEach((_, i) => {
      const dot = el("button", "placement-dot", String(i + 1));
      dot.type = "button";
      if (i === state.current) dot.classList.add("active");
      if (state.answers[state.questions[i].id] != null) dot.classList.add("answered");
      dot.addEventListener("click", () => { state.current = i; render(); });
      dots.appendChild(dot);
    });
    body.appendChild(dots);

    const card = el("div", "placement-question-card");
    card.appendChild(el("span", "placement-type-badge", t(TYPE_KEYS[q.type] || q.type)));
    if (q.passage) card.appendChild(el("div", "placement-passage", q.passage));
    card.appendChild(el("div", "placement-question-text", q.question));

    const opts = el("div", "placement-options");
    q.options.forEach((opt, idx) => {
      const row = el("label", `placement-option${state.answers[q.id] === idx ? " selected" : ""}`);
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `q-${q.id}`;
      input.checked = state.answers[q.id] === idx;
      input.addEventListener("change", () => {
        state.answers[q.id] = idx;
        render();
      });
      row.prepend(input);
      row.appendChild(document.createTextNode(opt));
      opts.appendChild(row);
    });
    card.appendChild(opts);
    body.appendChild(card);

    const actions = el("div", "placement-actions");
    const prev = el("button", "btn btn-outline-dark", t("placement.prev"));
    prev.type = "button";
    prev.disabled = state.current === 0;
    prev.addEventListener("click", () => { state.current--; render(); });

    const next = el("button", "btn btn-primary", state.current === total - 1 ? t("placement.finish") : t("placement.next"));
    next.type = "button";
    next.addEventListener("click", () => {
      if (state.current < total - 1) { state.current++; render(); }
      else { state.step = "contact"; render(); }
    });

    actions.append(prev, next);
    body.appendChild(actions);
  }

  function renderContact(body) {
    body.appendChild(el("h3", "", t("placement.contactTitle")));
    body.appendChild(el("p", "", t("placement.contactDesc")));

    const form = el("form", "placement-contact-form");
    [
      { name: "full_name", label: t("form.name"), type: "text" },
      { name: "phone", label: t("form.phone"), type: "tel" },
      { name: "whatsapp", label: t("placement.whatsapp"), type: "tel" }
    ].forEach((f) => {
      const g = el("div", "form-group");
      g.innerHTML = `<label>${f.label}</label>`;
      const inp = document.createElement("input");
      inp.type = f.type;
      inp.name = f.name;
      inp.required = true;
      g.appendChild(inp);
      form.appendChild(g);
    });

    if (state.language === "en") {
      const g = el("div", "form-group");
      const lbl = el("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.name = "exam_interest";
      cb.style.marginRight = "0.5rem";
      lbl.append(cb, document.createTextNode(" " + t("placement.examInterest")));
      g.appendChild(lbl);
      form.appendChild(g);
    }

    const submit = el("button", "btn btn-gold", t("placement.showResults"));
    submit.type = "submit";
    submit.style.width = "100%";
    submit.style.marginTop = "0.5rem";
    form.appendChild(submit);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      submitResults({
        full_name: String(fd.get("full_name")).trim(),
        phone: String(fd.get("phone")).trim(),
        whatsapp: String(fd.get("whatsapp")).trim(),
        exam_interest: !!fd.get("exam_interest")
      });
    });
    body.appendChild(form);
  }

  function renderResults(body) {
    const r = state.result;
    if (!r) return;

    const langName = t(`placement.lang.${r.language}`) || r.language;
    const levelLabel = t(LEVEL_KEYS[r.level] || r.level);

    const hero = el("div", "placement-result-hero");
    hero.innerHTML = `<p>${t("placement.resultFor")} <strong>${langName}</strong></p><div class="placement-level-badge">${r.level}</div><p class="placement-score-ring">${r.score_percent}% — ${levelLabel}</p><p style="margin-top:0.5rem;color:var(--text-muted)">${r.correct_count} / ${r.total_questions} ${t("placement.correct")}</p>`;
    body.appendChild(hero);

    const grid = el("div", "placement-result-grid");
    const strBox = el("div", "placement-result-box strengths");
    strBox.innerHTML = `<h4>${t("placement.strengths")}</h4>`;
    const strUl = document.createElement("ul");
    (r.strengths || []).forEach((s) => { const li = document.createElement("li"); li.textContent = s; strUl.appendChild(li); });
    if (!r.strengths?.length) strUl.innerHTML = `<li>${t("placement.noStrengths")}</li>`;
    strBox.appendChild(strUl);

    const weakBox = el("div", "placement-result-box weaknesses");
    weakBox.innerHTML = `<h4>${t("placement.weaknesses")}</h4>`;
    const weakUl = document.createElement("ul");
    (r.weaknesses || []).forEach((s) => { const li = document.createElement("li"); li.textContent = s; weakUl.appendChild(li); });
    if (!r.weaknesses?.length) weakUl.innerHTML = `<li>${t("placement.noWeaknesses")}</li>`;
    weakBox.appendChild(weakUl);
    grid.append(strBox, weakBox);
    body.appendChild(grid);

    body.appendChild(el("h4", "", t("placement.recommended")));
    const courses = el("div", "placement-courses");
    const courseLabels = {
      group: `${langName} — ${t("placement.course.group")}`,
      individual: `${langName} — ${t("placement.course.individual")}`,
      ielts: t("placement.course.ielts"),
      toefl: t("placement.course.toefl")
    };
    (r.recommended_courses || []).forEach((c) => {
      const card = el("div", "placement-course-card");
      card.innerHTML = `<div><strong>${courseLabels[c.type] || c.type}</strong><span style="font-size:0.85rem;color:var(--text-muted)">${t("placement.course.schedule")}</span></div><span class="price">${c.price}</span>`;
      courses.appendChild(card);
    });
    body.appendChild(courses);

    const cta = el("div", "placement-actions");
    cta.style.marginTop = "1.5rem";
    const trial = el("a", "btn btn-gold", t("cta.trial"));
    trial.href = "#";
    trial.setAttribute("data-modal", "modal-trial");
    trial.addEventListener("click", (e) => {
      e.preventDefault();
      closePlacement();
      document.getElementById("modal-trial")?.classList.add("open");
    });
    const close = el("button", "btn btn-outline-dark", t("placement.close"));
    close.type = "button";
    close.addEventListener("click", closePlacement);
    cta.append(trial, close);
    body.appendChild(cta);
  }

  function render() {
    const overlay = getOverlay();
    if (!overlay) return;
    const body = overlay.querySelector(".placement-body");
    const title = overlay.querySelector(".placement-title");
    if (!body) return;
    body.innerHTML = "";

    const titles = {
      lang: t("cta.placement"),
      test: t("placement.inProgress"),
      contact: t("placement.contactTitle"),
      results: t("placement.resultsTitle"),
      error: t("placement.error")
    };
    if (title) title.textContent = titles[state.step] || t("cta.placement");

    switch (state.step) {
      case "lang": renderLangSelect(body); break;
      case "test": renderTest(body); break;
      case "contact": renderContact(body); break;
      case "results": renderResults(body); break;
      case "error":
        body.appendChild(el("div", "placement-error", state.errorMsg || t("placement.bankError")));
        const retry = el("button", "btn btn-primary", t("placement.retry"));
        retry.type = "button";
        retry.style.marginTop = "1rem";
        retry.addEventListener("click", () => { state.step = "lang"; render(); });
        body.appendChild(retry);
        break;
    }
  }

  function initPlacement() {
    document.querySelectorAll('[data-modal="modal-placement"]').forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        openPlacement();
      });
    });

    const overlay = getOverlay();
    if (overlay) {
      overlay.querySelector(".placement-close")?.addEventListener("click", closePlacement);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay && state.step !== "test") closePlacement();
      });
    }
  }

  let inited = false;
  function tryInit() {
    if (inited || !document.getElementById("placement-overlay")) return;
    if (!window.IMLC_PLACEMENT_BANKS) return;
    inited = true;
    initPlacement();
  }

  document.addEventListener("imlc-layout-ready", tryInit);
  document.addEventListener("imlc-placement-ready", tryInit);
  document.addEventListener("DOMContentLoaded", tryInit);
  document.addEventListener("imlc-lang-change", () => {
    const overlay = getOverlay();
    if (overlay?.classList.contains("open")) render();
  });

  window.IMLCPlacement = { open: openPlacement, close: closePlacement };
})();