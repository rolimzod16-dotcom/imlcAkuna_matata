const app = require("./app");
const { isConfigured } = require("./telegram");

const PORT = process.env.PORT || 3001;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`IMLC server listening on port ${PORT}`);
  console.log(`Admin panel http://localhost:${PORT}/admin`);
  console.log(`Login: admin / admin123`);
  console.log(`Telegram notifications: ${isConfigured() ? "enabled" : "disabled (set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_IDS)"}`);
});