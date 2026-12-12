// Records every person who takes the new EIDOS test, one row per person in
// the "Відповіді" tab of the same Google Sheet (see _sheets.js), and sends
// Lina a Telegram message when someone finishes or drops out.
//
// The page (test.html) calls this:
//   - when the person types their name (status "почав"),
//   - a moment after each answer (status "відповів на N з 28"),
//   - when the tab is closed before the end (status "зупинився, ..."),
//   - at the end (status "завершив", final: true).
// Telegram gets a message at the end, and also when someone closes the test before the end ("не пройшов").
// Every call carries the same random id, so the Apps Script updates that
// person's row instead of adding a new one.
//
// Uses the env vars that are already set for the site:
//   APPS_SCRIPT_URL, APPS_SCRIPT_SECRET (sheet), TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (Telegram).
// A failed sheet write or Telegram message is only logged, the visitor never waits on it.
const { upsertRow } = require("./_sheets");

const ROLE_NAMES = {
  architect: "Архітектор", craft: "Ремісник", friend: "Друг", guide: "Провідник",
  method: "Методолог", provoker: "Провокатор", scout: "Розвідник",
};
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "" };
  let data;
  try {
    data = JSON.parse(event.body || "{}");
  } catch (e) {
    return { statusCode: 400, body: "" };
  }

  const id = str(data.id, 64);
  const name = str(data.name, 60);
  if (!id || !name) return { statusCode: 400, body: "" };

  const status = str(data.status, 60);
  const final = data.final === true;
  const dom = ROLE_NAMES[data.dom] ? data.dom : "";
  const sec = ROLE_NAMES[data.sec] && data.sec !== dom ? data.sec : "";
  const ranking = Array.isArray(data.ranking) ? data.ranking.filter((r) => ROLE_NAMES[r]).slice(0, 7) : [];
  const percents = data.percents && typeof data.percents === "object" ? data.percents : {};
  const answers = Array.isArray(data.answers) ? data.answers.slice(0, 40).map((a) => str(a, 40)) : [];
  const cols = Array.isArray(data.cols) ? data.cols.slice(0, 40).map((c) => str(c, 60)) : [];

  const pct = (r) => (Number.isFinite(Number(percents[r])) ? Math.round(Number(percents[r])) : "");
  const allRoles = ranking.map((r) => `${ROLE_NAMES[r]} ${pct(r)}%`).join(", ");
  const when = new Date().toLocaleString("uk-UA", { timeZone: "Europe/Kyiv" });
  const values = [id, when, name, status, dom ? ROLE_NAMES[dom] : "", sec ? ROLE_NAMES[sec] : "", allRoles, ...answers];
  const header = ["ID", "Дата і час", "Ім'я", "Статус", "Домінантна", "Доповнююча", "Усі ролі", ...cols];

  // The Apps Script answers with the row it wrote; row 1 is the header, so row N is person number N-1.
  let row = 0;
  try {
    const res = await upsertRow("Відповіді", id, values, header);
    row = Number(res && res.row) || 0;
  } catch (e) {
    console.error("EIDOS quiz-progress sheet write failed:", e.message);
  }

  // Telegram: one message when the person finishes, and one when they close the test before the end.
  const done = final && dom && sec;
  const dropped = !final && status.startsWith("зупинився");
  if (done || dropped) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) {
      console.error("EIDOS quiz-progress: missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID");
    } else {
      const origin = process.env.URL || "https://linatuman.com";
      const page = done ? `${origin}/index.html?result=${dom}-${sec}&rank=${ranking.join(",")}` : "";
      const text = [
        row > 1 ? `EIDOS №${row - 1}` : "EIDOS",
        `Ім'я: ${name}`,
        `Результат: ${done ? `${ROLE_NAMES[dom]} + ${ROLE_NAMES[sec]}` : "не пройшов"}`,
        done ? `Сторінка результату: ${page}` : null,
      ].filter(Boolean).join("\n");
      try {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) console.error("EIDOS quiz-progress Telegram failed:", res.status, JSON.stringify(json).slice(0, 300));
      } catch (e) {
        console.error("EIDOS quiz-progress Telegram failed:", e.message);
      }
    }
  }

  return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: true }) };
};
