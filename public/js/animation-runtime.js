(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  var EASINGS = {
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    elastic: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    bounce: "cubic-bezier(0.25, 1.85, 0.5, 0.92)",
    linear: "linear",
    bezier: "cubic-bezier(0.65, 0, 0.35, 1)",
  };

  var KF_CSS = [
    "@keyframes alifFadeIn { from { opacity: 0; } to { opacity: 1; } }",
    "@keyframes alifFadeInUp { from { opacity: 0; transform: translate3d(0, 32px, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }",
    "@keyframes alifFadeInDown { from { opacity: 0; transform: translate3d(0, -32px, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }",
    "@keyframes alifFadeInLeft { from { opacity: 0; transform: translate3d(-36px, 0, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }",
    "@keyframes alifFadeInRight { from { opacity: 0; transform: translate3d(36px, 0, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }",
    "@keyframes alifSlideInUp { from { transform: translate3d(0, 56px, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }",
    "@keyframes alifSlideInDown { from { transform: translate3d(0, -56px, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }",
    "@keyframes alifSlideInLeft { from { transform: translate3d(-64px, 0, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }",
    "@keyframes alifSlideInRight { from { transform: translate3d(64px, 0, 0); opacity: 0.15; } to { transform: translate3d(0,0,0); opacity: 1; } }",
    "@keyframes alifZoomIn { from { opacity: 0; transform: scale3d(0.65, 0.65, 1); } to { opacity: 1; transform: scale3d(1,1,1); } }",
    "@keyframes alifScaleIn { from { opacity: 0; transform: scale3d(0.84, 0.84, 1); } to { opacity: 1; transform: scale3d(1,1,1); } }",
    "@keyframes alifRotateIn { from { opacity: 0; transform: rotate(-18deg) scale(0.86); } to { opacity: 1; transform: rotate(0deg) scale(1); } }",
    "@keyframes alifFlipInX { from { opacity: 0; transform: perspective(700px) rotateX(68deg); } to { opacity: 1; transform: perspective(700px) rotateX(0deg); } }",
    "@keyframes alifFlipInY { from { opacity: 0; transform: perspective(700px) rotateY(68deg); } to { opacity: 1; transform: perspective(700px) rotateY(0deg); } }",
    "@keyframes alifBounceIn { 0% { opacity: 0; transform: scale(0.35); } 55% { opacity: 1; transform: scale(1.07); } 78% { transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }",
    "@keyframes alifLightSpeedIn { from { opacity: 0; transform: translate3d(80px,0,0) skewX(-22deg); } 65% { opacity: 1; transform: skewX(10deg); } to { transform: skewX(0deg); opacity: 1; } }",
    "@keyframes alifPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.07); } }",
    "@keyframes alifFlash { 0%,50%,100% { opacity: 1; } 25%,75% { opacity: 0.18; } }",
    "@keyframes alifShake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-8px); } 40%,80% { transform: translateX(8px); } }",
    "@keyframes alifRubberBand { 0%,100% { transform: scale3d(1,1,1); } 30% { transform: scale3d(1.2,0.8,1); } 45% { transform: scale3d(0.84,1.16,1); } 65% { transform: scale3d(1.08,0.92,1); } }",
    "@keyframes alifSwing { 20% { transform: rotate(12deg); } 40% { transform: rotate(-9deg); } 60% { transform: rotate(5deg); } 80% { transform: rotate(-3deg); } 100% { transform: rotate(0deg); } }",
    "@keyframes alifWobble { 0%,100% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-10px) rotate(-4deg); } 50% { transform: translateX(8px) rotate(3deg); } 75% { transform: translateX(-5px) rotate(-2deg); } }",
    "@keyframes alifJello { 0%,100% { transform: skewX(0) skewY(0); } 30% { transform: skewX(-10deg) skewY(-6deg); } 50% { transform: skewX(8deg) skewY(4deg); } 75% { transform: skewX(-4deg) skewY(-2deg); } }",
    "@keyframes alifTada { 0%,100% { transform: scale(1) rotate(0); } 20% { transform: scale(0.92) rotate(-4deg); } 45%,65% { transform: scale(1.09) rotate(4deg); } 55%,75% { transform: scale(1.09) rotate(-4deg); } }",
    "@keyframes alifBounce { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-18px); } 65% { transform: translateY(-8px); } }",
    "@keyframes alifFloatingLoop { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }",
    "@keyframes alifHeartbeat { 0%,100% { transform: scale(1); } 18% { transform: scale(1.12); } 32% { transform: scale(1); } 46% { transform: scale(1.08); } }",
    "@keyframes alifPopIn { 0% { opacity: 0; transform: scale(0.4); } 70% { opacity: 1; transform: scale(1.09); } 100% { opacity: 1; transform: scale(1); } }",
    "@keyframes alifRollIn { from { opacity: 0; transform: translateX(-60px) rotate(-90deg); } to { opacity: 1; transform: translateX(0) rotate(0); } }",
    "@keyframes alifHinge { 0% { transform-origin: top left; transform: rotate(0deg); } 30% { transform-origin: top left; transform: rotate(24deg); } 65% { transform-origin: top left; transform: rotate(12deg); } 100% { transform: rotate(0deg); } }",
    "@keyframes alifElasticPop { 0% { opacity: 0; transform: scale(0.6); } 60% { opacity: 1; transform: scale(1.1); } 80% { transform: scale(0.96); } 100% { opacity: 1; transform: scale(1); } }",
    "@keyframes alifBreatheLoop { 0%,100% { transform: scale(1); opacity: 0.94; } 50% { transform: scale(1.035); opacity: 1; } }",
    "@keyframes alifMaskReveal { from { clip-path: inset(0 0 100% 0); transform: translateY(16px); opacity: 0.2; } to { clip-path: inset(0 0 0 0); transform: translateY(0); opacity: 1; } }",
    "@keyframes alifLineReveal { from { clip-path: inset(0 100% 0 0); opacity: 0.3; } to { clip-path: inset(0 0 0 0); opacity: 1; } }",
    "@keyframes alifTextMorph { from { filter: blur(12px); letter-spacing: 0.14em; opacity: 0; } to { filter: blur(0px); letter-spacing: inherit; opacity: 1; } }",
    "@keyframes alifGradientSweep { 0% { filter: hue-rotate(0deg) saturate(1.3); } 50% { filter: hue-rotate(60deg) brightness(1.18); } 100% { filter: hue-rotate(0deg) saturate(1); } }",
    "@keyframes alifOutlineToFill { 0% { -webkit-text-stroke: 1.5px currentColor; opacity: 0.35; } 60% { opacity: 0.85; } 100% { -webkit-text-stroke: 0px transparent; opacity: 1; } }",
    "@keyframes alifNeonFlicker { 0%,19%,23%,52%,100% { opacity: 1; text-shadow: 0 0 14px rgba(56,189,248,0.85); } 21%,25% { opacity: 0.38; text-shadow: none; } 54% { opacity: 0.72; } }",
    "@keyframes alifTextGlitch { 0%,100% { text-shadow: none; transform: translate(0); } 20% { text-shadow: -3px 0 #ef4444, 3px 0 #22d3ee; transform: translate(-2px, 1px); } 45% { text-shadow: 3px 0 #ef4444, -3px 0 #22d3ee; transform: translate(2px, -1px); } 75% { text-shadow: -2px 0 #22d3ee; transform: translate(0); } }",
    "@keyframes alifHandwritingDraw { from { clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); opacity: 0.2; } to { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); opacity: 1; } }",
    "@keyframes alifTrackingExpand { from { letter-spacing: -0.06em; opacity: 0; } to { letter-spacing: inherit; opacity: 1; } }",
    "@keyframes alifWordHi { 0% { filter: brightness(0.8); } 45% { filter: brightness(1.35) drop-shadow(0 0 10px rgba(250,204,21,0.5)); } 100% { filter: brightness(1); } }",
    "@keyframes alifScrollBlur { from { opacity: 0; filter: blur(14px); transform: translateY(18px); } to { opacity: 1; filter: blur(0px); transform: translateY(0); } }",
    "@keyframes alifClipDiag { from { clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); opacity: 0.15; } to { clip-path: polygon(0 0, 140% 0, 100% 100%, 0 100%); opacity: 1; } }",
    "@keyframes alifExpandCard { from { transform: scaleX(0.76); opacity: 0.3; } to { transform: scaleX(1); opacity: 1; } }",
    "@keyframes alifPerspTilt { from { opacity: 0; transform: perspective(800px) rotateX(18deg) rotateY(-8deg) translateY(20px); } to { opacity: 1; transform: perspective(800px) rotateX(0) rotateY(0) translateY(0); } }",
    "@keyframes alifCurtain { from { clip-path: inset(0 50% 0 50%); opacity: 0.25; } to { clip-path: inset(0 0 0 0); opacity: 1; } }",
    "@keyframes alifUnfold { from { opacity: 0; transform: perspective(700px) rotate(-8deg) rotateX(22deg); } to { opacity: 1; transform: perspective(700px) rotate(0) rotateX(0); } }",
    "@keyframes alifKenBurns { 0% { transform: scale(1) translate(0, 0); } 50% { transform: scale(1.1) translate(-2%, -1.5%); } 100% { transform: scale(1) translate(0, 0); } }",
    "@keyframes alifShimmerSweep { 0% { filter: brightness(1); } 45% { filter: brightness(1.32) contrast(1.08); } 100% { filter: brightness(1); } }",
    "@keyframes alifIris { from { clip-path: circle(8% at 50% 50%); opacity: 0.25; } to { clip-path: circle(100% at 50% 50%); opacity: 1; } }",
    "@keyframes alifWaveWarp { 0%,100% { transform: skewX(0deg) scale(1); } 30% { transform: skewX(4deg) scale(1.02); } 65% { transform: skewX(-4deg) scale(1.01); } }",
    "@keyframes alifFilmExposure { from { opacity: 0; filter: brightness(1.85) sepia(0.35) contrast(0.85); } to { opacity: 1; filter: brightness(1) sepia(0) contrast(1); } }",
    "@keyframes alifHoverGlow { 0%,100% { transform: scale(1); box-shadow: none; } 50% { transform: scale(1.05); box-shadow: 0 0 24px rgba(56,189,248,0.55); } }",
    "@keyframes alifBorderDraw { 0% { box-shadow: inset 0 0 0 0 #22D3EE; } 50% { box-shadow: inset 0 0 0 2.5px #22D3EE; } 100% { box-shadow: inset 0 0 0 1px rgba(34,211,238,0.45); } }",
    "@keyframes alifSpringPush { 0%,100% { transform: scale(1); } 40% { transform: scale(0.92); } 75% { transform: scale(1.05); } }",
    "@keyframes alifFloatShadow { 0%,100% { transform: translateY(0); filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2)); } 50% { transform: translateY(-6px); filter: drop-shadow(0 18px 22px rgba(0,0,0,0.42)); } }",
    "@keyframes alifLiquidMorph { 0%,100% { border-radius: 16px; } 35% { border-radius: 28px 10px 26px 12px; } 70% { border-radius: 10px 28px 12px 26px; } }",
    "@keyframes alifTactilePress { 0%,100% { transform: translateY(0) scale(1); } 40% { transform: translateY(3px) scale(0.96); } }",
    "@keyframes alifCharItem { from { opacity: 0; transform: translateY(14px) scale(0.9); } to { opacity: 1; transform: translateY(0) scale(1); } }",
    "@keyframes alifChar3D { from { opacity: 0; transform: perspective(400px) rotateX(85deg); } to { opacity: 1; transform: perspective(400px) rotateX(0); } }",
    "@keyframes alifCharWave { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }",
    "@keyframes alifRippleWave { from { transform: translate(-50%,-50%) scale(0); opacity: 0.72; } to { transform: translate(-50%,-50%) scale(3.5); opacity: 0; } }",
    ".alif-anim-char { display: inline-block; will-change: transform, opacity; }",
    ".alif-anim-cursor { display: inline-block; margin-left: 2px; color: #22D3EE; animation: alifFlash 0.7s infinite; }",
    ".alif-anim-wait { opacity: 0; }"
  ].join("\n");

  var KF_MAP = {
    "fade-in": "alifFadeIn",
    "fade-in-up": "alifFadeInUp",
    "fade-in-down": "alifFadeInDown",
    "fade-in-left": "alifFadeInLeft",
    "fade-in-right": "alifFadeInRight",
    "slide-in-up": "alifSlideInUp",
    "slide-in-down": "alifSlideInDown",
    "slide-in-left": "alifSlideInLeft",
    "slide-in-right": "alifSlideInRight",
    "zoom-in": "alifZoomIn",
    "scale-in": "alifScaleIn",
    "rotate-in": "alifRotateIn",
    "flip-in-x": "alifFlipInX",
    "flip-in-y": "alifFlipInY",
    "bounce-in": "alifBounceIn",
    "light-speed-in": "alifLightSpeedIn",
    "pulse": "alifPulse",
    "flash": "alifFlash",
    "shake": "alifShake",
    "rubber-band": "alifRubberBand",
    "swing": "alifSwing",
    "wobble": "alifWobble",
    "jello": "alifJello",
    "tada": "alifTada",
    "bounce": "alifBounce",
    "floating-loop": "alifFloatingLoop infinite",
    "heartbeat": "alifHeartbeat",
    "pop-in": "alifPopIn",
    "roll-in": "alifRollIn",
    "hinge": "alifHinge",
    "elastic-pop": "alifElasticPop",
    "breathe-loop": "alifBreatheLoop infinite",
    "text-mask-reveal": "alifMaskReveal",
    "line-reveal": "alifLineReveal",
    "text-morph": "alifTextMorph",
    "gradient-sweep": "alifGradientSweep",
    "outline-to-fill": "alifOutlineToFill",
    "neon-flicker": "alifNeonFlicker",
    "text-glitch": "alifTextGlitch",
    "handwriting-draw": "alifHandwritingDraw",
    "letter-spacing-expand": "alifTrackingExpand",
    "scroll-fade-in": "alifFadeIn",
    "scroll-slide-up": "alifFadeInUp",
    "scroll-zoom-in": "alifZoomIn",
    "scroll-blur-reveal": "alifScrollBlur",
    "scroll-clip-mask": "alifClipDiag",
    "sticky-card-stack": "alifFadeInUp",
    "expanding-scroll-card": "alifExpandCard",
    "scroll-word-highlight": "alifWordHi",
    "scroll-horizontal-slide": "alifFadeInLeft",
    "parallax-lift": "alifFadeInUp",
    "scroll-perspective-tilt": "alifPerspTilt",
    "curtain-reveal": "alifCurtain",
    "scroll-counter-pop": "alifElasticPop",
    "scroll-rotate-unfold": "alifUnfold",
    "ken-burns": "alifKenBurns",
    "diagonal-curtain": "alifClipDiag",
    "zoom-hover-lift": "alifZoomIn",
    "tilt-3d-hover": "alifPerspTilt",
    "dual-layer-reveal": "alifFadeInLeft",
    "dual-split-reveal": "alifCurtain",
    "shimmer-sweep": "alifShimmerSweep",
    "lens-blur-focus": "alifScrollBlur",
    "glitch-photo": "alifTextGlitch",
    "wave-warp": "alifWaveWarp",
    "iris-circle-reveal": "alifIris",
    "film-grain-fade": "alifFilmExposure",
    "magnetic-pull": "alifHoverGlow",
    "ripple-click": "alifSpringPush",
    "hover-scale-glow": "alifHoverGlow",
    "border-draw": "alifBorderDraw",
    "icon-bounce": "alifBounce",
    "spring-push": "alifSpringPush",
    "floating-shadow": "alifFloatShadow",
    "liquid-morph": "alifLiquidMorph",
    "sheen-swipe": "alifShimmerSweep",
    "press-tactile": "alifTactilePress"
  };

  function ensureStyles() {
    if (document.getElementById("alif-anim-runtime-styles")) return;
    var s = document.createElement("style");
    s.id = "alif-anim-runtime-styles";
    s.textContent = KF_CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function runTextFx(el, cfg) {
    var origText = el.textContent || "";
    if (!origText.trim()) return false;
    var origHtml = el.getAttribute("data-alif-orig-html");
    if (origHtml === null) {
      el.setAttribute("data-alif-orig-html", el.innerHTML);
    }
    var delayMs = Math.round((cfg.delay || 0) * 1000);
    var durMs = Math.round((cfg.duration || 0.9) * 1000);

    if (cfg.id === "typewriter") {
      el.textContent = "";
      var cursor = document.createElement("span");
      cursor.className = "alif-anim-cursor";
      cursor.textContent = "|";
      el.appendChild(cursor);
      var stepMs = Math.max(18, Math.round(durMs / Math.max(1, origText.length)));
      for (var i = 0; i < origText.length; i++) {
        (function (ch, idx) {
          window.setTimeout(function () {
            if (!cursor.parentNode) return;
            cursor.parentNode.insertBefore(document.createTextNode(ch), cursor);
          }, delayMs + idx * stepMs);
        })(origText[i], i);
      }
      window.setTimeout(function () {
        if (cursor.parentNode) cursor.remove();
        var saved = el.getAttribute("data-alif-orig-html");
        if (saved !== null) el.innerHTML = saved;
      }, delayMs + origText.length * stepMs + 500);
      return true;
    }

    if (cfg.id === "text-scramble") {
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*";
      var total = 18;
      var tick = Math.max(20, Math.round(durMs / total));
      for (var st = 0; st <= total; st++) {
        (function (step) {
          window.setTimeout(function () {
            var rev = Math.floor((step / total) * origText.length);
            var buf = "";
            for (var j = 0; j < origText.length; j++) {
              buf += (j < rev || origText[j] === " " || origText[j] === "\n")
                ? origText[j]
                : chars[Math.floor(Math.random() * chars.length)];
            }
            el.textContent = buf;
            if (step === total) {
              var saved = el.getAttribute("data-alif-orig-html");
              if (saved !== null) el.innerHTML = saved;
            }
          }, delayMs + step * tick);
        })(st);
      }
      return true;
    }

    if (
      (cfg.id === "char-reveal" ||
        cfg.id === "word-reveal" ||
        cfg.id === "kinetic-assemble" ||
        cfg.id === "text-wave-ripple" ||
        cfg.id === "text-3d-flip") &&
      el.children.length === 0
    ) {
      el.textContent = "";
      var parts = cfg.id === "word-reveal" ? origText.split(/(\s+)/) : origText.split("");
      var stagger = Math.min(70, Math.round((durMs * 0.55) / Math.max(1, parts.length)));
      var kf =
        cfg.id === "text-wave-ripple"
          ? "alifCharWave"
          : cfg.id === "text-3d-flip"
          ? "alifChar3D"
          : "alifCharItem";
      var ease = EASINGS[cfg.easing] || EASINGS["ease-out"];
      parts.forEach(function (part, idx) {
        if (/^\s+$/.test(part)) {
          el.appendChild(document.createTextNode(part));
          return;
        }
        var sp = document.createElement("span");
        sp.className = "alif-anim-char";
        sp.textContent = part;
        sp.style.animation =
          kf +
          " " +
          Math.max(0.28, (cfg.duration || 0.8) * 0.55).toFixed(2) +
          "s " +
          ease +
          " " +
          ((delayMs + idx * stagger) / 1000).toFixed(3) +
          "s both";
        el.appendChild(sp);
      });
      window.setTimeout(function () {
        var saved = el.getAttribute("data-alif-orig-html");
        if (saved !== null) el.innerHTML = saved;
      }, delayMs + parts.length * stagger + Math.round((cfg.duration || 0.8) * 700));
      return true;
    }

    return false;
  }

  function playElement(el, cfg, ev) {
    ensureStyles();
    el.classList.remove("alif-anim-wait");
    if (ev && cfg.id === "ripple-click") {
      var rect = el.getBoundingClientRect();
      var ripple = document.createElement("span");
      var size = Math.max(rect.width, rect.height);
      ripple.style.cssText =
        "position:absolute;border-radius:999px;pointer-events:none;background:rgba(34,211,238,0.35);" +
        "width:" + size + "px;height:" + size + "px;" +
        "left:" + (ev.clientX - rect.left) + "px;top:" + (ev.clientY - rect.top) + "px;" +
        "animation:alifRippleWave 0.6s ease-out forwards;";
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.style.overflow = "hidden";
      el.appendChild(ripple);
      window.setTimeout(function () { ripple.remove(); }, 650);
    }

    if (runTextFx(el, cfg)) return;

    var kf = KF_MAP[cfg.id] || "alifFadeIn";
    var ease = EASINGS[cfg.easing] || EASINGS["ease-out"];
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation =
      kf +
      " " +
      Number(cfg.duration || 0.75).toFixed(2) +
      "s " +
      ease +
      " " +
      Number(cfg.delay || 0).toFixed(2) +
      "s both";
  }

  function attachInteractiveTracking(el, cfg) {
    if (cfg.id !== "magnetic-pull" && cfg.id !== "tilt-3d-hover") return;
    el.addEventListener("mousemove", function (e) {
      var r = el.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width / 2);
      var dy = (e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height / 2);
      el.style.transition = "transform 0.16s ease-out";
      if (cfg.id === "magnetic-pull") {
        el.style.transform = "translate3d(" + (dx * 8).toFixed(1) + "px," + (dy * 6).toFixed(1) + "px,0)";
      } else {
        el.style.transform =
          "perspective(700px) rotateX(" + (-dy * 8).toFixed(1) + "deg) rotateY(" + (dx * 10).toFixed(1) + "deg)";
      }
    });
    el.addEventListener("mouseleave", function () {
      el.style.transition = "transform 0.35s ease-out";
      el.style.transform = "";
    });
  }

  function init() {
    ensureStyles();
    var nodes = document.querySelectorAll("[data-alif-anim]");
    if (!nodes.length) return;

    var scrollTargets = [];
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.getAttribute("data-alif-anim-bound")) return;
      var raw = el.getAttribute("data-alif-anim");
      if (!raw) return;
      var cfg;
      try {
        cfg = JSON.parse(raw);
      } catch (e) {
        return;
      }
      if (!cfg || !cfg.id) return;
      el.setAttribute("data-alif-anim-bound", "1");

      var trig = cfg.trigger || "load";
      attachInteractiveTracking(el, cfg);

      if (trig === "hover") {
        el.addEventListener("mouseenter", function (ev) { playElement(el, cfg, ev); });
        el.addEventListener("touchstart", function (ev) { playElement(el, cfg, ev); }, { passive: true });
      } else if (trig === "click") {
        el.addEventListener("click", function (ev) { playElement(el, cfg, ev); });
      } else if (trig === "scroll") {
        el.classList.add("alif-anim-wait");
        scrollTargets.push({ el: el, cfg: cfg });
      } else {
        playElement(el, cfg);
      }
    });

    if (scrollTargets.length && "IntersectionObserver" in window) {
      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            for (var i = 0; i < scrollTargets.length; i++) {
              if (scrollTargets[i].el === entry.target) {
                var item = scrollTargets[i];
                if (entry.isIntersecting) {
                  playElement(item.el, item.cfg);
                  if (item.cfg.once !== false) {
                    obs.unobserve(item.el);
                  }
                } else if (item.cfg.once === false) {
                  item.el.classList.add("alif-anim-wait");
                  item.el.style.animation = "";
                }
                break;
              }
            }
          });
        },
        { threshold: 0.14 }
      );
      scrollTargets.forEach(function (item) { obs.observe(item.el); });
    } else {
      scrollTargets.forEach(function (item) { playElement(item.el, item.cfg); });
    }
  }

  window.AlifAnimRuntime = { init: init, playElement: playElement };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
