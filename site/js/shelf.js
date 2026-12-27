/* ==========================================================================
   Shelf — the hand-drawn line under "About me" with books, a record player
   and an espresso machine. Lines wobble a little so they look drawn by hand.
   ========================================================================== */

(() => {

/* ---------- Hand-drawn line helpers ---------- */
const INK = "#f3ecdf", BG = "#0a0a0a";
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function wobble(pts, closed, amp = 1.1, step = 6) {
  const out = [], n = pts.length, segs = closed ? n : n - 1;
  const phase = rnd() * 10, freq = 0.12 + rnd() * 0.1; let t = 0;
  for (let i = 0; i < segs; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay) || 1, k = Math.max(1, Math.ceil(len / step));
    const nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let j = 0; j < k; j++) {
      const f = j / k, off = amp * (Math.sin(t * freq + phase) * .75 + (rnd() - .5) * .5);
      out.push([ax + (bx - ax) * f + nx * off, ay + (by - ay) * f + ny * off]); t++;
    }
  }
  if (closed) { const [x0, y0] = out[0], [x1, y1] = out[1] || out[0];
    out.push([x0 + (rnd() - .5) * 1.6, y0 + (rnd() - .5) * 1.6]); out.push([x1 + (x1 - x0) * .6, y1 + (y1 - y0) * .6]); }
  else out.push(pts[n - 1]);
  return out;
}
function toD(p) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
    d += ` Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }
  const l = p[p.length - 1]; return d + ` L${l[0].toFixed(1)} ${l[1].toFixed(1)}`;
}
const L = (pts, { closed = true, amp = 1, w = 1.6, fill = "none", color = INK } = {}) =>
  `<path d="${toD(wobble(pts, closed, amp))}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40) => {
  const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; };
const rot = (pts, cx, cy, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const squiggle = (x, y, w) => { const p = []; for (let i = 0; i <= w; i += 4) p.push([x + i, y + Math.sin(i * .6) * 1.6]); return L(p, { closed: false, amp: .4, w: 1.2 }); };
const note = (x, y, double = false) =>
  `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="3.4" fill="${INK}" transform="rotate(-20 ${x} ${y})"/>` +
  L([[x + 4, y - 1], [x + 5, y - 22]], { closed: false, amp: .3, w: 1.4 }) +
  (double ? `<ellipse cx="${x + 16}" cy="${y - 4}" rx="4.5" ry="3.4" fill="${INK}" transform="rotate(-20 ${x + 16} ${y - 4})"/>` +
            L([[x + 20, y - 5], [x + 21, y - 26]], { closed: false, amp: .3, w: 1.4 }) +
            L([[x + 5, y - 22], [x + 21, y - 26]], { closed: false, amp: .3, w: 2.2 }) : "");

/* =========================================================
   Shelf under About me: books, record player, espresso machine
   ========================================================= */
function shelf() {
  const G = 240; let s = "";

  // --- books: a stack + some leaning ones + one lying open
  [[58, 300, 28], [72, 288, 24], [64, 294, 22], [80, 278, 26], [70, 284, 20]].reduce((top, [x1, x2, h]) => {
    const y = top - h; s += L(rect(x1, y, x2 - x1, h), { fill: BG, amp: .7 });
    s += L([[x1 + 8, y + 3], [x1 + 8, y + h - 3]], { closed: false, amp: .3, w: 1.1 });
    s += squiggle(x1 + 30 + rnd() * 40, y + h / 2, 40 + rnd() * 50);
    return y;
  }, G);
  s += L(rect(310, 112, 30, G - 112), { fill: BG, amp: .6 }) + squiggle(318, 150, 14);
  s += L(rot(rect(344, 118, 30, G - 118), 374, G, 14), { fill: BG, amp: .6 });
  s += L(rot(rect(372, 104, 30, G - 104), 402, G, 22), { fill: BG, amp: .6 });
  s += L([[445, G], [445, G - 14], [540, G - 14], [540, G]], { closed: false, amp: .5 });
  s += L([[438, G - 14], [462, G - 28], [492, G - 18], [522, G - 30], [548, G - 14]], { closed: false, amp: .6 });
  s += L([[492, G - 18], [492, G - 14]], { closed: false, amp: .2, w: 1.1 });

  // --- record player, lid open
  const rx = 620;
  s += L([[rx + 25, 165], [rx + 235, 165], [rx + 245, 72], [rx + 35, 78]], { fill: BG, amp: .8 });        // lid
  s += L(rect(rx + 120, 64, 30, 9), { fill: BG, amp: .3, w: 1.3 });                                        // handle
  s += L([[rx, 190], [rx + 210, 190], [rx + 240, 165], [rx + 30, 165]], { fill: BG, amp: .7 });            // top face
  s += L([[rx, 190], [rx + 210, 190], [rx + 210, G], [rx, G]], { fill: BG, amp: .7 });                     // front
  s += L([[rx + 210, 190], [rx + 240, 165], [rx + 240, 215], [rx + 210, G]], { fill: BG, amp: .6 });       // side
  for (let r = 0; r < 9; r++) s += L(ell(rx + 108, 178, 60 - r * 5, 10.5 - r * .8), { amp: .5, w: 1.2 }); // vinyl grooves
  s += L(ell(rx + 108, 178, 14, 3), { fill: BG, amp: .2, w: 1.1 });
  s += L([[rx + 200, 170], [rx + 170, 182], [rx + 160, 181]], { closed: false, amp: .3, w: 1.4 });         // tone arm
  s += L(rect(rx + 82, 210, 44, 11), { amp: .3, w: 1.2 });
  s += note(rx - 30, 118) + note(rx - 2, 92) + note(rx - 52, 150, true);

  // --- espresso machine
  const ex = 960;
  s += L([[ex + 30, 76], [ex + 110, 76], [ex + 122, 28], [ex + 18, 28]], { fill: BG, amp: .6 });          // hopper
  for (let i = 0; i < 22; i++) s += `<ellipse cx="${ex + 30 + rnd() * 80}" cy="${44 + rnd() * 26}" rx="2.6" ry="1.8" fill="${INK}" opacity=".85"/>`;
  s += L(rect(ex + 20, 126, 180, G - 126), { fill: BG, amp: .7 });                                         // body
  s += L(rect(ex, 76, 222, 52), { fill: BG, amp: .7 });                                                    // head unit
  s += `<circle cx="${ex + 24}" cy="${103}" r="5" fill="${INK}"/><circle cx="${ex + 46}" cy="${103}" r="3" fill="${INK}"/>`;
  s += L(ell(ex + 100, 101, 12, 12), { amp: .3, w: 1.3 }) + L([[ex + 100, 101], [ex + 100, 93]], { closed: false, amp: .1, w: 1.3 }) +
       L([[ex + 100, 101], [ex + 106, 104]], { closed: false, amp: .1, w: 1.3 });
  s += `<rect x="${ex + 146}" y="94" width="56" height="9" rx="4.5" fill="${INK}"/>`;
  s += `<circle cx="${ex + 160}" cy="117" r="2.6" fill="${INK}"/><circle cx="${ex + 176}" cy="117" r="2.6" fill="${INK}"/><circle cx="${ex + 192}" cy="117" r="2.6" fill="${INK}"/>`;
  [[ex + 40, -1], [ex + 132, 1]].forEach(([gx, dir]) => {
    s += L([[gx, 128], [gx + 50, 128], [gx + 46, 146], [gx + 4, 146]], { fill: BG, amp: .4 });
    s += L(dir < 0 ? [[gx + 4, 138], [gx - 48, 140], [gx - 50, 146], [gx + 4, 146]] : [[gx + 46, 138], [gx + 100, 140], [gx + 102, 146], [gx + 46, 146]],
           { fill: INK, amp: .4, w: 1.2 });
    s += L([[gx + 25, 146], [gx + 25, 158]], { closed: false, amp: .1, w: 2 });
  });
  s += L([[ex + 126, 186], [ex + 194, 186], [ex + 186, 218], [ex + 172, 226], [ex + 148, 226], [ex + 134, 218]], { fill: BG, amp: .5 }); // cup
  s += L(ell(ex + 124, 200, 10, 8, Math.PI * .45, Math.PI * 1.55, 16), { closed: false, amp: .3, w: 1.4 });
  s += L([[ex + 157, 168], [ex + 157, 180]], { closed: false, amp: .1, w: 1.4 });                          // drip
  s += L(rect(ex + 14, 226, 192, 14), { fill: BG, amp: .5 });                                              // drip tray

  // --- the shelf line, drawn last so it sits on top
  s += L([[0, G], [1200, G]], { closed: false, amp: 1.5, w: 1.8 });
  return s;
}
document.getElementById("shelf").innerHTML = shelf();

})();
