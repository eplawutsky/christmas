/* Monkey antics for the TV leaderboard (#board).
   One random antic starts every about 30 seconds. Every antic plays once before any repeats.
   New players and new scores on the board get their own celebration as they arrive (EVENTS, near the end).
   Tap or click a monkey to start the next antic right away.

   To add an antic: write an async function in ANTICS below. Move things with walk, hop, pose, tween and wait.
   There is no need to tidy up at the end, because settle() puts the monkeys, props and scoreboard back.
   The one thing that carries over is who is wearing the hat. */
(function () {
  const GAP = [27000, 33000], FIRST = 8000, LIMIT = 45000;

  /* ---------- drawing ---------- */
  const INK = "#4a2a10", FUR = "#c98b3e", SKIN = "#f6d9a8", RED = "#7c1d2e", WOOL = "#fbf7f2";
  const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  const stripe = (id, size, w, h, turn) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><rect width="${size}" height="${size}" fill="${WOOL}"/><rect width="${w}" height="${h}" fill="${RED}"/></pattern>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute"><defs>${stripe("mkThin", 12, 5, 12, -25)}${stripe("mkChunk", 30, 30, 13, 15)}${stripe("mkGreen", 14, 6, 14, -25).replace(RED, "#1f7556")}${stripe("mkHat", 12, 12, 6, -8)}</defs></svg>`;
  const lines = (n, x, gap, f) => Array.from({ length: n }, (_, i) => f(x + i * gap)).join("");
  const HAT = `<path d="M47 66 Q46 14 100 12 Q154 14 153 66 Z" fill="url(#mkHat)" ${O}/><rect x="43" y="56" width="114" height="20" rx="10" fill="${RED}" ${O}/>${lines(15, 52, 7, x => `<path d="M${x} 59v14" stroke="#5e1422" stroke-width="2"/>`)}<circle cx="100" cy="10" r="14" fill="${WOOL}" ${O}/>`;
  const collar = fill => `<path d="M50 136 Q100 166 150 136 L153 154 Q100 186 47 154 Z" fill="url(#${fill})" ${O}/>`;
  const SCARF = {
    hear: collar("mkThin") + `<path d="M58 150 L44 214 L68 218 L80 156 Z" fill="url(#mkThin)" ${O}/>` + lines(5, 46, 5, x => `<path d="M${x} 216l1 10" stroke="${RED}" stroke-width="3" stroke-linecap="round"/>`),
    speak: "",
    see: collar("mkChunk") + `<path d="M126 152 L136 226 L164 222 L150 146 Z" fill="url(#mkChunk)" ${O}/>`,
    evil: collar("mkGreen") + `<path d="M58 150 L44 214 L68 218 L80 156 Z" fill="url(#mkGreen)" ${O}/>`,
    cousin: ""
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
    cloth: [70, 56, `<path d="M6 10Q34 0 64 8Q58 28 66 48Q36 56 8 48Q14 28 6 10Z" fill="#a9dbeb" ${O}/><path d="M18 20q16 6 34 0M18 34q16 6 34 0" stroke="#fff" stroke-width="3" fill="none"/>`],
    grill: [190, 170, `<path d="M50 90L22 164M140 90L168 164M95 100V160" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M14 44H176Q170 108 95 108Q20 108 14 44Z" fill="#33363c" ${O}/><path d="M52 74q8 -12 0 -20M95 82q8 -14 0 -26M138 74q8 -12 0 -20" stroke="#ff8a2b" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="6" y="34" width="178" height="12" rx="6" fill="#9aa4aa" ${O}/>`],
    sausage: [66, 28, `<path d="M8 10Q33 26 58 10" stroke="${INK}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M8 10Q33 26 58 10" stroke="#b5532c" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M20 11l5 9M32 13l3 9M44 11l2 8" stroke="#6e2a12" stroke-width="3" stroke-linecap="round"/>`],
    shrimp: [58, 54, `<path d="M44 12Q14 2 10 26Q10 46 34 44" stroke="${INK}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M44 12Q14 2 10 26Q10 46 34 44" stroke="#ff9473" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M26 4l4 12M8 18l13 5M8 36l13-5" stroke="#e0603c" stroke-width="3" stroke-linecap="round"/><path d="M36 44l16-9-3 9 5 8z" fill="#e0603c" ${O}/><circle cx="42" cy="10" r="2.6" fill="${INK}"/>`],
    smoke: [60, 60, `<circle cx="30" cy="30" r="24" fill="#d9e2e4"/>`],
    spark: [12, 12, `<circle cx="6" cy="6" r="5" fill="#ffb13b"/>`],
    flame: [120, 130, `<path d="M60 4Q74 34 92 48Q116 78 98 106Q84 128 60 128Q34 128 20 106Q6 78 30 52Q34 66 42 68Q40 34 60 4Z" fill="#ff6a21" ${O}/><path d="M60 58Q84 84 78 106Q72 122 60 122Q46 122 42 106Q38 88 60 58Z" fill="#ffd23f"/>`],
    toque: [130, 100, `<path d="M30 92V56Q2 50 12 26Q24 8 44 18Q62 -4 86 18Q112 8 120 30Q126 52 100 56V92Z" fill="#fff" ${O}/><path d="M30 76H100" stroke="#c9d3d6" stroke-width="4"/>`],
    tongs: [40, 110, `<path d="M20 104Q2 60 10 8M20 104Q38 60 30 8" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M20 104Q2 60 10 8M20 104Q38 60 30 8" stroke="#cfd8dc" stroke-width="5" fill="none" stroke-linecap="round"/>`],
    cart: [210, 156, `<path d="M20 32V130M190 32V130" stroke="#f2b84b" stroke-width="9"/><path d="M190 34q18 0 16 -20" stroke="#f2b84b" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="8" y="30" width="190" height="14" rx="5" fill="#a5713a" ${O}/><rect x="8" y="104" width="190" height="14" rx="5" fill="#a5713a" ${O}/><path d="M52 104V72q0 -6 5 -10V50h12v12q5 4 5 10v32Z" fill="#2e8b57" ${O}/><path d="M96 104V76h40v28Z" fill="#c8102e" ${O}/><g fill="#33363c" ${O}><circle cx="36" cy="138" r="14"/><circle cx="172" cy="138" r="14"/></g>`],
    mug: [50, 50, `<path d="M34 18q14 -2 12 12t-14 10" stroke="${INK}" stroke-width="9" fill="none"/><path d="M34 18q14 -2 12 12t-14 10" stroke="#fff" stroke-width="3" fill="none"/><path d="M4 12H36V40Q36 47 28 47H12Q4 47 4 40Z" fill="#b3122e" ${O}/><path d="M2 13Q6 1 14 7Q20 -1 27 6Q36 2 38 13Q20 20 2 13Z" fill="#fff7e2" ${O}/>`],
    blush: [100, 30, `<ellipse cx="22" cy="15" rx="16" ry="10" fill="#ff5a5a" opacity=".8"/><ellipse cx="78" cy="15" rx="16" ry="10" fill="#ff5a5a" opacity=".8"/><circle cx="50" cy="10" r="8" fill="#ff5a5a" opacity=".8"/>`],
    fog: [160, 110, `<ellipse cx="80" cy="55" rx="76" ry="50" fill="#eef8fb" opacity=".45"/><ellipse cx="80" cy="55" rx="56" ry="36" fill="#fff" opacity=".6"/>`],
    suitcase: [90, 72, `<path d="M32 16V6H58V16" fill="none" stroke="${INK}" stroke-width="7"/><rect x="4" y="16" width="82" height="52" rx="8" fill="#a5713a" ${O}/><path d="M22 16V68M68 16V68" stroke="#6b431c" stroke-width="6"/>`],
    cloud: [340, 260, `<g fill="#e6ddd0" stroke="${INK}" stroke-width="4"><circle cx="70" cy="150" r="58"/><circle cx="120" cy="75" r="60"/><circle cx="215" cy="70" r="62"/><circle cx="272" cy="145" r="60"/><circle cx="215" cy="195" r="58"/><circle cx="125" cy="200" r="54"/></g><circle cx="170" cy="135" r="92" fill="#e6ddd0"/><path d="M110 120q30 -34 62 -6t56 -8M100 165q36 26 70 0t68 6" stroke="#a3947e" stroke-width="6" fill="none" stroke-linecap="round"/>`],
    bed: [470, 200, `<path d="M20 20V190M450 60V190" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M20 20V190M450 60V190" stroke="#a5713a" stroke-width="13" stroke-linecap="round"/><rect x="18" y="26" width="26" height="110" rx="10" fill="#a5713a" ${O}/><rect x="24" y="100" width="424" height="54" rx="14" fill="#fff" ${O}/><path d="M110 98H448V146Q420 164 392 148Q364 164 336 148Q308 164 280 148Q252 164 224 148Q196 164 168 148Q140 164 110 146Z" fill="#b3122e" ${O}/><path d="M112 114H446" stroke="#f2b84b" stroke-width="6"/><rect x="40" y="80" width="78" height="30" rx="14" fill="#eaf6fa" ${O}/>`],
    phone: [110, 80, `<path d="M20 74L30 36H80L90 74Z" fill="#c8102e" ${O}/><circle cx="55" cy="54" r="12" fill="#fff" ${O}/><path d="M8 30Q10 6 55 6Q100 6 102 30L82 34Q80 22 55 22Q30 22 28 34Z" fill="#c8102e" ${O}/>`],
    bandage: [120, 34, `<path d="M8 20Q60 -8 112 20L108 32Q60 6 12 32Z" fill="#fff" ${O}/><path d="M80 7v12M74 13h12" stroke="#d6223f" stroke-width="5"/>`],
    button: [120, 72, `<path d="M30 36Q30 8 60 8Q90 8 90 36Z" fill="#ff2d3f" ${O}/><rect x="8" y="34" width="104" height="34" rx="8" fill="#5d6b65" ${O}/><path d="M42 20q6 -6 14 -6" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`],
    hammer: [110, 150, `<rect x="48" y="44" width="15" height="102" rx="7" fill="#d9783f" ${O}/><path d="M18 14H74Q96 14 100 32Q84 28 76 46H18Z" fill="#8d9aa5" ${O}/>`],
    drill: [170, 120, `<path d="M48 52H76L84 108Q68 116 50 108Z" fill="#2c3a44" ${O}/><path d="M22 16H100Q112 18 112 34Q112 52 100 54H22Q12 36 22 16Z" fill="#f2b84b" ${O}/><path d="M112 24L130 29V41L112 46Z" fill="#5d6a75" ${O}/><path d="M130 35H166" stroke="${INK}" stroke-width="9"/><path d="M130 35H166" stroke="#c9d2d9" stroke-width="4"/><path d="M34 26H84" stroke="#fff" stroke-width="5" opacity=".6"/><rect x="42" y="102" width="50" height="16" rx="5" fill="#d6223f" ${O}/>`],
    wrench: [70, 170, `<path d="M27 64V150Q28 164 36 164Q44 164 44 150V64Q62 54 60 32Q58 16 48 8V34H24V8Q12 16 11 32Q10 54 27 64Z" fill="#aeb9c2" ${O}/>`],
    toolbox: [200, 130, `<path d="M66 44Q66 12 100 12Q134 12 134 44" stroke="${INK}" stroke-width="15" fill="none"/><path d="M66 44Q66 12 100 12Q134 12 134 44" stroke="#5d6a75" stroke-width="9" fill="none"/><rect x="8" y="44" width="184" height="82" rx="10" fill="#c4152b" ${O}/><path d="M8 76H192" stroke="${INK}" stroke-width="3"/><rect x="84" y="64" width="32" height="26" rx="5" fill="#f2b84b" ${O}/>`],
    screw: [50, 50, `<circle cx="25" cy="25" r="21" fill="#b8c3cb" ${O}/><path d="M25 11V39M11 25H39" stroke="#3b4750" stroke-width="7" stroke-linecap="round"/>`],
    shard: [44, 50, `<path d="M8 6L40 16 22 46Z" fill="#dff1fa" fill-opacity=".85" stroke="#8fb4c8" stroke-width="2.5" stroke-linejoin="round"/>`],
    net: [230, 250, `<path d="M8 244L88 128" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M8 244L88 128" stroke="#d9783f" stroke-width="9" stroke-linecap="round"/><path d="M74 118Q92 10 156 8Q224 14 214 112Z" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-width="3"/><path d="M96 112Q104 40 134 10M126 112Q134 40 156 8M158 112Q168 50 176 12M190 112Q196 60 198 32M84 84H214M92 58H210M108 34H198" stroke="#fff" stroke-width="2.5" opacity=".85" fill="none"/><ellipse cx="144" cy="116" rx="72" ry="15" fill="none" stroke="${INK}" stroke-width="10"/><ellipse cx="144" cy="116" rx="72" ry="15" fill="none" stroke="#e84f8a" stroke-width="5"/>`],
    brush: [60, 150, `<rect x="24" y="62" width="12" height="86" rx="6" fill="#d9783f" ${O}/><path d="M18 40H42V66H18Z" fill="#c9cfd4" ${O}/><path d="M18 42Q12 20 30 4Q48 20 42 42Z" fill="#d6223f" ${O}/>`],
    granny: [220, 400, `<g fill="#b9b3ac" ${O}><path d="M78 340h26v42H70q0 -12 8 -16zM118 340h26v26q10 4 10 16h-36z"/><circle cx="62" cy="146" r="16"/><circle cx="158" cy="146" r="16"/><circle cx="110" cy="78" r="26"/><circle cx="110" cy="140" r="52"/></g><path d="M66 196Q110 176 154 196L176 346Q110 362 44 346Z" fill="#7b4fa3" ${O}/><path d="M110 200V352" stroke="${INK}" stroke-width="3"/><g fill="#ffd9ec"><circle cx="122" cy="236" r="6"/><circle cx="122" cy="272" r="6"/><circle cx="122" cy="308" r="6"/></g><path d="M66 190Q110 216 154 190L148 212Q110 232 72 212Z" fill="#ef7fb0" ${O}/><path d="M72 212Q36 240 24 284M150 212Q186 232 178 270" stroke="${INK}" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M72 212Q36 240 24 284M150 212Q186 232 178 270" stroke="#7b4fa3" stroke-width="21" fill="none" stroke-linecap="round"/><circle cx="22" cy="290" r="13" fill="${SKIN}" ${O}/><path d="M162 304Q178 256 196 304" stroke="${INK}" stroke-width="5" fill="none"/><rect x="150" y="302" width="58" height="42" rx="9" fill="#2f8f83" ${O}/><circle cx="179" cy="316" r="5" fill="#f2b84b"/><circle cx="178" cy="276" r="13" fill="${SKIN}" ${O}/><path d="M110 112Q150 98 150 138Q148 180 110 182Q72 180 70 138Q70 98 110 112Z" fill="${SKIN}"/><g fill="#fff" fill-opacity=".55" stroke="#7c1d2e" stroke-width="4"><circle cx="91" cy="136" r="15"/><circle cx="129" cy="136" r="15"/><path d="M106 136h8" fill="none"/></g><circle cx="89" cy="138" r="5" fill="${INK}"/><circle cx="127" cy="138" r="5" fill="${INK}"/><path d="M96 164Q110 172 124 164" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`],
    ring: [190, 76, `<path d="M95 6A88 32 0 1 0 95.1 6ZM95 24A48 13 0 1 1 94.9 24Z" fill="#fff" fill-rule="evenodd" ${O}/><path d="M95 58q-22 0 -36 -5l-26 12q26 9 62 9zM131 53l26 12q26 -10 25 -28h-40q0 10 -11 16z" fill="#e8475f"/>`],
    fin: [100, 90, `<path d="M8 88Q30 20 92 4Q70 44 84 88Z" fill="#7d93a0" ${O}/><path d="M34 76q8 -28 26 -44" stroke="#fff" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>`],
    drop: [16, 20, `<path d="M8 1Q15 11 13 15Q8 21 3 15Q1 11 8 1Z" fill="#7cc7ea"/>`],
    shark: [240, 330, `<path d="M30 328Q14 150 66 70Q96 20 120 6Q144 20 174 70Q226 150 210 328Z" fill="#7d93a0" ${O}/><path d="M58 328Q56 250 120 250Q184 250 182 328Z" fill="#eef4f6"/><path d="M58 158Q66 84 120 78Q174 84 182 158Q170 236 120 238Q70 236 58 158Z" fill="#7c1d2e" ${O}/><path d="M64 128l14 26 12-38 14 30 16-36 16 36 14-30 12 38 14-26Q160 82 120 80Q80 82 64 128zM66 190l16-20 12 32 14-26 12 32 12-32 14 26 12-32 16 20Q160 234 120 236Q80 234 66 190z" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="82" cy="60" r="8" fill="${INK}"/><circle cx="158" cy="60" r="8" fill="${INK}"/>`],
    sharkhat: [250, 280, `<path d="M40 278Q26 150 78 108Q124 74 170 108Q224 150 210 278Z" fill="#7d93a0" ${O}/><path d="M66 278Q66 188 125 188Q184 188 184 278Z" fill="#eef4f6"/><circle cx="94" cy="150" r="9" fill="${INK}"/><circle cx="156" cy="150" r="9" fill="${INK}"/><circle cx="97" cy="147" r="3" fill="#fff"/><circle cx="159" cy="147" r="3" fill="#fff"/><path d="M80 196Q125 236 170 196Q125 216 80 196Z" fill="#7c1d2e" ${O}/><path d="M92 204l6 11 7-7 7 11 8-9 8 9 8-10 8 9 7-12" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><g transform="translate(52 2) scale(1.02)"><path d="M20 86Q20 22 72 8Q112 4 134 62Q108 46 112 86Z" fill="#c8102e" ${O}/><rect x="8" y="80" width="118" height="26" rx="13" fill="#fff" ${O}/><circle cx="134" cy="66" r="14" fill="#fff" ${O}/></g>`],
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
    across: [70, 200, 150, 150, 15, 13, 0], hug: [10, 160, -30, 170, 14, 13, 0], hip: [16, 176, 48, 196, 13, 13, 0], lap: [30, 190, 88, 216, 17, 13, -10]
  };
  const mirror = a => [200 - a[0], a[1], 200 - a[2], a[3], a[4], a[5], -a[6]];
  const REST = {
    hear: { arms: "hear", eye: "open", mouth: "smile" },
    speak: { arms: "speak", eye: "open", mouth: "smile" },
    see: { arms: "see", eye: "shut", mouth: "open" }
  };

  const STILL = { r: 0, k: 1, sx: 1, sy: 1, sw: 0, pv: 239, h: 0, lx: 0, ly: 0, tail: 0, hook: 0, gait: 0, pace: 1, ph: 0, z: 2, busy: false };
  /* ---------- the family cats ---------- */
  // Two real cats, drawn from a photo. To swap who is who, swap the two names here.
  const CATS = { patches: "Ruby", stripes: "Coal" };
  const TABBY = "#8d7152", BAND = "#2c2119", GINGER = "#e08a45", CREAM = "#fdf6ea";
  const catHead = (kind, asleep) => `<g stroke-linejoin="round" stroke-linecap="round"><path d="M-33 -12L-37 -50L-12 -33ZM33 -12L37 -50L12 -33Z" fill="${BAND}" ${O}/><path d="M-30 -20L-32 -40L-19 -30ZM30 -20L32 -40L19 -30Z" fill="#d9a58c"/><ellipse rx="38" ry="33" fill="${TABBY}" ${O}/>
    ${kind === "patches" ? `<path d="M3 -32Q26 -32 34 -12Q36 0 30 6Q12 8 4 -2Q-1 -16 3 -32Z" fill="${GINGER}"/>` : ""}<g stroke="${BAND}" stroke-width="5" fill="none"><path d="M-13 -29L-10 -16M0 -31V-15${kind === "patches" ? "" : "M13 -29L10 -16"}M-36 -2L-24 0M-34 10L-23 8M36 -2L25 0M34 10L23 8"/></g>
    <path d="M-20 14Q-10 4 0 7Q10 4 20 14Q18 32 0 32Q-18 32 -20 14Z" fill="${CREAM}"/>${asleep ? `<path d="M-23 -1Q-15 6 -7 -1M7 -1Q15 6 23 -1" stroke="${INK}" stroke-width="4" fill="none"/>` : `<g fill="#cfe07a" stroke="${INK}" stroke-width="2.5"><ellipse cx="-15" cy="-3" rx="8" ry="9"/><ellipse cx="15" cy="-3" rx="8" ry="9"/></g><ellipse cx="-13" cy="-3" rx="3.2" ry="7" fill="${INK}"/><ellipse cx="17" cy="-3" rx="3.2" ry="7" fill="${INK}"/>`}
    <path d="M-5 9H5L0 15Z" fill="#c4705f" stroke="${INK}" stroke-width="2"/><path d="M0 15Q-1 22 -9 20M0 15Q1 22 9 20" stroke="${INK}" stroke-width="2.5" fill="none"/><path d="M-20 14L-46 9M-20 19L-45 22M20 14L46 9M20 19L45 22" stroke="#fff" stroke-width="1.8" opacity=".85"/></g>`;
  // A running cat, facing right. The legs, tail and head are separate parts so it can gallop.
  const catRun = kind => {
    const leg = (x, back) => `<g data-leg transform="translate(${x} 104)"><path d="M0 0V34" stroke="${INK}" stroke-width="23"/><path d="M0 0V34" stroke="${back ? "#74593d" : TABBY}" stroke-width="17"/><path d="M-7 10H7M-7 20H7" stroke="${BAND}" stroke-width="4"/>${kind === "patches" && !back ? `<path d="M0 12V20" stroke="${GINGER}" stroke-width="16" stroke-linecap="butt"/>` : ""}<path d="M0 36h5" stroke="${INK}" stroke-width="21"/><path d="M0 36h5" stroke="${CREAM}" stroke-width="15"/></g>`;
    return `<svg width="230" height="160" viewBox="0 0 230 160" stroke-linecap="round" stroke-linejoin="round" fill="none"><g data-tail transform="translate(42 86)"><path d="M0 0Q-34 -6 -28 -52" stroke="${INK}" stroke-width="21"/><path d="M0 0Q-34 -6 -28 -52" stroke="${TABBY}" stroke-width="15"/><path d="M-17 -11l-9 8M-28 -28l-9 2" stroke="${BAND}" stroke-width="6"/><path d="M-28 -46V-52" stroke="${BAND}" stroke-width="15"/></g>${leg(62, 1)}${leg(142, 1)}
      <path d="M34 92Q34 60 74 60H140Q172 62 172 92Q172 120 140 120H70Q34 120 34 92Z" fill="${TABBY}" ${O}/><path d="M60 63Q54 78 58 92M80 61Q74 78 78 94M100 61Q95 78 98 94M120 61Q115 76 118 92" stroke="${BAND}" stroke-width="7"/>
      ${kind === "patches" ? `<path d="M42 78Q54 70 62 84Q64 104 48 108Q36 100 42 78Z" fill="${GINGER}"/><path d="M72 58H142Q164 60 168 80Q162 102 140 104Q104 96 76 104Q66 82 72 58Z" fill="#c4152b" ${O}/><circle cx="92" cy="92" r="3" fill="#ffd9d9"/><circle cx="110" cy="90" r="3" fill="#ffd9d9"/>` : ""}${leg(78)}${leg(156)}<g data-head transform="translate(178 62)">${catHead(kind)}</g></svg>`;
  };
  // Curled up together on a cushion, the way they were in the photo.
  const catNap = `<svg width="330" height="220" viewBox="0 0 330 220" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M22 176Q10 150 40 148H290Q322 150 310 178Q320 208 288 210H44Q12 208 22 176Z" fill="#e9d6b4" ${O}/><path d="M40 180H292" stroke="#cdb489" stroke-width="4"/>
    <path d="M46 160Q28 92 86 72Q132 62 158 104L160 168H60Z" fill="${TABBY}" ${O}/><path d="M56 140Q52 108 78 104Q86 130 72 160H60Z" fill="${GINGER}"/><path d="M50 128Q50 82 92 70Q134 66 156 100Q150 116 128 114Q100 92 78 104Q62 118 62 146Z" fill="#c4152b" ${O}/>
    <path d="M96 172Q92 118 158 112Q240 104 272 150Q280 172 262 178H116Q98 180 96 172Z" fill="${TABBY}" ${O}/><path d="M120 128Q112 148 118 172M142 118Q132 144 138 172M166 114Q156 140 160 170M190 112Q184 134 186 156" stroke="${BAND}" stroke-width="8"/>
    <path d="M146 106Q152 134 176 150" stroke="${INK}" stroke-width="25"/><path d="M146 106Q152 134 176 150" stroke="${TABBY}" stroke-width="19"/><path d="M151 122Q156 134 164 142" stroke="${GINGER}" stroke-width="19"/><path d="M178 152h6" stroke="${INK}" stroke-width="24"/><path d="M178 152h6" stroke="${CREAM}" stroke-width="18"/>
    <path d="M112 176Q92 190 74 184" stroke="${INK}" stroke-width="25"/><path d="M112 176Q92 190 74 184" stroke="${CREAM}" stroke-width="19"/><path d="M150 182h36" stroke="${INK}" stroke-width="25"/><path d="M150 182h36" stroke="${CREAM}" stroke-width="19"/>
    <g transform="translate(132 66) rotate(4) scale(1.05)">${catHead("patches", true)}</g><g transform="translate(248 146) rotate(28) scale(1.05)">${catHead("stripes", true)}</g></svg>`;

  // Tiny, the monkeys' enormous friend: blue-grey fur, a green jumper and orange earmuffs. The arms and face are separate parts.
  const TINY_FUR = "#6f7fa8", tinySvg = `<svg width="460" height="430" viewBox="0 0 460 430" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M136 330Q120 398 128 412H214V340ZM324 330Q340 398 332 412H246V340Z" fill="${TINY_FUR}" ${O}/><path d="M118 420Q112 392 150 394Q208 392 212 420ZM342 420Q348 392 310 394Q252 392 248 420Z" fill="#c9cfe4" ${O}/>
    <path d="M230 128Q352 132 366 238Q372 340 332 364Q230 392 128 364Q88 340 94 238Q108 132 230 128Z" fill="#3f9a62" ${O}/><path d="M128 364Q230 392 332 364L336 340Q230 368 124 340Z" fill="#2d7849" ${O}/><path d="M104 262Q230 290 356 262" stroke="#fdf6ea" stroke-width="9" stroke-dasharray="2 20"/><path d="M230 296V340M210 307L250 329M250 307L210 329" stroke="#fdf6ea" stroke-width="7"/>
    <g data-al transform="translate(122 186)"><path d="M0 0Q-40 60 -34 150" stroke="${INK}" stroke-width="66"/><path d="M0 0Q-40 60 -34 150" stroke="${TINY_FUR}" stroke-width="59"/><path d="M0 0Q-26 36 -33 80" stroke="#3f9a62" stroke-width="59"/><circle cx="-34" cy="166" r="35" fill="#c9cfe4" ${O}/></g><g data-ar transform="translate(338 186)"><path d="M0 0Q40 60 34 150" stroke="${INK}" stroke-width="66"/><path d="M0 0Q40 60 34 150" stroke="${TINY_FUR}" stroke-width="59"/><path d="M0 0Q26 36 33 80" stroke="#3f9a62" stroke-width="59"/><circle cx="34" cy="166" r="35" fill="#c9cfe4" ${O}/></g>
    <path d="M150 96Q152 20 230 18Q308 20 310 96Q312 172 230 174Q148 172 150 96Z" fill="${TINY_FUR}" ${O}/><path d="M208 22Q222 0 232 18Q246 2 252 24" fill="${TINY_FUR}" ${O}/><path d="M168 92Q172 60 206 66Q230 74 254 66Q288 60 292 92Q306 160 230 164Q154 160 168 92Z" fill="#c9cfe4"/><path d="M146 92Q144 10 230 8Q316 10 314 92" stroke="${INK}" stroke-width="13"/><path d="M146 92Q144 10 230 8Q316 10 314 92" stroke="#f2b84b" stroke-width="7"/><circle cx="146" cy="98" r="25" fill="#e8772e" ${O}/><circle cx="314" cy="98" r="25" fill="#e8772e" ${O}/><g data-f></g></svg>`;
  const tinyFace = (eye, mouth) => `${eye === "shut" ? `<path d="M190 98q11 -12 22 0M248 98q11 -12 22 0" stroke="${INK}" stroke-width="6"/>` : `<circle cx="201" cy="95" r="${eye === "wide" ? 14 : 9}" fill="${eye === "wide" ? "#fff" : INK}" stroke="${INK}" stroke-width="4"/><circle cx="259" cy="95" r="${eye === "wide" ? 14 : 9}" fill="${eye === "wide" ? "#fff" : INK}" stroke="${INK}" stroke-width="4"/>${eye === "wide" ? `<circle cx="201" cy="95" r="6" fill="${INK}"/><circle cx="259" cy="95" r="6" fill="${INK}"/>` : ""}`}<path d="M221 116q4 5 7 0M233 116q4 5 7 0" stroke="${INK}" stroke-width="5"/>${{ smile: `<path d="M196 130Q230 158 264 130" stroke="${INK}" stroke-width="6"/>`, open: `<path d="M194 128H266Q258 160 230 160Q202 160 194 128Z" fill="#7c1d2e" ${O}/>`, oh: `<ellipse cx="230" cy="142" rx="13" ry="14" fill="#7c1d2e" ${O}/>`, sad: `<path d="M202 150Q230 126 258 150" stroke="${INK}" stroke-width="6"/>` }[mouth]}`;

  // Professor Fizzwick, a fox who collects things that aren't hers: purple puffer coat, big round goggles, bobble earflaps and a butterfly net. Drawn facing right.
  const FOX = "#d9652b", foxLeg = x => `<g data-leg transform="translate(${x} 212)"><path d="M0 0V36" stroke="${INK}" stroke-width="25"/><path d="M0 0V36" stroke="#3b3357" stroke-width="18"/><path d="M-13 44Q-14 30 2 30Q24 32 26 46Z" fill="#2f8f83" ${O}/></g>`;
  const foxSvg = `<svg width="260" height="262" viewBox="0 0 260 262" stroke-linecap="round" stroke-linejoin="round" fill="none"><g data-tail transform="translate(76 190)"><path d="M0 0Q-70 14 -74 -42Q-70 -78 -48 -84Q-46 -36 6 -26Z" fill="${FOX}" ${O}/><path d="M-73 -52Q-68 -78 -48 -84Q-48 -66 -42 -54Q-58 -62 -73 -52Z" fill="#fff6e8" ${O}/></g>${foxLeg(104)}${foxLeg(142)}
    <rect x="46" y="112" width="54" height="86" rx="16" fill="#f2b84b" ${O}/><path d="M48 142H98M60 160H86V180H60Z" stroke="${INK}" stroke-width="3"/><rect x="42" y="94" width="62" height="22" rx="11" fill="#6fb7d6" ${O}/>
    <path d="M84 134Q86 104 124 104Q164 104 168 138L172 206Q128 226 80 206Z" fill="#7a55b0" ${O}/><path d="M83 144Q126 158 169 144M81 174Q126 190 171 174" stroke="#5a3b8a" stroke-width="5"/>
    <path d="M94 66Q90 20 142 18Q184 20 186 58Q212 62 226 78Q214 96 178 98Q150 112 118 102Q96 92 94 66Z" fill="${FOX}" ${O}/><path d="M172 74Q206 66 226 78Q214 96 178 98Q154 106 134 100Q146 82 172 74Z" fill="#fff6e8" ${O}/><circle cx="224" cy="77" r="8" fill="${INK}"/>
    <path d="M90 54Q92 8 140 8Q182 8 188 44Q140 26 90 54Z" fill="#2f8f83" ${O}/><path d="M90 54Q82 76 92 98Q106 100 110 84Q112 62 118 42Z" fill="#2f8f83" ${O}/><circle cx="98" cy="106" r="10" fill="#fff6e8" ${O}/><path d="M104 18L96 -20L126 6ZM146 6L160 -22L172 14Z" fill="${FOX}" ${O}/>
    <circle cx="156" cy="60" r="22" fill="#d7f1f6" stroke="${INK}" stroke-width="9"/><circle cx="156" cy="60" r="22" stroke="#e84f8a" stroke-width="5"/><g data-eye></g></svg>`;
  const foxEye = mood => mood === "shock" ? `<circle cx="160" cy="60" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="162" cy="60" r="3.5" fill="${INK}"/><ellipse cx="190" cy="92" rx="8" ry="7" fill="#7c1d2e" ${O}/>` : `<circle cx="161" cy="60" r="7" fill="${INK}"/><path d="M142 50L170 47" stroke="${INK}" stroke-width="5"/><path d="M176 90Q194 98 208 86" stroke="${INK}" stroke-width="4"/>`;
  const bigSnowball = `<svg width="220" height="220" viewBox="0 0 220 220" stroke-linecap="round" stroke-linejoin="round" fill="none"><g data-in></g><circle cx="110" cy="110" r="98" fill="#f6fbff" stroke="#8fb4c8" stroke-width="5"/><path d="M40 92Q60 40 112 34M58 160Q100 190 150 172M140 70Q172 92 168 128M82 96Q104 76 124 92M96 140Q116 150 132 136" stroke="#c4dcea" stroke-width="8"/><path d="M52 124l-20 14M52 124l-8 18M160 52l20 -16M160 52l22 2" stroke="#7a4a2a" stroke-width="6"/><circle cx="120" cy="118" r="7" fill="#d6223f"/><circle cx="134" cy="114" r="7" fill="#d6223f"/><path d="M108 124Q96 132 84 124Q94 112 108 124Z" fill="#3da56b"/></svg>`;

  // Turnip and Kettle, a rock duo from the back of somebody's kitchen. Turnip plays a snow shovel with strings. Kettle drums on pots and presents with wooden spoons.
  const turnipSvg = `<svg width="260" height="410" viewBox="0 0 260 410" stroke-linecap="round" stroke-linejoin="round" fill="none"><g data-legs><path data-l1 d="M112 300V386" stroke="${INK}" stroke-width="22"/><path data-l2 d="M150 300V386" stroke="${INK}" stroke-width="22"/><path data-l3 d="M112 300V386" stroke="#3aa7a0" stroke-width="15"/><path data-l4 d="M150 300V386" stroke="#3aa7a0" stroke-width="15"/></g><path d="M84 402Q82 382 104 380H122V402ZM178 402Q180 382 158 380H140V402Z" fill="#e4572e" ${O}/>
    <path d="M131 176Q176 180 196 318Q130 340 66 318Q86 180 131 176Z" fill="#e8772e" ${O}/><path d="M84 238l12 12 12 -12 12 12 12 -12 12 12 12 -12 12 12 12 -12M76 278l12 12 12 -12 12 12 12 -12 12 12 12 -12 12 12 12 -12 12 12" stroke="#6b2f8a" stroke-width="7"/>
    <g data-head transform="translate(131 178)"><g data-leaf><path d="M0 -118Q-52 -138 -50 -182Q-14 -168 -2 -122Q-14 -176 6 -204Q28 -172 6 -120Q24 -166 58 -170Q54 -130 0 -118Z" fill="#4fae52" ${O}/><path d="M-4 -124L-34 -164M2 -126L6 -186M8 -124L42 -156" stroke="#2e7a3a" stroke-width="4"/></g><path d="M0 -122Q70 -126 72 -66Q72 -18 16 -4Q6 6 0 22Q-6 6 -16 -4Q-72 -18 -72 -66Q-70 -126 0 -122Z" fill="#f7eef7" ${O}/><path d="M0 -122Q70 -126 72 -70Q40 -84 0 -80Q-40 -84 -72 -70Q-70 -126 0 -122Z" fill="#a24fb0" ${O}/><circle cx="-26" cy="-54" r="21" fill="#fff" ${O}/><circle cx="28" cy="-58" r="13" fill="#fff" ${O}/><circle data-eye cx="-22" cy="-52" r="8" fill="${INK}"/><circle cx="30" cy="-57" r="5" fill="${INK}"/><path d="M-48 -62H-5M14 -62H43" stroke="${INK}" stroke-width="6"/><path d="M-47 -62A21 21 0 0 1 -5 -62ZM15 -62A13 13 0 0 1 41 -62Z" fill="#a24fb0"/><path d="M-18 -22H28" stroke="${INK}" stroke-width="6"/></g>
    <path d="M178 214Q214 226 206 258" stroke="${INK}" stroke-width="22"/><path d="M178 214Q214 226 206 258" stroke="#e8772e" stroke-width="15"/>
    <g data-gtr transform="translate(120 278) rotate(-24)"><path d="M10 0H128" stroke="${INK}" stroke-width="17"/><path d="M10 0H128" stroke="#c98b3e" stroke-width="10"/><path d="M126 -17Q150 -20 150 0Q150 20 126 17Z" fill="#c98b3e" ${O}/><path d="M16 -36Q24 0 16 36L-54 42Q-74 0 -54 -42Z" fill="#4aa3d8" ${O}/><path d="M-46 -5H124M-46 0H124M-46 5H124" stroke="#fff" stroke-width="2"/><path d="M-50 -20V20" stroke="${INK}" stroke-width="6"/></g><circle cx="206" cy="250" r="14" fill="#f7eef7" ${O}/>
    <g data-arm transform="translate(86 214)"><path d="M0 0Q-34 26 -6 62" stroke="${INK}" stroke-width="22"/><path d="M0 0Q-34 26 -6 62" stroke="#e8772e" stroke-width="15"/><circle cx="0" cy="68" r="14" fill="#f7eef7" ${O}/></g></svg>`;
  const kettleSvg = `<svg width="380" height="330" viewBox="0 0 380 330" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M118 214Q190 190 262 214L254 312H126Z" fill="#8bc34a" ${O}/><path d="M150 206V240M230 206V240" stroke="#4d7f26" stroke-width="10"/>
    <g data-head transform="translate(190 206)"><path d="M58 -96Q116 -100 116 -142L142 -150Q140 -58 62 -46Z" fill="#ef6f6c" ${O}/><path d="M-60 -112Q-124 -118 -118 -72Q-112 -36 -62 -44" stroke="${INK}" stroke-width="20"/><path d="M-60 -112Q-124 -118 -118 -72Q-112 -36 -62 -44" stroke="#2c4a63" stroke-width="13"/><path d="M-56 -132H56Q86 -68 66 -14Q0 10 -66 -14Q-86 -68 -56 -132Z" fill="#ef6f6c" ${O}/><path d="M-60 -132Q-48 -166 0 -166Q48 -166 60 -132Q0 -118 -60 -132Z" fill="#c94f55" ${O}/><circle cx="0" cy="-174" r="13" fill="#2c4a63" ${O}/><circle cx="-27" cy="-80" r="17" fill="#fff" ${O}/><circle cx="31" cy="-80" r="17" fill="#fff" ${O}/><circle cx="-27" cy="-76" r="6" fill="${INK}"/><circle cx="31" cy="-76" r="6" fill="${INK}"/><path d="M-44 -82A17 17 0 0 1 -10 -82ZM14 -82A17 17 0 0 1 48 -82Z" fill="#c94f55" ${O}/><path d="M-20 -40H24" stroke="${INK}" stroke-width="7"/><path d="M-58 -112Q-68 -76 -62 -44" stroke="#fff" stroke-width="6" opacity=".55"/></g>
    <g data-al transform="translate(126 226)"><path d="M0 0L-44 26" stroke="${INK}" stroke-width="24"/><path d="M0 0L-44 26" stroke="#8bc34a" stroke-width="17"/><path d="M-44 26L-84 -22" stroke="${INK}" stroke-width="12"/><path d="M-44 26L-84 -22" stroke="#d9a662" stroke-width="7"/><ellipse cx="-90" cy="-30" rx="11" ry="16" transform="rotate(-40 -90 -30)" fill="#d9a662" ${O}/><circle cx="-46" cy="26" r="13" fill="#ef6f6c" ${O}/></g>
    <g data-ar transform="translate(254 226)"><path d="M0 0L44 26" stroke="${INK}" stroke-width="24"/><path d="M0 0L44 26" stroke="#8bc34a" stroke-width="17"/><path d="M44 26L84 -22" stroke="${INK}" stroke-width="12"/><path d="M44 26L84 -22" stroke="#d9a662" stroke-width="7"/><ellipse cx="90" cy="-30" rx="11" ry="16" transform="rotate(40 90 -30)" fill="#d9a662" ${O}/><circle cx="46" cy="26" r="13" fill="#ef6f6c" ${O}/></g>
    <path d="M42 236V322M20 324L42 300L64 324" stroke="${INK}" stroke-width="6"/><ellipse data-lid cx="42" cy="234" rx="40" ry="9" fill="#c9d2d9" ${O}/><path d="M66 262H150V318Q108 330 66 318Z" fill="#5d7f99" ${O}/><path d="M54 276H66M150 276H162" stroke="${INK}" stroke-width="9"/><ellipse cx="108" cy="262" rx="42" ry="10" fill="#8fb0c6" ${O}/><rect x="152" y="250" width="86" height="74" rx="5" fill="#2f8f83" ${O}/><path d="M195 250V324M152 286H238" stroke="#f6b6cf" stroke-width="11"/><path d="M195 250Q168 222 164 242Q168 254 195 250Q222 222 226 242Q222 254 195 250Z" fill="#f6b6cf" ${O}/><path d="M244 268H326L318 322H252Z" fill="#e8772e" ${O}/><ellipse cx="285" cy="268" rx="41" ry="10" fill="#f7a76c" ${O}/></svg>`;

  // What the monkeys can spell with the letters of the title. Eugene picked these. Any that need a letter the title hasn't got are skipped.
  const SPELLS = ["Whisky Puzzles: A Smart Sculpt", "Klutzy Chimps", "Sweaty Chimps", "Kiss a Walrus", "Sticky Paws", "Pizza Party", "Zesty Shrimp", "Sushi Platter", "Stay Up Late", "Claus Party"];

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

    const create = (who, i) => {
      const box = document.createElement("div"); box.innerHTML = who === "cousin" ? monkeySvg(who).replaceAll(FUR, "#a9a39c") : monkeySvg(who);
      const el = box.firstElementChild, part = {}; layer.appendChild(el);
      el.querySelectorAll("[data-p]").forEach(n => part[n.dataset.p] = n);
      el.addEventListener("click", () => next());
      return { who, i, el, part };
    };
    const M = ["hear", "speak", "see"].map(create), [A, B, C] = M;
    let cast = M; // everyone on screen: the three, plus a visitor now and then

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
      for (const m of cast) {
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
      cast.slice(3).forEach(m => m.el.remove()); cast = M;
      const c = card(); if (c) c.style.transform = "";
      flicker(0); lights.style.transform = lights.style.opacity = ""; const h1 = document.querySelector(".tv h1"); if (h1) h1.style.visibility = "";
      M.forEach(m => {
        if (m.el.parentNode !== layer) layer.appendChild(m.el);
        const r = REST[m.who], a = ARMS[r.arms];
        Object.assign(m, home(m.i), STILL, { L: a.slice(), R: m.who === "speak" ? [134, 140, 110, 126, 17, 13, 15] : mirror(a) });
        face(m, r.eye, r.mouth);
      });
      render();
    }

    // A fourth monkey, for one antic. settle() sends it away.
    function guest(x, y, who = "evil") {
      const m = Object.assign(create(who, 3), STILL, { x, y, z: 4, L: ARMS.down.slice(), R: mirror(ARMS.down) }); face(m, "open", "smile"); cast = [...M, m]; render(); return m;
    }

    /* ---------- clock: only runs while an antic is playing ---------- */
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(50, Math.max(0, now - last)); last = now; clock += dt;
      cast.forEach(m => { if (m.gait) m.ph += dt * .014 * m.pace; });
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
    async function say(m, text, ms = 900, cls = "") { const p = m.part ? above(m) : { x: m.x, y: m.y - 110 * s }; const q = words(text, p.x, Math.max(p.y, 70 * s), cls, Math.max(6, (m.z || 0) + 3)); await tween(q, { y: q.y - 14 * s }, ms, outEase); await tween(q, { o: 0 }, 180); drop(q); }
    async function rise(text, x, y, ms = 1500, cls = "gold") { const q = words(text, x, y, cls), dx = rnd(-30, 30); await run(ms, p => { q.y = y - 130 * s * p; q.x = x + dx * p + Math.sin(p * 9) * 8; q.o = 1 - p * p; }); drop(q); }
    function burst(x, y, n = 9, name = "snow", size = .4, z = 6) {
      return all(Array.from({ length: n }, async () => {
        const q = prop(name, x, y, rnd(size * .6, size * 1.3), z), a = rnd(0, 6.3), d = rnd(60, 150) * s;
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
    // A smashed LED panel, w by h, hit at (cx, cy). It comes in two sheets: the dead picture, with black areas and stuck coloured columns, and the cracked glass that lies over it.
    function brokenPanel(w, h, cx, cy) {
      const q = Math.min(1.5, devicePixelRatio || 1, 2200 / w), u = Math.max(1, w / 1100), far = Math.hypot(w, h), sheet = () => {
        const el = document.createElement("div"), c = document.createElement("canvas"); el.className = "ap"; c.width = w * q; c.height = h * q; c.style.cssText = `display:block;width:${w / s}px;height:${h / s}px`;
        el.appendChild(c); const g = c.getContext("2d"); g.scale(q, q); return { el, g };
      };
      const a = sheet(), b = sheet(), rays = Array.from({ length: 13 }, (_, i) => { const t = i / 13 * 6.283 + rnd(-.17, .17); let bend = 0; return [0, .04, .1, .2, .34, .55, 1].map(f => { bend += f ? rnd(-.045, .045) : 0; return [cx + Math.cos(t + bend) * far * f, cy + Math.sin(t + bend) * far * f]; }); });
      const trace = (g, pts) => pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      // Whole wedges between cracks go black. Four stay lit, so bits of the page show through.
      const lit = new Set(shuffle(rays.map((_, i) => i)).slice(0, 4)), g = a.g;
      rays.forEach((v, i) => { g.beginPath(); trace(g, [...v, ...rays[(i + 1) % rays.length].slice().reverse()]); g.closePath(); g.fillStyle = lit.has(i) ? "rgba(8,10,18,.38)" : pick(["#07080d", "#0b0d16", "#10121d"]); g.fill(); });
      // A washed-out patch of crossed lines along the top edge, with a stepped outline.
      const mx = cx < w / 2 ? w * rnd(.5, .6) : w * rnd(.05, .15), mw = w * .3, mh = h * rnd(.26, .36);
      g.save(); g.beginPath(); trace(g, [[mx, 0], [mx + mw, 0], [mx + mw, mh * .55], [mx + mw * .72, mh * .55], [mx + mw * .72, mh], [mx + mw * .3, mh], [mx + mw * .3, mh * .75], [mx, mh * .75]]); g.clip(); g.fillStyle = "#e9e6ea"; g.fillRect(mx, 0, mw, mh);
      for (let y = 0; y < mh; y += rnd(4, 9)) { g.fillStyle = pick(["#23222c", "#b0383f", "#6b6673", "#c9862e"]); g.globalAlpha = rnd(.35, .9); g.fillRect(mx, y, mw, rnd(1, 3)); }
      for (let x = mx; x < mx + mw; x += rnd(4, 11)) { g.fillStyle = pick(["#23222c", "#23222c", "#c23b43", "#3158c9"]); g.globalAlpha = rnd(.4, .95); g.fillRect(x, 0, rnd(1, 3.5), mh); } g.restore();
      // Stuck columns come in bunches. Most run the full height, others start or stop at a break.
      for (let x = rnd(0, 12); x < w;) {
        const n = 2 + Math.floor(rnd(0, 9)); for (let k = 0; k < n && x < w; k++, x += rnd(2.5, 8) * u) {
          const cut = h * rnd(.2, .75), way = Math.random(), top = way < .3 ? cut : 0, end = way > .75 ? cut : h; g.globalAlpha = rnd(.55, 1); g.fillStyle = pick(["#ff3b3b", "#ff3b3b", "#35e06a", "#35e06a", "#3f7bff", "#3f7bff", "#4fe3ff", "#f4f6ff", "#f4f6ff", "#ff9a2e"]); g.fillRect(x, top, pick([1, 1, 1.5, 2, 3]) * u, end - top);
        } x += rnd(10, w * .075);
      }
      g.globalAlpha = 1;
      // The glass: long cracks, forks, and a crushed web around the hit.
      const f = b.g; f.lineCap = f.lineJoin = "round"; const line = (pts, thin, alpha) => { const wide = thin * u; f.beginPath(); trace(f, pts); f.strokeStyle = `rgba(20,26,36,${alpha * .5})`; f.lineWidth = wide + 1.6; f.stroke(); f.strokeStyle = `rgba(255,255,255,${alpha})`; f.lineWidth = wide; f.stroke(); };
      rays.forEach((v, i) => {
        line(v, rnd(1.2, 2.4), .95); const [x, y] = v[3 + i % 2], t = Math.atan2(y - cy, x - cx) + rnd(.18, .4) * (i % 2 ? 1 : -1), l = far * rnd(.12, .4); line([[x, y], [x + Math.cos(t) * l * .5, y + Math.sin(t) * l * .5], [x + Math.cos(t + .08) * l, y + Math.sin(t + .08) * l]], 1, .75);
        const next = rays[(i + 1) % rays.length]; [1, 2, 3, 4].forEach(j => { if (Math.random() < 1.05 - j * .17) line([v[j], next[j]], .9, .8); });
      });
      for (let i = 0; i < 46; i++) { const t = rnd(0, 6.3), d = far * .045 * Math.sqrt(Math.random()), u = t + rnd(-1.2, 1.2), l = rnd(4, 18) * s * 1.4; line([[cx + Math.cos(t) * d, cy + Math.sin(t) * d], [cx + Math.cos(t) * d + Math.cos(u) * l, cy + Math.sin(t) * d + Math.sin(u) * l]], rnd(.8, 1.8), .9); }
      const glow = f.createRadialGradient(cx, cy, 0, cx, cy, far * .06); glow.addColorStop(0, "rgba(255,255,255,.85)"); glow.addColorStop(1, "rgba(255,255,255,0)"); f.fillStyle = glow; f.fillRect(0, 0, w, h);
      return { dead: a.el, glass: b.el };
    }
    // Swap the title for loose letters that can be moved about. Each one knows its way home. settle() brings the real title back.
    function looseTitle() {
      const h1 = document.querySelector(".tv h1"), node = h1.firstChild, look = getComputedStyle(h1), list = [];
      [...node.data].forEach((ch, i) => {
        if (!ch.trim()) return; const g = document.createRange(); g.setStart(node, i); g.setEnd(node, i + 1); const b = g.getBoundingClientRect(), el = document.createElement("div");
        el.className = "ap"; el.textContent = ch; el.style.cssText = `font:${look.fontWeight} ${look.fontSize}/${b.height}px ${look.fontFamily};color:${look.color};text-shadow:${look.textShadow}`;
        const q = addProp(el, b.left + b.width / 2, b.top + b.height / 2, 1 / s, 3); list.push(Object.assign(q, { ch, hx: q.x, hy: q.y, size: parseFloat(look.fontSize), rank: i }));
      });
      h1.style.visibility = "hidden"; return list;
    }
    const goBack = (q, ms = 600, up = 40) => { const r0 = q.r % 360; q.r = r0 > 180 ? r0 - 360 : r0; return toss(q, q.hx, q.hy, up * s, ms, -q.r).then(() => { q.r = 0; }); };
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
        const letters = looseTitle(), x0 = Math.min(...letters.map(q => q.x)), x1 = Math.max(...letters.map(q => q.x)); M.forEach(m => { pose(m, "down"); face(m, "open", "smile"); }); say(B, "Do the wave!", 900); await wait(1000);
        // It rolls through the monkeys and the title letters together, there and back, getting bigger.
        for (let n = 0; n < 4; n++) {
          const back = n % 2, at = x => 1300 * (back ? x1 - x : x - x0) / (x1 - x0 || 1), size = 26 + n * 9;
          await all([...letters.map(async q => { await wait(at(q.x)); await run(420, p => { q.y = q.hy - Math.sin(p * Math.PI) * size * s; q.r = Math.sin(p * 6.283) * (back ? -7 : 7); }); q.y = q.hy; q.r = 0; }),
            ...M.map(async m => { await wait(at(m.x)); face(m, "happy", "open"); pose(m, "up", "up", 170); await tween(m, { sy: 1.1, y: home(m.i).y - 42 * s }, 230, outEase); await tween(m, { sy: 1, y: home(m.i).y }, 230); await pose(m, "down"); })]);
        }
        M.forEach(m => pose(m, "up")); await say(B, "Wooo!", 900);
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

      // Ruby and Coal run off with the hat. The chase goes round the screen, then back the other way.
      async catChase() {
        const W = innerWidth, H = innerHeight, y = home(1).y, f = floorSize(), owner = wearerOf(), order = [owner, ...M.filter(m => m !== owner)];
        const cats = ["patches", "stripes"].map(kind => { const el = document.createElement("div"); el.className = "ap"; el.innerHTML = catRun(kind); const q = addProp(el, -400 * s, y, 1, 5); return Object.assign(q, { kind, legs: [...el.querySelectorAll("[data-leg]")], tail: el.querySelector("[data-tail]"), head: el.querySelector("[data-head]"), at: [...el.querySelectorAll("[data-leg]")].map(n => +n.getAttribute("transform").match(/[\d.]+/)[0]) }); });
        const [ruby, coal] = cats, big = 1.18, ground = (q, base, k) => base - 72 * s * k * big;
        // Pose a cat part way through its stride. w counts strides and dir is 1 for right, -1 for left.
        const gallop = (q, w, dir, base, k) => {
          const c = Math.sin(w * 6.283); q.k = k * big; q.y = ground(q, base, k) - Math.abs(Math.sin(w * 6.283 + .6)) * 20 * s * k; q.r = -c * 5 * dir; q.el.firstElementChild.style.transform = dir < 0 ? "scaleX(-1)" : "";
          q.legs.forEach((n, i) => n.setAttribute("transform", `translate(${q.at[i]} 104) rotate(${(i % 2 ? -1 : 1) * c * 46 + (i > 1 ? 9 : -9)})`)); q.tail.setAttribute("transform", `translate(42 86) rotate(${-24 + c * 14})`); q.head.setAttribute("transform", `translate(178 ${62 + c * 3}) scale(${dir} 1)`);
        };
        const still = (q, base, k = 1) => { q.k = k * big; q.y = ground(q, base, k); q.r = 0; q.legs.forEach((n, i) => n.setAttribute("transform", `translate(${q.at[i]} 104)`)); };
        // Everyone runs across in a line. The first to go is at the front.
        const race = async (line, dir, base, k, ms, shouts = []) => {
          const gap = 215 * s * k, from = dir > 0 ? -160 * s * k : W + 160 * s * k, trip = W + 320 * s * k + gap * (line.length - 1); line.forEach(q => { q.x = -2000; if (q.part) { q.k = k; q.y = base; q.gait = 1; q.pace = 2; q.lx = dir * 5; q.r = dir * 7; } });
          shouts.forEach(([when, m, text]) => wait(ms * when).then(() => { const q = words(text, m.x, base - 262 * s * k, "", 8); return run(850, () => { q.x = Math.max(120 * s, Math.min(W - 120 * s, m.x)); q.y = base - 262 * s * k; }).then(() => drop(q)); }));
          await run(ms, p => line.forEach((q, i) => { q.x = from + dir * (trip * p - gap * i); if (!q.part) gallop(q, p * ms / 420 + i * .3, dir, base, k); })); line.forEach(q => { q.x = -2000; if (q.part) { q.gait = 0; q.r = 0; q.lx = 0; } });
        };
        // In they stroll, looking innocent.
        M.forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.lx = -5; }); const stop = home(0).x - 175 * s;
        await run(1700, p => cats.forEach((q, i) => { q.x = -140 * s + (stop - i * 215 * s + 140 * s) * p; gallop(q, p * 3 + i * .3, 1, y, 1); q.r *= .4; })); cats.forEach(q => still(q, y)); say({ x: ruby.x + 30 * s, y: y - 90 * s }, "Mrrp?", 800); heart(null, coal.x + 30 * s, y - 150 * s); await wait(900);
        // One leap and the hat is gone.
        const x0 = ruby.x; let hat; ruby.z = 7; M.forEach(m => { m.lx = 0; });
        await run(620, p => { ruby.x = x0 + (owner.x - x0) * p; gallop(ruby, .1, 1, y - 190 * s * Math.sin(p * Math.PI * .72), 1); if (p > .8 && !hat) { hat = takeHat(); hat.z = 8; } if (hat) { hat.x = ruby.x + 88 * s; hat.y = ruby.y - 8 * s; } });
        const carry = run(30000, () => { const way = ruby.el.firstElementChild.style.transform ? -1 : 1; hat.x = ruby.x + way * 104 * s * ruby.k; hat.y = ruby.y + 10 * s * ruby.k; hat.k = .8 * ruby.k; hat.r = way * 14; });
        face(owner, "wide", "oh"); pose(owner, "hat"); say(owner, "Hey!", 700); const from = [ruby.x, coal.x, y - 120 * s];
        await run(1100, p => { gallop(ruby, p * 2.6, 1, from[2] + (y - from[2]) * Math.min(1, p * 5), 1); gallop(coal, p * 2.6 + .3, 1, y, 1); ruby.x = from[0] + (W + 260 * s - from[0]) * p; coal.x = from[1] + (W + 60 * s - from[1]) * p; }); ruby.z = 5;
        M.forEach(m => { face(m, "open", "open"); pose(m, "out"); m.gait = 1; m.pace = 2; m.z = 6; m.lx = 5; }); await all(order.map((m, i) => { const a = m.x, far = W + 200 * s; return run(1500, p => { m.x = a + (far - a) * Math.max(0, p * 1.25 - i * .1); }); }));
        // Along the floor one way, then back again with the cats doing the chasing.
        await race([ruby, coal, ...order], -1, H, f, 3400, [[.42, order[0], CATS.patches + "!"], [.62, order[1], CATS.stripes + "!"]]); await wait(350);
        M.forEach(m => { face(m, "wide", "open"); pose(m, "up"); }); await race([...order, coal, ruby], 1, H, f, 3200, [[.3, order[1], "Wrong way!"]]);
        // Home, puffed out, and there they are.
        carry.done = true; const nx = Math.min(home(2).x + 330 * s, W - 190 * s), bed = document.createElement("div"); bed.className = "ap"; bed.innerHTML = catNap; const nap = addProp(bed, nx, y - 98 * s, 1, 3); nap.o = 0; hat.x = nx - 30 * s; hat.y = y - 196 * s; hat.k = .8; hat.r = 6; hat.z = 5; hat.o = 0; tween(nap, { o: 1 }, 700); tween(hat, { o: 1 }, 700);
        M.forEach((m, i) => { m.k = 1; m.y = y; m.r = 0; m.x = -(100 + (2 - i) * 170) * s; face(m, "shut", "open"); pose(m, "belly"); }); await all(M.map(m => walk(m, home(m.i).x, y, W / 2.6))); M.forEach(m => { pose(m, "hip"); face(m, "open", "sad"); }); await say(B, "Where did they go?", 1000);
        for (let i = 0; i < 2; i++) rise("z", nx + (i ? 95 : 0) * s, y - 170 * s, 1800); M.forEach(m => { m.lx = 5; face(m, "wide", "oh"); }); await wait(700); M.forEach(m => { face(m, "happy", "smile"); pose(m, "belly"); }); heart(null, nx, y - 215 * s); await say(C, "Aww…", 1000);
        await run(1500, p => { nap.r = Math.sin(p * 12) * .6; }); const back = hatSpot(owner); say(owner, "Shhh…", 800); await toss(hat, back.x, back.y, 40 * s, 800, -6); wear(owner, hat); for (let i = 0; i < 2; i++) rise("z", nx + (i ? 95 : 0) * s, y - 170 * s, 1500); await wait(1500); await tween(nap, { o: 0 }, 500);
      },

      // They pull the title apart and spell something else with its letters.
      async titleScramble() {
        const letters = looseTitle(), W = innerWidth, y = home(1).y, has = text => { const left = letters.map(q => q.ch.toLowerCase()); return [...text.toLowerCase()].every(c => { if (c === " " || c === ":") return true; const i = left.indexOf(c); if (i < 0) return false; left.splice(i, 1); return true; }); };
        const said = shuffle(SPELLS.filter(has)).slice(0, 2), mid = (Math.min(...letters.map(q => q.hx)) + Math.max(...letters.map(q => q.hx))) / 2, ty = letters[0].hy;
        M.forEach(m => { m.ly = -4; face(m, "open", "smile"); pose(m, "belly"); }); await say(B, "I have an idea…", 1000);
        // Keep the monkeys jumping and swatting while the letters fly.
        const jump = async ms => { const n = Math.round(ms / 480); for (let i = 0; i < n; i++) { M.forEach((m, j) => { if ((i + j) % 2) { pose(m, "up"); hop(m, m.x, y, 70 * s, 400); } else pose(m, "out"); }); await wait(480); } };
        M.forEach(m => { m.z = 4; face(m, "happy", "open"); });
        for (const [turn, text] of said.entries()) {
          const free = letters.slice(), row = [], extra = [], colon = () => { const el = letters[0].el.cloneNode(), q = addProp(el, mid, -80 * s, letters[0].k, 3); el.textContent = ":"; q.r = 0; extra.push(q); return q; }; for (const c of text) { if (c === " ") { row.push(null); continue; } if (c === ":") { row.push(colon()); continue; } const i = free.findIndex(q => q.ch === c), k = i >= 0 ? i : free.findIndex(q => q.ch.toLowerCase() === c.toLowerCase()), q = free.splice(k, 1)[0]; q.el.textContent = c; row.push(q); }
          const size = letters[0].size, wide = q => q ? q.el.offsetWidth + size * .03 : size * .34, total = row.reduce((v, q) => v + wide(q), 0), fit = Math.min(1, W * .94 / total); let x = Math.max(W * .03 + total * fit / 2, Math.min(W * .97 - total * fit / 2, mid)) - total * fit / 2; const jobs = [];
          row.forEach((q, i) => { const w = wide(q) * fit; if (q) { const to = x + w / 2; q.k = fit / s; jobs.push(wait(i * 60).then(() => toss(q, to, ty, rnd(20, 90) * s, 900, -(q.r % 360) + pick([0, 360, -360])).then(() => { q.r = 0; }))); } x += w; });
          // Spare letters lie in a heap on either side.
          free.forEach((q, i) => { const side = i % 2 ? 1 : -1, tx = W / 2 + side * (W * .19 + (i >> 1) / 9 * W * .22); q.el.textContent = q.ch; jobs.push(wait(rnd(0, 400)).then(() => toss(q, tx, y - q.size * .3, rnd(40, 110) * s, 850, rnd(-80, 80)))); });
          await all([...jobs, jump(1500)]); M.forEach(m => { pose(m, "up"); face(m, "happy", "smile"); }); burst(mid, ty, 8, "star", .6); await wait(turn ? 2300 : 2500); extra.forEach(drop); letters.forEach(q => { q.k = 1 / s; });
        }
        M.forEach(m => { face(m, "wide", "oh"); pose(m, "hat"); }); await say(C, "Quick, put it back!", 900); letters.forEach(q => { q.el.textContent = q.ch; });
        await all([...letters.map((q, i) => wait(i * 45).then(() => goBack(q, 700, 70))), jump(1900)]); M.forEach(m => { pose(m, "belly"); m.ly = 0; face(m, "happy", "smile"); }); await wait(600);
      },

      // An enormous friend drops by. Tiny means well, but things break.
      async tinyVisits() {
        const W = innerWidth, y = home(1).y, letters = looseTitle(), c = card(), K = 1.02, el = document.createElement("div"); el.className = "ap"; el.innerHTML = tinySvg; const tiny = addProp(el, W + 300 * s, y - 212 * s * K, K, 3), base = tiny.y, arms = { l: 0, r: 0 };
        const mood = (eye, mouth) => { el.querySelector("[data-f]").innerHTML = tinyFace(eye, mouth); }, reach = (to, ms = 260) => { const a = { ...arms }; return run(ms, p => { arms.l = a.l + ((to.l ?? a.l) - a.l) * p; arms.r = a.r + ((to.r ?? a.r) - a.r) * p; el.querySelector("[data-al]").setAttribute("transform", `translate(122 186) rotate(${arms.l})`); el.querySelector("[data-ar]").setAttribute("transform", `translate(338 186) rotate(${arms.r})`); }); };
        const quake = (n = 1) => run(260, p => { const d = Math.sin(p * 22) * 5 * n * (1 - p); c.style.transform = `translateY(${d}px)`; letters.forEach((q, i) => { if (!q.loose) q.y = q.hy + Math.sin(p * 20 + i) * 4 * n * (1 - p); }); M.forEach(m => { m.y = y - Math.abs(Math.sin(p * Math.PI)) * 14 * s * n; }); }).then(() => { c.style.transform = ""; });
        const stomp = async (x, steps, soft) => { const x0 = tiny.x; for (let i = 0; i < steps; i++) { const a = x0 + (x - x0) * i / steps, b = x0 + (x - x0) * (i + 1) / steps; await run(soft ? 300 : 380, p => { tiny.x = a + (b - a) * p; tiny.y = base - Math.sin(p * Math.PI) * 26 * s; tiny.r = Math.sin(p * Math.PI) * (i % 2 ? 5 : -5); }); if (!soft) quake(); } tiny.r = 0; tiny.y = base; };
        const talk = (text, ms) => say({ x: tiny.x, y: base - 130 * s }, text, ms);
        mood("open", "smile"); M.forEach(m => { face(m, "wide", "oh"); pose(m, "belly"); }); await quake(.7); await wait(350); await quake(1); await wait(300); M.forEach(m => { m.lx = 5; face(m, "happy", "open"); }); say(B, "It's Tiny!", 900);
        const spot = home(2).x + 350 * s; await stomp(spot, 5); mood("shut", "open"); await wait(150);
        // A friendly wave goes straight through the title.
        const swept = letters.filter(q => q.hx > spot - 330 * s).slice(-9), hit = swept.length ? swept : letters.slice(-7); talk("Hi, guys!", 800); await reach({ r: -150 }, 260); hit.forEach((q, i) => { q.loose = true; q.z = 5; toss(q, spot + 175 * s + (W - 70 * s - spot - 175 * s) * i / Math.max(1, hit.length - 1), y - q.size * .3, rnd(40, 100) * s, 800, rnd(-140, 140)); });
        burst(spot + 130 * s, letters[0].hy, 8, "star", .6); await reach({ r: -115 }, 180); await reach({ r: -150 }, 180); await wait(450); mood("wide", "oh"); await reach({ r: 0 }); await talk("Oops!", 800);
        // Turning round to look, Tiny leans on the scoreboard.
        M.forEach(m => face(m, "wide", "smile")); mood("open", "sad"); let tilt = 0; const lean = to => { const a = tilt; return run(420, p => { tilt = a + (to - a) * p; c.style.transform = `rotate(${tilt}deg)`; }); };
        reach({ l: -8, r: 14 }); tween(tiny, { r: 7, y: base + 14 * s }, 420); await lean(1.5); mood("wide", "oh"); await talk("Sorry!", 800);
        // Standing up in a hurry, right into the holly.
        tween(tiny, { r: 0, y: base - 42 * s }, 260); reach({ l: 155, r: -155 }, 260); await wait(230); burst(spot, 60 * s, 10, "star", .7); await run(500, p => { lights.style.transform = `translateY(${30 * s * p}px) rotate(${1.1 * p}deg)`; lights.style.opacity = 1 - .55 * p; }); tween(tiny, { y: base }, 300, fallEase); await reach({ l: 0, r: 0 }); mood("open", "sad"); await quake(1.2); c.style.transform = `rotate(${tilt}deg)`; await talk("I broke Christmas…", 1200);
        // Nothing three monkeys can't fix.
        M.forEach(m => { face(m, "happy", "smile"); m.lx = 0; }); await say(B, "We've got this!", 900); M.forEach(m => { m.z = 6; });
        const fix = async (m, x) => { await walk(m, x, y, 620); pose(m, "up"); }; await all([fix(C, spot + 250 * s), wait(200).then(() => fix(A, home(0).x - 120 * s))]);
        await all([...hit.map((q, i) => wait(i * 110).then(() => goBack(q, 650, 60)).then(() => { q.loose = false; })), hop(C, C.x, y, 80 * s, 500).then(() => hop(C, C.x, y, 80 * s, 500)), lean(0), run(1100, p => { lights.style.transform = `translateY(${30 * s * (1 - p)}px) rotate(${1.1 * (1 - p)}deg)`; lights.style.opacity = .45 + .55 * p; })]);
        c.style.transform = lights.style.transform = lights.style.opacity = ""; mood("shut", "open"); flicker(1); burst(spot, y - 300 * s, 10, "star", .7);
        // A careful hug, and a careful goodbye.
        await all([walk(C, spot - 120 * s, y, 560), walk(A, home(0).x, y, 420), walk(B, spot - 235 * s, y, 420)]); reach({ l: -38, r: 34 }); [B, C].forEach(m => { pose(m, "out"); face(m, "shut", "smile"); m.r = 5; }); heart(null, spot - 80 * s, y - 300 * s); heart(null, spot + 60 * s, y - 330 * s); await talk("Best friends!", 1300);
        [B, C].forEach(m => { m.r = 0; }); reach({ l: 0, r: 0 }); mood("open", "smile"); flicker(0); allHome(); await talk("I'll tiptoe…", 700); await stomp(W + 320 * s, 6, true);
        // One last letter lets go.
        const last = letters[letters.length - 1]; M.forEach(m => { pose(m, "down", "up"); }); await quake(.6); last.z = 5; await toss(last, last.hx + 30 * s, y - last.size * .3, 20 * s, 550, 80); M.forEach(m => { face(m, "happy", "smile"); pose(m, "hip"); }); await wait(500); await goBack(last, 600, 60); await wait(300);
      },

      // Two of them repaint somebody's total. It is only a sticker over the number: the real score is never touched, and shows again as soon as the sticker goes.
      async paintTheScore() {
        const rows = () => [...document.querySelectorAll("#lb tbody tr")], names = rows().map(r => r.cells[1].textContent); if (!names.length) return ANTICS.mixedUpPoses();
        const name = pick(names), cell = () => { const r = rows().find(r => r.cells[1].textContent === name); return r && r.cells[r.cells.length - 1]; }, fake = pick(["1,000,000", "9,999", "-50", "BANANA"]), look = getComputedStyle(cell()), y = home(1).y;
        const el = document.createElement("div"); el.className = "ap"; el.style.cssText = `background:#fff;color:#d6223f;font:700 ${look.fontSize}/1.25 ${look.fontFamily};display:flex;justify-content:flex-end;align-items:center`; el.textContent = fake; const cover = addProp(el, 0, 0, 1 / s, 1), long = el.offsetWidth; cover.o = 0;
        // Follow the row, in case the board refreshes and the order changes.
        const follow = run(60000, () => { const c = cell(); if (!c) { cover.o = 0; return; } const b = c.getBoundingClientRect(); el.style.width = b.width - 8 + "px"; el.style.height = b.height - 6 + "px"; cover.x = b.right - 4 - (b.width - 8) / 2; cover.y = b.top + b.height / 2; });
        const [painter, lookout, boss] = shuffle(M), b0 = cell().getBoundingClientRect(), k = .8, fy = Math.max(y + 60 * s, Math.min(innerHeight - 6, b0.bottom + 100 * s)), px = b0.right - Math.max(b0.width, long + 14) - 105 * s, lx = px - 190 * s;
        [painter, lookout].forEach(m => { face(m, "open", "smile"); m.z = 5; }); face(boss, "shut", "smile"); pose(boss, "belly"); for (const d of [-5, 5]) { painter.lx = lookout.lx = d; await wait(320); } await say(painter, "Psst…", 800); painter.lx = lookout.lx = 0;
        await all([hop(painter, px, fy, 50 * s, 800, { k }), wait(200).then(() => hop(lookout, lx, fy, 50 * s, 800, { k }))]); const brush = prop("brush", 0, 0, 1, 7); pose(painter, "belly", "out"); attach(brush, painter, 176, 78); pose(lookout, "hat", "down"); lookout.lx = -5;
        el.textContent = ""; cover.o = 1; await wait(200);
        for (let i = 1; i <= fake.length; i++) { el.textContent = fake.slice(0, i); await run(210, p => { painter.R = [182, 104, 176 + Math.sin(p * 6.283) * 14, 96 + Math.cos(p * 6.283) * 12, 14, 14, 10]; brush.r0 = 25 + Math.sin(p * 6.283) * 18; }); lookout.lx = i % 2 ? 5 : -5; }
        face(painter, "happy", "open"); face(lookout, "happy", "open"); pose(lookout, "up"); lookout.lx = 0; say(lookout, "Hee hee!", 900); hop(painter, px, fy, 40 * s, 450); await wait(1500);
        // Nothing gets past the third one.
        face(boss, "wide", "oh"); pose(boss, "hip"); boss.ly = 5; await say(boss, "Hey! Who did that?", 1100); [painter, lookout].forEach(m => { face(m, "wide", "oh"); pose(m, "down"); }); brush.on = null; toss(brush, px - 40 * s, fy + 60 * s, 60 * s, 700, 300).then(() => drop(brush)); await say(painter, "Uh-oh…", 900); boss.ly = 3;
        face(boss, "open", "sad"); pose(boss, "hip", "out"); say(boss, `Give ${name} the real score back!`, 1500); await wait(700); const cloth = attach(prop("cloth", 0, 0, 1, 7), painter, 176, 90); face(painter, "shut", "sad"); face(lookout, "shut", "sad");
        await run(1500, p => { cover.o = 1 - p; const a = p * 40; painter.R = [182, 104, 176 + Math.cos(a) * 12, 96 + Math.sin(a) * 14, 14, 14, 10]; cloth.ax = 178 + Math.cos(a) * 12; cloth.ay = 92 + Math.sin(a) * 14; }); follow.done = true; cover.o = 0; drop(cloth); burst(b0.left + b0.width / 2, b0.top + b0.height / 2, 6, "star", .5);
        const hs = [home(painter.i), home(lookout.i)]; await all([painter, lookout].map((m, i) => { pose(m, "down"); return hop(m, hs[i].x, hs[i].y, 40 * s, 700, { k: 1 }); })); face(boss, "happy", "smile"); boss.ly = 0; pose(boss, "belly"); [painter, lookout].forEach(m => { pose(m, "belly"); face(m, "open", "sad"); }); await say(painter, "Sorry!", 1000);
      },

      // Professor Fizzwick nets a monkey for her collection. The other two have a snowball, and it keeps growing.
      async snowballRescue() {
        const W = innerWidth, H = innerHeight, y = home(1).y, f = floorSize(), [prize, a, b] = shuffle(M), el = document.createElement("div"); el.className = "ap"; el.innerHTML = foxSvg; const fox = addProp(el, -200 * s, y, 1, 6), legs = [...el.querySelectorAll("[data-leg]")], tail = el.querySelector("[data-tail]");
        const mood = m => { el.querySelector("[data-eye]").innerHTML = foxEye(m); }, stride = (w, base, k, dir, quick = 1) => { const c = Math.sin(w * 6.283); fox.k = k; fox.y = base - 129 * s * k - Math.abs(c) * 12 * s * k * quick; fox.r = dir * quick * 6; el.firstElementChild.style.transform = dir < 0 ? "scaleX(-1)" : ""; legs.forEach((n, i) => n.setAttribute("transform", `translate(${i ? 142 : 104} 212) rotate(${(i ? -1 : 1) * c * (22 + 22 * quick)})`)); tail.setAttribute("transform", `translate(76 190) rotate(${c * 10})`); };
        const talk = (text, ms, lead = 0) => say({ x: Math.max(300 * s, Math.min(W - 300 * s, fox.x + lead)), y: fox.y - 50 * s, z: 6 }, text, ms); mood("sly"); M.forEach(m => { face(m, "open", "smile"); pose(m, "belly"); });
        // Tiptoe, tiptoe, swish.
        const stop = prize.x - 165 * s; if (prize.i) prize.z = 4; const net = prop("net", 0, 0, 1, 8); let held = "up", way = 1;
        const carry = run(60000, () => { const k = fox.k; if (held === "up") { net.x = fox.x + way * 75 * s * k; net.y = fox.y - 60 * s * k; net.r = way * -20; net.k = k * .8; } else if (held === "full") { net.x = fox.x + way * 128 * s * k; net.y = fox.y - 78 * s * k; net.r = way * 4; net.k = k; prize.x = fox.x + way * 158 * s * k; prize.y = fox.y - 8 * s * k; prize.k = k * .62; prize.r = Math.sin(fox.x / 30) * 9; } net.el.firstElementChild.style.transform = way < 0 ? "scaleX(-1)" : ""; });
        await run(2300, p => { fox.x = -180 * s + (stop + 180 * s) * p; stride(p * 4, y, 1, 1, .25); }); await talk("Ooh! One for my collection!", 1300); [a, b].forEach(m => { m.lx = Math.sign(fox.x - m.x) * 5; });
        held = "swing"; await tween(net, { x: prize.x - 10 * s, y: y - 170 * s, r: 30, k: 1.25 }, 260); face(prize, "wide", "oh"); pose(prize, "up"); prize.z = 7; await wait(250); held = "full"; await wait(350);
        [a, b].forEach(m => { face(m, "wide", "open"); pose(m, "up"); }); say(a, "Hey! Put our friend down!", 1300); const x0 = fox.x; await run(1500, p => { fox.x = x0 + (W + 420 * s - x0) * p; stride(p * 4, y, 1, 1); });
        // Time for a snowball.
        const ballEl = document.createElement("div"); ballEl.className = "ap"; ballEl.innerHTML = bigSnowball; const left = Math.min(a.x, b.x), ball = addProp(ballEl, left + 150 * s, y, .2, 5), roll = (x, base, k) => { ball.r += (x - ball.x) / (98 * s * Math.max(.2, k)) * 57.3; ball.x = x; ball.k = k; ball.y = base - 100 * s * k; }; roll(ball.x, y, .2);
        await say(b, "Snowball!", 700); const bx = ball.x, order = a.x < b.x ? [b, a] : [a, b]; order.forEach(m => { m.z = 4; m.gait = 1; m.pace = 2; face(m, "open", "open"); pose(m, "out"); m.lx = 5; }); const from = order.map(m => m.x);
        await run(1700, p => { roll(bx + (W + 260 * s - bx) * p * p, y, .2 + 1 * p); order.forEach((m, i) => { m.x = Math.min(from[i] + (W + 300 * s - from[i]) * p * p, ball.x - (110 * ball.k + 60 + i * 130) * s); }); });
        // Back along the floor. The ball is catching up, and so is everybody's opinion of the plan.
        mood("shock"); way = -1; const pack = (fx, dir, base, k, size, p, near) => { fox.x = fx; stride(p * 7, base, k, dir); const gap = near * s * k + 98 * s * size; roll(fx - dir * gap, base, size); order.forEach((m, i) => { m.k = k; m.y = base; m.r = dir * 7; m.lx = dir * 5; m.x = ball.x - dir * (98 * s * size + (100 + i * 170) * s * k); }); };
        const full = 2.5 * f, tailEnd = (k, size) => (300 * k + 196 * size + 400 * k + 300) * s; fox.x = W + 300 * s; ball.x = fox.x; wait(900).then(() => talk("Eek!", 700, -W * .16)); await run(3400, p => pack(W + 260 * s * f - (W + 260 * s * f + tailEnd(f, full)) * p, -1, H, f, (1.2 + 1.3 * p) * f, p, 240 - 60 * p));
        // Past the scoreboard once more, and this time it gets her.
        way = 1; const big = 1.25, catchAt = home(prize.i).x - 60 * s, k0 = -260 * s; ball.x = k0 - 300 * s; order.forEach(m => { m.x = -900 * s; });
        await run(1700, p => pack(k0 + (catchAt - k0) * p, 1, y, 1, big, p, 200 - 150 * p)); held = "free"; prize.r = 0; prize.z = 7; const hp = home(prize.i); hop(prize, hp.x, y, 130 * s, 850, { k: 1 }).then(() => { prize.z = 3; face(prize, "happy", "open"); pose(prize, "up"); }); toss(net, W * .5, -160 * s, 60 * s, 800, 400).then(() => drop(net));
        // Boots, tail and all.
        fox.o = 0; ballEl.querySelector("[data-in]").innerHTML = `<g transform="translate(172 40) rotate(50)"><path d="M0 10V-34" stroke="${INK}" stroke-width="25"/><path d="M0 10V-34" stroke="#3b3357" stroke-width="18"/><path d="M-13 -44Q-14 -28 2 -28Q24 -30 26 -44Z" fill="#2f8f83" ${O}/></g><g transform="translate(200 92) rotate(88)"><path d="M0 10V-34" stroke="${INK}" stroke-width="25"/><path d="M0 10V-34" stroke="#3b3357" stroke-width="18"/><path d="M-13 -44Q-14 -28 2 -28Q24 -30 26 -44Z" fill="#2f8f83" ${O}/></g><path d="M36 160Q-30 190 -22 130Q-14 110 6 112Q4 136 40 140Z" fill="${FOX}" ${O}/>`;
        burst(ball.x + 90 * s, y - 100 * s, 10, "snow", .7); const b0 = ball.x, o0 = order.map(m => m.x), far = W + 300 * s; const steps = order.map(m => home(m.i).x);
        await run(1500, p => { roll(b0 + (far - b0) * p, y, big); order.forEach((m, i) => { m.x = Math.min(steps[i], o0[i] + (steps[i] - o0[i]) * Math.min(1, p * 1.2)); m.r = 0; }); }); order.forEach(m => { m.gait = 0; m.lx = 0; pose(m, "up"); face(m, "happy", "open"); });
        const poof = words("FLUMP!", W - 210 * s, y - 230 * s, "sign", 8); burst(W - 60 * s, y - 100 * s, 18, "snow", 1); await run(350, p => { card().style.transform = `translateY(${Math.sin(p * 20) * 6 * (1 - p)}px)`; }); card().style.transform = ""; await wait(600); drop(poof); heart(prize); heart(a);
        // She digs herself out.
        carry.done = true; drop(ball); fox.o = 1; mood("sly"); fox.x = W + 200 * s; const cap = prop("snow", 0, 0, 3.4, 9), fx = W - 230 * s, creep = async (to, ms) => { const c0 = fox.x; await run(ms, p => { fox.x = c0 + (to - c0) * p; stride(p * 3, y, 1, -1, .2); cap.x = fox.x - 10 * s; cap.y = fox.y - 128 * s; }); }; await creep(fx, 900); mood("shock"); await talk("I'll just take a photo.", 1300);
        await creep(W + 220 * s, 800); await say(prize, "Phew!", 900); await allHome();
      },

      // Turnip and Kettle need the stage. The monkeys get it back after one very strange song.
      async rockConcert() {
        const W = innerWidth, y = home(1).y, c = card(), letters = looseTitle(), make = (svg, x, up, z) => { const el = document.createElement("div"); el.className = "ap"; el.innerHTML = svg; const q = addProp(el, x, y - up * s, 1, z); return Object.assign(q, { up, get: n => el.querySelector(`[data-${n}]`) }); };
        const tx = home(1).x - 165 * s, kx = home(1).x + 195 * s, turnip = make(turnipSvg, -200 * s, 202, 5), kettle = make(kettleSvg, W + 260 * s, 160, 5); const talk = (q, text, ms) => say({ x: q.x, y: y - 330 * s, z: 6 }, text, ms);
        const strum = a => turnip.get("arm").setAttribute("transform", `translate(86 214) rotate(${a})`), guitar = a => turnip.get("gtr").setAttribute("transform", `translate(120 278) rotate(${-24 + a})`), nod = (a, stretch = 0) => { turnip.get("head").setAttribute("transform", `translate(131 ${178 - stretch}) rotate(${a})`); turnip.get("leaf").setAttribute("transform", `rotate(${-a * 1.6} 0 -118)`); };
        const drum = (l, r) => { kettle.get("al").setAttribute("transform", `translate(126 226) rotate(${l})`); kettle.get("ar").setAttribute("transform", `translate(254 226) rotate(${-r})`); }, bob = (a, up = 0) => kettle.get("head").setAttribute("transform", `translate(190 ${206 - up}) rotate(${a})`);
        const arrive = (q, x, ms, lean) => { const x0 = q.x; return run(ms, p => { q.x = x0 + (x - x0) * p; q.y = y - q.up * s - Math.abs(Math.sin(p * ms / 95)) * 13 * s; q.r = lean * Math.sin(p * ms / 95); }).then(() => { q.r = 0; q.y = y - q.up * s; }); };
        // Shoo!
        M.forEach(m => { face(m, "wide", "oh"); pose(m, "belly"); }); flicker(1); A.lx = B.lx = -5; C.lx = 5; await wait(500); arrive(turnip, home(0).x - 270 * s, 1100, 5); await arrive(kettle, home(2).x + 330 * s, 1100, 4); face(B, "wide", "sad");
        talk(turnip, "Shoo!", 900); run(900, p => { guitar(Math.sin(p * 25) * 16); }); await wait(350); talk(kettle, "Shoo! Shoo!", 900); await run(700, p => drum(Math.sin(p * 30) * 22, Math.cos(p * 30) * 22)); M.forEach(m => { m.z = 7; pose(m, "up"); m.gait = 1; m.pace = 2; face(m, "wide", "open"); });
        const gone = [-190 * s, W + 330 * s, W + 190 * s]; run(900, p => { guitar(-60 * Math.sin(p * Math.PI)); turnip.r = 12 * Math.sin(p * 18); }).then(() => { turnip.r = 0; }); burst(B.x, y - 20 * s, 8, "smoke", .5); await all([...M.map((m, i) => tween(m, { x: gone[i], r: i ? 14 : -14 }, 1000, linear)), wait(450).then(() => all([arrive(turnip, tx, 800, 4), arrive(kettle, kx, 800, 4)]))]); M.forEach(m => { m.gait = 0; m.r = 0; });
        // Two coloured spotlights from the holly, and the monkeys peeping in from the wings.
        const beam = document.createElement("div"), low = y + 12 * s; beam.className = "ap"; beam.innerHTML = `<svg width="${W / s}" height="${low / s}" viewBox="0 0 ${W} ${low}"><path data-b fill="#ff4fa3"/><path data-b fill="#4fd8ff"/></svg>`; const glow = addProp(beam, W / 2, low / 2, 1, 1), cones = beam.querySelectorAll("[data-b]"); glow.o = 0; tween(glow, { o: .34 }, 500);
        const sweep = run(60000, (e, p) => cones.forEach((n, i) => { const top = W * (i ? .72 : .28), foot = (i ? kx : tx) + Math.sin(p * 75 + i * 2) * 170 * s; n.setAttribute("d", `M${top - 8} 30H${top + 8}L${foot + 190 * s} ${low}H${foot - 190 * s}Z`); }));
        const wings = [[A, 55 * s, 10], [C, W - 55 * s, -10], [B, W - 190 * s, -6]]; wings.forEach(([m, x, r], i) => wait(500 + i * 250).then(() => { face(m, "wide", "smile"); pose(m, "belly"); m.z = 4; return tween(m, { x, r }, 500, outEase); }));
        await talk(kettle, "A-one, a-three, a-nine!", 1200); const NOISE = ["TWANG!", "CLONK!", "SKRONK!", "BLORP!", "PTANG!", "FWEEE!"], loud = shuffle(NOISE);
        for (let b = 0; b < 36; b++) {
          const beat = 320 - b * 4.5, solo = b >= 14 && b < 24, S = 10, // the song only ever speeds up
            on = b % 2 ? 1 : -1;
          if (b % 4 === 0) { const left = b % 8 === 0, q = words(loud[(b / 4) % loud.length], (left ? tx - 250 * s : kx + 290 * s), y - rnd(210, 300) * s, "sign", 8); q.k = .3; q.r = rnd(-12, 12); tween(q, { k: .85 }, 140).then(() => wait(500)).then(() => tween(q, { o: 0 }, 200)).then(() => drop(q)); }
          if (b % 2 === 0) rise(pick(["♪", "♫", "♩"]), pick([tx, kx]) + rnd(-120, 120) * s, y - 300 * s, 1200); else for (const d of [0, 14]) burst(kettle.x + (130 + d) * s, y - 270 * s, 2, "smoke", .6);
          if (b === 8) M.forEach(m => { face(m, "happy", "open"); });
          M.forEach((m, i) => { if (b >= 8) { pose(m, (b + i) % 2 ? "up" : "out", (b + i) % 2 ? "up" : "out", 140); m.y = y; } });
          await run(beat, p => {
            const hit = Math.sin(p * Math.PI), wind = solo ? (b - 14 + p) * 180 : 0; strum(solo ? wind : on * 20 * Math.cos(p * Math.PI)); guitar(on * 7 * hit); nod(on * 13 * hit, solo ? 40 * Math.sin((b - 14 + p) / S * Math.PI) : 0); turnip.x = tx + (solo ? Math.sin((b - 14 + p) / S * 6.283) * 80 * s : 0); turnip.y = y - turnip.up * s - hit * (b % 4 === 3 || b > 28 ? 38 : 9) * s; turnip.r = b > 28 ? on * 9 * hit : 0; kettle.r = b > 28 ? -on * 6 * hit : 0; kettle.y = y - kettle.up * s - (b > 28 ? hit * 26 * s : 0);
            drum(on > 0 ? 34 * hit : -6, on > 0 ? -6 : 34 * hit); bob(solo ? (b - 14 + p) * 72 : -on * 9 * hit, solo ? 20 : hit * 9); letters.forEach((q, i) => { q.y = q.hy - Math.abs(Math.sin(p * Math.PI)) * ((i + b) % 2 ? 11 : 2) * s; }); c.style.transform = `translateY(${hit * 2}px)`;
          });
        }
        c.style.transform = ""; letters.forEach(q => { q.y = q.hy; }); turnip.r = kettle.r = 0; turnip.x = tx; strum(-150); nod(-14); drum(-70, -70); bob(0, 16); const end = words("KA-BLOOEY!", (tx + kx) / 2, y - 330 * s, "sign", 8); end.k = .3; tween(end, { k: 1.15 }, 180); confetti(50); await wait(1200); drop(end); strum(0); nod(0); drum(0, 0); bob(0);
        await talk(turnip, "We are Turnip & Kettle!", 1300); talk(kettle, "Encore?", 900); await wait(700);
        // The monkeys know what to do with an encore.
        sweep.done = true; tween(glow, { o: 0 }, 400); flicker(0); M.forEach(m => { m.z = 7; m.r = 0; face(m, "wide", "smile"); pose(m, "out"); }); A.x = -150 * s; B.x = -330 * s; C.x = -510 * s; [A, B, C].forEach(m => { m.gait = 1; m.pace = 2; m.lx = 5; });
        const s0 = M.map(m => m.x), t0 = turnip.x, k0 = kettle.x; say({ x: 240 * s, y: y - 260 * s, z: 6 }, "Shoo! Shoo!", 1300);
        await run(2700, p => { M.forEach((m, i) => { const line = s0[i] + (W + 700 * s - s0[i]) * p; m.x = Math.min(line, home(m.i).x); if (m.x === home(m.i).x) m.gait = 0; }); const front = s0[0] + (W + 700 * s - s0[0]) * p + 150 * s; turnip.x = Math.max(t0, front); kettle.x = Math.max(k0, turnip.x + 330 * s); [turnip, kettle].forEach((q, i) => { if (q.x > (i ? k0 : t0)) { q.r = 8 + Math.sin(p * 60 + i) * 4; q.y = y - q.up * s - Math.abs(Math.sin(p * 50 + i)) * 12 * s; } }); });
        drop(turnip); drop(kettle); M.forEach(m => { m.gait = 0; m.lx = 0; m.z = 3; face(m, "happy", "smile"); pose(m, "hip"); });
        // But it was quite a good song.
        await wait(400); pose(B, "belly", "out"); face(B, "shut", "open"); rise("♫", B.x, y - 260 * s); await run(1200, p => { B.R = [176, 130, 128 + Math.sin(p * 38) * 14, 150 + Math.sin(p * 38) * 18, 14, 14, 10]; B.h = Math.sin(p * 19) * 12; }); B.h = 0; await say(B, "Twang!", 800);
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

      // A stray shot breaks the TV itself: the whole picture goes, page and all. The monkeys come up to the glass with their tools and swap the panel.
      async crackedScreen() {
        const golf = Math.random() < .5, [thrower, ducker, helper] = shuffle(M), W = innerWidth, H = innerHeight, y = home(1).y, ix = W * .46, iy = H * .4, big = Math.max(1, Math.min(4, H * .44 / (240 * s))), floor = H * .95;
        const p0 = pt(thrower, 170, 30), q = prop(golf ? "golf" : "snow", p0.x, p0.y, 1.6, 8); face(thrower, "happy", "open"); face(ducker, "open", "smile");
        if (golf) { const club = prop("club", 0, 0, 1, 5); pose(thrower, "belly", "across"); attach(club, thrower, 150, 168); q.x = thrower.x + 82 * s; q.y = y - 20 * s; await tween(club, { r0: 55 }, 500); await tween(club, { r0: -60 }, 90); wait(900).then(() => drop(club)); }
        else { await pose(thrower, "down", "up", 350); pose(thrower, "out", "out", 120); }
        // Straight at the viewer, getting bigger all the way.
        const x0 = q.x, y0 = q.y; tween(ducker, { sy: .6, sx: 1.12 }, 200); await run(620, p => { q.x = x0 + (ix - x0) * p; q.y = y0 + (iy - y0) * p - 200 * s * 4 * p * (1 - p) * .6; q.k = 1.6 + p * p * 11; q.r += 14; }); drop(q);
        const panel = brokenPanel(W, H, ix, iy), dead = addProp(panel.dead, W / 2, H / 2, 1, 9), glass = addProp(panel.glass, W / 2, H / 2, 1, 10), c = card(); dead.o = 0; burst(ix, iy, 16, "shard", 1.3, 13);
        // The picture cuts out, struggles back for a moment, then dies.
        wait(120).then(async () => { dead.o = .85; await wait(260); dead.o = .3; await wait(420); await tween(dead, { o: 1 }, 160); }); tween(ducker, { sy: 1, sx: 1 }, 200);
        await run(520, p => { const d = 1 - p; glass.x = dead.x = W / 2 + Math.sin(p * 50) * 12 * d; glass.y = dead.y = H / 2 + Math.cos(p * 43) * 9 * d; c.style.transform = `translate(${Math.sin(p * 50) * 12 * d}px,${Math.cos(p * 43) * 9 * d}px)`; }); c.style.transform = ""; dead.x = glass.x = W / 2; dead.y = glass.y = H / 2;
        M.forEach(m => { face(m, "wide", "oh"); pose(m, "hear"); }); await wait(1300);
        // Up to the glass, in front of the damage.
        const step = 250 * s * big, spots = [[ducker, ix - step], [helper, ix], [thrower, ix + step]]; M.forEach(m => { m.z = 14; pose(m, "down"); });
        await all(spots.map(async ([m, x], i) => { await wait(i * 160); await hop(m, x, floor, 50 * s, 700, { k: big }); m.ly = -4; })); pose(helper, "hat"); await say(thrower, "Uh-oh…", 900);
        const box = prop("toolbox", ix + step * .52, -90 * s * big, big, 15); await toss(box, ix + step * .52, floor - 62 * s * big, 0, 480, 0); run(260, p => { glass.y = H / 2 + Math.sin(p * 20) * 5 * (1 - p); }); M.forEach(m => face(m, "open", "smile")); await say(helper, "Tools!", 750);
        // First try: hit it.
        const hold = (name, m) => { const o = attach(prop(name, 0, 0, big * .95, 16), m, 172, 72); pose(m, "belly", "up"); return o; }, hammer = hold("hammer", helper), wrench = hold("wrench", ducker), drill = hold("drill", thrower); hammer.r0 = 20;
        for (let i = 0; i < 3; i++) { await tween(hammer, { r0: 45 }, 150); await tween(hammer, { r0: -45 }, 80); const at = pt(helper, 120, -8); burst(at.x, at.y, 7, "spark", .9, 17); run(300, p => { dead.o = 1 - .45 * Math.sin(p * Math.PI); dead.x = W / 2 + Math.sin(p * 40) * 10 * (1 - p); glass.x = dead.x; }); await wait(260); } face(ducker, "wide", "sad"); await say(ducker, "Not helping!", 800);
        // Then properly. Out come the four corner screws, and the broken glass drops off.
        const edge = 58 * s * big, corners = [[edge, edge], [edge, H - edge], [W - edge, edge], [W - edge, H - edge]], screws = corners.map(([x, yy]) => { const o = prop("screw", x, yy, big * 1.1, 12); o.o = 0; tween(o, { o: 1 }, 250); return o; }), lx = 200 * s * big, rx = W - 200 * s * big;
        drop(hammer); pose(helper, "hip"); [ducker, thrower].forEach(m => { face(m, "open", "smile"); }); await all([hop(ducker, lx, floor, 40 * s, 600), hop(thrower, rx, floor, 40 * s, 600)]); pose(thrower, "belly", "up"); pose(ducker, "belly", "up");
        const buzz = words("BZZZT!", rx - 40 * s, floor - 330 * s * big, "sign", 17); buzz.k = .8;
        await run(1300, p => { screws.forEach(o => { o.r = -p * 1100; o.k = big * (1.1 + p * .35); }); drill.r0 = Math.sin(p * 120) * 4; wrench.r0 = Math.sin(p * 26) * 38; buzz.r = Math.sin(p * 90) * 3; }); drop(buzz);
        screws.forEach((o, i) => toss(o, o.x + (i < 2 ? 60 : -60) * s, H + 90 * s, 50 * s, 700, 300)); face(helper, "wide", "oh"); pose(helper, "up"); await run(260, p => { glass.r = Math.sin(p * 9) * .8; });
        await tween(glass, { r: 7, y: H * 1.75 }, 800, fallEase); glass.o = 0; for (const f of [.2, .5, .8]) burst(W * f, H - 30 * s, 7, "shard", 1.2, 13); run(320, p => { dead.y = H / 2 + Math.sin(p * 24) * 8 * (1 - p); }); await say(helper, "Got it!", 700);
        // The new panel slides up from below, and the picture comes back with it.
        drill.o = wrench.o = 0; const el = document.createElement("div"); el.className = "ap"; el.style.cssText = `width:${W / s}px;height:${H / s}px;box-sizing:border-box;border:${9 / s}px solid #cfe6f2;background:linear-gradient(115deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.28) 38%,rgba(255,255,255,.1) 46%,rgba(255,255,255,0) 54%,rgba(255,255,255,.2) 62%,rgba(255,255,255,0) 68%)`;
        const pane = addProp(el, W / 2, H * 1.5, 1, 11), tag = words("NEW!", W * .72, H * 1.2, "sign", 12); tag.r = 8; await all([hop(ducker, ix - step, floor, 40 * s, 550), hop(thrower, ix + step, floor, 40 * s, 550)]); M.forEach(m => { pose(m, "up"); face(m, "shut", "sad"); m.ly = -4; }); say(helper, "Heave… ho!", 1500);
        const lift = v => { pane.y = H * (1.5 - v); tag.y = pane.y - H * .3; dead.el.style.clipPath = `inset(0 0 ${v * 100}% 0)`; }; let from = 0;
        for (const to of [.34, .68, 1]) { M.forEach(m => tween(m, { sy: .9 }, 160)); await wait(180); M.forEach(m => tween(m, { sy: 1.06 }, 420)); await run(460, p => lift(from + (to - from) * p), inOut); from = to; await wait(90); } drop(dead); drop(glass); M.forEach(m => { m.sy = 1; face(m, "open", "smile"); });
        // Screws back in, sticker off, done.
        drill.o = 1; pose(thrower, "belly", "up"); await hop(thrower, rx, floor, 40 * s, 520); screws.forEach((o, i) => { [o.x, o.y] = corners[i]; o.r = 0; o.k = big * 1.6; }); const again = words("BZZZT!", rx - 40 * s, floor - 330 * s * big, "sign", 17); again.k = .8;
        await run(950, p => { screws.forEach(o => { o.r = p * 1000; o.k = big * (1.6 - p * .5); }); drill.r0 = Math.sin(p * 90) * 4; again.r = Math.sin(p * 70) * 3; }); drop(again); toss(tag, W * .8, H + 120 * s, 120 * s, 800, 200).then(() => drop(tag));
        M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); }); drill.o = 0; burst(W * .5, H * .4, 12, "star", 1, 17); await run(500, p => { pane.o = 1 - p; screws.forEach(o => { o.o = 1 - p; }); }); await say(helper, "Good as new!", 1100);
        [drill, wrench].forEach(drop); tween(box, { o: 0 }, 300); await all(M.map((m, i) => { const h = home(m.i); return wait(i * 120).then(() => hop(m, h.x, h.y, 40 * s, 600, { k: 1 })); }));
      },

      async barbecue() {
        const h = home(1), y = h.y, [chef, e1, e2] = [...M.filter(m => m.who !== wearer), wearerOf()], x = h.x + Math.min(230 * s, innerWidth / 2 - 330 * s), grill = prop("grill", x, y - 82 * s, 1, 3); grill.o = 0; tween(grill, { o: 1 }, 350);
        chef.z = 4; await all([walk(chef, x + 165 * s, y, 420), walk(e1, x - 190 * s, y, 420), walk(e2, x - 330 * s, y, 420)]);
        const toque = attach(prop("toque", 0, 0, .1, 6), chef, 100, 18); await tween(toque, { k: 1 }, 220); const tongs = attach(prop("tongs", 0, 0, 1, 5), chef, 14, 118); pose(chef, "out", "hip"); face(chef, "happy", "open"); [e1, e2].forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.lx = 5; });
        let cooking = true; const puff = async () => { while (cooking) { const q = prop("smoke", x + rnd(-50, 50) * s, y - 150 * s, .4, 2); run(1700, p => { q.y -= 1.3 * s; q.x += Math.sin(p * 8) * .8 * s; q.k = .4 + p; q.o = .75 * (1 - p); }).then(() => drop(q)); await wait(230); } }; puff();
        const kinds = ["sausage", "shrimp", "sausage", "shrimp"], food = []; const slot = i => x + (i - 1.5) * 38 * s;
        for (let i = 0; i < 4; i++) { const p = pt(chef, -10, 90), q = prop(kinds[i], p.x, p.y, .9, 5); food.push(q); tween(tongs, { r0: 30 }, 120).then(() => tween(tongs, { r0: 0 }, 150)); await toss(q, slot(i), y - 142 * s, 90 * s, 420, -360); burst(q.x, q.y, 3, "spark", .8); }
        say(chef, "Sizzle, sizzle…", 1200); await run(1300, p => food.forEach((q, i) => { q.y = y - 142 * s - Math.abs(Math.sin(p * 22 + i)) * 4 * s; }));
        // The big flip, and a flare-up.
        await all(food.map((q, i) => wait(i * 90).then(() => toss(q, q.x, y - 142 * s, (190 + i * 20) * s, 850, 720)))); const flame = prop("flame", x, y - 185 * s, .2, 6); [chef, e1, e2].forEach(m => face(m, "wide", "oh")); pose(chef, "up"); tween(chef, { x: chef.x + 40 * s }, 200);
        await run(1000, p => { flame.k = Math.sin(p * Math.PI) * 1.7 + .1; flame.r = Math.sin(p * 40) * 5; flame.y = y - (150 + 45 * flame.k) * s; }); drop(flame); tween(chef, { x: chef.x - 40 * s }, 200); face(chef, "happy", "smile"); pose(chef, "out", "hip"); await say(chef, "Extra crispy!", 1000);
        const serve = async (m, q, first) => { m.busy = true; pose(m, "up", "up", 150); face(m, "happy", "open"); const p = pt(m, 100, 122); await toss(q, p.x, p.y, 150 * s, 650, 360); pose(m, "speak"); q.z = 6; for (let b = 0; b < 4; b++) { face(m, "happy", b % 2 ? "open" : "smile"); q.k -= .2; burst(p.x, p.y, 2, "crumb", 1); await wait(190); } drop(q); };
        await all([serve(e1, food[0]), wait(260).then(() => serve(e2, food[1]))]); await all([serve(e2, food[2]), wait(260).then(() => serve(chef, food[3]))]); cooking = false;
        [e1, e2, chef].forEach(m => { face(m, "happy", "open"); pose(m, "belly"); }); await say(e1, "Yum!", 1100); [toque, tongs].forEach(drop); await tween(grill, { o: 0 }, 350); await allHome(380);
      },

      // The drinks cart rolls in. One of them has a few too many.
      async drinksCart() {
        const h = home(1), y = h.y, tipsy = pick(M), pals = M.filter(m => m !== tipsy), x = h.x + Math.min(470 * s, innerWidth / 2 - 130 * s), cart = prop("cart", innerWidth + 160 * s, y - 76 * s, 1, 3), mugs = [-58, -20, 18, 56].map(dx => ({ q: prop("mug", cart.x + dx * s, y - 128 * s, 1, 4), dx }));
        M.forEach(m => { face(m, "wide", "smile"); pose(m, "belly"); m.lx = 5; }); await run(1500, e => { cart.x = innerWidth + 160 * s + (x - innerWidth - 160 * s) * e; mugs.forEach(m => { m.q.x = cart.x + m.dx * s; }); }, outEase); await say(B, "Drinks!", 700);
        const seat = [tipsy, ...pals]; await all(seat.map((m, i) => walk(m, x - (150 + i * 135) * s, y, 420)));
        await all(seat.map(async (m, i) => { const q = mugs[i].q, p = pt(m, 168, 160); pose(m, "belly", "across"); q.z = 6; await toss(q, p.x, p.y, 60 * s, 450, 0); attach(q, m, 168, 150); face(m, "happy", "open"); }));
        const hold = (m, up) => { const q = mugs[seat.indexOf(m)].q; return all([tween(q, up ? { ax: 118, ay: 112, r0: -50 } : { ax: 168, ay: 150, r0: 0 }, 260), tween(m, { R: up ? [170, 150, 136, 122, 15, 13, 0] : mirror(ARMS.across) }, 260)]); };
        await say(pals[0], "Cheers!", 900); await all(seat.map(m => hold(m, true))); await wait(500); await all(seat.map(m => hold(m, false)));
        pals.forEach(m => { face(m, "open", "smile"); m.lx = 5; }); const glow = attach(prop("blush", 0, 0, 1, 5), tipsy, 100, 112); glow.o = .3; // the others stop at one
        for (let i = 0; i < 3; i++) { await hold(tipsy, true); await wait(230); glow.o = .5 + i * .2; tipsy.h = [8, -10, 14][i]; await hold(tipsy, false); if (i !== 1) await say(tipsy, "Hic!", 430); else face(tipsy, "shut", "open"); }
        pals.forEach(m => { face(m, "wide", "oh"); }); const mug = mugs[0].q; mug.on = null; toss(mug, tipsy.x + 60 * s, y - 14 * s, 50 * s, 500, 90); tipsy.z = 5; pose(tipsy, "out"); face(tipsy, "happy", "open");
        const x0 = tipsy.x; tipsy.gait = 1; pals.forEach(m => tween(m, { x: m.x - 90 * s }, 500)); say(tipsy, "I love you guys!", 1500); await run(3000, p => { tipsy.x = x0 + Math.sin(p * 9.4) * 75 * s; tipsy.r = Math.sin(p * 13) * 17; tipsy.h = Math.sin(p * 9) * 18; }); tipsy.gait = 0;
        face(tipsy, "wide", "oh"); await run(700, p => { tipsy.r = tipsy.r * .8 + Math.sin(p * 30) * 5; }); await tween(tipsy, { r: 88, y: y - 40 * s }, 480, fallEase); burst(tipsy.x + 60 * s, y - 10 * s, 10); face(tipsy, "shut", "smile"); pose(tipsy, "belly"); await say(pals[0], "Oh dear.", 900);
        const zz = (async () => { for (let i = 0; i < 4; i++) { rise("z", tipsy.x + 110 * s, tipsy.y - 60 * s, 1500); await wait(450); } })(); const pal = pals[0]; await walk(pal, tipsy.x + 10 * s, y, 260); await zz;
        // Carried home.
        drop(glow); mugs.forEach(m => tween(m.q, { o: 0 }, 300)); tween(cart, { x: innerWidth + 200 * s }, 900); pose(pal, "up"); await tween(tipsy, { y: y - 215 * s, x: pal.x - 95 * s }, 450); pal.gait = 1; const px = pal.x, to = home(pal.i).x; await all([run(1700, p => { pal.x = px + (to - px) * p; tipsy.x = pal.x - 95 * s; }), goHome(pals[1], 260)]); pal.gait = 0;
        const th = home(tipsy.i); face(tipsy, "wide", "oh"); await tween(tipsy, { ...th, r: 0, h: 0 }, 600); face(tipsy, "shut", "sad"); pose(tipsy, "hear"); await say(tipsy, "Shh…", 900);
      },

      // Right up to the glass for a look at whoever is watching.
      async peerIntoTheRoom() {
        const r = document.querySelector(".tv .card").getBoundingClientRect(), H = innerHeight, [lead, l2, l3] = shuffle(M), size = f => H * f / (240 * s), cx = r.left + r.width * .5, big = Math.min(size(.8), r.width * .62 / (200 * s)), mid = big * .58;
        M.forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.lx = 0; }); await wait(300); face(lead, "wide", "oh"); await say(lead, "Hey…", 700);
        lead.z = 6; pose(lead, "down"); tween(lead, { tail: 0 }, 200); await hop(lead, cx, H * .8, 20 * s, 600, { k: big * .45 }); await wait(250); await tween(lead, { k: big, y: H + 70 * s * big }, 800);
        // Hands on the glass, a good look around, some breath on the screen.
        pose(lead, "up", "up", 300); face(lead, "open", "smile"); for (const [lx, h] of [[-9, -9], [9, 9], [-6, -5]]) { await tween(lead, { lx, h }, 500); await wait(450); }
        await tween(lead, { lx: 0, h: 0 }, 300); face(lead, "shut", "oh"); const fog = prop("fog", cx, H + 70 * s * big - 105 * s * big, big * .3, 7); fog.o = 0; await tween(fog, { o: .8, k: big * .75 }, 700); await wait(300);
        face(lead, "wide", "oh"); await run(1100, p => { lead.R = [165 + Math.sin(p * 24) * 10, 130, 118 + Math.sin(p * 24) * 30, 118, 16, 14, 0]; fog.o = .8 * (1 - p); }); drop(fog); pose(lead, "up", "belly"); face(lead, "happy", "open");
        const knock = async () => { for (let i = 0; i < 3; i++) { lead.L = [16, 110, 34, 40, 17, 17, 0]; c.style.transform = "translateY(2px)"; const p = pt(lead, 20, 10), t = words("tap", p.x, p.y, "", 8); await wait(110); lead.L = [16, 110, 26, 30, 15, 16, 0]; c.style.transform = ""; await wait(160); drop(t); } }, c = card(); await knock();
        const over = words(pick(["I can see you!", "There are people in there!", "Is this thing on?", "Nice sweaters!"]), cx, Math.max(60 * s, H + 70 * s * big - 275 * s * big), "sign", 8); over.k = Math.min(1.4, (r.width - 20) / (over.el.offsetWidth * s)); await wait(1200);
        // The others have to see this.
        [l2, l3].forEach((m, i) => { m.z = 5; tween(m, { tail: 0 }, 200); m.x = i ? r.right - 100 * s * mid : r.left + 95 * s * mid; m.y = H + 260 * s * mid; m.k = mid; pose(m, "hat", "hat", 1); face(m, "wide", "oh"); tween(m, { y: H + 60 * s * mid }, 500, outEase); }); drop(over);
        for (const lx of [-8, 8, 0]) { M.forEach(m => tween(m, { lx }, 350)); await wait(650); } M.forEach(m => { face(m, "happy", "open"); pose(m, "belly", "up"); });
        await run(1900, p => M.forEach(m => { m.R = [184, 110, 170 + Math.sin(p * 38) * 16, 34, 14, 16, 10]; m.h = Math.sin(p * 19) * 5; }));
        await all(M.map((m, i) => tween(m, { y: H + 330 * s * big }, 450, fallEase))); const hs = [0, 1, 2].map(home); M.forEach(m => { Object.assign(m, { k: 1, x: hs[m.i].x, y: -30 * s, h: 0, lx: 0 }); }); await all(M.map(async (m, i) => { await wait(i * 160); pose(m, "up"); await tween(m, { y: hs[m.i].y }, 480, fallEase); await tween(m, { sy: .8 }, 80); await tween(m, { sy: 1 }, 120); }));
      },

      // "Do No Evil", the fourth wise monkey, would like to join. There are only three spots.
      async fourthMonkey() {
        const y = home(1).y, W = innerWidth, d = guest(W + 90 * s, y), bag = attach(prop("suitcase", 0, 0, 1, 6), d, 172, 205), at = home(2).x + 170 * s; pose(d, "down"); face(d, "happy", "smile"); d.tail = 1;
        await walk(d, at, y, W / 3.6); bag.on = null; tween(bag, { x: at + 100 * s, y: y - 32 * s, r: 0 }, 200); [A, B, C].forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.lx = 5; }); await pose(d, "lap"); face(d, "happy", "open"); await say(d, "Hi! I'm Do No Evil!", 1700);
        face(A, "wide", "oh"); face(B, "wide", "oh"); face(C, "wide", "oh"); await say(B, "…", 800); [A, C].forEach((m, i) => { tween(m, { lx: i ? -5 : 5 }, 200); }); await wait(500); M.forEach(m => { m.lx = 5; face(m, "shut", "sad"); pose(m, "hip"); }); await say(B, "Get 'em!", 700); face(d, "wide", "oh"); pose(d, "up");
        // Cartoon rules: a ball of dust with things flying out of it.
        await all(M.map((m, i) => hop(m, at + (i - 1) * 40 * s, y, 90 * s, 420))); const cloud = prop("cloud", at, y - 100 * s, .3, 7), noise = ["POW!", "BONK!", "OOF!", "BIFF!", "WHAP!"]; tween(cloud, { k: 1.25 }, 200);
        const brawl = run(3600, p => { cloud.r = Math.sin(p * 60) * 9; cloud.x = at + Math.sin(p * 47) * 14 * s; cloud.sway = p; [d, ...M].forEach((m, i) => { const a = p * 26 + i * 1.57; m.x = at + Math.cos(a) * 75 * s; m.y = y - 30 * s + Math.sin(a) * 45 * s; m.r = Math.sin(a * 1.3) * 60; }); });
        for (let i = 0; i < 5; i++) { const q = words(noise[i], at + (i % 2 ? 150 : -150) * s, y - (150 + 30 * (i % 3)) * s, "sign", 8); q.r = i % 2 ? 10 : -10; q.k = .3; tween(q, { k: .8 }, 120).then(() => wait(330)).then(() => drop(q)); burst(cloud.x, cloud.y, 6, i % 2 ? "star" : "smoke", .7); await wait(680); } await brawl;
        // Out goes the visitor, suitcase and all.
        const dizzy = [0, 1, 2].map(() => prop("star", 0, 0, .6, 8)); d.z = 8; Object.assign(d, { x: at, y, r: 0 }); face(d, "shut", "oh"); pose(d, "out"); tween(cloud, { o: 0, k: 1.7 }, 350); M.forEach((m, i) => { m.r = 0; m.y = y; m.x = at - (330 - i * 110) * s; m.lx = 5; face(m, "shut", "smile"); pose(m, "hip"); });
        await run(1500, p => { d.r = Math.sin(p * 15) * 9; dizzy.forEach((q, i) => { const a = p * 14 + i * 2.1, c = pt(d, 100, 20); q.x = c.x + Math.cos(a) * 62 * s; q.y = c.y + Math.sin(a) * 16 * s; }); }); dizzy.forEach(drop);
        C.z = 9; await tween(C, { x: d.x - 85 * s, r: -16 }, 260); face(d, "wide", "oh"); burst(d.x - 30 * s, y - 50 * s, 6, "star", .7); tween(C, { r: 0 }, 200); toss(bag, W + 200 * s, y - 200 * s, 120 * s, 1000, 500); say(d, "Rude!", 900); const dx = d.x; await run(1000, p => { d.x = dx + (W + 220 * s - dx) * p; d.y = y - 4 * 150 * s * p * (1 - p); d.r = p * 720; });
        M.forEach(m => { face(m, "happy", "open"); }); await say(C, "And stay out!", 1000); for (let i = 0; i < 4; i++) { M.forEach(m => { m.L = [50, 180, (i % 2 ? 78 : 88), 170, 15, 13, 0]; m.R = [150, 180, (i % 2 ? 122 : 112), 175, 15, 13, 0]; }); await wait(170); }
        await allHome(300); M.forEach(m => { const r = REST[m.who]; pose(m, r.arms, r.arms, 150); face(m, r.eye, r.mouth); }); await wait(600); await say(B, "What fourth monkey?", 1500);
      },

      // A gloomy little potted tree cheers up once everyone dances with it.
      async gloomyTree() {
        const h = home(1), y = h.y, tx = h.x + 20 * s, el = document.createElement("div"); el.className = "ap";
        el.innerHTML = `<svg width="240" height="270" viewBox="0 0 240 270" stroke-linecap="round" stroke-linejoin="round"><g data-t><path d="M120 214V190" stroke="${INK}" stroke-width="16"/><path d="M120 44Q136 78 160 96Q150 100 142 99Q160 132 188 150Q174 156 160 153Q176 180 196 194Q120 214 44 194Q64 180 80 153Q66 156 52 150Q80 132 98 99Q90 100 80 96Q104 78 120 44Z" fill="#4f9d8f" ${O}/><path d="M92 112q10 8 20 4M136 172q14 6 26 0M66 180q12 6 24 2" stroke="#2f6f66" stroke-width="4" fill="none"/><g data-f></g><g transform="translate(120 34)"><circle r="19" fill="#d6223f" ${O}/><path d="M-10 -4q3 -8 10 -9" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/></g></g><path d="M70 208H170L158 264H82Z" fill="#d9783f" ${O}/><rect x="62" y="200" width="116" height="20" rx="6" fill="#e88f55" ${O}/><path d="M92 242l12 -10 12 10 12 -10 12 10 12 -10" stroke="#fff3df" stroke-width="5" fill="none"/></svg>`;
        const top = el.querySelector("[data-t]"), look = glad => { el.querySelector("[data-f]").innerHTML = glad ? `<path d="M96 142q7 -10 14 0M130 142q7 -10 14 0" stroke="${INK}" stroke-width="5" fill="none"/><path d="M104 156Q120 180 136 156Z" fill="#fff" ${O}/>` : `<circle cx="103" cy="140" r="6" fill="${INK}"/><circle cx="137" cy="140" r="6" fill="${INK}"/><path d="M94 126l14 -5M146 126l-14 -5" stroke="${INK}" stroke-width="4"/><path d="M107 168Q120 154 133 168" stroke="${INK}" stroke-width="5" fill="none"/>`; };
        // lean is in degrees, squash is 1 when standing tall.
        const bend = (lean, squash) => top.setAttribute("transform", `translate(120 212) rotate(${lean}) scale(${2 - squash} ${squash}) translate(-120 -212)`);
        look(false); bend(9, .8); const tree = addProp(el, tx, y - 128 * s, 1, 3); tree.o = 0; tween(tree, { o: 1 }, 400);
        const spots = [-300, -165, 215].map(d => tx + d * s); await all(M.map((m, i) => walk(m, spots[i], y, 260))); M.forEach(m => { face(m, "open", "sad"); pose(m, "belly"); m.lx = Math.sign(tx - m.x) * 5; m.ly = 2; }); await run(700, p => bend(9 + Math.sin(p * 12) * 3, .8)); await say(B, "Cheer up!", 900);
        M.forEach(m => { m.ly = 0; m.lx = 0; }); const beat = 300;
        const moves = [
          (m, b, on) => { pose(m, on ? "up" : "hip", on ? "hip" : "up", beat * .7); tween(m, { r: on ? 8 : -8, h: 0 }, beat * .7); face(m, "happy", "open"); },      // point to the sky, one side then the other
          (m, b, on) => { pose(m, "out", "out", beat * .6); hop(m, m.x, y, on ? 46 * s : 14 * s, beat * .9); face(m, "happy", "smile"); },                             // big hop, little hop
          (m, b, on) => { pose(m, on ? "hug" : "out", on ? "hug" : "out", beat * .7); tween(m, { sy: on ? .86 : 1.06 }, beat * .7); face(m, "open", "smile"); }        // squat and open up
        ];
        for (let b = 0; b < 30; b++) {
          const part = Math.floor(b / 6); if (b % 6 === 0) M.forEach(m => tween(m, { sy: 1, r: 0 }, 100));
          M.forEach((m, i) => moves[(i + part) % 3](m, b, b % 2 === 0));
          if (b % 2 === 0) { const p = above(M[(b / 2) % 3], 5); rise(pick(["♪", "♫"]), p.x + rnd(-30, 30) * s, p.y); }
          if (b === 14) look(true); // it can't help joining in
          const g = Math.max(0, Math.min(1, (b - 10) / 8)); run(beat * .9, p => bend(9 * (1 - g) + Math.sin((b + p) * Math.PI) * 13 * g, .8 + .2 * g + Math.sin((b + p) * Math.PI * 2) * .05 * g));
          await wait(beat);
        }
        bend(0, 1); M.forEach(m => { tween(m, { h: 0, r: 0, sy: 1 }, 200); face(m, "happy", "open"); pose(m, "up"); }); burst(tx, y - 230 * s, 12, "star", .7); await say(C, "Much better!", 1500);
        tween(tree, { o: 0 }, 400); await allHome();
      },

      // The scoreboard turns into a snowy hedge maze. One monkey gathers carrots while two snowmen give chase.
      async carrotMaze() {
        const r = document.querySelector(".tv .card").getBoundingClientRect(), W = r.width, H = innerHeight - 8 - r.top, cols = 15, cell = W / cols, rows = Math.max(5, Math.floor(H / cell / 2 - .5) * 2 + 1), top = r.top, tall = rows * cell;
        // Even rows are open paths. Odd rows hold hedges, with gaps to pass through.
        const hedges = []; for (let y = 1; y < rows; y += 2) for (const [a, b] of y % 4 === 1 ? [[0, 2], [4, 6], [8, 9], [11, 14]] : [[1, 4], [6, 8], [10, 13]]) hedges.push([a, b, y]);
        const open = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !hedges.some(([a, b, by]) => by === y && x >= a && x <= b), key = (x, y) => x + "," + y, carrots = {};
        for (let y = 0; y < rows; y += 2) for (const x of y % 4 ? [2, 12] : [5, 10, 14]) carrots[key(x, y)] = true;
        const el = document.createElement("div"); el.className = "ap"; const c = 40, at = n => n * c + c / 2, spot = (k, n) => { const [x, y] = k.split(",").map(Number); return `<g data-d="${k}" transform="translate(${at(x)} ${at(y)}) rotate(${n * 47 % 60 - 30})">${carrot}</g>`; };
        const carrot = `<path d="M-6 -7Q0 -11 6 -7L1 13Q0 15 -1 13Z" fill="#f08a2c" stroke="${INK}" stroke-width="1.5"/><path d="M0 -9l-5 -7M0 -9v-8M0 -9l5 -7" stroke="#3f8f4a" stroke-width="2.5" stroke-linecap="round"/>`;
        const hedge = ([a, b, y]) => { let o = ""; for (let i = 0; i <= (b - a) * 2 + 1; i++) { const x = a * c + 10 + i * 20; o += `<circle cx="${x}" cy="${y * c + 20}" r="13" fill="${i % 2 ? "#2f7d4f" : "#39905c"}"/><circle cx="${x - 2}" cy="${y * c + 13}" r="7" fill="#fff" opacity=".9"/>${i % 3 ? "" : `<circle cx="${x + 5}" cy="${y * c + 26}" r="2.6" fill="#d6223f"/>`}`; } return o; };
        el.innerHTML = `<svg width="${W / s}" height="${tall / s}" viewBox="0 0 ${cols * c} ${rows * c}"><rect width="100%" height="100%" rx="10" fill="#dcebf5"/>${hedges.map(hedge).join("")}${Object.keys(carrots).map(spot).join("")}<g data-g></g><g data-g></g><g data-c><circle cx="-14" cy="0" r="6" fill="${FUR}" stroke="${INK}" stroke-width="2"/><circle cx="14" cy="0" r="6" fill="${FUR}" stroke="${INK}" stroke-width="2"/><circle r="14" fill="${FUR}" stroke="${INK}" stroke-width="2"/><ellipse cy="4" rx="10" ry="8" fill="${SKIN}"/><circle cx="-4" cy="0" r="2" fill="${INK}"/><circle cx="4" cy="0" r="2" fill="${INK}"/><path d="M-4 6Q0 10 4 6" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M-13 -6Q-11 -19 0 -19Q11 -19 13 -6Z" fill="${RED}" stroke="${INK}" stroke-width="2"/><rect x="-14" y="-9" width="28" height="6" rx="3" fill="${WOOL}" stroke="${INK}" stroke-width="1.5"/><circle cy="-20" r="4" fill="${WOOL}" stroke="${INK}" stroke-width="1.5"/></g></svg>`;
        M.forEach(m => { face(m, "wide", "open"); m.ly = 4; }); await say(B, "Ooh, carrots!", 900);
        const board = addProp(el, r.left + W / 2, top + tall / 2, 1, 3); board.o = 0; const hero = el.querySelector("[data-c]"), men = [...el.querySelectorAll("[data-g]")];
        const snowman = (scarf, nose) => `<circle cy="7" r="12" fill="#fff" stroke="#5f7f96" stroke-width="2"/><circle cy="-9" r="9" fill="#fff" stroke="#5f7f96" stroke-width="2"/><path d="M-8 -2Q0 3 8 -2" stroke="${scarf}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-3.5" cy="-11" r="1.7" fill="${INK}"/><circle cx="3.5" cy="-11" r="1.7" fill="${INK}"/>${nose ? `<path d="M0 -9L11 -6L0 -5Z" fill="#f08a2c" stroke="${INK}" stroke-width="1"/>` : ""}<circle cy="6" r="1.5" fill="${INK}"/><circle cy="12" r="1.5" fill="${INK}"/>`;
        const scarves = ["#7b4fa3", "#2f8f83"], put = (n, x, y, lean = 0) => n.setAttribute("transform", `translate(${x} ${y}) rotate(${lean})`); men.forEach((g, i) => { g.innerHTML = snowman(scarves[i]); });
        put(hero, at(0), at(0)); men.forEach((g, i) => put(g, at(cols - 1), at(rows - 1 - i * 2)));
        // The three dive in and become the players.
        all(M.map(async (m, i) => { await wait(i * 120); m.z = 5; await hop(m, r.left + W * (.3 + i * .2), top + tall * .5, 40 * s, 520, { k: .3 }); m.x = -900; })); await tween(board, { o: 1 }, 600); await wait(350);
        const near = (x, y) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => open(a, b));
        const route = (from, goal) => { const seen = { [key(...from)]: null }, line = [from]; while (line.length) { const p = line.shift(); if (goal(p) && p !== from) { let q = p; while (seen[key(...q)] !== from) q = seen[key(...q)]; return q; } for (const n of near(...p)) if (!(key(...n) in seen)) { seen[key(...n)] = p; line.push(n); } } return from; };
        let me = [0, 0]; const foe = [0, 1].map(i => [cols - 1, rows - 1 - i * 2]), same = (a, b) => key(...a) === key(...b);
        const glide = (from, to, n, ms) => run(ms, p => [hero, ...men].forEach((g, i) => { const a = from[i], b = to[i]; put(g, at(a[0] + (b[0] - a[0]) * p), at(a[1] + (b[1] - a[1]) * p) - Math.abs(Math.sin((n + p) * Math.PI)) * 4, Math.sin((n + p) * Math.PI) * 7); }));
        for (let n = 0; n < 78 && Object.keys(carrots).length; n++) {
          const from = [me, ...foe]; me = route(me, p => carrots[key(...p)]);
          // The snowmen shuffle along at half speed, and never quite catch up.
          if (n % 2) foe.forEach((f, i) => { const q = route(f, p => same(p, me)); if (!same(q, me) && !same(q, foe[1 - i])) foe[i] = q; });
          await glide(from, [me, ...foe], n, 105); const k = key(...me);
          if (carrots[k]) { delete carrots[k]; el.querySelector(`[data-d="${k}"]`).remove(); }
        }
        // Cornered at last. All they ever wanted was a nose each.
        const side = near(...me), ends = [side[0], side[1] || side[0]]; for (let n = 0; n < 24 && !foe.every((f, i) => same(f, ends[i])); n++) { const from = [me, ...foe]; foe.forEach((f, i) => { if (!same(f, ends[i])) foe[i] = route(f, p => same(p, ends[i])); }); await glide(from, [me, ...foe], n, 90); }
        const shout = async (text, ms) => { const q = words(text, r.left + W / 2, top + tall * .45, "sign", 7); q.k = .3; await tween(q, { k: 1.3 }, 250); await wait(ms); drop(q); };
        await shout("Those are our noses!", 1300); men.forEach((g, i) => { g.innerHTML = snowman(scarves[i], true); }); await glide([me, ...foe], [me, ...foe], 0, 500); await shout("Carrots for everyone!", 1200);
        const hs = [0, 1, 2].map(home); M.forEach((m, i) => { m.x = r.left + W * (.3 + i * .2); m.y = top + tall * .5; m.k = .3; pose(m, "up"); face(m, "happy", "open"); m.ly = 0; }); tween(board, { o: 0 }, 500); await all(M.map((m, i) => hop(m, hs[i].x, hs[i].y, 60 * s, 700, { k: 1 }))); drop(board); await wait(500);
      },

      // Three little monkeys. The doctor has views on this.
      async jumpingOnTheBed() {
        const h = home(1), y = h.y, bed = prop("bed", h.x, y - 92 * s, 1, 3), deck = y - 92 * s, seats = shuffle(M); bed.o = 0; await tween(bed, { o: 1 }, 350); const on = new Set(M);
        M.forEach(m => { m.z = 4; face(m, "happy", "open"); pose(m, "up"); }); await all(M.map(m => hop(m, h.x + (m.i - 1) * 125 * s, deck, 80 * s, 520)));
        const jump = async (m, i) => { await wait(i * 170); while (on.has(m)) { bed.k = 1; await hop(m, m.x, deck, rnd(75, 120) * s, 520, {}); if (!on.has(m)) break; tween(bed, { y: y - 88 * s }, 60).then(() => tween(bed, { y: y - 92 * s }, 120)); } }; const loops = M.map(jump);
        const phone = attach(prop("phone", 0, 0, 1, 7), M[0], 100, 100); phone.on = null; phone.o = 0; phone.x = h.x + 390 * s; phone.y = y - 60 * s;
        for (let i = 0; i < 3; i++) {
          await wait(i ? 900 : 1500); const m = seats[i], side = i % 2 ? 1 : -1, tx = h.x + side * (340 + (i === 2 ? 130 : 0)) * s; on.delete(m); await loops[m.i]; m.z = 6; face(m, "wide", "oh"); pose(m, "out");
          await hop(m, tx, y, 110 * s, 620, { r: side * 180 }); burst(tx, y - 20 * s, 7, "star", .7); m.r = side * 90; m.y = y - 40 * s; face(m, "shut", "sad"); say(m, "Bonk!", 700); await wait(450); tween(m, { r: 0, y }, 350); pose(m, "hat"); attach(prop("bandage", 0, 0, 1, 7), m, 100, m.who === wearer ? 34 : 48);
        }
        phone.x = h.x; phone.y = y - 145 * s; phone.z = 5; await tween(phone, { o: 1 }, 200); for (let i = 0; i < 2; i++) { await run(420, p => { phone.r = Math.sin(p * 50) * 14; }); await wait(200); } phone.r = 0;
        const call = words("Doctor says: beds are for sleeping!", h.x, y - 262 * s, "sign", 7), fit = Math.min(.8, (innerWidth - 40) / (call.el.offsetWidth * s)); call.k = .2; await tween(call, { k: fit }, 250); await wait(2300); drop(call); await tween(phone, { o: 0 }, 200);
        M.forEach(m => { face(m, "open", "smile"); m.lx = Math.sign(h.x - m.x) * 5; pose(m, "belly"); }); await wait(700); M.forEach(m => { face(m, "happy", "open"); pose(m, "up"); m.lx = 0; }); await all(M.map(m => hop(m, h.x + (m.i - 1) * 125 * s, deck, 130 * s, 700)));
        await tween(bed, { y: y - 40 * s, r: 3 }, 160, fallEase); M.forEach(m => { m.y = y - 40 * s; face(m, "wide", "oh"); }); burst(h.x, y - 20 * s, 18, "smoke", .6); await say(B, "Oops.", 1000); all(props.map(q => tween(q, { o: 0 }, 350))); await allHome(300);
      },

      // The little cousin touches everything until Grandma comes looking.
      async littleCousin() {
        const W = innerWidth, y = home(1).y, kid = guest(-90 * s, y, "cousin"), owner = wearerOf(); kid.k = .78; kid.tail = 1; const left = home(0).x - 170 * s;
        M.forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.lx = -5; }); face(kid, "wide", "smile"); await walk(kid, left, y, W / 4); pose(kid, "up", "down"); await say(kid, "Ooh! What's this?", 1000);
        kid.z = 5; await walk(kid, owner.x - 95 * s, y, 420); await hop(kid, owner.x - 60 * s, y - 70 * s, 60 * s, 420); const hat = takeHat(), p = pt(kid, 100, 40); await toss(hat, p.x, p.y, 30 * s, 250, 0); attach(hat, kid, 100, 45); hat.k = .8; face(owner, "wide", "oh"); pose(owner, "hat"); face(kid, "happy", "open"); await hop(kid, home(2).x + 150 * s, y, 60 * s, 520);
        const bx = home(2).x + 290 * s, button = prop("button", bx, y - 34 * s, 1, 3), sign = words("Do not press", bx, y - 120 * s, "", 3); sign.k = .75; await wait(500); face(kid, "wide", "oh"); kid.lx = 6; await wait(600); pose(kid, "down", "out"); await walk(kid, bx - 85 * s, y, 200); pose(kid, "down", "out"); await wait(200);
        await tween(button, { k: .85 }, 90); tween(button, { k: 1 }, 150); flicker(1); confetti(50); M.forEach(m => { face(m, "wide", "open"); pose(m, "up"); hop(m, m.x, y, 60 * s, 450); }); face(kid, "happy", "open"); pose(kid, "up"); await hop(kid, kid.x, y, 80 * s, 480); await say(kid, "Again!", 700);
        M.forEach(m => face(m, "happy", "open")); for (let i = 0; i < 4; i++) { [...M, kid].forEach((m, j) => { if ((i + j) % 2) hop(m, m.x, y, 55 * s, 420); }); await wait(460); } flicker(0);
        const gran = prop("granny", W + 140 * s, y - 200 * s, 1, 6), stride = async (x, ms) => { const x0 = gran.x; await run(ms, p => { gran.x = x0 + (x - x0) * p; gran.r = Math.sin(p * ms / 110) * 3; gran.y = y - 200 * s - Math.abs(Math.sin(p * ms / 110)) * 8 * s; }); gran.r = 0; };
        await stride(bx + 95 * s, 1500); const call = attach(words("Bedtime, dear!", 0, 0), kid, 0, 0); call.on = null; call.x = gran.x; call.y = Math.max(50 * s, y - 440 * s); face(kid, "wide", "oh"); pose(kid, "speak"); await wait(1100); drop(call);
        hat.on = null; const back = hatSpot(owner); toss(hat, back.x, back.y, 60 * s, 600, 0).then(() => { wear(owner, hat); face(owner, "happy", "smile"); }); tween(sign, { o: 0 }, 300); tween(button, { o: 0 }, 300); await wait(300);
        // Dragged off backwards, heels down.
        pose(kid, "hug", "up"); face(kid, "shut", "open"); kid.z = 5; tween(kid, { r: -24 }, 250); M.forEach(m => { m.lx = 5; face(m, "open", "smile"); pose(m, "belly", "up"); }); const x0 = gran.x, k0 = kid.x, far = W + 330 * s - x0; say(kid, "Five more minutes!", 1300);
        await run(2600, p => { const e = p + Math.sin(p * 25) * .012; gran.x = x0 + far * e; gran.r = 5 + Math.sin(p * 25) * 3; kid.x = k0 + far * e; kid.r = -24 + Math.sin(p * 50) * 4; M.forEach(m => { m.R = [184, 110, 172 + Math.sin(p * 40) * 14, 34, 14, 16, 10]; }); if (Math.floor(p * 14) !== kid.puff) { kid.puff = Math.floor(p * 14); burst(kid.x - 20 * s, y - 70 * s, 2, "smoke", .3); } });
        await say(B, "Nice kid.", 1100);
      },

      // Something is in the water.
      async sharkAttack() {
        const W = innerWidth, H = innerHeight, [swimmer, w1, w2] = shuffle(M), left = document.querySelector(".tv .card").getBoundingClientRect(), deep = 118 * s, line = H - deep * .72, cx = left.left + left.width * .42;
        const el = document.createElement("div"); el.className = "ap"; const wide = W / s + 400, wave = (dy, amp) => { let d = `M0 ${dy}`; for (let x = 0; x < wide; x += 100) d += `q25 ${-amp} 50 0t50 0`; return d + `V260H0Z`; }; el.innerHTML = `<svg width="${wide}" height="260" viewBox="0 0 ${wide} 260"><path d="${wave(26, 24)}" fill="#2b86b8" opacity=".62"/><path d="${wave(42, 18)}" fill="#1c6a99" opacity=".6"/></svg>`;
        const sea = addProp(el, W / 2, H + 160 * s, 1, 6), tide = run(30000, (e, p) => { sea.x = W / 2 + Math.sin(p * 40) * 60 * s; }); await tween(sea, { y: line + 118 * s }, 900);
        const ring = prop("ring", 0, 0, 1, 5); ring.o = 0; swimmer.z = 4; face(swimmer, "happy", "open"); await say(swimmer, "Cannonball!", 800); pose(swimmer, "up"); await hop(swimmer, cx, line + 70 * s, 110 * s, 800); burst(cx, line, 12, "drop", 1); ring.o = 1; attach(ring, swimmer, 100, 168); swimmer.tail = 0;
        let afloat = true; const bob = run(30000, (e, p) => { if (afloat) { swimmer.y = line + 70 * s + Math.sin(p * 70) * 7 * s; swimmer.r = Math.sin(p * 55) * 5; } }); pose(swimmer, "out"); [w1, w2].forEach(m => { face(m, "open", "smile"); pose(m, "belly"); m.ly = 5; }); await wait(500);
        // The fin crosses once, then turns round and comes back faster.
        const fin = prop("fin", W + 80 * s, line + 2 * s, 1, 5), swim = (x, ms, ease = linear) => tween(fin, { x }, ms, ease), drum = async (list, gap) => { for (const t of list) { const q = words(t, Math.min(W - 140 * s, W * .5 + rnd(-90, 90) * s), line - 150 * s, "", 7); q.k = .8; await wait(gap); drop(q); } };
        swim(-90 * s, 3000); await drum(["swish…", "swish…", "swish…"], 760); [w1, w2].forEach(m => { face(m, "wide", "oh"); pose(m, "up"); hop(m, m.x, m.y, 40 * s, 400); }); await say(w1, "Shark!", 900); fin.el.firstElementChild.style.transform = "scaleX(-1)"; fin.x = -90 * s;
        face(swimmer, "open", "smile"); swim(cx - 260 * s, 1500, outEase); await drum(["swish swish", "swish swish", "swish swish"], 480); face(swimmer, "wide", "oh"); swimmer.lx = -6; await wait(300); await swim(cx - 60 * s, 350); fin.o = 0;
        afloat = false; ring.on = null; const shark = prop("shark", cx, H + 190 * s, 1.15, 5), sp = hangSpot(cx); pose(swimmer, "hang"); swimmer.z = 8; tween(swimmer, { ...sp, r: 0 }, 620, outEase); burst(cx, line, 18, "drop", 1.2);
        await tween(shark, { y: line - 105 * s }, 380, outEase); tween(ring, { o: 0, k: .3, y: shark.y - 60 * s }, 150); await say({ x: cx, y: shark.y - 80 * s }, "CHOMP!", 600); await tween(shark, { y: H + 200 * s }, 450, fallEase); burst(cx, line, 14, "drop", 1); swimmer.pv = -34; face(swimmer, "wide", "sad"); await swing(swimmer, 14, 2, 700);
        // It only wanted to say hello.
        const friend = prop("sharkhat", cx, H + 170 * s, 1.1, 5); await tween(friend, { y: line - 30 * s }, 700, outEase); const hi = words("Merry Christmas?", cx + 40 * s, line - 215 * s, "", 8); await wait(1500); drop(hi); M.forEach(m => face(m, "happy", "smile")); await say(w2, "Aww!", 800);
        await run(900, p => { friend.r = Math.sin(p * 25) * 8; }); tween(friend, { y: H + 200 * s }, 600); swimmer.pv = 239; swimmer.sw = 0; pose(swimmer, "up"); bob.done = true; await jumpHome(swimmer); await tween(sea, { y: H + 170 * s }, 700); tide.done = true;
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
      stopped = true; clearTimeout(timer); clearTimeout(blinkTimer); cancelAnimationFrame(raf); anims = []; layer.remove(); lights.innerHTML = lights.style.cssText = ""; flicker(0);
      removeEventListener("resize", onResize); removeEventListener("scroll", onScroll);
    }
    return { stop, update, play: next, names };
  }
  window.ANTICS = { start };
})();
