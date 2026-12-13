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

  var ADV_TEXT_IDS = {
    "var-font-weight-wave": 1, "var-font-width-pulse": 1, "perspective-distortion": 1, "3d-extruded-depth": 1,
    "liquid-typography": 1, "wave-distortion": 1, "baseline-wave": 1, "rotation-wave": 1,
    "elastic-stretch": 1, "compression-expansion": 1, "gravity-drop-physics": 1, "magnetic-cursor-text": 1,
    "circular-motion-text": 1, "spiral-assemble-text": 1, "orbit-text": 1, "pendulum-swing-text": 1,
    "bounce-physics-text": 1, "floating-letters": 1, "letter-morphing": 1, "seq-3d-flip": 1,
    "rand-3d-flip": 1, "seq-rotate": 1, "rand-rotate": 1, "letter-scatter": 1, "letter-assemble": 1,
    "letter-disassemble": 1, "letter-explosion": 1, "letter-implosion": 1, "letter-shatter": 1,
    "particle-formation": 1, "particle-dissolve": 1, "falling-gravity-letters": 1, "rolling-letters": 1,
    "sliding-puzzle-letters": 1, "letter-swap": 1, "letter-shuffle": 1, "letter-squeeze-stretch": 1,
    "spin-formation": 1, "word-stagger": 1, "word-3d-flip": 1, "word-rotation": 1, "word-morph": 1,
    "word-shuffle": 1, "word-scramble-decrypt": 1, "word-assembly": 1, "word-scatter-explosion": 1,
    "word-wave": 1, "word-elastic-bounce": 1, "word-orbit-spiral": 1, "sliding-track-carousel": 1,
    "word-perspective-flip": 1, "word-mask-transition": 1, "word-highlight-sweep": 1, "word-color-shift": 1,
    "word-gravity-fall": 1
  };

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function ensureStyles() {
    if (document.getElementById("alif-anim-runtime-styles")) return;
    var s = document.createElement("style");
    s.id = "alif-anim-runtime-styles";
    s.textContent = KF_CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function resolveEase(cfg) {
    if (cfg && cfg.easing === "bezier" && Array.isArray(cfg.customBezier) && cfg.customBezier.length === 4) {
      return "cubic-bezier(" + cfg.customBezier.join(",") + ")";
    }
    return EASINGS[(cfg && cfg.easing) || "ease-out"] || EASINGS["ease-out"];
  }

  function runAdvancedText(el, cfg) {
    if (!ADV_TEXT_IDS[cfg.id]) return false;
    var origText = el.textContent || "";
    if (!origText.trim()) return false;
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", origText.trim());

    var dur = (cfg.duration || 1.1) / Math.max(0.25, cfg.speed || 1);
    var durMs = Math.round(dur * 1000);
    var delayMs = Math.round((cfg.delay || 0) * 1000);
    var intensity = cfg.intensity || 1;
    var ease = resolveEase(cfg);

    if (cfg.id === "liquid-typography") {
      var svgEl = document.getElementById("alif-liquid-txt-svg");
      if (!svgEl) {
        svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svgEl.id = "alif-liquid-txt-svg";
        svgEl.style.cssText = "position:absolute;width:0;height:0;pointer-events:none;";
        svgEl.innerHTML = '<defs><filter id="alif-liquid-turb"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.08" numOctaves="2" result="noise"><animate attributeName="baseFrequency" values="0.02 0.09;0.005 0.01;0.02 0.09" dur="1.8s" repeatCount="1"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="16"/></filter></defs>';
        document.body.appendChild(svgEl);
      }
      el.style.filter = "url(#alif-liquid-turb)";
      window.setTimeout(function () { el.style.filter = ""; }, durMs + delayMs + 150);
      return true;
    }

    if (el.children.length > 0) return false;
    if (!el.getAttribute("data-alif-orig-html")) el.setAttribute("data-alif-orig-html", el.innerHTML);

    var isWord = cfg.id.indexOf("word-") === 0 || cfg.id === "sliding-track-carousel";
    if (cfg.id === "word-scramble-decrypt") {
      var words = origText.split(/(\s+)/);
      var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*";
      var steps = 16;
      for (var s = 0; s <= steps; s++) {
        (function (st) {
          window.setTimeout(function () {
            var rev = Math.floor((st / steps) * words.length);
            el.textContent = words.map(function (w, wi) {
              if (/^\s+$/.test(w) || wi < rev) return w;
              return w.split("").map(function () { return glyphs[Math.floor(Math.random() * glyphs.length)]; }).join("");
            }).join("");
            if (st === steps) {
              var saved = el.getAttribute("data-alif-orig-html");
              if (saved !== null) el.innerHTML = saved;
            }
          }, delayMs + Math.round((st / steps) * durMs));
        })(s);
      }
      return true;
    }

    var parts = isWord ? origText.split(/(\s+)/) : origText.split("");
    el.textContent = "";
    var spans = [];
    parts.forEach(function (part) {
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); return; }
      var sp = document.createElement("span");
      sp.className = "alif-anim-char";
      sp.textContent = part;
      el.appendChild(sp);
      spans.push(sp);
    });

    if (cfg.id === "magnetic-cursor-text") {
      el.addEventListener("mousemove", function (e) {
        spans.forEach(function (sp) {
          var r = sp.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          var d = Math.hypot(dx, dy);
          if (d < 110) {
            var p = (1 - d / 110) * 16 * intensity;
            var a = Math.atan2(dy, dx);
            sp.style.transition = "transform 0.16s ease-out";
            sp.style.transform = "translate3d(" + (-Math.cos(a) * p).toFixed(1) + "px," + (-Math.sin(a) * p).toFixed(1) + "px,0)";
          } else {
            sp.style.transform = "";
          }
        });
      });
      el.addEventListener("mouseleave", function () {
        spans.forEach(function (sp) { sp.style.transform = ""; });
      });
      return true;
    }

    var total = Math.max(1, spans.length);
    var stagger = Math.min(75, Math.round((durMs * 0.48) / total));
    var itemMs = Math.max(260, Math.round(durMs * 0.58));

    spans.forEach(function (sp, idx) {
      var seed = ((idx * 37 + 13) % 100) / 100;
      var d = delayMs + idx * stagger;
      var frames = null;
      if (cfg.id.indexOf("3d-flip") >= 0 || cfg.id === "word-perspective-flip") {
        frames = [
          { opacity: 0, transform: "perspective(420px) rotateX(90deg) scale(0.85)" },
          { opacity: 1, transform: "perspective(420px) rotateX(0deg) scale(1)" }
        ];
      } else if (cfg.id.indexOf("rotate") >= 0 || cfg.id === "spin-formation") {
        var deg = cfg.id === "spin-formation" ? 360 : (seed - 0.5) * 180;
        frames = [
          { opacity: 0, transform: "rotate(" + deg + "deg) scale(0.5)" },
          { opacity: 1, transform: "rotate(0deg) scale(1)" }
        ];
      } else if (cfg.id.indexOf("wave") >= 0) {
        frames = [
          { transform: "translateY(0)" },
          { transform: "translateY(" + (-12 * intensity) + "px)" },
          { transform: "translateY(0)" }
        ];
      } else if (cfg.id.indexOf("gravity") >= 0 || cfg.id.indexOf("bounce") >= 0) {
        frames = [
          { opacity: 0, transform: "translateY(" + (-58 * intensity) + "px)" },
          { opacity: 1, transform: "translateY(4px)", offset: 0.65 },
          { opacity: 1, transform: "translateY(0)" }
        ];
      } else if (cfg.id.indexOf("explosion") >= 0 || cfg.id.indexOf("scatter") >= 0 || cfg.id.indexOf("shatter") >= 0) {
        var ang = seed * Math.PI * 2;
        frames = [
          { opacity: 0, transform: "translate(" + (Math.cos(ang) * 44 * intensity).toFixed(1) + "px," + (Math.sin(ang) * 44 * intensity).toFixed(1) + "px) scale(0.5)" },
          { opacity: 1, transform: "translate(0,0) scale(1)" }
        ];
      } else if (cfg.id === "rolling-letters") {
        frames = [
          { opacity: 0, transform: "translateX(-46px) rotate(-360deg)" },
          { opacity: 1, transform: "translateX(0) rotate(0)" }
        ];
      } else {
        frames = [
          { opacity: 0, transform: "translateY(14px) scale(0.88)" },
          { opacity: 1, transform: "translateY(0) scale(1)" }
        ];
      }
      if (sp.animate) {
        sp.animate(frames, { duration: itemMs, delay: d, easing: ease, fill: "both" });
      } else {
        sp.style.animation = "alifCharItem " + (itemMs / 1000).toFixed(2) + "s " + ease + " " + (d / 1000).toFixed(3) + "s both";
      }
    });

    window.setTimeout(function () {
      var saved = el.getAttribute("data-alif-orig-html");
      if (saved !== null) el.innerHTML = saved;
    }, delayMs + spans.length * stagger + itemMs + 120);
    return true;
  }

  function runTextFx(el, cfg) {
    if (runAdvancedText(el, cfg)) return true;
    var origText = el.textContent || "";
    if (!origText.trim()) return false;
    var origHtml = el.getAttribute("data-alif-orig-html");
    if (origHtml === null) el.setAttribute("data-alif-orig-html", el.innerHTML);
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
      var ease = resolveEase(cfg);
      parts.forEach(function (part, idx) {
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); return; }
        var sp = document.createElement("span");
        sp.className = "alif-anim-char";
        sp.textContent = part;
        sp.style.animation =
          kf + " " + Math.max(0.28, (cfg.duration || 0.8) * 0.55).toFixed(2) +
          "s " + ease + " " + ((delayMs + idx * stagger) / 1000).toFixed(3) + "s both";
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
    if (!KF_MAP[cfg.id]) return;

    var kf = KF_MAP[cfg.id];
    var ease = resolveEase(cfg);
    var dur = (cfg.duration || 0.75) / Math.max(0.25, cfg.speed || 1);
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation =
      kf + " " + Number(dur).toFixed(2) + "s " + ease + " " + Number(cfg.delay || 0).toFixed(2) + "s both";
  }

  // ===== CAPCUT KEYFRAME TIMELINE EVALUATOR =====
  function evalCubicBezier(x, x1, y1, x2, y2) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var sx = function (t) { return ((ax * t + bx) * t + cx) * t; };
    var sdx = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    var sy = function (t) { return ((ay * t + by) * t + cy) * t; };
    var t = x;
    for (var i = 0; i < 6; i++) {
      var err = sx(t) - x;
      if (Math.abs(err) < 1e-5) return sy(t);
      var dx = sdx(t);
      if (Math.abs(dx) < 1e-5) break;
      t -= err / dx;
    }
    var lo = 0, hi = 1;
    t = clamp(t, 0, 1);
    for (var j = 0; j < 10; j++) {
      var cur = sx(t);
      if (Math.abs(cur - x) < 1e-5) break;
      if (x > cur) lo = t; else hi = t;
      t = (lo + hi) * 0.5;
    }
    return sy(t);
  }

  function evalEasing(easing, rawT, bez) {
    var t = clamp(rawT, 0, 1);
    if (t === 0 || t === 1) return t;
    if (easing === "linear") return t;
    if (easing === "ease-in") return evalCubicBezier(t, 0.42, 0, 1, 1);
    if (easing === "ease-out") return evalCubicBezier(t, 0, 0, 0.58, 1);
    if (easing === "ease-in-out") return evalCubicBezier(t, 0.42, 0, 0.58, 1);
    if (easing === "power1") return 1 - Math.pow(1 - t, 1.6);
    if (easing === "power2") return 1 - Math.pow(1 - t, 2);
    if (easing === "power3") return 1 - Math.pow(1 - t, 3);
    if (easing === "power4") return 1 - Math.pow(1 - t, 4);
    if (easing === "sine") return -(Math.cos(Math.PI * t) - 1) / 2;
    if (easing === "circ") return Math.sqrt(1 - Math.pow(t - 1, 2));
    if (easing === "expo") return 1 - Math.pow(2, -10 * t);
    if (easing === "back") { var c1 = 1.70158; return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
    if (easing === "elastic") return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    if (easing === "bounce") {
      var n1 = 7.5625, d1 = 2.75, u = t;
      if (u < 1 / d1) return n1 * u * u;
      if (u < 2 / d1) return n1 * (u -= 1.5 / d1) * u + 0.75;
      if (u < 2.5 / d1) return n1 * (u -= 2.25 / d1) * u + 0.9375;
      return n1 * (u -= 2.625 / d1) * u + 0.984375;
    }
    if (easing === "spring") return 1 - Math.exp(-6.2 * t) * Math.cos(t * 13.5);
    if (easing === "steps") return Math.floor(t * 6) / 6;
    if (bez && bez.length === 4) return evalCubicBezier(t, bez[0], bez[1], bez[2], bez[3]);
    return evalCubicBezier(t, 0.22, 1, 0.36, 1);
  }

  var CLIP_MAP = {
    "inset-half": "inset(25% 25% 25% 25%)",
    "inset-full": "inset(50% 50% 50% 50%)",
    "circle-small": "circle(12% at 50% 50%)",
    "circle-full": "circle(100% at 50% 50%)",
    "diamond": "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
    "hexagon": "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)",
    "star": "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
    "diagonal": "polygon(0% 0%, 100% 0%, 75% 100%, 0% 100%)"
  };

  function applyKeyframeAtProgress(el, cfg, u) {
    var kfs = cfg.keyframes.slice().sort(function (a, b) { return a.timePct - b.timePct; });
    if (!kfs.length) return;
    var pct = clamp(u, 0, 1) * 100;
    var keys = {};
    kfs.forEach(function (k) { Object.keys(k.props || {}).forEach(function (p) { keys[p] = 1; }); });
    var props = {};
    Object.keys(keys).forEach(function (pk) {
      var rel = kfs.filter(function (k) { return k.props && k.props[pk] !== undefined; });
      if (!rel.length) return;
      if (pct <= rel[0].timePct) { props[pk] = rel[0].props[pk]; return; }
      if (pct >= rel[rel.length - 1].timePct) { props[pk] = rel[rel.length - 1].props[pk]; return; }
      var prev = rel[0], next = rel[rel.length - 1];
      for (var i = 0; i < rel.length - 1; i++) {
        if (pct >= rel[i].timePct && pct <= rel[i + 1].timePct) { prev = rel[i]; next = rel[i + 1]; break; }
      }
      var lt = clamp((pct - prev.timePct) / Math.max(0.0001, next.timePct - prev.timePct), 0, 1);
      var et = evalEasing(prev.easing, lt, prev.bezier);
      var v0 = prev.props[pk], v1 = next.props[pk];
      props[pk] = (typeof v0 === "number" && typeof v1 === "number") ? (v0 + (v1 - v0) * et) : (et < 0.5 ? v0 : v1);
    });

    var tr = [];
    if (props.x !== undefined || props.y !== undefined) tr.push("translate3d(" + (props.x || 0).toFixed(1) + "px," + (props.y || 0).toFixed(1) + "px,0)");
    if (props.scale !== undefined) tr.push("scale(" + props.scale.toFixed(3) + ")");
    if (props.rotate !== undefined) tr.push("rotate(" + props.rotate.toFixed(1) + "deg)");
    if (props.skewX !== undefined || props.skewY !== undefined) tr.push("skew(" + (props.skewX || 0).toFixed(1) + "deg," + (props.skewY || 0).toFixed(1) + "deg)");
    if (tr.length) el.style.transform = tr.join(" ");
    if (props.transformOrigin) el.style.transformOrigin = props.transformOrigin;
    if (props.opacity !== undefined) el.style.opacity = String(clamp(props.opacity, 0, 1));
    if (props.blur !== undefined) el.style.filter = props.blur > 0.05 ? "blur(" + props.blur.toFixed(1) + "px)" : "";
    if (props.width > 0) el.style.width = Math.round(props.width) + "px";
    if (props.height > 0) el.style.height = Math.round(props.height) + "px";
    if (props.color) el.style.color = props.color;
    if (props.borderRadius !== undefined) el.style.borderRadius = Math.round(props.borderRadius) + "px";
    if (props.clipPath !== undefined) el.style.clipPath = CLIP_MAP[props.clipPath] || (props.clipPath === "none" ? "" : props.clipPath);
  }

  function playKeyframeTimeline(el, cfg) {
    if (cfg.pinElement) {
      el.style.position = "sticky";
      el.style.top = "18vh";
    }
    var totalMs = Math.max(80, ((cfg.duration || 1.5) / Math.max(0.25, cfg.speed || 1)) * 1000);
    var start = performance.now();
    function tick(now) {
      var raw = (now - start) / totalMs;
      if (!cfg.loop && raw >= 1) {
        applyKeyframeAtProgress(el, cfg, cfg.yoyo ? 0 : 1);
        return;
      }
      var cyc = Math.floor(raw);
      var u = raw - cyc;
      if (cfg.yoyo && cyc % 2 === 1) u = 1 - u;
      applyKeyframeAtProgress(el, cfg, u);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ===== MOTION PATH RUNTIME =====
  function samplePath(cfg, u) {
    var s = cfg.scale || 1, tau = Math.PI * 2, x = 0, y = 0, dx = 1, dy = 0, z = 1;
    if (cfg.id === "straight-line") { x = (-90 + 180 * u) * s; y = (30 - 60 * u) * s; dx = 180; dy = -60; }
    else if (cfg.id === "circular-loop") { var a = u * tau; x = Math.cos(a) * 64 * s; y = Math.sin(a) * 64 * s; dx = -Math.sin(a); dy = Math.cos(a); }
    else if (cfg.id === "ellipse") { var ae = u * tau; x = Math.cos(ae) * 96 * s; y = Math.sin(ae) * 44 * s; dx = -Math.sin(ae) * 96; dy = Math.cos(ae) * 44; }
    else if (cfg.id === "figure-eight") { var af = u * tau; x = Math.sin(af) * 92 * s; y = Math.sin(af * 2) * 24 * s; dx = Math.cos(af); dy = Math.cos(af * 2); }
    else if (cfg.id === "sine-wave") { x = (-110 + 220 * u) * s; y = Math.sin(u * tau * 2) * 38 * s; dx = 220; dy = Math.cos(u * tau * 2) * 38 * tau * 2; }
    else if (cfg.id === "orbit-3d") { var ao = u * tau; x = Math.cos(ao) * 95 * s; y = Math.sin(ao) * 32 * s; z = 0.78 + 0.34 * ((Math.sin(ao) + 1) * 0.5); dx = -Math.sin(ao); dy = Math.cos(ao); }
    else { var omt = 1 - u; x = (omt * omt * -100 + u * u * 100) * s; y = (omt * omt * 30 + 2 * omt * u * -75 + u * u * 30) * s; dx = 200; dy = -150 * omt + 150 * u; }
    return { x: x, y: y, ang: (Math.atan2(dy, dx) * 180) / Math.PI, z: z };
  }

  function playMotionPath(el, cfg) {
    if (cfg.textAlongPath && (el.textContent || "").trim()) {
      var txt = (el.textContent || "").trim();
      var d = cfg.customSvgPath || "M -100 30 Q 0 -75 100 30";
      var pid = "alif-tp-" + Math.random().toString(36).slice(2, 8);
      el.innerHTML = '<svg viewBox="-120 -80 240 160" style="width:100%;max-width:340px;height:140px;overflow:visible;display:block;margin:0 auto;"><defs><path id="' + pid + '" d="' + d.replace(/"/g, "") + '" fill="none"/></defs><text fill="currentColor" font-size="22" font-weight="700"><textPath href="#' + pid + '" startOffset="0%">' + txt.replace(/</g, "&lt;") + '<animate attributeName="startOffset" from="0%" to="100%" dur="' + (cfg.duration / Math.max(0.25, cfg.speed || 1)).toFixed(2) + 's" repeatCount="' + (cfg.loop ? "indefinite" : "1") + '"/></textPath></text></svg>';
      return;
    }
    var totalMs = Math.max(150, ((cfg.duration || 2.8) / Math.max(0.25, cfg.speed || 1)) * 1000);
    var start = performance.now();
    function tick(now) {
      var raw = (now - start) / totalMs;
      if (!cfg.loop && raw >= 1) {
        var ep = samplePath(cfg, cfg.yoyo ? 0 : 1);
        el.style.transform = "translate3d(" + ep.x.toFixed(1) + "px," + ep.y.toFixed(1) + "px,0) scale(" + ep.z.toFixed(3) + ")" + (cfg.autoOrient ? " rotate(" + ep.ang.toFixed(1) + "deg)" : "");
        return;
      }
      var cyc = Math.floor(raw), u = raw - cyc;
      if (cfg.yoyo && cyc % 2 === 1) u = 1 - u;
      var pt = samplePath(cfg, u);
      el.style.transform = "translate3d(" + pt.x.toFixed(1) + "px," + pt.y.toFixed(1) + "px,0) scale(" + pt.z.toFixed(3) + ")" + (cfg.autoOrient ? " rotate(" + pt.ang.toFixed(1) + "deg)" : "");
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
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
    var scrollScrubItems = [];
    var scrollTargets = [];

    // 1. Standard & Advanced Animations
    Array.prototype.forEach.call(document.querySelectorAll("[data-alif-anim]"), function (el) {
      if (el.getAttribute("data-alif-anim-bound")) return;
      var raw = el.getAttribute("data-alif-anim");
      if (!raw) return;
      var cfg;
      try { cfg = JSON.parse(raw); } catch (e) { return; }
      if (!cfg || !cfg.id) return;
      el.setAttribute("data-alif-anim-bound", "1");

      var trig = cfg.trigger || "load";
      attachInteractiveTracking(el, cfg);

      if (trig === "hover" || trig === "cursor") {
        el.addEventListener("mouseenter", function (ev) { playElement(el, cfg, ev); });
        el.addEventListener("touchstart", function (ev) { playElement(el, cfg, ev); }, { passive: true });
      } else if (trig === "click") {
        el.addEventListener("click", function (ev) { playElement(el, cfg, ev); });
      } else if (trig === "scroll") {
        el.classList.add("alif-anim-wait");
        scrollTargets.push({ el: el, cfg: cfg, kind: "anim" });
      } else {
        playElement(el, cfg);
      }
    });

    // 2. Keyframe Timelines
    Array.prototype.forEach.call(document.querySelectorAll("[data-alif-keyframes]"), function (el) {
      var raw = el.getAttribute("data-alif-keyframes");
      if (!raw) return;
      var cfg;
      try { cfg = JSON.parse(raw); } catch (e) { return; }
      if (!cfg || !Array.isArray(cfg.keyframes) || !cfg.keyframes.length) return;
      var trig = cfg.trigger || "load";
      if (trig === "scroll-scrub") {
        scrollScrubItems.push({ el: el, cfg: cfg, kind: "kf" });
      } else if (trig === "scroll") {
        scrollTargets.push({ el: el, cfg: cfg, kind: "kf" });
      } else if (trig === "hover") {
        el.addEventListener("mouseenter", function () { playKeyframeTimeline(el, cfg); });
      } else if (trig === "click") {
        el.addEventListener("click", function () { playKeyframeTimeline(el, cfg); });
      } else {
        playKeyframeTimeline(el, cfg);
      }
    });

    // 3. Motion Paths
    Array.prototype.forEach.call(document.querySelectorAll("[data-alif-path]"), function (el) {
      var raw = el.getAttribute("data-alif-path");
      if (!raw) return;
      var cfg;
      try { cfg = JSON.parse(raw); } catch (e) { return; }
      if (!cfg || !cfg.id) return;
      if (cfg.trigger === "scroll-scrub") {
        scrollScrubItems.push({ el: el, cfg: cfg, kind: "path" });
      } else if (cfg.trigger === "hover") {
        el.addEventListener("mouseenter", function () { playMotionPath(el, cfg); });
      } else {
        playMotionPath(el, cfg);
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
                  if (item.kind === "kf") playKeyframeTimeline(item.el, item.cfg);
                  else playElement(item.el, item.cfg);
                  if (item.cfg.once !== false) obs.unobserve(item.el);
                } else if (item.kind === "anim" && item.cfg.once === false) {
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
      scrollTargets.forEach(function (item) {
        if (item.kind === "kf") playKeyframeTimeline(item.el, item.cfg);
        else playElement(item.el, item.cfg);
      });
    }

    if (scrollScrubItems.length) {
      var onScrollScrub = function () {
        var vh = window.innerHeight || 800;
        scrollScrubItems.forEach(function (item) {
          var r = item.el.getBoundingClientRect();
          var u = clamp((vh - r.top) / (vh + r.height), 0, 1);
          if (item.kind === "kf") {
            applyKeyframeAtProgress(item.el, item.cfg, u);
          } else if (item.kind === "path") {
            var pt = samplePath(item.cfg, u);
            item.el.style.transform = "translate3d(" + pt.x.toFixed(1) + "px," + pt.y.toFixed(1) + "px,0) scale(" + pt.z.toFixed(3) + ")" + (item.cfg.autoOrient ? " rotate(" + pt.ang.toFixed(1) + "deg)" : "");
          }
        });
      };
      window.addEventListener("scroll", onScrollScrub, { passive: true });
      onScrollScrub();
    }
  }

  window.AlifAnimRuntime = { init: init, playElement: playElement };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
