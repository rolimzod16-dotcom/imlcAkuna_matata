const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "data");
const dbFile = path.join(dataDir, "placement.json");

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

function readDb() {
  if (!fs.existsSync(dbFile)) {
    return { results: [], sessions: [], nextId: 1 };
  }
  try {
    return JSON.parse(fs.readFileSync(dbFile, "utf8"));
  } catch {
    return { results: [], sessions: [], nextId: 1 };
  }
}

function writeDb(data) {
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2), "utf8");
}

const db = {
  exec() {},
  prepare(sql) {
    return {
      run(...args) {
        if (sql.includes("INSERT INTO placement_results")) {
          const row = args[0] || {};
          const data = readDb();
          const id = data.nextId++;
          data.results.unshift({
            id,
            created_at: new Date().toISOString(),
            ...row
          });
          writeDb(data);
          return { lastInsertRowid: id };
        }
        if (sql.includes("INSERT INTO placement_sessions")) {
          const [id, language, questionIds, expires] = args;
          const data = readDb();
          data.sessions.push({
            id,
            language,
            question_ids: typeof questionIds === "string" ? questionIds : JSON.stringify(questionIds),
            expires_at: expires,
            created_at: new Date().toISOString()
          });
          writeDb(data);
          return {};
        }
        if (sql.includes("DELETE FROM placement_sessions")) {
          const [sessionId] = args;
          const data = readDb();
          data.sessions = data.sessions.filter((s) => s.id !== sessionId);
          writeDb(data);
          return {};
        }
      },
      get(...args) {
        if (sql.includes("placement_sessions")) {
          const [sessionId] = args;
          return readDb().sessions.find((s) => s.id === sessionId) || null;
        }
        if (sql.includes("placement_results WHERE id")) {
          const [id] = args;
          return readDb().results.find((r) => r.id === Number(id)) || null;
        }
        return null;
      },
      all(params) {
        if (sql.includes("placement_results")) {
          let rows = readDb().results;
          if (params.language) rows = rows.filter((r) => r.language === params.language);
          if (params.level) rows = rows.filter((r) => r.level === params.level);
          if (params.minScore != null) rows = rows.filter((r) => r.score_percent >= params.minScore);
          if (params.maxScore != null) rows = rows.filter((r) => r.score_percent <= params.maxScore);
          if (params.limit) rows = rows.slice(0, params.limit);
          return rows;
        }
        return [];
      }
    };
  }
};

function insertResult(row) {
  const data = readDb();
  const id = data.nextId++;
  data.results.unshift({
    id,
    created_at: new Date().toISOString(),
    ...row
  });
  writeDb(data);
  return { lastInsertRowid: id };
}

function getResults(filters = {}) {
  let rows = readDb().results;
  if (filters.language) rows = rows.filter((r) => r.language === filters.language);
  if (filters.level) rows = rows.filter((r) => r.level === filters.level);
  if (filters.minScore) rows = rows.filter((r) => r.score_percent >= Number(filters.minScore));
  if (filters.maxScore) rows = rows.filter((r) => r.score_percent <= Number(filters.maxScore));
  if (filters.limit) rows = rows.slice(0, Number(filters.limit));
  return rows;
}

function getResultById(id) {
  return readDb().results.find((r) => r.id === Number(id)) || null;
}

module.exports = { db, insertResult, getResults, getResultById };