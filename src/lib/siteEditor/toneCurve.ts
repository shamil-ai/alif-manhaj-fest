import type { Pt } from "@/lib/siteEditor/types";

export interface PreparedMonotoneSpline {
  xs: number[];
  ys: number[];
  ms: number[];
}

/**
 * Prepares a Fritsch-Carlson Monotone Cubic Hermite Spline from control points
 * in 0..255 domain, normalized strictly to [0, 1].
 */
export function prepareMonotoneSpline(
  pts: Pt[] | undefined
): PreparedMonotoneSpline {
  if (!pts || pts.length === 0) {
    return { xs: [0, 1], ys: [0, 1], ms: [1, 1] };
  }

  const sorted = [...pts]
    .map((p) => ({
      x: Math.max(0, Math.min(1, p.x / 255)),
      y: Math.max(0, Math.min(1, p.y / 255)),
    }))
    .sort((a, b) => a.x - b.x);

  // Deduplicate strictly increasing x coordinates
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of sorted) {
    if (xs.length === 0 || p.x - xs[xs.length - 1] > 1e-4) {
      xs.push(p.x);
      ys.push(p.y);
    } else {
      ys[ys.length - 1] = p.y;
    }
  }

  const n = xs.length;
  if (n === 1) {
    return { xs, ys, ms: [0] };
  }

  const deltas: number[] = [];
  const hs: number[] = [];
  for (let k = 0; k < n - 1; k++) {
    const h = Math.max(1e-5, xs[k + 1] - xs[k]);
    hs.push(h);
    deltas.push((ys[k + 1] - ys[k]) / h);
  }

  const ms = new Array<number>(n).fill(0);
  ms[0] = deltas[0];
  ms[n - 1] = deltas[n - 2];

  for (let k = 1; k < n - 1; k++) {
    const dPrev = deltas[k - 1];
    const dNext = deltas[k];
    if (dPrev * dNext <= 0) {
      ms[k] = 0;
    } else {
      // Weighted harmonic mean for smooth, overshoot-free tangents
      const w1 = 2 * hs[k] + hs[k - 1];
      const w2 = hs[k] + 2 * hs[k - 1];
      ms[k] = (w1 + w2) / (w1 / dPrev + w2 / dNext);
    }
  }

  // Fritsch-Carlson monotonicity constraint
  for (let k = 0; k < n - 1; k++) {
    const d = deltas[k];
    if (Math.abs(d) < 1e-9) {
      ms[k] = 0;
      ms[k + 1] = 0;
      continue;
    }
    const alpha = ms[k] / d;
    const beta = ms[k + 1] / d;
    if (alpha < 0) ms[k] = 0;
    if (beta < 0) ms[k + 1] = 0;
    const sq = Math.max(0, alpha) ** 2 + Math.max(0, beta) ** 2;
    if (sq > 9) {
      const tau = 3 / Math.sqrt(sq);
      ms[k] = tau * Math.max(0, alpha) * d;
      ms[k + 1] = tau * Math.max(0, beta) * d;
    }
  }

  return { xs, ys, ms };
}

/**
 * Evaluates a prepared monotone spline at normalized x in [0, 1], returning [0, 1].
 */
export function evalPreparedSpline(
  spline: PreparedMonotoneSpline,
  x01: number
): number {
  const { xs, ys, ms } = spline;
  const n = xs.length;
  if (n === 0) return Math.min(1, Math.max(0, x01));
  if (n === 1) return Math.min(1, Math.max(0, ys[0]));

  const x = Math.min(1, Math.max(0, x01));
  if (x <= xs[0]) return Math.min(1, Math.max(0, ys[0]));
  if (x >= xs[n - 1]) return Math.min(1, Math.max(0, ys[n - 1]));

  let lo = 0;
  let hi = n - 2;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (x < xs[mid]) {
      hi = mid - 1;
    } else if (x > xs[mid + 1]) {
      lo = mid + 1;
    } else {
      lo = mid;
      break;
    }
  }

  const k = Math.max(0, Math.min(n - 2, lo));
  const h = Math.max(1e-5, xs[k + 1] - xs[k]);
  const t = (x - xs[k]) / h;
  const t2 = t * t;
  const t3 = t2 * t;

  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  const y = h00 * ys[k] + h10 * h * ms[k] + h01 * ys[k + 1] + h11 * h * ms[k + 1];
  return Math.min(1, Math.max(0, y));
}

/**
 * Evaluates a curve from raw Pt[] (0..255) at normalized x01 in [0, 1].
 */
export function evalMonotoneCurve(
  pts: Pt[] | undefined,
  x01: number
): number {
  if (!pts || pts.length < 2) return Math.min(1, Math.max(0, x01));
  return evalPreparedSpline(prepareMonotoneSpline(pts), x01);
}

/**
 * Builds an SVG path string in `0..size` pixel space (Y inverted: 0 at top, size at bottom).
 */
export function buildCurveSvgPath(
  pts: Pt[] | undefined,
  size: number,
  samples = 128
): string {
  const spline = prepareMonotoneSpline(pts);
  const parts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const x01 = i / samples;
    const y01 = evalPreparedSpline(spline, x01);
    const px = (x01 * size).toFixed(2);
    const py = ((1 - y01) * size).toFixed(2);
    parts.push(`${i === 0 ? "M" : "L"} ${px} ${py}`);
  }
  return parts.join(" ");
}
