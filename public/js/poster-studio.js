/**
 * ============================================================================
 * ALIF 2K26 — 6-Style Result Poster Studio (Pure ES6 Canvas 2D)
 * ============================================================================
 * Renders official 1080x1350 competition result posters across 6 templates
 * using Orbitron (PosterItemFont) and Poppins (PosterWinnerFont).
 */

(function (global) {
  "use strict";

  const POSTER_W = 1080;
  const POSTER_H = 1350;

  const TEMPLATES = [
    {
      id: "template-1",
      label: "Style 1",
      subtitle: "Cracked Stone",
      imagePath: "assets/poster-templates/template-1.webp",
      thumbPath: "assets/poster-templates/thumb-1.webp",
      itemCode: { x: 976, y: 1114, maxWidth: 195, fontSize: 144, fontFamily: "PosterItemFont", fontWeight: "300", color: "#D29954", align: "left", rotationDeg: -90, uppercase: true },
      category: { x: 916, y: 924, maxWidth: 240, fontSize: 31, fontFamily: "PosterItemFont", fontWeight: "500", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: false },
      itemName: { x: 944, y: 924, maxWidth: 420, maxLines: 2, lineHeight: 34, fontSize: 31, fontFamily: "PosterItemFont", fontWeight: "500", color: "#D09956", align: "left", rotationDeg: -90, uppercase: true },
      winners: [
        {
          rank: { prefix: "01", x: 536, y: 555, maxWidth: 120, fontSize: 30, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          name: { x: 536, y: 591, maxWidth: 385, fontSize: 35, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          team: { x: 536, y: 621, maxWidth: 365, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "center", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "02", x: 536, y: 680, maxWidth: 120, fontSize: 30, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          name: { x: 536, y: 716, maxWidth: 385, fontSize: 35, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          team: { x: 536, y: 746, maxWidth: 365, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "center", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "03", x: 536, y: 805, maxWidth: 120, fontSize: 30, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          name: { x: 536, y: 841, maxWidth: 385, fontSize: 35, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "center", rotationDeg: 0, uppercase: true },
          team: { x: 536, y: 871, maxWidth: 365, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "center", rotationDeg: 0, uppercase: true },
        },
      ],
    },
    {
      id: "template-2",
      label: "Style 2",
      subtitle: "Crimson Clock",
      imagePath: "assets/poster-templates/template-2.webp",
      thumbPath: "assets/poster-templates/thumb-2.webp",
      itemCode: { x: 210, y: 1300, maxWidth: 220, fontSize: 170, fontFamily: "PosterItemFont", fontWeight: "300", color: "rgba(105, 10, 8, 0.72)", align: "left", rotationDeg: -90, uppercase: true },
      category: { x: 136, y: 1068, maxWidth: 325, fontSize: 31, fontFamily: "PosterItemFont", fontWeight: "500", color: "#140606", align: "left", rotationDeg: -90, uppercase: false },
      itemName: { x: 172, y: 1068, maxWidth: 540, maxLines: 2, lineHeight: 35, fontSize: 30, fontFamily: "PosterItemFont", fontWeight: "500", color: "#D29954", align: "left", rotationDeg: -90, uppercase: true },
      winners: [
        {
          name: { x: 432, y: 755, maxWidth: 420, fontSize: 38, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 432, y: 787, maxWidth: 400, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "500", color: "#140606", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          name: { x: 432, y: 865, maxWidth: 420, fontSize: 38, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 432, y: 897, maxWidth: 400, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "500", color: "#140606", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          name: { x: 432, y: 975, maxWidth: 420, fontSize: 38, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 432, y: 1007, maxWidth: 400, fontSize: 24, fontFamily: "PosterWinnerFont", fontWeight: "500", color: "#140606", align: "left", rotationDeg: 0, uppercase: true },
        },
      ],
    },
    {
      id: "template-3",
      label: "Style 3",
      subtitle: "Gold Chain",
      imagePath: "assets/poster-templates/template-3.webp",
      thumbPath: "assets/poster-templates/thumb-3.webp",
      itemCode: { x: 245, y: 765, maxWidth: 235, fontSize: 175, fontFamily: "PosterItemFont", fontWeight: "300", color: "#DA935A", align: "left", rotationDeg: 0, uppercase: true },
      category: { x: 718, y: 662, maxWidth: 290, fontSize: 30, fontFamily: "PosterItemFont", fontWeight: "500", color: "#120606", align: "left", rotationDeg: 0, uppercase: false },
      itemName: { x: 718, y: 702, maxWidth: 290, maxLines: 3, lineHeight: 34, fontSize: 27, fontFamily: "PosterItemFont", fontWeight: "500", color: "#E5B887", align: "left", rotationDeg: 0, uppercase: true },
      winners: [
        {
          rank: { prefix: "01", x: 528, y: 518, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          name: { x: 566, y: 518, maxWidth: 230, fontSize: 33, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          team: { x: 600, y: 518, maxWidth: 230, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#E2A068", align: "left", rotationDeg: -90, uppercase: true },
        },
        {
          rank: { prefix: "02", x: 528, y: 795, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          name: { x: 566, y: 795, maxWidth: 230, fontSize: 33, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          team: { x: 600, y: 795, maxWidth: 230, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#E2A068", align: "left", rotationDeg: -90, uppercase: true },
        },
        {
          rank: { prefix: "03", x: 528, y: 1072, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          name: { x: 566, y: 1072, maxWidth: 230, fontSize: 33, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: true },
          team: { x: 600, y: 1072, maxWidth: 230, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#E2A068", align: "left", rotationDeg: -90, uppercase: true },
        },
      ],
    },
    {
      id: "template-4",
      label: "Style 4",
      subtitle: "Red Window",
      imagePath: "assets/poster-templates/template-4.webp",
      thumbPath: "assets/poster-templates/thumb-4.webp",
      itemCode: { x: 734, y: 1066, maxWidth: 215, fontSize: 165, fontFamily: "PosterItemFont", fontWeight: "300", color: "#D29954", align: "left", rotationDeg: -90, uppercase: true },
      category: { x: 695, y: 597, maxWidth: 145, fontSize: 31, fontFamily: "PosterItemFont", fontWeight: "500", color: "#FFFFFF", align: "left", rotationDeg: -90, uppercase: false },
      itemName: { x: 656, y: 842, maxWidth: 235, maxLines: 3, lineHeight: 34, fontSize: 28, fontFamily: "PosterItemFont", fontWeight: "500", color: "#D09956", align: "left", rotationDeg: -90, uppercase: true },
      winners: [
        {
          rank: { prefix: "01", x: 332, y: 515, maxWidth: 90, fontSize: 29, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 332, y: 549, maxWidth: 278, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 332, y: 578, maxWidth: 270, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CC9959", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "02", x: 332, y: 665, maxWidth: 90, fontSize: 29, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 332, y: 699, maxWidth: 278, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 332, y: 728, maxWidth: 270, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CC9959", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "03", x: 332, y: 815, maxWidth: 90, fontSize: 29, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 332, y: 849, maxWidth: 278, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 332, y: 878, maxWidth: 270, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CC9959", align: "left", rotationDeg: 0, uppercase: true },
        },
      ],
    },
    {
      id: "template-5",
      label: "Style 5",
      subtitle: "Torn Paper",
      imagePath: "assets/poster-templates/template-5.webp",
      thumbPath: "assets/poster-templates/thumb-5.webp",
      itemCode: { x: 196, y: 554, maxWidth: 165, fontSize: 94, fontFamily: "PosterItemFont", fontWeight: "500", color: "rgba(255, 255, 255, 0.14)", align: "left", rotationDeg: -68, uppercase: true },
      category: { x: 308, y: 462, maxWidth: 320, fontSize: 36, fontFamily: "PosterWinnerFont", fontWeight: "300", color: "#1F2937", align: "left", rotationDeg: 0, uppercase: false },
      itemName: { x: 308, y: 512, maxWidth: 640, maxLines: 1, fontSize: 38, fontFamily: "PosterWinnerFont", fontWeight: "600", color: "#991B1B", align: "left", rotationDeg: 0, uppercase: false },
      winners: [
        {
          name: { x: 341, y: 590, maxWidth: 215, maxLines: 2, lineHeight: 33, fontSize: 27, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#111827", align: "center", rotationDeg: 0, uppercase: false },
          team: { x: 341, y: 655, maxWidth: 215, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#374151", align: "center", rotationDeg: 0, uppercase: false },
        },
        {
          name: { x: 576, y: 590, maxWidth: 215, maxLines: 2, lineHeight: 33, fontSize: 27, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#111827", align: "center", rotationDeg: 0, uppercase: false },
          team: { x: 576, y: 655, maxWidth: 215, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#374151", align: "center", rotationDeg: 0, uppercase: false },
        },
        {
          name: { x: 822, y: 590, maxWidth: 215, maxLines: 2, lineHeight: 33, fontSize: 27, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#111827", align: "center", rotationDeg: 0, uppercase: false },
          team: { x: 822, y: 655, maxWidth: 215, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#374151", align: "center", rotationDeg: 0, uppercase: false },
        },
      ],
    },
    {
      id: "template-6",
      label: "Style 6",
      subtitle: "Book Ribbon",
      imagePath: "assets/poster-templates/template-6.webp",
      thumbPath: "assets/poster-templates/thumb-6.webp",
      itemCode: { x: 95, y: 1052, maxWidth: 175, fontSize: 134, fontFamily: "PosterItemFont", fontWeight: "300", color: "#D29954", align: "left", rotationDeg: 0, uppercase: true },
      category: { x: 269, y: 879, maxWidth: 280, fontSize: 31, fontFamily: "PosterItemFont", fontWeight: "500", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: false },
      itemName: { x: 269, y: 979, maxWidth: 325, maxLines: 3, lineHeight: 36, fontSize: 27, fontFamily: "PosterItemFont", fontWeight: "500", color: "#D29954", align: "left", rotationDeg: 0, uppercase: true },
      winners: [
        {
          rank: { prefix: "01", x: 668, y: 580, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 668, y: 615, maxWidth: 360, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 668, y: 645, maxWidth: 350, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "02", x: 668, y: 745, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 668, y: 780, maxWidth: 360, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 668, y: 810, maxWidth: 350, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "left", rotationDeg: 0, uppercase: true },
        },
        {
          rank: { prefix: "03", x: 668, y: 910, maxWidth: 90, fontSize: 28, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          name: { x: 668, y: 945, maxWidth: 360, fontSize: 34, fontFamily: "PosterWinnerFont", fontWeight: "700", color: "#FFFFFF", align: "left", rotationDeg: 0, uppercase: true },
          team: { x: 668, y: 975, maxWidth: 350, fontSize: 23, fontFamily: "PosterWinnerFont", fontWeight: "400", color: "#CD9959", align: "left", rotationDeg: 0, uppercase: true },
        },
      ],
    },
  ];

  const imageCache = new Map();
  const thumbCache = new Map();

  function loadImage(src) {
    if (imageCache.has(src)) return Promise.resolve(imageCache.get(src));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        imageCache.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  function formatCodeDigits(code) {
    const m = String(code || "").match(/\d+/);
    return m ? m[0].padStart(2, "0") : "01";
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    if (maxLines <= 1) return [text];
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length <= 1) return [text];
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const candidate = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length === maxLines - 1) {
          current = words.slice(i).join(" ");
          break;
        }
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  }

  function drawSlot(ctx, rawText, slot) {
    const text = (slot.uppercase ? String(rawText || "").toUpperCase() : String(rawText || "")).trim();
    if (!text) return;
    ctx.save();
    ctx.translate(slot.x, slot.y);
    if (slot.rotationDeg) ctx.rotate((slot.rotationDeg * Math.PI) / 180);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = slot.align;
    ctx.fillStyle = slot.color;
    const maxLines = slot.maxLines || 1;
    ctx.font = `${slot.fontWeight} ${slot.fontSize}px "${slot.fontFamily}", sans-serif`;
    const lines = wrapLines(ctx, text, slot.maxWidth, maxLines);
    const lineGap = slot.lineHeight || Math.round(slot.fontSize * 1.18);
    lines.forEach((line, idx) => {
      let size = slot.fontSize;
      ctx.font = `${slot.fontWeight} ${size}px "${slot.fontFamily}", sans-serif`;
      const width = ctx.measureText(line).width;
      if (width > slot.maxWidth && width > 0) {
        size = Math.max(10, Math.floor(slot.fontSize * (slot.maxWidth / width)));
        ctx.font = `${slot.fontWeight} ${size}px "${slot.fontFamily}", sans-serif`;
      }
      ctx.fillText(line, 0, idx * lineGap);
    });
    ctx.restore();
  }

  async function renderPosterDataUrl({ templateId = "template-1", itemName, itemCode, categoryName, winners, scale = 0.85 }) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
    const bg = await loadImage(tpl.imagePath);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(POSTER_W * scale);
    canvas.height = Math.round(POSTER_H * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.save();
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.drawImage(bg, 0, 0, POSTER_W, POSTER_H);
    if (tpl.itemCode) drawSlot(ctx, formatCodeDigits(itemCode), tpl.itemCode);
    drawSlot(ctx, categoryName || "Festival", tpl.category);
    drawSlot(ctx, itemName, tpl.itemName);

    const sorted = [...(winners || [])].sort((a, b) => (a.position ?? 99) - (b.position ?? 99)).slice(0, 3);
    tpl.winners.forEach((slot, idx) => {
      const row = sorted[idx];
      if (!row) return;
      if (slot.rank) {
        drawSlot(ctx, String(row.position ?? idx + 1).padStart(2, "0"), slot.rank);
      }
      drawSlot(ctx, row.candidate_name, slot.name);
      drawSlot(ctx, row.team_name, slot.team);
    });
    ctx.restore();
    return canvas.toDataURL("image/png");
  }

  // Modal UI controller
  let activeCard = null;
  let activeTplId = "template-1";

  function ensureModalDom() {
    let modal = document.getElementById("alif-poster-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "alif-poster-modal";
    modal.className = "modal-backdrop";
    modal.innerHTML = `
      <div class="modal-card" style="max-width:540px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
          <div>
            <div id="poster-modal-title" style="font-size:15px;font-weight:900;color:#0F172A;">1080×1350 Result Poster</div>
            <div id="poster-modal-subtitle" style="font-size:12px;font-weight:700;color:#0038FF;"></div>
          </div>
          <button type="button" id="poster-modal-close" class="btn btn-outline btn-sm">✕</button>
        </div>
        <div id="poster-preview-stage" style="background:#F8FAFC;border:1px solid rgba(0,56,255,0.12);border-radius:20px;min-height:280px;display:flex;align-items:center;justify-content:center;padding:10px;">
          <span style="font-size:12px;font-weight:700;color:#0038FF;">Rendering poster...</span>
        </div>
        <div id="poster-template-strip" style="display:flex;gap:8px;overflow-x:auto;padding:12px 0;"></div>
        <button type="button" id="poster-download-btn" class="btn btn-primary" style="width:100%;height:44px;border-radius:16px;background:linear-gradient(135deg,#0038FF,#0055FF);">
          Download High-Res 1080×1350 PNG
        </button>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePosterModal();
    });
    document.getElementById("poster-modal-close").addEventListener("click", closePosterModal);
    document.getElementById("poster-download-btn").addEventListener("click", async () => {
      if (!activeCard) return;
      const btn = document.getElementById("poster-download-btn");
      btn.disabled = true;
      btn.textContent = "Preparing 1080×1350 PNG...";
      try {
        const dataUrl = await renderPosterDataUrl({
          templateId: activeTplId,
          itemName: activeCard.item_name,
          itemCode: activeCard.item_code,
          categoryName: activeCard.category_name,
          winners: activeCard.winners,
          scale: 1,
        });
        if (dataUrl) {
          const link = document.createElement("a");
          const safe = activeCard.item_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          link.download = `${safe}-${activeTplId}-result.png`;
          link.href = dataUrl;
          link.click();
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Download High-Res 1080×1350 PNG";
      }
    });

    return modal;
  }

  function closePosterModal() {
    const modal = document.getElementById("alif-poster-modal");
    if (modal) modal.classList.remove("is-open");
  }

  async function renderModalPreview(tplId) {
    if (!activeCard) return;
    activeTplId = tplId;
    const tpl = TEMPLATES.find((t) => t.id === tplId) || TEMPLATES[0];
    document.getElementById("poster-modal-title").textContent = `1080×1350 Result Poster • ${tpl.label}`;
    document.getElementById("poster-modal-subtitle").textContent = `${activeCard.item_name} (${activeCard.category_name || "Festival"})`;

    const stage = document.getElementById("poster-preview-stage");
    stage.innerHTML = `<span style="font-size:12px;font-weight:700;color:#0038FF;">Rendering ${tpl.label}...</span>`;

    const strip = document.getElementById("poster-template-strip");
    strip.innerHTML = TEMPLATES.map((opt) => {
      const active = opt.id === activeTplId;
      return `
        <button type="button" data-tpl="${opt.id}" style="flex-shrink:0;border:1.5px solid ${active ? "#0038FF" : "#E2E8F0"};background:${active ? "rgba(0,56,255,0.08)" : "#F8FAFC"};border-radius:14px;padding:6px;cursor:pointer;text-align:center;">
          <img src="${opt.thumbPath}" alt="${opt.label}" style="width:46px;height:58px;object-fit:cover;border-radius:9px;"/>
          <div style="margin-top:4px;font-size:10px;font-weight:800;color:${active ? "#0038FF" : "#334155"};">${opt.label}</div>
        </button>`;
    }).join("");

    strip.querySelectorAll("button[data-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => renderModalPreview(btn.getAttribute("data-tpl")));
    });

    try {
      const dataUrl = await renderPosterDataUrl({
        templateId: activeTplId,
        itemName: activeCard.item_name,
        itemCode: activeCard.item_code,
        categoryName: activeCard.category_name,
        winners: activeCard.winners,
        scale: 0.72,
      });
      stage.innerHTML = `<img src="${dataUrl}" alt="Poster Preview" style="width:100%;max-width:360px;aspect-ratio:4/5;border-radius:14px;object-fit:contain;"/>`;
    } catch {
      stage.innerHTML = `<span style="font-size:12px;color:#E11D48;font-weight:700;">Could not render poster template.</span>`;
    }
  }

  function openPosterModal(card, initialTpl = "template-1") {
    activeCard = card;
    const modal = ensureModalDom();
    modal.classList.add("is-open");
    renderModalPreview(initialTpl);
  }

  async function hydrateLivePosterThumbnails(containerEl) {
    const imgs = containerEl.querySelectorAll("img[data-poster-card]");
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      const payload = img._posterCardData;
      if (!payload) continue;
      const cacheKey = `${payload.result_id}::${payload.winners.map((w) => w.candidate_name).join("|")}`;
      if (thumbCache.has(cacheKey)) {
        img.src = thumbCache.get(cacheKey);
        continue;
      }
      try {
        const url = await renderPosterDataUrl({
          templateId: "template-1",
          itemName: payload.item_name,
          itemCode: payload.item_code,
          categoryName: payload.category_name,
          winners: payload.winners,
          scale: 0.28,
        });
        if (url) {
          thumbCache.set(cacheKey, url);
          img.src = url;
        }
      } catch {
        // Keep fallback thumb
      }
    }
  }

  function buildResultSplitCardEl(card) {
    const esc = global.AlifAPI.escapeHtml;
    const wrapper = document.createElement("div");
    wrapper.className = "fest-squircle-card fest-result-split-card";

    const winnersHtml = (card.winners || []).slice(0, 3).map((w, idx) => {
      const pos = w.position ?? idx + 1;
      const bg = pos === 1 ? "#FFD100" : pos === 2 ? "#0038FF" : pos === 3 ? "#E6007E" : "#00A878";
      const fg = pos === 1 ? "#0038FF" : "#FFFFFF";
      const ptsBadge = w.grade ? `${w.grade} • +${w.points_awarded}` : `+${w.points_awarded}`;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:12px;background:#F8FAFC;border:1px solid #F1F5F9;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <span style="width:24px;height:24px;border-radius:8px;background:${bg};color:${fg};display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;flex-shrink:0;">${pos}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-size:12px;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(w.candidate_name)}</div>
              <div style="font-size:10px;font-weight:600;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${w.chest_number ? "#" + esc(w.chest_number) + " • " : ""}${esc(w.team_name)}</div>
            </div>
          </div>
          <span class="tabular-nums" style="padding:2px 8px;border-radius:999px;background:rgba(0,168,120,0.12);color:#00A878;font-size:10px;font-weight:800;flex-shrink:0;">${esc(ptsBadge)}</span>
        </div>`;
    }).join("");

    wrapper.innerHTML = `
      <div class="fest-result-left-col">
        <div>
          <span class="badge-pill" style="background:rgba(255,209,0,0.28);color:#0038FF;">
            ${esc(card.category_name)}${card.item_code ? " • " + esc(card.item_code) : ""}
          </span>
          <h3 style="margin:6px 0 0;font-size:16px;font-weight:800;color:#0F172A;line-height:1.3;">${esc(card.item_name)}</h3>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">${winnersHtml}</div>
      </div>
      <div class="fest-3d-poster" role="button" tabindex="0" aria-label="Open 6 poster styles for ${esc(card.item_name)}">
        <img src="assets/poster-templates/thumb-1.webp" data-poster-card="1" alt="${esc(card.item_name)} poster" style="width:100%;height:100%;object-fit:cover;"/>
        <div class="fest-poster-pill">Poster • 6 Styles</div>
      </div>
    `;

    const img = wrapper.querySelector("img[data-poster-card]");
    img._posterCardData = card;
    const posterBox = wrapper.querySelector(".fest-3d-poster");
    posterBox.addEventListener("click", () => openPosterModal(card));
    return wrapper;
  }

  global.AlifPosterStudio = {
    TEMPLATES,
    renderPosterDataUrl,
    openPosterModal,
    closePosterModal,
    hydrateLivePosterThumbnails,
    buildResultSplitCardEl,
  };
})(window);
