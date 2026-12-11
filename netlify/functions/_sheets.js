// Appends rows to a Google Sheet via a Google Apps Script Web App bound to
// that sheet. This avoids needing a Google Cloud project, service account,
// or API key at all (Cloud projects created on a free trial commonly block
// service-account key creation by an org policy — Apps Script sidesteps
// that entirely, since it runs as the sheet's own owner).
//
// Setup (done once, in the Google Sheet itself):
//   1. Open the Sheet -> Extensions -> Apps Script.
//   2. Paste the doPost() script Claude provided, with a secret string.
//   3. Deploy -> New deployment -> type "Web app" -> Execute as: Me,
//      Who has access: Anyone -> Deploy. Copy the resulting /exec URL.
//
// Requires these Netlify environment variables:
//   APPS_SCRIPT_URL     - the Web App's /exec URL
//   APPS_SCRIPT_SECRET  - the same secret string used in the Apps Script code
//
// The Apps Script should answer with {"ok": true, "row": <row number>} -
// result-leads.js turns that row into the lead number shown in Telegram
// ("Лід №42"). An older script that only answers {"ok": true} still works,
// the Telegram message just comes without a number.
//
// upsertRow() needs the December 2026 version of the Apps Script (it reads
// "key" and "header"): it finds the row whose first cell equals key and
// overwrites it, or appends a new row; if the tab does not exist yet it is
// created with the header row. appendRow() keeps working with both versions.

async function post(body) {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url) throw new Error("Missing APPS_SCRIPT_URL env var");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Apps Script web apps often 302-redirect a POST to a script.googleusercontent.com
    // URL; fetch follows redirects by default, so this "just works".
    body: JSON.stringify({ ...body, secret }),
    redirect: "follow",
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    data = { raw: text.slice(0, 300) };
  }

  if (!res.ok || data.ok === false) {
    throw new Error("Apps Script request failed: " + JSON.stringify(data));
  }
  return data;
}

async function appendRow(tabName, values) {
  return post({ sheet: tabName, values });
}

async function upsertRow(tabName, key, values, header) {
  return post({ sheet: tabName, key, values, header });
}

module.exports = { appendRow, upsertRow };
