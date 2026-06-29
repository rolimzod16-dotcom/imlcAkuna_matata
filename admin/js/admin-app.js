(function () {
  "use strict";

  const TOKEN_KEY = "imlc-admin-token";
  const THEME_KEY = "imlc-admin-theme";
  const LANGS = ["ru", "tj", "en"];

  const NAV = [
    { id: "dashboard", icon: "📊", label: "Dashboard" },
    { id: "courses", icon: "📚", label: "Courses" },
    { id: "teachers", icon: "👨‍🏫", label: "Teachers" },
    { id: "testimonials", icon: "⭐", label: "Testimonials" },
    { id: "placement", icon: "📝", label: "Placement Test" },
    { id: "requests", icon: "📥", label: "Student Requests" },
    { id: "partners", icon: "🤝", label: "Partners" },
    { id: "media", icon: "🖼️", label: "Media Library" },
    { id: "settings", icon: "⚙️", label: "Settings" },
    { id: "seo", icon: "🔍", label: "SEO" },
    { id: "translations", icon: "🌐", label: "Translations" },
    { id: "password", icon: "🔒", label: "Change Password" }
  ];

  let token = sessionStorage.getItem(TOKEN_KEY);
  let cms = null;
  let currentPage = "dashboard";
  let editLang = "ru";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  async function api(path, opts = {}) {
    const method = (opts.method || "GET").toUpperCase();
    const res = await fetch("/api/admin" + path, {
      ...opts,
      headers: {
        ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        Authorization: "Bearer " + token,
        ...(opts.headers || {})
      },
      body: opts.body instanceof FormData || typeof opts.body === "string" ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { logout(); throw new Error("Session expired"); }
    if (!res.ok) throw new Error(data.error || "Request failed");
    if (method !== "GET" && !path.startsWith("/auth/")) notifyPublicSite();
    return data;
  }

  function toast(msg, type = "success") {
    const el = $("#toast");
    el.textContent = msg;
    el.className = "toast " + type;
    el.hidden = false;
    setTimeout(() => { el.hidden = true; }, 3200);
  }

  function showModal(title, bodyHtml, footerHtml) {
    $("#modal-title").textContent = title;
    $("#modal-body").innerHTML = bodyHtml;
    $("#modal-footer").innerHTML = footerHtml || "";
    $("#modal").hidden = false;
  }

  function closeModal() { $("#modal").hidden = true; }

  function i18nField(key, obj, type = "input") {
    return LANGS.map((l) => {
      const val = obj?.[l]?.[key] || "";
      if (type === "textarea") return `<div class="field"><label>${key} (${l})</label><textarea data-i18n-lang="${l}" data-i18n-key="${key}">${esc(val)}</textarea></div>`;
      return `<div class="field"><label>${key} (${l})</label><input data-i18n-lang="${l}" data-i18n-key="${key}" value="${esc(val)}"></div>`;
    }).join("");
  }

  function readI18n(prefix) {
    const i18n = { ru: {}, tj: {}, en: {} };
    $$(`[data-i18n-lang]`).forEach((el) => {
      const l = el.dataset.i18nLang;
      const k = el.dataset.i18nKey;
      i18n[l][k] = el.value;
    });
    return i18n;
  }

  function esc(s) { const d = document.createElement("div"); d.textContent = s ?? ""; return d.innerHTML; }

  function langTabs(active) {
    return `<div class="lang-tabs">${LANGS.map((l) => `<button type="button" class="lang-tab${l === active ? " active" : ""}" data-lang-tab="${l}">${l.toUpperCase()}</button>`).join("")}</div>`;
  }

  async function loadCMS() {
    cms = await api("/cms");
    return cms;
  }

  function notifyPublicSite() {
    try { localStorage.setItem("imlc-cms-updated", String(Date.now())); } catch (_) {}
  }

  // ─── LOGIN ───
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#login-error");
    err.hidden = true;
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: $("#login-user").value, password: $("#login-pass").value })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      token = data.token;
      sessionStorage.setItem(TOKEN_KEY, token);
      showApp();
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    }
  });

  function logout() {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    $("#app").hidden = true;
    $("#login-screen").hidden = false;
  }

  $("#btn-logout").addEventListener("click", logout);
  $("#modal-close").addEventListener("click", closeModal);
  $(".modal-backdrop")?.addEventListener("click", closeModal);

  function initTheme() {
    const t = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", t);
    $("#theme-toggle").textContent = t === "dark" ? "☀️ Light" : "🌙 Dark";
  }

  $("#theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    $("#theme-toggle").textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });

  $("#menu-btn").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
    $("#sidebar-overlay").classList.toggle("open");
  });
  $("#sidebar-overlay").addEventListener("click", () => {
    $("#sidebar").classList.remove("open");
    $("#sidebar-overlay").classList.remove("open");
  });

  function renderNav() {
    $("#nav").innerHTML = NAV.map((n) =>
      `<button type="button" class="nav-item${n.id === currentPage ? " active" : ""}" data-page="${n.id}">${n.icon} ${n.label}</button>`
    ).join("");
    $$(".nav-item").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.page)));
  }

  async function navigate(page) {
    currentPage = page;
    const item = NAV.find((n) => n.id === page);
    $("#page-title").textContent = item?.label || page;
    renderNav();
    $("#sidebar").classList.remove("open");
    $("#sidebar-overlay").classList.remove("open");
    const content = $("#content");
    content.innerHTML = '<div class="empty">Loading…</div>';
    try {
      if (page === "dashboard") await renderDashboard(content);
      else if (page === "courses") await renderCourses(content);
      else if (page === "teachers") await renderTeachers(content);
      else if (page === "testimonials") await renderTestimonials(content);
      else if (page === "placement") await renderPlacement(content);
      else if (page === "requests") await renderRequests(content);
      else if (page === "partners") await renderPartners(content);
      else if (page === "media") await renderMedia(content);
      else if (page === "settings") await renderSettings(content);
      else if (page === "seo") await renderSEO(content);
      else if (page === "translations") await renderTranslations(content);
      else if (page === "password") renderPassword(content);
    } catch (ex) {
      content.innerHTML = `<div class="error-msg">${esc(ex.message)}</div>`;
    }
  }

  async function showApp() {
    $("#login-screen").hidden = true;
    $("#app").hidden = false;
    initTheme();
    renderNav();
    await navigate("dashboard");
  }

  // ─── DASHBOARD ───
  async function renderDashboard(el) {
    const s = await api("/dashboard");
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><strong>${s.totalStudents.toLocaleString()}</strong><span>Total Students</span></div>
        <div class="stat-card"><strong>${s.activeStudents.toLocaleString()}</strong><span>Active Students</span></div>
        <div class="stat-card"><strong>${s.newRegistrations}</strong><span>New Registrations</span></div>
        <div class="stat-card"><strong>${s.placementTests}</strong><span>Placement Tests</span></div>
        <div class="stat-card"><strong>${s.contactRequests}</strong><span>Contact Requests</span></div>
        <div class="stat-card"><strong>${s.trialRequests}</strong><span>Trial Lesson Requests</span></div>
        <div class="stat-card"><strong>${s.courses}</strong><span>Active Courses</span></div>
        <div class="stat-card"><strong>${s.teachers}</strong><span>Teachers</span></div>
        <div class="stat-card"><strong>${s.partners}</strong><span>Partners</span></div>
      </div>
      <div class="panel"><div class="panel-header"><h2>Quick Actions</h2></div><div class="panel-body" style="display:flex;gap:.5rem;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" data-goto="requests">View Requests</button>
        <button class="btn btn-outline btn-sm" data-goto="placement">Placement Results</button>
        <button class="btn btn-outline btn-sm" data-goto="partners">Manage Partners</button>
        <a href="/" target="_blank" class="btn btn-outline btn-sm">Open Website</a>
      </div></div>`;
    $$("[data-goto]").forEach((b) => b.addEventListener("click", () => navigate(b.dataset.goto)));
  }

  // ─── COURSES ───
  async function renderCourses(el) {
    await loadCMS();
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Courses</h2><button class="btn btn-primary btn-sm" id="add-course">+ Add Course</button></div>
      <div class="panel-body card-grid" id="course-list"></div></div>`;
    const list = $("#course-list");
    cms.courses.forEach((c) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `${c.image ? `<img src="${c.image}" alt="">` : `<div style="height:140px;display:grid;place-items:center;font-size:3rem;background:var(--surface2)">${c.flag || "📚"}</div>`}
        <div class="body"><strong>${esc(c.i18n?.ru?.name || c.slug)}</strong><p style="font-size:.85rem;color:var(--muted)">Group: ${c.groupPrice} · Individual: ${c.individualPrice} TJS · ${c.schedule}</p></div>
        <div class="actions"><button class="btn btn-outline btn-sm" data-edit="${c.id}">Edit</button><button class="btn btn-danger btn-sm" data-del="${c.id}">Delete</button></div>`;
      list.appendChild(card);
    });
    $("#add-course").onclick = () => openCourseModal();
    $$("[data-edit]").forEach((b) => b.onclick = () => openCourseModal(cms.courses.find((c) => c.id === b.dataset.edit)));
    $$("[data-del]").forEach((b) => b.onclick = async () => { if (confirm("Delete course?")) { await api("/courses/" + b.dataset.del, { method: "DELETE" }); toast("Deleted"); renderCourses(el); } });
  }

  function openCourseModal(course) {
    const c = course || { slug: "", flag: "🇬🇧", groupPrice: 300, individualPrice: 600, schedule: "3×/week", image: "", i18n: { ru: {}, tj: {}, en: {} } };
    showModal(course ? "Edit Course" : "Add Course", `
      <div class="grid-2">
        <div class="field"><label>Slug</label><input id="c-slug" value="${esc(c.slug)}"></div>
        <div class="field"><label>Flag emoji</label><input id="c-flag" value="${esc(c.flag)}"></div>
        <div class="field"><label>Group Price (TJS)</label><input type="number" id="c-gp" value="${c.groupPrice}"></div>
        <div class="field"><label>Individual Price (TJS)</label><input type="number" id="c-ip" value="${c.individualPrice}"></div>
        <div class="field"><label>Schedule</label><input id="c-sched" value="${esc(c.schedule)}"></div>
        <div class="field"><label>Image URL</label><input id="c-img" value="${esc(c.image)}"></div>
      </div>${i18nField("name", c.i18n)}${i18nField("desc", c.i18n, "textarea")}`,
      `<button class="btn btn-outline" onclick="document.getElementById('modal').hidden=true">Cancel</button><button class="btn btn-primary" id="save-course">Save</button>`);
    $("#save-course").onclick = async () => {
      const body = { slug: $("#c-slug").value, flag: $("#c-flag").value, groupPrice: +$("#c-gp").value, individualPrice: +$("#c-ip").value, schedule: $("#c-sched").value, image: $("#c-img").value, i18n: readI18n() };
      if (course) await api("/courses/" + course.id, { method: "PUT", body });
      else await api("/courses", { method: "POST", body });
      closeModal(); toast("Saved"); renderCourses($("#content"));
    };
  }

  // ─── TEACHERS ───
  async function renderTeachers(el) {
    await loadCMS();
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Teachers</h2><button class="btn btn-primary btn-sm" id="add-teacher">+ Add Teacher</button></div>
      <div class="panel-body card-grid" id="teacher-list"></div></div>`;
    const list = $("#teacher-list");
    cms.teachers.forEach((t) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `<img src="${t.photo || ""}" alt="" onerror="this.style.background='var(--border)'">
        <div class="body"><strong>${esc(t.i18n?.ru?.name)}</strong><p style="font-size:.85rem;color:var(--muted)">${esc(t.i18n?.ru?.role)}</p><p style="font-size:.8rem">${esc(t.qualifications)} · ${esc(t.experience)}</p></div>
        <div class="actions"><button class="btn btn-outline btn-sm" data-edit="${t.id}">Edit</button><button class="btn btn-danger btn-sm" data-del="${t.id}">Delete</button></div>`;
      list.appendChild(card);
    });
    $("#add-teacher").onclick = () => openTeacherModal();
    $$("[data-edit]").forEach((b) => b.onclick = () => openTeacherModal(cms.teachers.find((t) => t.id === b.dataset.edit)));
    $$("[data-del]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api("/teachers/" + b.dataset.del, { method: "DELETE" }); toast("Deleted"); renderTeachers(el); } });
  }

  function openTeacherModal(teacher) {
    const t = teacher || { photo: "", tags: [], qualifications: "", experience: "", i18n: { ru: {}, tj: {}, en: {} } };
    showModal(teacher ? "Edit Teacher" : "Add Teacher", `
      <div class="field"><label>Photo URL</label><input id="t-photo" value="${esc(t.photo)}"></div>
      <div class="field"><label>Tags (comma-separated)</label><input id="t-tags" value="${(t.tags || []).join(", ")}"></div>
      <div class="grid-2"><div class="field"><label>Qualifications</label><input id="t-qual" value="${esc(t.qualifications)}"></div>
      <div class="field"><label>Experience</label><input id="t-exp" value="${esc(t.experience)}"></div></div>
      ${i18nField("name", t.i18n)}${i18nField("role", t.i18n)}${i18nField("bio", t.i18n, "textarea")}`,
      `<button class="btn btn-outline" onclick="document.getElementById('modal').hidden=true">Cancel</button><button class="btn btn-primary" id="save-teacher">Save</button>`);
    $("#save-teacher").onclick = async () => {
      const body = { photo: $("#t-photo").value, tags: $("#t-tags").value.split(",").map((s) => s.trim()).filter(Boolean), qualifications: $("#t-qual").value, experience: $("#t-exp").value, i18n: readI18n() };
      if (teacher) await api("/teachers/" + teacher.id, { method: "PUT", body });
      else await api("/teachers", { method: "POST", body });
      closeModal(); toast("Saved"); renderTeachers($("#content"));
    };
  }

  // ─── TESTIMONIALS ───
  async function renderTestimonials(el) {
    await loadCMS();
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Testimonials</h2><button class="btn btn-primary btn-sm" id="add-test">+ Add Review</button></div>
      <div class="panel-body card-grid" id="test-list"></div></div>`;
    cms.testimonials.forEach((t) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `<img src="${t.photo}" alt="" style="height:100px;width:100px;border-radius:50%;margin:1rem auto;object-fit:cover">
        <div class="body"><div class="stars">${"★".repeat(t.rating || 5)}</div><p style="font-size:.85rem">"${esc(t.i18n?.ru?.quote)}"</p><strong>${esc(t.i18n?.ru?.name)}</strong></div>
        <div class="actions"><button class="btn btn-outline btn-sm" data-edit="${t.id}">Edit</button><button class="btn btn-danger btn-sm" data-del="${t.id}">Delete</button></div>`;
      $("#test-list").appendChild(card);
    });
    $("#add-test").onclick = () => openTestModal();
    $$("[data-edit]").forEach((b) => b.onclick = () => openTestModal(cms.testimonials.find((t) => t.id === b.dataset.edit)));
    $$("[data-del]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api("/testimonials/" + b.dataset.del, { method: "DELETE" }); toast("Deleted"); renderTestimonials(el); } });
  }

  function openTestModal(item) {
    const t = item || { photo: "", rating: 5, i18n: { ru: {}, tj: {}, en: {} } };
    showModal(item ? "Edit Review" : "Add Review", `
      <div class="grid-2"><div class="field"><label>Photo URL</label><input id="tm-photo" value="${esc(t.photo)}"></div>
      <div class="field"><label>Rating (1-5)</label><input type="number" id="tm-rating" min="1" max="5" value="${t.rating || 5}"></div></div>
      ${i18nField("quote", t.i18n, "textarea")}${i18nField("name", t.i18n)}${i18nField("role", t.i18n)}`,
      `<button class="btn btn-outline" onclick="document.getElementById('modal').hidden=true">Cancel</button><button class="btn btn-primary" id="save-test">Save</button>`);
    $("#save-test").onclick = async () => {
      const body = { photo: $("#tm-photo").value, rating: +$("#tm-rating").value, i18n: readI18n() };
      if (item) await api("/testimonials/" + item.id, { method: "PUT", body });
      else await api("/testimonials", { method: "POST", body });
      closeModal(); toast("Saved"); renderTestimonials($("#content"));
    };
  }

  // ─── PLACEMENT ───
  async function renderPlacement(el) {
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Placement Questions</h2>
      <select id="q-lang"><option value="en">English</option><option value="ru">Russian</option><option value="zh">Chinese</option><option value="de">German</option></select>
      <button class="btn btn-primary btn-sm" id="add-q">+ Add Question</button></div>
      <div class="panel-body table-wrap"><table><thead><tr><th>ID</th><th>Type</th><th>Level</th><th>Question</th><th></th></tr></thead><tbody id="q-body"></tbody></table></div></div>
      <div class="panel"><div class="panel-header"><h2>Placement Results</h2>
      <button class="btn btn-outline btn-sm" id="export-pl">Export CSV</button></div>
      <div class="panel-body table-wrap"><table><thead><tr><th>Date</th><th>Name</th><th>Language</th><th>Score</th><th>Level</th><th>Phone</th></tr></thead><tbody id="pr-body"></tbody></table></div></div>`;
    async function loadQ() {
      const lang = $("#q-lang").value;
      const qs = await api("/questions/" + lang);
      $("#q-body").innerHTML = qs.slice(0, 50).map((q) => `<tr><td>${esc(q.id)}</td><td>${q.type}</td><td>${q.level}</td><td>${esc(q.question?.slice(0, 60))}…</td>
        <td><button class="btn btn-danger btn-sm" data-qdel="${q.id}">Del</button></td></tr>`).join("") + (qs.length > 50 ? `<tr><td colspan="5" style="color:var(--muted)">+ ${qs.length - 50} more questions</td></tr>` : "");
      $$("[data-qdel]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api(`/questions/${lang}/${b.dataset.qdel}`, { method: "DELETE" }); loadQ(); toast("Deleted"); } });
    }
    $("#q-lang").onchange = loadQ;
    $("#add-q").onclick = () => openQuestionModal($("#q-lang").value);
    const results = await api("/placement-results");
    $("#pr-body").innerHTML = results.map((r) => `<tr><td>${new Date(r.created_at).toLocaleDateString()}</td><td>${esc(r.full_name)}</td><td>${r.language}</td><td>${r.score_percent}%</td><td><span class="badge">${r.level}</span></td><td>${esc(r.phone)}</td></tr>`).join("") || '<tr><td colspan="6" class="empty">No results yet</td></tr>';
    $("#export-pl").onclick = async () => {
      const res = await fetch("/api/admin/placement-export", { headers: { Authorization: "Bearer " + token } });
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "placement-results.csv";
      a.click();
    };
    loadQ();
  }

  function openQuestionModal(lang) {
    showModal("Add Question", `
      <div class="grid-2"><div class="field"><label>Type</label><select id="nq-type"><option>grammar</option><option>vocabulary</option><option>reading</option><option>completion</option><option>usage</option></select></div>
      <div class="field"><label>Level</label><select id="nq-level"><option>A1</option><option>A2</option><option>B1</option><option>B2</option><option>C1</option></select></div></div>
      <div class="field"><label>Question</label><textarea id="nq-q"></textarea></div>
      <div class="field"><label>Passage (optional)</label><textarea id="nq-pass"></textarea></div>
      <div class="field"><label>Options (one per line)</label><textarea id="nq-opts" rows="4"></textarea></div>
      <div class="field"><label>Correct option index (0-3)</label><input type="number" id="nq-correct" min="0" max="3" value="0"></div>`,
      `<button class="btn btn-outline" onclick="document.getElementById('modal').hidden=true">Cancel</button><button class="btn btn-primary" id="save-q">Save</button>`);
    $("#save-q").onclick = async () => {
      await api("/questions/" + lang, { method: "POST", body: {
        type: $("#nq-type").value, level: $("#nq-level").value, question: $("#nq-q").value,
        passage: $("#nq-pass").value || undefined,
        options: $("#nq-opts").value.split("\n").map((s) => s.trim()).filter(Boolean),
        correct: +$("#nq-correct").value
      }});
      closeModal(); toast("Question added"); renderPlacement($("#content"));
    };
  }

  // ─── REQUESTS ───
  async function renderRequests(el) {
    const type = new URLSearchParams(location.search).get("type") || "";
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Student Requests</h2></div><div class="panel-body">
      <div class="filters">
        <input type="search" id="req-q" placeholder="Search…">
        <select id="req-type"><option value="">All types</option><option value="trial">Trial</option><option value="contact">Contact</option><option value="register">Register</option><option value="placement">Placement</option></select>
        <select id="req-status"><option value="">All status</option><option value="new">New</option><option value="done">Done</option></select>
        <button class="btn btn-primary btn-sm" id="req-filter">Filter</button>
      </div><div class="table-wrap"><table><thead><tr><th>ID</th><th>Date</th><th>Type</th><th>Name</th><th>Phone</th><th>Details</th><th>Status</th><th></th></tr></thead><tbody id="req-body"></tbody></table></div></div></div>`;
    async function load() {
      const q = $("#req-q").value, t = $("#req-type").value, st = $("#req-status").value;
      let url = "/requests?";
      if (t) url += "type=" + t + "&";
      if (q) url += "q=" + encodeURIComponent(q) + "&";
      if (st) url += "status=" + st;
      const rows = await api(url);
      $("#req-body").innerHTML = rows.map((r) => `<tr>
        <td>${r.id}</td><td>${new Date(r.created_at).toLocaleString()}</td><td><span class="badge">${r.type}</span></td>
        <td>${esc(r.full_name || r.name || "—")}</td><td>${esc(r.phone || "—")}</td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis">${esc(JSON.stringify(r).slice(0, 80))}</td>
        <td><span class="badge ${r.status}">${r.status}</span></td>
        <td><button class="btn btn-outline btn-sm" data-done="${r.id}">Done</button> <button class="btn btn-danger btn-sm" data-rdel="${r.id}">×</button></td></tr>`).join("") || '<tr><td colspan="8" class="empty">No requests</td></tr>';
      $$("[data-done]").forEach((b) => b.onclick = async () => { await api("/requests/" + b.dataset.done, { method: "PATCH", body: { status: "done" } }); load(); });
      $$("[data-rdel]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api("/requests/" + b.dataset.rdel, { method: "DELETE" }); load(); } });
    }
    $("#req-filter").onclick = load;
    if (type) $("#req-type").value = type;
    load();
  }

  // ─── PARTNERS ───
  async function renderPartners(el) {
    await loadCMS();
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Our Partners</h2><button class="btn btn-primary btn-sm" id="add-partner">+ Add Partner</button></div>
      <div class="panel-body">
        <p style="color:var(--muted);margin-bottom:1rem;font-size:.9rem">Partner logos appear in the homepage carousel. Formats: PNG, JPG, SVG, WEBP.</p>
        <div class="partners-carousel-preview" id="partner-preview"></div>
        <div class="table-wrap" style="margin-top:1.5rem"><table><thead><tr><th>Order</th><th>Name</th><th>Logo</th><th>URL</th><th></th></tr></thead><tbody id="partner-body"></tbody></table></div>
      </div></div>`;
    const sorted = [...cms.partners].sort((a, b) => a.order - b.order);
    $("#partner-preview").innerHTML = sorted.map((p) => `<a href="${esc(p.url)}" target="_blank" class="partner-logo" title="${esc(p.name)}">${p.logo ? `<img src="${p.logo}" alt="">` : `<span style="font-size:.7rem;text-align:center">${esc(p.name)}</span>`}</a>`).join("");
    $("#partner-body").innerHTML = sorted.map((p, i) => `<tr>
      <td>${i + 1} <button class="btn btn-ghost btn-sm" data-up="${p.id}" ${i === 0 ? "disabled" : ""}>↑</button> <button class="btn btn-ghost btn-sm" data-down="${p.id}" ${i === sorted.length - 1 ? "disabled" : ""}>↓</button></td>
      <td>${esc(p.name)}</td><td>${p.logo ? `<img src="${p.logo}" style="height:32px">` : "—"}</td><td><a href="${esc(p.url)}" target="_blank">${esc(p.url?.slice(0, 30))}</a></td>
      <td><button class="btn btn-outline btn-sm" data-pedit="${p.id}">Edit</button> <button class="btn btn-danger btn-sm" data-pdel="${p.id}">Del</button></td></tr>`).join("");
    $("#add-partner").onclick = () => openPartnerModal();
    $$("[data-pedit]").forEach((b) => b.onclick = () => openPartnerModal(cms.partners.find((p) => p.id === b.dataset.pedit)));
    $$("[data-pdel]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api("/partners/" + b.dataset.pdel, { method: "DELETE" }); renderPartners(el); toast("Deleted"); } });
    $$("[data-up]").forEach((b) => b.onclick = () => reorderPartner(b.dataset.up, -1));
    $$("[data-down]").forEach((b) => b.onclick = () => reorderPartner(b.dataset.down, 1));
  }

  async function reorderPartner(id, dir) {
    await loadCMS();
    const sorted = [...cms.partners].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((p) => p.id === id);
    const swap = idx + dir;
    if (swap < 0 || swap >= sorted.length) return;
    const arr = sorted.map((p) => p.id);
    [arr[idx], arr[swap]] = [arr[swap], arr[idx]];
    await api("/partners/reorder", { method: "POST", body: { order: arr } });
    renderPartners($("#content"));
  }

  function openPartnerModal(p) {
    const item = p || { name: "", logo: "", url: "" };
    showModal(p ? "Edit Partner" : "Add Partner", `
      <div class="field"><label>Company Name</label><input id="p-name" value="${esc(item.name)}"></div>
      <div class="field"><label>Website URL</label><input id="p-url" value="${esc(item.url)}"></div>
      <div class="field"><label>Logo URL</label><input id="p-logo" value="${esc(item.logo)}"></div>
      <div class="field"><label>Or upload logo</label><input type="file" id="p-file" accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"></div>`,
      `<button class="btn btn-outline" onclick="document.getElementById('modal').hidden=true">Cancel</button><button class="btn btn-primary" id="save-p">Save</button>`);
    $("#save-p").onclick = async () => {
      let logo = $("#p-logo").value;
      const file = $("#p-file").files[0];
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "partners");
        const up = await api("/upload", { method: "POST", body: fd });
        logo = up.url;
      }
      const body = { name: $("#p-name").value, url: $("#p-url").value, logo };
      if (p) await api("/partners/" + p.id, { method: "PUT", body });
      else await api("/partners", { method: "POST", body });
      closeModal(); toast("Saved"); renderPartners($("#content"));
    };
  }

  // ─── MEDIA ───
  async function renderMedia(el) {
    const data = await api("/media");
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Media Library</h2>
      <label class="btn btn-primary btn-sm" style="cursor:pointer">Upload<input type="file" id="media-up" accept=".png,.jpg,.jpeg,.svg,.webp,image/*" hidden></label></div>
      <div class="panel-body media-grid" id="media-grid"></div></div>`;
    const grid = $("#media-grid");
    (data.library || []).forEach((m) => {
      const d = document.createElement("div");
      d.className = "media-thumb";
      d.innerHTML = `<img src="${m.url}" alt=""><button class="del" data-md="${m.id}">×</button>`;
      grid.appendChild(d);
    });
    $$("[data-md]").forEach((b) => b.onclick = async () => { if (confirm("Delete?")) { await api("/media/" + b.dataset.md, { method: "DELETE" }); renderMedia(el); } });
    $("#media-up").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append("file", file);
      try { await api("/upload", { method: "POST", body: fd }); toast("Uploaded"); renderMedia(el); }
      catch (ex) { toast(ex.message, "error"); }
    };
  }

  // ─── SETTINGS ───
  async function renderSettings(el) {
    await loadCMS();
    const s = cms.settings;
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Website Settings</h2><button class="btn btn-primary btn-sm" id="save-settings">Save</button></div><div class="panel-body">
      ${langTabs("ru")}<div id="settings-fields">
      <div class="field"><label>Center Name (RU)</label><input id="s-name-ru" value="${esc(s.centerName?.ru)}"></div>
      <div class="field"><label>Center Name (TJ)</label><input id="s-name-tj" value="${esc(s.centerName?.tj)}"></div>
      <div class="field"><label>Center Name (EN)</label><input id="s-name-en" value="${esc(s.centerName?.en)}"></div>
      <div class="grid-2"><div class="field"><label>Phone</label><input id="s-phone" value="${esc(s.phone)}"></div>
      <div class="field"><label>WhatsApp</label><input id="s-wa" value="${esc(s.whatsapp)}"></div>
      <div class="field"><label>Email</label><input id="s-email" value="${esc(s.email)}"></div></div>
      <div class="field"><label>Address (RU)</label><input id="s-addr-ru" value="${esc(s.address?.ru)}"></div>
      <div class="field"><label>Address (TJ)</label><input id="s-addr-tj" value="${esc(s.address?.tj)}"></div>
      <h3 style="margin:1rem 0 .5rem">Social Media</h3>
      <div class="grid-2"><div class="field"><label>WhatsApp Link</label><input id="s-soc-wa" value="${esc(s.social?.whatsapp)}"></div>
      <div class="field"><label>Telegram</label><input id="s-soc-tg" value="${esc(s.social?.telegram)}"></div>
      <div class="field"><label>Facebook</label><input id="s-soc-fb" value="${esc(s.social?.facebook)}"></div>
      <div class="field"><label>Instagram</label><input id="s-soc-ig" value="${esc(s.social?.instagram)}"></div></div>
      <h3 style="margin:1rem 0 .5rem">Pricing</h3>
      <div class="grid-2"><div class="field"><label>Group (TJS)</label><input type="number" id="s-pr-g" value="${cms.pricing.group}"></div>
      <div class="field"><label>Individual (TJS)</label><input type="number" id="s-pr-i" value="${cms.pricing.individual}"></div>
      <div class="field"><label>IELTS (TJS)</label><input type="number" id="s-pr-ielts" value="${cms.pricing.ielts}"></div>
      <div class="field"><label>TOEFL (TJS)</label><input type="number" id="s-pr-toefl" value="${cms.pricing.toefl}"></div></div>
      <h3 style="margin:1rem 0 .5rem">Statistics</h3>
      <div class="grid-2"><div class="field"><label>Total Students</label><input type="number" id="s-st-total" value="${cms.stats.totalStudents}"></div>
      <div class="field"><label>Active Students</label><input type="number" id="s-st-active" value="${cms.stats.activeStudents}"></div>
      <div class="field"><label>Teachers</label><input id="s-st-teach" value="${esc(cms.stats.teachers)}"></div>
      <div class="field"><label>IELTS Pass %</label><input id="s-st-ielts" value="${esc(cms.stats.ieltsPass)}"></div></div>
      </div></div></div>`;
    $("#save-settings").onclick = async () => {
      await api("/settings", { method: "PUT", body: {
        centerName: { ru: $("#s-name-ru").value, tj: $("#s-name-tj").value, en: $("#s-name-en").value },
        phone: $("#s-phone").value, whatsapp: $("#s-wa").value, email: $("#s-email").value,
        address: { ru: $("#s-addr-ru").value, tj: $("#s-addr-tj").value, en: $("#s-addr-tj").value },
        social: { whatsapp: $("#s-soc-wa").value, telegram: $("#s-soc-tg").value, facebook: $("#s-soc-fb").value, instagram: $("#s-soc-ig").value }
      }});
      await api("/pricing", { method: "PUT", body: { group: +$("#s-pr-g").value, individual: +$("#s-pr-i").value, ielts: +$("#s-pr-ielts").value, toefl: +$("#s-pr-toefl").value } });
      const cms2 = await loadCMS();
      cms2.stats = { totalStudents: +$("#s-st-total").value, activeStudents: +$("#s-st-active").value, teachers: $("#s-st-teach").value, ieltsPass: $("#s-st-ielts").value, partners: cms.stats.partners };
      await api("/cms", { method: "PUT", body: cms2 });
      try { localStorage.setItem("imlc-cms-updated", String(Date.now())); } catch (_) {}
      toast("Settings saved — changes appear on website immediately");
    };
  }

  // ─── SEO ───
  async function renderSEO(el) {
    await loadCMS();
    const pages = Object.keys(cms.seo);
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>SEO Management</h2><button class="btn btn-primary btn-sm" id="save-seo">Save All</button></div>
      <div class="panel-body" id="seo-fields">${pages.map((p) => seoPageFields(p, cms.seo[p])).join("")}</div></div>`;
    $("#save-seo").onclick = async () => {
      const seo = {};
      pages.forEach((p) => {
        seo[p] = { title: {}, description: {}, keywords: {} };
        LANGS.forEach((l) => {
          seo[p].title[l] = document.getElementById(`seo-${p}-title-${l}`)?.value || "";
          seo[p].description[l] = document.getElementById(`seo-${p}-desc-${l}`)?.value || "";
          seo[p].keywords[l] = document.getElementById(`seo-${p}-kw-${l}`)?.value || "";
        });
      });
      await api("/seo", { method: "PUT", body: seo });
      toast("SEO updated");
    };
  }

  function seoPageFields(page, data) {
    return `<h3 style="margin:1.5rem 0 .75rem;text-transform:capitalize">${page}</h3>${LANGS.map((l) => `
      <div class="field"><label>Title (${l})</label><input id="seo-${page}-title-${l}" value="${esc(data?.title?.[l])}"></div>
      <div class="field"><label>Description (${l})</label><textarea id="seo-${page}-desc-${l}">${esc(data?.description?.[l])}</textarea></div>
      <div class="field"><label>Keywords (${l})</label><input id="seo-${page}-kw-${l}" value="${esc(data?.keywords?.[l])}"></div>`).join("")}`;
  }

  // ─── TRANSLATIONS ───
  async function renderTranslations(el) {
    await loadCMS();
    el.innerHTML = `<div class="panel"><div class="panel-header"><h2>Translations</h2><button class="btn btn-primary btn-sm" id="save-tr">Save</button></div><div class="panel-body">
      <p style="color:var(--muted);margin-bottom:1rem;font-size:.9rem">Override UI translation keys for Russian, Tajik, and English. Format: key = value per line. English overrides sync to locale-en.js.</p>
      ${LANGS.map((l) => `<h3 style="margin:1rem 0 .5rem">${l === "en" ? "🇬🇧 English" : l === "tj" ? "🇹🇯 Tajik" : "🇷🇺 Russian"} (${l.toUpperCase()})</h3><div class="field"><textarea id="tr-${l}" rows="8" style="font-family:monospace;font-size:.8rem">${Object.entries(cms.translations?.[l] || {}).map(([k,v]) => k + " = " + v).join("\n")}</textarea></div>`).join("")}
    </div></div>`;
    $("#save-tr").onclick = async () => {
      const translations = {};
      LANGS.forEach((l) => {
        translations[l] = {};
        $("#tr-" + l).value.split("\n").forEach((line) => {
          const idx = line.indexOf(" = ");
          if (idx > 0) translations[l][line.slice(0, idx).trim()] = line.slice(idx + 3);
        });
      });
      await api("/translations", { method: "PUT", body: translations });
      toast("Translations saved and synced to locale files");
    };
  }

  // ─── PASSWORD ───
  function renderPassword(el) {
    el.innerHTML = `<div class="panel" style="max-width:420px"><div class="panel-header"><h2>Change Password</h2></div><div class="panel-body">
      <div class="field"><label>Current Password</label><input type="password" id="pw-cur"></div>
      <div class="field"><label>New Password</label><input type="password" id="pw-new"></div>
      <div class="field"><label>Confirm New Password</label><input type="password" id="pw-conf"></div>
      <button class="btn btn-primary" id="pw-save">Update Password</button></div></div>`;
    $("#pw-save").onclick = async () => {
      if ($("#pw-new").value !== $("#pw-conf").value) return toast("Passwords do not match", "error");
      try {
        await api("/auth/change-password", { method: "POST", body: { currentPassword: $("#pw-cur").value, newPassword: $("#pw-new").value } });
        toast("Password updated");
        $("#pw-cur").value = $("#pw-new").value = $("#pw-conf").value = "";
      } catch (ex) { toast(ex.message, "error"); }
    };
  }

  if (token) showApp();
})();