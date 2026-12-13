// Extracted cloud animation layer from Moving Clouds.html (transparent layer, fixed default wind)

const NS = "http://www.w3.org/2000/svg";
const XL = "http://www.w3.org/1999/xlink";

const KINDS = [
  { id: "alif-cloud-a", r: 440 / 130, vb: "0 0 440 130" },
  { id: "alif-cloud-b", r: 4, vb: "0 0 400 100" },
  { id: "alif-cloud-c", r: 260 / 90, vb: "0 0 260 90" },
];

const LAYERS = [
  { w: [110, 200], v: [5, 9], y: [3, 38], z: 1, warm: 0.55 },
  { w: [230, 380], v: [12, 20], y: [16, 60], z: 2, warm: 0.8 },
  { w: [420, 680], v: [26, 38], y: [40, 84], z: 3, warm: 1 },
];

const COOL = { fill: [243, 232, 238], shade: [196, 164, 188], under: [205, 170, 190] };
const WARM = { fill: [253, 241, 218], shade: [238, 190, 140], under: [240, 196, 150] };

// Fixed default wind value (slider's default = 1, reduced motion = 0.25)
const DEFAULT_WIND = 0.25;

let containerEl = null;
let layerEl = null;
let defsSvg = null;
const clouds = [];

let W = 0;
let H = 0;
let rafId = 0;
let running = false;
let last = 0;

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function mix(a, b, t) {
  return (
    "rgb(" +
    Math.round(a[0] + (b[0] - a[0]) * t) +
    "," +
    Math.round(a[1] + (b[1] - a[1]) * t) +
    "," +
    Math.round(a[2] + (b[2] - a[2]) * t) +
    ")"
  );
}

function isReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function createDefsSvg() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;pointer-events:none;";

  svg.innerHTML =
    "<defs>" +
    '<symbol id="alif-cloud-a" viewBox="0 0 440 130">' +
    '<ellipse cx="220" cy="122" rx="120" ry="6" fill="var(--under-disabled)"/>' +
    '<path fill="var(--fill)" d="M0,112 C20,104 60,106 96,98 C100,76 132,64 160,76 C170,72 186,74 194,82 C200,40 250,10 308,14 C358,18 388,52 392,84 C404,76 424,78 440,92 C410,98 380,112 340,116 L40,116 C20,116 8,114 0,112 Z"/>' +
    '<ellipse cx="252" cy="58" rx="62" ry="24" fill="var(--shade)" opacity=".28"/>' +
    '<ellipse cx="150" cy="98" rx="52" ry="13" fill="var(--shade)" opacity=".3"/>' +
    "</symbol>" +
    '<symbol id="alif-cloud-b" viewBox="0 0 400 100">' +
    '<ellipse cx="200" cy="95" rx="90" ry="4" fill="var(--under-disabled)"/>' +
    '<path fill="var(--fill)" d="M0,84 C30,80 70,78 100,74 C108,52 140,44 166,56 C180,30 228,22 258,44 C280,34 318,40 324,62 C350,58 380,66 400,80 C360,88 320,90 280,90 L30,90 C14,90 4,88 0,84 Z"/>' +
    '<ellipse cx="212" cy="58" rx="52" ry="14" fill="var(--shade)" opacity=".3"/>' +
    "</symbol>" +
    '<symbol id="alif-cloud-c" viewBox="0 0 260 90">' +
    '<ellipse cx="130" cy="85" rx="60" ry="4" fill="var(--under-disabled)"/>' +
    '<path fill="var(--fill)" d="M0,74 C20,70 40,70 56,66 C60,44 92,36 112,50 C124,22 170,18 190,44 C212,40 236,50 238,64 C250,66 258,70 260,74 C230,80 200,80 180,80 L20,80 C10,80 3,78 0,74 Z"/>' +
    '<ellipse cx="132" cy="50" rx="34" ry="12" fill="var(--shade)" opacity=".3"/>' +
    "</symbol>" +
    "</defs>";

  return svg;
}

function shape(c) {
  const k = KINDS[Math.floor(Math.random() * KINDS.length)];
  const widthScale = Math.max(0.45, Math.min(1, W / 650));
  c.w = rnd(c.L.w[0], c.L.w[1]) * widthScale;
  c.h = c.w / k.r;
  c.v = rnd(c.L.v[0], c.L.v[1]);

  const maxY = Math.max(4, H - c.h * 0.9);
  const rawY = (rnd(c.L.y[0], c.L.y[1]) / 100) * H;
  c.y = Math.min(rawY, maxY);

  c.el.setAttribute("viewBox", k.vb);
  c.el.style.width = c.w.toFixed(1) + "px";
  c.el.style.height = c.h.toFixed(1) + "px";
  c.use.setAttribute("href", "#" + k.id);
  c.use.setAttributeNS(XL, "href", "#" + k.id);
}

function make(layerIdx) {
  const el = document.createElementNS(NS, "svg");
  el.style.cssText =
    "position:absolute;left:0;top:0;height:auto;overflow:visible;will-change:transform;pointer-events:none;";
  const use = document.createElementNS(NS, "use");
  el.appendChild(use);
  layerEl.appendChild(el);

  const c = { el, use, L: LAYERS[layerIdx], phase: rnd(0, 6.28), x: 0, y: 0, w: 0, h: 0, v: 0 };
  el.style.zIndex = String(c.L.z);
  shape(c);
  return c;
}

function updateCloudVisual(c, now, reduce) {
  const bob = reduce ? 0 : Math.sin((now / 1000) * 0.35 + c.phase) * (4 + c.h * 0.04);
  c.el.style.transform =
    "translate3d(" + c.x.toFixed(1) + "px," + (c.y + bob).toFixed(1) + "px,0)";
  let t = Math.min(1, Math.max(0, (c.x + c.w / 2) / W));
  t = Math.pow(t, 1.2) * c.L.warm;
  c.el.style.setProperty("--fill", mix(COOL.fill, WARM.fill, t));
  c.el.style.setProperty("--shade", mix(COOL.shade, WARM.shade, t));
  c.el.style.setProperty("--under-disabled", mix(COOL.under, WARM.under, t));
}

function frame(now) {
  rafId = 0;
  if (!running || !layerEl) return;

  const dt = last ? Math.min(Math.max((now - last) / 1000, 0.001), 0.05) : 1 / 60;
  last = now;

  const reduce = isReducedMotion();
  const wind = reduce ? 0.25 : DEFAULT_WIND;

  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i];
    c.x += c.v * wind * dt;
    if (c.x > W + 30) {
      shape(c);
      c.x = -c.w - rnd(0, 80);
    }
    updateCloudVisual(c, now, reduce);
  }

  rafId = window.requestAnimationFrame(frame);
}

export function resize(width, height) {
  W = Math.max(1, Number(width) || 1);
  H = Math.max(1, Number(height) || 1);
  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i];
    const maxY = Math.max(4, H - c.h * 0.9);
    if (c.y > maxY) c.y = maxY;
  }
}

export function init(container) {
  if (!container) return;
  destroy();

  containerEl = container;
  defsSvg = createDefsSvg();
  containerEl.appendChild(defsSvg);

  layerEl = document.createElement("div");
  layerEl.id = "clouds-canvas";
  layerEl.setAttribute("aria-hidden", "true");
  layerEl.style.cssText =
    "position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1;";
  containerEl.appendChild(layerEl);

  resize(containerEl.clientWidth || window.innerWidth, containerEl.clientHeight || 160);

  // 10 clouds across the 3 depth layers
  const counts = [
    [0, 4],
    [1, 4],
    [2, 2],
  ];
  const now = performance.now();
  const reduce = isReducedMotion();
  for (let p = 0; p < counts.length; p++) {
    const [layerIdx, count] = counts[p];
    for (let i = 0; i < count; i++) {
      const c = make(layerIdx);
      c.x = rnd(-c.w, W);
      updateCloudVisual(c, now, reduce);
      clouds.push(c);
    }
  }
}

export function start() {
if (!layerEl || running) return;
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
  clouds.length = 0;
  if (layerEl && layerEl.parentNode) {
    layerEl.parentNode.removeChild(layerEl);
  }
  if (defsSvg && defsSvg.parentNode) {
    defsSvg.parentNode.removeChild(defsSvg);
  }
  layerEl = null;
  defsSvg = null;
  containerEl = null;
}

export function getCount() {
  return clouds.length;
}
