const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "data");
const CMS_FILE = path.join(DATA_DIR, "cms.json");
const REQUESTS_FILE = path.join(DATA_DIR, "requests.json");
const QUESTIONS_DIR = path.join(__dirname, "questions");

function uid() {
  return crypto.randomUUID();
}

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

const defaultCMS = () => ({
  settings: {
    centerName: { ru: "Международный центр современных языков", tj: "Маркази байналмилалии забонҳои муосир", en: "International Modern Language Center" },
    phone: "+992 50 189 0152",
    whatsapp: "+992501890152",
    email: "info@imlc.tj",
    address: { ru: "ул. Дружбы народов 47, 4 этаж, 25 кабинет, ТЦ Ашан, Душанбе, Таджикистан", tj: "кӯчаи Дӯстии халқҳо 47, ошёнаи 4, кабинаи 25, ТЦ Ашан, Душанбе, Тоҷикистон", en: "47 Friendship of Peoples St, 4th floor, office 25, Auchan TC, Dushanbe, Tajikistan" },
    social: { whatsapp: "https://wa.me/992501890152", telegram: "https://t.me/imlc_dushanbe", facebook: "", instagram: "" }
  },
  seo: {
    index: { title: { ru: "IMLC — Языковой центр в Душанбе", tj: "IMLC — Маркази забонӣ дар Душанбе", en: "IMLC — Language Center in Dushanbe" }, description: { ru: "Ведущая языковая школа в Душанбе", tj: "Мактаби пешбари забонӣ дар Душанбе", en: "Leading language school in Dushanbe" }, keywords: { ru: "языковой центр, IELTS, Душанбе", tj: "маркази забонӣ, IELTS, Душанбе", en: "language center, IELTS, Dushanbe" } },
    courses: { title: { ru: "Курсы — IMLC", tj: "Курсҳо — IMLC", en: "Courses — IMLC" }, description: { ru: "Курсы английского, русского, китайского, немецкого", tj: "Курсҳои англисӣ, русӣ, хитоӣ, олмонӣ", en: "English, Russian, Chinese, German courses" }, keywords: { ru: "курсы языков", tj: "курсҳои забон", en: "language courses" } },
    teachers: { title: { ru: "Преподаватели — IMLC", tj: "Муаллимон — IMLC", en: "Teachers — IMLC" }, description: { ru: "Профессиональные преподаватели IMLC", tj: "Муаллимони касбии IMLC", en: "Professional IMLC teachers" }, keywords: { ru: "преподаватели", tj: "муаллимон", en: "teachers" } },
    contact: { title: { ru: "Контакты — IMLC", tj: "Тамос — IMLC", en: "Contact — IMLC" }, description: { ru: "Свяжитесь с IMLC", tj: "Бо IMLC тамос гиред", en: "Contact IMLC" }, keywords: { ru: "контакты", tj: "тамос", en: "contact" } }
  },
  pricing: { group: 300, individual: 600, ielts: 1000, toefl: 1000, currency: "TJS", schedule: "3 lessons per week" },
  stats: { totalStudents: 8500, activeStudents: 2400, teachers: 40, partners: 120, ieltsPass: "94%" },
  courses: [
    { id: uid(), slug: "english", flag: "🇬🇧", image: "", groupPrice: 300, individualPrice: 600, schedule: "3×/week", active: true, i18n: { ru: { name: "Английский", desc: "От A1 до C2, IELTS и TOEFL" }, tj: { name: "Англисӣ", desc: "Аз A1 то C2, IELTS ва TOEFL" }, en: { name: "English", desc: "A1 to C2, IELTS and TOEFL" } } },
    { id: uid(), slug: "russian", flag: "🇷🇺", image: "", groupPrice: 300, individualPrice: 600, schedule: "3×/week", active: true, i18n: { ru: { name: "Русский", desc: "Общий и академический русский" }, tj: { name: "Русӣ", desc: "Забони умумӣ ва академик" }, en: { name: "Russian", desc: "General and academic Russian" } } },
    { id: uid(), slug: "chinese", flag: "🇨🇳", image: "", groupPrice: 300, individualPrice: 600, schedule: "3×/week", active: true, i18n: { ru: { name: "Китайский", desc: "HSK подготовка" }, tj: { name: "Хитоӣ", desc: "Омодагии HSK" }, en: { name: "Chinese", desc: "HSK preparation" } } },
    { id: uid(), slug: "german", flag: "🇩🇪", image: "", groupPrice: 300, individualPrice: 600, schedule: "3×/week", active: true, i18n: { ru: { name: "Немецкий", desc: "Goethe и TestDaF" }, tj: { name: "Олмонӣ", desc: "Goethe ва TestDaF" }, en: { name: "German", desc: "Goethe and TestDaF" } } }
  ],
  teachers: [
    { id: uid(), slug: "james", photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80", tags: ["English", "IELTS"], qualifications: "CELTA, IELTS Examiner", experience: "12 years", active: true, i18n: { ru: { name: "Джеймс Митчелл", role: "Руководитель английского / Экзаменатор IELTS", bio: "CELTA, 12 лет опыта, экзаменатор IELTS." }, tj: { name: "Ҷеймс Митчелл", role: "Сардори англисӣ / Муайянкунандаи IELTS", bio: "CELTA, 12 сол таҷриба." }, en: { name: "James Mitchell", role: "Head of English / IELTS Examiner", bio: "CELTA, 12 years experience." } } },
    { id: uid(), slug: "sarah", photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80", tags: ["Chinese", "HSK"], qualifications: "HSK Senior Examiner", experience: "10 years", active: true, i18n: { ru: { name: "Сара Чен", role: "Руководитель китайского / HSK", bio: "Носитель языка, HSK старший экзаменатор." }, tj: { name: "Сара Чен", role: "Сардори хитоӣ / HSK", bio: "Гӯйандаи забони аслӣ." }, en: { name: "Sarah Chen", role: "Head of Chinese / HSK", bio: "Native speaker, HSK senior examiner." } } },
    { id: uid(), slug: "elena", photo: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80", tags: ["Russian", "German"], qualifications: "TORFL, Goethe", experience: "15 years", active: true, i18n: { ru: { name: "Елена Петрова", role: "Русский и немецкий / TORFL", bio: "15 лет преподавания, сертификаты TORFL и Goethe." }, tj: { name: "Елена Петрова", role: "Русӣ ва олмонӣ", bio: "15 сол таҷриба." }, en: { name: "Elena Petrova", role: "Russian & German", bio: "15 years teaching experience." } } }
  ],
  testimonials: [
    { id: uid(), photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80", rating: 5, active: true, i18n: { ru: { quote: "Через три месяца в IMLC я получила IELTS Band 7,5.", name: "Фируза Ахмади", role: "Студентка IELTS" }, tj: { quote: "Тавассути се моҳ IELTS Band 7,5 гирифтам.", name: "Фируза Аҳмадӣ", role: "Хонандаи IELTS" }, en: { quote: "After three months I got IELTS Band 7.5.", name: "Firuza Ahmadi", role: "IELTS Student" } } },
    { id: uid(), photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80", rating: 5, active: true, i18n: { ru: { quote: "Дочь за год сдала HSK уровень 2.", name: "Камол Рахимов", role: "Родитель" }, tj: { quote: "Духтарам дар як сол HSK сатҳи 2.", name: "Камол Рахимов", role: "Волид" }, en: { quote: "My daughter passed HSK level 2 in one year.", name: "Kamol Rakhimov", role: "Parent" } } },
    { id: uid(), photo: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80", rating: 5, active: true, i18n: { ru: { quote: "IMLC помог получить стипендию в Южной Корее.", name: "Нодира Сафарова", role: "Стипендиат" }, tj: { quote: "IMLC ба стипендия дар Корея кӯмак кард.", name: "Нодира Сафарова", role: "Стипендиат" }, en: { quote: "IMLC helped me get a scholarship in Korea.", name: "Nodira Safarova", role: "Scholarship recipient" } } }
  ],
  partners: [
    { id: uid(), name: "University of Warsaw", logo: "", url: "https://www.uw.edu.pl", order: 0 },
    { id: uid(), name: "Seoul National University", logo: "", url: "https://www.snu.ac.kr", order: 1 },
    { id: uid(), name: "Goethe-Institut", logo: "", url: "https://www.goethe.de", order: 2 }
  ],
  media: [],
  translations: { ru: {}, tj: {}, en: {} },
  partnersSection: {
    label: { ru: "Партнёры", tj: "Шарикҳо", en: "Partners" },
    title: { ru: "Наши партнёры", tj: "Шарикони мо", en: "Our Partners" },
    desc: { ru: "Мы сотрудничаем с ведущими университетами и организациями по всему миру.", tj: "Мо бо донишгоҳҳои пешбар ва ташкилотҳои ҷаҳонӣ ҳамкорӣ мекунем.", en: "We partner with leading universities and organizations worldwide." }
  }
});

function getCMS() {
  const data = readJson(CMS_FILE, null);
  if (!data) {
    const fresh = defaultCMS();
    writeJson(CMS_FILE, fresh);
    return fresh;
  }
  return data;
}

function saveCMS(data) {
  data.updatedAt = new Date().toISOString();
  writeJson(CMS_FILE, data);
  syncLocales(data);
  return data;
}

function getCMSVersion() {
  const cms = getCMS();
  return cms.updatedAt || null;
}

function syncLocales(data) {
  try {
    const ruPath = path.join(__dirname, "..", "js", "locale-ru.js");
    const tjPath = path.join(__dirname, "..", "js", "locale-tj.js");
    const enPath = path.join(__dirname, "..", "js", "locale-en.js");
    if (data.translations?.ru && Object.keys(data.translations.ru).length) {
      patchLocale(ruPath, "IMLC_LOCALE_RU", data.translations.ru);
    }
    if (data.translations?.tj && Object.keys(data.translations.tj).length) {
      patchLocale(tjPath, "IMLC_LOCALE_TJ", data.translations.tj);
    }
    if (data.translations?.en && Object.keys(data.translations.en).length) {
      patchLocale(enPath, "IMLC_LOCALE_EN", data.translations.en);
    }
    const pageToMeta = {
      index: "index", courses: "courses", teachers: "teachers",
      contact: "contact", about: "about", exams: "exams", studyAbroad: "studyAbroad"
    };
    for (const [page, metaKey] of Object.entries(pageToMeta)) {
      const seo = data.seo?.[page];
      if (!seo) continue;
      for (const [lang, file, varName] of [
        ["ru", ruPath, "IMLC_LOCALE_RU"],
        ["tj", tjPath, "IMLC_LOCALE_TJ"],
        ["en", enPath, "IMLC_LOCALE_EN"]
      ]) {
        const loc = readLocale(file);
        let changed = false;
        if (seo.title?.[lang]) { loc[`meta.${metaKey}.title`] = seo.title[lang]; changed = true; }
        if (seo.description?.[lang]) { loc[`meta.${metaKey}.description`] = seo.description[lang]; changed = true; }
        if (seo.keywords?.[lang]) { loc[`meta.${metaKey}.keywords`] = seo.keywords[lang]; changed = true; }
        if (changed) writeLocale(file, varName, loc);
      }
    }
  } catch (e) {
    console.warn("Locale sync warning:", e.message);
  }
}

function readLocale(file) {
  const src = fs.readFileSync(file, "utf8");
  const m = src.match(/const\s+\w+\s*=\s*(\{[\s\S]*\});/);
  if (!m) return {};
  return eval("(" + m[1] + ")");
}

function writeLocale(file, varName, obj) {
  const lines = ["const " + varName + " = {"];
  for (const [k, v] of Object.entries(obj)) {
    const val = JSON.stringify(v);
    lines.push(`  "${k}": ${val},`);
  }
  lines.push("};", "", `if (typeof window !== "undefined") {`, `  window.${varName} = ${varName};`, `}`);
  fs.writeFileSync(file, lines.join("\n"), "utf8");
}

function patchLocale(file, varName, patches) {
  const obj = readLocale(file);
  Object.assign(obj, patches);
  writeLocale(file, varName, obj);
}

function getRequests() {
  return readJson(REQUESTS_FILE, { requests: [], nextId: 1 });
}

function saveRequests(data) {
  writeJson(REQUESTS_FILE, data);
}

function addRequest(type, payload) {
  const data = getRequests();
  const id = data.nextId++;
  data.requests.unshift({
    id,
    type,
    status: "new",
    created_at: new Date().toISOString(),
    ...payload
  });
  saveRequests(data);
  return id;
}

function getQuestions(lang) {
  const file = path.join(QUESTIONS_DIR, `${lang}.json`);
  return readJson(file, []);
}

function saveQuestions(lang, questions) {
  if (!fs.existsSync(QUESTIONS_DIR)) fs.mkdirSync(QUESTIONS_DIR, { recursive: true });
  writeJson(path.join(QUESTIONS_DIR, lang + ".json"), questions);
  regenerateBanks();
}

function regenerateBanks() {
  const banks = {};
  for (const lang of ["en", "ru", "zh", "de"]) {
    banks[lang] = getQuestions(lang);
  }
  const out = path.join(__dirname, "..", "js", "placement-banks.js");
  fs.writeFileSync(out, "window.IMLC_PLACEMENT_BANKS=" + JSON.stringify(banks) + ";", "utf8");
}

function getDashboardStats() {
  const cms = getCMS();
  const reqs = getRequests();
  const placement = readJson(path.join(DATA_DIR, "placement.json"), { results: [] });
  const placementLocal = reqs.requests.filter((r) => r.type === "placement").length;
  const placementServer = placement.results?.length || 0;
  return {
    totalStudents: cms.stats.totalStudents,
    activeStudents: cms.stats.activeStudents,
    newRegistrations: reqs.requests.filter((r) => r.type === "register" && r.status === "new").length,
    placementTests: placementServer + placementLocal,
    contactRequests: reqs.requests.filter((r) => r.type === "contact").length,
    trialRequests: reqs.requests.filter((r) => r.type === "trial").length,
    totalRequests: reqs.requests.length,
    teachers: cms.teachers.filter((t) => t.active).length,
    courses: cms.courses.filter((c) => c.active).length,
    partners: cms.partners.length
  };
}

module.exports = {
  getCMS, saveCMS, getCMSVersion, getRequests, saveRequests, addRequest,
  getQuestions, saveQuestions, regenerateBanks, getDashboardStats, uid, DATA_DIR
};