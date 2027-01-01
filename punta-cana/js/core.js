/* The shared log and the scoring. No page code here, so it can be tested on its own.
   The Sheet script only hands back a name (24 characters), a game id (40) and points, so every action is one row:
     name = "pc~" + player,  game = one letter + 6-character time + "." + up to 32 characters.
   Every phone reads all the rows and works out the same teams, results and points from them. */
(function (root) {
  const PRE = "pc~", EPOCH = Date.UTC(2026, 11, 1);
  const b64e = s => { const u = new TextEncoder().encode(s); let b = ""; u.forEach(x => b += String.fromCharCode(x)); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const pid = name => (hash(name.toLowerCase()) % 1679616).toString(36).padStart(4, "0");
  function rng(seed) { let a = hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const cleanName = s => String(s).replace(/[\s'"<>]+/g, " ").trim().slice(0, 16).trim();
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  let last = 0;
  function stamp() { last = Math.max(last + 1, Math.floor((Date.now() - EPOCH) / 100)); return last.toString(36).padStart(6, "0"); }
  const row = (type, body, t) => { const g = type + (t || stamp()) + "." + body; if (g.length > 40) throw new Error("row too long: " + g); return g; };
  // Long text is cut into pieces. Returns { id, games }.
  function docRows(type, text) {
    const id = Math.floor(Math.random() * 1679616).toString(36).padStart(4, "0"), b = b64e(text), n = Math.ceil(b.length / 25) || 1;
    if (n > 35) return null;
    return { id, games: Array.from({ length: n }, (_, i) => row("D", id + type + i.toString(36) + n.toString(36) + b.slice(i * 25, i * 25 + 25))) };
  }

  const MISS = 3, PTS = [5, 3, 1];
  function dayIndex(cfg, now) {
    const local = (now ?? Date.now()) + (cfg.utcOffset - cfg.newDayHour) * 3600e3;
    return Math.floor((local - Date.parse(cfg.firstDay + "T00:00:00Z")) / 864e5);
  }
  const split3 = members => { // members sorted oldest to youngest: who holds which clue (0 = oldest era, 2 = newest)
    const s = members.length;
    if (s === 1) return [[0, 1, 2]];
    if (s === 2) return [[2], [0, 1]];
    return members.map((_, i) => [2 - Math.round(i * 2 / (s - 1))]);
  };
  function makeTeams(players, r) {
    const n = players.length, k = n <= 3 ? 1 : Math.max(2, Math.round(n / 3)), teams = Array.from({ length: k }, () => []);
    const sorted = shuffle(players, r).sort((a, b) => b.band - a.band);
    // Deal one "tier" at a time, oldest first, so every team gets a spread of ages.
    for (let i = 0; i < n; i += k) { const spots = shuffle([...teams.keys()], r).sort((a, b) => teams[a].length - teams[b].length); sorted.slice(i, i + k).forEach((p, j) => teams[spots[j]].push(p.id)); }
    return teams;
  }

  // Quick Draw timing, in seconds. Every phone follows this by itself from one shared start time.
  const QD = Object.assign({ lead: 25, read: 4, ask: 15, show: 5, board: 7 }, root.PC_QD), QLEN = QD.read + QD.ask + QD.show + QD.board;
  const qdEnd = s => s.stop != null ? s.stop : s.start + s.n * QLEN;
  // now and start are seconds since EPOCH on the shared clock.
  function qdPhase(s, now) {
    if (now >= qdEnd(s)) return { k: "end", i: s.n - 1, left: 0 };
    if (now < s.start) return { k: "lobby", i: 0, left: s.start - now };
    const i = Math.floor((now - s.start) / QLEN); let at = (now - s.start) - i * QLEN;
    for (const k of ["read", "ask", "show", "board"]) { if (at < QD[k]) return { k, i, at, left: QD[k] - at }; at -= QD[k]; }
  }
  const qdPoints = ds => Math.round(1000 * (1 - ds / 10 / QD.ask / 2));

  // rows: [{ name, game }], in any order. content: the unscrambled questions.
  function build(rows, content) {
    const seen = new Set(), ev = [];
    rows.forEach(({ name, game }) => {
      if (!name.toLowerCase().startsWith(PRE)) return;
      const m = /^([A-Z])([0-9a-z]{6})\.(.*)$/.exec(game); if (!m) return;
      const nm = name.slice(PRE.length), key = nm.toLowerCase() + "|" + game; if (!nm || seen.has(key)) return; seen.add(key);
      ev.push({ name: nm, id: pid(nm), type: m[1], t: parseInt(m[2], 36), ts: m[2], b: m[3] });
    });
    ev.sort((a, b) => a.t - b.t || (a.id + a.b < b.id + b.b ? -1 : 1));
    const resetAt = Math.max(0, ...ev.filter(e => e.type === "Z").map(e => e.t));
    const S = { players: [], byId: {}, resetAt, season: resetAt.toString(36), count: ev.length };
    const P = {};
    ev.forEach(e => {
      if (e.type === "J") { const p = P[e.id]; if (p && !p.gone) p.band = +e.b || p.band; else P[e.id] = { id: e.id, name: e.name, band: +e.b || 2, t: e.t }; }
      if (e.type === "X" && P[e.b]) P[e.b].gone = true;
    });
    S.players = Object.values(P).filter(p => !p.gone).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    S.players.forEach((p, i) => { p.rank = i; p.pts = { triple: 0, music: 0, swap: 0, quick: 0, likely: 0, trivia: 0, lies: 0, bets: 0, missions: 0 }; S.byId[p.id] = p; });
    // Teams, rounds and answers stay even if whoever tapped the button is removed later; personal plays don't.
    const SELF = "KEVQFGMRY", live = ev.filter(e => e.t >= resetAt && (S.byId[e.id] || !SELF.includes(e.type))), of = t => live.filter(e => e.type === t);
    const give = (id, g, n) => { if (S.byId[id]) S.byId[id].pts[g] += n; };

    const docs = {};
    of("D").forEach(e => { const id = e.b.slice(0, 4), d = docs[id] || (docs[id] = { id, by: e.id, type: e.b[4], t: e.t, n: parseInt(e.b[6], 36), c: [] }); if (d.by === e.id) d.c[parseInt(e.b[5], 36)] = e.b.slice(7); });
    const ready = Object.values(docs).filter(d => { let k = 0; d.c.forEach(() => k++); if (k !== d.n) return false; try { d.text = b64d(d.c.join("")); return true; } catch { return false; } }).sort((a, b) => a.t - b.t);

    // ---- teams
    const sets = {};
    ready.filter(d => d.type === "T").forEach(d => { sets[d.id] = { id: d.id, t: d.t, teams: d.text.split(".").map(x => x.match(/.{4}/g) || []) }; });
    of("K").forEach(e => { const [d, i] = e.b.split("-"), s = sets[d], k = parseInt(i, 36); if (!s || !s.teams[k]) return; s.teams = s.teams.map(t => t.filter(x => x !== e.id)); s.teams[k].push(e.id); });
    Object.values(sets).forEach(s => { s.teams = s.teams.map(t => t.filter(x => S.byId[x]).sort((a, b) => S.byId[b].band - S.byId[a].band || S.byId[a].rank - S.byId[b].rank)); });
    S.sets = sets; S.teams = Object.values(sets).sort((a, b) => a.t - b.t).pop() || null;

    // ---- Triple Take
    const rounds = {};
    of("N").forEach(e => { const [r, d] = e.b.split("-"), k = parseInt(r, 36); if (!rounds[k] && sets[d]) rounds[k] = { r: k, set: sets[d], t: e.t, play: sets[d].teams.map(() => Array.from({ length: 5 }, () => ({ wrong: [], done: false, pts: 0 }))) }; });
    of("P").forEach(e => { const [r, p, tm, ok, ...x] = e.b.split("-"), q = rounds[parseInt(r, 36)], c = q && q.play[parseInt(tm, 36)] && q.play[parseInt(tm, 36)][+p];
      if (!c || c.done) return;
      if (ok === "1") { c.done = true; c.won = true; c.by = e.id; c.pts = PTS[c.wrong.length]; }
      else { const w = x.join("-"); if (!c.wrong.includes(w)) c.wrong.push(w); if (c.wrong.length >= MISS) c.done = true; } });
    S.rounds = Object.values(rounds).sort((a, b) => a.r - b.r);
    S.rounds.forEach(q => { q.totals = q.play.map(ps => ps.reduce((s, c) => s + c.pts, 0)); q.set.teams.forEach((m, i) => m.forEach(id => give(id, "triple", q.totals[i]))); });

    // ---- Mixtape: one answer per team, first tap counts. A player scores each round once, with the first team they played it with.
    S.music = content.music.map(() => []);
    of("H").forEach(e => { const [r, q, d, tm, a] = e.b.split("-"), L = S.music[r], s = sets[d], k = parseInt(tm, 36); if (!L || !content.music[r].q[q] || !s || !s.teams[k]) return;
      let g = L.find(x => x.set === s && x.team === k); if (!g) L.push(g = { set: s, team: k, a: {}, score: 0 }); if (g.a[q]) return;
      const ok = +a === content.music[r].q[q].a; g.a[q] = { a: +a, by: e.id, ok }; if (ok) g.score += 2; });
    S.music.forEach(L => { const got = new Set(); L.forEach(g => g.set.teams[g.team].forEach(id => { if (!got.has(id)) { got.add(id); give(id, "music", g.score); } })); });

    // ---- Photo Hunt: a shared checklist per team, no points. The teams picked at the start stay for the whole trip.
    S.hunt = null;
    of("U").forEach(e => { if (!S.hunt && sets[e.b]) S.hunt = { set: sets[e.b], done: sets[e.b].teams.map(() => ({})) }; });
    if (S.hunt) of("W").forEach(e => { const [d, tm, n, v] = e.b.split("-"), D = S.hunt.done[parseInt(tm, 36)]; if (d !== S.hunt.set.id || !D || !content.hunt[n]) return; D[n] = v === "1" ? D[n] || e.id : null; });

    // ---- Quick Draw: the live quiz. A start that overlaps a quiz already running is ignored, so two hosts can't clash.
    const stops = {}; of("B").forEach(e => { const [id, t] = e.b.split("-"); if (stops[id] == null) stops[id] = parseInt(t, 36); });
    S.quick = []; const ran = new Set();
    const at = e => parseInt(e.b.split("-")[1], 36);
    of("L").sort((a, b) => at(a) - at(b) || a.t - b.t).forEach(e => { const [q, id] = e.b.split("-"), start = parseInt(id, 36), prev = S.quick[S.quick.length - 1]; if (!content.quick[q] || !(start >= 0) || (prev && start < qdEnd(prev))) return;
      const s = { id, quiz: +q, start, by: e.id, n: content.quick[q].q.length, ans: {} }; if (stops[id] != null) s.stop = Math.min(stops[id], qdEnd(s)); S.quick.push(s); });
    of("Y").forEach(e => { const [id, i, c, ds] = e.b.split("-"), s = S.quick.find(x => x.id === id), t = parseInt(ds, 36), q = s && content.quick[s.quiz].q[i]; if (!q || !(t >= 0) || t > QD.ask * 10) return;
      const A = s.ans[e.id] || (s.ans[e.id] = {}); if (!A[i]) A[i] = { c: +c, ok: +c === q.a, pts: +c === q.a ? qdPoints(t) : 0 }; });
    S.quick.forEach(s => {
      // Standings up to and including question i.
      s.board = i => Object.entries(s.ans).map(([id, A]) => { const L = Object.entries(A).filter(([k]) => +k <= i); return { id, pts: L.reduce((a, [, x]) => a + x.pts, 0), ok: L.filter(([, x]) => x.ok).length }; }).sort((a, b) => b.pts - a.pts || (a.id < b.id ? -1 : 1));
      const B = s.board(s.n); s.scored = !ran.has(s.quiz) && B.length > 1; if (!s.scored) return; ran.add(s.quiz);
      B.forEach((x, k) => give(x.id, "quick", x.ok + (x.pts ? [5, 3, 1][k] || 0 : 0)));
    });

    // ---- Era Swap: one scored turn per player per set of teams
    S.turns = {};
    of("E").forEach(e => { const [d, n] = e.b.split("-"), s = sets[d]; if (!s) return; const k = d + e.id; if (S.turns[k] != null) return; const team = s.teams.find(t => t.includes(e.id)); if (!team) return;
      const v = Math.min(15, parseInt(n, 10) || 0); S.turns[k] = v; team.forEach(id => give(id, "swap", v)); });

    // ---- Most Likely To
    const closed = {}; of("S").forEach(e => { if (closed[e.b] == null) closed[e.b] = e.t; });
    S.likely = content.likely.map((ps, i) => ({ i, open: closed[i] == null, votes: ps.map(() => ({})) }));
    of("V").forEach(e => { const [s, p, who] = e.b.split("-"), L = S.likely[s], v = L && L.votes[p]; if (!v || v[e.id] || !S.byId[who] || (closed[s] != null && e.t > closed[s])) return; v[e.id] = who; });
    S.likely.forEach(L => {
      L.voted = id => L.votes.every(v => v[id]); L.waiting = S.players.filter(p => !L.voted(p.id)); L.started = L.votes.some(v => Object.keys(v).length);
      L.tally = L.votes.map(v => { const c = {}; Object.values(v).forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((a, b) => b[1] - a[1]); });
      if (!L.open) L.votes.forEach((v, i) => { const top = L.tally[i].length ? L.tally[i][0][1] : 0, win = L.tally[i].filter(x => x[1] === top).map(x => x[0]); if (Object.keys(v).length > 1) Object.entries(v).forEach(([id, w]) => { if (win.includes(w)) give(id, "likely", 2); }); });
    });

    // ---- Trivia
    S.trivia = content.trivia.map(() => ({}));
    of("Q").forEach(e => { const [r, a] = e.b.split("-"), T = S.trivia[r]; if (!T || T[e.id] || !a) return; const score = content.trivia[r].q.reduce((s, q, i) => s + (+a[i] === q.a && a[i] !== undefined ? 1 : 0), 0); T[e.id] = { a, score }; give(e.id, "trivia", score * 2); });

    // ---- Two Truths and a Lie
    S.lies = ready.filter(d => d.type === "L" && S.byId[d.by]).map(d => { let x; try { x = JSON.parse(d.text); } catch { return null; } return { id: d.id, by: d.by, s: x.slice(0, 3).map(String), lie: x[3], g: {} }; }).filter(Boolean);
    of("F").forEach(e => { const [d, n] = e.b.split("-"), L = S.lies.find(x => x.id === d); if (L && L.by !== e.id && L.g[e.id] == null) { L.g[e.id] = +n; if (+n === L.lie) give(e.id, "lies", 3); else give(L.by, "lies", 2); } });

    // ---- Closest Guess
    S.bets = [...content.bets.flatMap((d, day) => d.map((q, i) => ({ id: "c" + (day * 2 + i), q, day, t: 0 }))), ...ready.filter(d => d.type === "B").map(d => ({ id: d.id, q: d.text, by: d.by, day: -1, t: d.t }))];
    const ans = {}; of("A").forEach(e => { const [b, v] = e.b.split("-"); ans[b] = ans[b] ? { ...ans[b], v: +v, by: e.id } : { t: e.t, v: +v, by: e.id }; });
    S.bets.forEach(b => { b.g = {}; b.ans = ans[b.id]; });
    of("G").forEach(e => { const [b, v] = e.b.split("-"), B = S.bets.find(x => x.id === b); if (B && !(B.ans && e.t > B.ans.t)) B.g[e.id] = +v; });
    S.bets.forEach(b => { if (!b.ans) return;
      b.rank = Object.entries(b.g).map(([id, v]) => ({ id, v, off: Math.abs(v - b.ans.v), pts: 0 })).sort((x, y) => x.off - y.off);
      const gaps = [...new Set(b.rank.map(x => x.off))];
      b.rank.forEach(x => { x.pts = x.off === gaps[0] ? 10 : x.off === gaps[1] && b.rank.filter(y => y.off === gaps[0]).length === 1 ? 5 : 0; give(x.id, "bets", x.pts); }); });

    // ---- Secret Missions
    S.missions = {};
    of("M").forEach(e => { const [d, i] = e.b.split("-"), D = S.missions[d] || (S.missions[d] = {}), m = D[e.id] || (D[e.id] = { n: 0 }); if (m.n >= 2 || !content.missions[i]) return; m.i = +i; m.n++; });
    of("R").forEach(e => { const [d, k, who] = e.b.split("-"), m = S.missions[d] && S.missions[d][e.id]; if (!m || (k === "c" && !S.byId[who])) return; m.res = k; m.who = who; });
    Object.values(S.missions).forEach(D => Object.entries(D).forEach(([id, m]) => { if (m.res === "d") give(id, "missions", 10); if (m.res === "c") { give(id, "missions", -5); if (m.who !== id) give(m.who, "missions", 5); } }));

    S.players.forEach(p => { p.total = Object.values(p.pts).reduce((a, b) => a + b, 0); });
    return S;
  }
  const missionFor = (S, p, day, total) => (p.rank + day * 11) % total;
  function unscramble(blob) { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(blob), (c, i) => c.charCodeAt(0) ^ ((i * 31 + 77) & 255)))); }
  root.PC = { EPOCH, QD, QLEN, qdEnd, qdPhase, qdPoints, PRE, MISS, PTS, hash, pid, rng, shuffle, cleanName, norm, stamp, row, docRows, dayIndex, split3, makeTeams, build, missionFor, unscramble };
})(typeof window !== "undefined" ? window : globalThis);
