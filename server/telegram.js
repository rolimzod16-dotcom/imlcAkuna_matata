"use strict";

const TELEGRAM_API = "https://api.telegram.org";

const TYPE_LABELS = {
  trial: "Trial Lesson Request",
  contact: "Contact Form",
  register: "Course Registration",
  placement: "Placement Test"
};

function getConfig() {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatIds = (process.env.TELEGRAM_CHAT_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return { token, chatIds };
}

function isConfigured() {
  const { token, chatIds } = getConfig();
  return Boolean(token && chatIds.length);
}

function dash(value) {
  if (value == null || value === "") return "—";
  return String(value).trim();
}

function formatSubmissionDate(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toLocaleString("ru-RU", { timeZone: "Asia/Dushanbe" });
  return d.toLocaleString("ru-RU", {
    timeZone: "Asia/Dushanbe",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function resolveCourse(type, data) {
  if (data.course) return dash(data.course);
  if (type === "placement") {
    const parts = [TYPE_LABELS.placement];
    if (data.level) parts.push(`Level ${data.level}`);
    if (data.score_percent != null) parts.push(`${data.score_percent}%`);
    return parts.join(" — ");
  }
  return TYPE_LABELS[type] || "—";
}

function resolveLanguage(type, data) {
  if (data.language) return dash(data.language);
  if (data.level) return dash(data.level);
  return "—";
}

function formatLeadMessage(lead) {
  const type = lead.type || "contact";
  const name = dash(lead.full_name || lead.name);
  const phone = dash(lead.phone);
  const whatsapp = dash(lead.whatsapp || lead.phone);
  const course = resolveCourse(type, lead);
  const language = resolveLanguage(type, lead);
  const date = formatSubmissionDate(lead.created_at);

  return [
    "🚀 New Lead",
    `👤 Full Name: ${name}`,
    `📞 Phone: ${phone}`,
    `💬 WhatsApp: ${whatsapp}`,
    `📚 Course: ${course}`,
    `🌐 Language: ${language}`,
    `📅 Date: ${date}`,
    "🌍 Source: Website"
  ].join("\n");
}

async function sendToChat(token, chatId, text) {
  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text })
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) {
    const err = body.description || `HTTP ${res.status}`;
    throw new Error(`chat ${chatId}: ${err}`);
  }
  return body;
}

async function notifyLead(lead) {
  const { token, chatIds } = getConfig();
  if (!token || !chatIds.length) {
    console.warn("[Telegram] Skipped — TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_IDS not configured");
    return { sent: false, reason: "not_configured" };
  }

  const text = formatLeadMessage(lead);
  const results = await Promise.allSettled(
    chatIds.map((chatId) => sendToChat(token, chatId, text))
  );

  const failures = results.filter((r) => r.status === "rejected");
  if (failures.length) {
    failures.forEach((f) => console.error("[Telegram] Send failed:", f.reason?.message || f.reason));
  }

  const sent = results.filter((r) => r.status === "fulfilled").length;
  if (sent === 0) {
    throw new Error(`All ${chatIds.length} Telegram deliveries failed`);
  }

  console.log(`[Telegram] Lead notification sent (${sent}/${chatIds.length} chats), type=${lead.type}`);
  return { sent: true, delivered: sent, total: chatIds.length };
}

async function sendTestNotification() {
  const { token, chatIds } = getConfig();
  if (!token || !chatIds.length) {
    throw new Error("TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_IDS must be set in environment variables");
  }

  const text = [
    "🚀 New Lead",
    "👤 Full Name: Test User",
    "📞 Phone: +992 90 000 0000",
    "💬 WhatsApp: +992 90 000 0000",
    "📚 Course: Telegram Integration Test",
    "🌐 Language: en",
    `📅 Date: ${formatSubmissionDate()}`,
    "🌍 Source: Website"
  ].join("\n");

  const results = await Promise.allSettled(
    chatIds.map((chatId) => sendToChat(token, chatId, text))
  );

  const delivered = results.filter((r) => r.status === "fulfilled").length;
  const errors = results
    .filter((r) => r.status === "rejected")
    .map((r) => r.reason?.message || String(r.reason));

  if (delivered === 0) {
    throw new Error(errors.join("; ") || "All test deliveries failed");
  }

  if (errors.length) {
    console.error("[Telegram] Test partial failure:", errors.join("; "));
  }

  return { success: true, delivered, total: chatIds.length, errors };
}

module.exports = {
  notifyLead,
  sendTestNotification,
  formatLeadMessage,
  isConfigured,
  getConfig
};