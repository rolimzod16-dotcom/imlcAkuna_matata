const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { db } = require("./db");

const QUESTION_DIR = path.join(__dirname, "questions");
const banks = {};

function loadBanks() {
  for (const lang of ["en", "ru", "zh", "de"]) {
    const file = path.join(QUESTION_DIR, `${lang}.json`);
    if (fs.existsSync(file)) {
      banks[lang] = JSON.parse(fs.readFileSync(file, "utf8"));
    }
  }
}

loadBanks();

db.exec(`
  CREATE TABLE IF NOT EXISTS placement_sessions (
    id TEXT PRIMARY KEY,
    language TEXT NOT NULL,
    question_ids TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
  );
`);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickQuestions(language, min = 40, max = 60) {
  const bank = banks[language];
  if (!bank || bank.length < min) {
    throw new Error(`Question bank unavailable for ${language}`);
  }
  const count = min + Math.floor(Math.random() * (max - min + 1));
  const byType = {};
  for (const q of bank) {
    if (!byType[q.type]) byType[q.type] = [];
    byType[q.type].push(q);
  }
  const types = Object.keys(byType);
  const perType = Math.floor(count / types.length);
  let selected = [];
  for (const type of types) {
    const pool = shuffle(byType[type]);
    selected = selected.concat(pool.slice(0, perType));
  }
  const remaining = count - selected.length;
  if (remaining > 0) {
    const ids = new Set(selected.map((q) => q.id));
    const extra = shuffle(bank.filter((q) => !ids.has(q.id))).slice(0, remaining);
    selected = selected.concat(extra);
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

function createSession(language) {
  const questions = pickQuestions(language);
  const sessionId = crypto.randomUUID();
  const expires = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const answerKey = {};
  const clientQuestions = questions.map((q) => {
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
  db.prepare(
    `INSERT INTO placement_sessions (id, language, question_ids, expires_at) VALUES (?, ?, ?, ?)`
  ).run(
    sessionId,
    language,
    JSON.stringify({ ids: questions.map((q) => q.id), answerKey }),
    expires
  );
  return {
    sessionId,
    language,
    total: clientQuestions.length,
    timeLimitMinutes: 45,
    questions: clientQuestions
  };
}

function getSession(sessionId) {
  return db.prepare("SELECT * FROM placement_sessions WHERE id = ?").get(sessionId);
}

function deleteSession(sessionId) {
  db.prepare("DELETE FROM placement_sessions WHERE id = ?").run(sessionId);
}

function scoreFromPercent(percent) {
  if (percent <= 20) return "A1";
  if (percent <= 40) return "A2";
  if (percent <= 60) return "B1";
  if (percent <= 80) return "B2";
  return "C1";
}

const TYPE_LABELS = {
  en: {
    grammar: "Grammar",
    vocabulary: "Vocabulary",
    reading: "Reading comprehension",
    completion: "Sentence completion",
    usage: "Language usage"
  },
  ru: {
    grammar: "Грамматика",
    vocabulary: "Лексика",
    reading: "Понимание текста",
    completion: "Завершение предложений",
    usage: "Употребление языка"
  },
  zh: {
    grammar: "语法",
    vocabulary: "词汇",
    reading: "阅读理解",
    completion: "完成句子",
    usage: "语言运用"
  },
  de: {
    grammar: "Grammatik",
    vocabulary: "Wortschatz",
    reading: "Leseverständnis",
    completion: "Satzergänzung",
    usage: "Sprachgebrauch"
  }
};

function scoreSession(sessionId, answers, examInterest) {
  const session = getSession(sessionId);
  if (!session) throw new Error("Session not found");
  if (new Date(session.expires_at) < new Date()) {
    deleteSession(sessionId);
    throw new Error("Session expired");
  }

  const bank = banks[session.language];
  const sessionData = JSON.parse(session.question_ids);
  const ids = sessionData.ids || sessionData;
  const answerKey = sessionData.answerKey || {};
  const questions = (Array.isArray(ids) ? ids : []).map((id) => bank.find((q) => q.id === id)).filter(Boolean);

  const typeScores = {};
  let correct = 0;
  const answerLog = [];

  for (const q of questions) {
    const userAnswer = answers[q.id];
    const expected = answerKey[q.id] != null ? answerKey[q.id] : q.correct;
    const isCorrect = Number(userAnswer) === expected;
    if (isCorrect) correct++;
    if (!typeScores[q.type]) typeScores[q.type] = { correct: 0, total: 0 };
    typeScores[q.type].total++;
    if (isCorrect) typeScores[q.type].correct++;
    answerLog.push({ id: q.id, type: q.type, level: q.level, userAnswer, correct: expected, isCorrect });
  }

  const total = questions.length;
  const scorePercent = Math.round((correct / total) * 1000) / 10;
  const level = scoreFromPercent(scorePercent);
  const labels = TYPE_LABELS[session.language] || TYPE_LABELS.en;

  const strengths = [];
  const weaknesses = [];
  for (const [type, data] of Object.entries(typeScores)) {
    const pct = Math.round((data.correct / data.total) * 100);
    const label = labels[type] || type;
    if (pct >= 70) strengths.push(`${label} (${pct}%)`);
    else if (pct < 50) weaknesses.push(`${label} (${pct}%)`);
  }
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

  const langNames = { en: "English", ru: "Russian", zh: "Chinese", de: "German" };
  const langName = langNames[session.language] || session.language;
  const recommended = [];

  recommended.push({
    type: "group",
    name: `${langName} — Group Course`,
    price: "300 TJS/month",
    schedule: "3 lessons per week"
  });
  recommended.push({
    type: "individual",
    name: `${langName} — Individual Course`,
    price: "600 TJS/month",
    schedule: "3 lessons per week"
  });

  if (session.language === "en" && examInterest) {
    recommended.push({
      type: "ielts",
      name: "IELTS Preparation",
      price: "1000 TJS/month",
      schedule: "3 lessons per week"
    });
    recommended.push({
      type: "toefl",
      name: "TOEFL Preparation",
      price: "1000 TJS/month",
      schedule: "3 lessons per week"
    });
  }

  deleteSession(sessionId);

  return {
    language: session.language,
    score_percent: scorePercent,
    level,
    correct_count: correct,
    total_questions: total,
    strengths,
    weaknesses,
    recommended_courses: recommended,
    type_scores: typeScores,
    answers: answerLog
  };
}

module.exports = { createSession, scoreSession, banks };