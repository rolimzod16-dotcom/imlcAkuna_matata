const express = require("express");
const path = require("path");
const { login, changePassword, requireAdmin } = require("./auth");
const {
  getCMS, saveCMS, getRequests, saveRequests, addRequest,
  getQuestions, saveQuestions, getDashboardStats, uid
} = require("./cms-store");
const { insertResult, getResults, getResultById } = require("./db");
const { parseMultipart, saveUpload, deleteUpload, listUploads } = require("./uploads");
const { sendTestNotification, isConfigured, getConfig } = require("./telegram");

const router = express.Router();

router.post("/auth/login", (req, res) => {
  const { username, password } = req.body;
  const result = login(username, password);
  if (!result) return res.status(401).json({ error: "Invalid username or password" });
  res.json({ success: true, ...result });
});

router.post("/auth/change-password", requireAdmin, (req, res) => {
  try {
    changePassword(req.body.currentPassword, req.body.newPassword);
    res.json({ success: true, message: "Password updated" });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/dashboard", requireAdmin, (req, res) => {
  res.json(getDashboardStats());
});

router.post("/telegram/test", requireAdmin, async (req, res) => {
  try {
    const result = await sendTestNotification();
    res.json(result);
  } catch (e) {
    console.error("[Telegram] Test endpoint failed:", e.message);
    res.status(500).json({ error: e.message });
  }
});

router.get("/telegram/status", requireAdmin, (req, res) => {
  const { chatIds } = getConfig();
  res.json({ configured: isConfigured(), chatCount: chatIds.length });
});

router.get("/cms", requireAdmin, (req, res) => res.json(getCMS()));

router.put("/cms", requireAdmin, (req, res) => {
  try {
    res.json({ success: true, data: saveCMS(req.body) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/requests", requireAdmin, (req, res) => {
  let data = getRequests().requests;
  if (req.query.type) data = data.filter((r) => r.type === req.query.type);
  if (req.query.q) {
    const q = req.query.q.toLowerCase();
    data = data.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }
  if (req.query.status) data = data.filter((r) => r.status === req.query.status);
  res.json(data);
});

router.patch("/requests/:id", requireAdmin, (req, res) => {
  const data = getRequests();
  const item = data.requests.find((r) => r.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Not found" });
  Object.assign(item, req.body);
  saveRequests(data);
  res.json(item);
});

router.delete("/requests/:id", requireAdmin, (req, res) => {
  const data = getRequests();
  data.requests = data.requests.filter((r) => r.id !== Number(req.params.id));
  saveRequests(data);
  res.json({ success: true });
});

// Courses CRUD
router.post("/courses", requireAdmin, (req, res) => {
  const cms = getCMS();
  const course = { id: uid(), active: true, ...req.body };
  cms.courses.push(course);
  saveCMS(cms);
  res.json(course);
});

router.put("/courses/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const idx = cms.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  cms.courses[idx] = { ...cms.courses[idx], ...req.body };
  saveCMS(cms);
  res.json(cms.courses[idx]);
});

router.delete("/courses/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.courses = cms.courses.filter((c) => c.id !== req.params.id);
  saveCMS(cms);
  res.json({ success: true });
});

// Teachers CRUD
router.post("/teachers", requireAdmin, (req, res) => {
  const cms = getCMS();
  const teacher = { id: uid(), active: true, ...req.body };
  cms.teachers.push(teacher);
  saveCMS(cms);
  res.json(teacher);
});

router.put("/teachers/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const idx = cms.teachers.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  cms.teachers[idx] = { ...cms.teachers[idx], ...req.body };
  saveCMS(cms);
  res.json(cms.teachers[idx]);
});

router.delete("/teachers/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.teachers = cms.teachers.filter((t) => t.id !== req.params.id);
  saveCMS(cms);
  res.json({ success: true });
});

// Testimonials CRUD
router.post("/testimonials", requireAdmin, (req, res) => {
  const cms = getCMS();
  const item = { id: uid(), active: true, rating: 5, ...req.body };
  cms.testimonials.push(item);
  saveCMS(cms);
  res.json(item);
});

router.put("/testimonials/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const idx = cms.testimonials.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  cms.testimonials[idx] = { ...cms.testimonials[idx], ...req.body };
  saveCMS(cms);
  res.json(cms.testimonials[idx]);
});

router.delete("/testimonials/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.testimonials = cms.testimonials.filter((t) => t.id !== req.params.id);
  saveCMS(cms);
  res.json({ success: true });
});

// Partners CRUD + reorder
router.post("/partners", requireAdmin, (req, res) => {
  const cms = getCMS();
  const item = { id: uid(), order: cms.partners.length, logo: "", ...req.body };
  cms.partners.push(item);
  saveCMS(cms);
  res.json(item);
});

router.put("/partners/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const idx = cms.partners.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  cms.partners[idx] = { ...cms.partners[idx], ...req.body };
  saveCMS(cms);
  res.json(cms.partners[idx]);
});

router.post("/partners/reorder", requireAdmin, (req, res) => {
  const cms = getCMS();
  const order = req.body.order || [];
  order.forEach((id, i) => {
    const p = cms.partners.find((x) => x.id === id);
    if (p) p.order = i;
  });
  cms.partners.sort((a, b) => a.order - b.order);
  saveCMS(cms);
  res.json(cms.partners);
});

router.delete("/partners/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const item = cms.partners.find((p) => p.id === req.params.id);
  if (item?.logo) deleteUpload(item.logo);
  cms.partners = cms.partners.filter((p) => p.id !== req.params.id);
  saveCMS(cms);
  res.json({ success: true });
});

// Placement questions
router.get("/questions/:lang", requireAdmin, (req, res) => {
  res.json(getQuestions(req.params.lang));
});

router.post("/questions/:lang", requireAdmin, (req, res) => {
  const questions = getQuestions(req.params.lang);
  const q = { id: `${req.params.lang}-${Date.now()}`, ...req.body };
  questions.push(q);
  saveQuestions(req.params.lang, questions);
  res.json(q);
});

router.put("/questions/:lang/:qid", requireAdmin, (req, res) => {
  const questions = getQuestions(req.params.lang);
  const idx = questions.findIndex((q) => q.id === req.params.qid);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  questions[idx] = { ...questions[idx], ...req.body };
  saveQuestions(req.params.lang, questions);
  res.json(questions[idx]);
});

router.delete("/questions/:lang/:qid", requireAdmin, (req, res) => {
  let questions = getQuestions(req.params.lang);
  questions = questions.filter((q) => q.id !== req.params.qid);
  saveQuestions(req.params.lang, questions);
  res.json({ success: true });
});

// Placement results (existing db)
router.get("/placement-results", requireAdmin, (req, res) => {
  const rows = getResults({
    language: req.query.language,
    level: req.query.level,
    minScore: req.query.minScore,
    maxScore: req.query.maxScore,
    limit: req.query.limit || 500
  });
  res.json(rows.map((r) => ({
    ...r,
    strengths: tryParse(r.strengths),
    weaknesses: tryParse(r.weaknesses),
    recommended_courses: tryParse(r.recommended_courses),
    type_scores: tryParse(r.type_scores),
    answers: tryParse(r.answers)
  })));
});

router.get("/placement-results/:id", requireAdmin, (req, res) => {
  const row = getResultById(req.params.id);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json({ ...row, strengths: tryParse(row.strengths), weaknesses: tryParse(row.weaknesses) });
});

router.get("/placement-export", requireAdmin, (req, res) => {
  const rows = getResults({ limit: 5000, ...req.query });
  const headers = ["id","created_at","language","full_name","phone","whatsapp","score_percent","level"];
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => `"${String(r[h]??"").replace(/"/g,'""')}"`).join(","))].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="placement-results.csv"');
  res.send("\uFEFF" + csv);
});

function tryParse(v) {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
}

// Settings, SEO, translations shortcuts
router.put("/settings", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.settings = { ...cms.settings, ...req.body };
  saveCMS(cms);
  res.json(cms.settings);
});

router.put("/seo", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.seo = { ...cms.seo, ...req.body };
  saveCMS(cms);
  res.json(cms.seo);
});

router.put("/translations", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.translations = { ...cms.translations, ...req.body };
  saveCMS(cms);
  res.json(cms.translations);
});

router.put("/pricing", requireAdmin, (req, res) => {
  const cms = getCMS();
  cms.pricing = { ...cms.pricing, ...req.body };
  saveCMS(cms);
  res.json(cms.pricing);
});

// Media upload
router.post("/upload", requireAdmin, async (req, res) => {
  try {
    const { fields, file } = await parseMultipart(req);
    if (!file) return res.status(400).json({ error: "No file uploaded" });
    const url = saveUpload(file, fields.folder || "");
    const cms = getCMS();
    cms.media.unshift({ id: uid(), url, name: file.filename, folder: fields.folder || "", created_at: new Date().toISOString() });
    saveCMS(cms);
    res.json({ success: true, url });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/media", requireAdmin, (req, res) => {
  const cms = getCMS();
  const files = listUploads();
  res.json({ library: cms.media, files });
});

router.delete("/media/:id", requireAdmin, (req, res) => {
  const cms = getCMS();
  const item = cms.media.find((m) => m.id === req.params.id);
  if (item) deleteUpload(item.url);
  cms.media = cms.media.filter((m) => m.id !== req.params.id);
  saveCMS(cms);
  res.json({ success: true });
});

module.exports = router;