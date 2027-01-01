/* Punta Cana Games: pages and the connection to the shared Sheet. Scoring is in core.js. */
(function () {
  const C = window.PC_CONFIG, PC = window.PC, Q = PC.unscramble(window.PC_BLOB), app = document.getElementById("app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
  const mem = {}, ls = {
    get(k, d) { try { const v = localStorage.getItem("pc." + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem("pc." + k, JSON.stringify(v)); } catch {} }
  };
  const BANDS = ["", "20s", "30s", "40s", "50+"], ERA = ["the 80s or earlier", "the 90s and 2000s", "the 2010s to now"];
  const GAMES = {
    triple: { n: "Triple Take", b: "Three clues, three eras, one answer.", i: "🧩", team: 1 },
    music: { n: "Mixtape", b: "Music trivia from the 70s to now. One answer per team.", i: "🎵", team: 1 },
    swap: { n: "Era Swap", b: "60 seconds to describe things from someone else's era.", i: "⏱️", team: 1 },
    hunt: { n: "Photo Hunt", b: "A scavenger hunt for the whole trip.", i: "📸", team: 1 },
    quick: { n: "Quick Draw", b: "Live quiz. Everyone at once, and faster is better.", i: "⚡" },
    camp: { n: "Campfire", b: "Quick rounds of dreams, memories, what-ifs and little challenges.", i: "🔥", fun: 1 },
    face: { n: "Face Value", b: "Phone on your forehead. Everyone sees the word but you.", i: "🙈", fun: 1 },
    likely: { n: "Most Likely To", b: "Vote in secret, then see what everyone thinks.", i: "🗳️" },
    trivia: { n: "Dominican Trivia", b: "Ten quick rounds of five.", i: "🇩🇴" },
    lies: { n: "Two Truths and a Lie", b: "Enter yours, then catch everyone else's.", i: "🤥" },
    bets: { n: "Closest Guess", b: "Guess the number before it happens.", i: "🎯" },
    missions: { n: "Secret Missions", b: "A private dare every day. Don't get caught.", i: "🕵️" }
  };
  function toast(t) { const el = document.getElementById("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); }

  /* ---------- shared log ---------- */
  let remote = ls.get("remote", []), pending = ls.get("pending", []), sent = ls.get("sent", []), S, online = null;
  const keyOf = e => e.name.toLowerCase() + "|" + e.game;
  function rebuild() { S = PC.build([...remote, ...sent, ...pending], Q); }
  function post(games, as) {
    const name = PC.PRE + (as || me());
    pending = [...pending, ...[].concat(games).map(game => ({ name, game }))];
    ls.set("pending", pending); rebuild(); flush();
  }
  let flushing = false;
  async function flush() {
    if (flushing) return; flushing = true;
    let fails = 0;
    const tried = new Set();
    const worker = async () => {
      for (;;) {
        const e = pending.find(x => !tried.has(keyOf(x))); if (!e || fails > 2) return;
        tried.add(keyOf(e));
        try {
          const r = await fetch(C.scoresUrl, { method: "POST", body: JSON.stringify({ name: e.name, game: e.game, points: 0, solved: false, detail: "", seconds: 0, device: "pc" }) });
          if (!(await r.json()).ok) throw 0;
          // Keep a copy until the Sheet shows it back, so nothing flickers.
          sent = [...sent, e]; pending = pending.filter(x => keyOf(x) !== keyOf(e)); ls.set("sent", sent); ls.set("pending", pending);
        } catch { fails++; }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    flushing = false; status();
  }
  let polling = false;
  async function poll() {
    if (polling) return; polling = true;
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch(C.scoresUrl + "?t=" + Date.now(), { signal: ctl.signal }), d = await r.json(); clearTimeout(to);
      if (!d.ok) throw 0;
      const rows = []; d.players.forEach(p => { if (p.name.toLowerCase().startsWith(PC.PRE)) Object.keys(p.games).forEach(g => rows.push({ name: p.name, game: g })); });
      const had = new Set(rows.map(keyOf)); sent = sent.filter(e => !had.has(keyOf(e))); ls.set("sent", sent);
      const before = S.count; remote = rows; ls.set("remote", rows); online = true; rebuild(); ls.set("synced", true);
      if (S.count !== before) refresh();
    } catch { online = false; }
    polling = false; status();
    if (pending.length) flush();
  }
  // Team pages check every 6 seconds, the rest every 12. Nothing runs while the phone is locked.
  let nextPoll = 0;
  setInterval(() => { if (!document.hidden && Date.now() >= nextPoll) { nextPoll = Date.now() + (GAMES[page()[0]]?.team || page()[0] === "teams" ? 6000 : page()[0] === "quick" ? 4000 : 12000); poll(); } }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) nextPoll = 0; });
  addEventListener("online", () => { nextPoll = 0; });
  function status() {
    const el = document.getElementById("net"); if (!el) return;
    el.className = online === false ? "off" : ""; el.textContent = online === false ? (pending.length ? `Offline. ${pending.length} to send when you're back.` : "Offline. Showing the last scores.") : pending.length ? "Sending…" : online ? "Up to date" : "Connecting…";
  }

  /* ---------- helpers ---------- */
  const me = () => ls.get("name", ""), my = () => PC.pid(me()), mine = () => S.byId[my()];
  const nm = id => S.byId[id] ? esc(S.byId[id].name) : "someone who left";
  const day = () => PC.dayIndex(C), today = () => Math.max(0, Math.min(C.days - 1, day()));
  const page = () => location.hash.slice(1).split("/");
  const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
  let busy = false, onData = null, clean = [];            // busy: the page is mid-question, so updates wait
  const on = (sel, f, ev = "click") => $$(sel).forEach(el => el.addEventListener(ev, e => f(el, e)));
  function refresh() {
    banner(); if (onData) return onData();
    if (busy || (document.activeElement && document.activeElement.tagName === "SELECT")) return;
    const opened = $$("details").map(d => d.open && d.textContent.slice(0, 80)).filter(Boolean), keep = {}, a = document.activeElement && document.activeElement.id; $$("input[id],textarea[id],select[id]").forEach(i => keep[i.id] = i.value);
    const y = scrollY; route(true);
    $$("details").forEach(d => { if (opened.includes(d.textContent.slice(0, 80))) d.open = true; });
    Object.entries(keep).forEach(([k, v]) => { const i = document.getElementById(k); if (i && v) { i.value = v; if (k === a) { i.focus(); try { i.setSelectionRange(v.length, v.length); } catch {} } } });
    scrollTo(0, y);
  }
  const shell = (title, body, back = "") => { app.innerHTML = `<header class="bar"><button class="back" data-h="${back}">‹ ${back ? "Back" : "Games"}</button><h1>${title}</h1><span class="who">${esc(me())}</span></header><div class="wrap">${body}<p id="net"></p></div>`; on("[data-h]", b => go(b.dataset.h)); status(); };
  const hold = (label, text, cls = "") => `<button class="hold ${cls}" data-secret="${esc(text)}"><span>${label}</span></button>`;
  function wireHolds() {
    $$(".hold").forEach(b => {
      const s = b.firstElementChild, label = s.innerHTML;
      const show = e => { e.preventDefault(); busy = true; b.classList.add("open"); s.textContent = b.dataset.secret; };
      const hide = () => { if (!b.classList.contains("open")) return; busy = false; b.classList.remove("open"); s.innerHTML = label; };
      b.addEventListener("pointerdown", show); ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"].forEach(x => b.addEventListener(x, hide));
      b.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") show(e); });
      b.addEventListener("contextmenu", e => e.preventDefault());
    });
  }
  const sure = (b, text) => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.dataset.old = b.textContent; b.textContent = text; setTimeout(() => { if (b.isConnected && b.dataset.sure) { delete b.dataset.sure; b.textContent = b.dataset.old; } }, 4000); return false; };
  const SCENE = `<svg class="scene" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="300" cy="62" r="34" fill="#ffc93c"/><path d="M0 108q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v42H0z" fill="#17a2b0"/><path d="M0 124q25-12 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v26H0z" fill="#7fd6d6"/><path d="M0 150v-14q70-26 170 0l60 14z" fill="#ffe3a8"/><path d="M84 136q-4-48 18-82" stroke="#7a4a2a" stroke-width="8" fill="none" stroke-linecap="round"/><g fill="#0b4a35"><path d="M102 54Q66 28 40 58q32-14 62-4z"/><path d="M102 54Q88 14 54 18q32 8 48 36z"/><path d="M102 54q4-40 44-38-32 8-44 38z"/><path d="M102 54q36-22 54 14-24-18-54-14z"/><path d="M102 54q24 4 24 40-8-26-24-40z"/></g></svg>`;

  /* ---------- sign in, home ---------- */
  function signIn(other) {
    let band = 0;
    app.innerHTML = `<div class="hero">${SCENE}<h1>${esc(C.title)}</h1></div><div class="wrap"><form class="card" id="f"><h2>${other ? "Who's playing?" : "Welcome!"}</h2>
      ${S.players.length ? `<p class="note">Already joined? Tap your name:</p><div class="chips">${S.players.map(p => `<button type="button" class="chip" data-n="${esc(p.name)}">${esc(p.name)}</button>`).join("")}</div><hr>` : ""}
      <label for="name">${S.players.length ? "New here? Your first name" : "Your first name"}</label><input id="name" maxlength="16" autocomplete="off" autocapitalize="words">
      <p class="lab">Your age, for mixing the teams</p><div class="seg">${[1, 2, 3, 4].map(b => `<button type="button" data-b="${b}">${BANDS[b]}</button>`).join("")}</div>
      <p class="err" id="e"></p><button class="btn big">Let's play</button>${other ? `<button type="button" class="link" id="no">Cancel</button>` : ""}</form><p id="net"></p></div>`;
    status();
    on(".seg button", b => { band = +b.dataset.b; $$(".seg button").forEach(x => x.classList.toggle("on", x === b)); });
    const pick = n => { ls.set("name", n); go(""); };
    on(".chip", b => pick(b.dataset.n)); on("#no", () => go(""));
    on("#f", (f, e) => { e.preventDefault(); const n = PC.cleanName($("#name").value);
      if (!n) return $("#e").textContent = "Type your first name.";
      if (S.byId[PC.pid(n)]) return $("#e").textContent = `There's already a ${n}. If that's you, tap the name above. If not, add an initial.`;
      if (!band) return $("#e").textContent = "Pick your age.";
      ls.set("name", n); post(PC.row("J", String(band))); go(""); }, "submit");
  }
  function home() {
    const d = day(), sorted = [...S.players].sort((a, b) => b.total - a.total), best = sorted[0], M = S.missions[today()] || {};
    const open = S.bets.filter(b => b.day <= d && !b.ans && b.g[my()] == null).length, lies = S.lies.filter(l => l.by !== my() && l.g[my()] == null).length, votes = S.likely.filter(l => l.open && l.started && !l.voted(my())).length;
    const r = S.rounds[S.rounds.length - 1], tags = { triple: r && r.play[myTeam(r.set)]?.some(c => !c.done) ? "Your turn" : "", likely: votes ? "Vote" : "", lies: lies ? lies + " to guess" : "", bets: open ? open + " open" : "", missions: !M[my()] ? "New mission" : !M[my()].res ? "Active" : "", hunt: S.hunt && myTeam(S.hunt.set) >= 0 ? `${found(S.hunt.done[myTeam(S.hunt.set)])} of ${Q.hunt.length}` : "", trivia: `${S.trivia.filter(t => t[my()]).length} of ${S.trivia.length}` };
    const tile = k => `<button class="game" data-h="${k}"><i>${GAMES[k].i}</i><span><b>${GAMES[k].n}</b>${GAMES[k].b}</span>${tags[k] ? `<em>${tags[k]}</em>` : ""}</button>`;
    app.innerHTML = `<div class="hero">${SCENE}<h1>${esc(C.title)}</h1><p>${d < 0 ? "Starts soon" : d >= C.days ? "What a trip" : `Day ${d + 1} of ${C.days}`}</p></div><div class="wrap">
      <div class="hello"><span>Playing as <b>${esc(me())}</b></span><button class="link" data-h="who">Switch player</button></div>
      <h2 class="sect">No points, just fun</h2>${["camp", "face"].map(tile).join("")}
      <h2 class="sect">Team games</h2><button class="game teams" data-h="teams"><i>👥</i><span><b>Teams</b>${S.teams && myTeam(S.teams) >= 0 ? `You're on ${tname(myTeam(S.teams))} with ${S.teams.teams[myTeam(S.teams)].filter(x => x !== my()).map(nm).join(" and ") || "nobody yet"}.` : S.teams ? "Teams are set. Pick yours." : "Start here: mix everyone into teams of 3."}</span></button>${tile("triple")}${tile("music")}${tile("swap")}${tile("hunt")}
      <h2 class="sect">Everyone plays</h2>${["quick", "likely", "trivia", "lies", "bets", "missions"].map(tile).join("")}
      <h2 class="sect">Leaderboard</h2><button class="game" data-h="board"><i>🏆</i><span><b>${best && best.total > 0 ? `${esc(best.name)} leads with ${best.total}` : "No points yet"}</b>You have ${mine() ? mine().total : 0} points.</span></button>
      <p class="foot"><button class="link" id="share">Share the link</button> · <button class="link" data-h="setup">Players and reset</button></p><p id="net"></p></div>`;
    on("[data-h]", b => go(b.dataset.h)); status();
    on("#share", async () => { const url = location.href.split("#")[0]; try { if (navigator.share) await navigator.share({ title: C.title, url }); else { await navigator.clipboard.writeText(url); toast("Link copied"); } } catch {} });
  }

  /* ---------- teams ---------- */
  const TN = ["Team Coconut", "Team Mango", "Team Iguana", "Team Conga", "Team Papaya", "Team Pelican", "Team Plantain", "Team Guava"], tname = i => TN[i % TN.length];
  const myTeam = set => set ? set.teams.findIndex(t => t.includes(my())) : -1;
  function mixTeams() {
    const d = PC.docRows("T", PC.makeTeams(S.players, Math.random).map(t => t.join("")).join("."));
    post(d.games); return d.id;
  }
  function teams() {
    const T = S.teams, out = T ? S.players.filter(p => !T.teams.some(t => t.includes(p.id))) : [];
    shell("Teams", `${T ? T.teams.map((t, i) => `<div class="card team"><h2>${tname(i)}</h2><p>${t.map(x => `<span class="pl ${x === my() ? "me" : ""}">${nm(x)} <small>${BANDS[S.byId[x].band]}</small></span>`).join("")}</p>${t.includes(my()) ? "" : `<button class="btn alt" data-join="${i}">Join this team</button>`}</div>`).join("") : `<div class="card"><h2>Mix the ages</h2><p>Once everyone has joined, one person taps the button. Each team gets a spread of ages.</p></div>`}
      ${out.length ? `<div class="card"><h2>Not on a team yet</h2>${out.map(p => `<div class="row"><b>${esc(p.name)}</b><select data-put="${esc(p.name)}" aria-label="Team for ${esc(p.name)}"><option value="">Put on…</option>${T.teams.map((t, i) => `<option value="${i}">${tname(i)} (${t.length})</option>`).join("")}</select></div>`).join("")}</div>` : ""}
      <p class="note">${S.players.length} ${S.players.length === 1 ? "person has" : "people have"} joined: ${S.players.map(p => esc(p.name)).join(", ") || "nobody yet"}.</p>
      <button class="btn ${T ? "alt" : ""} big" id="mix">${T ? "Mix new teams" : "Make the teams"}</button>
      ${T ? `<div class="two"><button class="btn" data-h="triple">Triple Take</button><button class="btn" data-h="music">Mixtape</button><button class="btn" data-h="swap">Era Swap</button></div>` : ""}<button class="link" data-h="setup">Add someone who has no phone</button>`);
    on("#mix", b => { if (S.players.length < 2) return toast("You need at least 2 players"); if (T && !sure(b, "Tap again to replace these teams")) return; mixTeams(); route(); });
    on("[data-join]", b => { post(PC.row("K", T.id + "-" + (+b.dataset.join).toString(36))); route(); });
    on("[data-put]", s => { if (s.value) { post(PC.row("K", T.id + "-" + (+s.value).toString(36)), s.dataset.put); route(); } }, "change");
  }
  const needTeams = title => { shell(title, `<div class="card"><h2>${S.teams ? "You're not on a team yet" : "Make teams first"}</h2><p>${S.teams ? "Pick one and you're in." : "It takes one tap."}</p><button class="btn big" data-h="teams">Go to teams</button></div>`); };

  /* ---------- Triple Take ---------- */
  const NR = Math.floor(Q.triple.length / 5); let seenCard = {};
  function triple() {
    if (myTeam(S.teams) < 0) return needTeams("Triple Take");
    const R = S.rounds[S.rounds.length - 1], played = R ? R.r + 1 : 0, T = S.teams;
    const startBtn = played < NR ? `<button class="btn big" id="start">${R ? `Start round ${played + 1}` : "Start round 1"}</button><p class="note">This starts it for every team. ${R ? "Change teams first if you want a new mix." : ""}</p>` : `<p class="note">That was the last round. All ${NR} are done!</p>`;
    const standings = () => `<div class="card"><h2>Round ${R.r + 1} scores</h2>${R.set.teams.map((t, i) => ({ t, i, s: R.totals[i], d: R.play[i].filter(c => c.done).length })).sort((a, b) => b.s - a.s).map(x => `<div class="row"><span><b>${tname(x.i)}</b> <small>${x.d} of 5 played</small></span><b>${x.s}</b></div>`).join("")}</div>`;
    const wireStart = () => on("#start", b => { if (R && R.play.some((p, i) => R.set.teams[i].length && p.some(c => !c.done)) && !sure(b, "Some teams are still playing. Tap again")) return; post(PC.row("N", played.toString(36) + "-" + S.teams.id)); route(); });
    const ti = R ? myTeam(R.set) : -1;
    if (!R || ti < 0) { shell("Triple Take", `<div class="card"><h2>How it works</h2><ol><li>Every puzzle has one answer and three clues, each from a different era.</li><li>Each of you sees only one clue, and it's from <b>somebody else's era</b>.</li><li>Say your clue out loud or describe it. Work out what links all three.</li><li>Any teammate can type the answer. You get 5 points on the first try, then 3, then 1.</li></ol></div>${R ? `<div class="card"><p>Your team joins in from the next round.</p></div>` + standings() : ""}${startBtn}`); return wireStart(); }
    const k = R.r, play = R.play[ti], id = S.season + "." + k + "." + ti; let c = play.findIndex((x, i) => !x.done || i >= (seenCard[id] ?? play.filter(y => y.done).length)); if (c < 0) c = 5;
    if (seenCard[id] == null) seenCard[id] = c;
    if (c > 4) { shell(`Triple Take`, `<div class="card win"><h2>Round ${k + 1} done</h2><p class="huge">${R.totals[ti]} points</p><p>for ${tname(ti)}</p></div>${standings()}${startBtn}<button class="btn alt" data-h="teams">Change teams</button>`); return wireStart(); }
    const P = play[c], z = Q.triple[k * 5 + c], mem3 = R.set.teams[ti], seats = PC.split3(mem3), at = mem3.indexOf(my());
    const clue = i => `<div class="clue e${i}"><small>From ${ERA[i]}</small>${esc(z[1 + i])}</div>`;
    shell("Triple Take", `<div class="dots">${play.map((x, i) => `<i class="${i === c ? "now" : x.done ? (x.won ? "ok" : "no") : ""}"></i>`).join("")}</div><p class="tag">${tname(ti)} · Round ${k + 1}, puzzle ${c + 1} of 5</p>
      ${P.done ? `<div class="card win"><h2>${P.won ? `${P.pts} points!` : "Not this time"}</h2><p class="huge">${esc(z[0][0])}</p>${P.won ? `<p>${nm(P.by)} got it.</p>` : ""}${[0, 1, 2].map(clue).join("")}</div><button class="btn big" id="nx">${c < 4 ? "Next puzzle" : "See the scores"}</button>`
      : `<p class="lab">Your clue${seats[at].length > 1 ? "s" : ""}. Read it out, don't show it:</p>${seats[at].map(clue).join("")}
        <form id="g"><label for="ans">What links all three clues?</label><div class="inl"><input id="ans" autocomplete="off" autocapitalize="characters" maxlength="30"><button class="btn">Guess</button></div></form>
        ${P.wrong.length ? `<p class="err">Not it: ${P.wrong.map(esc).join(", ")}. ${PC.MISS - P.wrong.length} ${PC.MISS - P.wrong.length === 1 ? "try" : "tries"} left.</p>` : `<p class="note">You have 3 tries between you.</p>`}
        ${mem3.length > 1 ? `<details><summary>Teammate without their phone?</summary><p class="note">Pass them this one. Hold a button to see that person's clue.</p>${mem3.map((x, i) => x === my() ? "" : hold(`${nm(x)}'s clue`, seats[i].map(j => z[1 + j]).join("  •  "))).join("")}</details>` : ""}
        <button class="link" id="skip">Give up on this one</button>`}`);
    const say = (ok, w) => post(PC.row("P", [k.toString(36), c, ti.toString(36), ok, w.slice(0, 20)].join("-")));
    wireHolds();
    on("#g", (f, e) => { e.preventDefault(); const w = PC.norm($("#ans").value); if (!w) return; if (P.wrong.includes(w.slice(0, 20))) return toast("You tried that one"); const ok = z[0].some(a => PC.norm(a) === w); $("#ans").value = ""; say(ok ? 1 : 0, w); if (!ok) toast("Not it"); route(); }, "submit");
    on("#skip", b => { if (!sure(b, "Tap again to give up and see the answer")) return; for (let i = P.wrong.length; i < PC.MISS; i++) say(0, "gaveup" + (i + 1)); route(); });
    on("#nx", () => { seenCard[id] = c + 1; route(); });
  }

  /* ---------- Mixtape ---------- */
  const seenQ = {};
  function music(i) {
    const T = S.teams, ti = myTeam(T), R = Q.music[i], mineIn = L => L.find(g => g.set.teams[g.team].includes(my()));
    const scores = L => `<div class="card"><h2>Every team so far</h2>${[...L].sort((a, b) => b.score - a.score).map(g => `<div class="row"><span><b>${tname(g.team)}</b> <small>${g.set.teams[g.team].map(nm).join(", ")}</small></span><b>${g.score}</b></div>`).join("")}</div>`;
    if (!R) {
      if (ti < 0) return needTeams("Mixtape");
      return shell("Mixtape", `<div class="card"><p>Six questions a round, from the 70s to now, plus a few that link old songs to new ones. Everyone on ${tname(ti)} sees the same question on their own phone.</p><p><b>Talk it over first.</b> The first answer locked in counts for the whole team. 2 points each.</p></div>${Q.music.map((r, j) => { const g = mineIn(S.music[j]), n = g ? Object.keys(g.a).length : 0; return `<button class="game" data-h="music/${j}"><i>${j + 1}</i><span><b>${esc(r.name)}</b>${n === r.q.length ? `You got ${g.score} of ${r.q.length * 2}` : n ? `${n} of ${r.q.length} answered` : "Not played yet"}</span>${n < r.q.length ? "<em>Play</em>" : ""}</button>`; }).join("")}`);
    }
    const L = S.music[i], g = mineIn(L);
    if (!g && ti < 0) return needTeams("Mixtape");
    const set = g ? g.set : T, team = g ? g.team : ti, a = g ? g.a : {}, mates = set.teams[team], id = [S.season, i, set.id, team].join("."), nDone = Object.keys(a).length;
    const spoiled = g ? [] : mates.filter(x => L.some(o => o.set.teams[o.team].includes(x)));
    if (spoiled.length) return shell(esc(R.name), `<div class="card"><h2>${spoiled.map(nm).join(" and ")} already played this one</h2><p>Pick a round that's new to your whole team.</p><button class="btn big" data-h="music">See the rounds</button></div>`, "music");
    let c = R.q.findIndex((q, j) => !a[j] || j >= (seenQ[id] ?? nDone)); if (c < 0) c = R.q.length; if (seenQ[id] == null) seenQ[id] = c;
    if (c >= R.q.length) return shell(esc(R.name), `<div class="card win"><h2>${tname(team)}</h2><p class="huge">${g.score} of ${R.q.length * 2}</p></div>${scores(L)}${Q.music[+i + 1] ? `<button class="btn big" data-h="music/${+i + 1}">Next round</button>` : ""}`, "music");
    const q = R.q[c], A = a[c]; let pick = null;
    shell(esc(R.name), `<div class="dots">${R.q.map((_, j) => `<i class="${j === c ? "now" : a[j] ? (a[j].ok ? "ok" : "no") : ""}"></i>`).join("")}</div><div class="clue e${q.e}"><small>${q.e === 3 ? "Across the eras" : "From " + (q.e ? ERA[q.e] : "the 70s and 80s")}</small>${esc(q.q)}</div>
      <div class="opts">${q.o.map((o, y) => `<button class="btn alt ${A ? (y === q.a ? "right" : y === A.a ? "bad" : "") : ""}" data-o="${y}" ${A ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>
      ${A ? `<div class="card"><p><b>${A.ok ? "Yes! 2 points." : "Not quite."}</b> ${esc(q.f)}</p><p class="note">${A.by === my() ? "You" : nm(A.by)} locked in the answer.</p></div><button class="btn big" id="nx">${c < R.q.length - 1 ? "Next question" : "See the scores"}</button>` : `<button class="btn big" id="lock" disabled>Pick an answer together</button>`}`, "music");
    on("[data-o]", b => { pick = b.dataset.o; busy = true; clearTimeout(music.t); music.t = setTimeout(() => { busy = false; }, 8000); $$("[data-o]").forEach(x => x.classList.toggle("sel", x === b)); const k = $("#lock"); k.disabled = false; k.textContent = "Lock it in for the team"; });
    on("#lock", () => { clearTimeout(music.t); seenQ[id] = c; if (!(mineIn(S.music[i]) || { a: {} }).a[c]) post(PC.row("H", [i, c, set.id, team.toString(36), pick].join("-"))); route(); });
    on("#nx", () => { seenQ[id] = c + 1; scrollTo(0, 0); route(); });
    clean.push(() => clearTimeout(music.t));
  }

  /* ---------- Photo Hunt ---------- */
  const found = D => Object.values(D).filter(Boolean).length;
  function hunt() {
    const H = S.hunt, T = S.teams;
    if (!H) {
      if (!T) return needTeams("Photo Hunt");
      shell("Photo Hunt", `<div class="card"><h2>${Q.hunt.length} photos, all trip long</h2><p>Your team shares one list. Take a photo, then check it off. Most found when you leave wins.</p></div><div class="card"><h2>Teams for the hunt</h2>${T.teams.map((t, i) => `<div class="row"><span><b>${tname(i)}</b> <small>${t.map(nm).join(", ")}</small></span></div>`).join("")}<p class="note">These stay the same for the whole trip, even if you mix new teams for the other games.</p></div><button class="btn big" id="go">Start the hunt with these teams</button><button class="btn alt" data-h="teams">Change teams first</button>`);
      return on("#go", b => { if (!sure(b, "Tap again. Hunt teams can't be remixed later")) return; post(PC.row("U", T.id)); route(); });
    }
    const ti = myTeam(H.set);
    if (ti < 0) {
      shell("Photo Hunt", `<div class="card"><h2>Pick your hunt team</h2><div class="opts">${H.set.teams.map((t, i) => `<button class="btn alt" data-j="${i}">${tname(i)}: ${t.map(nm).join(", ") || "empty"}</button>`).join("")}</div></div>`);
      return on("[data-j]", b => { post(PC.row("K", H.set.id + "-" + (+b.dataset.j).toString(36))); route(); });
    }
    const D = H.done[ti];
    shell("Photo Hunt", `<div class="card"><h2>${tname(ti)}: ${found(D)} of ${Q.hunt.length} found</h2>${H.set.teams.map((t, i) => ({ t, i, s: found(H.done[i]) })).sort((a, b) => b.s - a.s).map(r => `<div class="row"><span><b>${tname(r.i)}</b> <small>${r.t.map(nm).join(", ")}</small></span><b>${r.s}</b></div>`).join("")}</div>
      <p class="note">Tap to check one off for your team. Tap again to undo. Ask before photographing anyone outside the group.</p>
      ${Q.hunt.map((h, k) => `<button class="game check ${D[k] ? "on" : ""}" role="checkbox" aria-checked="${!!D[k]}" data-k="${k}"><i>${D[k] ? "✓" : ""}</i><span><b>${esc(h)}</b>${D[k] ? "Checked off by " + nm(D[k]) : ""}</span></button>`).join("")}`);
    on("[data-k]", b => { const k = b.dataset.k, y = scrollY; post(PC.row("W", [H.set.id, ti.toString(36), k, D[k] ? 0 : 1].join("-"))); route(); scrollTo(0, y); });
  }

  /* ---------- Quick Draw ---------- */
  // Phone clocks can be off, so compare with the web server's. Its clock only shows whole seconds; several tries narrow it down.
  let skew = 0, synced = 0;
  async function syncClock() {
    if (Date.now() - synced < 10 * 60e3) return; synced = Date.now();
    let lo = -Infinity, hi = Infinity;
    for (let i = 0; i < 6; i++) {
      try {
        const a = Date.now(), r = await fetch("icon.png?" + a, { method: "HEAD", cache: "no-store" }), b = Date.now(), d = Date.parse(r.headers.get("date"));
        if (d && !+r.headers.get("age") && b - a < 3000) { const l = Math.max(lo, d - b), h = Math.min(hi, d + 1000 - a); if (l <= h) { lo = l; hi = h; } }
      } catch {}
      await new Promise(r => setTimeout(r, 170));
    }
    if (hi < Infinity) { const s = (lo + hi) / 2; skew = Math.abs(s) < 250 ? 0 : s; } else synced = 0;
  }
  const qnow = () => (Date.now() + skew - PC.EPOCH) / 1000;
  const liveQuiz = () => { const s = S.quick[S.quick.length - 1]; return s && qnow() < PC.qdEnd(s) ? s : null; };
  function banner() {
    let el = document.getElementById("live"); const s = me() && mine() && page()[0] !== "quick" && liveQuiz();
    if (!s) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("button"); el.id = "live"; el.addEventListener("click", () => go("quick")); document.body.append(el); }
    el.textContent = qnow() < s.start ? "⚡ Quick Draw is about to start. Tap to join" : "⚡ Quick Draw is on. Tap to jump in";
  }
  const MARK = ["🥥", "🍍", "🦩", "🌴"];
  let lastQuiz = null;                     // the quiz this phone just played, so its results stay up
  function quick(arg) {
    syncClock(); const s0 = liveQuiz();
    if (s0) return quizLive(s0);
    if (arg === "done" && lastQuiz) { const s = S.quick.find(x => x.id === lastQuiz); if (s) return quizEnd(s); }
    onData = () => { if (liveQuiz()) route(); else if (!busy) { onData = null; refresh(); } };
    const past = q => S.quick.filter(s => s.quiz === q && Object.keys(s.ans).length);
    shell("Quick Draw", `<div class="card"><h2>Everyone plays at once</h2><p>Get everybody onto this page, then one person starts a quiz. Ten questions, 15 seconds each. The faster you get it right, the more you score.</p></div>
      ${Q.quick.map((z, k) => { const p = past(k), w = p.length && p[0].board(99)[0]; return `<button class="game" data-q="${k}"><i>${k + 1}</i><span><b>${esc(z.name)}</b>${p.length ? `Won by ${nm(w.id)}. Replays are just for fun` : "10 questions, about 5 minutes"}</span><em>${p.length ? "Replay" : "Start"}</em></button>`; }).join("")}
      <p class="note">On the main leaderboard you get 1 point per right answer, plus 5, 3 and 1 for the top three.</p>`);
    on("[data-q]", async b => { if (b.dataset.sure == null) { b.dataset.sure = 1; b.querySelector("em").textContent = "Tap to start"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.querySelector("em").textContent = "Start"; } }, 4000); return; }
      if (liveQuiz()) return route(); post(PC.row("L", b.dataset.q + "-" + Math.ceil(qnow() + PC.QD.lead).toString(36))); route(); });
  }
  const standings = (s, i, top) => { const B = s.board(i), at = B.findIndex(x => x.id === my()), line = (x, k) => `<div class="row ${x.id === my() ? "mine" : ""}"><span><b>${k + 1}. ${nm(x.id)}</b></span><b>${x.pts.toLocaleString("en")}</b></div>`; return B.slice(0, top).map(line).join("") + (at >= top ? line(B[at], at) : "") || "<p>Nobody has scored yet.</p>"; };
  function quizEnd(s) {
    const B = s.board(99), m = B.find(x => x.id === my()), i = B.indexOf(m);
    onData = () => { if (liveQuiz()) route(); else draw(); };
    const draw = () => { const B2 = s2().board(99); shell("Final results", `<div class="card win"><p class="huge">${B2[0] && B2[0].pts ? `🏆 ${nm(B2[0].id)}` : "No winner"}</p>${B2.length ? `<p>${B2[0].ok} of ${s.n} right</p>` : ""}</div><div class="card">${standings(s2(), 99, 99)}</div>${Object.keys(s2().ans).length ? `<p class="note">The last answers can take a few seconds to arrive.</p>` : ""}<button class="btn big" id="more">Play another</button>`, "quick"); on("#more", () => go("quick")); };
    const s2 = () => S.quick.find(x => x.id === s.id) || s;
    draw();
  }
  function quizLive(s) {
    busy = true; lastQuiz = s.id; let seen = "", polled = "", tm = null, wake = null, over = false;
    const z = Q.quick[s.quiz], cur = () => S.quick.find(x => x.id === s.id), mineA = i => ((cur() || s).ans[my()] || {})[i];
    try { navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { if (over) w.release(); else wake = w; }).catch(() => {}); } catch {}
    clean.push(() => { over = true; clearInterval(tm); if (wake) wake.release().catch(() => {}); });
    // Spread the phones out a little so they don't all ask the Sheet at the same instant.
    const jitter = (PC.hash(my()) % 10) / 10;
    const draw = (p, force) => {
      const a = mineA(p.i), key = p.k + p.i + (p.k === "ask" && a ? "a" : ""); if (key === seen && !force) return; seen = key;
      const q = z.q[p.i], head = `<div class="qtop"><span>${p.i + 1} of ${s.n}</span><b id="qt"></b></div>`;
      const opts = mode => `<div class="qopts">${q.o.map((o, y) => `<button class="q${y} ${mode === "show" ? (y === q.a ? "yes" : "dim") : a ? (a.c === y ? "mine" : "dim") : ""}" data-c="${y}" ${mode === "show" || a ? "disabled" : ""}><i>${MARK[y]}</i>${esc(o)}${mode === "show" && y === q.a ? " ✓" : ""}</button>`).join("")}</div>`;
      let h = "";
      if (p.k === "lobby") h = `<div class="qmid"><p>${esc(z.name)}</p><h1>Starting in</h1><div class="count" id="qt"></div><p>${s.by === my() ? "Tell everyone to open Quick Draw now." : `${nm(s.by)} started this one. Get ready!`}</p></div>`;
      if (p.k === "read") h = `${head}<div class="qmid"><h1>${esc(q.q)}</h1><p>Answers coming up…</p></div>`;
      if (p.k === "ask") h = `${head}<div class="qbar"><i id="qb"></i></div><div class="qq"><h1>${esc(q.q)}</h1></div>${a ? `<p class="qmsg">Locked in. Hold tight!</p>` : ""}${opts("ask")}`;
      if (p.k === "show") h = `${head}<div class="qq"><h1>${a ? (a.ok ? `Yes! +${a.pts}` : "Not that one") : "Too slow!"}</h1><p>${esc(q.q)}</p></div>${opts("show")}`;
      if (p.k === "board") h = `${head}<div class="qmid"><h1>${p.i === s.n - 1 ? "Final scores coming up" : "Standings"}</h1><div class="card" id="qs">${standings(cur() || s, p.i, 5)}</div></div>`;
      app.innerHTML = `<div class="quiz ${p.k}">${h}<button class="qx" id="qx">${s.by === my() ? "End quiz" : "Leave"}</button></div>`;
      on("[data-c]", b => { const now = PC.qdPhase(s, qnow()); if (now.k !== "ask" || now.i !== p.i || mineA(p.i)) return; post(PC.row("Y", [s.id, p.i, b.dataset.c, Math.floor(now.at * 10).toString(36)].join("-"))); draw(now); });
      on("#qx", b => { if (!sure(b, s.by === my() ? "Tap again to end it for everyone" : "Tap again to leave")) return; if (s.by === my()) post(PC.row("B", s.id + "-" + Math.floor(qnow()).toString(36))); go(""); });
    };
    const step = () => {
      const c = cur(); if (!c) return route();
      s.stop = c.stop; const p = PC.qdPhase(s, qnow());
      if (p.k === "end") { clearInterval(tm); busy = false; nextPoll = Date.now() + 1500; return page()[1] === "done" ? route() : go("quick/done"); }
      draw(p);
      const t = document.getElementById("qt"); if (t) t.textContent = p.k === "lobby" || p.k === "ask" ? Math.ceil(p.left) : "";
      const bar = document.getElementById("qb"); if (bar) bar.style.transform = `scaleX(${p.left / PC.QD.ask})`;
      // Ask the Sheet once answers have had time to land, twice a question. The lobby checks more often so a stop or clash shows.
      const at = p.k === "show" && p.at > PC.QD.show - 2 + jitter ? "x" : p.k === "board" && p.at > 2 + jitter ? "y" : p.k === "lobby" ? "l" + Math.floor(p.left / 5) : "";
      nextPoll = Date.now() + 60e3; if (at && polled !== at + p.i) { polled = at + p.i; poll(); }
    };
    onData = () => { const p = PC.qdPhase(s, qnow()); const el = document.getElementById("qs"); if (el && p.k === "board") el.innerHTML = standings(cur() || s, p.i, 5); };
    tm = setInterval(step, 100); step();
  }

  // A card that hasn't come up on this phone yet, until they've all been used.
  function pickNew(store, cards, not) {
    let used = ls.get(store, []), left = cards.filter(w => !used.includes(w));
    if (!left.length) { used = used.filter(w => !cards.includes(w)); left = cards.filter(w => w !== not); }
    const w = left[Math.floor(Math.random() * left.length)]; ls.set(store, [...used, w]); return w;
  }

  /* ---------- Campfire: one phone in the middle of the table. Answers are spoken, never typed or saved ---------- */
  const ROUND = 6;
  function camp(d) {
    const one = Q.camp[d];
    if (!one && d !== "mix") return shell("Campfire", `<div class="card"><p>Put one phone in the middle. Each round is ${ROUND} cards, and everyone answers out loud. Nothing is typed, saved or scored.</p><p><b>Skip any card, no reason needed.</b> You can also just listen.</p></div>
      <button class="game teams" data-h="camp/mix"><i>🔥</i><span><b>Surprise round</b>${ROUND} cards from ${ROUND} different decks</span></button>${Q.camp.map((x, k) => `<button class="game" data-h="camp/${k}"><i>${x.i}</i><span><b>${esc(x.name)}</b>${typeof x.w[0] === "string" ? esc(x.w[0]) : esc(x.w[0][0])}</span></button>`).join("")}`);
    busy = true;
    const decks = one ? Array(ROUND).fill(one) : PC.shuffle(Q.camp, Math.random).slice(0, ROUND), names = PC.shuffle(S.players.map(p => p.name), Math.random);
    let i = 0, tm = null, card, turn = 0;
    clean.push(() => clearInterval(tm));
    const deal = () => { const w = decks[i].w.map(x => typeof x === "string" ? x : x[0]), t = pickNew("campUsed", w, card && card.t); card = { t, d: decks[i], secs: decks[i].who === "team" ? decks[i].w[w.indexOf(t)][1] : 0 }; draw(); };
    const draw = () => { clearInterval(tm); const n = names.length ? names[turn % names.length] : "";
      shell(one ? esc(one.name) : "Surprise round", `<div class="dots">${decks.map((_, j) => `<i class="${j < i ? "ok" : j === i ? "now" : ""}"></i>`).join("")}</div><div class="card camp"><p class="tag">${card.d.i} ${esc(card.d.name)}</p><h2>${esc(card.t)}</h2><p class="note">${card.d.who === "team" ? "All together" : n ? (card.d.who === "one" ? `${esc(n)}'s card. Anyone else can join in` : `${esc(n)} goes first, then whoever likes`) : "Go around the table"}</p>${card.secs ? `<button class="btn alt" id="ct">Start a ${card.secs < 120 ? card.secs + "-second" : card.secs / 60 + "-minute"} timer</button>` : ""}</div>
        <button class="btn big" id="nx">${i < ROUND - 1 ? "Next card" : "Finish the round"}</button><button class="btn alt big" id="sk">Skip, deal another</button>`, "camp");
      on("#nx", () => { turn++; if (++i >= ROUND) return end(); scrollTo(0, 0); deal(); }); on("#sk", deal);
      on("#ct", b => { b.disabled = true; const t1 = Date.now() + card.secs * 1000, tick = () => { const l = Math.ceil((t1 - Date.now()) / 1000); b.textContent = l > 0 ? `${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}` : "Time! Or keep going"; if (l <= 0) { clearInterval(tm); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {} } }; tm = setInterval(tick, 250); tick(); }); };
    const end = () => { clearInterval(tm); busy = false; shell("Campfire", `<div class="card win"><p class="huge">🔥</p><h2>That's the round</h2><p>Pass the phone to someone who hasn't picked yet.</p></div><button class="btn big" id="ag">Another round like this</button><button class="btn alt big" data-h="camp">Pick something else</button>`, "camp"); on("#ag", () => { scrollTo(0, 0); route(); }); };
    deal();
  }

  /* ---------- Face Value: needs one phone, sends nothing ---------- */
  function face(d) {
    const deck = d === "all" ? { name: "Everything", w: Q.face.flatMap(x => x.w) } : Q.face[d];
    if (!deck) return shell("Face Value", `<div class="card"><ol><li>Pick a deck. One person is the guesser.</li><li>The guesser holds the phone on their forehead, screen facing out.</li><li>Everyone else gives clues, or answers yes or no questions. Don't say the word!</li><li>Someone in the group taps <b>Got it</b> or <b>Pass</b>, so the guesser never looks.</li></ol></div>
      ${Q.face.map((x, k) => `<button class="game" data-h="face/${k}"><i>${x.i}</i><span><b>${esc(x.name)}</b>${x.w.length} cards</span></button>`).join("")}<button class="game" data-h="face/all"><i>🔀</i><span><b>Everything</b>All decks, mixed</span></button><p class="note">Just for fun: no points, and one phone is enough.</p>`);
    shell(esc(deck.name), `<div class="card"><h2>How do you want to play?</h2><p>Hand the phone to the guesser before you tap. The first word shows after a 5-second countdown.</p><button class="btn big" data-s="60">Fast: 60 seconds</button><button class="btn big" data-s="120">Longer: 2 minutes</button><button class="btn alt big" data-s="0">No timer, yes or no questions</button></div>`, "face");
    on("[data-s]", b => faceRun(d, deck, +b.dataset.s));
  }
  function faceRun(d, deck, secs) {
    busy = true; let end = 0, word = "", list = [], tm = null, over = false, wake = null, lastTap = 0;
    try { navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { if (over) w.release(); else wake = w; }).catch(() => {}); } catch {}
    const halt = () => { over = true; clearInterval(tm); removeEventListener("resize", fit); if (wake) wake.release().catch(() => {}); wake = null; };
    clean.push(halt);
    // Words this phone has shown don't come back until the deck runs out.
    const next = () => { word = pickNew("faceUsed", deck.w, word); };
    // As big as the screen allows, without splitting a word.
    function fit() { const box = document.getElementById("fw"); if (!box) return; const t = box.firstElementChild; let lo = 20, hi = 260; while (hi - lo > 2) { const m = (lo + hi) / 2; t.style.fontSize = m + "px"; if (t.scrollWidth <= box.clientWidth && t.scrollHeight <= box.clientHeight) lo = m; else hi = m; } t.style.fontSize = lo + "px"; }
    const show = () => { app.innerHTML = `<div class="face"><div class="qtop"><span>${list.filter(x => x[1]).length} right</span><b id="ft"></b><button class="qx" id="stop">Stop</button></div><div id="fw"><div>${esc(word)}</div></div><div class="pbtn"><button id="pass">Pass</button><button id="got">Got it!</button></div></div>`; fit(); tick(); lastTap = Date.now();
      on("#pass", () => tap(0)); on("#got", () => tap(1)); on("#stop", b => { if (sure(b, "Tap again")) done(); }); };
    const tap = ok => { if (over || Date.now() - lastTap < 500) return; list.push([word, ok]); try { navigator.vibrate && navigator.vibrate(ok ? 80 : 30); } catch {} next(); show(); };
    const tick = () => { if (!secs) return; const left = Math.ceil((end - Date.now()) / 1000), el = document.getElementById("ft"); if (el) { el.textContent = Math.max(0, left); el.className = left <= 10 ? "low" : ""; } if (left <= 0 && !over) done(); };
    const done = () => { halt(); busy = false; try { navigator.vibrate && navigator.vibrate([300, 100, 300]); } catch {}
      const n = list.filter(x => x[1]).length; shell("Face Value", `<div class="card win"><p class="huge">${n} right</p></div><div class="card">${list.map(([w, ok]) => `<div class="row"><span>${esc(w)}</span><b>${ok ? "✓" : "passed"}</b></div>`).join("")}<div class="row"><span>${esc(word)}</span><b>last one</b></div></div><button class="btn big" id="ag">Next guesser, same deck</button><button class="btn alt" data-h="face">Other decks</button>`, "face"); on("#ag", () => { scrollTo(0, 0); route(); }); scrollTo(0, 0); };
    const t0 = Date.now() + 5000;
    app.innerHTML = `<div class="face"><div class="qmid"><h1>Phone on your forehead</h1><div class="count" id="fc">5</div><p>Screen facing everyone else. No peeking!</p></div></div>`;
    tm = setInterval(() => { const l = Math.ceil((t0 - Date.now()) / 1000), el = document.getElementById("fc"); if (l > 0) { if (el) el.textContent = l; return; } if (el) { clearInterval(tm); end = Date.now() + secs * 1000; next(); show(); addEventListener("resize", fit); tm = setInterval(tick, 200); } }, 100);
  }

  /* ---------- Era Swap ---------- */
  const OWN = ["", "now", "mid", "mid", "old"], ERAN = { old: ERA[0], mid: ERA[1], now: ERA[2] };
  function cardsFor(T, p) {
    const turn = S.turns[T.id + p.id] != null ? ls.get("extra", 0) + 1 : 0;
    const lists = Object.keys(Q.swap).filter(e => e !== OWN[p.band]).map(e => { const a = PC.shuffle(Q.swap[e], PC.rng(T.id + e)), s = (p.rank * 8 + turn * 13) % a.length; return [...a.slice(s), ...a.slice(0, s)].map(w => ({ w, e })); });
    return lists[0].flatMap((x, i) => [x, lists[1][i]]);
  }
  function swap() {
    const T = S.teams, ti = myTeam(T); if (ti < 0) return needTeams("Era Swap");
    const done = S.turns[T.id + my()] != null, tot = T.teams.map(t => t.reduce((s, x) => s + (S.turns[T.id + x] || 0), 0));
    shell("Era Swap", `<div class="card"><h2>${done ? `You scored ${S.turns[T.id + my()]}` : "Your turn to describe"}</h2><p>Everything you get is from <b>someone else's era</b>. Describe it to ${T.teams[ti].filter(x => x !== my()).map(nm).join(" and ") || "your team"} without saying any word on the card. You have 60 seconds, and passing is free.</p>
      <button class="btn big" id="go">${done ? "Another turn, just for fun" : "Start my 60 seconds"}</button><p class="note">${done ? "Your scored turn with this team is done." : "Everyone gets one scored turn per team. Each card is 1 point for your whole team, up to 15."}</p></div>
      <div class="card"><h2>Scores with these teams</h2>${T.teams.map((t, i) => `<div class="row"><span><b>${tname(i)}</b> <small>${t.map(x => `${nm(x)}${S.turns[T.id + x] != null ? " ✓" : ""}`).join(", ")}</small></span><b>${tot[i]}</b></div>`).join("")}</div>`);
    on("#go", () => turn(T, mine(), !done));
  }
  function turn(T, p, scored) {
    busy = true; const cards = cardsFor(T, p); let i = 0, hit = 0, over = false, end = 0, list = [], wake = null;
    try { navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { if (over) w.release(); else wake = w; }).catch(() => {}); } catch {}
    const stop = () => { clearInterval(tm); busy = false; if (wake) wake.release().catch(() => {}); wake = null; };
    const draw = () => { app.innerHTML = `<div class="play e-${cards[i].e}"><div class="ptop"><b id="clk"></b><span>${hit} got</span></div><div class="big-card"><small>From ${ERAN[cards[i].e]}</small>${esc(cards[i].w)}</div><div class="pbtn"><button id="pass">Pass</button><button id="got">Got it!</button></div></div>`; clock();
      on("#pass", () => step(0)); on("#got", () => step(1)); };
    const step = ok => { if (over) return; list.push([cards[i].w, ok]); hit += ok; i = (i + 1) % cards.length; draw(); };
    const clock = () => { const el = document.getElementById("clk"), left = Math.ceil((end - Date.now()) / 1000); if (el) { el.textContent = Math.max(0, left); el.className = left <= 10 ? "low" : ""; } if (left <= 0 && !over) finish(); };
    const finish = () => { over = true; stop(); try { navigator.vibrate && navigator.vibrate([300, 100, 300]); } catch {}
      if (scored) post(PC.row("E", T.id + "-" + hit)); else ls.set("extra", ls.get("extra", 0) + 1);
      shell("Time's up!", `<div class="card win"><p class="huge">${hit}</p><p>${hit === 1 ? "card" : "cards"}${scored ? ` for your team${hit > 15 ? " (15 count)" : ""}` : ", just for fun"}</p></div><div class="card">${list.map(([w, ok]) => `<div class="row"><span>${esc(w)}</span><b>${ok ? "✓" : "passed"}</b></div>`).join("") || "<p>No cards this time.</p>"}</div><button class="btn big" id="bk">Done</button>`, "swap"); on("#bk", () => go("swap")); };
    end = Date.now() + 60000; const tm = setInterval(clock, 200); clean.push(() => { over = true; stop(); }); draw();
  }

  /* ---------- Most Likely To ---------- */
  function likely(i) {
    if (i == null || !S.likely[i]) return shell("Most Likely To", `<p class="note">Everyone votes on the same set. Votes stay secret; only the totals show. You get 2 points each time you pick the group's favourite.</p>${S.likely.map(L => `<button class="game" data-h="likely/${L.i}"><i>${L.i + 1}</i><span><b>Set ${L.i + 1}</b>${!L.open ? "See the results" : L.voted(my()) ? `Waiting for ${L.waiting.length} more` : L.started ? "Voting is open" : "Not started"}</span>${L.open && !L.voted(my()) ? "<em>Vote</em>" : ""}</button>`).join("")}`);
    const L = S.likely[i], ps = Q.likely[i], n = L.votes.findIndex(v => !v[my()]);
    if (!L.open) return shell(`Set ${+i + 1} results`, ps.map((q, j) => { const t = L.tally[j], mx = t[0] ? t[0][1] : 1; return `<div class="card"><h2>Most likely to ${esc(q)}</h2>${t.map(([x, c]) => `<div class="vote ${c === mx ? "top" : ""}"><span style="width:${c / mx * 100}%"></span><b>${nm(x)}</b><i>${c}</i></div>`).join("") || "<p>No votes.</p>"}</div>`; }).join("") + (S.likely[+i + 1] ? `<button class="btn big" data-h="likely/${+i + 1}">Next set</button>` : ""), "likely");
    if (S.players.length < 3) return shell("Most Likely To", `<div class="card"><h2>Waiting for players</h2><p>This one needs at least 3 people. Share the link so the others can join.</p></div>`, "likely");
    if (n < 0) {
      if (!L.waiting.length) { post(PC.row("S", String(i))); return route(); }
      shell(`Set ${+i + 1}`, `<div class="card"><h2>Votes are in</h2><p>Still waiting for <b>${L.waiting.map(p => esc(p.name)).join(", ")}</b>.</p><button class="btn alt" id="now">Show the results now</button></div>`, "likely");
      return on("#now", b => { if (!sure(b, "Tap again to close the voting")) return; post(PC.row("S", String(i))); route(); });
    }
    shell(`Set ${+i + 1}`, `<div class="dots">${ps.map((_, j) => `<i class="${j === n ? "now" : j < n ? "ok" : ""}"></i>`).join("")}</div><div class="card ask"><p class="lab">Who is most likely to…</p><h2>${esc(ps[n])}?</h2></div><div class="grid">${S.players.map(p => `<button class="btn alt" data-v="${p.id}">${esc(p.name)}${p.id === my() ? " (me)" : ""}</button>`).join("")}</div>`, "likely");
    on("[data-v]", b => { post(PC.row("V", `${i}-${n}-${b.dataset.v}`)); scrollTo(0, 0); route(); });
  }

  /* ---------- Trivia ---------- */
  function trivia(i) {
    if (i == null || !Q.trivia[i]) return shell("Dominican Trivia", `<p class="note">One try at each round, 2 points per right answer.</p>${Q.trivia.map((r, j) => { const T = S.trivia[j], m = T[my()], top = Object.entries(T).sort((a, b) => b[1].score - a[1].score)[0]; return `<button class="game" data-h="trivia/${j}"><i>${j + 1}</i><span><b>${esc(r.name)}</b>${m ? `You got ${m.score} of 5. Best: ${nm(top[0])}, ${top[1].score}` : `${Object.keys(T).length || "Nobody"} played so far`}</span>${m ? "" : "<em>Play</em>"}</button>`; }).join("")}`);
    const r = Q.trivia[i], T = S.trivia[i], k = `tq.${S.season}.${my()}.${i}`;
    if (T[my()]) return shell(esc(r.name), `<div class="card win"><p class="huge">${T[my()].score} of 5</p></div><div class="card"><h2>Everyone</h2>${Object.entries(T).sort((a, b) => b[1].score - a[1].score).map(([x, v]) => `<div class="row"><span>${nm(x)}</span><b>${v.score}</b></div>`).join("")}</div>${r.q.map((q, j) => `<div class="card"><p>${esc(q.q)}</p><p><b>${esc(q.o[q.a])}</b>${+T[my()].a[j] === q.a ? " ✓" : ` <small>You said ${esc(q.o[T[my()].a[j]])}</small>`}</p></div>`).join("")}${Q.trivia[+i + 1] ? `<button class="btn big" data-h="trivia/${+i + 1}">Next round</button>` : ""}`, "trivia");
    busy = true;
    let a = ls.get(k, ""), showing = false;
    const draw = () => { const j = showing ? a.length - 1 : a.length, q = r.q[j], pick = showing ? +a[j] : -1;
      shell(esc(r.name), `<div class="dots">${r.q.map((x, y) => `<i class="${y < a.length ? (+a[y] === x.a ? "ok" : "no") : y === j ? "now" : ""}"></i>`).join("")}</div><div class="card ask"><h2>${esc(q.q)}</h2></div><div class="opts">${q.o.map((o, y) => `<button class="btn alt ${showing ? (y === q.a ? "right" : y === pick ? "bad" : "") : ""}" data-o="${y}" ${showing ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>${showing ? `<div class="card"><p><b>${pick === q.a ? "Yes!" : "Not quite."}</b> ${esc(q.f)}</p></div><button class="btn big" id="nx">${a.length < 5 ? "Next" : "See how you did"}</button>` : ""}`, "trivia");
      on("[data-o]", b => { a += b.dataset.o; ls.set(k, a); showing = true; draw(); });
      on("#nx", () => { if (a.length < 5) { showing = false; draw(); } else { busy = false; post(PC.row("Q", i + "-" + a)); route(); } }); };
    if (a.length >= 5) { busy = false; post(PC.row("Q", i + "-" + a)); return route(); }
    draw();
  }

  /* ---------- Two Truths and a Lie ---------- */
  function lies(v) {
    const own = S.lies.filter(l => l.by === my());
    if (v === "new") { let lie = -1;
      shell("Your three", `<form class="card" id="f"><p>Write two true things and one lie about yourself. Then mark the lie.</p>${[0, 1, 2].map(i => `<label for="s${i}">Statement ${i + 1}</label><div class="inl"><input id="s${i}" maxlength="80" autocomplete="off"><button type="button" class="btn alt" data-l="${i}">Lie?</button></div>`).join("")}<p class="err" id="e"></p><button class="btn big">Send it in</button><p class="note">You can't change it after this.</p></form>`, "lies"); busy = true;
      on("[data-l]", b => { lie = +b.dataset.l; $$("[data-l]").forEach(x => { x.classList.toggle("bad", x === b); x.textContent = x === b ? "The lie" : "Lie?"; }); });
      return on("#f", (f, e) => { e.preventDefault(); const s = [0, 1, 2].map(i => $("#s" + i).value.trim()); if (s.some(x => !x)) return $("#e").textContent = "Fill in all three."; if (lie < 0) return $("#e").textContent = "Mark which one is the lie."; const d = PC.docRows("L", JSON.stringify([...s, lie])); if (!d) return $("#e").textContent = "That's a bit long. Shorten it a little."; busy = false; post(d.games); toast("You're in"); go("lies"); }, "submit"); }
    const todo = S.lies.filter(l => l.by !== my() && l.g[my()] == null), done = S.lies.filter(l => l.by === my() || l.g[my()] != null);
    shell("Two Truths and a Lie", `${own.length ? "" : `<div class="card"><h2>Add yours</h2><p>You get 2 points for everyone you fool, and 3 for each lie you catch.</p><button class="btn big" data-h="lies/new">Write my three</button></div>`}
      ${todo.map(l => `<div class="card"><h2>Which one is ${nm(l.by)}'s lie?</h2><div class="opts">${l.s.map((s, i) => `<button class="btn alt" data-d="${l.id}" data-i="${i}">${esc(s)}</button>`).join("")}</div></div>`).join("") || (S.lies.length > own.length ? "" : `<p class="note">Nobody else has added theirs yet.</p>`)}
      ${done.map(l => { const g = Object.entries(l.g), fool = g.filter(x => x[1] !== l.lie); return `<div class="card"><h2>${l.by === my() ? "Yours" : nm(l.by)}</h2>${l.s.map((s, i) => `<p class="${i === l.lie ? "lie" : ""}">${i === l.lie ? "<b>Lie:</b> " : "True: "}${esc(s)}</p>`).join("")}<p class="note">${l.by === my() ? "" : l.g[my()] === l.lie ? "You caught it. " : "You were fooled. "}${g.length ? `Fooled ${fool.length} of ${g.length}${fool.length ? ": " + fool.map(x => nm(x[0])).join(", ") : ""}.` : "No guesses yet."}</p></div>`; }).join("")}
      ${own.length && own.length < 3 ? `<button class="btn alt" data-h="lies/new">Write another three</button>` : ""}`);
    on("[data-d]", b => { const l = S.lies.find(x => x.id === b.dataset.d); post(PC.row("F", l.id + "-" + b.dataset.i)); toast(+b.dataset.i === l.lie ? "You caught the lie! 3 points" : "Fooled you!"); route(); });
  }

  /* ---------- Closest Guess ---------- */
  function bets() {
    const vis = S.bets.filter(b => b.day <= day()), open = vis.filter(b => !b.ans).reverse(), shut = vis.filter(b => b.ans).sort((a, b) => b.ans.t - a.ans.t);
    shell("Closest Guess", `<p class="note">Guess before it happens. Guesses stay hidden until someone enters the real number. Closest gets 10 points, next closest 5.</p>
      ${open.map(b => `<div class="card"><p class="tag">${b.by ? "From " + nm(b.by) : "Day " + (b.day + 1)}</p><h2>${esc(b.q)}</h2><form class="inl" data-g="${b.id}"><input id="g${b.id}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="7" aria-label="Your guess" placeholder="${b.g[my()] != null ? "Your guess: " + b.g[my()] : "Your guess"}"><button class="btn">${b.g[my()] != null ? "Change" : "Guess"}</button></form><p class="note">${Object.keys(b.g).length ? "In so far: " + Object.keys(b.g).map(nm).join(", ") : "No guesses yet"}</p><details><summary>It happened. Enter the real number</summary><form class="inl" data-a="${b.id}"><input id="a${b.id}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="7" aria-label="Real number"><button class="btn alt">Close it</button></form></details></div>`).join("") || `<p class="note">${day() < 0 ? "The first ones open on day 1." : "No open guesses right now."}</p>`}
      <form class="card" id="nb"><h2>Add your own</h2><label for="nq">A question with a number for an answer</label><input id="nq" maxlength="120" autocomplete="off" placeholder="How many flamingos will we see tomorrow?"><button class="btn">Add it</button></form>
      ${shut.map(b => `<div class="card"><h2>${esc(b.q)}</h2><p class="huge">${b.ans.v}</p>${b.rank.map(x => `<div class="row"><span>${nm(x.id)} <small>said ${x.v}</small></span><b>${x.pts ? "+" + x.pts : ""}</b></div>`).join("") || "<p>Nobody guessed.</p>"}<details><summary>Wrong number? Fix it</summary><form class="inl" data-a="${b.id}"><input id="a${b.id}" type="text" inputmode="numeric" maxlength="7" aria-label="Real number"><button class="btn alt">Fix</button></form></details></div>`).join("")}`);
    const num = f => { const v = f.querySelector("input").value.replace(/[,\s]/g, ""); if (!/^\d{1,7}$/.test(v)) { toast("Type a whole number"); return null; } f.querySelector("input").value = ""; return +v; };
    on("[data-g]", (f, e) => { e.preventDefault(); const v = num(f); if (v == null) return; post(PC.row("G", f.dataset.g + "-" + v)); toast("Guess saved"); route(); }, "submit");
    on("[data-a]", (f, e) => { e.preventDefault(); const v = num(f); if (v == null) return; post(PC.row("A", f.dataset.a + "-" + v)); route(); }, "submit");
    on("#nb", (f, e) => { e.preventDefault(); const t = $("#nq").value.trim(); if (t.length < 5) return toast("Type a question first"); const d = PC.docRows("B", t); if (!d) return toast("Too long. Shorten it a little"); $("#nq").value = ""; post(d.games); route(); }, "submit");
  }

  /* ---------- Secret Missions ---------- */
  function missions() {
    const d = today(), N = Q.missions.length, block = (k, head) => { const m = (S.missions[k] || {})[my()];
      if (!m) return k === d ? `<div class="card"><h2>${head}</h2><p>Do it without anyone noticing it's a mission. You get 10 points if you pull it off. If you're caught, you lose 5 and whoever caught you gets 5.</p><button class="btn big" id="deal">Get my mission</button></div>` : "";
      return `<div class="card"><h2>${head}</h2>${hold("Hold to see your mission", Q.missions[m.i], "mission")}${m.res ? `<p><b>${m.res === "d" ? "Done! +10" : `Caught by ${nm(m.who)}. −5`}</b></p><button class="link" data-undo="${k}">Change that</button>` : `<div class="two"><button class="btn" data-done="${k}">I did it</button><select data-c="${k}" aria-label="Who caught you?"><option value="">I got caught by…</option>${S.players.filter(p => p.id !== my()).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></div>${m.n < 2 ? `<button class="link" data-sw="${k}">Swap it (once a day)</button>` : ""}`}</div>`; };
    const past = Object.keys(S.missions).filter(k => +k < d).sort((a, b) => b - a);
    shell("Secret Missions", day() < 0 ? `<div class="card"><h2>Starts on day 1</h2></div>` : `${block(d, `Day ${d + 1} mission`)}${d > 0 && (S.missions[d - 1] || {})[my()] && !S.missions[d - 1][my()].res ? block(d - 1, "Yesterday's mission") : ""}
      <p class="note">Think someone's on a mission? Call it out. If you're right, they have to own up.</p>
      ${past.map(k => `<div class="card"><h2>Day ${+k + 1}, revealed</h2>${Object.entries(S.missions[k]).filter(([x]) => S.byId[x] && !(x === my() && !S.missions[k][x].res)).map(([x, m]) => `<p><b>${nm(x)}:</b> ${esc(Q.missions[m.i])} <small>${m.res === "d" ? "Did it" : m.res === "c" ? `Caught by ${nm(m.who)}` : "Never finished"}</small></p>`).join("")}</div>`).join("")}`);
    wireHolds();
    on("#deal", () => { post(PC.row("M", d + "-" + PC.missionFor(S, mine(), d, N))); route(); });
    on("[data-sw]", b => { if (!sure(b, "Tap again to swap it for good")) return; const k = b.dataset.sw; post(PC.row("M", k + "-" + (S.missions[k][my()].i + 22) % N)); route(); });
    on("[data-done]", b => { post(PC.row("R", b.dataset.done + "-d")); toast("Sneaky! +10"); route(); });
    on("[data-c]", s => { if (s.value) { post(PC.row("R", s.dataset.c + "-c-" + s.value)); route(); } }, "change");
    on("[data-undo]", b => { post(PC.row("R", b.dataset.undo + "-n")); route(); });
  }

  /* ---------- leaderboard, setup ---------- */
  function board() {
    let rank = 0, prev = null; const list = [...S.players].sort((a, b) => b.total - a.total || a.rank - b.rank);
    shell("Leaderboard", `<div class="card">${list.map((p, i) => { if (p.total !== prev) { rank = i + 1; prev = p.total; } return `<details class="lb ${p.id === my() ? "me" : ""}"><summary><i>${rank}</i><b>${esc(p.name)}</b><strong>${p.total}</strong></summary>${Object.keys(GAMES).filter(g => g in p.pts).map(g => `<div class="row"><span>${GAMES[g].n}</span><b>${p.pts[g]}</b></div>`).join("")}</details>`; }).join("") || "<p>Nobody has joined yet.</p>"}</div><p class="note">Tap a name to see where the points came from. In team games, everyone on the team gets the team's points.</p>`);
  }
  function setup() {
    let band = 0;
    shell("Players and reset", `<form class="card" id="f"><h2>Add someone who has no phone</h2><label for="an">First name</label><input id="an" maxlength="16" autocomplete="off"><div class="seg">${[1, 2, 3, 4].map(b => `<button type="button" data-b="${b}">${BANDS[b]}</button>`).join("")}</div><button class="btn">Add</button><p class="note">They can play on your phone: use Switch player on the home page.</p></form>
      <div class="card"><h2>Players</h2>${S.players.map(p => `<div class="row"><span>${esc(p.name)} <small>${BANDS[p.band]}</small></span><button class="link" data-x="${p.id}">Remove</button></div>`).join("")}</div>
      <div class="card"><h2>Start over</h2><p>Clears all points, teams, votes and answers for everybody. Players stay. This can't be undone.</p><label for="rs">Type RESET to confirm</label><div class="inl"><input id="rs" autocomplete="off" autocapitalize="characters"><button class="btn bad" id="rb">Clear it all</button></div></div>`);
    on(".seg button", b => { band = +b.dataset.b; $$(".seg button").forEach(x => x.classList.toggle("on", x === b)); });
    on("#f", (f, e) => { e.preventDefault(); const n = PC.cleanName($("#an").value); if (!n || !band) return toast("Name and age, please"); if (S.byId[PC.pid(n)]) return toast("That name is taken"); $("#an").value = ""; post(PC.row("J", String(band)), n); toast(n + " is in"); route(); }, "submit");
    on("[data-x]", b => { if (!sure(b, "Tap again to remove")) return; post(PC.row("X", b.dataset.x)); route(); });
    on("#rb", () => { if ($("#rs").value.trim().toUpperCase() !== "RESET") return toast("Type RESET first"); $("#rs").value = ""; post(PC.row("Z", "reset")); toast("Fresh start"); go(""); });
  }

  const PAGES = { triple, music, hunt, quick, face, camp, swap, likely, trivia, lies, bets, missions, teams, board, setup, who: () => signIn(true) };
  function route(quiet) {
    clean.forEach(f => f()); clean = []; busy = false; onData = null;
    const [p, a] = page();
    if (!me() || !mine()) { signIn(false); return; }
    (Object.hasOwn(PAGES, p) ? PAGES[p] : home)(a);
    banner();
    if (!quiet) { const h = app.querySelector("h1"); if (h) { h.tabIndex = -1; } }
  }
  addEventListener("hashchange", () => { scrollTo(0, 0); route(); nextPoll = Math.min(nextPoll, Date.now() + 500); });
  rebuild(); route(); syncClock(); setInterval(banner, 1000);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
