/* Monkey antics for the TV leaderboard (#board).
   One random antic starts every 30 to 60 seconds. Every antic plays once before any repeats.
   New players and new scores on the board get their own celebration as they arrive (EVENTS, near the end).
   Tap or click a monkey to start the next antic right away.

   To add an antic: write an async function in ANTICS below. Move things with walk, hop, pose, tween and wait.
   There is no need to tidy up at the end, because settle() puts the monkeys, props and scoreboard back.
   The one thing that carries over is who is wearing the hat. */
(function () {
  const GAP = [30000, 60000], FIRST = 8000, LIMIT = 45000;

  /* ---------- drawing ---------- */
  const INK = "#4a2a10", FUR = "#c98b3e", SKIN = "#f6d9a8", RED = "#7c1d2e", WOOL = "#fbf7f2";
  const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  const stripe = (id, size, w, h, turn) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><rect width="${size}" height="${size}" fill="${WOOL}"/><rect width="${w}" height="${h}" fill="${RED}"/></pattern>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute"><defs>${stripe("mkThin", 12, 5, 12, -25)}${stripe("mkChunk", 30, 30, 13, 15)}${stripe("mkHat", 12, 12, 6, -8)}</defs></svg>`;
  const lines = (n, x, gap, f) => Array.from({ length: n }, (_, i) => f(x + i * gap)).join("");
  const HAT = `<path d="M47 66 Q46 14 100 12 Q154 14 153 66 Z" fill="url(#mkHat)" ${O}/><rect x="43" y="56" width="114" height="20" rx="10" fill="${RED}" ${O}/>${lines(15, 52, 7, x => `<path d="M${x} 59v14" stroke="#5e1422" stroke-width="2"/>`)}<circle cx="100" cy="10" r="14" fill="${WOOL}" ${O}/>`;
  const collar = fill => `<path d="M50 136 Q100 166 150 136 L153 154 Q100 186 47 154 Z" fill="url(#${fill})" ${O}/>`;
  const SCARF = {
    hear: collar("mkThin") + `<path d="M58 150 L44 214 L68 218 L80 156 Z" fill="url(#mkThin)" ${O}/>` + lines(5, 46, 5, x => `<path d="M${x} 216l1 10" stroke="${RED}" stroke-width="3" stroke-linecap="round"/>`),
    speak: "",
    see: collar("mkChunk") + `<path d="M126 152 L136 226 L164 222 L150 146 Z" fill="url(#mkChunk)" ${O}/>`
  };
  const both = f => f(84) + f(116);
  const EYES = {
    open: `<g data-p="pupils">${both(x => `<circle cx="${x}" cy="88" r="8" fill="${INK}"/><circle cx="${x + 3}" cy="85" r="2.6" fill="#fff"/>`)}</g>`,
    wide: both(x => `<circle cx="${x}" cy="87" r="12" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x}" cy="88" r="5" fill="${INK}"/>`),
    shut: both(x => `<path d="M${x - 8} 88q8 6 16 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`),
    happy: both(x => `<path d="M${x - 8} 91q8 -11 16 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`)
  };
  const MOUTHS = {
    smile: `<path d="M88 122 Q100 132 112 122" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    open: `<path d="M84 118 Q100 138 116 118 Z" fill="${INK}"/><path d="M92 128 Q100 134 108 128" fill="#e06b6b"/>`,
    oh: `<ellipse cx="100" cy="124" rx="7" ry="9" fill="${INK}"/>`,
    sad: `<path d="M88 128 Q100 117 112 128" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`
  };
  const options = (kind, set) => Object.keys(set).map(k => `<g data-${kind}="${k}">${set[k]}</g>`).join("");
  const arm = side => `<path data-p="${side}o" stroke="${INK}" stroke-width="25" fill="none" stroke-linecap="round"/><path data-p="${side}i" stroke="${FUR}" stroke-width="19" fill="none" stroke-linecap="round"/><ellipse data-p="${side}h" fill="${SKIN}" ${O}/>`;
  const tailPath = d => `<path d="${d}" stroke="${INK}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${FUR}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  const monkeySvg = who => `<svg class="mk" width="200" height="240" viewBox="0 0 200 240">
    <g data-p="tail">${tailPath("M0 0 C34 10 52 -14 40 -38 C32 -54 14 -44 22 -30")}</g>
    <g data-p="hook">${tailPath("M0 0 C6 24 -4 46 0 76 C4 94 26 90 22 72")}</g>
    <ellipse cx="100" cy="178" rx="60" ry="56" fill="${FUR}" ${O}/><ellipse cx="100" cy="186" rx="36" ry="38" fill="${SKIN}"/>
    <ellipse data-p="footL" cx="70" cy="229" rx="22" ry="10" fill="${SKIN}" ${O}/><ellipse data-p="footR" cx="130" cy="229" rx="22" ry="10" fill="${SKIN}" ${O}/>
    <g data-p="head">${[44, 156].map(x => `<circle cx="${x}" cy="96" r="17" fill="${FUR}" ${O}/><circle cx="${x}" cy="96" r="9" fill="${SKIN}"/>`).join("")}
      <circle cx="100" cy="92" r="55" fill="${FUR}" ${O}/><path d="M100 62 C88 50 58 56 60 86 C61 100 66 104 70 108 C70 132 86 142 100 142 C114 142 130 132 130 108 C134 104 139 100 140 86 C142 56 112 50 100 62Z" fill="${SKIN}"/>
      <path d="M80 50 Q88 44 96 52 M120 50 Q112 44 104 52" stroke="#a86c28" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${options("eye", EYES)}<circle cx="95" cy="108" r="2.4" fill="${INK}"/><circle cx="105" cy="108" r="2.4" fill="${INK}"/>
      <ellipse cx="72" cy="112" rx="8" ry="5" fill="#e9967a" opacity=".55"/><ellipse cx="128" cy="112" rx="8" ry="5" fill="#e9967a" opacity=".55"/>
      ${options("mouth", MOUTHS)}<g data-p="hat">${HAT}</g></g>
    ${SCARF[who]}${arm("L")}${arm("R")}</svg>`;

  const ball = c => `<circle cx="25" cy="27" r="20" fill="${c}" ${O}/><rect x="19" y="2" width="12" height="8" rx="2" fill="#f2b84b" ${O}/><path d="M14 20q5 -8 12 -8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
  const PROPS = { // [width, height, drawing], in the same units as the monkeys
    hat: [200, 90, HAT],
    red: [50, 50, ball("#b3122e")], gold: [50, 50, ball("#e0a526")], blue: [50, 50, ball("#5aa9c9")],
    snow: [34, 34, `<circle cx="17" cy="17" r="15" fill="#fff" stroke="#a9c9d6" stroke-width="3"/>`],
    banana: [80, 56, `<path d="M8 12 Q18 48 66 40 Q76 36 72 28 Q40 32 22 6 Q12 2 8 12Z" fill="#f7d038" ${O}/><path d="M8 12l-3 -8 10 -2 4 6" fill="#8a5a1e" ${O}/>`],
    peel: [90, 44, `<path d="M45 6 Q20 8 6 38 Q26 36 38 24 Q42 38 46 41 Q52 36 54 24 Q66 36 86 38 Q72 8 45 6Z" fill="#f7d038" ${O}/>`],
    gift: [110, 100, `<rect x="10" y="32" width="90" height="64" fill="#b3122e" ${O}/><rect x="47" y="32" width="16" height="64" fill="#f2b84b"/><rect x="4" y="22" width="102" height="20" rx="3" fill="#b3122e" ${O}/><rect x="47" y="22" width="16" height="20" fill="#f2b84b"/><path d="M55 22 Q22 14 32 4 Q46 0 55 22 Q64 0 78 4 Q88 14 55 22Z" fill="#f2b84b" ${O}/>`],
    snowman: [130, 200, `<g fill="#fff" stroke="#86a9b8" stroke-width="3"><circle cx="65" cy="150" r="46"/><circle cx="65" cy="82" r="33"/><circle cx="65" cy="34" r="24"/></g><circle cx="57" cy="29" r="3.5"/><circle cx="73" cy="29" r="3.5"/><path d="M65 35l24 5-24 4z" fill="#ef7d22"/><circle cx="65" cy="74" r="4"/><circle cx="65" cy="92" r="4"/><path d="M36 74L6 54M94 74l30 -20" stroke="#6b3f1c" stroke-width="6" stroke-linecap="round"/>`],
    sled: [620, 80, `<path d="M20 70H560Q612 70 606 26" fill="none" stroke="#f2b84b" stroke-width="10" stroke-linecap="round"/><path d="M90 40v28M300 40v28M510 40v28" stroke="#f2b84b" stroke-width="8"/><rect x="24" y="20" width="540" height="22" rx="8" fill="#b3122e" ${O}/>`],
    rope: [300, 16, `<path d="M4 8H296" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M5 8H295" stroke="url(#mkThin)" stroke-width="10" stroke-linecap="round"/>`],
    star: [50, 50, `<path d="M25 3l6.5 14 15.5 2-11.5 10.5 3 15.500L25 37.5 11.5 45l3-15.500L3 19l15.5-2z" fill="#f2b84b" ${O}/>`],
    leaf: [30, 16, `<path d="M1 8Q15 -4 29 8Q15 20 1 8Z" fill="#2e8b57" stroke="#0a2a20" stroke-width="2"/>`],
    crumb: [10, 10, `<circle cx="5" cy="5" r="4" fill="#c98b3e"/>`],
    heart: [50, 46, `<path d="M25 43C-8 20 6 0 18 4q5 2 7 8q2-6 7-8C44 0 58 20 25 43Z" fill="#e23c55" ${O}/>`],
    ice: [1500, 22, `<rect x="2" y="2" width="1496" height="18" rx="9" fill="#d5eef7" stroke="#a9dbeb" stroke-width="3"/><path d="M750 3v16" stroke="#d6223f" stroke-width="7"/><path d="M420 3v16M1080 3v16" stroke="#3b7fc4" stroke-width="7"/>`],
    net: [150, 190, `<g stroke="#e8eef0" stroke-width="2.5" opacity=".75">${lines(7, 22, 18, x => `<path d="M${x} 14V186"/>`)}${lines(9, 26, 19, y => `<path d="M10 ${y}H142"/>`)}</g><path d="M8 188V8H142V188" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 188V8H142V188" fill="none" stroke="#d6223f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`],
    mask: [120, 112, `<path d="M8 40Q12 4 60 4Q108 4 112 40L104 84Q90 108 60 108Q30 108 16 84Z" fill="none" stroke="#fff" stroke-width="7"/><g stroke="#dfe7ea" stroke-width="4" fill="none"><path d="M14 66Q60 80 106 66M20 88Q60 102 100 88M42 72V104M78 72V104M12 34Q60 22 108 34"/></g>`],
    stick: [100, 170, `<path d="M8 6L62 146Q66 158 92 156" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M8 6L62 146Q66 158 92 156" fill="none" stroke="#e0a95c" stroke-width="9" stroke-linecap="round"/><path d="M70 155L91 156" stroke="#222" stroke-width="10" stroke-linecap="round"/>`],
    puck: [38, 16, `<rect x="2" y="2" width="34" height="12" rx="5" fill="#1b1b1f" stroke="#fff" stroke-width="2"/>`],
    lamp: [50, 44, `<path d="M6 40Q4 4 25 4Q46 4 44 40Z" fill="#ff2d3f" ${O}/><path d="M2 41h46" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`],
    golf: [28, 28, `<circle cx="14" cy="14" r="12.5" fill="#fff" stroke="#8aa0a8" stroke-width="2.5"/><g fill="#b9c8cd"><circle cx="10" cy="9" r="1.8"/><circle cx="17" cy="11" r="1.8"/><circle cx="11" cy="17" r="1.8"/><circle cx="18" cy="18" r="1.8"/></g>`],
    club: [70, 150, `<path d="M8 6L52 134" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M8 6L52 134" stroke="#cfd8dc" stroke-width="6" stroke-linecap="round"/><path d="M8 6L20 42" stroke="${RED}" stroke-width="9" stroke-linecap="round"/><rect x="42" y="130" width="24" height="16" rx="4" fill="#cfd8dc" ${O}/>`],
    hole: [170, 172, `<ellipse cx="85" cy="162" rx="80" ry="9" fill="#2f8f5b" ${O}/><ellipse cx="85" cy="161" rx="24" ry="5" fill="#0a1a14"/><path d="M85 160V8" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M85 8L150 30L85 52Z" fill="#d6223f" ${O}/>`],
    sleigh: [300, 150, `<path d="M20 142H244Q292 142 280 100" fill="none" stroke="#f2b84b" stroke-width="10" stroke-linecap="round"/><path d="M80 112V140M200 112V140" stroke="#f2b84b" stroke-width="8"/><path d="M14 18Q30 6 44 30Q60 66 120 62Q190 62 214 34Q236 14 268 26Q250 34 246 70Q238 116 190 116H76Q26 112 14 18Z" fill="#b3122e" ${O}/><path d="M34 34Q58 82 122 80Q196 80 226 46" fill="none" stroke="#f2b84b" stroke-width="6" stroke-linecap="round"/>`],
    rein: [330, 6, `<path d="M3 3H327" stroke="#f2b84b" stroke-width="5" stroke-linecap="round"/>`],
    santa: [150, 116, `<path d="M20 86Q20 22 72 8Q112 4 134 62Q108 46 112 86Z" fill="#c8102e" ${O}/><rect x="8" y="80" width="118" height="26" rx="13" fill="#fff" ${O}/><circle cx="134" cy="66" r="14" fill="#fff" ${O}/>`],
    antlers: [170, 80, [1, -1].map(d => `<g transform="translate(85 0) scale(${d} 1)"><path d="M22 76Q30 46 60 36M40 48Q36 26 44 10M56 38Q66 28 68 12M58 37L80 32" stroke="${INK}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M22 76Q30 46 60 36M40 48Q36 26 44 10M56 38Q66 28 68 12M58 37L80 32" stroke="#a5713a" stroke-width="8" fill="none" stroke-linecap="round"/></g>`).join("")],
    nose: [30, 30, `<circle cx="15" cy="15" r="12" fill="#ff2d3f" ${O}/><circle cx="11" cy="11" r="3.5" fill="#fff" opacity=".8"/>`],
    book: [96, 62, `<path d="M48 12Q26 0 4 8V54Q26 46 48 58Q70 46 92 54V8Q70 0 48 12Z" fill="#b3122e" ${O}/><path d="M48 12V58" stroke="${INK}" stroke-width="3"/><path d="M20 40V22l14 3v16" stroke="#f2b84b" stroke-width="4" fill="none"/><circle cx="17" cy="40" r="4" fill="#f2b84b"/><circle cx="31" cy="42" r="4" fill="#f2b84b"/>`],
    wrap: [170, 190, `<path d="M20 20Q85 50 150 18Q170 50 85 62Q10 72 18 88Q85 116 156 84Q170 118 85 130Q8 140 22 154Q85 184 146 152" fill="none" stroke="#0a2a20" stroke-width="6"/>${[[20, 24], [60, 38], [110, 36], [150, 24], [85, 64], [30, 78], [60, 100], [115, 102], [154, 92], [85, 132], [26, 146], [64, 168], [112, 168], [146, 156]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${["#d6223f", "#f2b84b", "#a9dbeb", "#7fe0a0"][i % 4]}" stroke="#0a2a20" stroke-width="2"/>`).join("")}`],
    mistletoe: [90, 120, `<path d="M45 0V50" stroke="#d6223f" stroke-width="5"/>${[-70, -35, 0, 35, 70].map(a => `<path d="M45 52Q34 78 45 112Q56 78 45 52Z" transform="rotate(${a} 45 52)" fill="#5fae6e" stroke="#0a2a20" stroke-width="2.5"/>`).join("")}<g fill="#fff" stroke="#9fb3a8" stroke-width="2"><circle cx="38" cy="66" r="7"/><circle cx="52" cy="66" r="7"/><circle cx="45" cy="77" r="7"/></g><path d="M45 50Q18 34 18 48T45 52Q72 34 72 48T45 50Z" fill="#d6223f" ${O}/>`],
    tree: [180, 250, `<rect x="76" y="214" width="28" height="34" fill="#7a4a2a" ${O}/><path d="M90 6L132 78H112L150 146H126L172 222H8L54 146H30L68 78H48Z" fill="#2e8b57" stroke="#0a2a20" stroke-width="4" stroke-linejoin="round"/><path d="M58 100Q92 122 124 98M40 170Q92 200 142 166" fill="none" stroke="#f2b84b" stroke-width="5" stroke-linecap="round"/>`],
    snack: [210, 140, `<path d="M36 62V134M174 62V134" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><rect x="6" y="46" width="198" height="20" rx="5" fill="#a5713a" ${O}/><path d="M20 66H190L182 92Q150 80 105 92Q60 80 28 92Z" fill="#b3122e" ${O}/><ellipse cx="76" cy="42" rx="52" ry="8" fill="#fff" ${O}/><path d="M144 6H180L176 46H148Z" fill="#eaf6fa" ${O}/><path data-milk d="M147 16H177L174 44H150Z" fill="#fff"/>`],
    cookie: [40, 40, `<circle cx="20" cy="20" r="17" fill="#d79a4f" ${O}/><g fill="${INK}"><circle cx="14" cy="14" r="3"/><circle cx="26" cy="16" r="3"/><circle cx="18" cy="27" r="3"/><circle cx="28" cy="27" r="2.5"/></g>`],
    ...Object.fromEntries(["#d6223f", "#f2b84b", "#a9dbeb", "#7fe0a0", "#ffffff"].map((c, i) => ["conf" + i, [18, 26, `<rect width="18" height="26" rx="3" fill="${c}"/>`]])),
    camera: [90, 190, `<path d="M45 60L14 186M45 60L76 186M45 60V186" stroke="#2c3a35" stroke-width="7" stroke-linecap="round"/><rect x="6" y="14" width="78" height="52" rx="8" fill="#33443e" ${O}/><circle cx="45" cy="40" r="17" fill="#a9dbeb" ${O}/><rect x="56" y="4" width="20" height="12" fill="#f2b84b" ${O}/>`]
  };

  // The holly garland along the top. The drape is a row of swags, and strandY says how low it hangs at x.
  const SWAG = 230, SAG = 24, ROPE_TOP = 12;
  const swagWidth = () => innerWidth / Math.max(3, Math.round(innerWidth / SWAG));
  const strandY = x => { const w = swagWidth(), t = (((x % w) + w) % w) / w; return ROPE_TOP + SAG * 4 * t * (1 - t); };
  function garland(el) {
    const LEAF = "M0 0Q7 -4 9 -10Q13 -6 19 -6Q22 -9 25 -12Q28 -6 34 -5Q37 -2 42 0Q37 2 34 5Q28 6 25 12Q22 9 19 6Q13 6 9 10Q7 4 0 0Z";
    const COLORS = ["#d6223f", "#f2b84b", "#a9dbeb", "#7fe0a0"], bulbs = ["", "", "", ""];
    let rope = "", holly = "", n = 0;
    for (let x = 0; x <= innerWidth + 8; x += 8) rope += `${x ? "L" : "M"}${x} ${strandY(x).toFixed(1)}`;
    const step = swagWidth() / 6;
    for (let x = 0, i = 0; x <= innerWidth + 1; x += step, i++) {
      const y = strandY(x);
      if (i % 2 === 0) holly += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="${LEAF}" transform="rotate(24) scale(.8)" fill="#2e8b57" stroke="#0a2a20" stroke-width="1.5"/><path d="${LEAF}" transform="rotate(156) scale(.8)" fill="#3da56b" stroke="#0a2a20" stroke-width="1.5"/><circle cx="-4" cy="2" r="4.5" fill="#d6223f"/><circle cx="5" cy="1" r="4.5" fill="#b3122e"/><circle cx="1" cy="8" r="4.5" fill="#e23c55"/></g>`;
      else { bulbs[n % 4] += `<circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="7"/>`; n++; }
    }
    el.innerHTML = `<svg width="100%" height="64"><path d="${rope}" fill="none" stroke="#0a2a20" stroke-width="5"/>${bulbs.map((b, i) => `<g class="bulb" fill="${COLORS[i]}">${b}</g>`).join("")}${holly}</svg>`;
  }

  /* ---------- poses: each arm is [elbow x, y, hand x, y, hand width, height, tilt] ---------- */
  const ARMS = {
    hear: [28, 140, 42, 94, 15, 22, -10], speak: [66, 140, 92, 122, 17, 13, -15], see: [40, 120, 82, 88, 19, 14, -20],
    down: [32, 172, 40, 200, 13, 15, 10], up: [16, 110, 26, 34, 14, 16, -10], hang: [22, 60, 72, -34, 14, 14, 0],
    out: [24, 166, -6, 142, 15, 13, 0], belly: [40, 190, 82, 188, 15, 13, 0], hat: [14, 110, 46, 56, 14, 16, 20],
    across: [70, 200, 150, 150, 15, 13, 0], hug: [10, 160, -30, 170, 14, 13, 0], hip: [16, 176, 48, 196, 13, 13, 0]
  };
  const mirror = a => [200 - a[0], a[1], 200 - a[2], a[3], a[4], a[5], -a[6]];
  const REST = {
    hear: { arms: "hear", eye: "open", mouth: "smile" },
    speak: { arms: "speak", eye: "open", mouth: "smile" },
    see: { arms: "see", eye: "shut", mouth: "open" }
  };

  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const inOut = p => p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p), linear = p => p, fallEase = p => p * p, outEase = p => 1 - (1 - p) * (1 - p);
  const all = list => Promise.all(list);

  function start(trio) {
    const img = trio.querySelector("img"), lights = document.getElementById("lights");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const layer = document.createElement("div");
    layer.className = "antics"; layer.setAttribute("aria-hidden", "true");
    // Anything inside "behind" is cut off at the top edge of the scoreboard, so it looks like it is hiding there.
    layer.innerHTML = `${DEFS}<div class="behind"></div>`;
    document.body.appendChild(layer);
    const behind = layer.querySelector(".behind");
    let s = .5, wearer = "speak", anims = [], props = [], playing = false, stopped = false, raf = 0, last = 0, clock = 0, began = 0, timer = 0, blinkTimer = 0, bag = [];

    const M = ["hear", "speak", "see"].map((who, i) => {
      const box = document.createElement("div"); box.innerHTML = monkeySvg(who);
      const el = box.firstElementChild, part = {}; layer.appendChild(el);
      el.querySelectorAll("[data-p]").forEach(n => part[n.dataset.p] = n);
      el.addEventListener("click", () => next());
      return { who, i, el, part };
    });
    const [A, B, C] = M;

    /* ---------- where things are ---------- */
    const card = () => document.querySelector(".tv-row"); // the scoreboard and the QR code, side by side
    const home = i => { const r = img.getBoundingClientRect(); s = r.width / 580; return { x: r.left + (100 + 190 * i) * s, y: r.top + 253 * s }; };
    const floorSize = () => innerHeight - card().getBoundingClientRect().bottom > 250 * s ? 1 : .7;
    const wallSize = () => Math.max(.5, Math.min(1, card().getBoundingClientRect().left / (255 * s)));
    // Screen position of a point in a monkey's own drawing.
    function pt(m, lx, ly) {
      const turn = (x, y, d) => { const a = d * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return [x * c - y * n, x * n + y * c]; };
      let [x, y] = turn(lx - 100, ly - m.pv, m.sw);
      [x, y] = turn(x * m.sx * m.k * s, (y + m.pv - 239) * m.sy * m.k * s, m.r);
      return { x: m.x + x, y: m.y + y };
    }
    const hatSpot = m => { const p = pt(m, 100, 45); return { x: p.x, y: p.y, r: m.r }; };

    function render() {
      for (const m of M) {
        const g = m.gait, w = Math.sin(m.ph), p = m.part;
        m.el.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) rotate(${(m.r + w * 5 * g).toFixed(2)}deg) scale(${(s * m.k * m.sx).toFixed(4)},${(s * m.k * m.sy).toFixed(4)}) translate(-100px,-239px) translate(100px,${m.pv}px) rotate(${m.sw.toFixed(2)}deg) translate(-100px,${-m.pv}px)`;
        m.el.style.zIndex = m.z;
        p.footL.setAttribute("cy", 229 - Math.max(0, w) * 14 * g); p.footR.setAttribute("cy", 229 - Math.max(0, -w) * 14 * g);
        p.head.setAttribute("transform", `rotate(${(m.h - w * 3 * g).toFixed(2)} 100 140)`);
        p.pupils.setAttribute("transform", `translate(${m.lx.toFixed(1)} ${m.ly.toFixed(1)})`);
        p.tail.setAttribute("transform", `translate(148 212) scale(${Math.max(.001, m.tail)})`); p.tail.style.display = m.tail > .02 ? "" : "none";
        p.hook.setAttribute("transform", `translate(100 222) scale(1 ${Math.max(.001, m.hook)})`); p.hook.style.display = m.hook > .02 ? "" : "none";
        p.hat.style.display = wearer === m.who ? "" : "none";
        [["L", m.L, 62, 1], ["R", m.R, 138, -1]].forEach(([n, a, x0, dir]) => {
          const hx = a[2] + w * 8 * g, hy = a[3] - w * dir * 8 * g, dx = a[0] - hx, dy = a[1] - hy, d = Math.hypot(dx, dy) || 1;
          const path = `M${x0} 160 Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${(hx + dx / d * 8).toFixed(1)} ${(hy + dy / d * 8).toFixed(1)}`;
          p[n + "o"].setAttribute("d", path); p[n + "i"].setAttribute("d", path);
          const h = p[n + "h"]; h.setAttribute("rx", a[4]); h.setAttribute("ry", a[5]); h.setAttribute("transform", `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${a[6].toFixed(1)})`);
        });
      }
      for (const q of props) {
        if (q.on) { const p = pt(q.on, q.ax, q.ay); q.x = p.x; q.y = p.y; q.r = q.on.r + q.on.sw + (q.ay < 130 ? q.on.h : 0) + q.r0; }
        q.el.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) rotate(${q.r.toFixed(1)}deg) scale(${(s * q.k).toFixed(4)}) translate(-50%,-50%)`;
        q.el.style.opacity = q.o; q.el.style.zIndex = q.z;
      }
    }
    function face(m, eye, mouth) {
      if (eye) m.el.querySelectorAll("[data-eye]").forEach(n => n.style.display = n.dataset.eye === eye ? "" : "none");
      if (mouth) m.el.querySelectorAll("[data-mouth]").forEach(n => n.style.display = n.dataset.mouth === mouth ? "" : "none");
    }
    // Everyone back in place, props gone, scoreboard straight.
    function settle() {
      anims = []; props.forEach(q => q.el.remove()); props = [];
      const c = card(); if (c) c.style.transform = "";
      flicker(0);
      M.forEach(m => {
        if (m.el.parentNode !== layer) layer.appendChild(m.el);
        const r = REST[m.who], a = ARMS[r.arms];
        Object.assign(m, home(m.i), { r: 0, k: 1, sx: 1, sy: 1, sw: 0, pv: 239, h: 0, lx: 0, ly: 0, tail: 0, hook: 0, gait: 0, pace: 1, ph: 0, z: 2, busy: false, L: a.slice(), R: m.who === "speak" ? [134, 140, 110, 126, 17, 13, 15] : mirror(a) });
        face(m, r.eye, r.mouth);
      });
      render();
    }

    /* ---------- clock: only runs while an antic is playing ---------- */
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(50, Math.max(0, now - last)); last = now; clock += dt;
      M.forEach(m => { if (m.gait) m.ph += dt * .014 * m.pace; });
      const ended = [];
      for (const a of anims) { if (a.wait.done) { ended.push(a); continue; } a.t += dt; const p = Math.min(1, a.t / a.ms); a.fn(a.ease(p), p); if (p === 1) ended.push(a); }
      anims = anims.filter(a => !ended.includes(a));
      render(); ended.forEach(a => a.done());
      if (playing && clock - began > LIMIT) { finish(); return; } // safety net, no antic should get here
      if (playing || anims.length) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function wake() { if (!raf && !stopped) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    // Setting .done = true on the returned promise ends a long background run early.
    const run = (ms, fn, ease = linear) => { const a = { t: 0, ms: Math.max(1, ms), fn, ease }; a.wait = new Promise(done => { a.done = done; }); anims.push(a); wake(); return a.wait; };
    const wait = ms => run(ms, () => {});
    function tween(o, to, ms, ease = inOut) {
      let from = null;
      return run(ms, e => {
        if (!from) { from = {}; for (const k in to) from[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; }
        for (const k in to) o[k] = Array.isArray(to[k]) ? to[k].map((v, i) => from[k][i] + (v - from[k][i]) * e) : from[k] + (to[k] - from[k]) * e;
      }, ease);
    }

    /* ---------- moves ---------- */
    const pose = (m, left, right = left, ms = 220) => tween(m, { L: ARMS[left], R: mirror(ARMS[right]) }, ms);
    async function walk(m, x, y = m.y, speed = 250, free = true) {
      const d = Math.hypot(x - m.x, y - m.y); if (d < 2) return;
      if (free) pose(m, "down");
      m.gait = 1; m.pace = Math.max(.7, Math.min(2, speed / 260)); tween(m, { lx: Math.sign(Math.round(x - m.x)) * 4 }, 150);
      await tween(m, { x, y }, d / speed * 1000, linear);
      m.gait = 0; tween(m, { lx: 0 }, 150);
    }
    // Jump along an arc that rises "up" pixels above the higher end.
    async function hop(m, x = m.x, y = m.y, up = 50, ms = 450, extra = {}) {
      const x0 = m.x, y0 = m.y, top = Math.min(y0, y) - up, from = {}; for (const k in extra) from[k] = m[k];
      const rise = Math.sqrt(y0 - top), drop = Math.sqrt(y - top), cut = rise / (rise + drop || 1);
      await run(ms, p => {
        m.x = x0 + (x - x0) * p; m.y = p < cut ? top + (y0 - top) * (1 - p / cut) ** 2 : top + (y - top) * ((p - cut) / (1 - cut || 1)) ** 2;
        for (const k in extra) m[k] = from[k] + (extra[k] - from[k]) * p;
      });
      await tween(m, { sy: .86, sx: 1.08 }, 70); await tween(m, { sy: 1, sx: 1 }, 90);
    }
    const goHome = (m, speed = 260) => { const h = home(m.i); return walk(m, h.x, h.y, speed); };
    const allHome = (speed = 260) => all(M.map(m => goHome(m, speed)));
    const jumpHome = m => { const h = home(m.i); return hop(m, h.x, h.y, 30, 650, { r: 0, sw: 0, k: 1 }); };
    function prop(name, x, y, k = 1, z = 3) {
      const el = document.createElement("div"), [w, h, art] = PROPS[name]; el.className = "ap";
      el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`;
      return addProp(el, x, y, k, z);
    }
    function words(text, x, y, cls = "", z = 6) { const el = document.createElement("div"); el.className = "ap say " + cls; el.textContent = text; return addProp(el, x, y, 1, z); }
    function addProp(el, x, y, k, z) { const q = { el, x, y, r: 0, k, o: 1, z }; props.push(q); layer.appendChild(el); render(); return q; }
    // Make a prop follow a point on a monkey, such as a hat or a stick. Turn it with r0. Set q.on = null to let go.
    function attach(q, m, ax, ay) { Object.assign(q, { on: m, ax, ay, r0: 0 }); render(); return q; }
    function drop(q) { q.el.remove(); props = props.filter(x => x !== q); }
    const above = (m, d = 30) => pt(m, 100, -d);
    async function say(m, text, ms = 900, cls = "") { const p = m.part ? above(m) : { x: m.x, y: m.y - 110 * s }; const q = words(text, p.x, Math.max(p.y, 70 * s), cls); await tween(q, { y: q.y - 14 * s }, ms, outEase); await tween(q, { o: 0 }, 180); drop(q); }
    async function rise(text, x, y, ms = 1500, cls = "gold") { const q = words(text, x, y, cls), dx = rnd(-30, 30); await run(ms, p => { q.y = y - 130 * s * p; q.x = x + dx * p + Math.sin(p * 9) * 8; q.o = 1 - p * p; }); drop(q); }
    function burst(x, y, n = 9, name = "snow", size = .4) {
      return all(Array.from({ length: n }, async () => {
        const q = prop(name, x, y, rnd(size * .6, size * 1.3), 6), a = rnd(0, 6.3), d = rnd(60, 150) * s;
        await run(rnd(450, 750), p => { q.x = x + Math.cos(a) * d * p; q.y = y + Math.sin(a) * d * p + 130 * s * p * p; q.o = 1 - p * p; }); drop(q);
      }));
    }
    async function heart(m, x, y) { if (m) ({ x, y } = above(m, 0)); const q = prop("heart", x + rnd(-25, 25) * s, y, .8, 6); await run(1300, p => { q.y = y - 110 * s * p; q.r = Math.sin(p * 9) * 14; q.o = 1 - p * p; }); drop(q); }
    // Confetti drops from the holly and is gone before it reaches the scores.
    function confetti(n) {
      const top = card().getBoundingClientRect().top;
      return all(Array.from({ length: n }, async (_, i) => {
        const x = rnd(.12, .88) * innerWidth, q = prop("conf" + i % 5, x, -20, rnd(.7, 1.2), 1), a = rnd(0, 6); q.o = 0; await wait(rnd(0, 900));
        await run(rnd(1500, 2600), p => { q.y = 30 + (top - 50) * p; q.x = x + Math.sin(a + p * 9) * 24; q.r = a * 60 + p * 700; q.o = p > .8 ? (1 - p) * 5 : 1; }); drop(q);
      }));
    }
    // All three hold up a sign and bounce. Several texts are shown one after another.
    async function holdSign(texts, ms) {
      const h = home(1); M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); });
      for (const text of texts) {
        const q = words(text, h.x, h.y - 302 * s, "sign", 7), fit = Math.min(1, (innerWidth - 40) / (q.el.offsetWidth * s)); q.k = .2; tween(q, { k: fit }, 260);
        for (let n = 0; n * 620 < ms; n++) { M.forEach((m, i) => { if ((n + i) % 2 === 0) hop(m, m.x, h.y, 32 * s, 400); }); tween(q, { r: n % 2 ? 2 : -2 }, 400); await wait(620); }
        await tween(q, { o: 0 }, 180); drop(q);
      }
    }
    const flicker = on => lights.classList.toggle("flicker", !!on);
    // Throw a prop to (x, y) along an arc.
    function toss(q, x, y, up = 90, ms = 650, spin = 360) {
      const x0 = q.x, y0 = q.y, r0 = q.r;
      return run(ms, p => { q.x = x0 + (x - x0) * p; q.y = y0 + (y - y0) * p - up * 4 * p * (1 - p); q.r = r0 + spin * p; });
    }
    const wearerOf = () => M.find(m => m.who === wearer);
    // Lift the hat off its wearer as a loose prop. Give it back with wear().
    function takeHat() { const m = wearerOf(), p = hatSpot(m), q = prop("hat", p.x, p.y, m.k, 7); q.r = p.r; wearer = null; hatTo = m.who; return q; }
    let hatTo = "speak"; // who gets the hat if an antic is cut short
    function wear(m, q) { wearer = hatTo = m.who; if (q) drop(q); render(); }
    const hangSpot = (x, k = 1) => ({ x, y: strandY(x) + lights.getBoundingClientRect().top + 273 * s * k });
    async function toStrand(m, x) {
      const p = hangSpot(x); pose(m, "hang", "hang", 350); face(m, "wide", "open"); m.z = 5;
      await tween(m, { sy: .85, sx: 1.08 }, 140); tween(m, { sy: 1, sx: 1 }, 120);
      await tween(m, p, 520, outEase); m.pv = -34; face(m, "happy", "open");
    }
    const swing = (m, deg, times, ms = 900) => run(times * ms, (e, p) => { m.sw = Math.sin(p * times * Math.PI * 2) * deg * Math.min(1, p * 5, (1 - p) * 5); });
    // Hand over hand along the garland.
    async function brachiate(m, x, speed = 230) {
      const x0 = m.x, d = Math.abs(x - x0), n = Math.max(1, Math.round(d / (120 * s))), dir = Math.sign(x - x0);
      await run(d / speed * 1000, p => {
        Object.assign(m, hangSpot(x0 + (x - x0) * p, m.k)); const w = p * n * Math.PI; m.sw = Math.sin(w) * 14 * dir * -1;
        m.L = ARMS.hang.slice(); m.R = mirror(ARMS.hang); const reach = Math.sin(w) * 26; m.L[2] += reach * dir; m.R[2] -= reach * dir;
        m.L[3] -= Math.max(0, -Math.sin(w)) * 10; m.R[3] -= Math.max(0, Math.sin(w)) * 10;
      });
      m.sw = 0;
    }

    /* ---------- the antics ---------- */
    const ANTICS = {
      // Sneak up, swipe the hat, get chased, and keep it.
      async stealHat() {
        const owner = wearerOf(), thief = pick(M.filter(m => m !== owner)), side = Math.sign(thief.x - owner.x), speed = 480;
        thief.z = 4; face(thief, "open", "smile");
        await walk(thief, owner.x + side * 105 * s, thief.y, 70);
        await pose(thief, side > 0 ? "up" : "down", side > 0 ? "down" : "up", 200);
        const hat = takeHat(); face(owner, "wide", "oh"); pose(owner, "hat");
        const p = hatSpot(thief); await toss(hat, p.x, p.y, 60 * s, 420, 0); wear(thief, hat); face(thief, "happy", "open"); pose(thief, "hip");
        await all([say(owner, "Hey!", 900), wait(500)]);
        face(owner, "wide", "sad");
        const far = side > 0 ? innerWidth - 90 * s : 90 * s, other = innerWidth - far;
        await all([
          (async () => { await walk(thief, far, thief.y, speed); await hop(thief, thief.x, thief.y, 70 * s, 380); await walk(thief, other, thief.y, speed * 1.1); await goHome(thief, speed); })(),
          (async () => { await wait(250); await walk(owner, far - side * 260 * s, owner.y, speed * .9); pose(owner, "out"); await wait(300); await walk(owner, other + side * 260 * s, owner.y, speed * .95); await goHome(owner, 200); })()
        ]);
        face(owner, "open", "sad"); pose(owner, "hip"); face(thief, "happy", "smile"); pose(thief, "hat"); await wait(1300);
      },

      // Keep-away. If the middle monkey has the hat, it's played with the hat.
      async monkeyInTheMiddle() {
        const mid = B, useHat = wearer === mid.who, y = mid.y, spread = Math.min(420 * s, innerWidth / 2 - 110 * s);
        await all([walk(A, mid.x - spread, y, 260), walk(C, mid.x + spread, y, 260), say(mid, "?", 700)]);
        const q = useHat ? takeHat() : prop("red", 0, 0, 1.3);
        const hand = m => pt(m, m === A ? 190 : m === C ? 10 : 100, m === mid ? -30 : 70);
        if (useHat) { face(mid, "wide", "oh"); await toss(q, hand(A).x, hand(A).y, 80 * s, 600); } else Object.assign(q, hand(A));
        const throws = 5;
        for (let i = 0; i < throws; i++) {
          const from = i % 2 ? C : A, to = i % 2 ? A : C;
          face(from, "happy", "open"); await pose(from, "up", "up", 160); pose(from, "out", "out", 200); pose(to, "up", "up", 300);
          tween(mid, { x: mid.x + (to === C ? 1 : -1) * 40 * s, lx: to === C ? 4 : -4 }, 400); face(mid, "wide", "oh"); pose(mid, "up");
          await all([toss(q, hand(to).x, hand(to).y, 250 * s, 800, to === C ? 360 : -360), (async () => { await wait(170); await hop(mid, mid.x, y, 85 * s, 480); })()]);
          await wait(130);
        }
        // Last throw is a little low, and the middle monkey gets it.
        pose(C, "out"); const spot = pt(mid, 100, -10);
        all([hop(mid, mid.x, y, 60 * s, 600)]); await toss(q, spot.x, spot.y - 20 * s, 110 * s, 430);
        if (useHat) wear(mid, q); else tween(q, { y: pt(mid, 100, -30).y }, 200);
        face(mid, "happy", "open"); face(A, "wide", "oh"); face(C, "wide", "sad"); pose(A, "hear"); pose(C, "hat");
        await say(mid, "Got it!", 1200);
      },

      // All the way around the edges: down one wall, across the floor, up the other, back along the holly.
      async lapOfTheScreen() {
        const m = pick(M), k = wallSize(), f = floorSize(), W = innerWidth, H = innerHeight, half = 65 * s, speed = Math.max(330, (W * 2 + H * 2) / 17);
        m.z = 5; face(m, "happy", "smile"); const watchers = M.filter(x => x !== m);
        watchers.forEach(x => { face(x, "open", "smile"); pose(x, "down"); });
        const watch = run(16000, () => watchers.forEach(x => { x.lx = Math.max(-5, Math.min(5, (m.x - x.x) / 90)); x.ly = Math.max(-3, Math.min(5, (m.y - x.y) / 90)); }));
        const corner = to => tween(m, to, 380);
        await walk(m, half, m.y, speed); await corner({ x: 0, y: m.y + half, r: 90, k });
        await walk(m, 0, H - half, speed); await corner({ x: half, y: H, r: 0, k: f });
        await walk(m, W / 2, H, speed); await hop(m, m.x, H, 50 * s, 400); await walk(m, W - half, H, speed); await corner({ x: W, y: H - half, r: -90, k });
        await walk(m, W, 330 * s, speed);
        pose(m, "hang"); m.gait = 0; await tween(m, { ...hangSpot(W - 60 * s, 1), r: 0, k: 1 }, 500); m.pv = -34;
        await brachiate(m, home(m.i).x, speed); m.pv = 239;
        await all([jumpHome(m), pose(m, "up")]); watch.catch(() => {});
        await all([say(m, "Ta-da!", 1000), wait(300)]);
      },

      // Hand over hand along the holly strands.
      async swingOnHolly() {
        const order = shuffle(M).slice(0, 2), W = innerWidth, sides = [.12, .88];
        await all(order.map(async (m, i) => {
          await wait(i * 700); await toStrand(m, m.x);
          const far = W * sides[(m.x > W / 2 ? 1 : 0) ^ (i ? 1 : 0)];
          await brachiate(m, far, W / 5.2); await swing(m, 26, 2); await brachiate(m, home(m.i).x, W / 5.2); await swing(m, 16, 1);
          m.pv = 239; pose(m, "up"); await jumpHome(m);
        }));
      },

      // Upside down by the tail, all three.
      async hangByTails() {
        const at = [.2, .5, .8].map(f => f * innerWidth), top = lights.getBoundingClientRect().top;
        await all(M.map(async (m, i) => {
          await wait(i * 350); m.z = 5; pose(m, "up"); face(m, "wide", "open"); tween(m, { tail: 0, hook: 1 }, 300);
          await tween(m, { x: at[i], y: strandY(at[i]) + top + 60 * s, r: 180 }, 750); m.pv = 299; face(m, "happy", "open");
          pose(m, "up", "up"); swing(m, 20, 4, 1500); await wait(2300); pose(m, i % 2 ? "out" : "up", "out"); await wait(2000); pose(m, REST[m.who].arms); await wait(1800);
          m.sw = 0; m.pv = 239; pose(m, "out"); await all([jumpHome(m), tween(m, { hook: 0 }, 500)]);
        }));
      },

      async snowballFight() {
        const spread = Math.min(430 * s, innerWidth / 2 - 110 * s), y = A.y;
        await all([walk(A, B.x - spread, y, 320), walk(C, B.x + spread, y, 320), pose(B, "hear")]);
        const fling = async (from, to, high) => {
          const right = to.x > from.x; face(from, "happy", "open"); await pose(from, right ? "down" : "up", right ? "up" : "down", 160);
          const p = pt(from, right ? 170 : 30, 30), q = prop("snow", p.x, p.y, 1.9); pose(from, "out", "out", 150);
          const t = pt(to, 100, high ? -60 : 90); if (high) tween(to, { sy: .55, sx: 1.15 }, 250);
          await toss(q, t.x + (high ? (right ? 260 : -260) * s : 0), t.y, 90 * s, 560); drop(q); burst(t.x + (high ? (right ? 260 : -260) * s : 0), t.y, 12, "snow", .7);
          if (high) { await tween(to, { sy: 1, sx: 1 }, 160); face(to, "happy", "open"); }
          else { face(to, "shut", "oh"); tween(to, { h: right ? 16 : -16 }, 90).then(() => tween(to, { h: 0 }, 300)); await wait(450); face(to, "open", "smile"); }
        };
        await fling(A, B); await fling(C, B); await fling(A, B, true); await all([fling(B, A), (async () => { await wait(300); await fling(B, C); })()]);
        await all([fling(A, C), fling(C, A), wait(200)]); await all([fling(A, B), fling(C, B)]);
        // The one in the middle has had enough.
        const big = prop("snow", B.x, y - 260 * s, .5, 6), target = pick([A, C]); face(B, "happy", "open"); await all([pose(B, "up"), tween(big, { k: 6 }, 900)]);
        [A, C].forEach(m => { face(m, "wide", "oh"); pose(m, "hear"); }); await wait(450); pose(B, "out", "out", 160);
        const t = pt(target, 100, 90); await toss(big, t.x, t.y, 60 * s, 520, 200); drop(big); burst(t.x, t.y, 26, "snow", 1.1); face(target, "shut", "oh"); tween(target, { sy: .55, sx: 1.25 }, 80); await wait(800);
        await tween(target, { sy: 1, sx: 1 }, 220); face(target, "open", "smile");
        await allHome(320); face(B, "wide", "open"); B.h = 0; await run(700, p => { B.r = Math.sin(p * 40) * 5 * (1 - p); });
      },

      // Duck behind the scoreboard and pop up along its top edge.
      async peekaboo() {
        const r = card().getBoundingClientRect(), deep = r.top + 260 * s, spots = shuffle([.1, .28, .5, .72, .9]).map(f => r.left + r.width * f);
        behind.style.height = r.top + "px"; M.forEach(m => behind.appendChild(m.el));
        await all(M.map(async (m, i) => { await wait(i * 150); await hop(m, m.x, deep, 40 * s, 600); }));
        const pop = async (m, x, how) => {
          m.x = x; m.y = deep; pose(m, "see", "see", 1); await tween(m, { y: r.top + 80 * s }, 260, outEase); await wait(420);
          pose(m, how); face(m, "wide", "open"); await wait(620); face(m, "happy", "open"); await wait(300); await tween(m, { y: deep }, 200, fallEase);
        };
        await wait(500); for (let i = 0; i < 5; i++) await pop(M[i % 3], spots[i], pick(["up", "hear", "out"]));
        await all(M.map((m, i) => { m.x = home(i).x; m.y = deep; pose(m, "up", "up", 1); return hop(m, m.x, home(i).y, 60 * s, 650); }));
        await wait(600);
      },

      async danceParty() {
        const moves = [["up", "down"], ["down", "up"], ["out", "out"], ["hip", "up"], ["up", "hip"], ["up", "up"]], beat = 360;
        M.forEach(m => face(m, "happy", "open"));
        for (let b = 0; b < 24; b++) {
          const [l, r] = moves[Math.floor(b / 2) % moves.length], flip = b % 2;
          M.forEach((m, i) => { pose(m, flip ? r : l, flip ? l : r, beat * .6); tween(m, { r: flip ? 9 : -9, h: flip ? -8 : 8 }, beat * .8); if (b % 8 === i * 2) hop(m, m.x, m.y, 40 * s, beat); });
          if (b % 2 === 0) { const m = M[(b / 2) % 3], p = above(m, 20); rise(pick(["♪", "♫"]), p.x + rnd(-40, 40) * s, p.y); }
          await wait(beat);
        }
      },

      async mexicanWave() {
        M.forEach(m => { pose(m, "down"); face(m, "open", "smile"); }); await wait(400);
        for (let n = 0; n < 4; n++) await all((n % 2 ? [C, B, A] : [A, B, C]).map(async (m, i) => { await wait(i * 220); pose(m, "up"); face(m, "happy", "open"); await hop(m, m.x, m.y, 60 * s, 460); await pose(m, "down"); }));
      },

      // Two on the bottom, one on top, for a moment.
      async pyramid() {
        const [l, top, r] = shuffle(M), h = home(1), gap = 62 * s; top.z = 4;
        l.x < r.x || ([l.z, r.z] = [2, 3]);
        await all([walk(l, h.x - gap, h.y, 220), walk(r, h.x + gap, h.y, 220), walk(top, h.x + 250 * s, h.y, 260)]);
        await all([pose(l, "down", "hip"), pose(r, "hip", "down"), hop(top, h.x, h.y - 200 * s, 70 * s, 700)]);
        pose(top, "up"); face(top, "happy", "open"); face(l, "wide", "smile"); face(r, "wide", "smile"); say(top, "Ta-da!", 1300);
        await run(3200, p => { const w = Math.sin(p * 34) * p; top.r = w * 13; l.r = w * 4; r.r = w * 4; top.x = h.x + w * 22 * s; });
        [l, top, r].forEach(m => face(m, "wide", "oh")); pose(top, "out");
        await all([tween(top, { x: h.x + 60 * s, y: h.y, r: 100 }, 480, fallEase), wait(200).then(() => tween(l, { r: -80, x: h.x - 190 * s }, 380, fallEase)), wait(200).then(() => tween(r, { r: 80, x: h.x + 220 * s }, 380, fallEase))]);
        burst(h.x, h.y - 20 * s, 12); [l, top, r].forEach(m => face(m, "shut", "open")); await wait(1100);
        await all(M.map(m => tween(m, { r: 0 }, 400))); await allHome();
      },

      // A banana drops in, one eats it, another finds the peel.
      async bananaPeel() {
        const [lucky, slips, third] = shuffle(M), y = lucky.y, right = slips.x < innerWidth / 2 ? 1 : -1, bx = innerWidth / 2 + right * 480 * s;
        const q = prop("banana", bx, -40, 1.1, 5); M.forEach(m => { face(m, "wide", "oh"); m.lx = right * 5; pose(m, "down"); });
        await toss(q, bx, y - 26 * s, 0, 800, 380); await wait(300);
        await all([walk(lucky, bx, y, 520), say(third, "!", 600)]); pose(lucky, "speak"); face(lucky, "happy", "open");
        const p = pt(lucky, 100, 130); tween(q, { x: p.x, y: p.y, r: 60 }, 200); lucky.z = 4;
        for (let i = 0; i < 4; i++) { await wait(230); q.k -= .25; face(lucky, "happy", i % 2 ? "open" : "smile"); }
        drop(q); const px = innerWidth / 2 + right * 330 * s, peel = prop("peel", p.x, p.y, 1, 3); pose(lucky, "out"); await toss(peel, px, y - 12 * s, 120 * s, 600, -360);
        pose(lucky, "belly"); face(slips, "open", "smile"); await walk(slips, px - right * 20 * s, y, 420);
        face(slips, "wide", "oh"); pose(slips, "up"); toss(peel, px + right * 420 * s, y - 60 * s, 160 * s, 700, 900).then(() => drop(peel));
        slips.z = 5; await hop(slips, px + right * 30 * s, y, 130 * s, 700, { r: -right * 360 }); slips.r = 0; tween(slips, { sy: .7, sx: 1.15 }, 100);
        face(slips, "shut", "sad"); face(third, "happy", "open"); face(lucky, "happy", "open"); pose(third, "belly"); burst(slips.x, y - 10 * s, 8);
        await all([say(slips, "Oof!", 1100), wait(900)]); await tween(slips, { sy: 1, sx: 1 }, 200); await allHome();
      },

      async buildSnowman() {
        const x = innerWidth / 2 - Math.min(640 * s, innerWidth / 2 - 90 * s), y = A.y, ballProp = prop("snow", A.x - 120 * s, y - 15 * s, 1, 3);
        face(A, "happy", "smile"); pose(A, "out");
        const x0 = ballProp.x; A.gait = 1; A.z = 4;
        await run(2300, p => { ballProp.k = 1 + p * 2; ballProp.x = x0 + (x - x0) * p; ballProp.y = y - 16 * s * ballProp.k; ballProp.r = -p * 900; A.x = ballProp.x + (90 + p * 30) * s; });
        A.gait = 0; burst(x, y - 60 * s, 14); drop(ballProp); const man = prop("snowman", x, y - 98 * s, 1, 1); man.k = .4; await tween(man, { k: 1 }, 260);
        const owner = wearerOf(); await all([walk(owner, x + 150 * s, y, 420), owner === A ? wait(1) : walk(A, x + 330 * s, y, 260), ...M.filter(m => m !== owner && m !== A).map(m => walk(m, x + 500 * s, y, 420))]);
        pose(owner, "up", "down"); const hat = takeHat(); hat.z = 2; await toss(hat, x, y - 178 * s, 50 * s, 500, 0);
        hat.k = .62; M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); }); await all([say(owner, "Brr-illiant!", 1500), wait(1500)]);
        // It turns out to be alive.
        await run(900, p => { man.y = y - 98 * s - Math.abs(Math.sin(p * Math.PI * 2)) * 40 * s; hat.y = man.y - 80 * s; });
        M.forEach(m => { face(m, "wide", "oh"); pose(m, "hear"); }); await wait(500);
        const p = hatSpot(owner); hat.z = 7; tween(hat, { k: 1 }, 500); await toss(hat, p.x, p.y, 70 * s, 550, 0); wear(owner, hat);
        await all([run(900, e => { man.x = x - 330 * s * e - 60 * e; man.y = y - 98 * s - Math.abs(Math.sin(e * 9.4)) * 40 * s; man.o = 1 - e; }), allHome(380)]);
      },

      async sledRide() {
        const W = innerWidth, H = innerHeight, f = floorSize(), y = H - 38 * s * f, right = Math.random() < .5 ? 1 : -1;
        M.forEach(m => face(m, "happy", "open")); await all(M.map(m => walk(m, right > 0 ? -300 * s + m.i * 60 * s : W + 180 * s + m.i * 60 * s, m.y, Math.max(480, W / 3.2))));
        const sled = prop("sled", -400 * s, y, f, 4); if (right < 0) sled.el.firstElementChild.style.transform = "scaleX(-1)";
        M.forEach((m, i) => { m.k = f; m.z = 5; pose(m, i === 1 ? "up" : "out", "up"); });
        const reach = 420 * s; let puff = 0;
        await run(Math.max(3200, W * 2.2), p => {
          sled.x = right > 0 ? -reach + (W + 2 * reach) * p : W + reach - (W + 2 * reach) * p; const bump = -Math.abs(Math.sin(p * 22)) * 14 * s;
          sled.y = y + bump; sled.r = Math.sin(p * 22) * 1.5; M.forEach((m, i) => { m.x = sled.x + (i - 1) * 165 * s * f; m.y = sled.y - 18 * s * f; m.r = -right * 8 + Math.sin(p * 30 + i) * 4; });
          if (p * 16 > puff) { puff++; burst(sled.x - right * 290 * s * f, y + 20 * s, 3); }
        });
        drop(sled); M.forEach((m, i) => { const h = home(i); Object.assign(m, { r: 0, k: 1, y: h.y, x: right > 0 ? W + 150 * s + i * 130 * s : -400 * s + i * 130 * s }); }); await allHome(Math.max(420, W / 4));
      },

      async napTime() {
        M.forEach((m, i) => { pose(m, "belly", "belly", 700); face(m, "shut", "smile"); tween(m, { h: [14, -10, -14][i], sy: .94 }, 900); });
        let snoring = true; run(6200, (e, p) => M.forEach((m, i) => { m.sy = .94 + Math.sin(p * 20 + i) * .025; }));
        for (let i = 0; i < 9; i++) { const p = above(M[i % 3], 10); rise("z", p.x + 40 * s, p.y, 1900); await wait(640); }
        const q = prop("red", B.x, lights.getBoundingClientRect().top + 30, 1, 6), p = pt(B, 100, 15); await toss(q, p.x, p.y, 0, 520, 40);
        face(B, "wide", "oh"); pose(B, "up"); toss(q, B.x + 90 * s, B.y - 18 * s, 90 * s, 600); await all([hop(B, B.x, B.y, 90 * s, 500, { h: 0 }), say(B, "!", 500)]);
        [A, C].forEach(m => { face(m, "wide", "oh"); pose(m, "up"); hop(m, m.x, m.y, 60 * s, 420, { h: 0 }); }); await wait(1100);
      },

      async juggling() {
        const m = pick(M), h = home(m.i), q = ["red", "gold", "blue"].map(c => prop(c, h.x, h.y, .9)); face(m, "wide", "smile"); pose(m, "out"); M.forEach(x => { if (x !== m) { face(x, "open", "smile"); pose(x, "belly"); } });
        const span = 900, at = (i, t) => { const u = t / span + i / 3 * 2, n = Math.floor(u), f = u - n, from = n % 2 ? 1 : -1; return { x: m.x + from * (1 - 2 * f) * 85 * s, y: m.y - 110 * s - 4 * f * (1 - f) * 230 * s }; };
        await run(6000, (e, p) => { q.forEach((b, i) => { Object.assign(b, at(i, p * 6000)); b.r = p * 1500; }); m.ly = -4; m.L = ARMS.out.slice(); m.R = mirror(ARMS.out); m.L[3] += Math.sin(p * 42) * 14; m.R[3] -= Math.sin(p * 42) * 14; });
        // The last one lands on a head.
        const t = pick(M.filter(x => x !== m)), b = pt(t, 100, 10); toss(q[0], m.x - 80 * s, m.y - 20 * s, 60 * s, 500); toss(q[1], m.x + 80 * s, m.y - 20 * s, 60 * s, 500); await toss(q[2], b.x, b.y, 160 * s, 700);
        face(t, "wide", "oh"); face(m, "wide", "oh"); pose(m, "speak"); toss(q[2], t.x + 60 * s, t.y - 20 * s, 50 * s, 450); await tween(t, { sy: .8 }, 90); await tween(t, { sy: 1 }, 160); await say(m, "Oops!", 1100);
      },

      // Hear, speak and see no evil, in the wrong order.
      async mixedUpPoses() {
        const kinds = ["hear", "speak", "see"], looks = { hear: ["open", "smile"], speak: ["open", "smile"], see: ["shut", "open"] };
        for (let n = 1; n <= 9; n++) { M.forEach((m, i) => { const k = kinds[(i + n) % 3]; pose(m, k, k, 140); face(m, ...looks[k]); }); await wait(n < 4 ? 650 : n < 8 ? 300 : 500); }
        M.forEach(m => { pose(m, "out"); face(m, "wide", "oh"); tween(m, { h: m.i % 2 ? -12 : 12 }, 200); }); await say(B, "Wait…", 1200);
      },

      async groupPhoto() {
        const h = home(1), cam = prop("camera", h.x + 520 * s, h.y - 93 * s, 1, 3), snap = pick([A, C]); cam.o = 0; await tween(cam, { o: 1 }, 300);
        face(snap, "open", "smile"); snap.z = 4; await walk(snap, h.x + 400 * s, h.y, 330); pose(snap, "down", "out"); const rest = M.filter(m => m !== snap); rest.forEach(m => { pose(m, "hip"); face(m, "open", "smile"); }); await wait(500);
        await walk(snap, home(snap.i).x, h.y, 520); const mates = [[A, 1], [C, -1]]; mates.forEach(([m, d]) => tween(m, { x: home(m.i).x + d * 60 * s, r: d * 7 }, 300));
        pose(A, "up", "hug"); pose(C, "hug", "up"); pose(B, "hug"); M.forEach(m => face(m, "happy", "open"));
        for (const n of ["3", "2", "1"]) await say(B, n, 420);
        const p = { x: cam.x + 20 * s, y: cam.y - 85 * s }; const flash = prop("snow", p.x, p.y, 1, 8); await run(380, e => { flash.k = 1 + e * 9; flash.o = 1 - e; }); drop(flash); await wait(700);
        await all([tween(cam, { o: 0 }, 300), ...M.map(m => tween(m, { x: home(m.i).x, r: 0 }, 300))]);
      },

      // Lean on the scoreboard until it tips, then put it straight.
      async tipTheScoreboard() {
        const c = card(), r = c.getBoundingClientRect(), m = pick([A, C]), left = m === A, d = left ? 1 : -1, k = wallSize(), tilt = { a: 0 }, OUT = 125 /* clear of the QR code */, show = () => { c.style.transform = `rotate(${tilt.a.toFixed(3)}deg)`; };
        const cx = left ? r.left - 45 * s * k : r.right + OUT * s * k, cy = Math.min(innerHeight - 4, r.top + 270 * s);
        m.z = 5; face(m, "happy", "smile"); await walk(m, cx - d * 40 * s, m.y, 320); await tween(m, { y: cy, k }, 420, fallEase); pose(m, left ? "belly" : "up", left ? "up" : "belly"); await tween(m, { r: d * 12, x: cx }, 300);
        face(m, "shut", "sad"); run(3000, () => show());
        for (const a of [.4, .2, .8]) { await tween(tilt, { a: a * d }, 420); }
        await tween(tilt, { a: 1.6 * d }, 260); face(m, "wide", "oh"); pose(m, "hat"); m.r = 0; [B, left ? C : A].forEach(x => { face(x, "wide", "oh"); pose(x, "hear"); }); await say(m, "Uh-oh!", 900);
        const o = left ? C : A; o.z = 5; const ox = left ? r.right + OUT * s * k : r.left - 45 * s * k; await walk(o, ox, o.y, 520); await tween(o, { y: cy, k }, 350, fallEase); pose(o, "up");
        await all([run(700, e => { tilt.a = 1.6 * d * (1 - e); show(); }, inOut), tween(o, { r: -d * 10 }, 500)]); c.style.transform = "";
        [m, o].forEach(x => { face(x, "happy", "smile"); }); const ho = [home(m.i), home(o.i)]; await all([m, o].map((x, i) => hop(x, x.x, ho[i].y, 50 * s, 600, { r: 0, k: 1 }))); await all([goHome(m, 360), goHome(o, 360)]);
      },

      // A present falls from the holly. What's inside?
      async mysteryGift() {
        const h = home(1), x = h.x + 480 * s, q = prop("gift", x, -60, 1.1, 3); M.forEach(m => { face(m, "wide", "oh"); pose(m, "down"); m.lx = 5; }); await toss(q, x, h.y - 52 * s, 0, 700, 0); burst(x, h.y - 10 * s, 7);
        await all(M.map((m, i) => walk(m, x - (330 - i * 110) * s, h.y, 340))); C.z = 4; pose(C, "out"); face(C, "open", "smile");
        await run(1500, p => { q.r = Math.sin(p * 50) * 8; }); q.r = 0; await wait(500); M.forEach(m => face(m, "wide", "smile")); await run(900, p => { q.k = 1.1 + Math.sin(p * 40) * .08 * p; });
        drop(q); M.forEach(m => { face(m, "wide", "open"); pose(m, "up"); });
        all(["red", "gold", "blue", "banana", "snow", "gold", "red", "blue", "banana"].map(async (n, i) => { const b = prop(n, x, h.y - 60 * s, .8, 6), tx = x + (i - 4) * 130 * s; await toss(b, tx, h.y - 20 * s, rnd(230, 330) * s, 1100, 500); await wait(900); await tween(b, { o: 0 }, 300); drop(b); }));
        await wait(500); M.forEach(m => { face(m, "happy", "open"); hop(m, m.x, m.y, 60 * s, 480); }); await wait(1900); await allHome();
      },

      // Hold up a sign for someone picked at random from the board.
      async cheerSomeone() {
        const names = [...document.querySelectorAll("#lb tbody tr")].map(r => r.cells[1].textContent), name = names.length ? pick(names) : "";
        await holdSign([name ? pick([`You've got this, ${name}!`, `We love ${name}!`, `Go ${name}!`, `${name} for the win!`]) : "Who's playing?"], 4200);
      },

      // Goalie, two shooters and a net. The first shots go wrong in a random order, and the last one goes in.
      async hockeyShootout() {
        const h = home(1), y = h.y, span = Math.min(620 * s, innerWidth / 2 - 130 * s), gx = h.x + span, d0 = h.x - span;
        const [goalie, s1, s2] = shuffle(M), ice = prop("ice", h.x, y + 2 * s, 1, 0), net = prop("net", gx + 45 * s, y - 92 * s, 1, 1); ice.o = net.o = 0; ice.k = (span * 2 + 330 * s) / (1500 * s);
        all([ice, net].map(q => tween(q, { o: 1 }, 400)));
        goalie.z = 3; s1.z = 4; s2.z = 4;
        await all([walk(goalie, gx - 25 * s, y, 420), walk(s1, d0 + 60 * s, y, 420), walk(s2, d0 - 60 * s + 20 * s, y, 420)]);
        const mask = prop("mask", 0, 0); attach(mask, goalie, 100, 92); pose(goalie, "out"); face(goalie, "open", "smile");
        const sticks = [s1, s2].map(m => { const q = prop("stick", 0, 0, 1, 5); pose(m, "belly", "across"); face(m, "happy", "smile"); attach(q, m, 168, 158); return q; });
        const puck = prop("puck", 0, y - 6 * s, 1, 5), shotX = h.x - 40 * s; puck.o = 0;
        const crouch = run(30000, (e, p) => { if (!goalie.busy) { goalie.sy = .93 + Math.sin(p * 260) * .03; goalie.x = gx - 25 * s + Math.sin(p * 90) * 28 * s; } });
        const shoot = async (m, stick, result) => {
          puck.x = m.x + 95 * s; puck.y = y - 6 * s; puck.o = 1; puck.r = 0; const back = m.x;
          m.gait = .5; await run(750, p => { m.x = back + (shotX - back) * p; puck.x = m.x + (95 + Math.sin(p * 19) * 16) * s; stick.r0 = Math.sin(p * 19) * 8; }, inOut); m.gait = 0;
          await tween(stick, { r0: 55 }, 240); goalie.busy = true; face(goalie, "wide", "oh"); await tween(stick, { r0: -38 }, 90); face(m, "happy", "open");
          if (result === "save") {
            all([hop(goalie, goalie.x - 40 * s, y, 45 * s, 420, { r: -14 }), pose(goalie, "up", "out", 160)]); const g = pt(goalie, 26, 34); await toss(puck, g.x - 25 * s, g.y - 25 * s, 30 * s, 300, 500);
            burst(puck.x, puck.y, 6, "star", .5); face(goalie, "happy", "open"); face(m, "wide", "sad"); tween(goalie, { r: 0 }, 200); toss(puck, puck.x - 260 * s, y - 6 * s, 50 * s, 500, 300); await say(goalie, "Save!", 800);
          } else if (result === "post") {
            await toss(puck, gx - 35 * s, y - 178 * s, 20 * s, 300, 500); burst(puck.x, puck.y, 8, "star", .5); tween(net, { r: 5 }, 70).then(() => tween(net, { r: 0 }, 250)); toss(puck, puck.x - 330 * s, y - 6 * s, 70 * s, 650, -600); face(m, "wide", "oh"); await say(m, "Off the post!", 900);
          } else if (result === "wide") {
            toss(puck, innerWidth + 80 * s, y - 210 * s, 70 * s, 620, 900); face(m, "wide", "sad"); face(goalie, "happy", "open"); pose(m, "hat", "across"); await say(m, "Wide!", 850);
          } else {
            all([hop(goalie, goalie.x - 60 * s, y - 50 * s, 30 * s, 520, { r: -80 }), pose(goalie, "up")]); await toss(puck, gx + 40 * s, y - 105 * s, 45 * s, 360, 700); tween(net, { r: 7 }, 80).then(() => tween(net, { r: 0 }, 350)); toss(puck, gx + 45 * s, y - 8 * s, 0, 300, 90);
          }
          if (result !== "goal") { puck.o = 0; goalie.busy = false; pose(goalie, "out"); face(goalie, "open", "smile"); face(m, "open", "smile"); pose(m, "belly", "across"); tween(goalie, { r: 0 }, 200); tween(stick, { r0: 0 }, 200); m.gait = .5; await tween(m, { x: back }, 500); m.gait = 0; }
        };
        const misses = shuffle(["save", "post", "wide"]); await wait(300);
        await shoot(s1, sticks[0], misses[0]); await shoot(s2, sticks[1], misses[1]); await shoot(s1, sticks[0], misses[2]); await shoot(s2, sticks[1], "goal");
        const lamp = prop("lamp", gx + 45 * s, y - 212 * s, 1, 6), horn = words("GOOOAL!", h.x - 60 * s, y - 250 * s, "sign", 7); horn.k = .3; tween(horn, { k: 1.1 }, 250); confetti(40);
        face(goalie, "shut", "sad"); [s1, s2].forEach(m => { face(m, "happy", "open"); pose(m, "up"); });
        run(2600, (e, p) => { lamp.o = .55 + .45 * Math.sin(p * 60); horn.r = Math.sin(p * 30) * 3; });
        for (let i = 0; i < 4; i++) { hop(s1, s1.x, y, 60 * s, 460); await wait(120); hop(s2, s2.x, y, 60 * s, 460); await wait(500); }
        crouch.done = true; goalie.busy = true; tween(goalie, { r: 0, sy: 1, y }, 300); [horn, lamp, ice, net, puck, mask, ...sticks].forEach(q => tween(q, { o: 0 }, 350)); await wait(360);
        await allHome(420);
      },

      // One putt: along the top, over the edge, across the floor, and it stops on the lip.
      async miniPutt() {
        const W = innerWidth, H = innerHeight, y = home(1).y, f = floorSize(), [putter, tapper, fan] = shuffle(M), R = 20 * s, start = Math.max(170 * s, W * .16), holeX = Math.max(230 * s * f, W * .13);
        const flag = Math.max(f, .85), hole = prop("hole", holeX, H - 86 * s * flag, flag, 1), ball = prop("golf", start + 82 * s, y - R, 1.45, 5), club = prop("club", 0, 0, 1, 5); hole.o = ball.o = club.o = 0; tween(hole, { o: 1 }, 400);
        putter.z = 4; await walk(putter, start, y, 420); pose(putter, "belly", "across"); attach(club, putter, 150, 168); tween(club, { o: 1 }, 150); await tween(ball, { o: 1 }, 200);
        face(putter, "open", "smile"); [tapper, fan].forEach(m => { face(m, "open", "smile"); pose(m, "belly"); });
        for (const a of [12, -6, 10, -4]) await tween(club, { r0: a }, 260); // careful practice swings
        await tween(club, { r0: 50 }, 420); await tween(club, { r0: -45 }, 110); say(putter, "Fore!", 800); face(putter, "wide", "open");
        const looking = run(12000, () => M.forEach(m => { if (m !== tapper || !m.busy) { m.lx = Math.max(-5, Math.min(5, (ball.x - m.x) / 80)); m.ly = Math.max(-3, Math.min(5, (ball.y - m.y) / 90)); } }));
        const roll = (x, ms, ease = linear) => { const x0 = ball.x, r0 = ball.r; return run(ms, e => { ball.x = x0 + (x - x0) * e; ball.r = r0 + (ball.x - x0) / R * 57; }, ease); };
        const edge = W - Math.min(card().getBoundingClientRect().left / 2, 90 * s), speed = W / 2.1;
        [tapper, fan].forEach(async m => { await wait(Math.max(0, (m.x - ball.x) / speed * 1000 - 200)); face(m, "wide", "oh"); pose(m, "up"); await hop(m, m.x, y, 55 * s, 480); face(m, "open", "smile"); }); // hop over the ball
        await roll(edge, (edge - ball.x) / speed * 1000); const drop0 = ball.y;
        await run(620, p => { ball.y = drop0 + (H - R - drop0) * p * p; ball.r += 9; }); burst(ball.x, H - R, 6);
        const lip = holeX + 24 * s * f, fx = ball.x, far = (fx - lip) / speed * 1300;
        run(900, p => { ball.y = H - R - Math.abs(Math.sin(p * Math.PI * 3)) * 90 * s * (1 - p); });
        // The tapper takes the shortcut down the left side while the ball rolls back.
        const chase = (async () => { tapper.busy = true; tapper.z = 5; await walk(tapper, 60 * s, y, 620); await tween(tapper, { k: f }, 150); await tween(tapper, { y: H }, 480, fallEase); await tween(tapper, { sy: 1 }, 100); })();
        await all([roll(lip, Math.max(1500, far), outEase), chase]);
        [putter, fan].forEach(m => { face(m, "wide", "oh"); pose(m, "speak"); }); face(tapper, "wide", "oh"); tapper.lx = 5; await say(tapper, "…", 900);
        face(tapper, "shut", "smile"); await hop(tapper, tapper.x, H, 70 * s, 420); burst(tapper.x, H - 8 * s, 6); // a little help
        await run(350, p => { ball.x = lip + (holeX - lip) * p + Math.sin(p * 20) * 3 * s; }); await tween(ball, { k: .3, y: H + 4 * s, o: 0 }, 200);
        M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); m.lx = m.ly = 0; }); confetti(30); looking.done = true; const p = pt(tapper, 100, -40); const q = words("Hole in one!", Math.max(p.x, 190 * s), p.y, "sign"); q.k = .2; tween(q, { k: .85 }, 220);
        for (let i = 0; i < 3; i++) { M.forEach(m => hop(m, m.x, m.y, 50 * s, 460)); await wait(640); }
        all([q, hole, club].map(o => tween(o, { o: 0 }, 250))); await tween(tapper, { x: 60 * s }, 150); await hop(tapper, 60 * s, y, 40 * s, 620, { k: 1 }); await allHome(480);
      },

      // Santa in the sleigh, two reindeer out in front.
      async santaFlyover() {
        const W = innerWidth, santa = pick(M.filter(m => m.who !== wearer)), deer = M.filter(m => m !== santa), y = home(1).y, fast = Math.max(480, W / 3);
        await all(M.map(m => walk(m, -200 * s - m.i * 40 * s, y, fast)));
        const sleigh = prop("sleigh", -900 * s, y, 1, 5), hat = prop("santa", 0, 0, 1, 7), rein = prop("rein", 0, 0, 1, 3); attach(hat, santa, 104, 22); pose(santa, "out", "up"); face(santa, "happy", "open");
        deer.forEach(m => { attach(prop("antlers", 0, 0, 1, 6), m, 100, m.who === wearer ? 2 : 22); attach(prop("nose", 0, 0, m === deer[1] ? 1.2 : .8, 7), m, 100, 106).o = m === deer[1] ? 1 : 0; pose(m, "down"); face(m, "open", "smile"); m.gait = 1; m.pace = 1.6; });
        santa.z = 4; const from = -700 * s, to = W + 620 * s; let said = 0, gifts = 0;
        await run(Math.max(7000, W * 4.4), p => {
          const at = (dx, lag) => ({ x: from + (to - from) * p + dx * s, y: y - 25 * s + Math.sin(p * 15 - lag) * 26 * s });
          const c = at(0, .6); Object.assign(sleigh, { x: c.x, y: c.y - 48 * s, r: Math.cos(p * 15 - .6) * 5 }); santa.x = c.x - 25 * s; santa.y = c.y - 45 * s; santa.r = sleigh.r;
          deer.forEach((m, i) => { Object.assign(m, at(270 + i * 165, .3 - i * .3)); m.r = 6 + Math.cos(p * 15 - .3 + i * .3) * 5; });
          const a = { x: sleigh.x + 120 * s, y: sleigh.y + 5 * s }, b = pt(deer[1], 100, 165); Object.assign(rein, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: Math.atan2(b.y - a.y, b.x - a.x) * 57.3 });
          if (p > .22 + said * .3 && said < 3) { said++; const q = attach(words("Ho ho ho!", 0, 0), santa, 0, -45); wait(1300).then(() => drop(q)); }
          if (p > .15 + gifts * .1 && gifts < 7) { gifts++; const g = prop("gift", sleigh.x - 110 * s, sleigh.y, .4, 3), top = card().getBoundingClientRect().top; toss(g, g.x - 30 * s, top - 18 * s, 0, 550, rnd(-20, 20)).then(() => wait(1500)).then(() => tween(g, { o: 0 }, 400)).then(() => drop(g)); }
        });
        props.filter(q => q.on || q === sleigh || q === rein).forEach(drop);
        M.forEach((m, i) => { m.gait = 0; Object.assign(m, { r: 0, y: home(i).y, x: W + (150 + i * 130) * s }); }); await allHome(fast);
      },

      async carolSinging() {
        const bad = pick(M), good = M.filter(m => m !== bad), books = M.map(m => { const q = prop("book", 0, 0, 1, 4); pose(m, "belly"); return attach(q, m, 100, 178); });
        await wait(300); const note = (m, t, cls = "gold") => { const p = above(m, 5); rise(t, p.x + rnd(-35, 35) * s, p.y, 1500, cls); };
        const sing = (m, b) => { face(m, "happy", b % 2 ? "open" : "oh"); tween(m, { h: b % 2 ? 7 : -7 }, 300); };
        for (let b = 0; b < 8; b++) { M.forEach(m => sing(m, b)); note(M[b % 3], pick(["♪", "♫"])); await wait(400); }
        for (let b = 0; b < 10; b++) { // here comes the high note
          face(bad, "shut", b % 2 ? "open" : "oh"); bad.h = b % 2 ? 16 : -16; bad.sy = 1 + b * .012; note(bad, pick(["♯", "♭", "♪"]), "gold sour");
          if (b < 3) good.forEach(m => sing(m, b)); if (b === 3) good.forEach(m => { face(m, "wide", "oh"); tween(m, { h: 0, lx: Math.sign(bad.x - m.x) * 5 }, 150); });
          if (b === 5) good.forEach(m => { const q = books[m.i]; q.on = null; toss(q, q.x, m.y - 10 * s, 20 * s, 350, 80); pose(m, "hear"); face(m, "shut", "sad"); tween(m, { r: Math.sign(m.x - bad.x) * 8 }, 250); });
          await wait(330);
        }
        tween(bad, { h: 0, sy: 1 }, 200); face(bad, "open", "smile"); await wait(500); await say(bad, "Encore?", 1200); good.forEach(m => face(m, "wide", "oh")); say(good[0], "No!", 900); await say(good[1], "No!", 900);
      },

      // Grab the lights, get wrapped up, get spun loose.
      async tangledInLights() {
        const m = pick(M), pals = M.filter(x => x !== m), h = home(m.i); pals.forEach(x => { face(x, "open", "smile"); pose(x, "belly"); });
        await toStrand(m, m.x); await swing(m, 24, 2, 700); flicker(1); face(m, "wide", "oh"); m.pv = 239; m.sw = 0; pose(m, "out");
        const wrap = prop("wrap", 0, 0, 1, 6); attach(wrap, m, 100, 160); m.z = 5; await hop(m, h.x, h.y, 10 * s, 520); burst(h.x, h.y - 10 * s, 7); pose(m, "down"); face(m, "wide", "sad"); await say(m, "Um… help?", 1000);
        const bulbs = [...wrap.el.querySelectorAll("circle")], twinkle = run(9000, (e, p) => bulbs.forEach((b, i) => b.setAttribute("opacity", (Math.floor(p * 45) + i) % 3 ? 1 : .3)));
        await run(1400, p => { m.r = Math.sin(p * 40) * 9; m.y = h.y - Math.abs(Math.sin(p * 20)) * 22 * s; }); m.y = h.y; m.r = 0;
        const [l, r] = pals.sort((a, b) => a.x - b.x); [l, r].forEach(x => { x.z = 6; }); await all([walk(l, h.x - 135 * s, h.y, 260), walk(r, h.x + 135 * s, h.y, 260)]); pose(l, "down", "out"); pose(r, "out", "down"); await say(l, "Ready? Pull!", 800);
        face(m, "wide", "open"); tween(l, { x: l.x - 150 * s }, 1300, linear); tween(r, { x: r.x + 150 * s }, 1300, linear); l.gait = r.gait = 1;
        await run(1500, p => { m.sx = Math.cos(p * 38); wrap.o = 1 - p; wrap.k = 1 + p * 1.6; }); l.gait = r.gait = 0; m.sx = 1; drop(wrap); twinkle.done = true; flicker(0);
        await run(1500, p => { m.r = Math.sin(p * 18) * 13 * (1 - p); m.h = Math.cos(p * 25) * 15 * (1 - p); m.lx = Math.sin(p * 40) * 5; m.ly = Math.cos(p * 40) * 4; }); say(m, "Dizzy…", 1000); [l, r].forEach(x => { face(x, "happy", "open"); pose(x, "belly"); }); await wait(1100); await allHome();
      },

      async mistletoe() {
        const [sweet, shy] = shuffle([[A, B], [B, C]])[0], [lover, runner] = shuffle([sweet, shy]), third = M.find(m => m !== lover && m !== runner), mid = (lover.x + runner.x) / 2, y = lover.y, side = Math.sign(runner.x - lover.x);
        const q = prop("mistletoe", mid, -60 * s, 1, 6); await tween(q, { y: y - 285 * s }, 1300, outEase); run(9000, p => { q.r = Math.sin(p * 36) * 7; });
        [lover, runner].forEach(m => { m.ly = -4; m.lx = Math.sign(mid - m.x) * 3; face(m, "wide", "oh"); pose(m, "belly"); }); await wait(900); lover.ly = runner.ly = 0; lover.lx = side * 5; runner.lx = -side * 5; await wait(600);
        face(lover, "shut", "oh"); pose(lover, "hug"); tween(lover, { r: side * 13 }, 700); heart(lover); await wait(800); face(runner, "wide", "sad"); await say(runner, "Eek!", 500);
        const far = side > 0 ? innerWidth - 80 * s : 80 * s; runner.z = 4; walk(runner, far, y, 620); await wait(700); heart(lover); await wait(600);
        // The third one was hoping for this.
        third.z = 4; face(third, "happy", "smile"); await walk(third, lover.x + side * 118 * s, y, 330); face(third, "shut", "oh"); pose(third, "hug"); await tween(third, { r: -side * 13 }, 300);
        const x = (lover.x + third.x) / 2; const smack = words("Mwah!", x, y - 190 * s); smack.k = .3; tween(smack, { k: 1 }, 160); for (let i = 0; i < 6; i++) { heart(null, x, y - 170 * s); await wait(170); } drop(smack);
        [lover, third].forEach(m => { face(m, "happy", "open"); pose(m, "speak"); tween(m, { r: 0 }, 250); }); await wait(900); tween(q, { y: -80 * s }, 700); await allHome(360);
      },

      async trimTheTree() {
        const h = home(1), y = h.y, x = h.x - Math.min(560 * s, innerWidth / 2 - 150 * s), tall = 250, tree = prop("tree", x, y - tall / 2 * s, 1, 2); tree.k = .1; await tween(tree, { k: 1 }, 350); const bits = [];
        const stand = [x + 150 * s, x + 270 * s, x + 390 * s]; M.forEach(m => face(m, "happy", "smile")); await all(M.map((m, i) => walk(m, stand[i], y, 420)));
        const spots = [[-45, 205], [30, 195], [-20, 150], [38, 142], [-8, 100], [20, 92], [2, 215]];
        for (let i = 0; i < spots.length; i++) { const m = M[i % 3], p = pt(m, 20, 40), b = prop(["red", "gold", "blue"][i % 3], p.x, p.y, .6, 3); b.at = spots[i]; bits.push(b); pose(m, "up", "belly", 120); toss(b, x + spots[i][0] * s, y - (250 - spots[i][1]) * s, 70 * s, 480).then(() => pose(m, "belly")); await wait(330); }
        await wait(300); const star = prop("star", 0, 0, 1.7, 5); attach(star, A, 26, 20); pose(A, "up"); A.z = 5; await hop(A, x + 45 * s, y - 175 * s, 50 * s, 620); star.on = null; star.at = [0, -4]; await tween(star, { x, y: y - 254 * s, r: 0 }, 220); bits.push(star); await hop(A, stand[0], y, 40 * s, 520);
        M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); }); await say(B, "Perfect!", 1100);
        const lean = a => { const t = a * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), put = (q, dx, up) => { q.x = x + (dx * c + up * n) * s; q.y = y - (up * c - dx * n) * s; }; put(tree, 0, tall / 2); tree.r = a; bits.forEach(b => { put(b, b.at[0], tall - b.at[1]); b.r = a; }); };
        await run(1100, p => lean(Math.sin(p * 16) * 5 * p)); M.forEach(m => { face(m, "wide", "oh"); pose(m, "hear"); }); say(C, "Timber!", 900);
        M.forEach((m, i) => { hop(m, stand[i] + 150 * s, y, 40 * s, 550); }); await run(700, p => lean(84 * p * p)); bits.forEach(b => { b.o = 1; toss(b, b.x + rnd(-60, 160) * s, y - 14 * s, rnd(40, 110) * s, 650, 400); }); burst(x + 150 * s, y - 40 * s, 14, "leaf", .8); await wait(900);
        M.forEach(m => { pose(m, REST[m.who].arms); face(m, "open", "smile"); }); await wait(1300); all([tree, ...bits].map(q => tween(q, { o: 0 }, 400))); await wait(420); await allHome(380);
      },

      // A cat from Hidden Cats strolls through and finds a tail.
      async catVisit() {
        const right = Math.random() < .5 ? 1 : -1, W = innerWidth, y = home(1).y, tailed = B, el = document.createElement("div"); el.className = "ap"; el.innerHTML = window.catSVG(Math.floor(rnd(0, 5))).replace("<svg", '<svg width="150" height="157"');
        const cat = addProp(el, right > 0 ? -90 * s : W + 90 * s, y - 72 * s, 1, 4), paw = el.querySelector(right > 0 ? ".paw" : ".paw2"), fast = W / 4.6;
        const stroll = (x, speed) => { const x0 = cat.x, ms = Math.abs(x - x0) / speed * 1000; return run(ms, (e, p) => { cat.x = x0 + (x - x0) * p; const w = p * ms / 130; cat.y = y - 72 * s - Math.abs(Math.sin(w)) * 9 * s; cat.r = Math.sin(w) * 4; }); };
        const watch = run(14000, () => M.forEach(m => { m.lx = Math.max(-5, Math.min(5, (cat.x - m.x) / 40)); m.ly = 3; }));
        M.forEach(m => { face(m, "open", "smile"); pose(m, "belly"); }); await wait(400); await stroll(tailed.x + 95 * s - (right < 0 ? 0 : 10 * s) + (right < 0 ? 15 * s : 0), fast); cat.r = 0; cat.y = y - 72 * s; await say(cat, "Meow?", 700);
        for (let i = 0; i < 3; i++) { await run(420, p => { const a = Math.sin(p * Math.PI); paw.style.transform = `translate(${-7 * a}px,${-9 * a}px)`; tailed.tail = 1 + Math.sin(p * 12) * .25; cat.r = -5 * a; }); }
        paw.style.transform = ""; tailed.tail = 1; face(tailed, "wide", "open"); pose(tailed, "up"); say(tailed, "Yikes!", 700); tailed.z = 5; await hop(tailed, tailed.x, y, 120 * s, 700); [A, C].forEach(m => { face(m, "happy", "open"); pose(m, "belly"); });
        heart(null, cat.x, cat.y - 80 * s); await wait(600); await stroll(right > 0 ? W + 100 * s : -100 * s, fast * 1.15); watch.done = true; drop(cat);
        M.forEach(m => { m.lx = m.ly = 0; }); face(tailed, "open", "sad"); pose(tailed, "hip"); await wait(700);
      },

      async cookiesAndMilk() {
        const h = home(1), y = h.y, x = h.x + Math.min(480 * s, innerWidth / 2 - 130 * s), table = prop("snack", x, y - 70 * s, 1, 3); table.o = 0; await tween(table, { o: 1 }, 350);
        const cookies = [-52, -30, -8].map(dx => prop("cookie", x + dx * s, y - 88 * s, 1, 4)); M.forEach(m => { face(m, "wide", "smile"); pose(m, "belly"); m.lx = 5; }); await say(B, "Ooh…", 800);
        await all(M.map((m, i) => walk(m, x - (390 - i * 125) * s, y, 130))); // tiptoe
        for (const d of [-5, 5, -5]) { M.forEach(m => { m.lx = d; }); await wait(380); }
        await all(M.map(async (m, i) => { const q = cookies[i]; await wait(i * 180); pose(m, "belly", "out"); const p = pt(m, 100, 126); m.z = 5; q.z = 6; await toss(q, p.x, p.y, 70 * s, 420); pose(m, "speak"); for (let b = 0; b < 5; b++) { face(m, "happy", b % 2 ? "open" : "smile"); q.k = Math.max(.05, q.k - .2); burst(p.x, p.y, 2, "crumb", 1); await wait(230); } drop(q); }));
        table.el.querySelector("[data-milk]").setAttribute("opacity", 0); M.forEach(m => { pose(m, "hip"); face(m, "happy", "smile"); }); await say(C, "Burp!", 900);
        const boots = words("Ho ho… hey!", Math.min(x + 170 * s, innerWidth - 190 * s), y - 250 * s, "", 7); M.forEach(m => { face(m, "wide", "oh"); m.lx = 5; pose(m, "up"); }); await wait(900); drop(boots);
        M.forEach(m => { m.lx = 0; }); tween(table, { o: 0 }, 400); await allHome(620); M.forEach(m => { const r = REST[m.who]; pose(m, r.arms, r.arms, 120); face(m, r.eye, r.mouth); }); await wait(500); await say(B, "Wasn't us.", 1300);
      },

      async tugOfWar() {
        const h = home(1), y = h.y, half = 235 * s; face(B, "open", "smile");
        await all([walk(A, h.x - half, y), walk(C, h.x + half, y), hop(B, h.x, y, 40 * s, 400)]); B.z = 1;
        const rope = prop("rope", h.x, y - 70 * s, 1.15, 4); pose(A, "belly", "out"); pose(C, "out", "belly"); pose(B, "up", "down"); A.r = -10; C.r = 10; [A, C].forEach(m => face(m, "shut", "sad"));
        await run(4600, p => { const d = (Math.sin(p * 13) * 45 + Math.sin(p * 70) * 4) * s; A.x = h.x - half + d; C.x = h.x + half + d; rope.x = h.x + d; B.lx = d / s / 12; });
        const win = pick([A, C]), lose = win === A ? C : A, d = win === A ? -1 : 1; face(win, "wide", "oh"); face(lose, "wide", "oh"); pose(lose, "out"); lose.z = 5;
        await all([tween(rope, { x: rope.x + d * 260 * s, o: 0 }, 500), tween(win, { x: win.x + d * 120 * s, r: d * 85 }, 450, fallEase), hop(lose, h.x, y, 70 * s, 520, { r: 0 }), tween(B, { x: h.x - d * 190 * s }, 300)]);
        burst(win.x, y - 15 * s, 8); face(win, "happy", "open"); face(lose, "happy", "open"); pose(win, "belly"); await wait(1200); await tween(win, { r: 0 }, 350); await allHome();
      }
    };
    // Stay-in-place antics, for a device that is set to reduce motion.
    const CALM = ["danceParty", "mexicanWave", "napTime", "juggling", "mixedUpPoses", "groupPhoto", "cheerSomeone", "carolSinging"];
    const names = Object.keys(ANTICS).filter(n => !calm || CALM.includes(n));

    /* ---------- played when something happens on the board, not at random ---------- */
    const EVENTS = {
      async welcome(list) {
        confetti(24); await holdSign(list.slice(0, 5).map(e => `Welcome, ${e.name}!`).concat(list.length > 5 ? ["Welcome, everyone!"] : []), list.length > 1 ? 2300 : 3800);
      },
      async newScore([e]) {
        confetti(50); await holdSign([`${e.name} finished ${e.game}!`].concat(e.points > 0 ? [`+${e.points} points!`] : []), 2600);
      }
    };

    /* ---------- schedule ---------- */
    function next(name, about) {
      if (stopped) return;
      if (playing || !layer.classList.contains("on")) { clearTimeout(timer); timer = setTimeout(next, 10000); return; } // busy, or the page was in the background
      if (!name) { if (!bag.length) { const prev = next.last; bag = shuffle(names); if (bag[bag.length - 1] === prev) bag.unshift(bag.pop()); } name = bag.pop(); }
      next.last = name; clearTimeout(timer); clearTimeout(blinkTimer);
      settle(); playing = true; began = clock; layer.dataset.antic = name; const id = next.id = (next.id || 0) + 1;
      timer = setTimeout(next, rnd(...GAP)); // measured start to start
      M.forEach(m => tween(m, { tail: 1 }, 250));
      (EVENTS[name] || ANTICS[name])(about).then(relax).catch(e => console.error("Monkey antic", name, e)).then(() => { if (id === next.id && playing) finish(); });
    }
    // Ease back into the see, hear and speak poses.
    async function relax() {
      await wait(200); M.forEach(m => { const r = REST[m.who]; m.pv === 239 || (m.pv = 239); face(m, r.eye, r.mouth); });
      await all(M.map(m => tween(m, { ...home(m.i), r: 0, k: 1, sx: 1, sy: 1, sw: 0, h: 0, lx: 0, ly: 0, tail: 0, hook: 0, L: ARMS[REST[m.who].arms], R: mirror(ARMS[REST[m.who].arms]) }, 350)));
    }
    function finish() { playing = false; next.id++; if (!wearer) wearer = hatTo; delete layer.dataset.antic; settle(); blink(); if (news.length) setTimeout(headline, 1200); }

    // New players and new scores. The first look at the board only sets the starting point.
    let news = [], known = {};
    function update(source, players, games) {
      const before = known[source], now = known[source] = {};
      for (const p of players) {
        const key = p.name.toLowerCase(), old = before && before[key], done = now[key] = {};
        if (before && !old) news.push({ type: "welcome", name: p.name });
        for (const g of games) { if (!p.games || p.games[g.id] == null) continue; done[g.id] = true; if (before && !(old && old[g.id])) news.push({ type: "newScore", name: p.name, game: g.name, points: p.games[g.id] }); }
      }
      if (news.length > 12) news = news.slice(-12);
      if (news.length) headline();
    }
    function headline() {
      if (playing || stopped || !news.length || !layer.classList.contains("on")) return;
      const type = news.some(n => n.type === "welcome") ? "welcome" : "newScore", batch = type === "welcome" ? news.filter(n => n.type === type) : [news.find(n => n.type === type)];
      news = news.filter(n => !batch.includes(n)); next(type, batch);
    }
    function blink() {
      clearTimeout(blinkTimer);
      blinkTimer = setTimeout(() => { if (playing || stopped) return; const m = pick([A, B]); face(m, "shut"); setTimeout(() => { if (!playing && !stopped) face(m, "open"); }, 140); blink(); }, rnd(2500, 6000));
    }
    const onResize = () => { garland(lights); if (!playing) settle(); }, onScroll = () => { if (!playing) settle(); };

    function begin() {
      if (stopped) return;
      garland(lights); settle(); img.style.visibility = "hidden"; layer.classList.add("on"); blink(); timer = setTimeout(next, FIRST); headline();
      addEventListener("resize", onResize); addEventListener("scroll", onScroll, { passive: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!playing && !stopped) settle(); });
    }
    if (img.complete && img.naturalWidth) begin(); else { img.addEventListener("load", begin); img.addEventListener("error", begin); }

    function stop() {
      stopped = true; clearTimeout(timer); clearTimeout(blinkTimer); cancelAnimationFrame(raf); anims = []; layer.remove(); lights.innerHTML = ""; flicker(0);
      removeEventListener("resize", onResize); removeEventListener("scroll", onScroll);
    }
    return { stop, update, play: next, names };
  }
  window.ANTICS = { start };
})();
