/**
 * Christmas Puzzle Hub: shared scoreboard.
 * Paste this whole file into Extensions > Apps Script of a new Google Sheet,
 * then Deploy > New deployment > Web app, "Execute as: Me", "Who has access: Anyone".
 * Each finished puzzle adds a row to the "Scores" tab.
 * Only the FIRST result per player per puzzle counts, so replays can't pad scores.
 * To fix a score by hand, edit the Points cell. To reset after a dry run, delete the rows below the header.
 */
const SHEET_NAME = "Scores";
const HEADERS = ["Time", "Name", "Game", "Points", "Solved", "Detail", "Seconds", "Device"];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clip_(v, n) { return String(v == null ? "" : v).replace(/[\r\n\t]/g, " ").slice(0, n); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const name = clip_(d.name, 24).trim();
    const game = clip_(d.game, 40).trim();
    const points = Math.max(0, Math.min(100, Math.round(Number(d.points) || 0)));
    if (!name || !game) return json_({ ok: false, error: "missing name or game" });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      // Stop a value starting with = + - @ from being read as a formula.
      const safe = s => /^[=+\-@]/.test(s) ? "'" + s : s;
      sheet_().appendRow([new Date(), safe(name), safe(game), points, !!d.solved, safe(clip_(d.detail, 60)), Math.round(Number(d.seconds) || 0), clip_(d.device, 20)]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const players = {};
  const seen = {};
  rows.forEach(r => {
    const name = String(r[1]).replace(/^'/, "").trim();
    const game = String(r[2]).replace(/^'/, "").trim();
    if (!name || !game) return;
    const key = name.toLowerCase();
    const p = players[key] || (players[key] = { name: name, total: 0, games: {} });
    if (seen[key + "|" + game]) return;   // first result counts
    seen[key + "|" + game] = true;
    const pts = Number(r[3]) || 0;
    p.games[game] = pts;
    p.total += pts;
  });
  return json_({ ok: true, players: Object.keys(players).map(k => players[k]) });
}
