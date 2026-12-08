#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const OUT_PUBLIC = path.join(ROOT, "public", "docs", "Editor-User-Manual.pdf");
const OUT_DOCS = path.join(ROOT, "docs", "Editor-User-Manual.pdf");
const OUT_DOWNLOAD = "/storage/emulated/0/Download/Editor-User-Manual.pdf";

// A4 Portrait (points)
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;

// Convert top-down Y (0 = top of page) to PDF bottom-up Y
function py(topY) {
  return PAGE_H - topY;
}

function hexRgb(hex) {
  const clean = String(hex || "#0F172A").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

// Escape WinAnsi / Helvetica plain ASCII safely
function pdfStr(text) {
  const safe = String(text ?? "")
    .replace(/→/g, "->")
    .replace(/•/g, "*")
    .replace(/✓/g, "OK")
    .replace(/★/g, "*")
    .replace(/▶/g, ">")
    .replace(/▼/g, "v")
    .replace(/©/g, "(c)")
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/·/g, " * ")
    .replace(/[^\x20-\x7E]/g, " ");
  return `(${safe.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")})`;
}

// Approximate text width for Helvetica / Helvetica-Bold
function estimateWidth(str, size, bold = false) {
  const factor = bold ? 0.54 : 0.49;
  return String(str ?? "").length * size * factor;
}

function wrapText(text, maxWidth, size, bold = false) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (estimateWidth(test, size, bold) <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [""];
}

class PdfPage {
  constructor(pageNum) {
    this.pageNum = pageNum;
    this.ops = [];
  }

  raw(cmd) {
    this.ops.push(cmd);
  }

  fillRect(x, y, w, h, color) {
    this.raw(`${hexRgb(color)} rg ${x.toFixed(2)} ${(py(y) - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  strokeRect(x, y, w, h, color, lw = 1) {
    this.raw(`${lw.toFixed(2)} w ${hexRgb(color)} RG ${x.toFixed(2)} ${(py(y) - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  }

  roundRectPath(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    const k = 0.5522847498 * rad;
    const x0 = x;
    const x1 = x + w;
    const yt = py(y);
    const yb = yt - h;
    this.raw(
      `${(x0 + rad).toFixed(2)} ${yt.toFixed(2)} m ` +
        `${(x1 - rad).toFixed(2)} ${yt.toFixed(2)} l ` +
        `${(x1 - rad + k).toFixed(2)} ${yt.toFixed(2)} ${x1.toFixed(2)} ${(yt - rad + k).toFixed(2)} ${x1.toFixed(2)} ${(yt - rad).toFixed(2)} c ` +
        `${x1.toFixed(2)} ${(yb + rad).toFixed(2)} l ` +
        `${x1.toFixed(2)} ${(yb + rad - k).toFixed(2)} ${(x1 - rad + k).toFixed(2)} ${yb.toFixed(2)} ${(x1 - rad).toFixed(2)} ${yb.toFixed(2)} c ` +
        `${(x0 + rad).toFixed(2)} ${yb.toFixed(2)} l ` +
        `${(x0 + rad - k).toFixed(2)} ${yb.toFixed(2)} ${x0.toFixed(2)} ${(yb + rad - k).toFixed(2)} ${x0.toFixed(2)} ${(yb + rad).toFixed(2)} c ` +
        `${x0.toFixed(2)} ${(yt - rad).toFixed(2)} l ` +
        `${x0.toFixed(2)} ${(yt - rad + k).toFixed(2)} ${(x0 + rad - k).toFixed(2)} ${yt.toFixed(2)} ${(x0 + rad).toFixed(2)} ${yt.toFixed(2)} c h`
    );
  }

  roundRect(x, y, w, h, r, fill, stroke = null, lw = 1) {
    if (fill) {
      this.roundRectPath(x, y, w, h, r);
      this.raw(`${hexRgb(fill)} rg f`);
    }
    if (stroke) {
      this.roundRectPath(x, y, w, h, r);
      this.raw(`${lw.toFixed(2)} w ${hexRgb(stroke)} RG S`);
    }
  }

  circle(cx, cy, r, fill, stroke = null, lw = 1) {
    const k = 0.5522847498 * r;
    const y = py(cy);
    const pathCmd =
      `${cx.toFixed(2)} ${(y + r).toFixed(2)} m ` +
      `${(cx + k).toFixed(2)} ${(y + r).toFixed(2)} ${(cx + r).toFixed(2)} ${(y + k).toFixed(2)} ${(cx + r).toFixed(2)} ${y.toFixed(2)} c ` +
      `${(cx + r).toFixed(2)} ${(y - k).toFixed(2)} ${(cx + k).toFixed(2)} ${(y - r).toFixed(2)} ${cx.toFixed(2)} ${(y - r).toFixed(2)} c ` +
      `${(cx - k).toFixed(2)} ${(y - r).toFixed(2)} ${(cx - r).toFixed(2)} ${(y - k).toFixed(2)} ${(cx - r).toFixed(2)} ${y.toFixed(2)} c ` +
      `${(cx - r).toFixed(2)} ${(y + k).toFixed(2)} ${(cx - k).toFixed(2)} ${(y + r).toFixed(2)} ${cx.toFixed(2)} ${(y + r).toFixed(2)} c h`;
    if (fill) {
      this.raw(`${pathCmd} ${hexRgb(fill)} rg f`);
    }
    if (stroke) {
      this.raw(`${lw.toFixed(2)} w ${pathCmd} ${hexRgb(stroke)} RG S`);
    }
  }

  line(x1, y1, x2, y2, color, lw = 1) {
    this.raw(`${lw.toFixed(2)} w ${hexRgb(color)} RG ${x1.toFixed(2)} ${py(y1).toFixed(2)} m ${x2.toFixed(2)} ${py(y2).toFixed(2)} l S`);
  }

  polygon(pts, fill, stroke = null, lw = 1) {
    if (!pts.length) return;
    const segs = pts.map(([px, pyTop], i) => `${px.toFixed(2)} ${py(pyTop).toFixed(2)} ${i === 0 ? "m" : "l"}`).join(" ");
    if (fill) {
      this.raw(`${segs} h ${hexRgb(fill)} rg f`);
    }
    if (stroke) {
      this.raw(`${lw.toFixed(2)} w ${segs} h ${hexRgb(stroke)} RG S`);
    }
  }

  text(str, x, y, size = 10, color = "#0F172A", opts = {}) {
    const font = opts.mono ? "F3" : opts.bold ? "F2" : "F1";
    let tx = x;
    if (opts.align === "center" && opts.width) {
      const w = estimateWidth(str, size, Boolean(opts.bold));
      tx = x + Math.max(0, (opts.width - w) / 2);
    } else if (opts.align === "right" && opts.width) {
      const w = estimateWidth(str, size, Boolean(opts.bold));
      tx = x + Math.max(0, opts.width - w);
    }
    this.raw(`BT /${font} ${size.toFixed(1)} Tf ${hexRgb(color)} rg ${tx.toFixed(2)} ${py(y + size * 0.85).toFixed(2)} Td ${pdfStr(str)} Tj ET`);
  }

  paragraph(str, x, y, maxW, size = 9.5, color = "#334155", opts = {}) {
    const lineH = opts.lineH || size * 1.42;
    const lines = wrapText(str, maxW, size, Boolean(opts.bold));
    lines.forEach((ln, i) => {
      this.text(ln, x, y + i * lineH, size, color, { bold: opts.bold, mono: opts.mono });
    });
    return y + lines.length * lineH;
  }

  pill(label, x, y, bg, fg = "#FFFFFF", size = 8.5, padX = 8, h = 16) {
    const w = estimateWidth(label, size, true) + padX * 2;
    this.roundRect(x, y, w, h, h / 2, bg);
    this.text(label, x, y + (h - size) / 2 - 0.5, size, fg, { bold: true, align: "center", width: w });
    return w;
  }

  callout(num, cx, cy, bg = "#DC2626", r = 7.5) {
    this.circle(cx, cy, r, bg, "#FFFFFF", 1);
    const s = String(num);
    this.text(s, cx - r, cy - 4, 8, "#FFFFFF", { bold: true, align: "center", width: r * 2 });
  }

  drawIcon(kind, x, y, s = 14, col = "#1D4ED8") {
    const cx = x + s / 2;
    const cy = y + s / 2;
    if (kind === "undo") {
      this.line(x + s * 0.25, cy, x + s * 0.82, cy, col, 1.5);
      this.line(x + s * 0.25, cy, x + s * 0.48, cy - s * 0.24, col, 1.5);
      this.line(x + s * 0.25, cy, x + s * 0.48, cy + s * 0.24, col, 1.5);
    } else if (kind === "redo") {
      this.line(x + s * 0.18, cy, x + s * 0.75, cy, col, 1.5);
      this.line(x + s * 0.75, cy, x + s * 0.52, cy - s * 0.24, col, 1.5);
      this.line(x + s * 0.75, cy, x + s * 0.52, cy + s * 0.24, col, 1.5);
    } else if (kind === "next") {
      this.polygon([[x + s * 0.3, y + s * 0.2], [x + s * 0.75, cy], [x + s * 0.3, y + s * 0.8]], col);
    } else if (kind === "move") {
      this.line(cx, y + s * 0.15, cx, y + s * 0.85, col, 1.3);
      this.line(x + s * 0.15, cy, x + s * 0.85, cy, col, 1.3);
      this.polygon([[cx, y + s * 0.08], [cx - s * 0.14, y + s * 0.26], [cx + s * 0.14, y + s * 0.26]], col);
      this.polygon([[cx, y + s * 0.92], [cx - s * 0.14, y + s * 0.74], [cx + s * 0.14, y + s * 0.74]], col);
      this.polygon([[x + s * 0.08, cy], [x + s * 0.26, cy - s * 0.14], [x + s * 0.26, cy + s * 0.14]], col);
      this.polygon([[x + s * 0.92, cy], [x + s * 0.74, cy - s * 0.14], [x + s * 0.74, cy + s * 0.14]], col);
    } else if (kind === "layers") {
      this.polygon([[cx, y + s * 0.14], [x + s * 0.88, y + s * 0.38], [cx, y + s * 0.62], [x + s * 0.12, y + s * 0.38]], col);
      this.line(x + s * 0.12, y + s * 0.62, cx, y + s * 0.85, col, 1.3);
      this.line(cx, y + s * 0.85, x + s * 0.88, y + s * 0.62, col, 1.3);
    } else if (kind === "grid") {
      this.strokeRect(x + s * 0.15, y + s * 0.15, s * 0.7, s * 0.7, col, 1.2);
      this.line(x + s * 0.38, y + s * 0.15, x + s * 0.38, y + s * 0.85, col, 1);
      this.line(x + s * 0.62, y + s * 0.15, x + s * 0.62, y + s * 0.85, col, 1);
      this.line(x + s * 0.15, y + s * 0.5, x + s * 0.85, y + s * 0.5, col, 1);
    } else if (kind === "lock") {
      this.roundRect(x + s * 0.22, y + s * 0.45, s * 0.56, s * 0.42, 2, col);
      this.roundRect(x + s * 0.32, y + s * 0.18, s * 0.36, s * 0.34, 4, null, col, 1.4);
    } else if (kind === "glass") {
      this.roundRect(x + s * 0.12, y + s * 0.16, s * 0.76, s * 0.68, 3, "#DBEAFE", col, 1.3);
      this.line(x + s * 0.26, y + s * 0.68, x + s * 0.68, y + s * 0.28, "#FFFFFF", 1.8);
    } else if (kind === "save") {
      this.roundRect(x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.68, 2, null, col, 1.3);
      this.fillRect(x + s * 0.3, y + s * 0.16, s * 0.4, s * 0.24, col);
      this.fillRect(x + s * 0.32, y + s * 0.56, s * 0.36, s * 0.24, col);
    } else if (kind === "sync") {
      this.circle(cx, cy, s * 0.34, null, col, 1.5);
      this.polygon([[x + s * 0.78, y + s * 0.22], [x + s * 0.92, y + s * 0.44], [x + s * 0.66, y + s * 0.42]], col);
    } else if (kind === "navfoot") {
      this.roundRect(x + s * 0.12, y + s * 0.14, s * 0.76, s * 0.72, 2, null, col, 1.2);
      this.fillRect(x + s * 0.12, y + s * 0.14, s * 0.76, s * 0.22, col);
      this.fillRect(x + s * 0.12, y + s * 0.68, s * 0.76, s * 0.18, "#93C5FD");
    } else {
      this.circle(cx, cy, s * 0.34, col);
    }
  }

  chrome(sectionLabel, totalPages) {
    if (this.pageNum === 1) return;
    this.fillRect(0, 0, PAGE_W, 28, "#0F172A");
    this.text("Visual Site Editor - Illustrated User Manual", MARGIN, 10, 8.5, "#E2E8F0", { bold: true });
    this.text(sectionLabel, PAGE_W - MARGIN - 220, 10, 8.5, "#93C5FD", { bold: true, align: "right", width: 220 });
    this.line(MARGIN, PAGE_H - 30, PAGE_W - MARGIN, PAGE_H - 30, "#E2E8F0", 0.8);
    this.text("My Fest Platform - Visual Editor Guide", MARGIN, PAGE_H - 22, 8, "#64748B");
    this.text(`Page ${this.pageNum} of ${totalPages}`, PAGE_W - MARGIN - 120, PAGE_H - 22, 8, "#334155", { bold: true, align: "right", width: 120 });
  }

  heading(num, title, subtitle, y = 44) {
    const w = this.pill(`CHAPTER ${num}`, MARGIN, y, "#1D4ED8", "#FFFFFF", 8, 9, 15);
    this.text(title, MARGIN + w + 10, y + 1, 16, "#0F172A", { bold: true });
    let nextY = y + 24;
    if (subtitle) {
      nextY = this.paragraph(subtitle, MARGIN, nextY, CONTENT_W, 9.5, "#475569");
    }
    this.line(MARGIN, nextY + 4, PAGE_W - MARGIN, nextY + 4, "#CBD5E1", 0.9);
    return nextY + 14;
  }

  actionRow(y, clickThis, opens, doesWhat, iconKind = null) {
    const boxH = 44;
    this.roundRect(MARGIN, y, CONTENT_W, boxH, 7, "#F8FAFC", "#E2E8F0", 0.8);
    let xOff = MARGIN + 10;
    if (iconKind) {
      this.roundRect(xOff, y + 11, 22, 22, 5, "#EFF6FF", "#BFDBFE", 0.8);
      this.drawIcon(iconKind, xOff + 4, y + 15, 14, "#1D4ED8");
      xOff += 30;
    }
    const c1W = 118;
    const c2W = 128;
    const c3W = CONTENT_W - (xOff - MARGIN) - c1W - c2W - 22;

    this.text("CLICK THIS", xOff, y + 7, 6.8, "#64748B", { bold: true });
    this.paragraph(clickThis, xOff, y + 17, c1W, 8.8, "#0F172A", { bold: true, lineH: 10.5 });

    const x2 = xOff + c1W + 6;
    this.text("-> WHAT OPENS", x2, y + 7, 6.8, "#1D4ED8", { bold: true });
    this.paragraph(opens, x2, y + 17, c2W, 8.5, "#1E40AF", { lineH: 10.5 });

    const x3 = x2 + c2W + 6;
    this.text("-> WHAT IT DOES", x3, y + 7, 6.8, "#059669", { bold: true });
    this.paragraph(doesWhat, x3, y + 17, c3W, 8.3, "#334155", { lineH: 10.5 });

    return y + boxH + 7;
  }

  tipBox(y, title, body, accent = "#1D4ED8", bg = "#EFF6FF") {
    const lines = wrapText(body, CONTENT_W - 24, 8.8);
    const h = 24 + lines.length * 12.5;
    this.roundRect(MARGIN, y, CONTENT_W, h, 8, bg, accent, 0.9);
    this.fillRect(MARGIN, y + 4, 4, h - 8, accent);
    this.text(title, MARGIN + 12, y + 8, 9.5, accent, { bold: true });
    this.paragraph(body, MARGIN + 12, y + 21, CONTENT_W - 24, 8.8, "#1E293B", { lineH: 12.2 });
    return y + h + 10;
  }
}

function buildManualPages() {
  const pages = [];

  // =========================================================================
  // PAGE 1: COVER PAGE & TABLE OF CONTENTS
  // =========================================================================
  {
    const p = new PdfPage(1);
    p.fillRect(0, 0, PAGE_W, 290, "#090D16");
    p.circle(490, 65, 110, "#172554");
    p.circle(530, 210, 72, "#1D4ED8");
    p.roundRect(MARGIN, 46, 155, 22, 11, "#1D4ED8");
    p.text("OFFICIAL BEGINNER GUIDE", MARGIN, 52, 8.5, "#FFFFFF", { bold: true, align: "center", width: 155 });

    p.text("Visual Site Editor", MARGIN, 92, 28, "#FFFFFF", { bold: true });
    p.text("Complete Illustrated User Manual", MARGIN, 126, 20, "#93C5FD", { bold: true });
    p.paragraph(
      "Step-by-step visual instructions for every toolbar, button, Navbar & Footer preset, Object-Level Glass / 3D Glass effect, Layers group, and Triple Auto-Sync (Supabase + Local File + GitHub).",
      MARGIN,
      164,
      CONTENT_W - 60,
      10.5,
      "#CBD5E1",
      { lineH: 15 }
    );

    // Quick feature pills on cover
    let px = MARGIN;
    for (const lbl of ["6 Navbar Presets", "World-Map Footer", "3D Glass Objects", "Triple Auto-Sync"]) {
      const pw = p.pill(lbl, px, 224, "#1E293B", "#93C5FD", 8.5, 10, 20);
      px += pw + 8;
    }

    // Mini Editor Preview Illustration Card
    const cardY = 266;
    p.roundRect(MARGIN, cardY, CONTENT_W, 130, 12, "#FFFFFF", "#CBD5E1", 1.2);
    p.fillRect(MARGIN + 10, cardY + 10, CONTENT_W - 20, 22, "#0F172A");
    p.text("+ Add   Save   Publish     |     Undo   Redo   Next   Move   Zoom   Layers", MARGIN + 20, cardY + 16, 8.5, "#E2E8F0", { bold: true });
    p.roundRect(MARGIN + 18, cardY + 40, CONTENT_W - 36, 54, 8, "#F8FAFC", "#DBEAFE", 1);
    p.roundRect(MARGIN + 32, cardY + 48, 180, 18, 9, "#1D4ED8");
    p.text("Company   * Menu 01   Menu 02", MARGIN + 38, cardY + 52, 7.5, "#FFFFFF", { bold: true });
    p.roundRect(MARGIN + 240, cardY + 48, 120, 38, 10, "#EFF6FF", "#3B82F6", 1.2);
    p.text("3D Glass Logo", MARGIN + 240, cardY + 62, 8.5, "#1E40AF", { bold: true, align: "center", width: 120 });
    p.roundRect(MARGIN + 380, cardY + 48, 115, 38, 10, "#ECFDF5", "#10B981", 1);
    p.text("World-Map Footer", MARGIN + 380, cardY + 62, 8.5, "#065F46", { bold: true, align: "center", width: 115 });
    p.fillRect(MARGIN + 10, cardY + 102, CONTENT_W - 20, 18, "#14161C");
    p.text("Pages        Text        Elements        Canvas        Adjust        Blend", MARGIN + 20, cardY + 107, 8, "#93C5FD", { bold: true, align: "center", width: CONTENT_W - 40 });

    // Table of Contents
    let ty = 420;
    p.text("WHAT YOU WILL LEARN (TABLE OF CONTENTS)", MARGIN, ty, 11, "#0F172A", { bold: true });
    ty += 18;
    const toc = [
      ["Chapter 1 (Page 2)", "Getting Started & Visual Map of the Editor Screen"],
      ["Chapter 2 (Page 3)", "Top Bar Buttons, Clear Vector Icons & Shortcuts (Undo, Redo, Next, Move)"],
      ["Chapter 3 (Page 4)", "Navbar Preset Library: All 6 Blue & White Styles + Submenus"],
      ["Chapter 4 (Page 5)", "Corporate World-Map Multi-Column Footer, Badges & Variants"],
      ["Chapter 5 (Page 6)", "Adding Text, Images, Shapes, Stickers, Drawings & Widgets"],
      ["Chapter 6 (Page 7)", "Moving, Resizing, Aligning & Background Safety Lock"],
      ["Chapter 7 (Page 8)", "Object-Level Glass, 3D Glass & Glass Text (No Ugly Boxes!)"],
      ["Chapter 8 (Page 9)", "Layers, Groups (Navbar/Footer), Multi-Pages, Brand Kit & Animations"],
      ["Chapter 9 (Page 10)", "Saving, Publishing & Triple Auto-Sync (Supabase + Local File + GitHub)"],
    ];
    toc.forEach(([ch, desc], idx) => {
      const rowY = ty + idx * 36;
      p.roundRect(MARGIN, rowY, CONTENT_W, 30, 7, idx % 2 === 0 ? "#F8FAFC" : "#FFFFFF", "#E2E8F0", 0.7);
      p.pill(ch, MARGIN + 8, rowY + 7, "#EFF6FF", "#1D4ED8", 8, 8, 16);
      p.text(desc, MARGIN + 128, rowY + 10, 9.2, "#0F172A", { bold: true });
    });

    p.text("Tip: You can re-open this manual anytime inside the Editor via More (...) -> User Manual (PDF) or Help.", MARGIN, PAGE_H - 38, 8.5, "#475569", { align: "center", width: CONTENT_W });
    pages.push(p);
  }

  // =========================================================================
  // PAGE 2: CHAPTER 1 — SCREEN MAP & LAYOUT DIAGRAM
  // =========================================================================
  {
    const p = new PdfPage(2);
    let y = p.heading(1, "Getting Started & Editor Screen Map", "Everything in the Visual Editor is organized into four easy zones so you never feel lost.", 44);

    // Annotated UI Map
    const mapY = y;
    const mapH = 310;
    p.roundRect(MARGIN, mapY, CONTENT_W, mapH, 10, "#111318", "#334155", 1.2);

    // Top Row 1
    p.fillRect(MARGIN + 10, mapY + 10, CONTENT_W - 20, 26, "#090A0D");
    p.text("+ Add        Save        Publish        Quotes        ... More", MARGIN + 24, mapY + 18, 8.8, "#FFFFFF", { bold: true });
    p.callout(1, MARGIN + 42, mapY + 23, "#DC2626");
    p.callout(2, MARGIN + 114, mapY + 23, "#DC2626");
    p.callout(3, MARGIN + 186, mapY + 23, "#2563EB");

    // Top Row 2
    p.fillRect(MARGIN + 10, mapY + 38, CONTENT_W - 20, 28, "#0E1015");
    p.roundRect(MARGIN + 18, mapY + 44, 62, 16, 8, "#1F2430", "#64748B", 0.7);
    p.text("Home 1/3", MARGIN + 24, mapY + 48, 7.5, "#FFFFFF", { bold: true });
    p.roundRect(MARGIN + 92, mapY + 44, 48, 16, 5, "#172554", "#60A5FA", 0.7);
    p.text("Undo", MARGIN + 98, mapY + 48, 7.5, "#EFF6FF", { bold: true });
    p.roundRect(MARGIN + 148, mapY + 44, 48, 16, 5, "#172554", "#60A5FA", 0.7);
    p.text("Redo", MARGIN + 154, mapY + 48, 7.5, "#EFF6FF", { bold: true });
    p.roundRect(MARGIN + 204, mapY + 44, 48, 16, 5, "#2563EB");
    p.text("Next >", MARGIN + 210, mapY + 48, 7.5, "#FFFFFF", { bold: true });
    p.roundRect(MARGIN + 260, mapY + 44, 48, 16, 5, "#14161C", "#64748B", 0.7);
    p.text("Move", MARGIN + 267, mapY + 48, 7.5, "#E2E8F0", { bold: true });
    p.text("Zoom    Grid    Layers (12)", MARGIN + 332, mapY + 48, 8, "#E2E8F0", { bold: true });
    p.callout(4, MARGIN + 116, mapY + 36, "#059669");
    p.callout(5, MARGIN + 228, mapY + 36, "#059669");
    p.callout(6, MARGIN + 474, mapY + 52, "#7C3AED");

    // Canvas Area
    p.roundRect(MARGIN + 84, mapY + 78, CONTENT_W - 168, 178, 8, "#F8FAFC", "#475569", 1);
    p.roundRect(MARGIN + 100, mapY + 88, CONTENT_W - 200, 26, 6, "#1D4ED8");
    p.text("Navbar Group (Editable Preset)", MARGIN + 100, mapY + 97, 8, "#FFFFFF", { bold: true, align: "center", width: CONTENT_W - 200 });
    // Selection Box + Floating Pill
    p.roundRect(MARGIN + 162, mapY + 122, 198, 22, 11, "#14161C", "#334155", 0.8);
    p.text("Edit  | Move | Up | Down | Copy | Del", MARGIN + 168, mapY + 129, 7.2, "#FFFFFF", { bold: true });
    p.callout(7, MARGIN + 366, mapY + 133, "#EA580C");

    p.strokeRect(MARGIN + 148, mapY + 150, 224, 52, "#3B82F6", 1.5);
    p.text("Selected Text / Logo / 3D Glass", MARGIN + 148, mapY + 172, 10, "#0F172A", { bold: true, align: "center", width: 224 });
    p.circle(MARGIN + 148, mapY + 150, 4, "#FFFFFF", "#3B82F6", 1.2);
    p.circle(MARGIN + 372, mapY + 150, 4, "#FFFFFF", "#3B82F6", 1.2);
    p.circle(MARGIN + 148, mapY + 202, 4, "#FFFFFF", "#3B82F6", 1.2);
    p.circle(MARGIN + 372, mapY + 202, 4, "#FFFFFF", "#3B82F6", 1.2);
    p.callout(8, MARGIN + 132, mapY + 176, "#2563EB");

    p.roundRect(MARGIN + 100, mapY + 216, CONTENT_W - 200, 30, 6, "#E2E8F0", "#CBD5E1", 0.8);
    p.text("Footer Group (World-Map, Links & Trust Badges)", MARGIN + 100, mapY + 227, 8, "#334155", { bold: true, align: "center", width: CONTENT_W - 200 });

    // Bottom Dock
    p.fillRect(MARGIN + 10, mapY + 266, CONTENT_W - 20, 36, "#090A0D");
    p.text("Pages      Text      Elements      Canvas      Adjust      Blend", MARGIN + 20, mapY + 279, 8.8, "#93C5FD", { bold: true, align: "center", width: CONTENT_W - 40 });
    p.callout(9, MARGIN + 505, mapY + 284, "#DB2777");

    y = mapY + mapH + 14;
    p.text("NUMBERED CALLOUT KEY (HOW THE FOUR ZONES WORK)", MARGIN, y, 10, "#0F172A", { bold: true });
    y += 16;

    const callouts = [
      ["1. + Add Menu", "Quickly insert Text, Heading, Shapes, Image uploads, Gallery assets, Live Widgets, CTA Buttons, or a New Page."],
      ["2. Save & Sync Dot", "Green = saved; Amber = unsaved changes. Opens Save & Triple Auto-Sync status (Supabase, Local File, GitHub)."],
      ["3. Publish Button", "Opens the Publish & Triple Sync dialog to push your draft live, configure GitHub auto-sync, or check warnings."],
      ["4 & 5. Undo / Redo / Next", "Step backward (Undo), restore undone changes (Redo), or jump straight to the next page (Next)."],
      ["6. Layers Panel", "View every layer and Canvas Group (Navbar Group, Footer Group), reorder stack depth, hide, or lock layers."],
      ["7. Floating Pill Bar", "Follows whichever element you tap! Gives instant access to Edit, Move/Nudge, Forward, Backward, Duplicate, Delete."],
      ["8. Blue Selection Box", "Drag inside the box to move, drag corners to resize, drag the bottom-center circle to rotate, double-tap to edit text."],
      ["9. Bottom Tool Dock", "Context-aware tabs! Select an item to unlock element drawers, or tap empty space for Page, Canvas & Nav/Foot tools."],
    ];
    callouts.forEach(([ttl, dsc], idx) => {
      const colW = (CONTENT_W - 10) / 2;
      const cx = MARGIN + (idx % 2) * (colW + 10);
      const cy = y + Math.floor(idx / 2) * 58;
      p.roundRect(cx, cy, colW, 50, 7, "#F8FAFC", "#E2E8F0", 0.8);
      p.text(ttl, cx + 8, cy + 7, 9, "#1D4ED8", { bold: true });
      p.paragraph(dsc, cx + 8, cy + 20, colW - 16, 8, "#334155", { lineH: 10.5 });
    });

    pages.push(p);
  }

  // =========================================================================
  // PAGE 3: CHAPTER 2 — ICON GUIDE & TOP BAR ACTIONS
  // =========================================================================
  {
    const p = new PdfPage(3);
    let y = p.heading(2, "Top Toolbar Icons & Click-by-Click Reference", "Every tool in the Editor displays a crisp vector icon so you can recognize actions at a glance.", 44);

    // Visual Icon Reference Grid (3 columns x 4 rows)
    const iconsList = [
      ["undo", "Undo", "Reverses last change (Ctrl/Cmd+Z)"],
      ["redo", "Redo", "Restores undone edit (Ctrl+Shift+Z)"],
      ["next", "Next Page", "Jumps to next site page cleanly"],
      ["move", "Move / Nudge", "Opens 1px & 10px Nudge Pad arrows"],
      ["save", "Save & Sync", "Saves to Supabase, Local & GitHub"],
      ["navfoot", "Nav / Foot", "Opens 6 Navbars & World-Map Footer"],
      ["layers", "Layers", "Expands Navbar/Footer/Element stack"],
      ["grid", "Grid & Snap", "Shows pixel guides & aligns objects"],
      ["glass", "Glass / 3D Glass", "Turns objects/text into molded glass"],
      ["lock", "Lock Position", "Freezes layer or page background"],
      ["sync", "Triple Sync", "Supabase + Local Port 4199 + GitHub"],
      ["dot", "Zoom & Fit", "Fits artboard width on phone/desktop"],
    ];

    const colW = (CONTENT_W - 16) / 3;
    iconsList.forEach(([kind, name, desc], i) => {
      const cx = MARGIN + (i % 3) * (colW + 8);
      const cy = y + Math.floor(i / 3) * 44;
      p.roundRect(cx, cy, colW, 38, 7, "#FFFFFF", "#CBD5E1", 0.8);
      p.roundRect(cx + 6, cy + 6, 26, 26, 6, "#EFF6FF");
      p.drawIcon(kind, cx + 12, cy + 12, 14, "#1D4ED8");
      p.text(name, cx + 38, cy + 7, 8.8, "#0F172A", { bold: true });
      p.paragraph(desc, cx + 38, cy + 19, colW - 44, 7.5, "#475569", { lineH: 9 });
    });

    y += 4 * 44 + 12;
    p.text("TOP TOOLBAR: CLICK THIS -> WHAT OPENS -> WHAT IT DOES", MARGIN, y, 10, "#0F172A", { bold: true });
    y += 14;

    y = p.actionRow(y, "Click 'Undo' or 'Redo'", "Instant Canvas Update", "Highlights in bright blue when history is available and dims gray when empty. Safe to experiment anytime!", "undo");
    y = p.actionRow(y, "Click 'Next' Button", "Next Site Page", "Switches directly to the next page (Home -> Results -> Schedule -> Programs -> Custom pages) without hunting menus.", "next");
    y = p.actionRow(y, "Click 'Move' Button", "Position & Nudge Pad", "Tap any element first, then click Move to open Up/Down/Left/Right nudge arrows, alignment tools, and X/Y inputs.", "move");
    y = p.actionRow(y, "Click Page Pill (e.g. Home 1/3)", "Page Switcher Drawer", "Switch between built-in pages, duplicate pages, toggle Mobile (390px) vs Desktop (1280px) viewport, or add new pages.", "navfoot");
    y = p.actionRow(y, "Click 'Save' Top Button", "Save & Triple Sync Menu", "Shows live status pills for Supabase, Local File, and GitHub. Includes Save Draft, Sync Settings, Export JSON, and Import JSON.", "save");
    y = p.actionRow(y, "Click 'Publish' Top Button", "Publish & Auto-Sync Dialog", "Validates links & images, saves draft, publishes live to visitors, updates local project JSON files, and pushes to GitHub.", "sync");
    y = p.actionRow(y, "Click '... More' Top Right", "Utilities & User Manual", "Access Preview Mode, Open Live Site, Snap On/Off, History/Snapshots, Fullscreen, Help Shortcuts, and User Manual (PDF).", "layers");

    pages.push(p);
  }

  // =========================================================================
  // PAGE 4: CHAPTER 3 — NAVBAR PRESET LIBRARY (6 PRESETS)
  // =========================================================================
  {
    const p = new PdfPage(4);
    let y = p.heading(3, "Navbar Presets (Pages -> Nav/Foot)", "Insert any of the 6 glossy blue & white navigation styles as a 100% editable Canvas Group on Mobile & Desktop.", 44);

    y = p.actionRow(y, "Bottom 'Pages' -> 'Nav/Foot'", "Site Chrome Preset Hub", "Opens 4 tabs: 'Navbar Presets', 'Footer Presets', 'Nav Layers', and 'Footer Layers'.", "navfoot");

    p.text("THE 6 BUILT-IN NAVBAR STYLES (VISUAL DIAGRAM CARDS)", MARGIN, y + 4, 10, "#0F172A", { bold: true });
    y += 18;

    const presets = [
      ["1. Raised Tab + Pill Submenu", "Royal-blue bar with subtle dividers. Active tab ('Menu 01') pops upward as a white folder tab with a blue dot, above an overlapping pill submenu strip."],
      ["2. Curved Arch Tabs + Strip", "Full-width blue header containing smooth curved arch-shaped tabs ('Company' white arch + blue dot) and a dark-blue underlined submenu pill strip below."],
      ["3. Metallic Tabs + Search Bar", "Glossy silver outer bar with gray metallic tabs, bright royal-blue active tab, live magnifying-glass Search Box, and royal-blue submenu strip below."],
      ["4. Minimal White + Dark Pill", "Crisp white header with a thin royal-blue bottom line, deep-navy links, solid dark-blue active pill ('Menu 03'), and centered floating submenu bar."],
      ["5. Vertical Mega-Menu Card", "Elevated split card: Left column features stacked royal-blue buttons with a right pointer triangle + 'About Company' CTA; Right side shows a 'Special event' feature panel."],
      ["6. Segmented Ribbon + Pointer", "Compact metallic segmented bar ('Menu 01', 'Menu 02', 'Menu 03') with a royal-blue active tab featuring a centered downward-pointing triangle notch."],
    ];

    const cw = (CONTENT_W - 12) / 2;
    presets.forEach(([title, desc], idx) => {
      const x = MARGIN + (idx % 2) * (cw + 12);
      const cy = y + Math.floor(idx / 2) * 144;
      p.roundRect(x, cy, cw, 134, 9, "#F8FAFC", "#CBD5E1", 0.9);

      // Draw crisp miniature diagram for each of the 6 presets!
      const dx = x + 10;
      const dy = cy + 10;
      const dw = cw - 20;
      if (idx === 0) {
        p.roundRect(dx, dy, dw, 24, 5, "#1D4ED8");
        p.roundRect(dx + 68, dy - 3, 62, 26, 5, "#FFFFFF");
        p.circle(dx + 77, dy + 10, 2.5, "#1D4ED8");
        p.text("Company", dx + 10, dy + 8, 7.5, "#DBEAFE", { bold: true });
        p.text("Menu 01", dx + 84, dy + 7, 7.5, "#1D4ED8", { bold: true });
        p.text("Menu 02", dx + 142, dy + 8, 7.5, "#DBEAFE", { bold: true });
        p.roundRect(dx + 14, dy + 22, dw - 28, 16, 8, "#FFFFFF", "#94A3B8", 0.7);
        p.roundRect(dx + 20, dy + 24, 52, 12, 6, "#1D4ED8");
        p.text("submenu01", dx + 20, dy + 27, 6.5, "#FFFFFF", { bold: true, align: "center", width: 52 });
        p.text("submenu02    sub03    sub04", dx + 78, dy + 27, 6.5, "#475569");
      } else if (idx === 1) {
        p.roundRect(dx, dy, dw, 26, 4, "#2563EB");
        p.roundRect(dx + 10, dy + 5, 62, 21, 9, "#FFFFFF");
        p.roundRect(dx + 78, dy + 5, 58, 21, 9, "#60A5FA");
        p.roundRect(dx + 142, dy + 5, 58, 21, 9, "#60A5FA");
        p.circle(dx + 18, dy + 15, 2.2, "#1D4ED8");
        p.text("Company", dx + 24, dy + 12, 7.2, "#1D4ED8", { bold: true });
        p.text("Menu 01", dx + 90, dy + 12, 7.2, "#FFFFFF", { bold: true });
        p.roundRect(dx + 10, dy + 25, dw - 20, 15, 7.5, "#0F296B");
        p.text("submenu01", dx + 22, dy + 29, 6.8, "#FFFFFF", { bold: true });
        p.line(dx + 22, dy + 38, dx + 60, dy + 38, "#FFFFFF", 1);
        p.text("submenu02     sub03     sub04", dx + 74, dy + 29, 6.8, "#CBD5E1");
      } else if (idx === 2) {
        p.roundRect(dx, dy, dw, 24, 5, "#E2E8F0", "#94A3B8", 0.7);
        p.roundRect(dx + 6, dy + 4, 42, 16, 4, "#CBD5E1");
        p.roundRect(dx + 52, dy + 4, 52, 16, 4, "#1D4ED8");
        p.text("Co", dx + 19, dy + 9, 7, "#1E293B", { bold: true });
        p.text("Menu 02", dx + 58, dy + 9, 7, "#FFFFFF", { bold: true });
        p.roundRect(dx + dw - 76, dy + 4, 70, 16, 8, "#FFFFFF", "#CBD5E1", 0.7);
        p.text("Search...", dx + dw - 70, dy + 9, 6.8, "#64748B");
        p.roundRect(dx + 12, dy + 26, dw - 24, 15, 4, "#1D4ED8");
        p.text("sub01   sub02   sub03   sub04", dx + 22, dy + 30, 6.8, "#FFFFFF", { bold: true });
      } else if (idx === 3) {
        p.roundRect(dx, dy, dw, 24, 4, "#FFFFFF", "#CBD5E1", 0.7);
        p.fillRect(dx, dy + 22, dw, 2.5, "#1D4ED8");
        p.text("Company      Menu 01      Menu 02", dx + 12, dy + 8, 7.2, "#0F296B", { bold: true });
        p.roundRect(dx + dw - 62, dy + 4, 52, 14, 7, "#0F296B");
        p.text("Menu 03", dx + dw - 54, dy + 8, 7, "#FFFFFF", { bold: true });
        p.roundRect(dx + 28, dy + 28, dw - 56, 14, 7, "#1D4ED8");
        p.text("sub01     sub02     sub03     sub04", dx + 38, dy + 31, 6.6, "#FFFFFF", { bold: true });
      } else if (idx === 4) {
        p.roundRect(dx, dy, dw, 44, 5, "#FFFFFF", "#CBD5E1", 0.8);
        p.roundRect(dx + 6, dy + 4, 92, 11, 2.5, "#2563EB");
        p.roundRect(dx + 6, dy + 17, 92, 11, 2.5, "#0F296B");
        p.polygon([[dx + 98, dy + 19], [dx + 104, dy + 22.5], [dx + 98, dy + 26]], "#0F296B");
        p.roundRect(dx + 6, dy + 30, 92, 10, 2.5, "#FFFFFF", "#2563EB", 0.7);
        p.text("Menu 01", dx + 12, dy + 7, 6.5, "#FFFFFF", { bold: true });
        p.text("Menu 02", dx + 12, dy + 19.5, 6.5, "#FFFFFF", { bold: true });
        p.text("About Company", dx + 12, dy + 32.5, 6, "#2563EB", { bold: true });
        p.roundRect(dx + 108, dy + 5, dw - 114, 34, 4, "#F8FAFC", "#E2E8F0", 0.6);
        p.text("Special event", dx + 114, dy + 12, 8, "#0F296B", { bold: true });
        p.text("Featured highlight panel", dx + 114, dy + 23, 6.5, "#475569");
      } else {
        p.roundRect(dx, dy + 8, dw, 22, 4, "#E2E8F0", "#94A3B8", 0.7);
        const sw = dw / 3;
        p.fillRect(dx + sw, dy + 8, sw, 22, "#1D4ED8");
        p.polygon([[dx + sw * 1.5 - 6, dy + 30], [dx + sw * 1.5 + 6, dy + 30], [dx + sw * 1.5, dy + 37]], "#1D4ED8");
        p.text("Menu 01", dx, dy + 15, 7.5, "#1E293B", { bold: true, align: "center", width: sw });
        p.text("Menu 02", dx + sw, dy + 15, 7.5, "#FFFFFF", { bold: true, align: "center", width: sw });
        p.text("Menu 03", dx + sw * 2, dy + 15, 7.5, "#1E293B", { bold: true, align: "center", width: sw });
      }

      p.text(title, x + 10, cy + 58, 9.5, "#0F172A", { bold: true });
      p.paragraph(desc, x + 10, cy + 74, cw - 20, 8, "#475569", { lineH: 10.5 });
    });

    y += 3 * 144 + 8;
    p.tipBox(
      y,
      "How to Customize Every Tab, Link, Search Box & Submenu",
      "Use the drawer controls above the cards to rename Brand/Company, pick Accent Blue, switch Active Tab (T1-T4), or toggle Submenus ON/OFF. Want finer control? Tap 'Edit Group Layers' (or double-tap any tab on the canvas) to edit labels, URLs, colors, or mobile hamburger items individually!"
    );

    pages.push(p);
  }

  // =========================================================================
  // PAGE 5: CHAPTER 4 — CORPORATE WORLD-MAP FOOTER & TRUST BADGES
  // =========================================================================
  {
    const p = new PdfPage(5);
    let y = p.heading(4, "Corporate World-Map Multi-Column Footer & Variants", "Build an authoritative, mobile-responsive footer with a dotted World Map watermark, 3 columns, 7 editable badges & DMCA bar.", 44);

    // Visual Anatomy Diagram of the Corporate World-Map Footer
    const fy = y;
    const fh = 225;
    p.roundRect(MARGIN, fy, CONTENT_W, fh, 10, "#F7F8FA", "#CBD5E1", 1.1);

    // Dotted World Map Watermark dots inside diagram
    for (let gx = 95; gx <= 460; gx += 18) {
      for (let gy = fy + 22; gy <= fy + 118; gy += 14) {
        if ((gx + gy) % 3 !== 0) {
          p.circle(gx, gy, 1.5, "#CBD5E1");
        }
      }
    }

    // Column 1
    p.roundRect(MARGIN + 18, fy + 18, 16, 16, 4, "#1D4ED8");
    p.text("FEST PLATFORM", MARGIN + 40, fy + 21, 10, "#1D4ED8", { bold: true });
    p.text("Description text block explaining", MARGIN + 18, fy + 44, 7.5, "#475569");
    p.text("your festival or organization mission.", MARGIN + 18, fy + 55, 7.5, "#475569");
    p.text("Follow Us:", MARGIN + 18, fy + 74, 8, "#0F172A", { bold: true });
    ["#1877F2", "#0F172A", "#E1306C", "#0A66C2", "#1769FF", "#059669"].forEach((sc, i) => {
      p.circle(MARGIN + 26 + i * 20, fy + 94, 7, sc);
    });
    p.callout(1, MARGIN + 150, fy + 24, "#DC2626");

    // Column 2
    p.text("Useful Links", MARGIN + 204, fy + 20, 9, "#0F172A", { bold: true });
    p.text("Home / About / Programs / Results / Gallery", MARGIN + 204, fy + 35, 7.3, "#475569");
    p.text("Privacy & Policy", MARGIN + 204, fy + 66, 9, "#0F172A", { bold: true });
    p.text("Terms of Use / Privacy Policy / Sitemap", MARGIN + 204, fy + 81, 7.3, "#475569");
    p.callout(2, MARGIN + 332, fy + 24, "#2563EB");

    // Column 3
    p.text("Campus HQ", MARGIN + 372, fy + 20, 9, "#0F172A", { bold: true });
    p.text("Campus Cultural Center, Main Block", MARGIN + 372, fy + 35, 7.3, "#475569");
    p.text("Get in Touch", MARGIN + 372, fy + 66, 9, "#0F172A", { bold: true });
    p.text("+91 98765 43210  |  hello@myfest.org", MARGIN + 372, fy + 81, 7.3, "#1D4ED8", { bold: true });
    p.callout(3, MARGIN + 496, fy + 24, "#059669");

    // 7 Trust Badges Strip
    p.line(MARGIN + 18, fy + 124, PAGE_W - MARGIN - 18, fy + 124, "#CBD5E1", 0.8);
    for (let bi = 0; bi < 7; bi++) {
      const bx = MARGIN + 42 + bi * 72;
      p.circle(bx, fy + 148, 15, "#FFFFFF", "#1D4ED8", 1);
      p.text(`BADGE ${bi + 1}`, bx - 18, fy + 145, 5.5, "#0F172A", { bold: true, align: "center", width: 36 });
    }
    p.callout(4, MARGIN + 498, fy + 146, "#7C3AED");
    p.line(MARGIN + 18, fy + 174, PAGE_W - MARGIN - 18, fy + 174, "#CBD5E1", 0.8);

    // Bottom Copyright & Compliance Bar
    p.text("(c) Copyright 2026 Fest Platform. All Rights Reserved.", MARGIN + 18, fy + 190, 8, "#334155", { bold: true });
    p.roundRect(PAGE_W - MARGIN - 178, fy + 186, 76, 18, 4, "#16A34A");
    p.text("DMCA SAFE", PAGE_W - MARGIN - 178, fy + 191, 6.8, "#FFFFFF", { bold: true, align: "center", width: 76 });
    p.roundRect(PAGE_W - MARGIN - 94, fy + 186, 76, 18, 4, "#1D4ED8");
    p.text("VERIFIED", PAGE_W - MARGIN - 94, fy + 191, 6.8, "#FFFFFF", { bold: true, align: "center", width: 76 });
    p.callout(5, PAGE_W - MARGIN - 188, fy + 195, "#EA580C");

    y = fy + fh + 16;

    y = p.actionRow(y, "Nav/Foot -> 'Footer Presets'", "Corporate Footer Gallery", "Choose 'Corporate World-Map & Trust Badges' (flagship), 'Clean Minimal Corporate', or 'Royal Blue Executive Banner'.", "navfoot");
    y = p.actionRow(y, "1. Edit Brand & Socials", "Canvas Text + 6 Pills", "Edit Brand Left/Right & description right inside the drawer, or enter Footer Group to set URLs on all 6 social circles.", "layers");
    y = p.actionRow(y, "2-3. Useful Links, HQ & Contact", "Clickable Links on Live Site", "Change Useful Links, Privacy links, HQ address, phone (tel:), and email (mailto:). Phone columns stack automatically on mobile!", "next");
    y = p.actionRow(y, "4. World Map & 7 Award Badges", "Toggleable Vector Layers", "Toggle 'World Map: ON/OFF' and '7 Badges: ON/OFF' anytime, or tap any individual Seal/Hex/Crest/Star/Ribbon badge to relabel it.", "glass");
    y = p.actionRow(y, "5. Copyright & DMCA Bar", "Legal & Compliance Strip", "Customize your copyright line and toggle the DMCA / Verified protection pills with one click.", "lock");

    pages.push(p);
  }

  // =========================================================================
  // PAGE 6: CHAPTER 5 — ADDING ELEMENTS (TEXT, IMAGES, SHAPES, WIDGETS)
  // =========================================================================
  {
    const p = new PdfPage(6);
    let y = p.heading(5, "Adding & Editing Content Elements", "Use the Text and Elements tabs in the Bottom Toolbar (or the top + Add menu) to populate every section.", 44);

    p.text("A. TEXT TOOLS (BOTTOM 'TEXT' TAB)", MARGIN, y, 10, "#1D4ED8", { bold: true });
    y += 14;
    y = p.actionRow(y, "Text Tab -> Add Text / Heading", "New Text Box on Canvas", "Inserts Heading, Subheading, Body, Caption, or styled Quotes directly onto your active section.");
    y = p.actionRow(y, "Double-Tap Text -> Font / Colour", "Live Keyboard + Style Drawers", "Double-tap any text to type directly. Use 'Font', 'Colour', 'Format' (Align/Bold/Italic), 'Spacing', and 'On Path' (curved text).");

    y += 6;
    p.text("B. IMAGES, SHAPES, STICKERS, DRAW & WIDGETS (BOTTOM 'ELEMENTS' TAB)", MARGIN, y, 10, "#1D4ED8", { bold: true });
    y += 14;
    y = p.actionRow(y, "Elements -> Image / Gallery", "Media Uploader & Asset Library", "Upload PNG/JPG/WebP/SVG logos or pick from uploaded festival gallery assets. Double-tap any photo to Crop.");
    y = p.actionRow(y, "Elements -> Shapes", "Rect, Circle, Star, Heart, Bubble", "Insert vector shapes & custom polygons, then open 'Shape', 'Fill', 'Border', or apply Object-Level Glass!");
    y = p.actionRow(y, "Elements -> Stickers / Draw", "Vector Stickers & Freehand Ink", "Drop crisp festival stickers or sketch freehand Ink & Bezier Curves directly on top of your layout.");
    y = p.actionRow(y, "Elements -> Widgets", "Interactive Smart Blocks", "Add CTA Buttons, Stat Counters, Countdown Timers, Live Stage Status, Marquees, Accordions, and Photo Carousels.");

    y += 6;
    p.tipBox(
      y,
      "Pro Beginner Tip: Replace Image Without Losing Effects",
      "Need to swap a logo or photo that already has Glass, 3D Glass, Drop Shadow, or Animation applied? Tap the image on canvas and click 'Replace Image' in the Floating Pill Bar — your position, size, and visual effects stay intact!"
    );

    pages.push(p);
  }

  // =========================================================================
  // PAGE 7: CHAPTER 6 — MOVING, SELECTION & BACKGROUND LOCK
  // =========================================================================
  {
    const p = new PdfPage(7);
    let y = p.heading(6, "Moving, Alignment & Background Safety Lock", "Smooth precision controls for both finger touch on mobile phones and mouse drag on desktop.", 44);

    // Visual Diagram: Nudge + Background Lock
    const dy = y;
    const halfW = (CONTENT_W - 12) / 2;

    // Left Card: Selection Box & Nudge Pad Diagram
    p.roundRect(MARGIN, dy, halfW, 132, 9, "#F8FAFC", "#CBD5E1", 0.9);
    p.text("MOVE & NUDGE PAD PRECISION", MARGIN + 12, dy + 12, 9.5, "#0F172A", { bold: true });
    p.roundRect(MARGIN + 18, dy + 34, 28, 22, 5, "#1D4ED8");
    p.drawIcon("move", MARGIN + 25, dy + 38, 14, "#FFFFFF");
    p.text("1px  or  10px", MARGIN + 56, dy + 40, 9, "#1E40AF", { bold: true });
    p.roundRect(MARGIN + 140, dy + 32, 34, 24, 5, "#FFFFFF", "#94A3B8", 0.8);
    p.text("UP", MARGIN + 140, dy + 40, 7.5, "#0F172A", { bold: true, align: "center", width: 34 });
    p.roundRect(MARGIN + 104, dy + 60, 34, 24, 5, "#FFFFFF", "#94A3B8", 0.8);
    p.text("LEFT", MARGIN + 104, dy + 68, 7.5, "#0F172A", { bold: true, align: "center", width: 34 });
    p.roundRect(MARGIN + 140, dy + 60, 34, 24, 5, "#FFFFFF", "#94A3B8", 0.8);
    p.text("DOWN", MARGIN + 140, dy + 68, 7.5, "#0F172A", { bold: true, align: "center", width: 34 });
    p.roundRect(MARGIN + 176, dy + 60, 34, 24, 5, "#FFFFFF", "#94A3B8", 0.8);
    p.text("RIGHT", MARGIN + 176, dy + 68, 7.5, "#0F172A", { bold: true, align: "center", width: 34 });
    p.paragraph("Use finger/mouse drag or crisp arrow buttons for pixel-exact placement.", MARGIN + 14, dy + 96, halfW - 28, 8.2, "#475569", { lineH: 11 });

    // Right Card: Background Position Lock Diagram
    const rx = MARGIN + halfW + 12;
    p.roundRect(rx, dy, halfW, 132, 9, "#ECFDF5", "#10B981", 1);
    p.text("BACKGROUND AUTO-LOCK (SAFE)", rx + 12, dy + 12, 9.5, "#065F46", { bold: true });
    p.roundRect(rx + 14, dy + 34, 26, 26, 6, "#059669");
    p.drawIcon("lock", rx + 20, dy + 40, 14, "#FFFFFF");
    p.text("Background Locked: ON", rx + 48, dy + 42, 9.2, "#065F46", { bold: true });
    p.paragraph(
      "Background layers are locked by default so scrolling, tapping, or dragging cards NEVER shifts your canvas background! Only changes if you unlock in Canvas -> Background -> Image.",
      rx + 14,
      dy + 70,
      halfW - 28,
      8.2,
      "#064E3B",
      { lineH: 11.2 }
    );

    y = dy + 146;
    y = p.actionRow(y, "Select -> Top 'Move' or 'Position'", "Nudge & Alignment Drawer", "Use vector Up/Down/Left/Right nudge arrows, 'Center Horizontally', 'Align to Artboard', X/Y coordinates, or Rotate.", "move");
    y = p.actionRow(y, "Floating Bar -> Forward / Backward", "Z-Index Stacking Order", "Bring an object in front of shapes or send a glow behind text with crisp arrow buttons right above the selection box.", "layers");
    y = p.actionRow(y, "Floating Bar -> ... More -> Lock", "Element Lock Protection", "Lock any finished logo or headline so accidental touches never move or delete it while editing nearby layers.", "lock");
    y = p.actionRow(y, "Canvas Tab -> Background -> Image", "Background Lock Toggle", "Turn Background Lock OFF only when you intentionally want to adjust Focus X / Focus Y focal position.", "grid");

    pages.push(p);
  }

  // =========================================================================
  // PAGE 8: CHAPTER 7 — OBJECT-LEVEL GLASS & 3D GLASS EFFECTS
  // =========================================================================
  {
    const p = new PdfPage(8);
    let y = p.heading(7, "Object-Level Glass, 3D Glass & Glass Text", "Effects transform the object itself (letter shapes, PNG silhouettes, or shape contours) instead of drawing an ugly box around them.", 44);

    // Visual Comparison Diagram
    const cy = y;
    const bw = (CONTENT_W - 14) / 2;
    p.roundRect(MARGIN, cy, bw, 114, 9, "#FEF2F2", "#EF4444", 0.9);
    p.text("OLD BUG (AVOIDED)", MARGIN + 12, cy + 10, 9, "#B91C1C", { bold: true });
    p.roundRect(MARGIN + 38, cy + 32, bw - 76, 46, 6, "#E2E8F0", "#94A3B8", 1);
    p.text("GLASS", MARGIN + 38, cy + 49, 14, "#0F172A", { bold: true, align: "center", width: bw - 76 });
    p.paragraph("Wrong: Applied frosted box & shadow to the outer rectangular div.", MARGIN + 12, cy + 86, bw - 24, 8, "#7F1D1D", { lineH: 10.5 });

    const gx = MARGIN + bw + 14;
    p.roundRect(gx, cy, bw, 114, 9, "#EFF6FF", "#2563EB", 1.1);
    p.text("FIXED: TRUE OBJECT GLASS & 3D GLASS", gx + 12, cy + 10, 9, "#1D4ED8", { bold: true });
    p.roundRect(gx + 22, cy + 28, bw - 44, 48, 8, "#1E293B");
    p.text("3D GLASS", gx + 22, cy + 44, 15, "#BFDBFE", { bold: true, align: "center", width: bw - 44 });
    p.text("3D GLASS", gx + 21, cy + 43, 15, "#FFFFFF", { bold: true, align: "center", width: bw - 44 });
    p.paragraph("Right: Glass frost, bevel highlight, rim stroke & drop-shadow hug exact letters & PNG pixels!", gx + 12, cy + 84, bw - 24, 8, "#1E3A8A", { lineH: 10.5 });

    y = cy + 128;
    p.text("HOW OBJECT-LEVEL EFFECTS WORK FOR EACH ELEMENT TYPE", MARGIN, y, 9.8, "#0F172A", { bold: true });
    y += 14;

    y = p.actionRow(y, "Select Text -> Effects -> Glass", "Glass & 3D Glass Text Letters", "Turns letters themselves into translucent frosted glass or molded 3D glass (SVG specular light + crisp rim stroke). Zero rectangular box!", "glass");
    y = p.actionRow(y, "Select PNG/Logo -> Effects -> Glass", "Alpha-Masked PNG Glass", "Clips real backdrop-filter blur, specular shine & 3D glass edges strictly inside non-transparent logo/sticker pixels!", "glass");
    y = p.actionRow(y, "Select Shape -> Effects -> Glass", "Contour-Clipped Shape Glass", "Applies frosted glass & 3D bevel highlights strictly inside Stars, Circles, Hearts, and Speech Bubbles.");
    y = p.actionRow(y, "Glass Drawer -> 'Glass Card Behind'", "Optional Rectangular Box (OFF)", "OFF by default so objects stay pure! Turn this toggle ON only when you deliberately want a frosted card pill behind an item.");
    y = p.actionRow(y, "Shadow / Glow / Outline Sliders", "Silhouette-Hugging Filters", "Shadows, Neon Glows & Sticker Borders follow exact alpha silhouettes via SVG filters instead of square box borders.");

    y += 2;
    p.tipBox(
      y,
      "Live Real-Time Glass Sliders & Editor-to-Live Parity",
      "Adjust Glass Blur, Opacity, Specular Shine, 3D Depth, Bevel Rim Sharpness, Refraction, Glare Angle, Prism Edge, Caustic Shadow, and Tint Color in real time. Every element gets a unique SVG filter ID so multiple 3D Glass items never collide and look 100% identical on the published live site!"
    );

    pages.push(p);
  }

  // =========================================================================
  // PAGE 9: CHAPTER 8 — LAYERS, GROUPS, BRAND KIT & ANIMATIONS
  // =========================================================================
  {
    const p = new PdfPage(9);
    let y = p.heading(8, "Layers, Groups, Brand Kit & Animations", "Keep complex designs organized with Groups, multi-page controls, consistent Brand colors, and entrance motion.", 44);

    y = p.actionRow(y, "Top 'Layers' Icon", "Layers & Groups Drawer", "Lists every element front-to-back. Tap Eyeball to hide/show, Lock to freeze, or expand 'Navbar Group' / 'Footer Group'.", "layers");
    y = p.actionRow(y, "Select Group -> 'Enter Group'", "Individual Child Editing", "Allows selecting, dragging, editing, or deleting a single badge, link, or button inside a grouped Navbar or Footer.");
    y = p.actionRow(y, "Pages -> Brand / Canvas -> Theme", "Sitewide Brand Kit", "Save your official festival/company palette and typography presets for 1-click recoloring across all pages.");
    y = p.actionRow(y, "Bottom 'Adjust' & 'Blend' Tabs", "Photo Grading & Blend Modes", "Fine-tune Exposure, Contrast, Saturation, Feather edges, Rim Light, and Blend Modes (Multiply, Screen, Overlay).");
    y = p.actionRow(y, "Select Item -> 'Animate' Drawer", "Entrance & Scroll Motion", "Pick Fade, Slide Up, Zoom In, or Float animations with custom duration & delay; preview instantly in Preview Mode.");

    y += 6;
    p.tipBox(
      y,
      "Desktop vs. Mobile Breakpoint Synchronization",
      "Switch anytime between Mobile (390px) and Desktop (1280px) inside the 'Pages' drawer. Navbar Presets and the World-Map Footer automatically generate responsive layouts tailored for both phone screens (with mobile menu toggle & stacked columns) and wide desktop monitors!"
    );

    pages.push(p);
  }

  // =========================================================================
  // PAGE 10: CHAPTER 9 — TRIPLE AUTO-SYNC & TROUBLESHOOTING
  // =========================================================================
  {
    const p = new PdfPage(10);
    let y = p.heading(9, "Saving, Publishing & Triple Auto-Sync Guide", "Every Save & Publish keeps your live Supabase cloud database, local repository files, and GitHub backup in sync.", 44);

    // 3-Way Flow Diagram
    const fy = y;
    p.roundRect(MARGIN, fy, CONTENT_W, 96, 9, "#F8FAFC", "#CBD5E1", 0.9);
    p.roundRect(MARGIN + 14, fy + 28, 108, 40, 8, "#0F172A");
    p.text("SAVE / PUBLISH", MARGIN + 14, fy + 44, 8.8, "#FFFFFF", { bold: true, align: "center", width: 108 });

    // Arrows to 3 boxes
    const targets = [
      ["1. SUPABASE CLOUD", "Primary live site database & version history.", "#059669", "#ECFDF5"],
      ["2. LOCAL FILES (4199)", "Writes src/data/synced-pages/<slug>.json via npm run dev:sync.", "#1D4ED8", "#EFF6FF"],
      ["3. GITHUB DIRECT API", "Commits snapshot cleanly via user PAT stored in browser.", "#7C3AED", "#F5F3FF"],
    ];
    targets.forEach(([title, sub, col, bg], i) => {
      const bx = MARGIN + 154 + i * 124;
      p.line(MARGIN + 122, fy + 48, bx, fy + 48, col, 1.4);
      p.polygon([[bx - 5, fy + 44], [bx, fy + 48], [bx - 5, fy + 52]], col);
      p.roundRect(bx, fy + 14, 114, 68, 7, bg, col, 1);
      p.text(title, bx + 6, fy + 22, 7.6, col, { bold: true });
      p.paragraph(sub, bx + 6, fy + 35, 102, 7, "#1E293B", { lineH: 9.5 });
    });

    y = fy + 110;
    y = p.actionRow(y, "Terminal: npm run dev:sync", "Local File Sync Server (127.0.0.1:4199)", "Start alongside Expo dev server on localhost so every editor Save writes updated JSON directly into src/data/synced-pages/.", "sync");
    y = p.actionRow(y, "Publish -> 'GitHub / Local' Toggle", "GitHub Sync Configuration", "Enter owner/repo, branch (main), and a fine-grained GitHub Token. Token stays strictly in your browser localStorage.", "save");
    y = p.actionRow(y, "More -> 'History' Modal", "Published Versions & Auto-Snapshots", "Preview past published versions on Mobile/Desktop, create manual Checkpoints, or Restore any earlier version in 1 click.");

    y += 4;
    p.text("QUICK TROUBLESHOOTING & BEGINNER CHECKLIST", MARGIN, y, 9.8, "#0F172A", { bold: true });
    y += 14;
    const faq = [
      ["My Glass Effect shows a box behind text:", "Select the text -> Effects -> Glass, scroll down, and make sure 'Glass Card Behind (Box)' is toggled OFF."],
      ["I want to edit one button inside Navbar/Footer:", "Select the group, tap 'Enter Group' (or click the item in Layers Panel), then edit label, link, or color."],
      ["Background photo moved by mistake:", "It is locked by default! Open Canvas -> Background -> Image to verify 'Lock Background Position' is ON."],
      ["Local File badge says skipped:", "Local File sync runs on localhost when 'npm run dev:sync' or Metro is running. Supabase & GitHub still sync live anywhere!"],
    ];
    faq.forEach(([q, a]) => {
      p.roundRect(MARGIN, y, CONTENT_W, 38, 6, "#FFFFFF", "#E2E8F0", 0.7);
      p.text(`Q: ${q}`, MARGIN + 10, y + 6, 8.5, "#1D4ED8", { bold: true });
      p.paragraph(`A: ${a}`, MARGIN + 10, y + 18, CONTENT_W - 20, 8, "#334155", { lineH: 10 });
      y += 43;
    });

    pages.push(p);
  }

  // Render header/footer chrome now that we know total page count
  const totalPages = pages.length;
  const chapterHeaders = [
    "Cover",
    "Ch 1: Screen Map",
    "Ch 2: Top Icons & Actions",
    "Ch 3: 6 Navbar Presets",
    "Ch 4: Corporate Footer",
    "Ch 5: Elements & Media",
    "Ch 6: Move & Bg Lock",
    "Ch 7: Object Glass & 3D Glass",
    "Ch 8: Layers & Animations",
    "Ch 9: Triple Auto-Sync",
  ];
  pages.forEach((p, idx) => p.chrome(chapterHeaders[idx] || "", totalPages));
  return pages;
}

function serializePdf(pages) {
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  // Reserve IDs: 1 = Catalog, 2 = Pages, 3 = F1 (Helvetica), 4 = F2 (Helvetica-Bold), 5 = F3 (Courier)
  addObj(""); // 1
  addObj(""); // 2
  addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"); // 3
  addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"); // 4
  addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>"); // 5

  const pageIds = [];
  for (const p of pages) {
    const rawStream = Buffer.from(p.ops.join("\n"), "latin1");
    const compressed = zlib.deflateSync(rawStream);
    const contentId = addObj(
      Buffer.concat([
        Buffer.from(`<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`, "latin1"),
        compressed,
        Buffer.from("\nendstream", "latin1"),
      ])
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const chunks = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary")];
  const offsets = [0];
  let cursor = chunks[0].length;

  objects.forEach((obj, idx) => {
    offsets.push(cursor);
    const head = Buffer.from(`${idx + 1} 0 obj\n`, "latin1");
    const body = Buffer.isBuffer(obj) ? obj : Buffer.from(String(obj), "latin1");
    const tail = Buffer.from("\nendobj\n", "latin1");
    chunks.push(head, body, tail);
    cursor += head.length + body.length + tail.length;
  });

  const xrefPos = cursor;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );
  chunks.push(Buffer.from(xrefLines.join(""), "latin1"));
  return Buffer.concat(chunks);
}

const pages = buildManualPages();
const pdfBuffer = serializePdf(pages);

for (const outPath of [OUT_PUBLIC, OUT_DOCS]) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, pdfBuffer);
  console.log(`[manual] Generated ${outPath} (${pages.length} pages, ${pdfBuffer.length} bytes)`);
}

try {
  fs.mkdirSync(path.dirname(OUT_DOWNLOAD), { recursive: true });
  fs.writeFileSync(OUT_DOWNLOAD, pdfBuffer);
  console.log(`[manual] Copied convenience PDF to ${OUT_DOWNLOAD}`);
} catch (err) {
  console.warn(`[manual] Skipped copy to ${OUT_DOWNLOAD}: ${err instanceof Error ? err.message : String(err)}`);
}
