/* Letters and Numbers rounds, in the style of the classic TV word-and-numbers game.
   Both are endless and just for fun: a fresh round every time, nothing goes to the leaderboard. */
(function () {
  const esc = window.esc;
  const $ = (sel, el = document) => el.querySelector(sel);
  const ROUND_SECONDS = 45;

  // A gentle countdown: when it runs out we say so, but nobody gets cut off mid-thought.
  function clock(el, st, ctx, onTick) {
    const bar = $(".cd-clock i", el), txt = $(".cd-clock span", el);
    const t = () => {
      const left = Math.max(0, ROUND_SECONDS - Math.floor((Date.now() - st.start) / 1000));
      bar.style.width = (100 * left / ROUND_SECONDS) + "%";
      txt.textContent = left ? `${left}s` : "⏰ Time's up! Finish your answer.";
      bar.parentNode.classList.toggle("out", !left);
      if (onTick) onTick(left);
    };
    t(); const id = setInterval(t, 250); ctx.cleanup(() => clearInterval(id));
    return () => clearInterval(id);
  }

  /* ============ LETTERS ============ */
  const VOWELS = { A: 15, E: 21, I: 13, O: 13, U: 5 };
  const CONSONANTS = { B: 2, C: 3, D: 6, F: 2, G: 3, H: 2, J: 1, K: 1, L: 5, M: 4, N: 8, P: 4, Q: 1, R: 9, S: 9, T: 9, V: 1, W: 1, X: 1, Y: 1, Z: 1 };
  function draw(pool, have) {
    const bag = [];
    for (const [ch, n] of Object.entries(pool)) {
      const already = have.filter(x => x === ch).length;
      const cap = n === 1 ? 1 : n >= 9 ? 3 : 2;
      if (already < cap) for (let i = 0; i < n; i++) bag.push(ch);
    }
    return bag[Math.floor(Math.random() * bag.length)];
  }
  const dict = {};
  function lettersList(L) {
    return dict[L] || (dict[L] = fetch(`words/en-${L}.txt`).then(r => r.ok ? r.text() : Promise.reject()).then(t => t.split("\n").filter(Boolean)).catch(() => null));
  }
  let common = null;
  const commonList = () => common || (common = fetch("words/common-en.txt").then(r => r.ok ? r.text() : Promise.reject()).then(t => { const m = new Map(); t.split("\n").forEach((w, i) => w && m.set(w, i)); return m; }).catch(() => new Map()));
  function fits(word, letters) {
    const left = {}; letters.forEach(c => left[c] = (left[c] || 0) + 1);
    for (const c of word) { if (!left[c]) return false; left[c]--; }
    return true;
  }
  // Longest words that can be made, preferring everyday ones.
  async function bestWords(letters) {
    const rank = await commonList();
    let any = null, everyday = null;
    for (let L = 9; L >= 3 && !everyday; L--) {
      const list = await lettersList(L); if (!list) continue;
      const found = list.filter(w => fits(w, letters));
      if (!found.length) continue;
      if (!any) any = { L, words: found.slice(0, 2) };
      const ev = found.filter(w => rank.has(w)).sort((x, y) => rank.get(x) - rank.get(y));
      if (ev.length) everyday = { L, words: ev.slice(0, 3) };
    }
    return { any, everyday };
  }
  function bestText(b) {
    if (!b.any) return "";
    if (b.everyday && b.everyday.L === b.any.L) return `Longest possible: ${b.everyday.L} letters, like ${b.everyday.words.join(", ")}.`;
    return (b.everyday ? `Best everyday word: ${b.everyday.words.join(", ")} (${b.everyday.L} letters). ` : "") + `The dictionary also allows ${b.any.words.join(" and ")} (${b.any.L} letters).`;
  }

  const letters = {
    icon: `<svg viewBox="0 0 40 40">${["W", "O", "R", "D"].map((c, i) => `<rect x="${2 + i * 9.2}" y="12" width="8.2" height="16" rx="1.5" fill="#1d4e89"/><text x="${6.1 + i * 9.2}" y="24.5" font-size="10" font-weight="700" fill="#fff" text-anchor="middle" font-family="sans-serif">${c}</text>`).join("")}</svg>`,
    color: "#e3ecf8",
    how: "Pick nine letters, tapping Vowel or Consonant each time. Then you have 45 seconds to make the longest word you can from them. Each letter can be used once.",
    render(el, g, ctx) {
      const st = ctx.state || { letters: [], start: null, word: [], tries: [] };
      let over = !!ctx.result, stopClock = null;
      const vow = () => st.letters.filter(c => VOWELS[c]).length, con = () => st.letters.length - vow();
      function finish(word) {
        over = true; if (stopClock) stopClock();
        const msg = word ? `${word.length}-letter word: ${word}` : "No word declared";
        $(".cd-best", el).textContent = "Finding the best words…";
        bestWords(st.letters).then(b => {
          const best = bestText(b);
          ctx.finish({ points: 0, solved: !!word, detail: msg, share: `Letters: ${st.letters.join(" ")}\n${msg}`, reveal: best });
          render();
        });
      }
      function render() {
        if (st.letters.length < 9) {
          el.innerHTML = `<div class="cd-tiles">${Array.from({ length: 9 }, (_, i) => `<b class="${st.letters[i] ? "" : "empty"}">${st.letters[i] || ""}</b>`).join("")}</div>
            <div class="row" style="justify-content:center"><button class="btn" data-a="v" ${vow() >= 5 ? "disabled" : ""}>Vowel</button><button class="btn" data-a="c" ${con() >= 6 ? "disabled" : ""}>Consonant</button></div>
            <p class="cd-note">At least 3 vowels and 4 consonants. ${9 - st.letters.length} to go.</p>`;
          return;
        }
        if (!st.start) { st.start = Date.now(); ctx.save(st); }
        const used = new Set(st.word);
        el.innerHTML = `<div class="cd-clock"><i></i><span></span></div>
          <div class="cd-word">${st.word.map(i => `<b>${st.letters[i]}</b>`).join("") || `<em>${over ? "" : "Tap letters to spell a word"}</em>`}</div>
          <div class="cd-tiles pick">${st.letters.map((c, i) => `<button data-i="${i}" ${used.has(i) || over ? "disabled" : ""}>${c}</button>`).join("")}</div>
          <div class="msg"></div>
          ${over ? "" : `<div class="row" style="justify-content:center"><button class="btn small alt" data-a="back">⌫</button><button class="btn small alt" data-a="clear">Clear</button><button class="btn" data-a="go">Declare word</button></div>
          <p class="cd-note"><button class="linkbtn" data-a="none">I can't find a word</button></p>`}
          <p class="cd-best"></p>`;
        if (!over) stopClock = clock(el, st, ctx);
        else { const c = $(".cd-clock", el); c.remove(); }
      }
      el.addEventListener("click", async e => {
        if (over) return;
        const t = e.target.closest("[data-i]");
        if (t) { st.word.push(+t.dataset.i); ctx.save(st); render(); return; }
        const a = e.target.closest("[data-a]"); if (!a) return;
        const act = a.dataset.a;
        if (act === "v" || act === "c") { st.letters.push(draw(act === "v" ? VOWELS : CONSONANTS, st.letters)); ctx.save(st); render(); }
        if (act === "back") { st.word.pop(); ctx.save(st); render(); }
        if (act === "clear") { st.word = []; ctx.save(st); render(); }
        if (act === "none") finish("");
        if (act === "go") {
          const w = st.word.map(i => st.letters[i]).join(""), msg = $(".msg", el);
          if (w.length < 3) { msg.textContent = "Words need at least 3 letters."; return; }
          const list = await lettersList(w.length);
          if (list && !list.includes(w)) { msg.textContent = `${w} isn't in the dictionary. Try another!`; $(".cd-word", el).classList.add("shake"); setTimeout(() => $(".cd-word", el)?.classList.remove("shake"), 500); return; }
          finish(w);
        }
      });
      render();
    },
    check() { return { problems: [], preview: "<pre>A fresh set of letters every round.</pre>" }; }
  };

  /* ============ NUMBERS ============ */
  const LARGE = [25, 50, 75, 100];
  const SMALL = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const OPS = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };
  function okOp(op, a, b) { return op === "−" ? a - b > 0 : op === "÷" ? b !== 0 && a % b === 0 : true; }

  // Best solution: exact if possible, otherwise the closest. Each step written out.
  function solve(nums, target) {
    let best = { d: Infinity, steps: null, v: null }, n = 0;
    let maxSteps = 0;
    function go(items, steps) {
      if (best.d === 0 || ++n > 4e6) return;
      for (const it of items) { const d = Math.abs(it - target); if (d < best.d) best = { d, v: it, steps: steps.slice() }; }
      if (steps.length >= maxSteps) return;
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = Math.max(items[i], items[j]), b = Math.min(items[i], items[j]);
        const rest = items.filter((_, k) => k !== i && k !== j);
        const tries = [["+", a + b]];
        if (b > 1) tries.push(["×", a * b]);
        if (a > b && a - b !== b) tries.push(["−", a - b]);
        if (b > 1 && a % b === 0 && a / b !== b) tries.push(["÷", a / b]);
        for (const [op, r] of tries) {
          steps.push(`${a} ${op} ${b} = ${r}`);
          go([...rest, r], steps);
          steps.pop();
          if (best.d === 0) return;
        }
      }
    }
    // shortest answers first: try 1 step, then 2, and so on
    for (maxSteps = 0; maxSteps <= 5 && best.d !== 0; maxSteps++) go(nums, []);
    // keep only the steps that lead to the answer
    if (best.steps) {
      const need = new Map([[best.v, 1]]), keep = [];
      const add = v => need.set(v, (need.get(v) || 0) + 1);
      for (let k = best.steps.length - 1; k >= 0; k--) {
        const [lhs, r] = best.steps[k].split(" = ");
        if (!need.get(+r)) continue;
        keep.unshift(best.steps[k]); need.set(+r, need.get(+r) - 1);
        const [a, , b] = lhs.split(" "); add(+a); add(+b);
      }
      best.steps = keep;
    }
    return best;
  }

  const numbers = {
    icon: `<svg viewBox="0 0 40 40"><rect x="3" y="5" width="34" height="13" rx="3" fill="#1d4e89"/><text x="20" y="15.5" font-size="10" font-weight="700" fill="#ffd34d" text-anchor="middle" font-family="sans-serif">742</text>${[0, 1, 2].map(i => `<rect x="${3 + i * 12}" y="22" width="10" height="13" rx="2" fill="#86c5e3"/>`).join("")}<text x="8" y="31.5" font-size="7" font-weight="700" fill="#123" text-anchor="middle" font-family="sans-serif">75</text><text x="20" y="31.5" font-size="7" font-weight="700" fill="#123" text-anchor="middle" font-family="sans-serif">8</text><text x="32" y="31.5" font-size="7" font-weight="700" fill="#123" text-anchor="middle" font-family="sans-serif">3</text></svg>`,
    color: "#e3ecf8",
    how: "Choose how many big numbers you want. Then reach the target using + − × ÷ on the six numbers, each used once at most. Tap a number, a sign, then another number. You have 45 seconds, but close counts too!",
    render(el, g, ctx) {
      const st = ctx.state || { nums: null, target: null, start: null, steps: [], tiles: null };
      let over = !!ctx.result, sel = null, op = null, stopClock = null;
      const live = () => st.tiles.filter(t => !t.used);
      const closest = () => live().reduce((b, t) => Math.abs(t.v - st.target) < Math.abs(b - st.target) ? t.v : b, Infinity);
      function finish(gaveUp) {
        over = true; if (stopClock) stopClock();
        const c = closest(), d = Math.abs(c - st.target);
        const detail = gaveUp && d ? "No answer declared" : d === 0 ? `Hit ${st.target} exactly!` : `${c}, ${d} away from ${st.target}`;
        $(".cd-best", el).textContent = "Working out the best answer…";
        setTimeout(() => {
          const b = solve(st.nums, st.target);
          const how = b.d === 0 ? `One way to make ${st.target}: ${b.steps.join(" · ")}` : `No exact answer exists. Closest is ${b.v}: ${b.steps.join(" · ")}`;
          ctx.finish({ points: 0, solved: d === 0, detail, share: `Numbers: ${st.nums.join(" ")} → ${st.target}\n${detail}`, reveal: how });
          render();
        }, 30);
      }
      function render() {
        if (!st.nums) {
          el.innerHTML = `<p class="cd-note" style="font-size:17px">How many big numbers (25, 50, 75, 100)? The rest are small, 2 to 10.</p>
            <div class="cd-large">${[0, 1, 2, 3, 4].map(n => `<button class="btn ${n === 2 ? "" : "alt"}" data-l="${n}">${n}</button>`).join("")}</div>
            <p class="cd-note">Most people pick 2 (two big, four small).</p>`;
          return;
        }
        if (!st.start) { st.start = Date.now(); ctx.save(st); }
        const c = closest();
        el.innerHTML = `<div class="cd-target">${st.target}</div>
          <div class="cd-clock"><i></i><span></span></div>
          <div class="cd-tiles nums">${st.tiles.map((t, i) => t.used ? "" : `<button data-t="${i}" class="${sel === i ? "sel" : ""} ${t.made ? "made" : ""}" ${over ? "disabled" : ""}>${t.v}</button>`).join("")}</div>
          ${over ? "" : `<div class="cd-ops">${Object.keys(OPS).map(o => `<button data-o="${o}" class="${op === o ? "sel" : ""}" ${sel === null ? "disabled" : ""}>${o}</button>`).join("")}</div>`}
          <div class="msg"></div>
          <div class="cd-steps">${st.steps.map(s => `<div>${esc(s.text)}</div>`).join("")}</div>
          <p class="cd-note">${st.steps.length ? `Closest so far: <b>${c}</b>${c === st.target ? " 🎯" : ` (${Math.abs(c - st.target)} away)`}` : ""}</p>
          ${over ? "" : `<div class="row" style="justify-content:center"><button class="btn small alt" data-a="undo" ${st.steps.length ? "" : "disabled"}>Undo</button><button class="btn" data-a="done" ${st.steps.length ? "" : "disabled"}>That's my answer</button></div>
          <p class="cd-note"><button class="linkbtn" data-a="give">Show me how</button></p>`}
          <p class="cd-best"></p>`;
        if (!over) stopClock = clock(el, st, ctx);
        else $(".cd-clock", el).remove();
      }
      el.addEventListener("click", e => {
        if (over) return;
        const l = e.target.closest("[data-l]");
        if (l) {
          const L = +l.dataset.l;
          st.nums = [...shuffle(LARGE).slice(0, L), ...shuffle(SMALL).slice(0, 6 - L)];
          st.target = 101 + Math.floor(Math.random() * 899);
          st.tiles = st.nums.map(v => ({ v, used: false }));
          ctx.save(st); render(); return;
        }
        const t = e.target.closest("[data-t]");
        if (t) {
          const i = +t.dataset.t;
          if (sel === null || op === null || i === sel) { sel = sel === i ? null : i; op = null; render(); return; }
          const a = st.tiles[sel].v, b = st.tiles[i].v;
          if (!okOp(op, a, b)) { render(); $(".msg", el).textContent = op === "−" ? "Answers must stay above zero." : "Division has to come out even."; sel = null; op = null; return; }
          const v = OPS[op](a, b);
          st.tiles[sel].used = true; st.tiles[i].used = true;
          st.tiles.push({ v, made: true, used: false, from: [sel, i] });
          st.steps.push({ text: `${a} ${op} ${b} = ${v}` });
          sel = null; op = null; ctx.save(st); render();
          if (v === st.target) setTimeout(() => finish(false), 400);
          return;
        }
        const o = e.target.closest("[data-o]");
        if (o && sel !== null) { op = o.dataset.o; render(); return; }
        const a = e.target.closest("[data-a]"); if (!a) return;
        if (a.dataset.a === "undo" && st.steps.length) {
          const last = st.tiles.pop(); last.from.forEach(k => st.tiles[k].used = false); st.steps.pop(); sel = null; op = null; ctx.save(st); render();
        }
        if (a.dataset.a === "done") finish(false);
        if (a.dataset.a === "give") finish(true);
      });
      render();
    },
    check() { return { problems: [], preview: "<pre>Fresh numbers and a new target every round.</pre>" }; }
  };

  window.GAMES.letters = letters;
  window.GAMES.numbers = numbers;
  window.CD_SOLVE = solve;
})();
