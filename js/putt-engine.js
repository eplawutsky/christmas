/* Mini putt: the 18 holes and the ball physics. No drawing here, so it can be tested on its own.
   Every hole lives in a 100 x 160 box. y grows downwards. */
(function (root) {
  const W = 100, H = 160, R = 1.8, CUP = 2.7;

  const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

  // Obstacles: box (gift), bump (bouncy ornament), tree (round, soft), ice / snow (zones),
  // spin (rotating candy cane: cx, cy, len, speed rad/s), slide (gift moving side to side).
  const HOLES = [
    { name: "Straight to the Star", par: 2, poly: rect(30, 15, 70, 150), tee: [50, 138], cup: [50, 30], obs: [] },
    { name: "Gift in the Way", par: 2, poly: rect(22, 15, 78, 150), tee: [50, 138], cup: [50, 30],
      obs: [{ t: "box", x: 40, y: 72, w: 20, h: 16, c: "#b3122e" }] },
    { name: "Elf Lane", par: 3, poly: [[55, 150], [85, 150], [85, 18], [15, 18], [15, 52], [55, 52]], tee: [70, 138], cup: [27, 34], obs: [] },
    { name: "Ornament Pinball", par: 2, poly: rect(18, 15, 82, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "bump", x: 35, y: 95, r: 5, c: "#86c5e3" }, { t: "bump", x: 65, y: 95, r: 5, c: "#f2b84b" }, { t: "bump", x: 50, y: 65, r: 5, c: "#b3122e" }] },
    { name: "Skating Rink", par: 2, poly: rect(25, 15, 75, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "ice", x: 25, y: 55, w: 50, h: 60 }] },
    { name: "Snowdrift", par: 2, poly: rect(20, 15, 80, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "snow", x: 20, y: 78, w: 22, h: 14 }, { t: "snow", x: 58, y: 78, w: 22, h: 14 }] },
    { name: "Candy Cane Windmill", par: 3, poly: rect(28, 15, 72, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "spin", x: 50, y: 85, len: 15, speed: 1.4 }] },
    { name: "Down the Chimney", par: 2, poly: [[15, 150], [85, 150], [85, 100], [60, 75], [60, 15], [40, 15], [40, 75], [15, 100]], tee: [50, 138], cup: [50, 28], obs: [] },
    { name: "Reindeer Run", par: 3, poly: [[15, 150], [45, 150], [45, 52], [85, 52], [85, 18], [15, 18]], tee: [30, 138], cup: [73, 34], obs: [] },
    { name: "Sliding Presents", par: 3, poly: rect(20, 15, 80, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "slide", x: 50, y: 80, w: 18, h: 12, amp: 16, speed: 1.3, c: "#3b6fb6" }] },
    { name: "Tree Farm", par: 3, poly: rect(15, 15, 85, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "tree", x: 30, y: 105, r: 7 }, { t: "tree", x: 70, y: 105, r: 7 }, { t: "tree", x: 50, y: 75, r: 7 }, { t: "tree", x: 30, y: 48, r: 6 }, { t: "tree", x: 70, y: 48, r: 6 }] },
    { name: "Sleigh Ride Zigzag", par: 3, poly: rect(15, 15, 85, 150), tee: [30, 138], cup: [70, 30],
      obs: [{ t: "box", x: 15, y: 100, w: 47, h: 6, c: "#b3122e" }, { t: "box", x: 38, y: 60, w: 47, h: 6, c: "#3b6fb6" }] },
    { name: "Bank Shot", par: 3, poly: rect(15, 15, 85, 150), tee: [30, 138], cup: [70, 30],
      obs: [{ t: "box", x: 50, y: 50, w: 35, h: 6, c: "#f2b84b" }] },
    { name: "Frozen Pond", par: 2, poly: rect(15, 15, 85, 150), tee: [50, 138], cup: [50, 28],
      obs: [{ t: "ice", x: 15, y: 40, w: 70, h: 80 }, { t: "bump", x: 22, y: 80, r: 4, c: "#86c5e3" }, { t: "bump", x: 78, y: 80, r: 4, c: "#86c5e3" }] },
    { name: "Hang the Stocking", par: 3, poly: [[40, 15], [70, 15], [70, 110], [85, 120], [85, 150], [25, 150], [25, 130], [40, 125]], tee: [75, 138], cup: [55, 28],
      obs: [{ t: "snow", x: 40, y: 70, w: 30, h: 10 }] },
    { name: "Double Twirl", par: 3, poly: rect(25, 15, 75, 150), tee: [50, 138], cup: [50, 26],
      obs: [{ t: "spin", x: 50, y: 105, len: 13, speed: 1.2 }, { t: "spin", x: 50, y: 60, len: 13, speed: -1.5 }] },
    { name: "Frosty", par: 2, poly: rect(18, 15, 82, 150), tee: [50, 138], cup: [50, 26],
      obs: [{ t: "bump", x: 50, y: 98, r: 8, c: "#ffffff" }, { t: "bump", x: 50, y: 80, r: 6, c: "#ffffff" }, { t: "bump", x: 50, y: 67, r: 4.5, c: "#ffffff" }] },
    { name: "The North Pole", par: 3, poly: rect(15, 15, 85, 150), tee: [50, 138], cup: [50, 32],
      obs: [{ t: "box", x: 15, y: 58, w: 30, h: 6, c: "#b3122e" }, { t: "box", x: 55, y: 58, w: 30, h: 6, c: "#7d4fb3" }, { t: "tree", x: 50, y: 100, r: 6 }, { t: "snow", x: 32, y: 42, w: 36, h: 6 }] }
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
