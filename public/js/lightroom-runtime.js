/**
 * ============================================================================
 * ALIF 2K26 — Non-Destructive Lightroom Runtime (SVG Filter + Canvas2D HSL)
 * ============================================================================
 * Automatically evaluates `data-alif-lr` attributes and `.alif-adj-layer`
 * overlays on published pages without modifying source images.
 */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const HSL_BANDS = [
    { key: "red", centerHue: 0, width: 32 },
    { key: "orange", centerHue: 30, width: 28 },
    { key: "yellow", centerHue: 60, width: 30 },
    { key: "green", centerHue: 120, width: 45 },
    { key: "aqua", centerHue: 180, width: 38 },
    { key: "blue", centerHue: 235, width: 42 },
    { key: "purple", centerHue: 278, width: 34 },
    { key: "magenta", centerHue: 322, width: 34 },
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function parseLr(raw) {
    const s = {
      light: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0 },
      color: { temp: 0, tint: 0, vibrance: 0, saturation: 0 },
      hsl: {},
      curve: { rgb: [[0, 0], [255, 255]], red: [[0, 0], [255, 255]], green: [[0, 0], [255, 255]], blue: [[0, 0], [255, 255]] },
      effects: { texture: 0, clarity: 0, dehaze: 0, vignette: 0, grain: 0, blur: 0, backdropBlur: 0 },
      detail: { sharpening: 0, sharpRadius: 1, sharpDetail: 25, sharpMasking: 0, noiseReduction: 0, colorNr: 25 },
      splitTone: { highlightsHue: 45, highlightsSat: 0, shadowsHue: 215, shadowsSat: 0, balance: 0 },
    };
    HSL_BANDS.forEach((b) => {
      s.hsl[b.key] = { h: 0, s: 0, l: 0 };
    });
    if (!raw) return s;
    try {
      const p = JSON.parse(raw);
      if (p.light) Object.assign(s.light, p.light);
      if (p.color) Object.assign(s.color, p.color);
      if (p.hsl) {
        HSL_BANDS.forEach((b) => {
          if (p.hsl[b.key]) Object.assign(s.hsl[b.key], p.hsl[b.key]);
        });
      }
      if (p.curve) Object.assign(s.curve, p.curve);
      if (p.effects) Object.assign(s.effects, p.effects);
      if (p.detail) Object.assign(s.detail, p.detail);
      if (p.splitTone) Object.assign(s.splitTone, p.splitTone);
    } catch (_) {
      // Ignore malformed attribute
    }
    return s;
  }

  function buildCurveLut(points) {
    const lut = new Uint8Array(256);
    const sorted = (points || [[0, 0], [255, 255]])
      .map((p) => [clamp(p[0], 0, 255), clamp(p[1], 0, 255)])
      .sort((a, b) => a[0] - b[0]);
    if (sorted.length < 2) {
      for (let i = 0; i < 256; i++) lut[i] = i;
      return lut;
    }
    const n = sorted.length;
    const dx = [];
    const dy = [];
    const m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) {
      dx[i] = Math.max(1, sorted[i + 1][0] - sorted[i][0]);
      dy[i] = (sorted[i + 1][1] - sorted[i][1]) / dx[i];
    }
    m[0] = dy[0];
    m[n - 1] = dy[n - 2];
    for (let i = 1; i < n - 1; i++) {
      m[i] = dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) * 0.5;
    }
    for (let x = 0; x < 256; x++) {
      if (x <= sorted[0][0]) { lut[x] = sorted[0][1]; continue; }
      if (x >= sorted[n - 1][0]) { lut[x] = sorted[n - 1][1]; continue; }
      let seg = 0;
      while (seg < n - 2 && x > sorted[seg + 1][0]) seg++;
      const h = dx[seg];
      const t = (x - sorted[seg][0]) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      const val =
        (2 * t3 - 3 * t2 + 1) * sorted[seg][1] +
        (t3 - 2 * t2 + t) * h * m[seg] +
        (-2 * t3 + 3 * t2) * sorted[seg + 1][1] +
        (t3 - t2) * h * m[seg + 1];
      lut[x] = clamp(Math.round(val), 0, 255);
    }
    return lut;
  }

  function hslDegToRgb(deg) {
    const h = (((deg % 360) + 360) % 360) / 60;
    const x = 1 - Math.abs((h % 2) - 1);
    if (h < 1) return [1, x, 0];
    if (h < 2) return [x, 1, 0];
    if (h < 3) return [0, 1, x];
    if (h < 4) return [0, x, 1];
    if (h < 5) return [x, 0, 1];
    return [1, 0, x];
  }

  function buildToneLuts(s) {
    const r = new Float32Array(256);
    const g = new Float32Array(256);
    const b = new Float32Array(256);
    const expMult = Math.pow(2, clamp(s.light.exposure, -5, 5));
    const contrast = clamp(s.light.contrast, -100, 100) / 100;
    const hi = clamp(s.light.highlights, -100, 100) / 100;
    const sh = clamp(s.light.shadows, -100, 100) / 100;
    const wh = clamp(s.light.whites, -100, 100) / 100;
    const bl = clamp(s.light.blacks, -100, 100) / 100;
    const dehaze = clamp(s.effects.dehaze, -100, 100) / 100;

    const rgbC = buildCurveLut(s.curve.rgb);
    const rC = buildCurveLut(s.curve.red);
    const gC = buildCurveLut(s.curve.green);
    const bC = buildCurveLut(s.curve.blue);

    const hiRgb = hslDegToRgb(s.splitTone.highlightsHue);
    const shRgb = hslDegToRgb(s.splitTone.shadowsHue);
    const hiSat = clamp(s.splitTone.highlightsSat, 0, 100) / 100;
    const shSat = clamp(s.splitTone.shadowsSat, 0, 100) / 100;
    const bal = clamp(s.splitTone.balance, -100, 100) / 100;
    const pivot = clamp(0.5 - bal * 0.25, 0.2, 0.8);

    for (let i = 0; i < 256; i++) {
      let v = clamp((i / 255) * expMult, 0, 1);
      if (bl !== 0) v = clamp(v + bl * 0.22 * (1 - smoothstep(0, 0.32, v)), 0, 1);
      if (wh !== 0) v = clamp(v + wh * 0.24 * smoothstep(0.65, 1, v), 0, 1);
      if (sh !== 0) v = clamp(v + sh * 0.28 * Math.sin(clamp(v / 0.65, 0, 1) * Math.PI) * (1 - v), 0, 1);
      if (hi !== 0) v = clamp(v + hi * 0.28 * smoothstep(0.35, 1, v) * v, 0, 1);
      if (dehaze !== 0) {
        v = dehaze > 0
          ? clamp(Math.pow(clamp((v - 0.08 * dehaze) / (1 - 0.08 * dehaze), 0, 1), 1 + 0.22 * dehaze), 0, 1)
          : clamp(v + -dehaze * 0.18 * (1 - v), 0, 1);
      }
      if (contrast !== 0) {
        const k = contrast * 0.85;
        v = clamp(0.5 + (v - 0.5) * (1 + k) + k * 0.35 * Math.sin(v * Math.PI * 2), 0, 1);
      }

      const master = rgbC[clamp(Math.round(v * 255), 0, 255)];
      let rr = rC[master] / 255;
      let gg = gC[master] / 255;
      let bb = bC[master] / 255;

      if (hiSat > 0 || shSat > 0) {
        const lum = i / 255;
        const shW = (1 - smoothstep(0, pivot + 0.15, lum)) * shSat * 0.36;
        const hiW = smoothstep(pivot - 0.15, 1, lum) * hiSat * 0.36;
        rr = clamp(rr * (1 - shW - hiW) + shRgb[0] * shW + hiRgb[0] * hiW, 0, 1);
        gg = clamp(gg * (1 - shW - hiW) + shRgb[1] * shW + hiRgb[1] * hiW, 0, 1);
        bb = clamp(bb * (1 - shW - hiW) + shRgb[2] * shW + hiRgb[2] * hiW, 0, 1);
      }
      r[i] = rr;
      g[i] = gg;
      b[i] = bb;
    }
    return { r, g, b };
  }

  function buildColorMatrix(s) {
    const temp = clamp(s.color.temp, -100, 100) / 100;
    const tint = clamp(s.color.tint, -100, 100) / 100;
    const sat = clamp(s.color.saturation, -100, 100) / 100;
    const vib = clamp(s.color.vibrance, -100, 100) / 100;
    const dehaze = clamp(s.effects.dehaze, -100, 100) / 100;
    const satMult = clamp(1 + sat + vib * 0.45 + dehaze * 0.15, 0, 2.6);
    const rw = 0.2126, gw = 0.7152, bw = 0.0722;
    const sr = (1 - satMult) * rw, sg = (1 - satMult) * gw, sb = (1 - satMult) * bw;
    const rGain = 1 + temp * 0.24 + tint * 0.08;
    const gGain = 1 - tint * 0.18 + temp * 0.03;
    const bGain = 1 - temp * 0.24 + tint * 0.08;
    return [
      (sr + satMult) * rGain, sg * rGain, sb * rGain, 0, 0,
      sr * gGain, (sg + satMult) * gGain, sb * gGain, 0, 0,
      sr * bGain, sg * bGain, (sb + satMult) * bGain, 0, 0,
      0, 0, 0, 1, 0,
    ].map((n) => n.toFixed(4)).join(" ");
  }

  function rgbToHsl(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) * 0.5;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }

  function hue2rgb(p, q, t) {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  }

  function hslToRgb(hDeg, s, l) {
    const h = (((hDeg % 360) + 360) % 360) / 360;
    if (s <= 0) return [l, l, l];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
  }

  function hasPixelGrading(s) {
    return (
      HSL_BANDS.some((b) => s.hsl[b.key].h !== 0 || s.hsl[b.key].s !== 0 || s.hsl[b.key].l !== 0) ||
      s.effects.clarity !== 0 ||
      s.effects.texture !== 0 ||
      s.detail.noiseReduction > 0 ||
      s.detail.colorNr > 25
    );
  }

  function ensureDefs() {
    let svg = document.querySelector('svg[data-alif-lr-svg="1"]');
    if (!svg) {
      svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("data-alif-lr-svg", "1");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;";
      const defs = document.createElementNS(SVG_NS, "defs");
      svg.appendChild(defs);
      document.body.appendChild(svg);
    }
    return svg.querySelector("defs");
  }

  function buildFilter(fid, s, includeToneColor) {
    const defs = ensureDefs();
    let f = defs.querySelector("#" + fid);
    if (!f) {
      f = document.createElementNS(SVG_NS, "filter");
      f.setAttribute("id", fid);
      f.setAttribute("color-interpolation-filters", "sRGB");
      defs.appendChild(f);
    }
    f.innerHTML = "";
    if (includeToneColor) {
      const luts = buildToneLuts(s);
      const comp = document.createElementNS(SVG_NS, "feComponentTransfer");
      [["feFuncR", luts.r], ["feFuncG", luts.g], ["feFuncB", luts.b]].forEach(([tag, arr]) => {
        const fn = document.createElementNS(SVG_NS, tag);
        fn.setAttribute("type", "table");
        const vals = [];
        for (let i = 0; i < 256; i += 4) vals.push(arr[i].toFixed(3));
        vals.push(arr[255].toFixed(3));
        fn.setAttribute("tableValues", vals.join(" "));
        comp.appendChild(fn);
      });
      f.appendChild(comp);
      const cm = document.createElementNS(SVG_NS, "feColorMatrix");
      cm.setAttribute("type", "matrix");
      cm.setAttribute("values", buildColorMatrix(s));
      f.appendChild(cm);
    }
    if (s.detail.sharpening > 2) {
      const k = (s.detail.sharpening / 150) * (0.65 + (s.detail.sharpDetail / 100) * 0.65);
      const conv = document.createElementNS(SVG_NS, "feConvolveMatrix");
      conv.setAttribute("order", "3");
      conv.setAttribute("kernelMatrix", `0 ${(-k).toFixed(3)} 0 ${(-k).toFixed(3)} ${(1 + 4 * k).toFixed(3)} ${(-k).toFixed(3)} 0 ${(-k).toFixed(3)} 0`);
      conv.setAttribute("preserveAlpha", "true");
      f.appendChild(conv);
    }
    if (s.effects.blur > 0.05) {
      const gb = document.createElementNS(SVG_NS, "feGaussianBlur");
      gb.setAttribute("stdDeviation", clamp(s.effects.blur, 0, 40).toFixed(2));
      f.appendChild(gb);
    }
  }

  function applyPixelImage(el, s, fid) {
    const src = el.getAttribute("data-alif-custom-src") || el.currentSrc || el.getAttribute("src");
    if (!src) return;
    const loader = new Image();
    loader.crossOrigin = "anonymous";
    loader.onload = () => {
      try {
        const scale = Math.min(1, 1280 / Math.max(loader.naturalWidth || 1, loader.naturalHeight || 1));
        const w = Math.max(1, Math.round((loader.naturalWidth || 1) * scale));
        const h = Math.max(1, Math.round((loader.naturalHeight || 1) * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(loader, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const luts = buildToneLuts(s);
        const temp = clamp(s.color.temp, -100, 100) / 100;
        const tint = clamp(s.color.tint, -100, 100) / 100;
        const satAmt = clamp(s.color.saturation, -100, 100) / 100;
        const vibAmt = clamp(s.color.vibrance, -100, 100) / 100;
        const rGain = 1 + temp * 0.24 + tint * 0.08;
        const gGain = 1 - tint * 0.18 + temp * 0.03;
        const bGain = 1 - temp * 0.24 + tint * 0.08;

        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          let r = clamp(luts.r[d[i]] * rGain, 0, 1);
          let g = clamp(luts.g[d[i + 1]] * gGain, 0, 1);
          let b = clamp(luts.b[d[i + 2]] * bGain, 0, 1);
          if (satAmt !== 0 || vibAmt !== 0) {
            const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            const adj = 1 + satAmt + vibAmt * (1 - (Math.max(r, g, b) - Math.min(r, g, b))) * 0.9;
            r = clamp(lum + (r - lum) * adj, 0, 1);
            g = clamp(lum + (g - lum) * adj, 0, 1);
            b = clamp(lum + (b - lum) * adj, 0, 1);
          }
          let [hh, ss, ll] = rgbToHsl(r, g, b);
          if (ss > 0.02) {
            let dh = 0, ds = 0, dl = 0;
            for (let bi = 0; bi < HSL_BANDS.length; bi++) {
              const band = HSL_BANDS[bi];
              const ch = s.hsl[band.key];
              if (!ch || (ch.h === 0 && ch.s === 0 && ch.l === 0)) continue;
              let dist = Math.abs(hh - band.centerHue);
              if (dist > 180) dist = 360 - dist;
              if (dist < band.width) {
                const wCos = Math.cos((dist / band.width) * (Math.PI * 0.5));
                const wt = wCos * wCos;
                dh += (ch.h / 100) * 32 * wt;
                ds += (ch.s / 100) * wt;
                dl += (ch.l / 100) * 0.35 * wt;
              }
            }
            [r, g, b] = hslToRgb((hh + dh + 360) % 360, clamp(ss * (1 + ds), 0, 1), clamp(ll + dl * (0.2 + ss * 0.8), 0, 1));
          }
          d[i] = Math.round(r * 255);
          d[i + 1] = Math.round(g * 255);
          d[i + 2] = Math.round(b * 255);
        }
        ctx.putImageData(imgData, 0, 0);
        el.src = c.toDataURL("image/png");
        buildFilter(fid, s, false);
        el.style.filter = s.detail.sharpening > 2 || s.effects.blur > 0.05 ? `url(#${fid})` : "";
      } catch (_) {
        buildFilter(fid, s, true);
        el.style.filter = `url(#${fid})`;
      }
    };
    loader.src = src;
  }

  let seq = 0;
  function applyElement(el, raw) {
    if (!raw || !el) return;
    const s = parseLr(raw);
    const fid = "alif-lr-rt-" + (++seq);
    if (el.classList.contains("alif-adj-layer")) {
      buildFilter(fid, s, true);
      const parts = [`url(#${fid})`];
      if (s.effects.backdropBlur > 0.05) parts.push(`blur(${s.effects.backdropBlur.toFixed(1)}px)`);
      el.style.backdropFilter = parts.join(" ");
    } else if (el.tagName === "IMG" && hasPixelGrading(s)) {
      applyPixelImage(el, s, fid);
    } else {
      buildFilter(fid, s, true);
      el.style.filter = `url(#${fid})`;
      if (s.effects.backdropBlur > 0.05) {
        el.style.backdropFilter = `blur(${s.effects.backdropBlur.toFixed(1)}px)`;
      }
    }
    if (s.effects.vignette !== 0) {
      const host = el.id === "portrait-bg" || el.id === "scene-canvas" ? document.getElementById("scene-backdrop") || el.parentElement : el.tagName === "IMG" ? el.parentElement : el;
      if (host) {
        const vig = document.createElement("div");
        const alpha = (Math.abs(s.effects.vignette) / 100) * 0.85;
        const col = s.effects.vignette < 0 ? `rgba(0,0,0,${alpha.toFixed(2)})` : `rgba(255,255,255,${alpha.toFixed(2)})`;
        vig.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:8;border-radius:inherit;background:radial-gradient(ellipse at center, transparent 42%, ${col} 100%);`;
        host.appendChild(vig);
      }
    }
  }

  function applyAll() {
    document.querySelectorAll("[data-alif-lr]").forEach((el) => {
      applyElement(el, el.getAttribute("data-alif-lr"));
    });
    const backdrop = document.getElementById("scene-backdrop");
    if (backdrop) {
      const birdsRaw = backdrop.getAttribute("data-alif-lr-birds");
      const birdsEl = document.getElementById("birds-canvas");
      if (birdsRaw && birdsEl) applyElement(birdsEl, birdsRaw);
      const cloudsRaw = backdrop.getAttribute("data-alif-lr-clouds");
      const cloudsEl = document.getElementById("clouds-canvas");
      if (cloudsRaw && cloudsEl) applyElement(cloudsEl, cloudsRaw);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyAll);
  } else {
    applyAll();
  }
  window.addEventListener("alif-moving-layers-ready", () => {
    setTimeout(applyAll, 200);
  });
})();
