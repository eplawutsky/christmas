/* The five games. Each has render(el, game, ctx) and check(game). */
(function () {
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clean = s => String(s || "").toUpperCase().replace(/[^A-Z]/g, "");
  // Greek capitals are written without accents, which the 'el' locale handles.
  const isGreek = s => /[\u0370-\u03FF\u1F00-\u1FFF]/.test(s);
  const upper = s => { s = String(s).trim(); return isGreek(s) ? s.toLocaleUpperCase("el").normalize("NFD").replace(/[\u0301\u0342]/g, "").normalize("NFC") : s.toUpperCase(); };

  /* ---------- shared on-screen keyboard ---------- */
  const LAYOUTS = { en: ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], el: ["ΕΡΤΥΘΙΟΠ", "ΑΣΔΦΓΗΞΚΛ", "ΖΧΨΩΒΝΜ"] };
  const ALPHA = { en: /^[A-Z]$/, el: /^[Α-Ω]$/ };
  const langOf = g => g.language || (isGreek(g.answer || "") ? "el" : "en");
  const wordOf = (w, lang) => upper(w).replace(lang === "el" ? /[^Α-Ω]/g : /[^A-Z]/g, "");
  function keyboard(el, onKey, extra, lang = "en") {
    const rows = LAYOUTS[lang];
    el.innerHTML = `<div class="kb">${rows.map((r, i) => `<div class="kr">${i === 2 ? `<button class="wide" data-k="ENTER">${extra || "Enter"}</button>` : ""}${[...r].map(k => `<button data-k="${k}" aria-label="${k}">${k}</button>`).join("")}${i === 2 ? `<button class="wide" data-k="BACK" aria-label="Delete">⌫</button>` : ""}</div>`).join("")}</div>`;
    el.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (b) onKey(b.dataset.k); });
    return {
      paint(colors) { el.querySelectorAll("button[data-k]").forEach(b => { b.classList.remove("hit", "near", "miss"); if (colors[b.dataset.k]) b.classList.add(colors[b.dataset.k]); }); }
    };
  }
  function physical(key, lang = "en") {
    if (key === "Enter") return "ENTER";
    if (key === "Backspace") return "BACK";
    const u = key.length === 1 ? upper(key) : "";
    if (ALPHA[lang].test(u)) return u;
    return null;
  }

  /* ============ 1. WORD GUESS ============ */
  // Real-word lists (words/en-5.txt etc.), loaded once per language and length.
  // If a list can't load (offline), every guess is accepted rather than blocking play.
  const lists = {};
  function wordList(lang, L) {
    const k = lang + "-" + L;
    return lists[k] || (lists[k] = fetch(`words/${k}.txt`).then(r => r.ok ? r.text() : Promise.reject()).then(t => new Set(t.split("\n"))).catch(() => null));
  }
  function score(guess, answer) {
    const res = Array(answer.length).fill("miss"), left = {};
    [...answer].forEach((ch, i) => { if (guess[i] === ch) res[i] = "hit"; else left[ch] = (left[ch] || 0) + 1; });
    [...guess].forEach((ch, i) => { if (res[i] !== "hit" && left[ch]) { res[i] = "near"; left[ch]--; } });
    return res;
  }
  const wordguess = {
    icon: `<svg viewBox="0 0 40 40"><rect x="2" y="12" width="11" height="11" rx="2" fill="#2e8b57"/><rect x="14.5" y="12" width="11" height="11" rx="2" fill="#e0a526"/><rect x="27" y="12" width="11" height="11" rx="2" fill="#7d8783"/></svg>`,
    color: "#e6f4ec",
    how: "Type a word and press Enter. Green means right letter, right spot. Gold means the letter is in the word somewhere else. Grey means it isn't in the word.",
    render(el, g, ctx) {
      const lang = langOf(g), ans = wordOf(g.answer, lang), L = ans.length, T = g.tries || 6;
      const st = ctx.state || { guesses: [] };
      let cur = "", over = !!ctx.result;
      el.innerHTML = `<div class="wg" style="grid-template-rows:repeat(${T},auto)">${Array.from({ length: T }, () => `<div class="wr" style="grid-template-columns:repeat(${L},auto)">${"<div class='t'></div>".repeat(L)}</div>`).join("")}</div><div class="msg"></div><div class="kbh"></div>`;
      const rowsEl = el.querySelectorAll(".wr"), msg = $(".msg", el);
      const kb = keyboard($(".kbh", el), key, "Enter", lang);
      let dict, busy = false; const dictP = wordList(lang, L).then(d => dict = d);
      const shake = () => { const r = rowsEl[st.guesses.length]; r.classList.remove("shake"); void r.offsetWidth; r.classList.add("shake"); };
      function draw() {
        const colors = {}, rank = { hit: 3, near: 2, miss: 1 };
        rowsEl.forEach((r, i) => {
          const g2 = st.guesses[i], tiles = r.children;
          const sc = g2 ? score(g2, ans) : null;
          for (let j = 0; j < L; j++) {
            const ch = g2 ? g2[j] : (i === st.guesses.length ? cur[j] || "" : "");
            tiles[j].textContent = ch;
            tiles[j].className = "t" + (sc ? " " + sc[j] : ch ? " f" : "");
            if (sc && (!colors[ch] || rank[sc[j]] > rank[colors[ch]])) colors[ch] = sc[j];
          }
        });
        kb.paint(colors);
      }
      function key(k) {
        if (over) return;
        if (k === "BACK") cur = cur.slice(0, -1);
        else if (k === "ENTER") {
          if (cur.length < L) { msg.textContent = lang === "el" ? `Χρειάζεται ${L} γράμματα` : `Needs ${L} letters`; shake(); return; }
          if (dict === undefined) { if (!busy) { busy = true; dictP.then(() => { busy = false; key("ENTER"); }); } return; }
          if (dict && cur !== ans && !dict.has(cur)) { msg.textContent = lang === "el" ? "Δεν είναι στη λίστα λέξεων" : "Not in word list"; shake(); return; }
          st.guesses.push(cur); cur = ""; ctx.save(st);
          const n = st.guesses.length, won = st.guesses[n - 1] === ans;
          if (won || n >= T) {
            over = true; draw();
            const share = st.guesses.map(x => score(x, ans).map(s => ({ hit: "🟩", near: "🟨", miss: "⬛" }[s])).join("")).join("\n");
            ctx.finish({ points: won ? Math.max(4, 20 - 4 * Math.max(0, n - 2)) : 0, solved: won, detail: won ? `${n}/${T}` : `X/${T}`, share, reveal: won ? "" : `The word was ${ans}.` });
            return;
          }
        } else if (cur.length < L) cur += k;
        msg.textContent = ""; draw();
      }
      ctx.onKey(e => { const k = physical(e.key, lang); if (k) key(k); });
      draw();
    },
    check(g) {
      const lang = langOf(g), a = wordOf(g.answer, lang), p = [];
      if (a.length < 4 || a.length > 7) p.push("The answer should be 4 to 7 letters.");
      const tag = "wl" + Math.random().toString(36).slice(2);
      if (!p.length) wordList(lang, a.length).then(d => { const e = document.getElementById(tag); if (e) e.textContent = !d ? "Couldn't load the word list." : d.has(a) ? "In the word list ✓" : "Not in the word list. That's fine: the answer is always accepted, but players can't use it as a guess in other puzzles."; });
      return { problems: p, preview: `<pre>Answer: ${esc(a)}  (${a.length} letters, ${g.tries || 6} tries${lang === "el" ? ", Greek keyboard" : ""})</pre><p class="note" id="${tag}"></p>` };
    }
  };

  /* ============ 2. MINI CROSSWORD ============ */
  function parseMini(g) {
    const grid = (g.grid || []).map(r => String(r).toUpperCase());
    const H = grid.length, W = Math.max(...grid.map(r => r.length));
    const blk = (y, x) => y < 0 || x < 0 || y >= H || x >= W || grid[y][x] === "#" || !grid[y][x];
    const nums = {}, entries = [];
    let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (blk(y, x)) continue;
      const a = blk(y, x - 1) && !blk(y, x + 1), d = blk(y - 1, x) && !blk(y + 1, x);
      if (a || d) { n++; nums[y * W + x] = n; }
      if (a) { const cells = []; for (let xx = x; !blk(y, xx); xx++) cells.push(y * W + xx); entries.push({ dir: "across", num: n, cells }); }
      if (d) { const cells = []; for (let yy = y; !blk(yy, x); yy++) cells.push(yy * W + x); entries.push({ dir: "down", num: n, cells }); }
    }
    const sol = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sol.push(blk(y, x) ? null : grid[y][x]);
    const clueMap = { across: {}, down: {} };
    for (const d of ["across", "down"]) for (const [k, v] of Object.entries(g[d] || {})) clueMap[d][clean(k)] = v;
    entries.forEach(e => { e.answer = e.cells.map(c => sol[c]).join(""); e.clue = clueMap[e.dir][e.answer]; });
    return { H, W, sol, nums, entries, clueMap, grid };
  }
  const mini = {
    icon: `<svg viewBox="0 0 40 40"><rect x="3" y="3" width="34" height="34" rx="3" fill="#fff" stroke="#14231d" stroke-width="2"/><path d="M14.3 3v34M25.6 3v34M3 14.3h34M3 25.6h34" stroke="#14231d" stroke-width="1.5"/><rect x="3" y="3" width="11.3" height="11.3" fill="#14231d"/><rect x="25.6" y="25.6" width="11.4" height="11.4" fill="#14231d"/></svg>`,
    color: "#e3f2f8",
    how: "Tap a square to pick it. Tap it again, or tap the blue clue bar, to switch between across and down. Typing skips squares you've already filled, and backspace erases the last letter you typed. The clock is running.",
    timed: true,
    render(el, g, ctx) {
      const P = parseMini(g), { H, W, sol, nums, entries } = P;
      const st = ctx.state || { letters: sol.map(s => (s ? "" : null)), checks: 0 };
      let over = !!ctx.result, dir = "across", cur = sol.findIndex(s => s);
      const bad = new Set();
      let typed = []; // squares filled by typing, newest last (for backspace)
      el.innerHTML = `<div class="xw" style="grid-template-columns:repeat(${W},minmax(0,1fr))">${sol.map((s, i) => s ? `<button class="c" data-i="${i}" aria-label="square">${nums[i] ? `<span class="num">${nums[i]}</span>` : ""}<span class="v"></span></button>` : `<div class="c blk"></div>`).join("")}</div>
        <div class="cluebar"><button data-m="-1" aria-label="Previous clue">‹</button><div class="ct"></div><button data-m="1" aria-label="Next clue">›</button></div>
        <div class="msg"></div><div class="kbh"></div>
        <div class="row over-hide" style="justify-content:center;margin-top:10px"><button class="btn small alt" data-a="check">Check letters (−5)</button><button class="btn small alt" data-a="give">Give up</button></div>
        <div class="card clues"><div><b>Across</b><ol>${entries.filter(e => e.dir === "across").map(e => `<li data-e="${entries.indexOf(e)}"><b>${e.num}</b>${esc(e.clue || "")}</li>`).join("")}</ol></div><div><b>Down</b><ol>${entries.filter(e => e.dir === "down").map(e => `<li data-e="${entries.indexOf(e)}"><b>${e.num}</b>${esc(e.clue || "")}</li>`).join("")}</ol></div></div>`;
      const cells = el.querySelectorAll(".xw .c"), msg = $(".msg", el);
      const entryOf = (i, d) => entries.find(e => e.dir === d && e.cells.includes(i));
      function curEntry() { return entryOf(cur, dir) || entryOf(cur, dir === "across" ? "down" : "across"); }
      function draw() {
        const e = curEntry(); if (e) dir = e.dir;
        cells.forEach((c, i) => {
          if (!sol[i]) return;
          c.querySelector(".v").textContent = over && !st.letters[i] ? sol[i] : st.letters[i] || "";
          c.classList.toggle("cur", !over && i === cur);
          c.classList.toggle("word", !over && e && e.cells.includes(i) && i !== cur);
          c.classList.toggle("bad", bad.has(i));
        });
        $(".xw", el).classList.toggle("won", over);
        $(".ct", el).innerHTML = e ? `<b>${e.num}${e.dir === "across" ? "A" : "D"}</b>${esc(e.clue || "")}` : "";
        el.querySelectorAll(".clues li").forEach(li => li.classList.toggle("on", entries[li.dataset.e] === e));
      }
      function moveEntry(step) {
        const e = curEntry(); let k = entries.indexOf(e);
        const order = [...entries.filter(x => x.dir === "across"), ...entries.filter(x => x.dir === "down")];
        k = (order.indexOf(e) + step + order.length) % order.length;
        const ne = order[k]; dir = ne.dir; cur = ne.cells.find(c => !st.letters[c]) ?? ne.cells[0]; draw();
      }
      function complete() {
        if (st.letters.some((l, i) => sol[i] && !l)) return;
        if (st.letters.every((l, i) => !sol[i] || l === sol[i])) {
          over = true; draw();
          const s = ctx.elapsed(), pts = Math.max(7, 20 - Math.floor(s / 30) - 2 * st.checks);
          ctx.finish({ points: pts, solved: true, detail: `${ctx.fmt(s)}${st.checks ? `, ${st.checks} check${st.checks > 1 ? "s" : ""}` : ""}`, share: `Mini solved in ${ctx.fmt(s)}` });
        } else msg.textContent = "Every square is filled, but something isn't right yet.";
      }
      function key(k) {
        if (over) return;
        const e = curEntry(); if (!e) return;
        const pos = e.cells.indexOf(cur);
        if (k === "BACK") {
          while (typed.length && !st.letters[typed[typed.length - 1].i]) typed.pop();
          if (typed.length) {
            // erase the last square typed, and go back to it in the direction it was typed
            const t = typed.pop(); cur = t.i; dir = t.dir; st.letters[cur] = "";
          } else if (st.letters[cur]) st.letters[cur] = "";
          else if (pos > 0) { cur = e.cells[pos - 1]; st.letters[cur] = ""; }
          bad.delete(cur);
        } else if (k === "ENTER") { moveEntry(1); return; }
        else {
          st.letters[cur] = k; bad.delete(cur); typed.push({ i: cur, dir: e.dir });
          // next empty square in this word (after this one, then from its start)
          const empty = c => !st.letters[c];
          let nx = e.cells.slice(pos + 1).find(empty) ?? e.cells.slice(0, pos).find(empty);
          if (nx == null) {
            // word done: first empty square of the next unfinished word
            const order = [...entries.filter(x => x.dir === dir), ...entries.filter(x => x.dir !== dir)];
            const start = order.indexOf(e);
            for (let j = 1; j <= order.length && nx == null; j++) { const w = order[(start + j) % order.length]; const c = w.cells.find(empty); if (c != null) { nx = c; dir = w.dir; } }
          }
          if (nx != null) cur = nx;
        }
        msg.textContent = ""; ctx.save(st); draw(); complete();
      }
      el.addEventListener("click", ev => {
        const c = ev.target.closest(".xw .c[data-i]");
        if (c && !over) { const i = +c.dataset.i; if (i === cur) dir = dir === "across" ? "down" : "across"; cur = i; if (!entryOf(cur, dir)) dir = dir === "across" ? "down" : "across"; typed = []; draw(); return; }
        if (ev.target.closest(".cluebar .ct") && !over) { const o = dir === "across" ? "down" : "across"; if (entryOf(cur, o)) { dir = o; draw(); } return; }
        const m = ev.target.closest("[data-m]"); if (m && !over) moveEntry(+m.dataset.m);
        const li = ev.target.closest(".clues li"); if (li && !over) { const e = entries[li.dataset.e]; dir = e.dir; typed = []; cur = e.cells.find(x => !st.letters[x]) ?? e.cells[0]; draw(); }
        const a = ev.target.closest("[data-a]"); if (!a || over) return;
        if (a.dataset.a === "check") {
          st.checks++; st.letters.forEach((l, i) => { if (l && l !== sol[i]) bad.add(i); });
          msg.textContent = bad.size ? `${bad.size} letter${bad.size > 1 ? "s" : ""} to fix` : "So far so good!"; ctx.save(st); draw();
        }
        if (a.dataset.a === "give") {
          if (a.dataset.sure) { over = true; draw(); ctx.finish({ points: 0, solved: false, detail: "gave up", share: "Mini: gave up", reveal: "Here's the finished grid." }); }
          else { a.dataset.sure = 1; a.textContent = "Tap again to give up"; }
        }
      });
      keyboard($(".kbh", el), key, "Next");
      ctx.onKey(e => { const k = physical(e.key); if (k) key(k); if (e.key === " ") { dir = dir === "across" ? "down" : "across"; draw(); e.preventDefault(); } });
      draw();
    },
    check(g) {
      const P = parseMini(g), p = [];
      const lens = new Set(P.grid.map(r => r.length));
      if (lens.size > 1) p.push("Rows aren't all the same length.");
      if (P.grid.some(r => /[^A-Z#]/.test(r))) p.push("The grid should only have letters and #.");
      P.entries.forEach(e => { if (!e.clue) p.push(`No clue for ${e.num}-${e.dir === "across" ? "Across" : "Down"} (${e.answer}).`); });
      for (const d of ["across", "down"]) for (const k of Object.keys(P.clueMap[d])) if (!P.entries.some(e => e.dir === d && e.answer === k)) p.push(`The ${d} clue for "${k}" doesn't match any ${d} answer in the grid.`);
      const list = d => P.entries.filter(e => e.dir === d).map(e => `${String(e.num).padStart(2)}. ${e.answer.padEnd(8)} ${e.clue || "(missing)"}`).join("\n");
      return { problems: p, preview: `<pre>${esc(P.grid.join("\n"))}\n\nACROSS\n${esc(list("across"))}\n\nDOWN\n${esc(list("down"))}</pre>` };
    }
  };

  /* ============ 3. FOUR GROUPS ============ */
  const groups = {
    icon: `<svg viewBox="0 0 40 40">${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${2 + c * 9.3}" y="${2 + r * 9.3}" width="8" height="8" rx="2" fill="${["#f2c14e", "#6cbf84", "#86c5e3", "#e07a8a"][r]}"/>`).join("")).join("")}</svg>`,
    color: "#fdf3dc",
    how: "Pick four words that share something, then press Submit. Watch out for words that seem to fit more than one group.",
    render(el, g, ctx) {
      const G = g.groups.map(x => ({ level: x.level, name: x.name, words: x.words.map(upper) })).sort((a, b) => a.level - b.level);
      const maxM = g.mistakes || 4;
      const st = ctx.state || { solved: [], mistakes: 0, guesses: [], order: Gen.shuffle(G.flatMap(x => x.words), Math.random) };
      let sel = [], over = !!ctx.result;
      const lvOf = w => G.find(x => x.words.includes(w)).level;
      el.innerHTML = `<div class="gg"></div><div class="lives"></div><div class="msg"></div>
        <div class="row" style="justify-content:center"><button class="btn small alt" data-a="shuffle">Shuffle</button><button class="btn small alt" data-a="clear">Deselect</button><button class="btn" data-a="go">Submit</button></div>`;
      const grid = $(".gg", el), msg = $(".msg", el);
      function draw() {
        const shownLv = over ? G.map(x => x.level) : st.solved;
        const solvedHtml = shownLv.map(lv => { const x = G.find(y => y.level === lv); return `<div class="solved lv${lv}"><b>${esc(upper(x.name))}</b><span>${x.words.map(esc).join(", ")}</span></div>`; }).join("");
        const loose = st.order.filter(w => !shownLv.includes(lvOf(w)));
        grid.innerHTML = solvedHtml + loose.map(w => `<button data-w="${esc(w)}" class="${sel.includes(w) ? "sel" : ""} ${w.length >= 12 ? "l3" : w.length >= 10 ? "l2" : w.length >= 8 ? "l1" : ""}">${esc(w)}</button>`).join("");
        // long words: shrink the text until it fits on one line
        grid.querySelectorAll("button[data-w]").forEach(b => { let f = parseFloat(getComputedStyle(b).fontSize); while (b.scrollWidth > b.clientWidth && f > 7) { f -= 0.5; b.style.fontSize = f + "px"; } });
        $(".lives", el).innerHTML = over ? "" : `Mistakes left: ${Array.from({ length: maxM }, (_, i) => `<i class="${i < maxM - st.mistakes ? "" : "gone"}"></i>`).join("")}`;
        el.querySelector("[data-a=go]").disabled = over || sel.length !== 4;
        el.querySelectorAll("[data-a]").forEach(b => b.style.display = over ? "none" : "");
      }
      function end(won) {
        over = true; draw();
        const emo = { 1: "🟨", 2: "🟩", 3: "🟦", 4: "🟥" };
        const share = st.guesses.map(gs => gs.map(w => emo[lvOf(w)]).join("")).join("\n");
        const n = st.solved.length;
        ctx.finish({ points: Math.round((10 * n + (won ? 5 * (maxM - st.mistakes) : 0)) / 3), solved: won, detail: won ? `${st.mistakes} mistake${st.mistakes === 1 ? "" : "s"}` : `${n}/4 groups`, share, reveal: won ? "" : "Here are all four groups." });
      }
      el.addEventListener("click", e => {
        if (over) return;
        const b = e.target.closest("button[data-w]");
        if (b) { const w = b.dataset.w; sel = sel.includes(w) ? sel.filter(x => x !== w) : sel.length < 4 ? [...sel, w] : sel; msg.textContent = ""; draw(); return; }
        const a = e.target.closest("[data-a]"); if (!a) return;
        if (a.dataset.a === "shuffle") { const loose = st.order.filter(w => !st.solved.includes(lvOf(w))); Gen.shuffle(loose, Math.random); st.order = [...st.order.filter(w => st.solved.includes(lvOf(w))), ...loose]; ctx.save(st); draw(); }
        if (a.dataset.a === "clear") { sel = []; draw(); }
        if (a.dataset.a === "go" && sel.length === 4) {
          const key = [...sel].sort().join("|");
          if (st.guesses.some(gs => [...gs].sort().join("|") === key)) { msg.textContent = "You already tried that one."; return; }
          st.guesses.push([...sel]);
          const counts = {}; sel.forEach(w => { const l = lvOf(w); counts[l] = (counts[l] || 0) + 1; });
          const top = +Object.keys(counts).reduce((a, b) => counts[a] >= counts[b] ? a : b), cnt = counts[top];
          if (cnt === 4) { st.solved.push(top); sel = []; msg.textContent = ""; ctx.save(st); if (st.solved.length === 4) return end(true); draw(); }
          else {
            st.mistakes++; msg.textContent = cnt === 3 ? "One away…" : "Not a group.";
            grid.classList.remove("shake"); void grid.offsetWidth; grid.classList.add("shake");
            ctx.save(st); if (st.mistakes >= maxM) return end(false); draw();
          }
        }
      });
      draw();
    },
    check(g) {
      const p = [], all = [];
      if (!g.groups || g.groups.length !== 4) p.push("There should be exactly four groups.");
      (g.groups || []).forEach((x, i) => { if (!x.words || x.words.length !== 4) p.push(`Group "${x.name}" needs exactly four words.`); (x.words || []).forEach(w => all.push(upper(w))); });
      const dup = all.filter((w, i) => all.indexOf(w) !== i);
      if (dup.length) p.push(`These words appear twice: ${dup.join(", ")}.`);
      const lv = (g.groups || []).map(x => x.level).sort().join("");
      if (lv !== "1234") p.push("Levels should be 1, 2, 3 and 4, once each.");
      return { problems: p, preview: `<pre>${esc((g.groups || []).map(x => `${x.level}. ${x.name}: ${(x.words || []).join(", ")}`).join("\n"))}</pre>` };
    }
  };

  /* ============ 4. THEME SEARCH ============ */
  const searchCache = {};
  function buildS(g) {
    const k = g.id + "|" + g.spanner + "|" + g.words.join() + "|" + g.seed;
    return searchCache[k] || (searchCache[k] = Gen.buildSearch(g.spanner, g.words, g.seed || 1));
  }
  const search = {
    icon: `<svg viewBox="0 0 40 40">${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => `<circle cx="${8 + c * 12}" cy="${6 + r * 9.5}" r="4" fill="${(r + c) % 3 ? "#86c5e3" : "#f2b84b"}"/>`).join("")).join("")}</svg>`,
    color: "#eaf5fa",
    how: "Drag across letters (or tap them one by one, then tap the last letter again) to spell a theme word. Letters can join in any direction, including diagonally. The gold word crosses the whole board.",
    render(el, g, ctx) {
      const S = buildS(g);
      if (S.error) { el.innerHTML = `<div class="card">${esc(S.error)}</div>`; return; }
      const { rows, cols, letters, words } = S;
      const st = ctx.state || { found: [], hints: 0, hint: -1 };
      let path = [], over = !!ctx.result, dragging = false, moved = false;
      el.innerHTML = `<div class="clue-pill"><small>Today's theme</small><b>${esc(g.clue || "")}</b></div>
        <div class="typed"></div>
        <div class="sg" style="grid-template-columns:repeat(${cols},minmax(0,1fr))"><svg viewBox="0 0 ${cols * 10} ${rows * 10}" preserveAspectRatio="none"></svg>${letters.map((l, i) => `<div class="l" data-i="${i}"><span>${l}</span></div>`).join("")}</div>
        <div class="msg"></div>
        <div class="row over-hide" style="justify-content:center"><button class="btn small alt" data-a="clear">Clear</button><button class="btn small gold" data-a="hint">Hint (−10)</button><button class="btn small alt" data-a="give">Give up</button></div>`;
      const sg = $(".sg", el), svg = $("svg", sg), cellsEl = sg.querySelectorAll(".l"), msg = $(".msg", el);
      const adj = (a, b) => a !== b && Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) <= 1 && Math.abs(a % cols - b % cols) <= 1;
      const ctr = c => [(c % cols) * 10 + 5, Math.floor(c / cols) * 10 + 5];
      function line(cells, color, w) { return cells.length > 1 ? `<polyline points="${cells.map(c => ctr(c).join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : ""; }
      function draw() {
        const shown = over ? words.map((_, i) => i) : st.found;
        const own = {};
        shown.forEach(i => words[i].cells.forEach(c => own[c] = i));
        cellsEl.forEach((c, i) => {
          c.className = "l" + (own[i] !== undefined ? (words[own[i]].spanner ? " span" : " found") : path.includes(i) ? " pick" : "") + (!over && st.hint >= 0 && !st.found.includes(st.hint) && words[st.hint].cells.includes(i) ? " hint" : "");
        });
        svg.innerHTML = shown.map(i => line(words[i].cells, words[i].spanner ? "#f2b84b" : "#a9dbeb", 3.2)).join("") + line(path, "#d9e3de", 3.2);
        $(".typed", el).textContent = path.map(c => letters[c]).join("");
        const nf = st.found.length;
        if (!msg.dataset.hold) msg.textContent = over ? "" : `${nf} of ${words.length} theme words found`;
      }
      function say(t) { msg.textContent = t; msg.dataset.hold = 1; clearTimeout(say.t); say.t = setTimeout(() => { delete msg.dataset.hold; draw(); }, 1800); }
      function submit() {
        if (path.length < 3) { path = []; draw(); return; }
        const word = path.map(c => letters[c]).join("");
        const i = words.findIndex(w => w.cells.length === path.length && w.cells.every((c, k) => c === path[k]));
        const j = words.findIndex(w => w.cells.length === path.length && w.cells.every((c, k) => c === path[path.length - 1 - k]));
        const hit = i >= 0 ? i : j;
        path = [];
        if (hit >= 0 && !st.found.includes(hit)) {
          st.found.push(hit); ctx.save(st);
          say(words[hit].spanner ? "The spanner! ✨" : "Found one!");
          if (st.found.length === words.length) { over = true; draw(); ctx.finish({ points: Math.max(7, 20 - 3 * st.hints), solved: true, detail: `${st.hints} hint${st.hints === 1 ? "" : "s"}`, share: `Theme search: all ${words.length} found, ${st.hints} hint${st.hints === 1 ? "" : "s"}` }); return; }
        } else if (hit >= 0) say("Already found");
        else if (words.some(w => w.word === word)) say("Right word, wrong spot!");
        else say("Not a theme word");
        draw();
      }
      function cellAt(x, y, strict) {
        const b = sg.getBoundingClientRect(), cw = b.width / cols, ch = b.height / rows;
        const cx = Math.floor((x - b.left) / cw), cy = Math.floor((y - b.top) / ch);
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return -1;
        // while dragging, only count the middle of a letter so diagonal moves don't clip the corners of neighbours
        if (strict && Math.hypot(x - b.left - (cx + .5) * cw, y - b.top - (cy + .5) * ch) > cw * .36) return -1;
        return cy * cols + cx;
      }
      const taken = () => { const s = new Set(); st.found.forEach(i => words[i].cells.forEach(c => s.add(c))); return s; };
      sg.addEventListener("pointerdown", e => {
        if (over) return;
        const i = cellAt(e.clientX, e.clientY); if (i < 0 || taken().has(i)) return;
        e.preventDefault(); dragging = true; moved = false;
        if (path.length && i === path[path.length - 1]) { dragging = false; submit(); return; }
        if (path.length && adj(path[path.length - 1], i) && !path.includes(i)) path.push(i); else path = [i];
        draw();
      });
      sg.addEventListener("pointermove", e => {
        if (!dragging) return;
        const i = cellAt(e.clientX, e.clientY, true); if (i < 0) return;
        const last = path[path.length - 1];
        if (i === last) return;
        if (path.length > 1 && i === path[path.length - 2]) { path.pop(); moved = true; draw(); return; }
        if (adj(last, i) && !path.includes(i) && !taken().has(i)) { path.push(i); moved = true; draw(); }
      });
      const up = () => { if (dragging && moved) submit(); dragging = false; };
      addEventListener("pointerup", up); addEventListener("pointercancel", up);
      ctx.cleanup(() => { removeEventListener("pointerup", up); removeEventListener("pointercancel", up); });
      el.addEventListener("click", e => {
        const a = e.target.closest("[data-a]"); if (!a || over) return;
        if (a.dataset.a === "clear") { path = []; draw(); }
        if (a.dataset.a === "hint") {
          if (st.hint >= 0 && !st.found.includes(st.hint)) { say("Your hint is still showing"); return; }
          const left = words.map((_, i) => i).filter(i => !st.found.includes(i) && !words[i].spanner);
          const pick = left.length ? left[0] : words.findIndex((_, i) => !st.found.includes(i));
          st.hint = pick; st.hints++; ctx.save(st); draw();
        }
        if (a.dataset.a === "give") {
          if (a.dataset.sure) { over = true; draw(); ctx.finish({ points: 0, solved: false, detail: `gave up, ${st.found.length} found`, share: "Theme search: gave up", reveal: "Here's where every word was hiding." }); }
          else { a.dataset.sure = 1; a.textContent = "Tap again to give up"; }
        }
      });
      draw();
    },
    check(g) {
      const S = buildS(g), p = [];
      const total = clean(g.spanner).length + g.words.reduce((s, w) => s + clean(w).length, 0);
      if (S.error) p.push(S.error);
      let pre = `Letters: ${total} of 48\n`;
      if (!S.error) for (let y = 0; y < S.rows; y++) pre += "\n" + S.letters.slice(y * S.cols, y * S.cols + S.cols).join(" ");
      return { problems: p, preview: `<pre>${esc(pre)}</pre>` };
    }
  };

  /* ============ 5. HIDDEN CATS ============ */
  const catsCache = {};
  const buildC = g => catsCache[g.size + "|" + g.seed] || (catsCache[g.size + "|" + g.seed] = Gen.buildCats(g.size || 7, g.seed || 1));
  const REG = ["#f6c6c6", "#fbe0a6", "#c9e8c1", "#bfe1f0", "#d9cdf3", "#f7d2e6", "#d8e6b5", "#f3d4b8", "#c5d4f2", "#e3e3e3"];

  /* Five cat looks. Parts are grouped so CSS can animate them (tail, head, ears, eyes, paw, ornament, hat). */
  const FUR = [
    { fur: "#3a3330", ear: "#5a4f4a", eye: "#f2b84b", belly: "#4a423e" },                    // black
    { fur: "#e08a3c", ear: "#f3b07a", eye: "#6cbf84", belly: "#f7d2a8", stripe: "#b8642a" },  // ginger tabby
    { fur: "#8a8f99", ear: "#c7a3aa", eye: "#f2e04b", belly: "#c9ccd3", stripe: "#6c717b" },  // grey tabby
    { fur: "#f7f4ee", ear: "#f2b9c2", eye: "#6aa9e9", belly: "#ffffff", line: "#a7a29a" },    // white
    { fur: "#f7f4ee", ear: "#f2b9c2", eye: "#7ab55c", belly: "#ffffff", line: "#a7a29a", patch: ["#e08a3c", "#3a3330"] } // calico
  ];
  function catSVG(v) {
    const f = FUR[v % FUR.length], ln = f.line ? ` stroke="${f.line}" stroke-width=".8"` : "";
    const patch = f.patch ? `<path d="M12 24c2-3 6-3 7 0-2 2-5 2-7 0z" fill="${f.patch[0]}"/><path d="M23 29c2-2 5-1 6 2-3 1-5 0-6-2z" fill="${f.patch[1]}"/><path d="M13.5 9.5c1.5-2.5 4.5-2.8 5.5-1-1.5 2-3.8 2.4-5.5 1z" fill="${f.patch[0]}"/>` : "";
    const patchHead = f.patch ? `<path d="M22 8c2-1 4 0 5 2-2 1-4 0-5-2z" fill="${f.patch[1]}"/>` : "";
    return `<svg class="cat" viewBox="-2 -6 44 46" aria-label="cat">
      <g class="orn"><path d="M34 -6v9" stroke="#c9a227" stroke-width=".7"/><circle cx="34" cy="6" r="3.4" fill="#b3122e"/><rect x="32.8" y="2" width="2.4" height="1.6" fill="#f2b84b"/><path d="M31.4 6.6c1.6 1 3.6 1 5.2 0" stroke="#fff" stroke-width=".6" fill="none" opacity=".7"/></g>
      <g class="tail"><path d="M31 34c5 0 6-5 3.5-8.5" stroke="${f.fur}" stroke-width="3.2" fill="none" stroke-linecap="round"/>${f.line ? `<path d="M31 34c5 0 6-5 3.5-8.5" stroke="${f.line}" stroke-width=".6" fill="none" opacity=".5"/>` : ""}</g>
      <g class="body"><path d="M8 35c0-9 4-15 12-15s12 6 12 15z" fill="${f.fur}"${ln}/><path d="M15 35c0-6 2-10 5-10s5 4 5 10z" fill="${f.belly}"/>${patch}${f.stripe ? `<path d="M11.5 27l3 1M11 30.5l3 .6M28.5 27l-3 1M29 30.5l-3 .6" stroke="${f.stripe}" stroke-width="1.1" stroke-linecap="round"/>` : ""}</g>
      <g class="paw"><ellipse cx="24.5" cy="34" rx="3" ry="2" fill="${f.belly}"${ln}/></g>
      <g class="paw2"><ellipse cx="15.5" cy="34" rx="3" ry="2" fill="${f.belly}"${ln}/></g>
      <g class="head">
        <g class="earL"><path d="M11.5 11 12 2.5l6 5.5z" fill="${f.fur}"${ln}/><path d="M13 9.5l.3-4.3 2.9 2.7z" fill="${f.ear}"/></g>
        <g class="earR"><path d="M28.5 11 28 2.5l-6 5.5z" fill="${f.fur}"${ln}/><path d="M27 9.5l-.3-4.3-2.9 2.7z" fill="${f.ear}"/></g>
        <circle cx="20" cy="15" r="9" fill="${f.fur}"${ln}/>${patchHead}${f.stripe ? `<path d="M17 8.2l.6 2.4M20 7.5v2.6M23 8.2l-.6 2.4" stroke="${f.stripe}" stroke-width="1.1" stroke-linecap="round"/>` : ""}
        <g class="eyes"><ellipse cx="16.6" cy="14.5" rx="1.8" ry="2.3" fill="${f.eye}"/><ellipse cx="23.4" cy="14.5" rx="1.8" ry="2.3" fill="${f.eye}"/><ellipse cx="16.8" cy="14.7" rx=".6" ry="1.5" fill="#1a1a1a"/><ellipse cx="23.6" cy="14.7" rx=".6" ry="1.5" fill="#1a1a1a"/></g>
        <path d="M19 18h2l-1 1.3z" fill="#e07a8a"/><path d="M20 19.3v.8M20 20.1c-.8.8-1.8.6-2.2.1M20 20.1c.8.8 1.8.6 2.2.1" stroke="${f.line || "#1a1a1a"}" stroke-width=".5" fill="none" opacity=".6"/>
        <path d="M13 18.5l-5-.8M13 19.6l-4.8.8M27 18.5l5-.8M27 19.6l4.8.8" stroke="${f.line || "#d8d0c8"}" stroke-width=".4" opacity=".8"/>
        <g class="hat"><path d="M11 9.5C12 3 18 0 25 -1.5l6 3.6-3 .7C26.5 3 27 6 28 8.5z" fill="#c8102e"/><rect x="10.2" y="7.2" width="18.6" height="3.3" rx="1.6" fill="#fff"/><circle cx="31.2" cy="2.6" r="2.1" fill="#fff"/></g>
      </g>
    </svg>`;
  }
  const CAT = `<svg viewBox="0 0 40 40" aria-label="cat"><path d="M8 34c0-9 4-15 12-15s12 6 12 15z" fill="#3a3330"/><circle cx="20" cy="15" r="9" fill="#3a3330"/><path d="M11.5 11 12 2.5l6 5.5zM28.5 11 28 2.5l-6 5.5z" fill="#3a3330"/><ellipse cx="16.6" cy="14.5" rx="1.7" ry="2.2" fill="#f2b84b"/><ellipse cx="23.4" cy="14.5" rx="1.7" ry="2.2" fill="#f2b84b"/><path d="M19 18h2l-1 1.3z" fill="#e07a8a"/><path d="M32 33c4 0 5-4 3-7" stroke="#3a3330" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  const cats = {
    icon: `<svg viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="4" fill="#c9e8c1"/><rect x="20" y="2" width="18" height="18" rx="2" fill="#fbe0a6"/><g transform="translate(5 18) scale(.45)">${CAT.replace(/<\/?svg[^>]*>/g, "")}</g><g transform="translate(20 2) scale(.45)">${CAT.replace(/<\/?svg[^>]*>/g, "")}</g></svg>`,
    color: "#f2f9ee",
    how: "Put one cat in every row, every column and every coloured patch. Cats never touch each other, not even corner to corner. A circled number shows how many cats touch that square, diagonals included (the circled square itself is always empty). Tap a square to mark it ✕ (tap again to remove). Double-tap to place a cat. Careful: a cat in the wrong spot knocks an ornament off the tree, and if all 3 fall, the tree comes down!",
    timed: true,
    render(el, g, ctx) {
      const C = buildC(g), n = C.n, clueMap = new Map(C.clues);
      const st = ctx.state || { m: Array(n * n).fill(0) };
      const isCat = k => C.cats[Math.floor(k / n)] === k % n;
      const MAXM = 3;
      st.miss = st.miss || 0;
      st.m = st.m.map((v, k) => v === 2 && !isCat(k) ? 0 : v); // only correct cats can stay on the board
      const TREE = (left) => `<svg viewBox="0 0 64 56" class="tree" aria-hidden="true"><path d="M32 3 52 44H12z" fill="#1f7556"/><path d="M32 3 46 31H18z" fill="#2e8b57"/><rect x="28" y="44" width="8" height="9" fill="#7a4a2a"/><path d="M32 0l1.6 3.4 3.6.4-2.7 2.4.8 3.6L32 8l-3.3 1.8.8-3.6-2.7-2.4 3.6-.4z" fill="#f2b84b"/>${[[24, 34], [36, 24], [41, 39]].map(([x, y], i) => i < left ? `<circle cx="${x}" cy="${y}" r="4" fill="${["#b3122e", "#86c5e3", "#f2b84b"][i]}"/><circle cx="${x - 1.3}" cy="${y - 1.3}" r="1.1" fill="#fff" opacity=".7"/>` : `<circle cx="${x}" cy="${y}" r="3.6" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2 2" opacity=".55"/>`).join("")}</svg>`;
      let over = !!ctx.result;
      el.innerHTML = `<div class="cg" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${Array.from({ length: n * n }, (_, k) => {
          const y = Math.floor(k / n), x = k % n, r = C.regions[k];
          const cls = [clueMap.has(k) ? "clue" : "", y > 0 && C.regions[k - n] !== r ? "bt" : "", x > 0 && C.regions[k - 1] !== r ? "bl" : ""].join(" ");
          return `<button data-k="${k}" class="${cls}" style="background-color:${REG[r % REG.length]}" aria-label="row ${y + 1} column ${x + 1}">${clueMap.has(k) ? `<b>${clueMap.get(k)}</b>` : ""}</button>`;
        }).join("")}</div>
        <div class="msg"></div>
        <div class="lives catlives"></div>
        <div class="row over-hide" style="justify-content:center"><button class="btn small gold" data-a="hint">Hint</button><button class="btn small alt" data-a="clear">Clear board</button><button class="btn small alt" data-a="give">Give up</button></div>`;
      const btns = el.querySelectorAll(".cg button"), msg = $(".msg", el);
      st.hints = st.hints || 0;
      let hint = null; // { k, text }
      let lastTap = { k: -1, t: 0 }, oopsMsg = "";
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      function sparkle(b) {
        if (calm) return;
        const box = document.createElement("span"); box.className = "burst";
        box.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45 + Math.random() * 20}deg;--d:${26 + Math.random() * 14}px">${["★", "❄", "✦", "★"][i % 4]}</i>`).join("");
        b.appendChild(box); setTimeout(() => box.remove(), 900);
      }
      function snow() {
        if (calm) return;
        const grid = $(".cg", el), layer = document.createElement("div"); layer.className = "snowfall";
        layer.innerHTML = Array.from({ length: 36 }, () => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 1.6}s;font-size:${10 + Math.random() * 14}px">${Math.random() < .7 ? "❄" : "★"}</i>`).join("");
        grid.parentNode.style.position = "relative"; grid.parentNode.appendChild(layer);
        setTimeout(() => layer.remove(), 4500);
      }
      // Now and then, a random cat does something cat-like.
      const MOVES = ["blink", "look", "turn", "swipe", "bat", "hop", "stretch", "ear", "bat", "swipe"];
      const idle = setInterval(() => {
        if (calm || document.hidden) return;
        const cats = [...el.querySelectorAll(".cg svg.cat")].filter(c => !c.dataset.busy);
        if (!cats.length) return;
        const c = cats[Math.floor(Math.random() * cats.length)], m = MOVES[Math.floor(Math.random() * MOVES.length)];
        c.dataset.busy = 1; c.classList.add(m);
        setTimeout(() => { c.classList.remove(m); delete c.dataset.busy; }, 1700);
      }, 1100);
      ctx.cleanup(() => clearInterval(idle));
      function getHint() {
        const sol = k => C.cats[Math.floor(k / n)] === k % n;
        const wrongCat = st.m.findIndex((v, k) => v === 2 && !sol(k));
        if (wrongCat >= 0) return { k: wrongCat, text: "This cat is in the wrong spot. Tap it to clear it." };
        const wrongX = st.m.findIndex((v, k) => v === 1 && sol(k));
        if (wrongX >= 0) return { k: wrongX, text: "Careful: a cat is hiding under this ✕." };
        const h = C.hint(st.m);
        const k = h ? h.k : C.cats.map((x, y) => y * n + x).find(q => st.m[q] !== 2);
        if (k === undefined) return null;
        const y = Math.floor(k / n) + 1, x = k % n + 1;
        const why = !h ? "Here's a free one." :
          h.why === "row" ? `Cat here! It's the only square left in row ${y} that can hold one.` :
          h.why === "column" ? `Cat here! It's the only square left in column ${x} that can hold one.` :
          h.why === "patch" ? "Cat here! It's the only square left in this coloured patch that can hold one." :
          `Cat here! The circled ${clueMap.get(h.at)} next to it still needs cats, and this is one of the only squares left around it.`;
        return { k, text: why + " (Squares in line with a cat, in its patch or touching it can't hold another.)" };
      }
      function conflicts() {
        const bad = new Set(), cs = []; st.m.forEach((v, k) => v === 2 && cs.push(k));
        for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) {
          const p = cs[a], q = cs[b], py = Math.floor(p / n), qy = Math.floor(q / n), px = p % n, qx = q % n;
          if (py === qy || px === qx || C.regions[p] === C.regions[q] || (Math.abs(py - qy) <= 1 && Math.abs(px - qx) <= 1)) { bad.add(p); bad.add(q); }
        }
        return bad;
      }
      function draw() {
        const bad = conflicts();
        btns.forEach((b, k) => {
          if (clueMap.has(k) || b.classList.contains("oops")) return;
          const v = over ? (C.cats[Math.floor(k / n)] === k % n ? 2 : st.m[k] === 1 ? 1 : 0) : st.m[k];
          if (b.dataset.v !== String(v)) { b.dataset.v = v; b.innerHTML = v === 2 ? catSVG((Math.floor(k / n) * 3 + (g.seed || 0)) % 5) : v === 1 ? `<span class="x">✕</span>` : ""; }
          b.classList.toggle("ok", st.m[k] === 2 && isCat(k));
          b.classList.toggle("bad", !over && bad.has(k));
          b.classList.toggle("hintc", !over && !!hint && hint.k === k);
        });
        const placed = st.m.filter(v => v === 2).length;
        const lv = $(".catlives", el), left = MAXM - st.miss;
        if (lv.dataset.left !== String(left)) { lv.dataset.left = left; lv.innerHTML = `${TREE(left).replace('class="tree"', left > 0 ? 'class="tree"' : 'class="tree down"')}<span>${left === MAXM ? "Ornaments on the tree: 3" : left > 0 ? `Ornaments left on the tree: ${left}` : "The tree came down!"}</span>`; }
        if (oopsMsg && !over) { msg.textContent = oopsMsg; return; }
        msg.textContent = over ? "" : hint ? hint.text : bad.size ? "Some cats are breaking the rules." : `${placed} of ${n} cats placed`;
      }
      el.addEventListener("click", e => {
        if (over) return;
        const b = e.target.closest(".cg button");
        if (b) {
          const k = +b.dataset.k; if (clueMap.has(k) || st.m[k] === 2 || b.classList.contains("oops")) return;
          const now = Date.now(), dbl = lastTap.k === k && now - lastTap.t < 380;
          oopsMsg = "";
          if (!dbl) {
            // single tap: ✕ on / off right away (undone if this turns out to be a double-tap)
            lastTap = { k, t: now, prev: st.m[k] };
            st.m[k] = st.m[k] === 1 ? 0 : 1; ctx.save(st);
            if (hint && hint.k !== k) hint = null;
            draw(); return;
          }
          lastTap = { k: -1, t: 0 };
          if (isCat(k)) {
            st.m[k] = 2; ctx.save(st); hint = null; draw(); sparkle(b);
          } else {
            st.m[k] = 1; st.miss++; ctx.save(st); hint = null;
            oopsMsg = st.miss >= MAXM ? "Crash! The cats knocked the whole tree over." : ["No cat napping there… and whoops, one just knocked an ornament off the tree!", "Not there either! Another ornament hits the floor.", ""][st.miss - 1];
            b.classList.add("oops"); b.dataset.v = "oops"; b.innerHTML = catSVG(1).replace('class="cat"', 'class="cat swipe"') + `<span class="drop"></span>`;
            setTimeout(() => { b.classList.remove("oops"); b.dataset.v = ""; draw(); }, 900);
            draw();
            if (st.miss >= MAXM) { over = true; setTimeout(() => { draw(); ctx.finish({ points: 0, solved: false, detail: `${st.m.filter(v => v === 2).length} of ${n} cats found before the tree came down`, share: `Hidden cats: the tree came down 🎄💥`, reveal: "Here's where the cats were napping." }); }, 950); }
            return;
          }
          const ok = C.cats.every((x, y) => st.m[y * n + x] === 2) && st.m.filter(v => v === 2).length === n;
          if (ok) { over = true; draw(); snow(); const s = ctx.elapsed(); ctx.finish({ points: Math.max(20, 60 - Math.floor(s / 15)), solved: true, detail: ctx.fmt(s) + (st.hints ? `, ${st.hints} hint${st.hints > 1 ? "s" : ""}` : "") + `, ${MAXM - st.miss} of ${MAXM} ornaments still on the tree`, share: `All ${n} cats found in ${ctx.fmt(s)}${st.hints ? ` with ${st.hints} hint${st.hints > 1 ? "s" : ""}` : ""} 🐈` }); }
          return;
        }
        const a = e.target.closest("[data-a]"); if (!a) return;
        if (a.dataset.a === "hint") { hint = getHint(); if (hint) { st.hints++; ctx.save(st); } draw(); return; }
        if (a.dataset.a === "clear") {
          if (a.dataset.sure) { hint = null; st.m.fill(0); ctx.save(st); draw(); a.textContent = "Clear board"; delete a.dataset.sure; }
          else { a.dataset.sure = 1; a.textContent = "Tap again to clear"; setTimeout(() => { a.textContent = "Clear board"; delete a.dataset.sure; }, 3000); }
        }
        if (a.dataset.a === "give") {
          if (a.dataset.sure) { over = true; draw(); ctx.finish({ points: 0, solved: false, detail: "gave up", share: "Hidden cats: gave up", reveal: "Here's where the cats were napping." }); }
          else { a.dataset.sure = 1; a.textContent = "Tap again to give up"; }
        }
      });
      draw();
    },
    check(g) {
      const C = buildC(g), n = C.n, cm = new Map(C.clues);
      let pre = "";
      for (let y = 0; y < n; y++) { let r = ""; for (let x = 0; x < n; x++) { const k = y * n + x; r += (C.cats[y] === x ? "🐈" : cm.has(k) ? " " + cm.get(k) : " ·") + " "; } pre += r + "\n"; }
      return { problems: [], preview: `<pre>${pre}</pre><p class="note">${n}×${n} with ${C.clues.length} number square${C.clues.length === 1 ? "" : "s"}. One unique solution, checked.</p>` };
    }
  };


  // ---------- Trivia: multiple choice, one question at a time ----------
  const trivia = {
    icon: `<svg viewBox="0 0 40 40"><path d="M15 29V9l17-4v20" fill="none" stroke="#1f5f3a" stroke-width="3.2" stroke-linejoin="round"/><ellipse cx="11" cy="29" rx="5.5" ry="4.2" fill="#b3122e"/><ellipse cx="28" cy="25" rx="5.5" ry="4.2" fill="#b3122e"/></svg>`,
    color: "#e8f0fb",
    how: "Tap the answer you think is right. You'll see straight away whether you got it.",
    render(el, g, ctx) {
      const Q = g.questions;
      const st = ctx.state || { i: 0, picks: [], order: Q.map(q => Gen.shuffle(q.choices.map((_, k) => k), Math.random)) };
      let over = !!ctx.result;
      const right = (qi, k) => Q[qi].choices[k] === Q[qi].answer;
      const score = () => st.picks.filter((k, qi) => right(qi, k)).length;
      function finish() {
        over = true; const c = score();
        ctx.finish({ points: Math.round(20 * c / Q.length), solved: true, detail: `${c}/${Q.length} correct`,
          share: `Carol trivia: ${c}/${Q.length}\n` + st.picks.map((k, qi) => right(qi, k) ? "🟩" : "🟥").join("") });
        draw();
      }
      function draw() {
        if (over) {
          el.innerHTML = `<div class="tv-list">${Q.map((q, qi) => `<div class="tv-r ${right(qi, st.picks[qi]) ? "ok" : "no"}"><b>${qi + 1}. ${esc(q.q)}</b><span>${esc(q.answer)}${right(qi, st.picks[qi]) ? " ✓" : ` (you said ${esc(q.choices[st.picks[qi]] ?? "nothing")})`}</span></div>`).join("")}</div>`;
          return;
        }
        const qi = st.i, q = Q[qi], picked = st.picks[qi];
        const answered = picked !== undefined;
        el.innerHTML = `<div class="tv-top"><span>Question ${qi + 1} of ${Q.length}</span><span>${score()} right</span></div>
          <div class="tv-bar"><i style="width:${100 * qi / Q.length}%"></i></div>
          <p class="tv-q">${esc(q.q)}</p>
          <div class="tv-ch">${st.order[qi].map(k => `<button data-k="${k}" class="${answered ? (right(qi, k) ? "ok" : k === picked ? "no" : "dim") : ""}" ${answered ? "disabled" : ""}>${esc(q.choices[k])}</button>`).join("")}</div>
          ${answered ? `<p class="tv-fact">${right(qi, picked) ? "🎉 Correct!" : `Not quite. It's <b>${esc(q.answer)}</b>.`}${q.fact ? ` ${esc(q.fact)}` : ""}</p>
          <div class="row" style="justify-content:center"><button class="btn" data-a="next">${qi + 1 < Q.length ? "Next question" : "See my score"}</button></div>` : ""}`;
      }
      el.addEventListener("click", e => {
        if (over) return;
        const b = e.target.closest("button[data-k]");
        if (b && st.picks[st.i] === undefined) { st.picks[st.i] = +b.dataset.k; ctx.save(st); draw(); return; }
        const a = e.target.closest("[data-a=next]");
        if (a) { if (st.i + 1 < Q.length) { st.i++; ctx.save(st); draw(); window.scrollTo(0, 0); } else finish(); }
      });
      draw();
    },
    check(g) {
      const p = [], Q = g.questions || [];
      if (!Q.length) p.push("Add some questions.");
      Q.forEach((q, i) => {
        if (!q.q) p.push(`Question ${i + 1} has no question text.`);
        if (!q.choices || q.choices.length < 2) p.push(`Question ${i + 1} needs at least two choices.`);
        else if (!q.choices.includes(q.answer)) p.push(`Question ${i + 1}: the answer "${q.answer}" isn't one of the choices (it must match exactly).`);
        if (q.choices && new Set(q.choices).size !== q.choices.length) p.push(`Question ${i + 1} has the same choice twice.`);
      });
      return { problems: p, preview: `<pre>${esc(Q.map((q, i) => `${i + 1}. ${q.q}\n   ✓ ${q.answer}`).join("\n"))}</pre>` };
    }
  };

  window.GAMES = { wordguess, mini, groups, search, cats, trivia };
  window.catSVG = catSVG;
  window.esc = esc;
})();
