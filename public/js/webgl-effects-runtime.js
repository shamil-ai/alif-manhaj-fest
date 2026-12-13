/**
 * ============================================================================
 * ALIF 2K26 — Pro WebGL2 / GLSL + Canvas2D Image Effects Runtime
 * ============================================================================
 * Automatically hydrates elements carrying `data-alif-fx` on published pages
 * with real-time WebGL2 shaders (with graceful Canvas2D + CSS GPU fallback),
 * touch/mouse tracking, scroll-scrubbing, and IntersectionObserver pausing.
 */
(function () {
  "use strict";

  var VERT_SRC = [
    "attribute vec2 a_pos;",
    "attribute vec2 a_uv;",
    "uniform float u_time;",
    "uniform float u_intensity;",
    "uniform int u_mode;",
    "uniform vec2 u_mouse;",
    "varying vec2 v_uv;",
    "void main() {",
    "  vec2 p = a_pos;",
    "  if (u_mode == 10) {",
    "    float wave = sin(p.x * 5.0 + u_time * 3.2) * cos(p.y * 4.0 + u_time * 2.4) * 0.055 * u_intensity;",
    "    p += wave;",
    "  }",
    "  v_uv = a_uv;",
    "  gl_Position = vec4(p, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FRAG_SRC = [
    "precision mediump float;",
    "uniform sampler2D u_tex;",
    "uniform float u_time;",
    "uniform float u_progress;",
    "uniform float u_intensity;",
    "uniform vec2 u_mouse;",
    "uniform int u_mode;",
    "varying vec2 v_uv;",
    "float hash21(vec2 p) {",
    "  p = fract(p * vec2(123.34, 456.21));",
    "  p += dot(p, p + 45.32);",
    "  return fract(p.x * p.y);",
    "}",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p); vec2 f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);",
    "}",
    "void main() {",
    "  vec2 uv = v_uv;",
    "  float inv = 1.0 - u_progress;",
    "  if (u_mode == 1) {",
    "    float d = distance(uv, u_mouse);",
    "    float pull = smoothstep(0.45, 0.0, d) * 0.08 * u_intensity;",
    "    uv += normalize(uv - u_mouse + 0.0001) * pull * sin(d * 24.0 - u_time * 5.0);",
    "  } else if (u_mode == 2) {",
    "    float w = sin(uv.y * 18.0 + u_time * 4.0) * 0.018 * u_intensity;",
    "    uv.x += w;",
    "  } else if (u_mode == 3) {",
    "    float shift = 0.025 * inv * u_intensity;",
    "    float r = texture2D(u_tex, uv + vec2(shift, 0.0)).r;",
    "    float g = texture2D(u_tex, uv).g;",
    "    float b = texture2D(u_tex, uv - vec2(shift, 0.0)).b;",
    "    gl_FragColor = vec4(r, g, b, 1.0); return;",
    "  } else if (u_mode == 4) {",
    "    float n = noise(uv * 10.0 + u_time * 0.4);",
    "    float mask = smoothstep(u_progress - 0.15, u_progress + 0.15, n);",
    "    vec4 col = texture2D(u_tex, uv);",
    "    gl_FragColor = vec4(col.rgb, col.a * (1.0 - mask * 0.85)); return;",
    "  } else if (u_mode == 5) {",
    "    vec4 col = texture2D(u_tex, uv);",
    "    float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));",
    "    vec3 therm = mix(vec3(0.08, 0.12, 0.75), vec3(0.98, 0.25, 0.12), lum);",
    "    therm = mix(therm, vec3(1.0, 0.94, 0.25), smoothstep(0.6, 1.0, lum));",
    "    gl_FragColor = vec4(mix(col.rgb, therm, inv * u_intensity), col.a); return;",
    "  } else if (u_mode == 6) {",
    "    vec4 col = texture2D(u_tex, uv);",
    "    vec2 grid = fract(uv * 38.0) - 0.5;",
    "    float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));",
    "    float dotMask = step(length(grid), lum * 0.58);",
    "    gl_FragColor = vec4(mix(col.rgb, col.rgb * dotMask + vec3(0.04, 0.1, 0.18) * (1.0 - dotMask), inv * 0.85), col.a); return;",
    "  }",
    "  vec4 texCol = texture2D(u_tex, clamp(uv, 0.0, 1.0));",
    "  if (u_mode == 7) {",
    "    float beam = exp(-abs(uv.x - (u_progress * 1.4 - 0.2)) * 10.0) * 0.55 * u_intensity;",
    "    texCol.rgb += vec3(0.22, 0.75, 0.98) * beam;",
    "  }",
    "  gl_FragColor = texCol;",
    "}"
  ].join("\n");

  function resolveShaderMode(id) {
    if (!id) return 0;
    if (id.indexOf("refract") >= 0 || id.indexOf("lens") >= 0 || id.indexOf("glass") >= 0 || id.indexOf("magnif") >= 0) return 1;
    if (id.indexOf("ripple") >= 0 || id.indexOf("wave") >= 0 || id.indexOf("water") >= 0 || id.indexOf("fluid") >= 0 || id.indexOf("liquid") >= 0) return 2;
    if (id.indexOf("glitch") >= 0 || id.indexOf("channel") >= 0 || id.indexOf("rgb") >= 0 || id.indexOf("anaglyph") >= 0 || id.indexOf("datamosh") >= 0) return 3;
    if (id.indexOf("noise") >= 0 || id.indexOf("dissolve") >= 0 || id.indexOf("smoke") >= 0 || id.indexOf("particle") >= 0 || id.indexOf("voronoi") >= 0) return 4;
    if (id.indexOf("thermal") >= 0 || id.indexOf("infrared") >= 0 || id.indexOf("night-vision") >= 0 || id.indexOf("heat") >= 0) return 5;
    if (id.indexOf("halftone") >= 0 || id.indexOf("pointillism") >= 0 || id.indexOf("pixel") >= 0 || id.indexOf("mosaic") >= 0 || id.indexOf("ascii") >= 0) return 6;
    if (id.indexOf("mesh") >= 0 || id.indexOf("vertex") >= 0 || id.indexOf("cloth") >= 0 || id.indexOf("fabric") >= 0 || id.indexOf("fold") >= 0 || id.indexOf("warp") >= 0) return 10;
    return 7;
  }

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function tryCreateWebGLOverlay(el, cfg) {
    if (el.tagName !== "IMG" || !el.parentElement) return null;
    if (!el.complete || !el.naturalWidth) return null;
    var canvas = document.createElement("canvas");
    var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false }) || canvas.getContext("webgl", { alpha: true });
    if (!gl) return null;

    var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    } catch (e) {
      return null;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Build 12x12 mesh grid for smooth vertex deformations
    var cols = 12, rows = 12, verts = [], indices = [];
    for (var r = 0; r <= rows; r++) {
      for (var c = 0; c <= cols; c++) {
        var u = c / cols, v = r / rows;
        verts.push(u * 2 - 1, (1 - v) * 2 - 1, u, v);
      }
    }
    for (var r2 = 0; r2 < rows; r2++) {
      for (var c2 = 0; c2 < cols; c2++) {
        var i0 = r2 * (cols + 1) + c2;
        var i1 = i0 + 1;
        var i2 = i0 + (cols + 1);
        var i3 = i2 + 1;
        indices.push(i0, i1, i2, i1, i3, i2);
      }
    }

    var vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

    var ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    var parent = el.parentElement;
    if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
    canvas.setAttribute("data-alif-fx-canvas", "1");
    canvas.width = Math.min(640, Math.max(64, el.clientWidth || el.naturalWidth));
    canvas.height = Math.min(640, Math.max(64, el.clientHeight || el.naturalHeight));
    canvas.style.cssText =
      "position:absolute;left:" + el.offsetLeft + "px;top:" + el.offsetTop + "px;" +
      "width:" + el.offsetWidth + "px;height:" + el.offsetHeight + "px;" +
      "pointer-events:none;border-radius:" + getComputedStyle(el).borderRadius + ";z-index:4;";
    parent.appendChild(canvas);

    return {
      canvas: canvas,
      gl: gl,
      prog: prog,
      vbo: vbo,
      ibo: ibo,
      count: indices.length,
      mode: resolveShaderMode(cfg.id),
      render: function (timeSec, progress, mx, my) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        var aPos = gl.getAttribLocation(prog, "a_pos");
        var aUv = gl.getAttribLocation(prog, "a_uv");
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(aUv);
        gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);
        gl.uniform1f(gl.getUniformLocation(prog, "u_time"), timeSec);
        gl.uniform1f(gl.getUniformLocation(prog, "u_progress"), progress);
        gl.uniform1f(gl.getUniformLocation(prog, "u_intensity"), cfg.intensity || 1);
        gl.uniform2f(gl.getUniformLocation(prog, "u_mouse"), mx, my);
        gl.uniform1i(gl.getUniformLocation(prog, "u_mode"), this.mode);
        gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
      }
    };
  }

  function hydrateElement(el) {
    if (el.getAttribute("data-alif-fx-bound")) return;
    var raw = el.getAttribute("data-alif-fx");
    if (!raw) return;
    var cfg;
    try { cfg = JSON.parse(raw); } catch (e) { return; }
    if (!cfg || !cfg.id) return;
    el.setAttribute("data-alif-fx-bound", "1");

    var mx = 0.5, my = 0.5, isVisible = true, raf = 0;
    var totalMs = Math.max(300, ((cfg.duration || 1.4) / Math.max(0.25, cfg.speed || 1)) * 1000);
    var start = performance.now();
    var glCtx = null;

    var ensureGL = function () {
      if (!glCtx) glCtx = tryCreateWebGLOverlay(el, cfg);
      return glCtx;
    };

    if (cfg.interactive) {
      var onMove = function (e) {
        var r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        var pt = e.touches && e.touches[0] ? e.touches[0] : e;
        mx = Math.max(0, Math.min(1, (pt.clientX - r.left) / r.width));
        my = Math.max(0, Math.min(1, (pt.clientY - r.top) / r.height));
      };
      el.addEventListener("mousemove", onMove);
      el.addEventListener("touchmove", onMove, { passive: true });
    }

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      obs.observe(el);
    }

    function step(now) {
      raf = requestAnimationFrame(step);
      if (!isVisible) return;
      var elapsed = now - start;
      var u = cfg.scrollScrub
        ? Math.max(0, Math.min(1, ((window.innerHeight || 800) - el.getBoundingClientRect().top) / ((window.innerHeight || 800) + el.offsetHeight)))
        : cfg.interactive
        ? ((elapsed / totalMs) % 1)
        : Math.min(1, elapsed / totalMs);

      var gl = ensureGL();
      if (gl) {
        gl.render(elapsed * 0.001 * (cfg.speed || 1), u, mx, my);
        if (!cfg.interactive && !cfg.scrollScrub && elapsed >= totalMs) {
          cancelAnimationFrame(raf);
          gl.canvas.remove();
        }
      } else {
        // Fallback GPU CSS modulation
        var intensity = cfg.intensity || 1;
        var tiltX = (my - 0.5) * -12 * intensity;
        var tiltY = (mx - 0.5) * 14 * intensity;
        el.style.transform = "perspective(700px) rotateX(" + tiltX.toFixed(1) + "deg) rotateY(" + tiltY.toFixed(1) + "deg) scale(" + (1 + Math.sin(u * Math.PI) * 0.05 * intensity).toFixed(3) + ")";
        if (!cfg.interactive && !cfg.scrollScrub && elapsed >= totalMs) {
          cancelAnimationFrame(raf);
          el.style.transform = "";
        }
      }
    }
    raf = requestAnimationFrame(step);
  }

  function init() {
    var nodes = document.querySelectorAll("[data-alif-fx]");
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.tagName === "IMG" && !el.complete) {
        el.addEventListener("load", function () { hydrateElement(el); }, { once: true });
      } else {
        hydrateElement(el);
      }
    });
  }

  window.AlifWebglFxRuntime = { init: init };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
