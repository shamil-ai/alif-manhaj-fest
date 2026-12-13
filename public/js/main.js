(() => {
  "use strict";

  const LANDSCAPE_FRAMES = window.LANDSCAPE_FRAMES || 130;
  const LANDSCAPE_KEYFRAMES = window.LANDSCAPE_KEYFRAMES || [0.041, 0.329, 0.560, 0.971];
  const PORTRAIT_ANCHORS = [0.04, 0.33, 0.58, 0.93];
  const PORTRAIT_BG_URL = "assets/scroll_background_1620_mobile_nobirds.webp";
  const SKY_LAYER_HEIGHT_RATIO = 0.22;

  const HOLD_DRIFT = 0.015;
  const LANDSCAPE_TAU = 0.08;
  const PORTRAIT_TAU = 0.55;
  const MIN_TRAVEL_SECONDS = 0.35;
  const ORIENTATION_DEBOUNCE_MS = 150;
  const MODE_FADE_MS = 220;

  const scheduleRaf =
    typeof window.requestAnimationFrame === "function"
      ? (cb) => window.requestAnimationFrame(cb)
      : (cb) => window.setTimeout(() => cb(Date.now()), 16);

  // Landscape scroll layout: 4 holds (50+50+50+110) + 3 travels (3*75) = 485vh
  const LANDSCAPE_TIMELINE = {
    totalVh: 485,
    travelVh: 75,
    hold1End: 50 / 485,
    hold2Start: 125 / 485,
    hold2End: 175 / 485,
    hold3Start: 250 / 485,
    hold3End: 300 / 485,
    hold4Start: 375 / 485,
  };

  // Portrait scroll layout: 4 holds (38+38+38+90) + 3 travels (3*55) = 369vh
  const PORTRAIT_TIMELINE = {
    totalVh: 369,
    travelVh: 55,
    hold1End: 38 / 369,
    hold2Start: 93 / 369,
    hold2End: 131 / 369,
    hold3Start: 186 / 369,
    hold3End: 224 / 369,
    hold4Start: 279 / 369,
  };

  const DEBUG_ENABLED =
    typeof window.location !== "undefined" &&
    typeof URLSearchParams !== "undefined" &&
    new URLSearchParams(window.location.search).get("debug") === "1";

  const PROGRAMS_DATA = {
    "Literary Arts": [
      {
        name: "Arabic Essay Writing",
        winners: [
          "1st — Muhammed Nihal (Alif Blue)",
          "2nd — Salman Faris (Alif Gold)",
          "3rd — Rashid Ali (Alif Emerald)",
        ],
      },
      {
        name: "Malayalam Poetry Recitation",
        winners: [
          "1st — Afnan K (Alif Gold)",
          "2nd — Hisham P (Alif Blue)",
          "3rd — Sinan M (Alif Crimson)",
        ],
      },
      {
        name: "English Speech",
        winners: [
          "1st — Mubashir T (Alif Emerald)",
          "2nd — Irfan C (Alif Blue)",
          "3rd — Anas V (Alif Gold)",
        ],
      },
      {
        name: "Urdu Ghazal Writing",
        winners: [
          "1st — Shameem A (Alif Crimson)",
          "2nd — Suhail K (Alif Gold)",
          "3rd — Faheem R (Alif Blue)",
        ],
      },
    ],
    "Performing Arts": [
      {
        name: "Mappila Pattu",
        winners: [
          "1st — Jabir P (Alif Gold)",
          "2nd — Nabeel S (Alif Emerald)",
          "3rd — Ashiq M (Alif Blue)",
        ],
      },
      {
        name: "Duffmuttu",
        winners: [
          "1st — Team Alif Emerald",
          "2nd — Team Alif Blue",
          "3rd — Team Alif Gold",
        ],
      },
      {
        name: "Qaseeda Burda",
        winners: [
          "1st — Team Alif Blue",
          "2nd — Team Alif Crimson",
          "3rd — Team Alif Emerald",
        ],
      },
      {
        name: "Arabana Muttu",
        winners: [
          "1st — Team Alif Gold",
          "2nd — Team Alif Crimson",
          "3rd — Team Alif Blue",
        ],
      },
    ],
    "Visual Arts": [
      {
        name: "Arabic Calligraphy",
        winners: [
          "1st — Haseeb V (Alif Blue)",
          "2nd — Ramees K (Alif Gold)",
          "3rd — Adhil P (Alif Emerald)",
        ],
      },
      {
        name: "Pencil Drawing",
        winners: [
          "1st — Fayis M (Alif Crimson)",
          "2nd — Junaid T (Alif Blue)",
          "3rd — Basil A (Alif Gold)",
        ],
      },
      {
        name: "Poster Design",
        winners: [
          "1st — Shanavas P (Alif Emerald)",
          "2nd — Shamil K (Alif Crimson)",
          "3rd — Rifan C (Alif Blue)",
        ],
      },
      {
        name: "Watercolour Painting",
        winners: [
          "1st — Minhaj R (Alif Gold)",
          "2nd — Danish V (Alif Emerald)",
          "3rd — Rayyan M (Alif Crimson)",
        ],
      },
    ],
    "Stage Events": [
      {
        name: "Islamic Quiz",
        winners: [
          "1st — Team Alif Blue",
          "2nd — Team Alif Gold",
          "3rd — Team Alif Emerald",
        ],
      },
      {
        name: "Debate (Malayalam)",
        winners: [
          "1st — Team Alif Crimson",
          "2nd — Team Alif Blue",
          "3rd — Team Alif Gold",
        ],
      },
      {
        name: "Mime",
        winners: [
          "1st — Team Alif Emerald",
          "2nd — Team Alif Crimson",
          "3rd — Team Alif Gold",
        ],
      },
      {
        name: "Skits & Drama",
        winners: [
          "1st — Team Alif Gold",
          "2nd — Team Alif Blue",
          "3rd — Team Alif Crimson",
        ],
      },
    ],
  };

  const GALLERY_ITEMS = [
    {
      src: "assets/frames/landscape/frame_0006.webp",
      title: "Opening Horizon",
      subtitle: "Alif 2k26 — Manhaj Art Fiesta Launch",
    },
    {
      src: "assets/frames/landscape/frame_0043.webp",
      title: "Literary & Visual Peaks",
      subtitle: "Calligraphy, Poetry & Essay Showcases",
    },
    {
      src: "assets/frames/landscape/frame_0073.webp",
      title: "Rhythm & Stage Flow",
      subtitle: "Performing Arts & Stage Events",
    },
    {
      src: "assets/frames/landscape/frame_0126.webp",
      title: "Roots of Heritage",
      subtitle: "Al Manhajul Hidaya Cultural Celebration",
    },
  ];

  const backdropEl = document.getElementById("scene-backdrop");
  const canvas = document.getElementById("scene-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const portraitBgEl = document.getElementById("portrait-bg");
  const scrollContainerEl = document.getElementById("scroll-container");

  const portraitMql = window.matchMedia("(orientation: portrait)");
  const reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");

  const STAGE_IDS = ["home", "about", "programs", "results", "contact"];
  let stageContentEls = [];
  let stageScrimEls = [];
  const lastSectionOpacity = new Array(STAGE_IDS.length).fill(-1);
  const lastSectionY = new Array(STAGE_IDS.length).fill(NaN);
  const lastSectionPointer = new Array(STAGE_IDS.length).fill("");
  const lastScrimOpacity = new Array(STAGE_IDS.length).fill(-1);

  let debugEl = null;
  let lastDebugText = "";
  let currentVelocityVh = 0;
  let landscapeFps = 0;
  let landscapeFpsFrames = 0;
  let landscapeFpsLast = 0;

  let loaderEl = null;
  let loaderFadeTimer = null;
  let scrollLocked = false;

  let activeOrientation = portraitMql.matches ? "portrait" : "landscape";
  let pendingOrientation = activeOrientation;
  let canvasCssWidth = window.innerWidth;
  let canvasCssHeight = window.innerHeight;
  let canvasDpr = window.devicePixelRatio || 1;

  // Portrait image state
  let portraitBgReady = false;
  let portraitBgLoadingPromise = null;
  let portraitImgW = 1620;
  let portraitImgH = 8522;
  let portraitMaxTranslate = 0;
  let currentPortraitY = 0;
  let lastPortraitY = NaN;

  // Portrait animated sky layer state (portrait only)
  let portraitWrapperEl = null;
  let skyLayerEl = null;
  let skyLayerHeight = 0;
  let skyLayerCreated = false;
  let skyLayerRunning = false;
  let skyFps = 0;
  let skyFpsRaf = 0;
  let skyFpsLast = 0;
  let skyFpsFrames = 0;

  // Scroll & smoothing state
  let maxScroll = 1;
  let targetProgress = 0;
  let displayedProgress = 0;
  let lastRenderedProgress = -1;
  let lastTargetProgress = 0;
  let lastDirection = 1;
  let lastRequestedFrame = -1;
  let lastRequestedDir = 1;
  let lastDrawnFrameIndex = -1;
  let lastRenderedExact = false;

  let rafId = 0;
  let lastTimestamp = 0;
  let needsRedraw = true;
  let sectionsDirty = true;
  let switchToken = 0;
  let orientationTimer = null;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutPower(u) {
    const t = clamp01(u);
    return t < 0.5
      ? 0.5 * Math.pow(2 * t, 2.4)
      : 1 - 0.5 * Math.pow(2 * (1 - t), 2.4);
  }

  function smoothstep(edge0, edge1, x) {
    if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function getTimeline() {
    return activeOrientation === "portrait" ? PORTRAIT_TIMELINE : LANDSCAPE_TIMELINE;
  }

  function getActiveTau() {
    if (reducedMotionMql.matches) return 0;
    return activeOrientation === "portrait" ? PORTRAIT_TAU : LANDSCAPE_TAU;
  }

  function getActiveKeyframes() {
    return activeOrientation === "portrait" ? PORTRAIT_ANCHORS : LANDSCAPE_KEYFRAMES;
  }

  function mapScrollToVisualProgress(scrollP) {
    const p = clamp01(scrollP);
    const tl = getTimeline();
    const K = getActiveKeyframes();

    if (p <= tl.hold1End) {
      const u = p / tl.hold1End;
      return K[0] + HOLD_DRIFT * u;
    }
    if (p <= tl.hold2Start) {
      const u = (p - tl.hold1End) / (tl.hold2Start - tl.hold1End);
      return lerp(K[0] + HOLD_DRIFT, K[1], easeInOutPower(u));
    }
    if (p <= tl.hold2End) {
      const u = (p - tl.hold2Start) / (tl.hold2End - tl.hold2Start);
      return K[1] + HOLD_DRIFT * u;
    }
    if (p <= tl.hold3Start) {
      const u = (p - tl.hold2End) / (tl.hold3Start - tl.hold2End);
      return lerp(K[1] + HOLD_DRIFT, K[2], easeInOutPower(u));
    }
    if (p <= tl.hold3End) {
      const u = (p - tl.hold3Start) / (tl.hold3End - tl.hold3Start);
      return K[2] + HOLD_DRIFT * u;
    }
    if (p <= tl.hold4Start) {
      const u = (p - tl.hold3End) / (tl.hold4Start - tl.hold3End);
      return lerp(K[2] + HOLD_DRIFT, K[3], easeInOutPower(u));
    }
    const u = (p - tl.hold4Start) / (1 - tl.hold4Start);
    return lerp(K[3], 1.0, u);
  }

  function visualToFramePos(v) {
    return 1 + clamp01(v) * (LANDSCAPE_FRAMES - 1);
  }

  function getSectionLabel(scrollP) {
    const p = clamp01(scrollP);
    const tl = getTimeline();
    if (p <= tl.hold1End) return "1 Hero (Hold)";
    if (p < tl.hold2Start) return "1 -> 2 (Travel)";
    if (p <= tl.hold2End) return "2 About (Hold)";
    if (p < tl.hold3Start) return "2 -> 3 (Travel)";
    if (p <= tl.hold3End) return "3 Programs (Hold)";
    if (p < tl.hold4Start) return "3 -> 4 (Travel)";
    const hold4Mid = tl.hold4Start + 0.5 * (1 - tl.hold4Start);
    return p < hold4Mid ? "4 Results (Hold)" : "4 Footer (Hold)";
  }

  function lockScroll() {
    if (scrollLocked) return;
    scrollLocked = true;
    document.documentElement.style.overflow = "hidden";
    if (document.body) {
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    }
  }

  function unlockScroll() {
    if (!scrollLocked) return;
    scrollLocked = false;
    document.documentElement.style.overflow = "";
    if (document.body) {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    }
  }

  function showPortraitLoader() {
    window.clearTimeout(loaderFadeTimer);
    lockScroll();
    if (!loaderEl) {
      loaderEl = document.createElement("div");
      loaderEl.id = "portrait-loader";
      loaderEl.setAttribute("aria-live", "polite");
      loaderEl.style.cssText =
        "position:fixed;inset:0;z-index:30;display:flex;align-items:center;" +
        "justify-content:center;pointer-events:none;color:#ffffff;" +
        "font-family:var(--font-main);font-size:clamp(1rem,3.6vw,1.25rem);" +
        "font-weight:400;letter-spacing:0.04em;" +
        "text-shadow:var(--text-shadow-body);opacity:1;transition:opacity 380ms ease;";
      document.body.appendChild(loaderEl);
    }
    loaderEl.style.opacity = "1";
    loaderEl.textContent = "Loading 0%";
  }

  function setPortraitLoaderPercent(pct) {
    if (!loaderEl) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const next = `Loading ${clamped}%`;
    if (loaderEl.textContent !== next) {
      loaderEl.textContent = next;
    }
  }

  function hidePortraitLoader(immediate = false) {
    unlockScroll();
    if (!loaderEl) return;
    window.clearTimeout(loaderFadeTimer);
    if (immediate) {
      if (typeof loaderEl.remove === "function") loaderEl.remove();
      loaderEl = null;
      return;
    }
    setPortraitLoaderPercent(100);
    loaderEl.style.opacity = "0";
    loaderFadeTimer = window.setTimeout(() => {
      if (loaderEl && typeof loaderEl.remove === "function") {
        loaderEl.remove();
      }
      loaderEl = null;
    }, 400);
  }

  async function ensurePortraitImageDecoded(showLoaderUI) {
    if (portraitBgReady && portraitBgEl.complete && portraitBgEl.naturalWidth > 0) {
      return true;
    }
    if (portraitBgLoadingPromise) {
      return portraitBgLoadingPromise;
    }

    if (showLoaderUI) {
      showPortraitLoader();
    }

    portraitBgLoadingPromise = (async () => {
      try {
        let objectUrl = "";
        try {
          const res = await fetch(PORTRAIT_BG_URL, { cache: "force-cache" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);

          const total = Number(res.headers.get("Content-Length")) || 0;
          if (res.body && typeof res.body.getReader === "function") {
            const reader = res.body.getReader();
            const chunks = [];
            let loaded = 0;
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              chunks.push(value);
              loaded += value.byteLength;
              if (showLoaderUI) {
                const pct = total > 0 ? (loaded / total) * 88 : Math.min(85, 15 + loaded / 16000);
                setPortraitLoaderPercent(pct);
              }
            }
            const blob = new Blob(chunks, { type: "image/webp" });
            objectUrl = URL.createObjectURL(blob);
          } else {
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            if (showLoaderUI) setPortraitLoaderPercent(88);
          }
        } catch (_) {
          // Fallback for file:// or environments without fetch streaming
          if (showLoaderUI) setPortraitLoaderPercent(50);
          objectUrl = PORTRAIT_BG_URL;
        }

        portraitBgEl.src = objectUrl;
        if (typeof portraitBgEl.decode === "function") {
          await portraitBgEl.decode();
        } else {
          await new Promise((resolve, reject) => {
            if (portraitBgEl.complete && portraitBgEl.naturalWidth > 0) return resolve();
            portraitBgEl.onload = () => resolve();
            portraitBgEl.onerror = reject;
          });
        }

        if (portraitBgEl.naturalWidth > 0) {
          portraitImgW = portraitBgEl.naturalWidth;
          portraitImgH = portraitBgEl.naturalHeight;
        }
        portraitBgReady = true;
        if (showLoaderUI) {
          setPortraitLoaderPercent(100);
        }
        return true;
      } catch (_) {
        return false;
      } finally {
        portraitBgLoadingPromise = null;
      }
    })();

    return portraitBgLoadingPromise;
  }

  function initDebugOverlay() {
    if (!DEBUG_ENABLED || debugEl) return;
    debugEl = document.createElement("div");
    debugEl.id = "debug-overlay";
    debugEl.setAttribute("aria-hidden", "true");
    debugEl.style.cssText =
      "position:fixed;bottom:12px;right:12px;z-index:50;padding:8px 10px;" +
      "border-radius:6px;background:rgba(8,11,28,0.78);color:#fff;" +
      "font:12px/1.45 monospace;white-space:pre;pointer-events:none;";
    document.body.appendChild(debugEl);
  }

  function updateDebugOverlay() {
    if (!DEBUG_ENABLED || !debugEl) return;
    const v = mapScrollToVisualProgress(displayedProgress);
    const tau = getActiveTau();
    let line4 = "";
    let line5 = "";

    if (activeOrientation === "landscape") {
      const framePos = visualToFramePos(v);
      const targetIdx = Math.max(1, Math.min(LANDSCAPE_FRAMES, Math.round(framePos)));
      const stats = frames.getStats();
      line4 = `frame:   ${targetIdx} / ${LANDSCAPE_FRAMES} (pos ${framePos.toFixed(2)})`;
      line5 =
        `fps:     ${landscapeFps.toFixed(1)} | decode ${stats.lastDecodeMs.toFixed(1)}ms\n` +
        `cache:   dec ${stats.decodedCount}/${stats.windowSize} | blob ${stats.blobCount}/${stats.blobWindowSize}`;
    } else {
      line4 = `image y: ${currentPortraitY.toFixed(1)}px (v ${v.toFixed(3)})`;
      const layers = window.AlifMovingLayers;
      const bCount = layers && layers.birds ? layers.birds.getCount() : 0;
      const cCount = layers && layers.clouds ? layers.clouds.getCount() : 0;
      const runState = skyLayerRunning ? `running (${skyFps.toFixed(1)} fps)` : "paused";
      line5 = `mode:    portrait (${portraitImgW}x${portraitImgH})\nsky:     ${runState} | birds ${bCount} | clouds ${cCount}`;
    }

    const text =
      `scroll:  ${(displayedProgress * 100).toFixed(1)}% (target ${(targetProgress * 100).toFixed(1)}%)\n` +
      `section: ${getSectionLabel(displayedProgress)}\n` +
      `vel:     ${currentVelocityVh.toFixed(1)} vh/s (tau ${tau.toFixed(2)}s)\n` +
      `${line4}\n` +
      `${line5}`;

    if (text !== lastDebugText) {
      debugEl.textContent = text;
      lastDebugText = text;
    }
  }

  function applyBackdropVisibility() {
    if (activeOrientation === "portrait") {
      canvas.hidden = true;
      portraitBgEl.hidden = false;
    } else {
      portraitBgEl.hidden = true;
      canvas.hidden = false;
    }
  }

  function measureLayout() {
    const docEl = document.documentElement;
    canvasCssWidth = window.innerWidth;
    canvasCssHeight = window.innerHeight;
    const isCoarsePointer =
      typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    canvasDpr = Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 2);

    if (activeOrientation === "landscape") {
      const pixelW = Math.max(1, Math.round(canvasCssWidth * canvasDpr));
      const pixelH = Math.max(1, Math.round(canvasCssHeight * canvasDpr));

      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
        needsRedraw = true;
      }

      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    } else {
      if (portraitBgEl.naturalWidth > 0) {
        portraitImgW = portraitBgEl.naturalWidth;
        portraitImgH = portraitBgEl.naturalHeight;
      }
      const renderedH = canvasCssWidth * (portraitImgH / portraitImgW);
      portraitMaxTranslate = Math.max(0, renderedH - canvasCssHeight);
      skyLayerHeight = Math.max(1, Math.round(renderedH * SKY_LAYER_HEIGHT_RATIO));
      if (skyLayerEl) {
        skyLayerEl.style.height = `${skyLayerHeight}px`;
      }
      if (skyLayerCreated && window.AlifMovingLayers) {
        window.AlifMovingLayers.clouds.resize(canvasCssWidth, skyLayerHeight);
        window.AlifMovingLayers.birds.resize(canvasCssWidth, skyLayerHeight);
      }
      lastPortraitY = NaN;
      needsRedraw = true;
    }

    maxScroll = Math.max(1, docEl.scrollHeight - canvasCssHeight);
    sectionsDirty = true;
  }

  function drawCoverBitmap(bitmap, alpha = 1) {
    const vw = canvasCssWidth;
    const vh = canvasCssHeight;
    const bw = bitmap.width || 1920;
    const bh = bitmap.height || 1080;
    const scale = Math.max(vw / bw, vh / bh);
    const dw = bw * scale;
    const dh = bh * scale;
    const dx = (vw - dw) * 0.5;
    const dy = (vh - dh) * 0.5;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bitmap, dx, dy, dw, dh);
  }

  function drawLandscapeScene(bitmapA, bitmapB, alpha) {
    const vw = canvasCssWidth;
    const vh = canvasCssHeight;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0b0d1f";
    ctx.fillRect(0, 0, vw, vh);

    if (bitmapA) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      drawCoverBitmap(bitmapA, 1);
      if (bitmapB && alpha > 0.001) {
        drawCoverBitmap(bitmapB, alpha);
      }
      ctx.globalAlpha = 1;
    }
  }

  function updateTextSections(scrollP) {
    if (stageContentEls.length === 0) return;

    const p = clamp01(scrollP);
    const reduceMotion = reducedMotionMql.matches;
    const tl = getTimeline();

    const t1Len = tl.hold2Start - tl.hold1End;
    const t2Len = tl.hold3Start - tl.hold2End;
    const t3Len = tl.hold4Start - tl.hold3End;
    const h4Len = 1 - tl.hold4Start;

    for (let i = 0; i < stageContentEls.length; i++) {
      const el = stageContentEls[i];
      const scrim = stageScrimEls[i];
      if (!el) continue;

      let opacity = 0;
      let y = 0;

      if (i === 0) {
        const tOut = smoothstep(tl.hold1End, tl.hold1End + 0.25 * t1Len, p);
        opacity = 1 - tOut;
        y = -24 * tOut;
      } else if (i === 1) {
        const tIn = smoothstep(tl.hold1End + 0.75 * t1Len, tl.hold2Start, p);
        const tOut = smoothstep(tl.hold2End, tl.hold2End + 0.25 * t2Len, p);
        opacity = tIn * (1 - tOut);
        y = 28 * (1 - tIn) - 24 * tOut;
      } else if (i === 2) {
        const tIn = smoothstep(tl.hold2End + 0.75 * t2Len, tl.hold3Start, p);
        const tOut = smoothstep(tl.hold3End, tl.hold3End + 0.25 * t3Len, p);
        opacity = tIn * (1 - tOut);
        y = 28 * (1 - tIn) - 24 * tOut;
      } else if (i === 3) {
        const tIn = smoothstep(tl.hold3End + 0.75 * t3Len, tl.hold4Start, p);
        const tOut = smoothstep(tl.hold4Start + 0.42 * h4Len, tl.hold4Start + 0.50 * h4Len, p);
        opacity = tIn * (1 - tOut);
        y = 28 * (1 - tIn) - 20 * tOut;
      } else if (i === 4) {
        const tIn = smoothstep(tl.hold4Start + 0.50 * h4Len, tl.hold4Start + 0.58 * h4Len, p);
        opacity = tIn;
        y = 20 * (1 - tIn);
      }

      if (reduceMotion) y = 0;

      const hitBoundary =
        (opacity === 0 && lastSectionOpacity[i] !== 0) ||
        (opacity === 1 && lastSectionOpacity[i] !== 1) ||
        (y === 0 && lastSectionY[i] !== 0);

      const opacityStr = opacity === 0 ? "0" : opacity === 1 ? "1" : opacity.toFixed(3);

      if (
        hitBoundary ||
        Math.abs(opacity - lastSectionOpacity[i]) > 0.001 ||
        Math.abs(y - lastSectionY[i]) > 0.03 ||
        Number.isNaN(lastSectionY[i])
      ) {
        el.style.opacity = opacityStr;
        el.style.transform = `translate3d(0, ${y === 0 ? "0.00" : y.toFixed(2)}px, 0)`;
        lastSectionOpacity[i] = opacity;
        lastSectionY[i] = y;
      }

      if (scrim && (hitBoundary || Math.abs(opacity - lastScrimOpacity[i]) > 0.002)) {
        scrim.style.opacity = opacityStr;
        lastScrimOpacity[i] = opacity;
      }

      const pointer = opacity > 0.05 ? "auto" : "none";
      if (pointer !== lastSectionPointer[i]) {
        el.style.pointerEvents = pointer;
        lastSectionPointer[i] = pointer;
      }
    }
    sectionsDirty = false;
  }

  const frames = new window.FrameManager(
    (decodedIndex) => {
      if (activeOrientation !== "landscape") return;
      const v = mapScrollToVisualProgress(displayedProgress);
      const framePos = visualToFramePos(v);
      const targetIdx = Math.max(1, Math.min(LANDSCAPE_FRAMES, Math.round(framePos)));

      if (
        decodedIndex === targetIdx ||
        (!lastRenderedExact &&
          (lastDrawnFrameIndex === -1 ||
            Math.abs(decodedIndex - framePos) < Math.abs(lastDrawnFrameIndex - framePos)))
      ) {
        needsRedraw = true;
        scheduleLoop();
      }
      updateDebugOverlay();
    },
    () => {
      updateDebugOverlay();
    }
  );

  function ensurePortraitWrapper() {
    if (portraitWrapperEl) return portraitWrapperEl;
    portraitWrapperEl = document.createElement("div");
    portraitWrapperEl.id = "portrait-wrapper";
    portraitWrapperEl.setAttribute("aria-hidden", "true");
    portraitWrapperEl.style.cssText =
      "position:absolute;top:0;left:0;width:100%;pointer-events:none;will-change:transform;transform:translate3d(0,0,0);";
    backdropEl.appendChild(portraitWrapperEl);
    portraitWrapperEl.appendChild(portraitBgEl);
    return portraitWrapperEl;
  }

  function startSkyFpsMeter() {
    if (!DEBUG_ENABLED || skyFpsRaf) return;
    skyFpsLast = performance.now();
    skyFpsFrames = 0;
    const step = (now) => {
      skyFpsRaf = 0;
      if (!skyLayerRunning) return;
      skyFpsFrames++;
      const elapsed = now - skyFpsLast;
      if (elapsed >= 500) {
        skyFps = (skyFpsFrames * 1000) / elapsed;
        skyFpsFrames = 0;
        skyFpsLast = now;
        updateDebugOverlay();
      }
      skyFpsRaf = window.requestAnimationFrame(step);
    };
    skyFpsRaf = window.requestAnimationFrame(step);
  }

  function stopSkyFpsMeter() {
    if (skyFpsRaf) {
      window.cancelAnimationFrame(skyFpsRaf);
      skyFpsRaf = 0;
    }
    skyFps = 0;
  }

  function syncPortraitSkyLayerPlayback() {
    if (!skyLayerCreated || !window.AlifMovingLayers) return;
    const onScreen = currentPortraitY + skyLayerHeight > 0;
    const shouldRun = activeOrientation === "portrait" && !document.hidden && onScreen;
    if (shouldRun && !skyLayerRunning) {
      skyLayerRunning = true;
      window.AlifMovingLayers.clouds.start();
      window.AlifMovingLayers.birds.start();
      startSkyFpsMeter();
      updateDebugOverlay();
    } else if (!shouldRun && skyLayerRunning) {
      skyLayerRunning = false;
      window.AlifMovingLayers.clouds.stop();
      window.AlifMovingLayers.birds.stop();
      stopSkyFpsMeter();
      updateDebugOverlay();
    }
  }

  function createPortraitSkyLayer() {
    if (activeOrientation !== "portrait" || skyLayerCreated || !window.AlifMovingLayers) return;
    const wrapper = ensurePortraitWrapper();
    if (!skyLayerHeight) {
      const renderedH = canvasCssWidth * (portraitImgH / portraitImgW);
      skyLayerHeight = Math.max(1, Math.round(renderedH * SKY_LAYER_HEIGHT_RATIO));
    }
    skyLayerEl = document.createElement("div");
    skyLayerEl.id = "portrait-sky-layer";
    skyLayerEl.setAttribute("aria-hidden", "true");
    skyLayerEl.style.cssText =
      `position:absolute;top:0;left:0;width:100%;height:${skyLayerHeight}px;` +
      "pointer-events:none;overflow:hidden;z-index:1;";
    wrapper.appendChild(skyLayerEl);

    window.AlifMovingLayers.clouds.init(skyLayerEl);
    window.AlifMovingLayers.birds.init(skyLayerEl);
    window.AlifMovingLayers.clouds.resize(canvasCssWidth, skyLayerHeight);
    window.AlifMovingLayers.birds.resize(canvasCssWidth, skyLayerHeight);
    skyLayerCreated = true;
    syncPortraitSkyLayerPlayback();
  }

  function destroyPortraitSkyLayer() {
    skyLayerRunning = false;
    stopSkyFpsMeter();
    if (window.AlifMovingLayers) {
      window.AlifMovingLayers.clouds.destroy();
      window.AlifMovingLayers.birds.destroy();
    }
    if (skyLayerEl && skyLayerEl.parentNode) {
      skyLayerEl.parentNode.removeChild(skyLayerEl);
    }
    skyLayerEl = null;
    skyLayerCreated = false;
  }

  function renderVisualIfNeeded() {
    const v = mapScrollToVisualProgress(displayedProgress);

    if (activeOrientation === "portrait") {
      currentPortraitY = -clamp01(v) * portraitMaxTranslate;
      const targetEl = portraitWrapperEl || portraitBgEl;
      if (
        portraitBgReady &&
        (Number.isNaN(lastPortraitY) || Math.abs(currentPortraitY - lastPortraitY) > 0.05)
      ) {
        targetEl.style.transform = `translate3d(0, ${currentPortraitY.toFixed(2)}px, 0)`;
        lastPortraitY = currentPortraitY;
      }
      syncPortraitSkyLayerPlayback();
      needsRedraw = false;
      return;
    }

    const framePos = visualToFramePos(v);
    const targetIdx = Math.max(1, Math.min(LANDSCAPE_FRAMES, Math.round(framePos)));

    const decodeCenter = targetIdx;
    if (decodeCenter !== lastRequestedFrame || lastDirection !== lastRequestedDir) {
      lastRequestedFrame = decodeCenter;
      lastRequestedDir = lastDirection;
      frames.setPosition(decodeCenter, lastDirection);
    }

    if (targetIdx === lastDrawnFrameIndex && lastRenderedExact && !needsRedraw) {
      return;
    }

    const bitmap = frames.getBitmap(targetIdx);
    if (bitmap) {
      drawLandscapeScene(bitmap, null, 0);
      lastDrawnFrameIndex = targetIdx;
      lastRenderedExact = true;
      needsRedraw = false;
      return;
    }

    // Never draw blank: fall back monotonically to the nearest decoded frame
    const nearest = frames.getNearestDecoded(framePos);
    if (nearest) {
      const shouldUseNearest =
        lastDrawnFrameIndex === -1 ||
        (nearest.index !== lastDrawnFrameIndex &&
          Math.abs(nearest.index - framePos) < Math.abs(lastDrawnFrameIndex - framePos) - 0.25 &&
          (nearest.index - lastDrawnFrameIndex) * (framePos - lastDrawnFrameIndex) >= 0);

      if (shouldUseNearest) {
        drawLandscapeScene(nearest.bitmap, null, 0);
        lastDrawnFrameIndex = nearest.index;
      }
    }
    lastRenderedExact = false;
    needsRedraw = false;
  }

  function tick(timestamp) {
    rafId = 0;
    const prevTimestamp = lastTimestamp;
    const dt = prevTimestamp
      ? Math.min(Math.max((timestamp - prevTimestamp) / 1000, 0.001), 0.05)
      : 1 / 60;
    lastTimestamp = timestamp;

    if (DEBUG_ENABLED && activeOrientation === "landscape") {
      if (!landscapeFpsLast) landscapeFpsLast = timestamp;
      landscapeFpsFrames += 1;
      const fpsElapsed = timestamp - landscapeFpsLast;
      if (fpsElapsed >= 400) {
        landscapeFps = (landscapeFpsFrames * 1000) / fpsElapsed;
        landscapeFpsFrames = 0;
        landscapeFpsLast = timestamp;
      }
    }

    // Single scrollY read per animation frame
    const rawScroll = maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;
    const scrollDelta = rawScroll - lastTargetProgress;
    if (Math.abs(scrollDelta) > 1e-5) {
      lastDirection = scrollDelta >= 0 ? 1 : -1;
      lastTargetProgress = rawScroll;
    }
    targetProgress = rawScroll;

    const tl = getTimeline();
    const tau = getActiveTau();
    const prevProgress = displayedProgress;
    const diff = targetProgress - displayedProgress;

    if (Math.abs(diff) > 1e-5) {
      if (tau <= 0) {
        displayedProgress = targetProgress;
      } else {
        const alpha = 1 - Math.exp(-dt / tau);
        let step = diff * alpha;
        const maxProgressPerSec = tl.travelVh / tl.totalVh / MIN_TRAVEL_SECONDS;
        const maxStep = maxProgressPerSec * dt;
        if (step > maxStep) step = maxStep;
        else if (step < -maxStep) step = -maxStep;

        if (Math.abs(diff) <= Math.abs(step)) {
          displayedProgress = targetProgress;
        } else {
          displayedProgress += step;
        }
      }
    } else {
      displayedProgress = targetProgress;
    }

    currentVelocityVh = dt > 1e-5 ? ((displayedProgress - prevProgress) * tl.totalVh) / dt : 0;

    const progressChanged = Math.abs(displayedProgress - lastRenderedProgress) > 1e-5;

    if (progressChanged || needsRedraw) {
      renderVisualIfNeeded();
      lastRenderedProgress = displayedProgress;
    }

    if (progressChanged || sectionsDirty) {
      updateTextSections(displayedProgress);
    }

    if (Math.abs(targetProgress - displayedProgress) > 1e-5 || needsRedraw || sectionsDirty) {
      updateDebugOverlay();
      scheduleLoop();
    } else {
      currentVelocityVh = 0;
      lastTimestamp = 0;
      updateDebugOverlay();
    }
  }

  function scheduleLoop() {
    if (!rafId) {
      rafId = scheduleRaf(tick);
    }
  }

  function onScroll() {
    scheduleLoop();
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function handleOrientationChange() {
    const nextOrientation = portraitMql.matches ? "portrait" : "landscape";
    if (nextOrientation === pendingOrientation) {
      if (nextOrientation === activeOrientation) {
        measureLayout();
        needsRedraw = true;
        scheduleLoop();
      }
      return;
    }

    pendingOrientation = nextOrientation;
    const token = ++switchToken;

    // Short opacity fade out
    backdropEl.classList.add("is-mode-fading");
    await sleep(MODE_FADE_MS);
    if (token !== switchToken) return;

    const preservedProgress = clamp01(displayedProgress);
    activeOrientation = nextOrientation;
    applyBackdropVisibility();

    targetProgress = preservedProgress;
    displayedProgress = preservedProgress;
    lastTargetProgress = preservedProgress;
    lastRenderedProgress = -1;
    lastDrawnFrameIndex = -1;
    lastRequestedFrame = -1;
    lastRenderedExact = false;
    lastPortraitY = NaN;

    if (nextOrientation === "portrait") {
      frames.disposeAll();
      const needsLoader = !portraitBgReady;
      await ensurePortraitImageDecoded(needsLoader);
      if (token !== switchToken) {
        hidePortraitLoader(true);
        return;
      }
      if (needsLoader) hidePortraitLoader(false);
      ensurePortraitWrapper();
      measureLayout();
      createPortraitSkyLayer();
    } else {
      destroyPortraitSkyLayer();
      hidePortraitLoader(true);
      const v = mapScrollToVisualProgress(preservedProgress);
      const initialFrame = Math.round(visualToFramePos(v));
      await frames.boot(initialFrame);
      if (token !== switchToken) return;
      measureLayout();
    }

    if (maxScroll > 0) {
      window.scrollTo({ top: Math.round(preservedProgress * maxScroll), behavior: "auto" });
    }

    needsRedraw = true;
    renderVisualIfNeeded();
    updateTextSections(displayedProgress);
    lastRenderedProgress = displayedProgress;
    updateDebugOverlay();

    // Short opacity fade back in
    backdropEl.classList.remove("is-mode-fading");
  }

  function scheduleOrientationCheck() {
    window.clearTimeout(orientationTimer);
    orientationTimer = window.setTimeout(handleOrientationChange, ORIENTATION_DEBOUNCE_MS);
  }

  function onResize() {
    measureLayout();
    needsRedraw = true;
    scheduleLoop();
    scheduleOrientationCheck();
  }

  function initResultsAndGallery() {
    const searchInput = document.getElementById("program-search");
    const categoryTrigger = document.getElementById("category-trigger");
    const categoryLabel = document.getElementById("category-label");
    const categoryMenu = document.getElementById("category-menu");
    const itemTrigger = document.getElementById("item-trigger");
    const itemLabel = document.getElementById("item-label");
    const itemMenu = document.getElementById("item-menu");
    const resultsOutput = document.getElementById("results-output");

    const openGalleryBtn = document.getElementById("open-gallery-btn");
    const footerGalleryLink = document.getElementById("footer-gallery-link");
    const closeGalleryBtn = document.getElementById("close-gallery-btn");
    const galleryOverlay = document.getElementById("gallery-overlay");
    const galleryGrid = document.getElementById("gallery-grid");

    let selectedCategory = "";
    let selectedItem = "";

    const categories = Object.keys(PROGRAMS_DATA);

    function closeMenus() {
      categoryMenu.hidden = true;
      itemMenu.hidden = true;
      categoryTrigger.setAttribute("aria-expanded", "false");
      itemTrigger.setAttribute("aria-expanded", "false");
    }

    function renderCategoryMenu() {
      categoryMenu.innerHTML = "";
      for (const cat of categories) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `plain-option${cat === selectedCategory ? " is-selected" : ""}`;
        btn.textContent = cat;
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(cat === selectedCategory));
        btn.addEventListener("click", () => {
          selectedCategory = cat;
          selectedItem = "";
          categoryLabel.textContent = cat;
          itemLabel.textContent = "Item";
          renderCategoryMenu();
          renderItemMenu();
          closeMenus();
          itemMenu.hidden = false;
          itemTrigger.setAttribute("aria-expanded", "true");
          renderResults();
        });
        li.appendChild(btn);
        categoryMenu.appendChild(li);
      }
    }

    function getAvailableItems() {
      if (selectedCategory && PROGRAMS_DATA[selectedCategory]) {
        return PROGRAMS_DATA[selectedCategory].map((item) => ({
          category: selectedCategory,
          ...item,
        }));
      }
      return categories.flatMap((cat) =>
        PROGRAMS_DATA[cat].map((item) => ({ category: cat, ...item }))
      );
    }

    function renderItemMenu() {
      itemMenu.innerHTML = "";
      const items = getAvailableItems();
      for (const entry of items) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `plain-option${entry.name === selectedItem ? " is-selected" : ""}`;
        btn.textContent = entry.name;
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(entry.name === selectedItem));
        btn.addEventListener("click", () => {
          selectedCategory = entry.category;
          selectedItem = entry.name;
          categoryLabel.textContent = entry.category;
          itemLabel.textContent = entry.name;
          renderCategoryMenu();
          renderItemMenu();
          closeMenus();
          renderResults();
        });
        li.appendChild(btn);
        itemMenu.appendChild(li);
      }
    }

    function showItemResult(entry) {
      resultsOutput.innerHTML = "";
      const heading = document.createElement("p");
      heading.className = "result-heading";
      heading.textContent = entry.name;

      const meta = document.createElement("p");
      meta.className = "result-meta";
      meta.textContent = `${entry.category} · Alif 2k26 Official Results`;

      const list = document.createElement("div");
      list.className = "result-winners";
      for (const line of entry.winners) {
        const p = document.createElement("p");
        p.textContent = line;
        list.appendChild(p);
      }

      resultsOutput.append(heading, meta, list);
    }

    function renderResults() {
      const query = searchInput.value.trim().toLowerCase();
      resultsOutput.innerHTML = "";

      if (query.length > 0) {
        const matches = categories.flatMap((cat) =>
          PROGRAMS_DATA[cat]
            .filter(
              (item) =>
                item.name.toLowerCase().includes(query) ||
                cat.toLowerCase().includes(query)
            )
            .map((item) => ({ category: cat, ...item }))
        );

        if (matches.length === 0) {
          const empty = document.createElement("p");
          empty.textContent = `No programs found for "${searchInput.value.trim()}".`;
          resultsOutput.appendChild(empty);
          return;
        }

        if (matches.length === 1) {
          showItemResult(matches[0]);
          return;
        }

        const note = document.createElement("p");
        note.className = "result-meta";
        note.textContent = `${matches.length} matching programs — select one to view results:`;
        resultsOutput.appendChild(note);

        for (const hit of matches.slice(0, 6)) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "search-hit";
          btn.textContent = `${hit.name} — ${hit.category} →`;
          btn.addEventListener("click", () => {
            selectedCategory = hit.category;
            selectedItem = hit.name;
            categoryLabel.textContent = hit.category;
            itemLabel.textContent = hit.name;
            searchInput.value = "";
            renderCategoryMenu();
            renderItemMenu();
            showItemResult(hit);
          });
          resultsOutput.appendChild(btn);
        }
        return;
      }

      if (selectedCategory && selectedItem) {
        const found = (PROGRAMS_DATA[selectedCategory] || []).find(
          (i) => i.name === selectedItem
        );
        if (found) {
          showItemResult({ category: selectedCategory, ...found });
        }
      }
    }

    categoryTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = categoryMenu.hidden;
      closeMenus();
      if (willOpen) {
        categoryMenu.hidden = false;
        categoryTrigger.setAttribute("aria-expanded", "true");
      }
    });

    itemTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = itemMenu.hidden;
      closeMenus();
      if (willOpen) {
        itemMenu.hidden = false;
        itemTrigger.setAttribute("aria-expanded", "true");
      }
    });

    searchInput.addEventListener("input", () => {
      closeMenus();
      renderResults();
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".dropdown-group")) {
        closeMenus();
      }
    });

    renderCategoryMenu();
    renderItemMenu();

    function populateGallery() {
      if (galleryGrid.childElementCount > 0) return;
      galleryGrid.innerHTML = "";

      for (const item of GALLERY_ITEMS) {
        const fig = document.createElement("figure");
        fig.className = "gallery-item";

        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.title;
        img.loading = "lazy";

        const cap = document.createElement("figcaption");
        cap.className = "gallery-caption";
        cap.textContent = item.title;

        const sub = document.createElement("p");
        sub.className = "gallery-sub";
        sub.textContent = item.subtitle;

        fig.append(img, cap, sub);
        galleryGrid.appendChild(fig);
      }
    }

    function openGallery(e) {
      if (e) e.preventDefault();
      populateGallery();
      galleryOverlay.hidden = false;
      closeGalleryBtn.focus();
    }

    function closeGallery() {
      galleryOverlay.hidden = true;
      openGalleryBtn.focus();
    }

    openGalleryBtn.addEventListener("click", openGallery);
    footerGalleryLink.addEventListener("click", openGallery);
    closeGalleryBtn.addEventListener("click", closeGallery);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMenus();
        if (!galleryOverlay.hidden) {
          closeGallery();
        }
      }
    });
  }

  function initNavScroll() {
    const links = document.querySelectorAll('a[href^="#"]');
    for (const link of links) {
      if (link.id === "footer-gallery-link") continue;
      const hash = link.getAttribute("href");
      if (!["#home", "#about", "#programs", "#results", "#contact"].includes(hash)) continue;
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const tl = getTimeline();
        const targetProgressMap = {
          "#home": 0,
          "#about": tl.hold2Start,
          "#programs": tl.hold3Start,
          "#results": tl.hold4Start,
          "#contact": 1,
        };
        const destY = Math.round(targetProgressMap[hash] * maxScroll);
        window.scrollTo({ top: destY, behavior: "smooth" });
      });
    }
  }

  async function init() {
    stageContentEls = STAGE_IDS.map((id) => {
      const stage = document.getElementById(id);
      return stage ? stage.querySelector(".stage-content") : null;
    });
    stageScrimEls = STAGE_IDS.map((id) => {
      const stage = document.getElementById(id);
      return stage ? stage.querySelector(".stage-scrim") : null;
    });

    initDebugOverlay();
    applyBackdropVisibility();
    measureLayout();
    initNavScroll();
    initResultsAndGallery();

    targetProgress = maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;
    displayedProgress = targetProgress;
    lastTargetProgress = targetProgress;
    lastRenderedProgress = -1;

    updateTextSections(displayedProgress);
    updateDebugOverlay();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    if (typeof portraitMql.addEventListener === "function") {
      portraitMql.addEventListener("change", scheduleOrientationCheck);
    } else if (typeof portraitMql.addListener === "function") {
      portraitMql.addListener(scheduleOrientationCheck);
    }

    if (typeof ResizeObserver !== "undefined" && scrollContainerEl) {
      const ro = new ResizeObserver(() => {
        measureLayout();
        scheduleLoop();
      });
      ro.observe(scrollContainerEl);
    }

    if (activeOrientation === "portrait") {
      ensurePortraitWrapper();
      await ensurePortraitImageDecoded(true);
      measureLayout();
      hidePortraitLoader(false);
      createPortraitSkyLayer();
    } else {
      const v = mapScrollToVisualProgress(displayedProgress);
      const initialFrame = Math.round(visualToFramePos(v));
      await frames.boot(initialFrame);
    }

    document.addEventListener("visibilitychange", syncPortraitSkyLayerPlayback);
    window.addEventListener("alif-moving-layers-ready", () => {
      if (activeOrientation === "portrait") {
        createPortraitSkyLayer();
        updateDebugOverlay();
      }
    });

    needsRedraw = true;
    renderVisualIfNeeded();
    lastRenderedProgress = displayedProgress;
    updateDebugOverlay();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

/* === ALIF LIVE COUNTDOWN === */
(function initAlifCountdown() {
  function startTimer() {
    var box = document.getElementById("alif-countdown");
    var dEl = document.getElementById("cd-days");
    var hEl = document.getElementById("cd-hours");
    var mEl = document.getElementById("cd-mins");
    var sEl = document.getElementById("cd-secs");
    if (!box || !dEl || !hEl || !mEl || !sEl) return;

    var rawTarget = box.getAttribute("data-target");
    var targetMs = rawTarget ? Date.parse(rawTarget) : NaN;
    if (!Number.isFinite(targetMs) || targetMs <= Date.now()) {
      targetMs = Date.now() + (((13 * 24 + 10) * 60 + 20) * 60 + 11) * 1000;
    }

    function pad(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function update() {
      var diff = Math.max(0, targetMs - Date.now());
      var totalSec = Math.floor(diff / 1000);
      var days = Math.floor(totalSec / 86400);
      var hours = Math.floor((totalSec % 86400) / 3600);
      var mins = Math.floor((totalSec % 3600) / 60);
      var secs = totalSec % 60;
      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }

    update();
    setInterval(update, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startTimer);
  } else {
    startTimer();
  }
})();

/* === ALIF CONTINUOUS PORTRAIT BIRDS + FEW CLOUDS === */
(function initContinuousPortraitSky() {
  function syncSky() {
    var layers = window.AlifMovingLayers;
    if (!layers) return;
    var isPortrait = window.matchMedia && window.matchMedia("(orientation: portrait)").matches;
    if (isPortrait && !document.hidden) {
      if (layers.birds && typeof layers.birds.start === "function") layers.birds.start();
      if (layers.clouds && typeof layers.clouds.start === "function") layers.clouds.start();
    } else {
      if (layers.birds && typeof layers.birds.stop === "function") layers.birds.stop();
      if (layers.clouds && typeof layers.clouds.stop === "function") layers.clouds.stop();
    }
  }

  window.addEventListener("alif-moving-layers-ready", function () {
    syncSky();
    setTimeout(syncSky, 120);
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(syncSky, 180);
  });
  window.addEventListener("resize", syncSky, { passive: true });
  document.addEventListener("visibilitychange", syncSky);
  setTimeout(syncSky, 250);
})();
