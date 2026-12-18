/* Puzzle generators. Seeded, so every phone builds the identical puzzle. */
(function (root) {
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const DIRS8 = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

  /* ---------------- Theme search (6 cols x 8 rows) ---------------- */
  function buildSearch(spanner, words, seed, rows = 8, cols = 6) {
    spanner = spanner.toUpperCase().replace(/[^A-Z]/g, "");
    words = words.map(w => w.toUpperCase().replace(/[^A-Z]/g, ""));
    const total = spanner.length + words.reduce((s, w) => s + w.length, 0);
    if (total !== rows * cols) return { error: `Letters add up to ${total}, but the grid needs exactly ${rows * cols}.` };
    const r = rng(seed * 7919 + 17);
    const N = rows * cols;
    const id = (y, x) => y * cols + x;
    let owner, edges, budget;

    const edgeKey = (a, b) => a < b ? a + "-" + b : b + "-" + a;
    function crosses(a, b) {
      const ay = Math.floor(a / cols), ax = a % cols, by = Math.floor(b / cols), bx = b % cols;
      if (ay === by || ax === bx) return false;
      return edges.has(edgeKey(id(ay, bx), id(by, ax)));
    }
    function nbrs(c) {
      const y = Math.floor(c / cols), x = c % cols, out = [];
      for (const [dy, dx] of DIRS8) {
        const ny = y + dy, nx = x + dx;
        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols) out.push(id(ny, nx));
      }
      return out;
    }
    function freeNbrCount(c) { return nbrs(c).filter(n => owner[n] < 0).length; }

    function componentsOk(remaining) {
      const seen = new Uint8Array(N);
      const sizes = [];
      for (let c = 0; c < N; c++) {
        if (owner[c] >= 0 || seen[c]) continue;
        let size = 0; const st = [c]; seen[c] = 1;
        while (st.length) {
          const k = st.pop(); size++;
          for (const n of nbrs(k)) if (owner[n] < 0 && !seen[n]) { seen[n] = 1; st.push(n); }
        }
        sizes.push(size);
      }
      if (!remaining.length) return sizes.length === 0;
      // every component must be a subset-sum of the remaining lengths
      const lens = remaining.map(w => w.length);
      const reach = new Set([0]);
      for (const l of lens) for (const s of [...reach]) reach.add(s + l);
      return sizes.every(s => reach.has(s));
    }

    // random self-avoiding path of length len from start; test(path) decides acceptance at full length
    function path(start, len, test) {
      const p = [start];
      owner[start] = 99;
      function step() {
        if (--budget < 0) return false;
        if (p.length === len) return test(p);
        const last = p[p.length - 1];
        const ns = shuffle(nbrs(last).filter(n => owner[n] < 0 && !crosses(last, n)), r);
        for (const n of ns) {
          p.push(n); owner[n] = 99; edges.add(edgeKey(last, n));
          if (step()) return true;
          edges.delete(edgeKey(last, n)); owner[n] = -1; p.pop();
        }
        return false;
      }
      if (step()) return p.slice();
      owner[start] = -1;
      return null;
    }
    function commit(p, w) { p.forEach(c => owner[c] = w); for (let i = 1; i < p.length; i++) edges.add(edgeKey(p[i - 1], p[i])); }
    function release(p) { p.forEach(c => owner[c] = -1); for (let i = 1; i < p.length; i++) edges.delete(edgeKey(p[i - 1], p[i])); }

    function placeWords(list, placed) {
      if (!list.length) return true;
      if (budget < 0) return false;
      // most constrained free cell must start (or end) some word
      let target = -1, best = 99;
      for (let c = 0; c < N; c++) if (owner[c] < 0) { const f = freeNbrCount(c); if (f < best) { best = f; target = c; } }
      const order = shuffle(list.map((_, i) => i), r).sort((a, b) => list[b].length - list[a].length);
      for (const wi of order) {
        const w = list[wi], rest = list.filter((_, i) => i !== wi);
        for (let tries = 0; tries < 6; tries++) {
          const p = path(target, w.length, () => true);
          if (!p) break;
          release(p); commit(p, 1);
          if (componentsOk(rest)) {
            const rev = r() < 0.5;
            placed.push({ word: w, cells: rev ? p.slice().reverse() : p });
            if (placeWords(rest, placed)) return true;
            placed.pop();
          }
          release(p);
          for (const c of p) owner[c] = -1;
        }
      }
      return false;
    }

    for (let attempt = 0; attempt < 400; attempt++) {
      owner = new Int8Array(N).fill(-1); edges = new Set(); budget = 20000;
      const horizontal = spanner.length >= rows ? r() < 0.5 : true;
      if (!horizontal && spanner.length < rows) continue;
      if (spanner.length < cols) return { error: `The spanner needs at least ${cols} letters to cross the board.` };
      let start;
      if (horizontal) start = id(Math.floor(r() * rows), 0); else start = id(0, Math.floor(r() * cols));
      const sp = path(start, spanner.length, p => {
        const last = p[p.length - 1];
        return horizontal ? last % cols === cols - 1 : Math.floor(last / cols) === rows - 1;
      });
      if (!sp) continue;
      release(sp); commit(sp, 0);
      if (!componentsOk(words)) continue;
      const placed = [];
      budget = 60000;
      if (placeWords(words, placed)) {
        const letters = new Array(N);
        const all = [{ word: spanner, cells: sp, spanner: true }, ...placed];
        for (const p of all) p.cells.forEach((c, i) => letters[c] = p.word[i]);
        return { rows, cols, letters, words: all };
      }
    }
    return { error: "Couldn't fit these words. Try a different seed, or swap a word for one of a different length." };
  }

  /* ---------------- Hidden cats ---------------- */
  function buildCats(n, seed) {
    n = Math.max(5, Math.min(10, n | 0));
    const r = rng(seed * 104729 + 3);
    function perm() {
      const p = [];
      const used = new Array(n).fill(false);
      function go(i) {
        if (i === n) return true;
        for (const c of shuffle([...Array(n).keys()], r)) {
          if (used[c] || (i && Math.abs(p[i - 1] - c) < 2)) continue;
          used[c] = true; p[i] = c;
          if (go(i + 1)) return true;
          used[c] = false;
        }
        return false;
      }
      go(0); return p;
    }
    function regions(cats) {
      const reg = new Array(n * n).fill(-1);
      cats.forEach((c, row) => reg[row * n + c] = row);
      let left = n * n - n;
      while (left) {
        const opts = [];
        for (let k = 0; k < n * n; k++) if (reg[k] < 0) {
          const y = Math.floor(k / n), x = k % n;
          for (const [dy, dx] of [[1,0],[-1,0],[0,1],[0,-1]]) {
            const yy = y + dy, xx = x + dx;
            if (yy >= 0 && yy < n && xx >= 0 && xx < n && reg[yy * n + xx] >= 0) opts.push([k, reg[yy * n + xx]]);
          }
        }
        const [k, g] = opts[Math.floor(r() * opts.length)];
        reg[k] = g; left--;
      }
      return reg;
    }
    function solve(reg, clues, limit) {
      const sols = [], p = [], colUsed = new Array(n).fill(false), regUsed = new Array(n).fill(false);
      const isCat = (y, x) => y >= 0 && y < p.length && p[y] === x;
      function clueOk(y, x, v, final) {
        let cnt = 0;
        for (const [dy, dx] of DIRS8) if (isCat(y + dy, x + dx)) cnt++;
        // rows below the clue not yet placed can still add cats
        const done = final || p.length > y + 1;
        return done ? cnt === v : cnt <= v;
      }
      function go(row) {
        if (sols.length >= limit) return;
        if (row === n) { sols.push(p.slice()); return; }
        for (let c = 0; c < n; c++) {
          const k = row * n + c;
          if (colUsed[c] || regUsed[reg[k]] || clues.has(k)) continue;
          if (row && Math.abs(p[row - 1] - c) < 2) continue;
          p[row] = c;
          let ok = true;
          for (const [ck, v] of clues) {
            const y = Math.floor(ck / n);
            if (y >= row - 1 && y <= row + 1 || y < row) { if (!clueOk(y, ck % n, v, row === n - 1)) { ok = false; break; } }
          }
          if (ok) { colUsed[c] = regUsed[reg[k]] = true; go(row + 1); colUsed[c] = regUsed[reg[k]] = false; }
          p.length = row;
        }
      }
      go(0); return sols;
    }
    // Human-style solver: returns true if the board can be finished step by step, no guessing.
    // With hint=true it stops at the first cat it can place from the known marks and says why.
    function logicSolve(reg, clues, init, hint) {
      const N = n * n, v = new Int8Array(N); // 0 unknown, 1 empty, 2 cat
      for (const [k] of clues) v[k] = 1;
      const units = [];
      for (let i = 0; i < n; i++) { units.push([...Array(n).keys()].map(x => i * n + x)); units.push([...Array(n).keys()].map(y => y * n + i)); }
      for (let g = 0; g < n; g++) units.push([...Array(N).keys()].filter(k => reg[k] === g));
      const nb = k => { const y = Math.floor(k / n), x = k % n, o = []; for (const [dy, dx] of DIRS8) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < n && xx >= 0 && xx < n) o.push(yy * n + xx); } return o; };
      const sees = k => { const y = Math.floor(k / n), x = k % n, s = new Set(nb(k)); for (let i = 0; i < n; i++) { s.add(y * n + i); s.add(i * n + x); } for (let j = 0; j < N; j++) if (reg[j] === reg[k]) s.add(j); s.delete(k); return s; };
      const SEES = [...Array(N).keys()].map(sees), NB = [...Array(N).keys()].map(nb);
      function place(k) { v[k] = 2; for (const j of SEES[k]) if (v[j] === 0) v[j] = 1; }
      if (init) init.forEach((x, k) => { if (x === 2) place(k); else if (x === 1 && v[k] === 0) v[k] = 1; });
      const KIND = ["row", "column", "patch"];
      const rowsOf = cells => new Set(cells.map(k => Math.floor(k / n))), colsOf = cells => new Set(cells.map(k => k % n));
      function subsets(arr, size, f, start = 0, cur = []) { if (cur.length === size) return f(cur); for (let i = start; i < arr.length; i++) { cur.push(arr[i]); if (subsets(arr, size, f, i + 1, cur)) return true; cur.pop(); } return false; }
      for (let guard = 0; guard < 500; guard++) {
        let changed = false;
        // singles
        for (let ui = 0; ui < units.length; ui++) {
          const u = units[ui];
          if (u.some(k => v[k] === 2)) continue;
          const c = u.filter(k => v[k] === 0);
          if (c.length === 0) return hint ? null : false;
          if (c.length === 1) { if (hint) return { k: c[0], why: KIND[ui < 2 * n ? ui % 2 : 2] }; place(c[0]); changed = true; }
        }
        // number clues
        for (const [k, val] of clues) {
          const cats = NB[k].filter(j => v[j] === 2).length, unk = NB[k].filter(j => v[j] === 0);
          if (unk.length && cats === val) { unk.forEach(j => v[j] = 1); changed = true; }
          else if (unk.length && cats + unk.length === val) { if (hint) return { k: unk[0], why: "number", at: k }; unk.forEach(place); changed = true; }
        }
        if (changed) continue;
        // pigeonhole: k open regions confined to k rows/cols (and the reverse)
        // units of ONE kind are disjoint, so k of them need k different rows/cols/patches
        const kinds = [units.filter((_, i) => i < 2 * n && i % 2 === 0), units.filter((_, i) => i < 2 * n && i % 2 === 1), units.slice(2 * n)]
          .map(list => list.filter(u => !u.some(k => v[k] === 2)).map(u => u.filter(k => v[k] === 0)));
        for (let size = 1; size <= 3 && !changed; size++) for (const regs of kinds) {
          if (changed) break;
          subsets(regs, size, set => {
            const cells = set.flat();
            for (const [axis, f] of [[0, rowsOf], [1, colsOf]]) {
              const ls = f(cells); if (ls.size !== size) continue;
              const inSet = new Set(cells);
              for (let k = 0; k < N; k++) if (v[k] === 0 && !inSet.has(k) && ls.has(axis ? k % n : Math.floor(k / n))) { v[k] = 1; changed = true; }
              // regions confined
              const rg = new Set(cells.map(k => reg[k]));
              if (rg.size === size) for (let k = 0; k < N; k++) if (v[k] === 0 && !inSet.has(k) && rg.has(reg[k])) { v[k] = 1; changed = true; }
            }
            return changed;
          });
        }
        if (changed) continue;
        // a cat here would wipe out some row, column or patch, or overfill a number
        for (let k = 0; k < N && !changed; k++) {
          if (v[k] !== 0) continue;
          const kill = new Set(SEES[k]); kill.add(k);
          const bad = units.some(u => !u.some(j => v[j] === 2) && !u.includes(k) && u.every(j => v[j] !== 0 || kill.has(j)))
            || clues.some(([c, val]) => NB[c].includes(k) && NB[c].filter(j => v[j] === 2).length + 1 > val)
            || clues.some(([c, val]) => NB[c].filter(j => v[j] === 2 || j === k || (v[j] === 0 && !SEES[k].has(j))).length < val);
          if (bad) { v[k] = 1; changed = true; }
        }
        if (!changed) break;
      }
      if (hint) return null;
      return v.filter(x => x === 2).length === n ? v : null;
    }

    let best = null, fallback = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const cats = perm(), reg = regions(cats), clues = new Map();
      const countAt = k => { const y = Math.floor(k / n), x = k % n; let c = 0; for (const [dy, dx] of DIRS8) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < n && xx >= 0 && xx < n && cats[yy] === xx) c++; } return c; };
      let guard = 0;
      while (guard++ < 40) {
        const sols = solve(reg, clues, 2);
        if (sols.length === 1) {
          if (logicSolve(reg, [...clues])) break;
          // unique but needs guessing: reveal a number on a non-cat square to give a foothold
          const free = [];
          for (let k = 0; k < n * n; k++) if (!clues.has(k) && cats[Math.floor(k / n)] !== k % n) free.push(k);
          const k = free[Math.floor(r() * free.length)];
          clues.set(k, countAt(k));
          continue;
        }
        const other = sols.find(s => s.some((c, i) => c !== cats[i]));
        const cand = [];
        other.forEach((c, row) => { if (cats[row] !== c) cand.push(row * n + c); });
        const k = cand[Math.floor(r() * cand.length)];
        clues.set(k, countAt(k));
      }
      if (!fallback || clues.size < fallback.clues.size) fallback = { cats, reg, clues };
      if (!logicSolve(reg, [...clues])) continue;
      if (!best || clues.size < best.clues.size) best = { cats, reg, clues };
      if (clues.size <= 2) break;
    }
    if (!best) best = fallback;
    // a couple of number squares for flavour even when not strictly needed
    while (best.clues.size < 2) {
      const k = Math.floor(r() * n * n), y = Math.floor(k / n);
      if (best.cats[y] === k % n || best.clues.has(k)) continue;
      let c = 0; for (const [dy, dx] of DIRS8) { const yy = y + dy, xx = k % n + dx; if (yy >= 0 && yy < n && xx >= 0 && xx < n && best.cats[yy] === xx) c++; }
      best.clues.set(k, c);
    }
    const fin = [...best.clues];
    return { n, cats: best.cats, regions: best.reg, clues: fin, logical: logicSolve(best.reg, fin), hint: marks => logicSolve(best.reg, fin, marks, true) };
  }

  root.Gen = { rng, shuffle, buildSearch, buildCats };
})(typeof window !== "undefined" ? window : globalThis);
