// Extracted bird animation layer from Birds.html (white ibis only, transparent canvas)

const R = (a, b) => a + Math.random() * (b - a);
const MAX_BIRDS = 5;

let containerEl = null;
let cv = null;
let ctx = null;
let W = 0;
let H = 0;
let dpr = 1;

const birds = [];
let rafId = 0;
let running = false;
let last = 0;
let T = 0;

function spawn(cx, cy, n, depth) {
  const d = depth || R(0.5, 1.3);
  const sc = Math.max(0.55, Math.min(1.2, W / 900));
  const s = d * sc;
  const v = 45 + d * 55;
  const fr = R(5.5, 8) * (1.1 - d * 0.2);

  for (let i = 0; i < n; i++) {
    if (birds.length >= MAX_BIRDS) break;
    const side = i % 2 ? 1 : -1;
    const k = Math.ceil(i / 2);
    const y = Math.max(
      H * 0.06,
      Math.min(H * 0.82, cy + side * k * R(12, 28) * s + R(-8, 8))
    );
    birds.push({
      x: cx - k * R(38, 70) * s,
      y,
      s: s * R(0.92, 1.08),
      v: v * R(0.96, 1.05),
      fr: fr * R(0.92, 1.08),
      ph: R(0, 6.28),
      bob: R(0, 6.28),
      d,
    });
  }
}

function initBirds() {
  birds.length = 0;
  const flockSizes = [5, 5, 4]; // 3 flocks, 14 birds total
  for (let i = 0; i < flockSizes.length; i++) {
    spawn(R(W * 0.05, W * 0.95), R(H * 0.12, H * 0.74), flockSizes[i]);
  }
}

function wing(sx, sy, L, f, col) {
  const tx = sx - 20;
  const ty = sy - L * f * 0.95;
  const g = ctx.createLinearGradient(sx, sy, tx, ty);
  g.addColorStop(0, col);
  g.addColorStop(0.6, col);
  g.addColorStop(1, "#3a2f45");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(sx + 9, sy);
  ctx.quadraticCurveTo(sx + 4, sy - L * f * 0.6, tx, ty);
  ctx.quadraticCurveTo(sx - 14, sy - L * f * 0.4, sx - 20, sy + 1);
  ctx.closePath();
  ctx.fill();
}

function drawBird(b, t) {
  const ph = b.ph + t * b.fr;
  const f = Math.sin(ph);
  const L = 34;
  const y = b.y + Math.sin(t * 0.8 + b.bob) * 6 * b.s;

  ctx.save();
  ctx.translate(b.x, y);
  ctx.scale(b.s, b.s);
  ctx.rotate(-0.05 + Math.cos(ph) * 0.04);
  ctx.globalAlpha = 0.78 + Math.min(0.22, b.d * 0.2);

  wing(6, -3, L, Math.sin(ph + 0.4), "#d3c6dc");

  ctx.strokeStyle = "#2f2638";
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-17, 2);
  ctx.lineTo(-46, 4.5);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-17, -3);
  ctx.lineTo(-31, 1);
  ctx.lineTo(-17, 3.5);
  ctx.fill();

  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(15, -1);
  ctx.quadraticCurveTo(25, -1, 29, -4.5);
  ctx.stroke();

  ctx.strokeStyle = "#2f2638";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(29, -4.5);
  ctx.lineTo(53, -1.5);
  ctx.stroke();

  ctx.fillStyle = "#2f2638";
  ctx.beginPath();
  ctx.arc(30, -4.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  wing(4, -3, L * 1.05, f, "#ffffff");
  ctx.restore();
}

function frame(now) {
  rafId = 0;
  if (!running || !ctx) return;

  const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
  last = now;
  T += dt;

  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  for (let i = 0; i < birds.length; i++) {
    const b = birds[i];
    b.x += (b.v * 0.75) * dt;
    if (b.x > W + 120) {
      b.x = -120 - R(0, 220);
      b.y = Math.max(H * 0.06, Math.min(H * 0.85, b.y + R(-50, 50)));
    }
    drawBird(b, T);
  }
  ctx.globalAlpha = 1;

  rafId = window.requestAnimationFrame(frame);
}

export function resize(width, height) {
  W = Math.max(1, Number(width) || 1);
  H = Math.max(1, Number(height) || 1);
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  if (!cv || !ctx) return;
  const pixelW = Math.max(1, Math.round(W * dpr));
  const pixelH = Math.max(1, Math.round(H * dpr));
  if (cv.width !== pixelW || cv.height !== pixelH) {
    cv.width = pixelW;
    cv.height = pixelH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  for (let i = 0; i < birds.length; i++) {
    birds[i].y = Math.max(H * 0.06, Math.min(H * 0.85, birds[i].y));
  }
}

export function init(container) {
  if (!container) return;
  destroy();

  containerEl = container;
  cv = document.createElement("canvas");
  cv.id = "birds-canvas";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2;";
  ctx = cv.getContext("2d", { alpha: true });
  containerEl.appendChild(cv);

  resize(containerEl.clientWidth || window.innerWidth, containerEl.clientHeight || 160);
  initBirds();
}

export function start() {
  if (!cv || running) return;
  running = true;
  last = performance.now();
  rafId = window.requestAnimationFrame(frame);
}

export function stop() {
  running = false;
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  last = 0;
}

export function destroy() {
  stop();
  birds.length = 0;
  if (cv && cv.parentNode) {
    cv.parentNode.removeChild(cv);
  }
  cv = null;
  ctx = null;
  containerEl = null;
}

export function getCount() {
  return birds.length;
}
