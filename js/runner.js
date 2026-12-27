/* ==========================================================================
   Runner — the little pixel game at the bottom of the page.

   When you first scroll down to it, it plays itself (demo mode: the apple
   jumps on its own) so people can see it's a game. Press space or tap to
   take over. Touch a cactus and it's game over; space / tap starts again.
   The best score is kept while the page is open.
   ========================================================================== */

(() => {

/* ---------- Settings ---------- */

const PIXEL   = 4;        // size of one sprite pixel
const GROUND  = 96;       // y of the ground line
const GRAVITY = 0.6;
const JUMP    = -11;
const SPEED   = 5;        // starting speed, grows slowly
const INK     = "#f3ecdf";
const GREY    = "#8c8780";

// Sprites: "#" = filled pixel.
const APPLE_A = ["....##......", ".....#.##...", "..########..", ".##########.", "############", "####.##.####",
                 "############", "############", ".##########.", "..########..", "...#....#...", "..#......#.."];
const APPLE_B = APPLE_A.slice(0, 10).concat(["....#..#....", "....#..#...."]);  // other running step
const CACTUS  = ["..##..", "..##.#", "#.##.#", "#.####", "####..", "..##..", "..##..", "..##.."];
const CLOUD   = ["....####....", "..##....##..", "##........##", "############"];

/* ---------- State ---------- */

const canvas = document.getElementById("run");
const hint = document.getElementById("run-hint");
const ctx = canvas.getContext("2d");
const runnerX = 60;

let width = 0;
let state = "ready";     // "ready" | "demo" | "running" | "over"
let y = 0, vy = 0;       // jump height (0 = on the ground) and speed
let cacti = [];
let cloudX = 0, groundShift = 0, frame = 0;
let score = 0, best = 0, speed = SPEED;
let visible = false, lastTime = 0;

/* ---------- Drawing ---------- */

function resize() {
  const box = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  width = box.width;
  canvas.width = box.width * dpr;
  canvas.height = box.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!cloudX) cloudX = width * 0.6;
}

function sprite(rows, x, top, color = INK, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === "#") ctx.fillRect(x + i * PIXEL, top + j * PIXEL, PIXEL, PIXEL);
  }));
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.clearRect(0, 0, width, 130);

  if (state !== "over") sprite(CLOUD, cloudX, 14, INK, 0.35);   // hide the cloud behind GAME OVER

  // ground line + little pebbles that scroll past
  ctx.fillStyle = INK;
  ctx.fillRect(0, GROUND, width, 2);
  for (let i = 0; i < 40; i++) {
    const x = ((i * 53 - groundShift) % width + width) % width;
    ctx.fillRect(x, GROUND + 8 + (i % 3) * 5, i % 2 ? 2 : 6, 2);
  }

  cacti.forEach(x => sprite(CACTUS, x, GROUND - CACTUS.length * PIXEL));

  const legs = state === "running" && y === 0 && Math.floor(frame / 6) % 2 ? APPLE_B : APPLE_A;
  sprite(legs, runnerX, GROUND - 12 * PIXEL + y, state === "over" ? GREY : INK);

  // score in the corner
  ctx.font = "11px ui-monospace, Menlo, monospace";
  ctx.fillStyle = "#f3ecdf88";
  ctx.textAlign = "right";
  const label = state === "demo" ? "DEMO" : String(score).padStart(5, "0");
  ctx.fillText(`HI ${String(best).padStart(5, "0")}  ${label}`, width - 4, 14);

  if (state === "over") {
    ctx.textAlign = "center";
    ctx.fillStyle = GREY;
    ctx.font = "bold 18px ui-monospace, Menlo, monospace";
    ctx.fillText("G A M E   O V E R", width / 2, 42);
    ctx.font = "12px ui-monospace, Menlo, monospace";
    ctx.fillText(`score ${score}`, width / 2, 62);
  }
}

/* ---------- Game logic ---------- */

function hitsCactus() {
  const appleLeft = runnerX + 8, appleRight = runnerX + 40, appleBottom = GROUND + y;
  return cacti.some(x => x < appleRight && x + 20 > appleLeft && appleBottom > GROUND - 28);
}

// In demo mode the apple jumps by itself when a cactus gets close.
function autoJump() {
  if (y === 0 && cacti.some(x => x > runnerX + 30 && x < runnerX + 30 + speed * 14)) vy = JUMP;
}

function step(now) {
  const playing = state === "running" || state === "demo";
  if (!visible || !playing) { lastTime = 0; return; }
  const dt = lastTime ? Math.min((now - lastTime) / 16.7, 3) : 1;   // 1 = one 60fps frame
  lastTime = now;

  frame += dt;
  if (state === "demo") autoJump();
  else { score += 1; speed = SPEED + score / 900; }

  vy += GRAVITY * dt;
  y = Math.min(0, y + vy * dt);
  if (y === 0) vy = 0;

  groundShift += speed * dt;
  cloudX -= 0.4 * dt;
  if (cloudX < -60) cloudX = width + 20;

  cacti = cacti.map(x => x - speed * dt).filter(x => x > -30);
  const last = cacti[cacti.length - 1];
  if ((last === undefined || last < width - 260 - Math.random() * 400) && Math.random() < 0.02) cacti.push(width + 10);

  if (state === "running" && hitsCactus()) {
    state = "over";
    best = Math.max(best, score);
    hint.textContent = "↑ press space or tap to play again";
    draw();
    return;
  }

  draw();
  requestAnimationFrame(step);
}

function start() {
  state = "running";
  y = 0; vy = 0; cacti = []; score = 0; speed = SPEED; lastTime = 0;
  hint.textContent = "↑ press space or tap to jump over the cacti";
  requestAnimationFrame(step);
}

function startDemo() {
  state = "demo";
  hint.textContent = "↑ it's a game! press space or tap to play";
  requestAnimationFrame(step);
}

// One button does everything: start, jump, restart.
function press() {
  if (state === "running") { if (y === 0) vy = JUMP; }
  else start();
}

/* ---------- Wiring ---------- */

canvas.addEventListener("click", press);
window.addEventListener("keydown", e => {
  if (!visible) return;                                   // don't steal space while reading the page
  if (e.code === "Space" || e.key === "ArrowUp") { e.preventDefault(); press(); }
});
window.addEventListener("resize", () => { resize(); draw(); });

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (!visible) return;
  if (state === "ready") startDemo();                                   // first visit: play itself
  else if (state === "running" || state === "demo") requestAnimationFrame(step);
}, { threshold: 0.3 }).observe(canvas);

resize();
draw();

})();
