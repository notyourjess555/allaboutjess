/* ==========================================================================
   Desk — a table you can turn around.

   Back view:  the lid of my laptop with my stickers on it.
   Front view: the screen. Click the screen to unlock it and open a link.

   How the "turning" works: every item has one fixed spot on the tabletop
   (u = left/right, v = far/near, measured from the screen side). Seeing the
   table from the other side just flips both: u -> -u, v -> -v. Flat things
   on the table are also rotated 180°, so you really see them from behind.
   ========================================================================== */

(() => {

/* ---------- 1. Settings ---------- */

const LINKS = [
  { label: "Seam Carving", href: "https://imageseamcrave.onrender.com", icon: "seam" },
  { label: "Lights Out",   href: "https://github.com/notyourjess555/Lights-Out-and-Away-We-Go", icon: "lights" },
  { label: "GitHub",       href: "https://github.com/notyourjess555", icon: "github" },
  { label: "LinkedIn",     href: "https://www.linkedin.com/in/jess-chan-66b35a3b2", icon: "linkedin" },
];

// Cut-outs from my own photos. Sizes are the PNG sizes, used for aspect ratio.
const IMG = {
  engineer:  { src: "assets/sticker-engineer.png",    w: 200, h: 190 },
  chill:     { src: "assets/sticker-chill-since.png", w: 200, h: 181 },
  uoft:      { src: "assets/sticker-uoft.png",        w: 255, h: 260 },
  palm:      { src: "assets/sticker-palm-rest.png",   w: 260, h: 106 },
  figBack:   { src: "assets/figure-back.png",         w: 130, h: 260 },
  figFront:  { src: "assets/figure-front.png",        w: 171, h: 158 },
};

const COLOR = {
  ink:    "#e8d6bd",   // cream lines of the table
  bg:     "#0a0a0a",
  screen: "#7d0d16",   // plain dark red screen
  screenText: "#f6dcd8",
};

// The tabletop ellipse (SVG units).
const TABLE = { cx: 400, cy: 480, rx: 330, ry: 85 };

// Where each item sits, seen from the screen side.
const ITEMS = [
  { id: "laptop",     u:  0.00, v: -0.15 },
  { id: "notebook",   u: -0.60, v:  0.72, rot: -12 },
  { id: "calculator", u:  0.80, v:  0.45, rot:  12 },
  { id: "coffee",     u: -0.84, v: -0.30 },
  { id: "arduino",    u:  0.66, v: -0.52, rot:   8 },
];

/* ---------- 2. Small helpers ---------- */

// Tabletop spot -> position on screen (+ a little perspective scaling).
function place(u, v) {
  return {
    x: TABLE.cx + u * TABLE.rx * 0.82,
    y: TABLE.cy + v * TABLE.ry * 0.75,
    scale: 0.9 + 0.1 * v,
  };
}

// An <image> with width w; height follows the picture's own shape.
function image(key, x, y, w, h = w * IMG[key].h / IMG[key].w) {
  return `<image href="${IMG[key].src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
}

// Objects with height (calculator, notebook, board): draw the top-down
// shape several times, each one a little higher, so it looks solid.
const SQUASH = 0.42; // how flat the tabletop looks from this angle

function solid(shape, { rot, z = 0, height, top, side, details = "" }) {
  const layer = (lift, fill, extra = "") =>
    `<g transform="translate(0 ${-lift}) scale(1 ${SQUASH}) rotate(${rot})">${shape(fill)}${extra}</g>`;
  let out = "";
  for (let k = 0; k < height; k += 0.6) out += layer(z + k, side);
  return out + layer(z + height, top, details);
}
const rect   = (x, y, w, h, r = 0) => fill => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (x, y, r)           => fill => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/* ---------- 3. Shared gradients ---------- */

const DEFS = `<defs>
  <linearGradient id="roseGold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#bf8b78"/><stop offset=".55" stop-color="#a7725f"/><stop offset="1" stop-color="#8f5e4d"/>
  </linearGradient>
  <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#a26f5c"/><stop offset="1" stop-color="#b98572"/>
  </linearGradient>
  <radialGradient id="screenGlow" cx=".5" cy=".4" r=".8">
    <stop offset="0" stop-color="#951420"/><stop offset="1" stop-color="${COLOR.screen}"/>
  </radialGradient>
  <linearGradient id="coffee" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c9a27a"/><stop offset=".28" stop-color="#8a5a37"/><stop offset="1" stop-color="#3a2214"/>
  </linearGradient>
  <linearGradient id="plastic" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".25" stop-color="#fff" stop-opacity=".05"/>
    <stop offset=".8" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/>
  </linearGradient>
</defs>`;

/* ---------- 4. The table (hand-drawn lines) ---------- */

// Seeded random numbers, so the wobble is the same every time it redraws.
let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Turn a list of points into a slightly wobbly pen line.
function wobble(points, { closed = false, amount = 1.4, step = 7 } = {}) {
  const out = [];
  const segments = closed ? points.length : points.length - 1;
  const phase = rand() * 10, freq = 0.12 + rand() * 0.1;
  let t = 0;
  for (let i = 0; i < segments; i++) {
    const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length];
    const len = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.ceil(len / step));
    const nx = -(by - ay) / len, ny = (bx - ax) / len;               // sideways direction
    for (let j = 0; j < n; j++, t++) {
      const off = amount * (Math.sin(t * freq + phase) * 0.75 + (rand() - 0.5) * 0.5);
      out.push([ax + (bx - ax) * j / n + nx * off, ay + (by - ay) * j / n + ny * off]);
    }
  }
  out.push(closed ? [out[0][0] + 3, out[0][1] + 1] : points[points.length - 1]);  // pen doesn't land exactly
  let d = `M${out[0][0].toFixed(1)} ${out[0][1].toFixed(1)}`;
  for (let i = 1; i < out.length - 1; i++) {
    const mx = (out[i][0] + out[i + 1][0]) / 2, my = (out[i][1] + out[i + 1][1]) / 2;
    d += ` Q${out[i][0].toFixed(1)} ${out[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return d + ` L${out[out.length - 1][0].toFixed(1)} ${out[out.length - 1][1].toFixed(1)}`;
}

// One pen stroke, plus a faint second pass beside it like a real sketch.
function pen(points, opts = {}) {
  const main  = `<path d="${wobble(points, opts)}" fill="${opts.fill || "none"}" stroke="${COLOR.ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ghost = `<path d="${wobble(points, { ...opts, amount: (opts.amount || 1.4) * 1.6 })}" fill="none" stroke="${COLOR.ink}" stroke-width="0.9" stroke-opacity=".35" stroke-linecap="round"/>`;
  return main + ghost;
}

const arc = (cx, cy, rx, ry, from, to, n = 56) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

function drawTable() {
  seed = 7;                                     // same lines in both views
  const { cx, cy, rx, ry } = TABLE;

  // a leg = two lines that start just under the top and spread outwards, with a little foot
  const leg = (x1, y1, x2, y2, w) =>
      pen([[x1 - w, y1], [x2 - w - 1, y2]], { amount: 0.9 })
    + pen([[x1 + w, y1], [x2 + w + 1, y2 + 1]], { amount: 0.9 })
    + pen([[x2 - w - 2, y2 + 0.5], [x2 + w + 2, y2 + 1.5]], { amount: 0.4 });

  return leg(255, 512, 222, 650, 4.5) + leg(545, 512, 578, 650, 4.5)      // back legs
       + leg(205, 540, 150, 700, 6)   + leg(595, 540, 650, 700, 6)        // front legs (angled out)
       + pen(arc(cx, cy + 13, rx - 1, ry, 0.04, Math.PI - 0.04), { amount: 1.6 })   // edge thickness
       + pen([[cx - rx, cy + 1], [cx - rx + 1, cy + 12]], { amount: 0.3 })
       + pen([[cx + rx, cy + 1], [cx + rx - 1, cy + 12]], { amount: 0.3 })
       + pen(arc(cx, cy, rx, ry, 0, Math.PI * 2, 72), { closed: true, amount: 2.2, fill: COLOR.bg });  // tabletop
}

/* ---------- 5. The laptop ---------- */

function laptopBack() {
  return `
    <rect x="-136" y="-208" width="272" height="206" rx="12" fill="url(#roseGold)"/>
    <rect x="-136" y="-208" width="272" height="206" rx="12" fill="url(#shine)"/>
    <path d="M-124 -2 H124" stroke="#6e4535" stroke-width="3" stroke-linecap="round"/>
    ${image("engineer", -122, -198, 58)}
    ${image("chill",     -55, -197, 58)}
    ${image("uoft",     -112, -112, 86)}
    ${image("figBack",    80, -262, 52)}`;
}

function laptopFront(unlocked) {
  return `
    ${laptopBase()}
    <rect x="-136" y="-276" width="272" height="205" rx="12" fill="url(#roseGold)"/>
    <rect x="-132" y="-272" width="264" height="197" rx="9" fill="#141212"/>
    <circle cx="0" cy="-268.5" r="1.3" fill="#333"/>
    <g data-screen="true">
      <rect x="-125" y="-265" width="250" height="178" rx="3" fill="url(#screenGlow)"/>
      ${unlocked ? desktop() : lockScreen()}
    </g>
    ${image("figFront", -110, -276 + 1.5 - 52 * IMG.figFront.h / IMG.figFront.w, 52)}`;
}

// Keyboard half of the laptop.
function laptopBase() {
  let keys = "";
  for (let row = 0; row < 6; row++) {
    const y = -64 + row * 5.3, half = 112 + row * 2.8;
    const count = row === 5 ? 9 : 14, keyW = (2 * half) / count;
    for (let k = 0; k < count; k++) {
      let w = keyW - 1.6;
      const x = -half + k * keyW;
      if (row === 5 && k === 3) { w = keyW * 3 - 1.6; k += 2; } // space bar
      keys += `<rect x="${x + 0.8}" y="${y}" width="${w}" height="${row === 0 ? 2.6 : 4}" rx="1" fill="#141110"/>`;
    }
  }
  return `
    <path d="M-150 -2 Q-150 4 -143 4 H143 Q150 4 150 -2 Z" fill="#7d5040"/>
    <path d="M-150 -2 L-136 -70 Q-135 -72 -132 -72 H132 Q135 -72 136 -70 L150 -2 Z" fill="url(#deck)"/>
    <path d="M-121 -33 L-117 -67 H117 L121 -33 Z" fill="#2a1e1a" opacity=".55"/>
    ${keys}
    <path d="M-44 -6 L-41 -28 H41 L44 -6 Z" fill="#c6917d" stroke="#94604e" stroke-width=".8"/>
    ${image("palm", 62, -25, 60, 18)}
    <rect x="-128" y="-74" width="256" height="5" rx="2" fill="#2b1d18"/>`;
}

function clock() {
  const now = new Date();
  return {
    date: now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
    time: `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`,
  };
}

function lockScreen() {
  const { date, time } = clock();
  return `
    <g font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" text-anchor="middle" fill="${COLOR.screenText}">
      <text x="0" y="-238" font-size="7.5" opacity=".8">${date}</text>
      <text x="0" y="-210" font-size="27" font-weight="600">${time}</text>
      <circle cx="0" cy="-132" r="8" fill="#f6dcd8" opacity=".85"/>
      <text x="0" y="-113" font-size="8">jessicaa.</text>
      <text x="0" y="-96" font-size="10" font-weight="600">click to unlock<animate attributeName="opacity" values=".55;1;.55" dur="2.4s" repeatCount="indefinite"/></text>
    </g>`;
}

function desktop() {
  const { time } = clock();
  const tile = 36, gap = 22, start = -(LINKS.length * tile + (LINKS.length - 1) * gap) / 2;
  const apps = LINKS.map((app, i) => {
    const x = start + i * (tile + gap), y = -200;
    return `
      <a class="app" href="${app.href}" target="_blank" rel="noopener">
        <rect class="tile" x="${x}" y="${y}" width="${tile}" height="${tile}" rx="9"
              fill="#ffffff1a" stroke="#f6dcd8" stroke-opacity=".5" stroke-width=".8"/>
        <g transform="translate(${x + tile / 2} ${y + tile / 2})">${ICON[app.icon]}</g>
        <text x="${x + tile / 2}" y="${y + tile + 11}" font-size="7.5" text-anchor="middle"
              fill="${COLOR.screenText}" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif">${app.label}</text>
      </a>`;
  }).join("");
  return `
    <rect x="-125" y="-265" width="250" height="15" rx="2" fill="#00000040"/>
    <text x="117" y="-254.3" font-size="9" font-weight="600" text-anchor="end" fill="${COLOR.screenText}"
          font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif">${time}</text>
    ${apps}
    <text x="0" y="-96" font-size="8" text-anchor="middle" fill="${COLOR.screenText}" opacity=".75"
          font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif">click the screen to lock · click the table to turn it</text>`;
}

// Simple line icons, centred on (0, 0), about 20 units wide.
const LINE = `fill="none" stroke="#f6dcd8" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"`;
const ICON = {
  seam: `<rect x="-7" y="-7" width="14" height="14" rx="1.5" ${LINE}/>
         <path d="M-6 5 L-2 -1 L1 2 L3 0 L6 5" ${LINE}/>
         <circle cx="3" cy="-3.5" r="1.4" fill="#f6dcd8"/>
         <path d="M-13 0 H-9 M-11 -2 L-9 0 L-11 2 M13 0 H9 M11 -2 L9 0 L11 2" ${LINE} stroke="#ffb3a8"/>`,
  lights: [-8, -4, 0, 4, 8].map(x => `<circle cx="${x}" cy="0" r="1.6" fill="#ff5a5a"/>`).join("")
        + `<rect x="-11" y="-4" width="22" height="8" rx="4" ${LINE}/>`,
  github: `<g transform="translate(-9 -9) scale(.75)"><path fill="#f6dcd8" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></g>`,
  linkedin: `<rect x="-9" y="-9" width="18" height="18" rx="3.5" ${LINE}/>
             <text x="0" y="4.2" font-size="10.5" font-weight="700" text-anchor="middle" fill="#f6dcd8" font-family="Arial, sans-serif">in</text>`,
};

/* ---------- 6. Things on the table ---------- */

function coffee(view) {
  const lean = view === "front" ? 1 : -1; // the straw leans the other way from behind
  const cupShape = "M-22 0 L-29 -74 H29 L22 0 Q0 3 -22 0 Z";
  return `
    <path d="${cupShape}" fill="url(#coffee)" opacity=".95"/>
    <path d="M-26.6 -50 Q-10 -54 0 -50 T26.6 -51 L29 -74 H-29 Z" fill="#0a0a0a" opacity=".55"/>
    <path d="M-25 -42 Q-8 -48 6 -40 T25 -44" fill="none" stroke="#e8cfae" stroke-width="2.2" opacity=".55" stroke-linecap="round"/>
    <rect x="-17" y="-47" width="14" height="13" rx="3" fill="#fff" opacity=".22" transform="rotate(-12 -10 -40)"/>
    <rect x="1"   y="-41" width="13" height="12" rx="3" fill="#fff" opacity=".18" transform="rotate(9 7 -35)"/>
    <rect x="-6"  y="-58" width="12" height="11" rx="3" fill="#fff" opacity=".14" transform="rotate(20 0 -52)"/>
    <path d="${cupShape}" fill="url(#plastic)" stroke="${COLOR.ink}" stroke-opacity=".55" stroke-width="1.2"/>
    <path d="M-24 -66 L-20 -8" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
    <line x1="${4 * lean}" y1="-66" x2="${17 * lean}" y2="-132" stroke="#1d1b1a" stroke-width="5" stroke-linecap="round"/>
    <path d="M-31 -74 Q0 -96 31 -74 Q0 -68 -31 -74 Z" fill="#fff" opacity=".12" stroke="${COLOR.ink}" stroke-opacity=".6" stroke-width="1.2"/>
    <ellipse cx="0" cy="-74" rx="31" ry="5" fill="none" stroke="${COLOR.ink}" stroke-opacity=".7" stroke-width="1.4"/>`;
}

function calculator(rot) {
  let keys = "";
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      const x = -23 + c * 12.5, y = -12 + r * 11;
      const color = (r === 4 && c === 3) ? "#e0802c" : "#e9e3d8";
      keys += `<rect x="${x}" y="${y}" width="9" height="7.5" rx="2" fill="${color}"/>`;
    }
  }
  return solid(rect(-32, -46, 64, 92, 8), {
    rot, height: 13, top: "#2b2826", side: "#4a4440",
    details: `<rect x="-32" y="-46" width="64" height="92" rx="8" fill="none" stroke="#6b625c" stroke-width="2"/>
              <rect x="-25" y="-39" width="50" height="19" rx="2.5" fill="#9fae95"/>${keys}`,
  });
}

function notebook(rot) {
  let rings = "", lines = "";
  for (let x = -38; x <= 38; x += 8) rings += `<ellipse cx="${x}" cy="-35" rx="2.6" ry="3.4" fill="none" stroke="#5a5450" stroke-width="2.2"/>`;
  for (let y = -20; y <= 26; y += 8) lines += `<rect x="-38" y="${y}" width="76" height=".9" fill="#c8b8a0"/>`;
  const pad = solid(rect(-46, -35, 92, 70, 3), { rot, height: 6, top: "#f1e6d4", side: "#cdbfa8", details: lines + rings });
  const pen = solid(rect(-40, -3, 70, 6, 3), {
    rot: rot - 28, z: 6, height: 4, top: "#2a2826", side: "#111",
    details: `<rect x="22" y="-3" width="8" height="6" rx="1" fill="#c9b89a"/>`,
  });
  return pad + pen;
}

function arduino(rot) {
  const on = { rot, z: 2.4 }; // parts sit on top of the board
  const pins = Array.from({ length: 14 }, (_, i) => `<rect x="${-18.5 + i * 4}" y="-27" width="1.6" height="2.4" fill="#d6b24a"/>`).join("");
  return solid(rect(-42, -30, 84, 60, 3), {
      rot, height: 2.4, top: "#1f6e78", side: "#13474e",
      details: `<rect x="-34" y="-22" width="70" height="44" fill="none" stroke="#5fb0b8" stroke-opacity=".35"/>
                <text x="8" y="17" font-size="6" fill="#bfe3e6" opacity=".7" font-family="Arial">UNO</text>`,
    })
    + solid(rect(-52, -20, 18, 15, 1), { ...on, height: 11, top: "#d8d8d8", side: "#8f8f8f" })               // USB port
    + solid(rect(-50, 8, 13, 13, 1),   { ...on, height: 9,  top: "#2a2a2a", side: "#111" })                  // power jack
    + solid(rect(-20, -28, 56, 4.5),   { ...on, height: 6,  top: "#1a1a1a", side: "#0b0b0b", details: pins }) // pin header
    + solid(rect(-6, 23.5, 40, 4.5),   { ...on, height: 6,  top: "#1a1a1a", side: "#0b0b0b" })               // pin header
    + solid(rect(-8, -9, 34, 11, 1),   { ...on, height: 3,  top: "#151515", side: "#050505" })               // chip
    + solid(circle(-27, 18, 4.2),      { ...on, height: 8,  top: "#cfcfcf", side: "#777" })                  // capacitors
    + solid(circle(-17, 18, 4.2),      { ...on, height: 8,  top: "#cfcfcf", side: "#777" });
}

/* ---------- 7. Drawing + clicks ---------- */

const svg = document.getElementById("desk");
let view = "back";      // "back" = stickers, "front" = screen
let unlocked = false;   // only matters in the front view

function drawItem(item) {
  const fromBack = view === "back";
  const u = fromBack ? -item.u : item.u;
  const v = fromBack ? -item.v : item.v;
  const rot = (item.rot || 0) + (fromBack ? 180 : 0);
  const p = place(u, v);

  const art = {
    laptop:     () => fromBack ? laptopBack() : laptopFront(unlocked),
    coffee:     () => coffee(view),
    calculator: () => calculator(rot),
    notebook:   () => notebook(rot),
    arduino:    () => arduino(rot),
  }[item.id]();

  return { depth: v, svg: `<g transform="translate(${p.x} ${p.y}) scale(${p.scale})">${art}</g>` };
}

function render() {
  const items = ITEMS.map(drawItem).sort((a, b) => a.depth - b.depth); // far things first
  svg.innerHTML = DEFS + drawTable() + items.map(i => i.svg).join("");
  svg.setAttribute("aria-label", view === "back"
    ? "My desk, seen from behind the laptop. Click to turn the table."
    : "My desk from the front. Click the screen to unlock it, or the table to turn it back.");
}

function turnTable() {
  view = view === "back" ? "front" : "back";
  unlocked = false;
  render();
}

svg.addEventListener("click", e => {
  if (e.target.closest("a")) return;                       // let app links open
  if (view === "front" && e.target.closest("[data-screen]")) {
    unlocked = !unlocked;                                  // click screen = lock / unlock
    render();
    return;
  }
  turnTable();
});
svg.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); turnTable(); }
});
document.querySelector(".flip-btn").addEventListener("click", turnTable);

setInterval(() => { if (view === "front") render(); }, 30000); // keep the clock right
render();

})();
