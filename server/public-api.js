const express = require("express");
const { getCMS, getCMSVersion, addRequest } = require("./cms-store");
const { insertResult } = require("./db");
const { notifyLead } = require("./telegram");

const router = express.Router();

router.get("/version", (req, res) => {
  res.json({ updatedAt: getCMSVersion() });
});

router.get("/content", (req, res) => {
  const cms = getCMS();
  res.json({
    updatedAt: cms.updatedAt || null,
    settings: cms.settings,
    seo: cms.seo,
    pricing: cms.pricing,
    stats: cms.stats,
    courses: cms.courses.filter((c) => c.active),
    teachers: cms.teachers.filter((t) => t.active),
    testimonials: cms.testimonials.filter((t) => t.active),
    partners: [...cms.partners].sort((a, b) => a.order - b.order),
    partnersSection: cms.partnersSection,
    translations: cms.translations
  });
});

function dispatchTelegram(type, data, context) {
  const created_at = new Date().toISOString();
  notifyLead({ type, ...data, created_at }).catch((err) => {
    console.error(`[Telegram] Notification failed (${context}):`, err.message);
  });
}

router.post("/request", (req, res) => {
  try {
    const { type, ...data } = req.body;
    const allowed = ["trial", "contact", "register", "placement"];
    if (!allowed.includes(type)) return res.status(400).json({ error: "Invalid request type" });
    const id = addRequest(type, data);
    dispatchTelegram(type, data, `request#${id}`);
    res.json({ success: true, id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/placement-result", (req, res) => {
  try {
    const b = req.body;
    if (!b.language || !b.full_name || !b.phone) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    insertResult({
      language: b.language,
      full_name: String(b.full_name).trim(),
      phone: String(b.phone).trim(),
      whatsapp: String(b.whatsapp || b.phone).trim(),
      score_percent: Number(b.score_percent),
      level: b.level,
      correct_count: Number(b.correct_count),
      total_questions: Number(b.total_questions),
      time_spent_seconds: Number(b.time_spent_seconds) || 0,
      strengths: JSON.stringify(b.strengths || []),
      weaknesses: JSON.stringify(b.weaknesses || []),
      recommended_courses: JSON.stringify(b.recommended_courses || []),
      type_scores: JSON.stringify(b.type_scores || {}),
      answers: JSON.stringify(b.answers || [])
    });
    addRequest("placement", {
      full_name: b.full_name,
      phone: b.phone,
      whatsapp: b.whatsapp,
      language: b.language,
      score_percent: b.score_percent,
      level: b.level
    });
    dispatchTelegram("placement", {
      full_name: b.full_name,
      phone: b.phone,
      whatsapp: b.whatsapp,
      language: b.language,
      score_percent: b.score_percent,
      level: b.level
    }, "placement-result");
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;