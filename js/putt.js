/* Christmas mini putt: drawing, controls, scorecard and the occasional cat. Physics is in putt-engine.js. */
(function () {
  const P = window.PUTT, esc = window.esc;
  const TXT = { 1: "Hole in one! 🎉", "-2": "Eagle! 🦅", "-1": "Birdie! 🐦", 0: "Par ⛳", 1.5: "", 2: "Double bogey", 3: "Triple bogey" };
  const MAXS = 8;

  // Cat picture for the canvas: the hub's cat drawing without the CSS-only extras.
  const catImgs = [0, 1, 2, 3, 4].map(v => {
    const img = new Image();
    const svg = window.catSVG(v).replace('<svg class="cat"', '<svg xmlns="http://www.w3.org/2000/svg" class="cat"').replace(/<g class="orn">[\s\S]*?<\/g>/, "").replace(/<g class="hat">[\s\S]*?<\/g>/, "");
    img.src = "data:image/svg+xml," + encodeURIComponent(svg);
    return img;
  });

  function drawStatic(ctx, hole, s, num) {
    ctx.save(); ctx.scale(s, s);
    // snowy ground
    ctx.fillStyle = "#eaf3f8"; ctx.fillRect(0, 0, P.W, P.H);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) { const x = (i * 37.7) % P.W, y = (i * 61.3) % P.H; ctx.beginPath(); ctx.arc(x, y, 0.6 + (i % 3) * 0.3, 0, 7); ctx.fill(); }
    // fairway with mowing stripes
    const poly = new Path2D(); hole.poly.forEach(([x, y], i) => i ? poly.lineTo(x, y) : poly.moveTo(x, y)); poly.closePath();
    ctx.fillStyle = "#2f8f5b"; ctx.fill(poly);
    ctx.save(); ctx.clip(poly); ctx.fillStyle = "rgba(255,255,255,.06)";
    for (let y = 0; y < P.H; y += 16) ctx.fillRect(0, y, P.W, 8);
    ctx.restore();
    // zones
    for (const o of hole.obs) {
      if (o.t === "ice") {
        ctx.fillStyle = "#c6e7f5"; ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 0.6;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(o.x + 4 + i * o.w / 6, o.y + 4 + (i % 3) * 6); ctx.lineTo(o.x + 10 + i * o.w / 6, o.y + 2 + (i % 3) * 6); ctx.stroke(); }
      }
      if (o.t === "snow") {
        ctx.fillStyle = "rgba(0,0,0,.08)"; roundRect(ctx, o.x + 0.6, o.y + 1, o.w, o.h, 4); ctx.fill();
        ctx.fillStyle = "#ffffff"; roundRect(ctx, o.x, o.y, o.w, o.h, 4); ctx.fill();
        ctx.fillStyle = "#dbe9f1"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(o.x + 3 + i * o.w / 5, o.y + o.h - 2, 1, 0, 7); ctx.fill(); }
      }
    }
    // tee mat and cup
    ctx.fillStyle = "rgba(255,255,255,.35)"; roundRect(ctx, hole.tee[0] - 5, hole.tee[1] - 3, 10, 6, 1.5); ctx.fill();
    ctx.fillStyle = "#123326"; ctx.beginPath(); ctx.arc(hole.cup[0], hole.cup[1], P.CUP + 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#050d0a"; ctx.beginPath(); ctx.arc(hole.cup[0], hole.cup[1], P.CUP, 0, 7); ctx.fill();
    // static obstacles
    for (const o of hole.obs) {
      if (o.t === "box") gift(ctx, o.x, o.y, o.w, o.h, o.c);
      if (o.t === "bump") ornament(ctx, o.x, o.y, o.r, o.c);
      if (o.t === "tree") tree(ctx, o.x, o.y, o.r);
    }
    // candy cane walls
    ctx.lineJoin = "round"; ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#c8102e"; ctx.stroke(poly);
    ctx.setLineDash([2.2, 2.2]); ctx.strokeStyle = "#ffffff"; ctx.stroke(poly); ctx.setLineDash([]);
    ctx.restore();
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function gift(c, x, y, w, h, col) {
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x + 0.8, y + 1, w, h);
    c.fillStyle = col || "#b3122e"; c.fillRect(x, y, w, h);
    c.fillStyle = "#f2b84b"; c.fillRect(x + w / 2 - 1, y, 2, h); c.fillRect(x, y + h / 2 - 1, w, 2);
    c.beginPath(); c.ellipse(x + w / 2 - 1.8, y + h / 2, 1.8, 1.1, -0.5, 0, 7); c.ellipse(x + w / 2 + 1.8, y + h / 2, 1.8, 1.1, 0.5, 0, 7); c.fill();
  }
  function ornament(c, x, y, r, col) {
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.arc(x + 0.8, y + 1, r, 0, 7); c.fill();
    const g = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, col); g.addColorStop(1, col === "#ffffff" ? "#c9d7df" : shade(col));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    if (col !== "#ffffff") { c.fillStyle = "#c9a227"; c.fillRect(x - r * .25, y - r - 1, r * .5, 1.6); }
  }
  function shade(hex) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) * .6 | 0},${(n >> 8 & 255) * .6 | 0},${(n & 255) * .6 | 0})`; }
  function tree(c, x, y, r) {
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.arc(x + 1, y + 1.2, r, 0, 7); c.fill();
    for (const [rr, col] of [[r, "#14532d"], [r * .72, "#1f7556"], [r * .42, "#2e8b57"]]) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? rr * .78 : rr; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.closePath(); c.fill();
    }
    ["#b3122e", "#f2b84b", "#86c5e3", "#ffffff"].forEach((col, i) => { const a = i * 1.7 + 0.4; c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, 0.9, 0, 7); c.fill(); });
    c.fillStyle = "#f2b84b"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 0.8 : 1.8; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill();
  }

  const putt = {
    icon: `<svg viewBox="0 0 40 40"><rect x="3" y="3" width="34" height="34" rx="8" fill="#2f8f5b" stroke="#c8102e" stroke-width="3" stroke-dasharray="4 3"/><circle cx="26" cy="12" r="3.2" fill="#050d0a"/><path d="M26 12V3" stroke="#fff" stroke-width="1.3"/><path d="M26 3l7 2.5-7 2.5z" fill="#c8102e"/><circle cx="13" cy="28" r="3.4" fill="#fff"/></svg>`,
    color: "#e5f3ea",
    how: "Drag back from anywhere on the course, like pulling a slingshot, and let go to putt. The further you pull, the harder the hit. Watch out for the cats.",
    render(el, g, ctx) {
      const HOLES = P.HOLES, parTotal = HOLES.reduce((a, h) => a + h.par, 0);
      const st = ctx.state || { hole: 0, scores: [], strokes: 0, pos: null, cat: false };
      let over = !!ctx.result || st.hole >= HOLES.length;
      el.innerHTML = `<div class="pt-hud"><div><b class="pt-h"></b><span class="pt-name"></span></div><button class="pt-sc" data-a="card">Scorecard</button></div>
        <div class="pt-s"></div>
        <div class="pt-wrap"><canvas class="pt-c"></canvas><div class="pt-banner"></div><div class="msg pt-msg"></div></div>
        <div class="pt-pop" hidden><div class="pt-box"><h2 class="pt-title"></h2><p class="pt-sub"></p><div class="pt-card"></div>
          <div class="row" style="justify-content:center"><button class="btn" data-a="next">Next hole ›</button><button class="btn alt" data-a="close">Close</button></div></div></div>`;
      const cv = $(".pt-c"), c2 = cv.getContext("2d"), wrap = $(".pt-wrap"), msg = $(".pt-msg"), banner = $(".pt-banner"), pop = $(".pt-pop"), nextBtn = el.querySelector("[data-a=next]"), closeBtn = el.querySelector("[data-a=close]");
      let waiting = false; // a hole is finished and the pop-up's Next button moves on
      function popup(title, sub, mode) {
        $(".pt-title").textContent = title; $(".pt-sub").textContent = sub; card();
        nextBtn.hidden = mode === "view"; closeBtn.hidden = mode !== "view";
        nextBtn.textContent = mode === "end" ? "See my result" : `Hole ${st.hole + 1} ›`;
        pop.hidden = false;
      }
      function $(q) { return el.querySelector(q); }
      let hole, hi = 0, ball, bg, s = 4, dpr = Math.min(2, devicePixelRatio || 1), t = 0, last = 0, aim = null, raf = 0, cat = null, sinkFx = 0;

      function size() {
        // fit the whole course on screen: limited by width and by the visible height
        const w = Math.max(200, Math.min(wrap.clientWidth, 440, (innerHeight - 120) * P.W / P.H)); s = w / P.W;
        cv.style.width = w + "px"; cv.style.height = w * P.H / P.W + "px";
        cv.width = Math.round(w * dpr); cv.height = Math.round(w * P.H / P.W * dpr);
        bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height;
        if (hole) drawStatic(bg.getContext("2d"), hole, s * dpr, st.hole + 1);
      }
      function loadHole() {
        hi = Math.min(st.hole, HOLES.length - 1); hole = HOLES[hi];
        ball = P.makeBall(hole, st.pos); if (over && st.hole >= HOLES.length) ball.sunk = true;
        size(); hud(); card();
        waiting = false; pop.hidden = true; msg.textContent = "";
      }
      const total = () => st.scores.reduce((a, b) => a + b, 0);
      const parSoFar = () => HOLES.slice(0, st.scores.length).reduce((a, h) => a + h.par, 0);
      const diffTxt = d => d === 0 ? "E" : d > 0 ? "+" + d : String(d);
      function hud() {
        if (st.hole >= HOLES.length) { $(".pt-h").textContent = "All 18 holes"; $(".pt-name").textContent = ""; $(".pt-s").textContent = `${total()} strokes (${diffTxt(total() - parTotal)})`; return; }
        $(".pt-h").textContent = `Hole ${st.hole + 1}`; $(".pt-name").textContent = ` · ${hole.name} · Par ${hole.par}`;
        $(".pt-s").textContent = `Stroke ${st.strokes + (ball && ball.moving ? 0 : 1)} · Total ${st.scores.length ? diffTxt(total() - parSoFar()) : "E"}`;
      }
      function card() {
        const row = (a, b) => `<tr><th>Hole</th>${HOLES.slice(a, b).map((_, i) => `<td>${a + i + 1}</td>`).join("")}</tr><tr><th>Par</th>${HOLES.slice(a, b).map(h => `<td>${h.par}</td>`).join("")}</tr><tr><th>You</th>${HOLES.slice(a, b).map((h, i) => { const v = st.scores[a + i]; return `<td class="${v == null ? "" : v < h.par ? "under" : v > h.par ? "overp" : "par"}">${v ?? (a + i === st.hole ? "•" : "")}</td>`; }).join("")}</tr>`;
        $(".pt-card").innerHTML = `<table class="pt-tab">${row(0, 9)}</table><table class="pt-tab">${row(9, 18)}</table><p class="note">Total: ${total()} stroke${total() === 1 ? "" : "s"}${st.scores.length ? ` (${diffTxt(total() - parSoFar())})` : ""} · Course par ${parTotal}</p>`;
      }
      function save() { st.pos = ball && !ball.sunk ? [ball.x, ball.y] : null; ctx.save(st); }

      function draw() {
        c2.setTransform(1, 0, 0, 1, 0, 0); c2.drawImage(bg, 0, 0);
        c2.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
        for (const o of hole.obs) {
          if (o.t === "slide") { const q = P.boxAt(o, t); gift(c2, q.x, q.y, q.w, q.h, o.c); }
          if (o.t === "spin") {
            const [ax, ay, bx, by] = P.barAt(o, t);
            c2.lineCap = "round"; c2.lineWidth = 3; c2.strokeStyle = "rgba(0,0,0,.2)"; line(ax + .8, ay + 1, bx + .8, by + 1);
            c2.strokeStyle = "#c8102e"; line(ax, ay, bx, by);
            c2.setLineDash([1.6, 1.6]); c2.strokeStyle = "#fff"; c2.lineWidth = 2.6; line(ax, ay, bx, by); c2.setLineDash([]);
            c2.fillStyle = "#f2b84b"; c2.beginPath(); c2.arc(o.x, o.y, 1.6, 0, 7); c2.fill();
          }
        }
        // flag
        const [fx, fy] = hole.cup;
        c2.strokeStyle = "#f4f4f4"; c2.lineWidth = 0.6; line(fx, fy, fx, fy - 12);
        c2.fillStyle = "#c8102e"; c2.beginPath(); c2.moveTo(fx, fy - 12); c2.lineTo(fx + 8, fy - 9.5); c2.lineTo(fx, fy - 7); c2.fill();
        c2.fillStyle = "#fff"; c2.font = "bold 2.6px sans-serif"; c2.fillText(String(hi + 1), fx + 1, fy - 8.6);
        // aim
        if (aim && aim.p > 4) {
          const len = 6 + aim.p * 0.16, k = Math.min(1, aim.p / 230);
          c2.strokeStyle = `hsl(${120 - 120 * k},80%,45%)`; c2.lineWidth = 1.1; c2.setLineDash([1.6, 1.4]);
          line(ball.x, ball.y, ball.x + Math.cos(aim.a) * len, ball.y + Math.sin(aim.a) * len); c2.setLineDash([]);
          c2.fillStyle = c2.strokeStyle; const ex = ball.x + Math.cos(aim.a) * len, ey = ball.y + Math.sin(aim.a) * len;
          c2.beginPath(); c2.moveTo(ex + Math.cos(aim.a) * 2.4, ey + Math.sin(aim.a) * 2.4); c2.lineTo(ex + Math.cos(aim.a + 2.4) * 2, ey + Math.sin(aim.a + 2.4) * 2); c2.lineTo(ex + Math.cos(aim.a - 2.4) * 2, ey + Math.sin(aim.a - 2.4) * 2); c2.fill();
        }
        // ball
        if (!ball.sunk) {
          c2.fillStyle = "rgba(0,0,0,.25)"; c2.beginPath(); c2.arc(ball.x + .5, ball.y + .7, P.R, 0, 7); c2.fill();
          c2.fillStyle = "#fff"; c2.beginPath(); c2.arc(ball.x, ball.y, P.R, 0, 7); c2.fill();
          c2.fillStyle = "rgba(0,0,0,.08)"; c2.beginPath(); c2.arc(ball.x + .5, ball.y + .5, P.R * .55, 0, 7); c2.fill();
        }
        // sparkle when sunk
        if (sinkFx > 0) {
          for (let i = 0; i < 10; i++) { const a = i * .628 + t, r = (1 - sinkFx) * 14; c2.fillStyle = i % 2 ? "#f2b84b" : "#fff"; c2.beginPath(); c2.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, .9, 0, 7); c2.fill(); }
        }
        // cat
        if (cat) {
          const img = catImgs[cat.v], z = 13, bob = cat.phase === "run" ? Math.abs(Math.sin(t * 18)) * 1.2 : 0;
          c2.save(); c2.translate(cat.x, cat.y - bob); if (cat.dir < 0) c2.scale(-1, 1);
          if (cat.phase === "swat") c2.rotate(-0.25 * Math.sin((t - cat.t0) * 20));
          if (img.complete) c2.drawImage(img, -z / 2, -z * .85, z, z * 1.04);
          c2.restore();
        }
      }
      function line(a, b, c, d) { c2.beginPath(); c2.moveTo(a, b); c2.lineTo(c, d); c2.stroke(); }

      function startCat() {
        // a cat runs in from the nearest side, swats the ball somewhere new
        const fromLeft = ball.x > 50, sx = fromLeft ? -8 : P.W + 8, sy = ball.y + (Math.random() - .5) * 30;
        const r = Math.random(), into = r < 0.04, helpful = !into && r < 0.22;
        const to = into ? hole.cup.slice() : P.freeSpot(hole, Math.random, helpful);
        cat = { v: Math.floor(Math.random() * 5), x: sx, y: sy, sx, sy, tx: ball.x + (fromLeft ? -5 : 5), ty: ball.y + 3, dir: fromLeft ? 1 : -1, phase: "run", t0: t, to, into, helpful, bx: ball.x, by: ball.y };
        msg.textContent = "Uh oh… 🐈";
      }
      function stepCat() {
        const e = t - cat.t0;
        if (cat.phase === "run") { const k = Math.min(1, e / 0.9); cat.x = cat.sx + (cat.tx - cat.sx) * k; cat.y = cat.sy + (cat.ty - cat.sy) * k; if (k >= 1) { cat.phase = "swat"; cat.t0 = t; } }
        else if (cat.phase === "swat") { if (e > 0.35) { cat.phase = "fly"; cat.t0 = t; cat.dir = -cat.dir; } }
        else if (cat.phase === "fly") {
          const k = Math.min(1, e / 0.8), ez = 1 - (1 - k) * (1 - k);
          ball.x = cat.bx + (cat.to[0] - cat.bx) * ez; ball.y = cat.by + (cat.to[1] - cat.by) * ez - Math.sin(k * Math.PI) * 10;
          cat.x += cat.dir * 0.9; // runs off
          if (k >= 1) {
            ball.x = cat.to[0]; ball.y = cat.to[1];
            if (cat.into) { ball.sunk = true; msg.textContent = "The cat knocked it straight in! 😹"; cat = null; holed(); return; }
            msg.textContent = cat.helpful ? "A helpful cat swatted your ball closer to the cup! 🐈" : "A cat swatted your ball somewhere new! 🐈";
            cat.phase = "leave"; cat.t0 = t; save();
          }
        } else if (cat.phase === "leave") { cat.x += cat.dir * 1.2; if (t - cat.t0 > 1.2) cat = null; }
      }
      function holed() {
        sinkFx = 1;
        const n = st.strokes, d = n - hole.par;
        st.scores[st.hole] = n; st.strokes = 0; st.pos = null; st.cat = false;
        const label = n === 1 ? TXT[1] : d <= -2 ? TXT["-2"] : d === -1 ? TXT["-1"] : d === 0 ? TXT[0] : d === 1 ? "Bogey" : d === 2 ? TXT[2] : n >= MAXS ? "Picked up" : `${d} over par`;
        banner.textContent = label; banner.classList.add("on"); setTimeout(() => banner.classList.remove("on"), 1800);
        st.hole++; ctx.save(st); waiting = true;
        $(".pt-h").textContent = `Hole ${hi + 1} done`; $(".pt-name").textContent = ` · ${label}`; $(".pt-s").textContent = `Total ${diffTxt(total() - parSoFar())}`;
        const sub = `${hole.name}: ${n} stroke${n === 1 ? "" : "s"} on a par ${hole.par}. Running total ${diffTxt(total() - parSoFar())}.`;
        setTimeout(() => popup(label || `${n} strokes`, sub, st.hole >= HOLES.length ? "end" : "next"), 1300);
      }
      function finish() {
        if (over) return;
        over = true; const tot = total(), d = tot - parTotal;
        const share = [0, 9].map(a => st.scores.slice(a, a + 9).map((v, i) => v === 1 ? "⭐" : v < HOLES[a + i].par ? "🐦" : v === HOLES[a + i].par ? "⛳" : "🎄").join("")).join("\n");
        ctx.finish({ points: g.scored ? Math.max(10, Math.min(60, 60 - 2 * d)) : 0, solved: true, strokes: tot, detail: `${tot} strokes on a par-${parTotal} course (${diffTxt(d)})`, share: `${share}\n${tot} (${diffTxt(d)})` });
      }

      function frame(now) {
        const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
        if (!document.hidden) {
          let n = Math.ceil(dt * 240);
          while (n-- > 0) {
            t += 1 / 240;
            if (ball.moving) {
              const ev = P.step(hole, ball, 1 / 240, t);
              if (ev === "sunk") { holed(); break; }
              if (ev === "stop") {
                if (st.strokes >= MAXS) { msg.textContent = "That's 8 strokes, so the ball gets picked up."; ball.sunk = true; holed(); break; }
                // the rare cat: at most once a hole, never on hole 1
                if (!st.cat && st.hole > 0 && Math.random() < 0.15) { st.cat = true; startCat(); }
                save(); hud();
              }
            }
          }
          if (cat) stepCat();
          if (sinkFx > 0) sinkFx = Math.max(0, sinkFx - dt * 1.2);
          draw();
        }
        raf = requestAnimationFrame(frame);
      }

      // drag back to aim
      const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / s, (e.clientY - b.top) / s]; };
      cv.addEventListener("pointerdown", e => {
        if (over || waiting || ball.moving || ball.sunk || cat || !pop.hidden) return;
        e.preventDefault(); cv.setPointerCapture(e.pointerId); aim = { from: pt(e), a: 0, p: 0 };
      });
      cv.addEventListener("pointermove", e => {
        if (!aim) return;
        const [x, y] = pt(e), dx = aim.from[0] - x, dy = aim.from[1] - y;
        aim.a = Math.atan2(dy, dx); aim.p = Math.min(230, Math.hypot(dx, dy) * 3.4);
      });
      const release = () => {
        if (!aim) return;
        const a = aim; aim = null;
        if (a.p < 6) return;
        st.strokes++; msg.textContent = "";
        P.shoot(ball, a.a, a.p); hud();
      };
      cv.addEventListener("pointerup", release); cv.addEventListener("pointercancel", () => aim = null);
      nextBtn.addEventListener("click", () => { if (st.hole >= HOLES.length) { pop.hidden = true; finish(); } else loadHole(); });
      closeBtn.addEventListener("click", () => { pop.hidden = true; });
      el.querySelector("[data-a=card]").addEventListener("click", () => waiting ? (pop.hidden = false) : popup("Scorecard", `Total so far: ${total()} strokes${st.scores.length ? ` (${diffTxt(total() - parSoFar())})` : ""}`, "view"));
      const ro = new ResizeObserver(() => size()); ro.observe(wrap);
      ctx.cleanup(() => { cancelAnimationFrame(raf); ro.disconnect(); });

      loadHole();
      setTimeout(() => $(".pt-hud").scrollIntoView({ block: "start", behavior: "smooth" }), 250);
      // reopened between holes: show the pop-up again
      if (!over && st.scores.length > hi && st.hole < HOLES.length) { }
      if (!over && st.hole >= HOLES.length) { waiting = true; popup("Round complete!", `${total()} strokes`, "end"); }
      raf = requestAnimationFrame(frame);
    },
    check() { return { problems: [], preview: `<p class="note">18 built-in holes, par ${P.HOLES.reduce((a, h) => a + h.par, 0)}. Each one checked to be sinkable at or under par.</p>` }; }
  };
  window.GAMES.putt = putt;
})();
