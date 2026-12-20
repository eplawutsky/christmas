/* Mini putt: the 18 holes and the ball physics. No drawing here, so it can be tested on its own.
   Every hole lives in a 100 x 160 box. y grows downwards. */
(function (root) {
  const W = 100, H = 160, R = 1.8, CUP = 2.7;

  const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  // points along a circle arc, angles in degrees (0 = right, 90 = up on screen)
  const arc = (cx, cy, r, a1, a2, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a1 + (a2 - a1) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; });
  // a five-pointed star
  const star = (cx, cy, ro, ri) => Array.from({ length: 10 }, (_, i) => { const a = (90 + i * 36) * Math.PI / 180, r = i % 2 ? ri : ro; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; });
  // a winding lane of width w following x = f(y), from y1 (bottom) up to y2 (top)
  function lane(f, y1, y2, w, n = 28) {
    const L = [], Rt = [];
    for (let i = 0; i <= n; i++) {
      const y = y1 + (y2 - y1) * i / n, x = f(y), d = (f(y + 0.5) - f(y - 0.5)), k = w / 2 / Math.hypot(1, d);
      L.push([x - k, y + d * k]); Rt.push([x + k, y - d * k]);
    }
    return [...L, ...Rt.reverse()];
  }
  // the outline of a menorah: base, stem, branch bar and nine candle cups
  function menorah() {
    const pts = [[28, 152], [72, 152], [72, 142], [55, 142], [55, 104], [96, 104], [96, 30]];
    const cw = 8, gap = 2.5, xs = Array.from({ length: 9 }, (_, i) => 96 - i * (cw + gap));
    for (let i = 0; i < 9; i++) {
      const xr = xs[i], xl = xr - cw, top = i === 4 ? 18 : 30;
      if (i) pts.push([xr, top]);
      pts.push([xl, top]);
      if (i < 8) pts.push([xl, 82]);
      if (i < 8) pts.push([xl - gap, 82]);
    }
    pts.push([4, 104], [45, 104], [45, 142], [28, 142]);
    return pts;
  }
  // a bell: flared lip at the bottom, round dome on top
  function bell() {
    const right = [[92, 146], [93, 139], [82, 131], [76, 114], [73, 94], [71, 74], [68, 56]];
    return [...right, ...arc(50, 56, 18, 0, 180, 16), ...right.slice().reverse().map(([x, y]) => [100 - x, y])];
  }
  // three stacked snowballs (same centre line), traced down the right side and back up the left
  function snowman() {
    const C = [[54, 14], [84, 20], [120, 27]], top = 40, bot = 147, R2 = [], n = 64;
    for (let i = 0; i <= n; i++) {
      const y = top + (bot - top) * i / n;
      const w = Math.max(...C.map(([cy, r]) => Math.abs(y - cy) < r ? Math.sqrt(r * r - (y - cy) ** 2) : 0));
      R2.push([50 + Math.max(w, 0.5), y]);
    }
    return [...R2, ...R2.slice().reverse().map(([x, y]) => [100 - x, y])];
  }

  // Obstacles: box (gift), bump (bouncy ornament), tree (round, soft), ice / snow (zones),
  // spin (rotating candy cane: cx, cy, len, speed rad/s), slide (gift moving side to side).
  const HOLES = [
    { name: "Straight to the Star", par: 2, poly: rect(26, 15, 74, 150), tee: [50, 138], cup: [50, 30],
      obs: [{ t: "snow", x: 26, y: 96, w: 48, h: 9 }, { t: "bump", x: 50, y: 58, r: 4, c: "#f2b84b" }] },
    { name: "Gift in the Way", par: 2, poly: rect(22, 15, 78, 150), tee: [50, 138], cup: [50, 30],
      obs: [{ t: "box", x: 40, y: 72, w: 20, h: 16, c: "#b3122e" }] },
    { name: "Elf Lane", par: 3, poly: [[55, 150], [85, 150], [85, 18], [15, 18], [15, 52], [55, 52]], tee: [70, 138], cup: [27, 34], obs: [] },
    { name: "Star of Wonder", par: 3, poly: star(50, 88, 48, 20), tee: [30, 117], cup: [70, 115],
      obs: [{ t: "bump", x: 50, y: 88, r: 5, c: "#f2b84b" }, { t: "bump", x: 44, y: 76, r: 3.5, c: "#b3122e" }, { t: "bump", x: 56, y: 76, r: 3.5, c: "#86c5e3" }] },
    { name: "Candy Cane", par: 3, poly: [[40, 150], [58, 150], [58, 56], ...arc(70, 56, 12, 180, 0), [82, 56], [82, 92], [98, 92], [98, 56], ...arc(70, 56, 28, 0, 180)], tee: [49, 140], cup: [90, 86],
      obs: [{ t: "bump", x: 70, y: 36, r: 3, c: "#b3122e" }, { t: "snow", x: 82, y: 66, w: 16, h: 10 }] },
    { name: "Ribbon Road", par: 3, poly: lane(y => 50 + 26 * Math.sin((150 - y) / 136 * Math.PI * 1.5), 150, 14, 24), tee: [50, 141], cup: [22, 26],
      obs: [{ t: "snow", x: 68, y: 104, w: 16, h: 12 }, { t: "snow", x: 44, y: 56, w: 16, h: 12 }] },
    { name: "Down the Chimney", par: 3, poly: [[15, 150], [85, 150], [85, 100], [60, 75], [60, 15], [40, 15], [40, 75], [15, 100]], tee: [50, 138], cup: [50, 24],
      obs: [{ t: "spin", x: 50, y: 108, len: 11, speed: 1.6 }, { t: "box", x: 40, y: 62, w: 11, h: 4, c: "#9c3b2a" }, { t: "box", x: 49, y: 44, w: 11, h: 4, c: "#9c3b2a" }] },
    { name: "Gingerbread House", par: 3, poly: [[15, 150], [85, 150], [85, 72], [50, 26], [15, 72]], tee: [24, 140], cup: [50, 46],
      obs: [{ t: "box", x: 15, y: 90, w: 52, h: 5, c: "#a0612b" }, { t: "bump", x: 74, y: 118, r: 3.5, c: "#d8336b" }, { t: "bump", x: 36, y: 66, r: 3, c: "#3fae5a" }, { t: "bump", x: 64, y: 66, r: 3, c: "#f2b84b" }] },
    { name: "Sliding Presents", par: 3, poly: rect(20, 15, 80, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "slide", x: 50, y: 80, w: 18, h: 12, amp: 16, speed: 1.3, c: "#3b6fb6" }] },
    { name: "Tree Farm", par: 3, poly: rect(15, 15, 85, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "tree", x: 30, y: 105, r: 7 }, { t: "tree", x: 70, y: 105, r: 7 }, { t: "tree", x: 50, y: 75, r: 7 }, { t: "tree", x: 30, y: 48, r: 6 }, { t: "tree", x: 70, y: 48, r: 6 }] },
    { name: "Sleigh Ride Zigzag", par: 3, poly: rect(15, 15, 85, 150), tee: [30, 138], cup: [70, 30],
      obs: [{ t: "box", x: 15, y: 100, w: 47, h: 6, c: "#b3122e" }, { t: "box", x: 38, y: 60, w: 47, h: 6, c: "#3b6fb6" }] },
    { name: "Jingle Bell", par: 3, poly: bell(), tee: [50, 140], cup: [50, 50],
      obs: [{ t: "bump", x: 50, y: 124, r: 5, c: "#f2b84b" }, { t: "box", x: 37, y: 86, w: 26, h: 6, c: "#b3122e" }] },
    { name: "Wreath", par: 3, poly: [...arc(50, 88, 44, -75, 255, 36), ...arc(50, 88, 20, 255, -75, 20)], tee: [34, 116], cup: [66, 116],
      obs: [{ t: "ice", x: 6, y: 44, w: 88, h: 26 }] },
    { name: "Hang the Stocking", par: 3, poly: [[40, 15], [70, 15], [70, 110], [85, 120], [85, 150], [25, 150], [25, 130], [40, 125]], tee: [75, 138], cup: [55, 28],
      obs: [{ t: "snow", x: 40, y: 70, w: 30, h: 10 }] },
    { name: "Menorah", par: 4, poly: menorah(), tee: [50, 147], cup: [8, 36], obs: [] },
    { name: "Frosty", par: 3, poly: snowman(), tee: [50, 138], cup: [55, 52],
      obs: [{ t: "spin", x: 50, y: 84, len: 12, speed: 1.3 }, { t: "bump", x: 50, y: 120, r: 4, c: "#222" }, { t: "bump", x: 40, y: 108, r: 2.5, c: "#222" }, { t: "bump", x: 60, y: 108, r: 2.5, c: "#222" }] },
    { name: "The North Pole", par: 3, poly: rect(15, 15, 85, 150), tee: [50, 138], cup: [50, 32],
      obs: [{ t: "box", x: 15, y: 58, w: 30, h: 6, c: "#b3122e" }, { t: "box", x: 55, y: 58, w: 30, h: 6, c: "#7d4fb3" }, { t: "tree", x: 50, y: 100, r: 6 }, { t: "snow", x: 32, y: 42, w: 36, h: 6 }] },
    { name: "O Christmas Tree", par: 3, poly: [[44, 152], [56, 152], [56, 138], [92, 138], [68, 110], [82, 110], [62, 82], [74, 82], [54, 50], [60, 50], [50, 18], [40, 50], [46, 50], [26, 82], [38, 82], [18, 110], [32, 110], [8, 138], [44, 138]], tee: [50, 145], cup: [50, 36],
      obs: [{ t: "spin", x: 50, y: 112, len: 12, speed: 1.4 }, { t: "bump", x: 40, y: 92, r: 3, c: "#b3122e" }, { t: "bump", x: 60, y: 92, r: 3, c: "#f2b84b" }, { t: "bump", x: 50, y: 68, r: 3, c: "#86c5e3" }] }
  ];

  /* ---- geometry helpers ---- */
  function closest(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
    return [ax + t * dx, ay + t * dy];
  }
  function inPoly(x, y, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  const inRect = (x, y, o) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h;
  function boxAt(o, t) { return o.t === "slide" ? { x: o.x - o.w / 2 + o.amp * Math.sin(o.speed * t), y: o.y - o.h / 2, w: o.w, h: o.h, vx: o.amp * o.speed * Math.cos(o.speed * t) } : { x: o.x, y: o.y, w: o.w, h: o.h, vx: 0 }; }
  function barAt(o, t) { const a = o.speed * t, c = Math.cos(a) * o.len, s = Math.sin(a) * o.len; return [o.x - c, o.y - s, o.x + c, o.y + s]; }

  /* ---- one ball, one hole ---- */
  function makeBall(hole, pos) { return { x: pos ? pos[0] : hole.tee[0], y: pos ? pos[1] : hole.tee[1], vx: 0, vy: 0, moving: false, sunk: false }; }

  function bounce(b, px, py, rad, e, wvx = 0, wvy = 0) {
    let dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
    if (d >= rad) return false;
    if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
    const nx = dx / d, ny = dy / d;
    b.x = px + nx * rad; b.y = py + ny * rad;
    const rvx = b.vx - wvx, rvy = b.vy - wvy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
    return true;
  }

  // Advance the ball by dt seconds at course time t. Returns an event name or "".
  function step(hole, b, dt, t) {
    if (!b.moving || b.sunk) return "";
    let ev = "";
    // friction by surface
    let k = 0.85;
    for (const o of hole.obs) {
      if (o.t === "ice" && inRect(b.x, b.y, o)) k = 0.18;
      if (o.t === "snow" && inRect(b.x, b.y, o)) k = 4.2;
    }
    // gentle pull into the cup (keeps it friendly)
    const cx = hole.cup[0] - b.x, cy = hole.cup[1] - b.y, cd = Math.hypot(cx, cy);
    if (cd < 7 && cd > 0.01) { const f = 70 * (1 - cd / 7); b.vx += cx / cd * f * dt; b.vy += cy / cd * f * dt; }
    const damp = Math.exp(-k * dt);
    b.vx *= damp; b.vy *= damp;
    b.x += b.vx * dt; b.y += b.vy * dt;
    // walls
    const P = hole.poly;
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
      const [px, py] = closest(b.x, b.y, ax, ay, bx, by);
      if (bounce(b, px, py, R, 0.72)) ev = ev || "wall";
    }
    for (const o of hole.obs) {
      if (o.t === "bump" || o.t === "tree") {
        if (bounce(b, o.x, o.y, o.r + R, o.t === "bump" ? 1.05 : 0.45)) ev = o.t;
      } else if (o.t === "box" || o.t === "slide") {
        const q = boxAt(o, t), [px, py] = [Math.max(q.x, Math.min(b.x, q.x + q.w)), Math.max(q.y, Math.min(b.y, q.y + q.h))];
        if (px === b.x && py === b.y) { // centre inside the box: push out the nearest side
          const dl = b.x - q.x, dr = q.x + q.w - b.x, dt2 = b.y - q.y, db = q.y + q.h - b.y, m = Math.min(dl, dr, dt2, db);
          if (m === dl) b.x = q.x - R; else if (m === dr) b.x = q.x + q.w + R; else if (m === dt2) b.y = q.y - R; else b.y = q.y + q.h + R;
        } else if (bounce(b, px, py, R, 0.7, q.vx, 0)) ev = "box";
      } else if (o.t === "spin") {
        const [ax, ay, bx2, by2] = barAt(o, t), [px, py] = closest(b.x, b.y, ax, ay, bx2, by2);
        const wvx = -o.speed * (py - o.y), wvy = o.speed * (px - o.x);
        if (bounce(b, px, py, R + 1.4, 0.8, wvx, wvy)) ev = "spin";
      }
    }
    // never leave the course (safety net)
    if (!inPoly(b.x, b.y, P)) { b.x -= b.vx * dt * 1.5; b.y -= b.vy * dt * 1.5; b.vx *= -0.5; b.vy *= -0.5; }
    const sp = Math.hypot(b.vx, b.vy), d2 = Math.hypot(hole.cup[0] - b.x, hole.cup[1] - b.y);
    if (d2 < CUP) {
      if (sp < 75) { b.sunk = true; b.moving = false; b.x = hole.cup[0]; b.y = hole.cup[1]; return "sunk"; }
      // too fast: lip out
      const a = (Math.random() - 0.5) * 0.5, c = Math.cos(a), s = Math.sin(a);
      [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
    }
    if (sp < 1.6) { b.vx = b.vy = 0; b.moving = false; return "stop"; }
    return ev;
  }

  function shoot(b, angle, power) { b.vx = Math.cos(angle) * power; b.vy = Math.sin(angle) * power; b.moving = true; }

  // A free spot on the fairway (for cat swats): inside, not on an obstacle, not in a snowdrift.
  function freeSpot(hole, rnd = Math.random, nearCup = false) {
    for (let i = 0; i < 500; i++) {
      const x = nearCup ? hole.cup[0] + (rnd() - 0.5) * 14 : 5 + rnd() * 90;
      const y = nearCup ? hole.cup[1] + (rnd() - 0.5) * 14 : 5 + rnd() * 150;
      if (!inPoly(x, y, hole.poly)) continue;
      let ok = true;
      const P = hole.poly;
      for (let j = 0; j < P.length; j++) { const [px, py] = closest(x, y, ...P[j], ...P[(j + 1) % P.length]); if (Math.hypot(x - px, y - py) < R + 2) ok = false; }
      for (const o of hole.obs) {
        if ((o.t === "bump" || o.t === "tree") && Math.hypot(x - o.x, y - o.y) < o.r + R + 2) ok = false;
        if ((o.t === "box" || o.t === "snow") && inRect(x, y, { x: o.x - 3, y: o.y - 3, w: o.w + 6, h: o.h + 6 })) ok = false;
        if (o.t === "slide" && Math.abs(y - o.y) < o.h / 2 + 4 && Math.abs(x - o.x) < o.w / 2 + o.amp + 4) ok = false;
        if (o.t === "spin" && Math.hypot(x - o.x, y - o.y) < o.len + R + 3) ok = false;
      }
      if (Math.hypot(x - hole.cup[0], y - hole.cup[1]) < CUP + 2) ok = false;
      if (ok) return [x, y];
    }
    return hole.tee.slice();
  }

  root.PUTT = { W, H, R, CUP, HOLES, step, shoot, makeBall, freeSpot, boxAt, barAt, inPoly };
})(typeof window !== "undefined" ? window : globalThis);
