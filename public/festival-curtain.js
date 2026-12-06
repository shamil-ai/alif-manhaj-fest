/**
 * Alif 2k26 5-Band Vibrant Festival SVG Curtain Page Transition
 * ---------------------------------------------------------------------------
 * Provides seamless 5-band geometric SVG medallion curtain transitions
 * via `window.__consoTransition.go(href, label, onNavigate)` and
 * `window.__festCurtain.playTransition(label, onCovered)` with synchronous
 * `conso_curtain` sessionStorage handoff and bfcache pageshow cleanup.
 */
(() => {
  const STORAGE_KEY = "conso_curtain";
  const STORAGE_TTL_MS = 5500;
  const ENTER_DURATION_MS = 580;
  const UNCOVER_DURATION_MS = 740;
  const STAGGER_MS = 50;

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const BANDS = [
    {
      color: "#0038FF", // Electric Blue
      svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#0038FF"/><polygon points="50,14 60,40 86,50 60,60 50,86 40,60 14,50 40,40" fill="#FFFFFF"/><circle cx="50" cy="50" r="9" fill="#FFD100"/></svg>',
    },
    {
      color: "#FFD100", // Sunburst Yellow
      svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#FFD100"/><rect x="26" y="26" width="48" height="48" rx="10" fill="none" stroke="#0038FF" stroke-width="6"/><rect x="26" y="26" width="48" height="48" rx="10" fill="none" stroke="#E6007E" stroke-width="6" transform="rotate(45 50 50)"/></svg>',
    },
    {
      color: "#E6007E", // Festival Pink
      svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#E6007E"/><path d="M50 16C57 42 58 43 84 50 58 57 57 58 50 84 43 58 42 57 16 50 42 43 43 42 50 16Z" fill="#FFFFFF"/></svg>',
    },
    {
      color: "#FF5500", // Sunset Orange
      svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#FFFFFF" stroke="#FF5500" stroke-width="12"/><circle cx="50" cy="50" r="16" fill="#FFD100"/></svg>',
    },
    {
      color: "#00A878", // Emerald Green
      svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#00A878"/><circle cx="50" cy="50" r="24" fill="none" stroke="#FFFFFF" stroke-width="6"/><circle cx="50" cy="50" r="9" fill="#FFFFFF"/></svg>',
    },
  ];

  const LABEL_BY_PATH = {
    "/": "Home",
    "/results": "Results",
    "/leaderboard": "Scoreboard",
    "/candidate-search": "Find Me",
    "/schedule": "Schedule",
    "/programs": "Programs",
    "/gallery": "Gallery",
    "/downloads": "Downloads",
    "/login": "Alif 2k26",
  };

  let styleInjected = false;
  function ensureStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const style = document.createElement("style");
    style.id = "conso-curtain-styles";
    style.textContent = `
    .conso-curtain {
      position: fixed;
      inset: 0;
      z-index: 99990;
      display: grid;
      grid-template-rows: repeat(5, 1fr);
      overflow: hidden;
      pointer-events: none;
      visibility: hidden;
    }
    .conso-curtain.is-active {
      visibility: visible;
      pointer-events: auto;
    }
    .conso-curtain__band {
      position: relative;
      width: 200vw;
      will-change: transform;
      transform: translate3d(-200vw, 0, 0);
    }
    .conso-curtain__band::before {
      content: "";
      position: absolute;
      inset: 0 10vh 0 0;
      background: linear-gradient(90deg, transparent 0%, var(--band-c) 18%, var(--band-c) 100%);
    }
    .conso-curtain__head {
      position: absolute;
      top: 50%;
      right: 0;
      width: 18vh;
      max-width: 20vw;
      height: 18vh;
      max-height: 20vw;
      transform: translate(-4%, -50%);
      border-radius: 50%;
      background: #FFFFFF;
      border: 3px solid rgba(255,255,255,0.95);
      display: grid;
      place-items: center;
      box-shadow: 0 10px 28px rgba(0, 56, 255, 0.24);
    }
    .conso-curtain__head svg {
      width: 82%;
      height: 82%;
      display: block;
    }
    .conso-curtain__clip {
      position: absolute;
      inset: 0 10vh 0 0;
      overflow: hidden;
    }
    .conso-curtain__word {
      position: absolute;
      left: 70vw;
      top: calc(var(--band-i) * -100%);
      width: 100vw;
      height: 500%;
      display: grid;
      place-items: center;
      pointer-events: none;
    }
    .conso-curtain__word b {
      font-family: "Outfit", "Inter", system-ui, sans-serif;
      font-size: clamp(2.4rem, 9vw, 7rem);
      font-weight: 900;
      letter-spacing: -0.04em;
      color: #FFFFFF;
      text-shadow: 0 8px 30px rgba(0, 56, 255, 0.28);
      text-align: center;
      padding: 0 1.5rem;
    }
    @media print {
      .conso-curtain {
        display: none !important;
      }
    }
  `;
    document.head.appendChild(style);
  }

  let rootEl = null;
  let bandEls = [];
  let wordEls = [];
  let busy = false;

  function ensureDOM() {
    ensureStyles();
    if (rootEl && rootEl.isConnected) return rootEl;
    rootEl = document.createElement("div");
    rootEl.className = "conso-curtain print:hidden";
    rootEl.setAttribute("aria-hidden", "true");
    rootEl.innerHTML = BANDS.map(
      (b, idx) => `
      <div class="conso-curtain__band" style="--band-c:${b.color};--band-i:${idx}">
        <span class="conso-curtain__clip">
          <span class="conso-curtain__word"><b></b></span>
        </span>
        <span class="conso-curtain__head">${b.svg}</span>
      </div>
    `
    ).join("");
    bandEls = Array.from(rootEl.querySelectorAll(".conso-curtain__band"));
    wordEls = Array.from(rootEl.querySelectorAll(".conso-curtain__word"));
    (document.body || document.documentElement).appendChild(rootEl);
    return rootEl;
  }

  function setLabel(text) {
    const clean = String(text || "Alif 2k26").trim();
    wordEls.forEach((w) => {
      const b = w.querySelector("b");
      if (b) b.textContent = clean;
    });
  }

  function clearStorageAndState() {
    document.documentElement.removeAttribute("data-conso-curtain-pending");
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    if (rootEl) {
      rootEl.classList.remove("is-active");
    }
    bandEls.forEach((b) => {
      try {
        b.getAnimations().forEach((a) => a.cancel());
      } catch {
        // ignore
      }
      b.style.transform = "";
    });
    busy = false;
  }

  function saveCurtainState(label) {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ts: Date.now(), label })
      );
    } catch {
      // ignore storage errors
    }
  }

  function resolveLabel(href, explicitLabel) {
    if (explicitLabel && String(explicitLabel).trim()) {
      return String(explicitLabel).trim();
    }
    const clean = String(href || "/").split("?")[0].replace(/\/+$/, "") || "/";
    return LABEL_BY_PATH[clean] || "Alif 2k26";
  }

  function uncoverFromCovered(label) {
    ensureDOM();
    setLabel(label || "Alif 2k26");
    rootEl.classList.add("is-active");
    document.documentElement.removeAttribute("data-conso-curtain-pending");

    if (prefersReducedMotion() || !Element.prototype.animate) {
      clearStorageAndState();
      return Promise.resolve();
    }

    const revealAnims = bandEls.map((b, i) =>
      b.animate(
        [
          { transform: "translate3d(-70vw, 0, 0)" },
          { transform: "translate3d(110vw, 0, 0)" },
        ],
        {
          duration: UNCOVER_DURATION_MS,
          delay: i * STAGGER_MS,
          easing: "cubic-bezier(0.645, 0.045, 0.355, 1)",
          fill: "both",
        }
      )
    );
    return Promise.all(revealAnims.map((a) => a.finished)).finally(() => {
      clearStorageAndState();
    });
  }

  function playTransition(label, onCovered) {
    if (busy) return;
    const finalLabel = String(label || "Alif 2k26").trim();
    if (prefersReducedMotion() || !document.body || !Element.prototype.animate) {
      if (typeof onCovered === "function") onCovered();
      clearStorageAndState();
      return;
    }
    busy = true;
    saveCurtainState(finalLabel);
    ensureDOM();
    setLabel(finalLabel);
    rootEl.classList.add("is-active");

    const coverAnims = bandEls.map((b, i) =>
      b.animate(
        [
          { transform: "translate3d(-200vw, 0, 0)" },
          { transform: "translate3d(-70vw, 0, 0)" },
        ],
        {
          duration: ENTER_DURATION_MS,
          delay: i * STAGGER_MS,
          easing: "cubic-bezier(0.645, 0.045, 0.355, 1)",
          fill: "both",
        }
      )
    );

    Promise.all(coverAnims.map((a) => a.finished))
      .then(() => {
        if (typeof onCovered === "function") onCovered();
        return uncoverFromCovered(finalLabel);
      })
      .catch(() => {
        clearStorageAndState();
      });
  }

  function go(href, label, onNavigate) {
    const resolvedLabel = resolveLabel(href, label);
    playTransition(resolvedLabel, () => {
      if (typeof onNavigate === "function") {
        onNavigate();
      } else if (typeof href === "string" && href) {
        window.location.assign(href);
      }
    });
  }

  function checkPendingOnMount() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        document.documentElement.removeAttribute("data-conso-curtain-pending");
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.ts === "number" && Date.now() - parsed.ts < STORAGE_TTL_MS) {
        uncoverFromCovered(parsed.label || "Alif 2k26");
      } else {
        clearStorageAndState();
      }
    } catch {
      clearStorageAndState();
    }
  }

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      clearStorageAndState();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkPendingOnMount, { once: true });
  } else {
    checkPendingOnMount();
  }

  const api = { go, playTransition, uncover: uncoverFromCovered };
  window.__consoTransition = api;
  window.__festCurtain = api;
})();
