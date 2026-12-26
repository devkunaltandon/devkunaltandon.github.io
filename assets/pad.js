/* Three small tastes of Cursor Themes to try with a finger or a mouse. */
(() => {
"use strict";
const pad = document.getElementById("pad"), canvas = pad.querySelector("canvas"), win = pad.querySelector(".win"), g = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const duck = new Image();
duck.src = "/links/art/duck.webp";
let W, H, box, kind = "ducks", bits = [], heap = [], trail = [], ducks = [], at = null, touched = false, seen = false, running = 0, last = 0, demo = 0;

function size() {
  const r = pad.getBoundingClientRect(), w = win.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  if (r.width === W && r.height === H) return;
  [W, H] = [r.width, r.height];
  canvas.width = W * d; canvas.height = H * d;
  g.setTransform(d, 0, 0, d, 0, 0);
  box = {l: w.left - r.left, r: w.right - r.left, t: w.top - r.top};
  heap = new Float32Array(Math.ceil(W / 4) + 1);
  clear();
}
function clear() {
  bits = []; trail = []; heap.fill(0);
  ducks = [0, 1, 2, 3].map(i => ({x: -20 - i * 46, y: H - 34, left: false, step: i * 3}));
}
const ground = x => x > box.l && x < box.r ? box.t : H;
const cell = x => Math.max(0, Math.min(heap.length - 1, x / 4 | 0));

function drop(x, y, n, burst) {
  if (kind === "snow") for (let i = 0; i < n; i++) bits.push({x: x + (Math.random() - .5) * (burst ? 90 : 26), y: y + (Math.random() - .5) * (burst ? 50 : 16), vx: (Math.random() - .5) * 24, vy: 26 + Math.random() * 46, r: 1.4 + Math.random() * 2.6, p: Math.random() * 6});
  if (kind === "sparks") for (let i = 0; i < n * 2; i++) {
    const a = Math.random() * 6.283, v = (burst ? 190 : 80) * Math.sqrt(Math.random());
    bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, age: 0, life: .5 + Math.random() * .8, hue: 28 + Math.random() * 26});
  }
  if (bits.length > 700) bits.splice(0, bits.length - 700);
}
function move(x, y, burst) {
  if (at && !burst) {
    const far = Math.hypot(x - at.x, y - at.y), n = Math.min(12, Math.ceil(far / 9));
    for (let i = 1; i <= n; i++) drop(at.x + (x - at.x) * i / n, at.y + (y - at.y) * i / n, 1);
  } else drop(x, y, burst ? 26 : 2, burst);
  at = {x, y};
  wake();
}

function frame(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016);
  last = now;
  // Until someone touches it, it plays by itself for a short while.
  if (!touched && !still && demo < 9) {
    demo += dt;
    const x = W * (.5 + .42 * Math.sin(demo * 1.15 - 1.5)), y = H * (.3 + .17 * Math.sin(demo * 2.4));
    kind === "ducks" ? at = {x, y: H * (.5 + .3 * Math.sin(demo * 1.7))} : move(x, y);
  }
  g.clearRect(0, 0, W, H);
  let busy = !touched && !still && demo < 9;
  if (kind === "ducks") busy = walk(dt) || busy;
  else {
    bits = bits.filter(b => kind === "snow" ? fall(b, dt) : fly(b, dt));
    busy ||= bits.length > 0;
    if (kind === "snow") busy = settle(dt) || busy;
  }
  running = seen && busy && !document.hidden ? requestAnimationFrame(frame) : 0;
}
function fall(b, dt) {
  b.p += dt * 2.4; b.x += (b.vx + Math.sin(b.p) * 16) * dt; b.y += b.vy * dt;
  const i = cell(b.x), top = ground(b.x) - heap[i];
  // A flake lands only when it comes from above; under the window it falls on, hidden.
  if (b.y >= top && b.y < top + 14) {
    for (let k = -2; k <= 2; k++) if (heap[i + k] !== undefined && ground((i + k) * 4) === ground(b.x)) heap[i + k] = Math.min(34, heap[i + k] + b.r * (k ? .16 : .3));
    return false;
  }
  if (b.y > H + 5) return false;
  g.fillStyle = "#fff";
  g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
  return true;
}
function settle(dt) {
  let any = false;
  g.fillStyle = "#fff";
  for (const [from, to, y] of [[0, W, H], [box.l, box.r, box.t]]) {
    g.beginPath(); g.moveTo(from, y);
    for (let x = from; x <= to; x += 4) {
      const i = cell(x), own = ground(x) === y || (y === H && 0);
      if (own && heap[i] > 0) { heap[i] = Math.max(0, heap[i] - dt * .9); any = true; }
      g.lineTo(x, y - (own ? heap[i] : 0));
    }
    g.lineTo(to, y); g.fill();
  }
  return any;
}
function fly(b, dt) {
  b.age += dt; b.vy += 230 * dt; b.vx *= 1 - dt * 1.4;
  const x = b.x, y = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  const left = 1 - b.age / b.life;
  if (left <= 0) return false;
  g.strokeStyle = `hsl(${b.hue} 100% ${55 + left * 35}% / ${left})`;
  g.lineWidth = 1 + left * 1.6; g.lineCap = "round";
  g.beginPath(); g.moveTo(x - b.vx * .02, y - b.vy * .02); g.lineTo(b.x, b.y); g.stroke();
  return true;
}
function walk(dt) {
  let moving = false;
  if (!at) return false;
  ducks.forEach((d, i) => {
    const to = i ? ducks[i - 1] : at, dx = to.x - d.x, dy = to.y - d.y, far = Math.hypot(dx, dy), gap = i ? 40 : 6;
    if (far > gap) {
      const v = Math.min(far - gap, Math.min(260, 60 + far * 2) * dt);
      d.x += dx / far * v; d.y += dy / far * v;
      if (Math.abs(dx) > 3) d.left = dx < 0;
      if (v > .25) { d.step += v * .32; moving = true; }
    }
  });
  if (duck.complete && duck.naturalWidth) for (const d of [...ducks].sort((a, b) => a.y - b.y)) {
    const w = 60, h = w * 52 / 72;
    g.save(); g.translate(d.x, d.y); if (d.left) g.scale(-1, 1);
    const fw = duck.naturalWidth / 12;
    g.drawImage(duck, (d.step | 0) % 12 * fw, 0, fw, duck.naturalHeight, -w / 2, -h * .75, w, h);
    g.restore();
  } else return true;
  return moving;
}
function wake() { if (!running && seen) { last = performance.now(); running = requestAnimationFrame(frame); } }

const spot = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function begin() { if (!touched) { touched = true; pad.classList.add("used"); } }
pad.addEventListener("pointerdown", e => { begin(); at = null; move(...spot(e), true); site.tick(6); });
pad.addEventListener("pointermove", e => { if (e.pointerType === "mouse") begin(); if (e.pointerType === "mouse" || e.buttons || e.pressure) move(...spot(e)); });
for (const end of ["pointerup", "pointercancel", "pointerleave"]) pad.addEventListener(end, () => { if (kind !== "ducks") at = null; });

document.querySelectorAll("[data-pad]").forEach(b => b.addEventListener("click", () => {
  kind = b.dataset.pad;
  document.querySelectorAll("[data-pad]").forEach(o => o.setAttribute("aria-pressed", o === b));
  size(); clear(); at = null; site.tick(6);
  // Show at once what the choice does.
  if (kind === "ducks") at = {x: W * .5, y: H * .8};
  else for (const x of [.2, .5, .8]) drop(W * x, H * .2, 26, true);
  wake();
}));
addEventListener("resize", () => { size(); wake(); });
document.addEventListener("visibilitychange", wake);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { size(); wake(); } }).observe(pad);
duck.onload = wake;
size();
})();
