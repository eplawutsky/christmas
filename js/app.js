/* Hub: player name, menu, progress, scores, leaderboard, checker. */
(function () {
  const H = window.HUB, GAMES = window.GAMES, esc = window.esc;
  const app = document.getElementById("app");
  if (H.title) document.title = H.title;
  const TYPE_NAMES = { wordguess: "Word Guess", mini: "Mini Crossword", groups: "Four Groups", search: "Theme Search", cats: "Hidden Cats", putt: "Christmas Mini Putt", trivia: "Carol Trivia", letters: "Letters Round", numbers: "Numbers Round" };
  const TYPE_MORE = { wordguess: "More Word Guesses", mini: "More Mini Crosswords", groups: "More Four Groups", search: "More Theme Searches", putt: "More Mini Putt", trivia: "More Trivia" };
  const TYPE_BLURB = { wordguess: "More hidden words to guess.", mini: "More quick crosswords.", groups: "More sets of four to sort.", search: "More hidden theme words.", cats: "Endless logic puzzles. A fresh board every time.", putt: "18 easy holes of festive mini golf. Watch out for cats.", letters: "Nine letters, 45 seconds: find the longest word.", numbers: "Six numbers, one target, 45 seconds." };
  const ENDLESS = ["cats", "letters", "numbers"];
  const SCORED = (H.scored || H.games || []).map(g => ({ ...g, scored: true, name: g.name || TYPE_NAMES[g.type] }));
  // Bonus puzzles sit on "shelves": one home-screen button each.
  // Same "group" text = same shelf; a "name" alone = its own button; otherwise grouped by type.
  const count = {};
  const slug = t => String(t).toLowerCase().normalize("NFD").replace(/[^a-z0-9\u0370-\u03ff]+/g, "-").replace(/^-|-$/g, "") || "set";
  const BONUS = (H.bonus || []).map((g, i) => {
    const key = g.type === "cats" ? "cats" : g.group ? "set-" + slug(g.group) : g.name ? "own-" + i : g.type;
    const n = count[key] = (count[key] || 0) + 1;
    const id = g.id || (key === g.type || key === "cats" ? `fun-${g.type}-${n}` : `fun-${key}-${n}`);
    const name = g.name || (ENDLESS.includes(g.type) || g.type === "putt" ? TYPE_NAMES[g.type] : g.group ? `${g.group} #${n}` : `${TYPE_NAMES[g.type]} #${n}`);
    return { ...g, scored: false, num: n, key, id, name, endless: ENDLESS.includes(g.type) };
  });
  const ALL = [...SCORED, ...BONUS];
  const SHELVES = [...new Set(BONUS.map(g => g.key))];
  const shelf = key => BONUS.filter(g => g.key === key);
  const shelfTitle = key => { const f = shelf(key)[0]; return f.group || (key.startsWith("own-") ? f.name : TYPE_MORE[f.type]); };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem("xh." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("xh." + k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem("xh." + k); } catch {} }
  };
  let device = ls.get("device");
  if (!device) { device = Math.random().toString(36).slice(2, 10); ls.set("device", device); }
  const me = () => ls.get("name", "");
  const pkey = id => "p." + me().toLowerCase() + "." + id;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function toast(t) { const el = document.getElementById("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200); }

  /* ---------- scores ---------- */
  function queue() { return ls.get("pending", []); }
  // Sends waiting results one at a time. Each leaves the queue only once it is saved, so nothing added meanwhile is lost.
  let flushing = null;
  const flush = () => flushing || (flushing = send().finally(() => { flushing = null; }));
  async function send() {
    if (!H.scoresUrl) return;
    let skipped = 0;
    for (;;) {
      const item = queue()[skipped]; if (!item) return skipped === 0;
      try {
        const r = await fetch(H.scoresUrl, { method: "POST", body: JSON.stringify(item) });
        const j = await r.json(); if (!j.ok) throw 0;
        const q = queue(); q.splice(skipped, 1); ls.set("pending", q);
      } catch { skipped++; }
    }
  }
  // Signing in puts a player on the leaderboard with 0 points, so the TV can welcome them. "join" is not a puzzle and never scores.
  function join() {
    const key = me().toLowerCase(), joined = ls.get("joined", []);
    if (!H.scoresUrl || !key || joined.includes(key)) return;
    ls.set("joined", [...joined, key]);
    ls.set("pending", [...queue(), { name: me(), device, game: "join", points: 0, solved: false, detail: "Signed in", seconds: 0 }]);
  }
  async function board() {
    if (!H.scoresUrl) return null;
    const r = await fetch(H.scoresUrl + (H.scoresUrl.includes("?") ? "&" : "?") + "t=" + Date.now());
    return r.json();
  }
  function localBoard() {
    const games = {}; let total = 0;
    SCORED.forEach(g => { const p = ls.get(pkey(g.id)); if (p && p.result) { games[g.id] = p.result.points; total += p.result.points; } });
    return { players: me() ? [{ name: me(), total, games }] : [] };
  }

  /* ---------- views ---------- */
  let cleanups = [], keyHandler = null, tick = null;
  addEventListener("keydown", e => { if (keyHandler && !e.metaKey && !e.ctrlKey && document.activeElement.tagName !== "INPUT") keyHandler(e); });
  function reset() { cleanups.forEach(f => f()); cleanups = []; keyHandler = null; clearInterval(tick); document.body.classList.remove("tv"); }

  // The three winter monkeys: all three on the intro and TV pages, one per game page.
  const MONKEYS = ["hear", "speak", "see"];
  const TRIO = `<div class="trio" aria-hidden="true"><img src="img/monkeys-trio.svg" alt=""></div>`;
  const monkeyFor = id => `<img class="monkey" src="img/monkey-${MONKEYS[Math.max(0, ALL.findIndex(x => x.id === id)) % 3]}.svg" alt="" aria-hidden="true">`;

  function nameCard(again) {
    const known = ls.get("players") || (me() ? [me()] : []);
    app.innerHTML = `<h1>${esc(H.title)}</h1>${TRIO}<p class="sub">${esc(H.subtitle || "")}</p>
      <form class="card" id="nf"><h2>${again ? "Who's playing?" : "Welcome!"}</h2>
      <p>Type your first name so your scores land in the right place.</p>
      ${known.length ? `<p class="note">Played on this ${/iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : "device"} before? Tap your name:</p><div class="chips">${known.map(n => `<button type="button" class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div><p class="note">Or type a new name:</p>` : ""}
      <input type="text" id="name" maxlength="24" autocomplete="given-name" placeholder="Your name" value="${again ? "" : esc(me())}">
      <div class="row" style="margin-top:14px"><button class="btn" type="submit">Let's play</button></div></form>`;
    const f = document.getElementById("nf");
    f.addEventListener("submit", e => {
      e.preventDefault();
      const v = document.getElementById("name").value.trim().replace(/\s+/g, " ");
      if (!v) return;
      pick(v);
    });
    f.querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => pick(b.dataset.n)));
    function pick(v) {
      const list = known.filter(n => n.toLowerCase() !== v.toLowerCase());
      ls.set("players", [v, ...list].slice(0, 20));
      ls.set("name", v); location.hash = ""; route();
    }
  }

  function iconFor(g) { const G = GAMES[g.type]; return `<div class="ic" style="background:${G.color}">${G.icon}</div>`; }

  // A small waving Greek flag: the flag is cut into vertical slices that bob in turn.
  const GR_SVG = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 27 18"><rect width="27" height="18" fill="#0D5EAF"/><path d="M0 3h27M0 7h27M0 11h27M0 15h27" stroke="#fff" stroke-width="2"/><rect width="10" height="10" fill="#0D5EAF"/><path d="M0 5h10M5 0v10" stroke="#fff" stroke-width="2"/></svg>');
  const GR_FLAG = `<span class="flag" role="img" aria-label="Greek">${Array.from({ length: 9 }, (_, i) => `<i style="background-image:url('${GR_SVG}');background-position:${-i * 3}px 0;animation-delay:${-i * 0.12}s"></i>`).join("")}</span>`;
  const isGreekPuzzle = g => /[\u0370-\u03ff\u1f00-\u1fff]/.test(JSON.stringify(g.answer || g.groups || g.words || ""));

  function gameButton(g, label) {
    const p = ls.get(pkey(g.id)), res = p && p.result;
    let status;
    if (label) status = `<span class="st ${label.done ? "done" : "play"}">${esc(label.text)}</span>`;
    else if (res && g.type === "putt" && !g.scored) status = `<span class="st play">Play again</span>`;
    else if (res) status = g.scored ? `<span class="st done">${res.points} pts</span>` : `<span class="st done">${res.solved ? "Solved ✓" : "Done"}</span>`;
    else status = `<span class="st play">${p ? "Resume" : "Play"}</span>`;
    return `<div class="ic" style="background:${GAMES[g.type].color}">${GAMES[g.type].icon}</div><div><strong>${esc(g.name)}${(g.greek ?? isGreekPuzzle(g)) ? GR_FLAG : ""}</strong><span class="bl">${esc(g.blurb || "")}</span></div>${status}`;
  }
  const solvedCount = list => list.filter(g => { const p = ls.get(pkey(g.id)); return p && p.result && p.result.solved; }).length;

  function clearDevice() { try { Object.keys(localStorage).filter(k => k.startsWith("xh.")).forEach(k => localStorage.removeItem(k)); } catch {} }

  async function home() {
    if (!me()) return nameCard();
    let total = 0, done = 0;
    SCORED.forEach(g => { const p = ls.get(pkey(g.id)); if (p && p.result) { total += p.result.points; done++; } });
    const scoredHtml = SCORED.map(g => `<button class="game" data-go="play-${esc(g.id)}">${gameButton(g)}</button>`).join("");
    const bonusHtml = SHELVES.map(key => {
      const list = shelf(key), f = list[0], blurb = list.find(x => x.blurb)?.blurb || TYPE_BLURB[f.type];
      if (f.endless) return `<button class="game" data-go="play-${esc(f.id)}">${gameButton({ ...f, blurb }, { text: "Play" })}</button>`;
      if (list.length === 1) return `<button class="game" data-go="play-${esc(f.id)}">${gameButton({ ...f, name: f.group || (key.startsWith("own-") ? f.name : TYPE_NAMES[f.type]), blurb, greek: isGreekPuzzle(f) })}</button>`;
      return `<button class="game" data-go="more-${esc(key)}">${gameButton({ type: f.type, id: "", name: shelfTitle(key), blurb, greek: list.some(isGreekPuzzle) }, { text: `${solvedCount(list)} of ${list.length}`, done: false })}</button>`;
    }).join("");
    app.innerHTML = `<h1>${esc(H.title)}</h1>${TRIO}<p class="sub">${esc(H.subtitle || "")}</p>
      <div class="hello"><span>Playing as <b>${esc(me())}</b></span><button class="linkbtn" id="chg">Not you?</button></div>
      <h3 class="sect">The competition <span>One try each · counts on the leaderboard</span></h3>
      <div class="games">${scoredHtml}</div>
      <div class="total">${done} of ${SCORED.length} played<b>${total} points</b></div>
      <div class="card"><div class="row"><h2 class="grow">Leaderboard</h2><a class="linkbtn" href="#board">TV view</a></div><div id="lb"><p class="note">Loading…</p></div></div>
      ${BONUS.length ? `<h3 class="sect">More puzzles <span>Just for fun · play as often as you like</span></h3><div class="games fun">${bonusHtml}</div>` : ""}
      <div class="foot"><button class="linkbtn" id="wipe">Clear this device</button>
        <div class="card wipe" id="wipebox" hidden><h3>Clear this device?</h3><p>This removes your name and everything played on this phone or tablet, so the scored puzzles can be played again here. Scores already on the leaderboard stay there.</p>
        <div class="row" style="justify-content:center"><button class="btn" id="wipeyes">Yes, clear it</button><button class="btn alt" id="wipeno">Cancel</button></div></div></div>`;
    const wbox = document.getElementById("wipebox");
    document.getElementById("wipe").addEventListener("click", () => { wbox.hidden = false; wbox.scrollIntoView({ block: "center", behavior: "smooth" }); });
    document.getElementById("wipeno").addEventListener("click", () => { wbox.hidden = true; });
    document.getElementById("wipeyes").addEventListener("click", () => { clearDevice(); toast("This device is cleared"); window.scrollTo(0, 0); home(); });
    app.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => location.hash = b.dataset.go));
    document.getElementById("chg").addEventListener("click", () => nameCard(true));
    join(); flush().finally(() => drawBoard(document.getElementById("lb"), false));
  }

  function more(key) {
    if (!me()) return nameCard();
    const list = shelf(key);
    if (!list.length) { location.hash = ""; return; }
    app.innerHTML = `<div class="top"><button class="back" id="bk">‹ Puzzles</button><h2>${esc(shelfTitle(key))}${list.some(isGreekPuzzle) ? GR_FLAG : ""}</h2></div>
      <p class="how">Just for fun: no scores, and you can replay any of them.</p>
      <div class="tiles">${list.map(g => { const p = ls.get(pkey(g.id)), r = p && p.result; return `<button data-go="play-${esc(g.id)}" class="${r ? (r.solved ? "won" : "lost") : p ? "going" : ""}"><b>${g.num}</b><span>${r ? (r.solved ? "Solved" : "Tried") : p ? "Started" : "New"}</span></button>`; }).join("")}</div>`;
    document.getElementById("bk").addEventListener("click", () => { location.hash = ""; });
    app.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => location.hash = b.dataset.go));
  }

  async function drawBoard(el, tv, onData) {
    if (!el) return;
    let data, note = "";
    try { data = await board(); } catch { data = null; note = "Couldn't reach the shared scoreboard. Showing scores from this device only."; }
    const source = data ? "shared" : "device";
    if (!data) { data = localBoard(); if (!H.scoresUrl) note = "Shared scores aren't switched on yet, so this shows this device only."; }
    if (!el.isConnected) return;
    // The Punta Cana games share this Sheet under names starting "pc~". They never belong on this board.
    const players = (data.players || []).filter(p => !/^pc~/i.test(p.name)).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    const done = () => { if (onData) onData(source, players, SCORED); };
    if (!players.length) { done(); el.innerHTML = `<p class="note">No scores yet. Be the first!</p>`; return; }
    el.style.setProperty("--rows", players.length); // the TV page sizes the text so everyone fits on one screen
    let rank = 0, prev = null;
    const rows = players.map((p, i) => { if (p.total !== prev) { rank = i + 1; prev = p.total; } return `<tr class="${p.name.toLowerCase() === me().toLowerCase() && !tv ? "me" : ""}"><td class="rank">${rank}</td><td>${esc(p.name)}</td>${SCORED.map(g => `<td class="n gcol">${p.games && p.games[g.id] != null ? esc(p.games[g.id]) : "–"}</td>`).join("")}<td class="n"><b>${esc(p.total)}</b></td></tr>`; }).join("");
    el.innerHTML = `<table class="board"><thead><tr><th></th><th>Player</th>${SCORED.map(g => `<th class="n gcol">${esc(g.name)}</th>`).join("")}<th class="n">Total</th></tr></thead><tbody>${rows}</tbody></table>${note ? `<p class="note">${esc(note)}</p>` : ""}`;
    done();
  }

  // The address people type or scan. If it ever changes, img/qr.svg has to be made again to match.
  const SITE = "eplawutsky.github.io/christmas";
  function tvBoard() {
    document.body.classList.add("tv");
    app.innerHTML = `<h1>${esc(H.title)}</h1>${TRIO}<p class="sub">Live leaderboard · updates every 20 seconds</p><div class="tv-row"><div class="card"><div id="lb"><p class="note">Loading…</p></div></div>
      <aside class="tv-side"><div class="card tv-qr"><h2>Scan to play</h2><img src="img/qr.svg" alt="QR code for ${SITE}"><p>${SITE}</p></div><a href="#">Back to puzzles</a></aside></div>`;
    const el = document.getElementById("lb");
    const antics = window.ANTICS && window.ANTICS.start(app.querySelector(".trio"));
    if (antics) cleanups.push(antics.stop);
    const draw = () => drawBoard(el, true, antics && antics.update);
    draw(); tick = setInterval(draw, 20000);
  }

  function play(id) {
    if (!me()) return nameCard();
    const base = ALL.find(x => x.id === id), G = base && GAMES[base.type];
    if (!G) { location.hash = ""; return; }
    const key = pkey(base.id);
    let rec = ls.get(key) || { acc: 0, state: null, result: null };
    // Mini putt can be played over and over: opening a finished round starts a new one.
    if (base.type === "putt" && !base.scored && rec.result) rec = { acc: 0, state: null, result: null, best: rec.best };
    if (base.endless && !rec.seed) { rec.seed = 1 + Math.floor(Math.random() * 1e9); rec.size = rec.size || base.size || 7; }
    const g = base.endless ? { ...base, seed: rec.seed, size: rec.size } : base;
    const back = g.scored || g.endless || shelf(g.key).length < 2 ? "" : "more-" + g.key;
    let since = Date.now();
    const elapsed = () => rec.result ? rec.result.seconds : Math.round(rec.acc + (Date.now() - since) / 1000);
    const persist = () => { if (!rec.result) { rec.acc = elapsed(); since = Date.now(); } ls.set(key, rec); };
    ls.set(key, rec);
    app.innerHTML = `<div class="top"><button class="back" id="bk">‹ Puzzles</button><h2>${esc(g.name)}</h2>${monkeyFor(base.id)}${G.timed ? `<span class="timer" id="tm"></span>` : ""}</div>
      ${g.scored ? `<p class="tag">Scored · one try</p>` : `<p class="tag fun">Just for fun · not scored</p>`}
      ${g.type === "cats" ? `<div class="modes" id="sz">${[6, 7, 8].map(n => `<button data-n="${n}" class="${n === g.size ? "on" : ""}">${n}×${n}</button>`).join("")}</div>` : ""}
      <p class="how">${esc(G.how)}</p><div id="gm"></div><div id="res"></div>`;
    document.getElementById("bk").addEventListener("click", () => { location.hash = back; });
    const fresh = size => { reset(); ls.set(key, { acc: 0, state: null, result: null, size: size || rec.size, best: rec.best }); route(); };
    const sz = document.getElementById("sz");
    if (sz) sz.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (b) fresh(+b.dataset.n); });
    const tm = document.getElementById("tm");
    if (tm) { const t = () => tm.textContent = fmt(elapsed()); t(); tick = setInterval(t, 1000); }
    const vis = () => { if (document.hidden) persist(); else since = Date.now(); };
    document.addEventListener("visibilitychange", vis);
    cleanups.push(() => { document.removeEventListener("visibilitychange", vis); persist(); });
    const ctx = {
      state: rec.state, result: rec.result, fmt, elapsed, toast,
      save(s) { rec.state = s; persist(); },
      onKey(f) { keyHandler = f; },
      cleanup(f) { cleanups.push(f); },
      finish(r) {
        if (rec.result) return;
        r.seconds = elapsed();
        if (g.type === "putt" && r.strokes) { const prev = rec.best; rec.best = prev ? Math.min(prev, r.strokes) : r.strokes; r.best = prev && r.strokes < prev ? `New personal best! (was ${prev})` : prev ? `Your best round: ${rec.best} strokes` : ""; }
        rec.result = r; ls.set(key, rec); clearInterval(tick);
        if (tm) tm.textContent = fmt(r.seconds);
        document.getElementById("gm").classList.add("finished");
        showResult(g, r, true, fresh);
        if (!g.scored) return;
        const q = queue(); q.push({ name: me(), device, game: g.id, points: r.points, solved: !!r.solved, detail: r.detail || "", seconds: r.seconds }); ls.set("pending", q);
        flush().then(ok => { const s = document.getElementById("sync"); if (s && H.scoresUrl) s.textContent = ok ? "Score saved to the leaderboard ✓" : "Score saved on this phone; it will reach the leaderboard when you're back online."; });
      }
    };
    G.render(document.getElementById("gm"), g, ctx);
    if (rec.result) { document.getElementById("gm").classList.add("finished"); showResult(g, rec.result, false, fresh); }
  }

  function showResult(g, r, isNew, fresh) {
    const el = document.getElementById("res");
    const sib = g.scored ? [] : shelf(g.key).filter(x => !x.endless);
    const next = !g.scored && sib.find(x => x.num > g.num && !(ls.get(pkey(x.id)) || {}).result) || sib.find(x => x !== g && !(ls.get(pkey(x.id)) || {}).result);
    const share = r.share ? `<div class="share">${esc(g.name)}\n${esc(r.share)}</div><div class="row" style="justify-content:center;margin-top:10px"><button class="btn small alt" id="cp">Copy result</button></div>` : "";
    el.innerHTML = g.scored ? `<div class="card result">
      <h2>${r.solved ? "Well done!" : "Nice try!"}</h2>
      <div class="big">${esc(r.points)} pts</div>
      <p>${esc(r.detail || "")}${r.reveal ? `<br>${esc(r.reveal)}` : ""}</p>${share}
      <p class="note" id="sync">${H.scoresUrl ? (isNew ? "Saving score…" : "") : ""}</p>
      <div class="row" style="justify-content:center"><button class="btn" id="nx">Back to puzzles</button></div></div>`
      : `<div class="card result">
      <h2>${g.type === "putt" ? "Round complete!" : r.solved ? "Solved!" : "Nice try!"}</h2>
      <p>${esc(r.detail || "")}${r.best ? `<br>${esc(r.best)}` : ""}${r.reveal ? `<br>${esc(r.reveal)}` : ""}</p>${share}
      <p class="note">Just for fun, so this one isn't scored.</p>
      <div class="row" style="justify-content:center">
        ${g.endless || g.type === "putt" ? `<button class="btn" id="again">${g.type === "putt" ? "Play another round" : g.type === "cats" ? "New board" : "New round"}</button>` : `${next ? `<button class="btn" id="nextp">Next puzzle</button>` : ""}<button class="btn alt" id="again">Play again</button>`}
        <button class="btn alt" id="nx">Back</button></div></div>`;
    document.getElementById("nx").addEventListener("click", () => location.hash = g.scored || g.endless || sib.length < 2 ? "" : "more-" + g.key);
    const ag = document.getElementById("again"); if (ag) ag.addEventListener("click", () => fresh());
    const np = document.getElementById("nextp"); if (np) np.addEventListener("click", () => location.hash = "play-" + next.id);
    const cp = document.getElementById("cp");
    if (cp) cp.addEventListener("click", async () => { try { await navigator.clipboard.writeText(`${g.name}\n${r.share}`); toast("Copied!"); } catch { toast("Couldn't copy on this device"); } });
    if (isNew) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
  }

  function checkPage() {
    const card = g => {
      const G = GAMES[g.type];
      if (!G) return `<div class="card chk"><h3>${esc(g.name || g.id)}</h3><p class="err">Unknown type "${esc(g.type)}".</p></div>`;
      let c; try { c = G.check(g); } catch (e) { c = { problems: ["Couldn't read this puzzle: " + e.message], preview: "" }; }
      if (g.scored && !g.id) c.problems.push("This scored puzzle needs an id.");
      if (ALL.filter(x => x.id === g.id).length > 1) c.problems.push(`Another puzzle also uses the id "${g.id}".`);
      return `<div class="card chk"><h3>${esc(g.name)} ${g.scored ? `<small class="note">(id: ${esc(g.id)})</small>` : ""}</h3>${c.problems.length ? c.problems.map(p => `<p class="err">${esc(p)}</p>`).join("") : `<p class="ok">Looks good ✓</p>`}${c.preview}</div>`;
    };
    const bad = ALL.filter(g => { try { return !GAMES[g.type] || GAMES[g.type].check(g).problems.length; } catch { return true; } }).length;
    app.innerHTML = `<h1>Puzzle check</h1><p class="sub">Only for you, the puzzle maker. ${bad ? `<b style="color:#ffb3bf">${bad} puzzle${bad > 1 ? "s need" : " needs"} fixing</b> (in red below).` : "Everything looks good."}</p>
      <h3 class="sect">Scored: the competition <span>${SCORED.length} puzzles · one try each · on the leaderboard</span></h3>` + SCORED.map(card).join("") +
      `<h3 class="sect">Bonus: just for fun <span>${BONUS.length} puzzles · not scored · replayable</span></h3>` + BONUS.filter(g => !g.endless).map(card).join("") +
      (BONUS.some(g => g.endless) ? `<div class="card chk"><h3>Hidden Cats</h3><p class="ok">Endless: a new board is made each time, always solvable by logic.</p></div>` : "") + `<div class="card chk"><h3>Leaderboard</h3>${H.scoresUrl ? `<p id="sc">Testing connection…</p>` : `<p class="err">No scoresUrl set, so scores stay on each phone.</p>`}</div>
      <div class="card chk"><h3>Start fresh on this device</h3><p>Clears the name and every game played on this phone or tablet (useful after a dry run). It doesn't touch the Google Sheet.</p><button class="btn" id="wipe">Clear this device</button></div><p style="text-align:center"><a href="#">Back to puzzles</a></p>`;
    const sc = document.getElementById("sc");
    if (sc) board().then(d => sc.innerHTML = `<span class="ok">Connected ✓</span> ${esc((d.players || []).length)} player(s) on the board so far.`).catch(() => sc.innerHTML = `<span class="err">Couldn't reach the Google Sheet. Check the address and that the script is deployed for "Anyone".</span>`);
    document.getElementById("wipe").addEventListener("click", e => {
      const b = e.target;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to clear everything"; return; }
      clearDevice();
      toast("Cleared"); location.hash = "";
    });
  }

  function route() {
    reset();
    const h = location.hash.slice(1);
    if (h.startsWith("play-")) play(h.slice(5));
    else if (h.startsWith("more-")) more(decodeURIComponent(h.slice(5)));
    else if (h === "board") tvBoard();
    else if (h === "check") checkPage();
    else home();
    scrollTo(0, 0);
  }
  // Phones: go full screen on the first tap (browsers don't allow it without one).
  // iPhones don't support this for web pages; there, "Add to Home Screen" opens it full screen.
  const standalone = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone;
  if (!standalone && matchMedia("(pointer: coarse)").matches && document.documentElement.requestFullscreen) {
    const goFull = () => { document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); };
    addEventListener("click", goFull, { once: true, capture: true });
  }
  addEventListener("hashchange", route);
  addEventListener("online", flush);
  route();
})();
