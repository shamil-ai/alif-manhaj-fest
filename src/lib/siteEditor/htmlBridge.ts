export interface HtmlElementStyleState {
  color?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  fontStyle?: string;
  textDecoration?: string;
  textTransform?: string;
  textAlign?: string;
  letterSpacing?: string;
  lineHeight?: string;
  wordSpacing?: string;
  borderRadius?: string;
  borderWidth?: string;
  borderStyle?: string;
  borderColor?: string;
  padding?: string;
  margin?: string;
  width?: string;
  height?: string;
  opacity?: string;
  boxShadow?: string;
  textShadow?: string;
  webkitTextStroke?: string;
  webkitBackgroundClip?: string;
  webkitTextFillColor?: string;
  filter?: string;
  backdropFilter?: string;
  mixBlendMode?: string;
  transform?: string;
  objectFit?: string;
  objectPosition?: string;
  display?: string;
  zIndex?: string;
  position?: string;
}

export interface SelectedHtmlElementInfo {
  eid: string;
  tagName: string;
  idAttr: string;
  className: string;
  label: string;
  text: string;
  hasElementChildren: boolean;
  isTextEditable: boolean;
  isImage: boolean;
  isProtected: boolean;
  isPositionLocked: boolean;
  artboard: "navbar" | "main" | "footer";
  locked: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  imgSrc?: string;
  imgAlt?: string;
  bgImageUrl?: string;
  href?: string;
  target?: string;
  lrRaw?: string;
  animRaw?: string;
  keyframesRaw?: string;
  pathRaw?: string;
  fxRaw?: string;
  formatBadge?: string;
  inlineStyle: HtmlElementStyleState;
  computedStyle: Required<
    Pick<
      HtmlElementStyleState,
      | "color"
      | "backgroundColor"
      | "fontFamily"
      | "fontSize"
      | "fontWeight"
      | "fontStyle"
      | "textDecoration"
      | "textTransform"
      | "textAlign"
      | "letterSpacing"
      | "lineHeight"
      | "borderRadius"
      | "padding"
      | "opacity"
      | "mixBlendMode"
    >
  >;
}

export type HtmlVisualLayerType =
  | "bg"
  | "sky"
  | "image"
  | "adj"
  | "card"
  | "text"
  | "other";

export interface HtmlLayerNode {
  eid: string;
  tagName: string;
  label: string;
  semanticGroup: string;
  previewText: string;
  depth: number;
  isImage: boolean;
  isProtected: boolean;
  isPositionLocked: boolean;
  artboard: "navbar" | "main" | "footer";
  locked: boolean;
  hidden: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  layerType: HtmlVisualLayerType;
  formatBadge: string;
  thumbSrc?: string;
  swatchColor?: string;
  hasLightroom: boolean;
}

export type HtmlInsertPreset =
  | "heading"
  | "subheading"
  | "body"
  | "caption"
  | "text"
  | "button"
  | "image"
  | "card"
  | "badge"
  | "divider"
  | "countdown";

export type HtmlElementMutation =
  | { type: "set-text"; text: string }
  | { type: "set-image"; src: string; alt?: string }
  | { type: "set-style"; style: Partial<HtmlElementStyleState> }
  | {
      type: "set-attr";
      href?: string;
      target?: string;
      alt?: string;
      hidden?: boolean;
      locked?: boolean;
    }
  | { type: "set-lr"; lrRaw: string }
  | { type: "set-anim"; animRaw: string; cssClass?: string }
  | { type: "set-keyframes"; keyframesRaw: string }
  | { type: "set-path"; pathRaw: string }
  | { type: "set-fx"; fxRaw: string }
  | { type: "add-adj-layer"; lrRaw?: string; scope?: "page" | "layer" }
  | { type: "move-order"; targetEid: string; position: "before" | "after" }
  | { type: "move-sibling"; direction: "up" | "down" }
  | { type: "duplicate" }
  | { type: "delete" }
  | {
      type: "insert-element";
      preset: HtmlInsertPreset;
      src?: string;
      text?: string;
    };

export interface HtmlNavLinkItem {
  label: string;
  href: string;
}

export interface HtmlNavbarModel {
  brandText: string;
  brandHref: string;
  links: HtmlNavLinkItem[];
}

export interface HtmlFooterModel {
  orgName: string;
  address: string;
  phone: string;
  email: string;
  description: string;
  copyright: string;
  links: HtmlNavLinkItem[];
}

export interface HtmlPageMetaModel {
  title: string;
  description: string;
  bodyBg: string;
}

const SKIP_WALK_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
const PROTECTED_IDS = new Set([
  "scene-backdrop",
  "scene-canvas",
  "portrait-bg",
  "scroll-container",
  "main-artboard",
  "gallery-overlay",
  "site-footer",
]);
const PROTECTED_TAGS = new Set(["BODY", "MAIN", "HEADER"]);

export function isFixedChromeRoot(el: Element | null | undefined): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === "HEADER" || tag === "NAV" || tag === "FOOTER") return true;
  if (el.id === "contact" || el.id === "site-footer") return true;
  if (el.classList?.contains("site-nav") || el.classList?.contains("plain-top-header")) return true;
  return false;
}

export function isFixedChromeElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  if (isFixedChromeRoot(el)) return true;
  if (el.hasAttribute("data-alif-dyn-footer")) return true;
  return Boolean(
    el.closest(
      "header, nav, footer, .site-nav, .plain-top-header, #contact, #site-footer, [data-alif-dyn-footer]"
    )
  );
}

export function resolveArtboardId(el: Element | null | undefined): "navbar" | "main" | "footer" {
  if (!el) return "main";
  if (
    el.tagName.toUpperCase() === "HEADER" ||
    el.tagName.toUpperCase() === "NAV" ||
    el.classList?.contains("site-nav") ||
    el.classList?.contains("plain-top-header") ||
    el.closest("header, nav, .site-nav, .plain-top-header")
  ) {
    return "navbar";
  }
  if (
    el.tagName.toUpperCase() === "FOOTER" ||
    el.id === "contact" ||
    el.id === "site-footer" ||
    el.hasAttribute("data-alif-dyn-footer") ||
    el.closest("footer, #contact, #site-footer, [data-alif-dyn-footer]")
  ) {
    return "footer";
  }
  return "main";
}

/**
 * Clears any accidental inline position/transform offsets on Navbar or Footer roots
 * so they remain cleanly anchored at the top and bottom of the page.
 */
export function sanitizeFixedChromePositions(doc: Document): void {
  doc
    .querySelectorAll("header.site-nav, header.plain-top-header, header, footer, #contact, #site-footer")
    .forEach((el) => {
      const htmlEl = el as HTMLElement;
      if (!htmlEl.style) return;
      if (htmlEl.style.transform) htmlEl.style.removeProperty("transform");
      if (htmlEl.style.top) htmlEl.style.removeProperty("top");
      if (htmlEl.style.left) htmlEl.style.removeProperty("left");
      if (htmlEl.style.right) htmlEl.style.removeProperty("right");
      if (htmlEl.style.bottom) htmlEl.style.removeProperty("bottom");
      if (htmlEl.style.position && htmlEl.style.position !== "sticky") {
        htmlEl.style.removeProperty("position");
      }
    });
}

function isProtectedElement(el: Element): boolean {
  const tag = el.tagName.toUpperCase();
  if (PROTECTED_TAGS.has(tag)) return true;
  if (el.id && PROTECTED_IDS.has(el.id)) return true;
  if (el.classList.contains("plain-top-header") || el.classList.contains("site-nav")) return true;
  if (isFixedChromeRoot(el)) return true;
  return false;
}

function collectEditableWalkElements(doc: Document): Element[] {
  const out: Element[] = [];
  if (!doc.body) return out;

  const visit = (node: Element) => {
    const tag = node.tagName.toUpperCase();
    if (SKIP_WALK_TAGS.has(tag)) return;
    if (node.hasAttribute("data-alif-editor-ui") || node.hasAttribute("data-alif-lr-svg")) return;
    out.push(node);
    if (tag === "SVG") return; // treat inline <svg> as a single visual leaf
    for (let i = 0; i < node.children.length; i++) {
      visit(node.children[i]);
    }
  };

  for (let i = 0; i < doc.body.children.length; i++) {
    visit(doc.body.children[i]);
  }
  return out;
}

function parseCleanHtml(cleanHtml: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(cleanHtml, "text/html");
}

function serializeHtmlDocument(doc: Document): string {
  // Strip all temporary editor attributes & overlays before serialization,
  // while preserving scripts, stylesheets, canvas, portrait sky layers, and data-alif-lr.
  // Restore any temporary editor animation wrappers & strip runtime preview style nodes
  doc.querySelectorAll("[data-alif-anim-orig-html]").forEach((el) => {
    const origHtml = el.getAttribute("data-alif-anim-orig-html");
    if (origHtml !== null) el.innerHTML = origHtml;
    el.removeAttribute("data-alif-anim-orig-html");
  });
  doc.querySelectorAll("[data-alif-path-orig-html]").forEach((el) => {
    const origHtml = el.getAttribute("data-alif-path-orig-html");
    if (origHtml !== null) el.innerHTML = origHtml;
    el.removeAttribute("data-alif-path-orig-html");
  });
  doc
    .querySelectorAll(
      "[data-alif-editor-base], [data-alif-editor-ui], [data-alif-lr-svg], [data-alif-fx-canvas], #alif-anim-styles"
    )
    .forEach((n) => n.remove());
  sanitizeFixedChromePositions(doc);
  doc
    .querySelectorAll(
      "[data-alif-eid], [data-alif-selected], [data-alif-hover], [data-alif-lr-fid], [data-alif-anim-bound], [data-alif-fx-bound], [data-alif-artboard-frame], [contenteditable]"
    )
    .forEach((el) => {
      el.removeAttribute("data-alif-eid");
      el.removeAttribute("data-alif-selected");
      el.removeAttribute("data-alif-hover");
      el.removeAttribute("data-alif-lr-fid");
      el.removeAttribute("data-alif-anim-bound");
      el.removeAttribute("data-alif-fx-bound");
      el.removeAttribute("data-alif-artboard-frame");
      el.removeAttribute("contenteditable");
      el.classList?.remove("alif-anim-play", "alif-anim-wait");
    });

  // Auto-link js/animation-runtime.js into <head> whenever any element carries data-alif-anim, data-alif-keyframes, or data-alif-path
  const hasAnim = Boolean(doc.querySelector("[data-alif-anim], [data-alif-keyframes], [data-alif-path]"));
  const existingAnimRuntime = doc.querySelector('script[src*="animation-runtime.js"]');
  if (hasAnim && !existingAnimRuntime && doc.head) {
    const s = doc.createElement("script");
    s.setAttribute("src", "js/animation-runtime.js");
    s.setAttribute("defer", "");
    doc.head.appendChild(s);
  } else if (!hasAnim && existingAnimRuntime) {
    existingAnimRuntime.remove();
  }

  // Auto-link js/webgl-effects-runtime.js whenever any element carries data-alif-fx
  const hasFx = Boolean(doc.querySelector("[data-alif-fx]"));
  const existingFxRuntime = doc.querySelector('script[src*="webgl-effects-runtime.js"]');
  if (hasFx && !existingFxRuntime && doc.head) {
    const s = doc.createElement("script");
    s.setAttribute("src", "js/webgl-effects-runtime.js");
    s.setAttribute("defer", "");
    doc.head.appendChild(s);
  } else if (!hasFx && existingFxRuntime) {
    existingFxRuntime.remove();
  }

  // Auto-link js/lightroom-runtime.js whenever any element carries data-alif-lr
  const hasLr = Boolean(
    doc.querySelector("[data-alif-lr], [data-alif-lr-birds], [data-alif-lr-clouds], .alif-adj-layer")
  );
  const existingRuntime = doc.querySelector('script[src*="lightroom-runtime.js"]');
  if (hasLr && !existingRuntime && doc.body) {
    const s = doc.createElement("script");
    s.setAttribute("src", "js/lightroom-runtime.js");
    s.setAttribute("defer", "");
    doc.body.appendChild(s);
  } else if (!hasLr && existingRuntime) {
    existingRuntime.remove();
  }

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

export function cssColorToHex(color: string | undefined | null): string {
  if (!color) return "#ffffff";
  const c = color.trim();
  if (c.startsWith("#")) {
    if (c.length === 4) {
      return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
    }
    return c.slice(0, 7).toLowerCase();
  }
  const match = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(c);
  if (!match) return "#ffffff";
  if (match[4] !== undefined && Number(match[4]) === 0) return "transparent";
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`;
}

export function readEditableTextWithNewlines(el: Element): string {
  if (el.children.length === 0) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }
  const hasOnlyBr = Array.from(el.children).every((c) => c.tagName === "BR");
  if (hasOnlyBr) {
    const clone = el.cloneNode(true) as Element;
    clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    return (clone.textContent || "")
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
      .trim();
  }
  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

export function writeEditableTextWithNewlines(el: Element, text: string): void {
  const hasOnlyBr =
    el.children.length > 0 && Array.from(el.children).every((c) => c.tagName === "BR");
  if (el.children.length === 0 || hasOnlyBr) {
    if (text.includes("\n")) {
      el.innerHTML = "";
      const lines = text.split("\n");
      lines.forEach((line, idx) => {
        if (idx > 0) el.appendChild(el.ownerDocument.createElement("br"));
        el.appendChild(el.ownerDocument.createTextNode(line));
      });
    } else {
      el.textContent = text;
    }
    return;
  }
  const childSuffix = Array.from(el.children)
    .map((c) => (c.textContent || "").trim())
    .filter(Boolean)
    .join(" ");
  let cleanText = text;
  if (childSuffix && cleanText.trimEnd().endsWith(childSuffix)) {
    cleanText = cleanText.trimEnd().slice(0, -childSuffix.length).trimEnd();
  }
  for (let i = 0; i < el.childNodes.length; i++) {
    const node = el.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim()) {
      node.textContent = cleanText + " ";
      return;
    }
  }
  const firstTextChild = el.querySelector("span, strong, b, em, i");
  if (firstTextChild && firstTextChild.children.length === 0) {
    firstTextChild.textContent = text;
  } else {
    el.textContent = text;
  }
}

function inferFormatBadgeFromUrl(url: string | undefined | null, fallback = "IMG"): string {
  if (!url) return fallback;
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  if (clean.endsWith(".webp")) return "WEBP";
  if (clean.endsWith(".png")) return "PNG";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "JPG";
  if (clean.endsWith(".svg")) return "SVG";
  if (clean.endsWith(".gif")) return "GIF";
  if (clean.endsWith(".avif")) return "AVIF";
  if (url.startsWith("data:image/png")) return "PNG";
  if (url.startsWith("data:image/webp")) return "WEBP";
  if (url.startsWith("data:image/jpeg")) return "JPG";
  if (url.startsWith("data:image/svg")) return "SVG";
  return fallback;
}

export function buildElementLabel(el: Element): string {
  const tag = el.tagName.toLowerCase();
  if (el.id === "scene-canvas") return "3D Scroll Canvas";
  if (el.id === "portrait-bg") {
    const src = el.getAttribute("data-alif-custom-src") || el.getAttribute("src") || "assets/scroll_background_1620_mobile_nobirds.webp";
    return `Background Scene • ${inferFormatBadgeFromUrl(src, "WEBP")}`;
  }
  if (el.id === "birds-canvas") return "Birds Animation • CANVAS";
  if (el.id === "clouds-canvas") return "Clouds Animation • CANVAS";
  if (el.classList.contains("alif-adj-layer")) return "Adjustment Layer • LR";
  if (el.classList.contains("plain-top-header") || el.classList.contains("site-nav")) {
    return "Navbar";
  }
  if (el.classList.contains("plain-top-brand")) return "Brand Title";
  if (el.classList.contains("plain-top-link")) return `Nav: ${(el.textContent || "").trim() || "Link"}`;
  if (el.id === "home") return "Hero Stage";
  if (el.id === "about") return "About Stage";
  if (el.id === "programs") return "Programs Stage";
  if (el.id === "results") return "Results Stage";
  if (el.id === "contact" || el.id === "site-footer" || el.classList.contains("site-footer-wrap")) {
    return "Footer Stage";
  }
  if (el.classList.contains("countdown-box")) return "Countdown Box";
  if (el.classList.contains("countdown-grid")) return "Countdown Grid";
  if (el.classList.contains("contact-glass-card") || el.classList.contains("site-footer-card")) {
    return "Footer Card";
  }
  if (el.classList.contains("plain-cta")) return `Button: ${(el.textContent || "").trim().slice(0, 18) || "CTA"}`;
  if (tag === "img") {
    const alt = (el.getAttribute("alt") || "").trim();
    const src = el.getAttribute("src") || "";
    const fname = src.split("/").pop()?.split("?")[0] || "Image";
    return alt || fname;
  }
  if (tag === "svg") return "Vector Icon • SVG";
  const id = el.id ? `#${el.id}` : "";
  const firstClass = Array.from(el.classList).find((c) => !c.startsWith("alif-editor"));
  const cls = firstClass ? `.${firstClass}` : "";
  return `${tag}${id || cls}`;
}

function resolveSemanticGroup(el: Element): string {
  const ab = resolveArtboardId(el);
  if (ab === "navbar") return "Artboard 1: Navbar";
  if (ab === "footer") return "Artboard 3: Footer";
  return "Artboard 2: Main Page";
}

function getReorderableSiblings(el: Element): Element[] {
  if (!el.parentElement) return [];
  return Array.from(el.parentElement.children).filter(
    (c) => !SKIP_WALK_TAGS.has(c.tagName.toUpperCase())
  );
}

export function extractElementInfoFromDom(
  el: Element,
  win: Window
): SelectedHtmlElementInfo {
  const htmlEl = el as HTMLElement;
  const tagName = el.tagName.toUpperCase();
  const computed = win.getComputedStyle(el);
  const bgImg = computed.backgroundImage;
  const bgUrlMatch = bgImg && bgImg !== "none" ? /url\(["']?([^"')]+)["']?\)/.exec(bgImg) : null;
  const isImage = tagName === "IMG" || tagName === "SVG";
  const effectiveImgSrc =
    el.id === "portrait-bg"
      ? el.getAttribute("data-alif-custom-src") ||
        el.getAttribute("src") ||
        "assets/scroll_background_1620_mobile_nobirds.webp"
      : tagName === "IMG"
      ? el.getAttribute("src") || (el as HTMLImageElement).src || ""
      : undefined;
  const formatBadge =
    el.id === "scene-canvas" || el.id === "birds-canvas" || el.id === "clouds-canvas"
      ? "CANVAS"
      : el.classList.contains("alif-adj-layer")
      ? "ADJ"
      : tagName === "SVG"
      ? "SVG"
      : effectiveImgSrc
      ? inferFormatBadgeFromUrl(effectiveImgSrc, "IMG")
      : bgUrlMatch
      ? inferFormatBadgeFromUrl(bgUrlMatch[1], "BG")
      : "EL";
  const hasOnlyBr =
    el.children.length === 0 ||
    Array.from(el.children).every((c) => c.tagName === "BR");
  const text = readEditableTextWithNewlines(el);
  const isTextEditable =
    !isImage &&
    tagName !== "INPUT" &&
    tagName !== "SELECT" &&
    tagName !== "CANVAS" &&
    !el.classList.contains("alif-adj-layer") &&
    (hasOnlyBr || Boolean(text));
  const siblings = getReorderableSiblings(el);
  const sibIdx = siblings.indexOf(el);
  const protectedEl = isProtectedElement(el);
  const posLocked = isFixedChromeElement(el);
  const artboard = resolveArtboardId(el);

  return {
    eid: el.getAttribute("data-alif-eid") || "",
    tagName,
    idAttr: el.id || "",
    className: typeof htmlEl.className === "string" ? htmlEl.className : "",
    label: buildElementLabel(el),
    text,
    hasElementChildren: el.children.length > 0 && !hasOnlyBr,
    isTextEditable,
    isImage,
    isProtected: protectedEl,
    isPositionLocked: posLocked,
    artboard,
    locked: el.getAttribute("data-alif-locked") === "true",
    canMoveUp: !protectedEl && !posLocked && sibIdx > 0,
    canMoveDown: !protectedEl && !posLocked && sibIdx >= 0 && sibIdx < siblings.length - 1,
    imgSrc: effectiveImgSrc,
    imgAlt: tagName === "IMG" ? el.getAttribute("alt") || "" : undefined,
    bgImageUrl: bgUrlMatch ? bgUrlMatch[1] : undefined,
    href: tagName === "A" ? el.getAttribute("href") || "" : undefined,
    target: tagName === "A" ? el.getAttribute("target") || "" : undefined,
    lrRaw: el.getAttribute("data-alif-lr") || "",
    animRaw: el.getAttribute("data-alif-anim") || "",
    keyframesRaw: el.getAttribute("data-alif-keyframes") || "",
    pathRaw: el.getAttribute("data-alif-path") || "",
    fxRaw: el.getAttribute("data-alif-fx") || "",
    formatBadge,
    inlineStyle: {
      color: htmlEl.style?.color || undefined,
      backgroundColor: htmlEl.style?.backgroundColor || undefined,
      backgroundImage: htmlEl.style?.backgroundImage || undefined,
      fontFamily: htmlEl.style?.fontFamily || undefined,
      fontSize: htmlEl.style?.fontSize || undefined,
      fontWeight: htmlEl.style?.fontWeight || undefined,
      fontStyle: htmlEl.style?.fontStyle || undefined,
      textDecoration: htmlEl.style?.textDecoration || undefined,
      textTransform: htmlEl.style?.textTransform || undefined,
      textAlign: htmlEl.style?.textAlign || undefined,
      letterSpacing: htmlEl.style?.letterSpacing || undefined,
      lineHeight: htmlEl.style?.lineHeight || undefined,
      wordSpacing: htmlEl.style?.wordSpacing || undefined,
      borderRadius: htmlEl.style?.borderRadius || undefined,
      borderWidth: htmlEl.style?.borderWidth || undefined,
      borderStyle: htmlEl.style?.borderStyle || undefined,
      borderColor: htmlEl.style?.borderColor || undefined,
      padding: htmlEl.style?.padding || undefined,
      margin: htmlEl.style?.margin || undefined,
      width: htmlEl.style?.width || undefined,
      height: htmlEl.style?.height || undefined,
      opacity: htmlEl.style?.opacity || undefined,
      boxShadow: htmlEl.style?.boxShadow || undefined,
      textShadow: htmlEl.style?.textShadow || undefined,
      webkitTextStroke: htmlEl.style?.webkitTextStroke || undefined,
      webkitBackgroundClip: htmlEl.style?.webkitBackgroundClip || undefined,
      webkitTextFillColor: htmlEl.style?.webkitTextFillColor || undefined,
      filter: htmlEl.style?.filter || undefined,
      backdropFilter: htmlEl.style?.backdropFilter || undefined,
      mixBlendMode: htmlEl.style?.mixBlendMode || undefined,
      transform: htmlEl.style?.transform || undefined,
      objectFit: htmlEl.style?.objectFit || undefined,
      objectPosition: htmlEl.style?.objectPosition || undefined,
      display: htmlEl.style?.display || undefined,
      zIndex: htmlEl.style?.zIndex || undefined,
      position: htmlEl.style?.position || undefined,
    },
    computedStyle: {
      color: cssColorToHex(computed.color),
      backgroundColor: cssColorToHex(computed.backgroundColor),
      fontFamily: computed.fontFamily || "Poppins, sans-serif",
      fontSize: computed.fontSize || "16px",
      fontWeight: computed.fontWeight || "400",
      fontStyle: computed.fontStyle || "normal",
      textDecoration: computed.textDecorationLine || "none",
      textTransform: computed.textTransform || "none",
      textAlign: computed.textAlign || "left",
      letterSpacing: computed.letterSpacing || "0px",
      lineHeight: computed.lineHeight || "1.4",
      borderRadius: computed.borderRadius || "0px",
      padding: computed.padding || "0px",
      opacity: computed.opacity || "1",
      mixBlendMode: computed.mixBlendMode || "normal",
    },
  };
}

export function annotateHtmlForIframePreview(
  cleanHtml: string,
  originUrl: string,
  previewMode = false
): string {
  const doc = parseCleanHtml(cleanHtml);
  sanitizeFixedChromePositions(doc);
  const origin = originUrl.replace(/\/+$/, "");

  if (doc.head) {
    doc.head.querySelectorAll("[data-alif-editor-base], [data-alif-editor-ui]").forEach((n) => n.remove());
    const base = doc.createElement("base");
    base.setAttribute("href", `${origin}/`);
    base.setAttribute("data-alif-editor-base", "1");
    doc.head.insertBefore(base, doc.head.firstChild);

    if (!previewMode) {
      const style = doc.createElement("style");
      style.setAttribute("data-alif-editor-ui", "1");
      style.textContent = `
        [data-alif-hover="true"] {
          outline: 1.5px dashed rgba(56, 189, 248, 0.85) !important;
          outline-offset: 2px !important;
        }
        [data-alif-selected="true"] {
          outline: 2px solid #38BDF8 !important;
          outline-offset: 2px !important;
          box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.18) !important;
        }
        [contenteditable="true"] {
          outline: 2px solid #FACC15 !important;
          outline-offset: 3px !important;
          cursor: text !important;
          min-width: 12px;
        }
        .alif-ab-badge {
          position: absolute;
          left: 8px;
          top: 6px;
          z-index: 9998;
          pointer-events: none;
          font-family: Inter, system-ui, sans-serif;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.04em;
          padding: 2px 7px;
          border-radius: 6px;
          backdrop-filter: blur(6px);
          line-height: 1.3;
          user-select: none;
        }
        .alif-ab-badge--locked {
          background: rgba(15, 23, 42, 0.82);
          color: #FBBF24;
          border: 1px solid rgba(245, 158, 11, 0.45);
        }
        .alif-ab-badge--main {
          background: rgba(15, 23, 42, 0.78);
          color: #38BDF8;
          border: 1px solid rgba(56, 189, 248, 0.45);
        }
        [data-alif-artboard-frame="navbar"],
        [data-alif-artboard-frame="footer"] {
          outline: 1.5px dashed rgba(245, 158, 11, 0.42) !important;
          outline-offset: -2px !important;
        }
        [data-alif-artboard-frame="main"] {
          outline: 1px dashed rgba(56, 189, 248, 0.25) !important;
          outline-offset: -2px !important;
        }
      `;
      doc.head.appendChild(style);
    }
  }

  if (!previewMode && doc.body) {
    const injectBadge = (host: Element | null, text: string, variant: "locked" | "main", frameName: string) => {
      if (!host) return;
      const htmlHost = host as HTMLElement;
      host.setAttribute("data-alif-artboard-frame", frameName);
      if (htmlHost.style && !htmlHost.style.position && frameName !== "navbar") {
        // Only ensure non-static positioning on non-body/non-fixed elements when needed
      }
      const badge = doc.createElement("div");
      badge.setAttribute("data-alif-editor-ui", "1");
      badge.className = `alif-ab-badge alif-ab-badge--${variant}`;
      badge.textContent = text;
      host.insertBefore(badge, host.firstChild);
    };

    const navEl = doc.querySelector("header.site-nav, header.plain-top-header, header, nav");
    const mainEl = doc.querySelector("#main-artboard, main, #scroll-container, .stage-content, .fest-glass-section");
    const footerEl = doc.querySelector("footer, #contact, #site-footer");

    injectBadge(navEl, "Artboard 1 • Navbar (Locked)", "locked", "navbar");
    injectBadge(mainEl, "Artboard 2 • Main Page (Unified)", "main", "main");
    injectBadge(footerEl, "Artboard 3 • Footer (Locked)", "locked", "footer");
  }

  const elements = collectEditableWalkElements(doc);
  elements.forEach((el, idx) => {
    el.setAttribute("data-alif-eid", `e${idx}`);
  });

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

export function readHtmlElementsTree(cleanHtml: string): HtmlLayerNode[] {
  if (!cleanHtml) return [];
  const doc = parseCleanHtml(cleanHtml);
  const elements = collectEditableWalkElements(doc);
  const nodes: HtmlLayerNode[] = [];

  elements.forEach((el, idx) => {
    const tagName = el.tagName.toUpperCase();
    if (tagName === "BR" || tagName === "HR" || tagName === "OPTION") return;
    if (el.id === "scene-backdrop") return;

    let depth = 0;
    let cur: Element | null = el.parentElement;
    while (cur && cur.tagName.toUpperCase() !== "BODY") {
      depth += 1;
      cur = cur.parentElement;
    }

    const htmlEl = el as HTMLElement;
    const rawText = readEditableTextWithNewlines(el);
    const bgImgCss = htmlEl.style?.backgroundImage || "";
    const bgMatch = bgImgCss && bgImgCss !== "none" ? /url\(["']?([^"')]+)["']?\)/.exec(bgImgCss) : null;
    const isPortraitBg = el.id === "portrait-bg";
    const isSceneCanvas = el.id === "scene-canvas";
    const isAdjLayer = el.classList.contains("alif-adj-layer");
    const isSvg = tagName === "SVG";
    const isImg = tagName === "IMG";
    const isCard =
      el.classList.contains("fest-glass-card") ||
      el.classList.contains("fest-glass-section") ||
      el.classList.contains("about-card") ||
      el.classList.contains("program-card") ||
      el.classList.contains("countdown-box") ||
      el.classList.contains("contact-glass-card") ||
      el.classList.contains("site-footer-card") ||
      el.classList.contains("plain-cta") ||
      tagName === "BUTTON";

    const portraitSrc = isPortraitBg
      ? el.getAttribute("data-alif-custom-src") ||
        el.getAttribute("src") ||
        "assets/scroll_background_1620_mobile_nobirds.webp"
      : undefined;
    const thumbSrc =
      portraitSrc ||
      (isImg ? el.getAttribute("src") || undefined : undefined) ||
      (bgMatch ? bgMatch[1] : undefined);

    let layerType: HtmlVisualLayerType = "other";
    let formatBadge = tagName;
    if (isPortraitBg || isSceneCanvas) {
      layerType = "bg";
      formatBadge = isSceneCanvas ? "CANVAS" : inferFormatBadgeFromUrl(portraitSrc, "WEBP");
    } else if (isAdjLayer) {
      layerType = "adj";
      formatBadge = "ADJ";
    } else if (isImg || isSvg || bgMatch) {
      layerType = "image";
      formatBadge = isSvg
        ? "SVG"
        : inferFormatBadgeFromUrl(thumbSrc, bgMatch ? "BG" : "IMG");
    } else if (isCard) {
      layerType = "card";
      formatBadge = tagName === "BUTTON" || el.classList.contains("plain-cta") ? "BTN" : "CARD";
    } else if (/^H[1-6]$/.test(tagName) || tagName === "P" || tagName === "A" || tagName === "SPAN") {
      layerType = "text";
      formatBadge = "TEXT";
    }

    const previewText = isPortraitBg
      ? portraitSrc || "Portrait Scenery"
      : isSceneCanvas
      ? "Animated Scroll Frames"
      : isAdjLayer
      ? el.getAttribute("data-alif-lr")?.includes('"scope":"page"')
        ? "Whole Page Grade"
        : "Scoped Grade"
      : isImg
      ? el.getAttribute("alt") || el.getAttribute("src") || "Image"
      : rawText.slice(0, 46);
    const siblings = getReorderableSiblings(el);
    const sibIdx = siblings.indexOf(el);
    const protectedEl = isProtectedElement(el);
    const posLocked = isFixedChromeElement(el);
    const artboard = resolveArtboardId(el);

    nodes.push({
      eid: `e${idx}`,
      tagName,
      label: buildElementLabel(el),
      semanticGroup: resolveSemanticGroup(el),
      previewText,
      depth: Math.min(depth, 6),
      isImage: isImg || isSvg || Boolean(bgMatch) || isPortraitBg,
      isProtected: protectedEl,
      isPositionLocked: posLocked,
      artboard,
      locked: el.getAttribute("data-alif-locked") === "true",
      hidden:
        isPortraitBg
          ? el.getAttribute("data-alif-hidden") === "true" || htmlEl.style?.display === "none"
          : el.hasAttribute("hidden") || htmlEl.style?.display === "none",
      canMoveUp: !protectedEl && !posLocked && sibIdx > 0,
      canMoveDown: !protectedEl && !posLocked && sibIdx >= 0 && sibIdx < siblings.length - 1,
      layerType,
      formatBadge,
      thumbSrc,
      swatchColor: htmlEl.style?.backgroundColor || undefined,
      hasLightroom: Boolean(el.getAttribute("data-alif-lr")),
    });
  });

  const backdrop = doc.getElementById("scene-backdrop");
  if (backdrop && (cleanHtml.includes("birds-layer.js") || cleanHtml.includes("clouds-layer.js"))) {
    nodes.unshift(
      {
        eid: "sky:birds",
        tagName: "CANVAS",
        label: "Birds Animation",
        semanticGroup: "Artboard 2: Main Page",
        previewText: "Animated Flocks Layer",
        depth: 1,
        isImage: false,
        isProtected: true,
        isPositionLocked: true,
        artboard: "main",
        locked: backdrop.getAttribute("data-alif-lock-birds") === "true",
        hidden: backdrop.getAttribute("data-alif-hide-birds") === "true",
        canMoveUp: false,
        canMoveDown: false,
        layerType: "sky",
        formatBadge: "CANVAS",
        hasLightroom: Boolean(backdrop.getAttribute("data-alif-lr-birds")),
      },
      {
        eid: "sky:clouds",
        tagName: "DIV",
        label: "Clouds Animation",
        semanticGroup: "Artboard 2: Main Page",
        previewText: "Drifting Sky Clouds",
        depth: 1,
        isImage: false,
        isProtected: true,
        isPositionLocked: true,
        artboard: "main",
        locked: backdrop.getAttribute("data-alif-lock-clouds") === "true",
        hidden: backdrop.getAttribute("data-alif-hide-clouds") === "true",
        canMoveUp: false,
        canMoveDown: false,
        layerType: "sky",
        formatBadge: "CANVAS",
        hasLightroom: Boolean(backdrop.getAttribute("data-alif-lr-clouds")),
      }
    );
  }

  return nodes;
}

const STYLE_KEYS: (keyof HtmlElementStyleState)[] = [
  "color",
  "backgroundColor",
  "backgroundImage",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "textDecoration",
  "textTransform",
  "textAlign",
  "letterSpacing",
  "lineHeight",
  "wordSpacing",
  "borderRadius",
  "borderWidth",
  "borderStyle",
  "borderColor",
  "padding",
  "margin",
  "width",
  "height",
  "opacity",
  "boxShadow",
  "textShadow",
  "webkitTextStroke",
  "webkitBackgroundClip",
  "webkitTextFillColor",
  "filter",
  "backdropFilter",
  "mixBlendMode",
  "transform",
  "objectFit",
  "objectPosition",
  "display",
  "zIndex",
  "position",
];

export function applyStyleToDomElement(
  el: HTMLElement,
  style: Partial<HtmlElementStyleState>
): void {
  for (const key of STYLE_KEYS) {
    const val = style[key];
    if (val === undefined) continue;
    const styleObj = el.style as unknown as Record<string, string>;
    if (val === "" || val === "unset") {
      styleObj[key] = "";
    } else {
      styleObj[key] = val;
    }
  }
}

export function applyHtmlMutation(
  cleanHtml: string,
  eid: string,
  mutation: HtmlElementMutation
): { html: string; structural: boolean; nextEid?: string } {
  const doc = parseCleanHtml(cleanHtml);
  if (eid === "sky:birds" || eid === "sky:clouds") {
    const backdrop = doc.getElementById("scene-backdrop");
    if (!backdrop) return { html: cleanHtml, structural: false };
    const isBirds = eid === "sky:birds";
    if (mutation.type === "set-lr") {
      const attr = isBirds ? "data-alif-lr-birds" : "data-alif-lr-clouds";
      if (mutation.lrRaw) backdrop.setAttribute(attr, mutation.lrRaw);
      else backdrop.removeAttribute(attr);
    } else if (mutation.type === "set-attr") {
      if (mutation.hidden !== undefined) {
        const attr = isBirds ? "data-alif-hide-birds" : "data-alif-hide-clouds";
        if (mutation.hidden) backdrop.setAttribute(attr, "true");
        else backdrop.removeAttribute(attr);
      }
      if (mutation.locked !== undefined) {
        const attr = isBirds ? "data-alif-lock-birds" : "data-alif-lock-clouds";
        if (mutation.locked) backdrop.setAttribute(attr, "true");
        else backdrop.removeAttribute(attr);
      }
    }
    return { html: serializeHtmlDocument(doc), structural: false, nextEid: eid };
  }

  const elements = collectEditableWalkElements(doc);
  const idx = eid.startsWith("e") ? Number(eid.slice(1)) : -1;
  const target = idx >= 0 && idx < elements.length ? elements[idx] : null;

  if (!target && mutation.type !== "insert-element" && mutation.type !== "add-adj-layer") {
    return { html: cleanHtml, structural: false };
  }

  let structural = false;
  let nextEid: string | undefined = eid;

  switch (mutation.type) {
    case "set-lr": {
      if (target) {
        if (mutation.lrRaw) target.setAttribute("data-alif-lr", mutation.lrRaw);
        else target.removeAttribute("data-alif-lr");
      }
      break;
    }
    case "set-anim": {
      if (target) {
        const htmlTarget = target as HTMLElement;
        const kept = Array.from(target.classList).filter(
          (c) => !c.startsWith("alif-anim") && !c.startsWith("alif-trig--")
        );
        if (mutation.animRaw) {
          target.setAttribute("data-alif-anim", mutation.animRaw);
          try {
            const parsed = JSON.parse(mutation.animRaw);
            kept.push("alif-anim", `alif-anim--${parsed.id}`, `alif-trig--${parsed.trigger || "load"}`);
            htmlTarget.style.setProperty("--alif-dur", `${parsed.duration ?? 0.75}s`);
            htmlTarget.style.setProperty("--alif-delay", `${parsed.delay ?? 0}s`);
            const easeMap: Record<string, string> = {
              "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
              elastic: "cubic-bezier(0.34, 1.56, 0.64, 1)",
              bounce: "cubic-bezier(0.25, 1.85, 0.5, 0.92)",
              linear: "linear",
              bezier: "cubic-bezier(0.65, 0, 0.35, 1)",
            };
            htmlTarget.style.setProperty(
              "--alif-ease",
              easeMap[parsed.easing] || "cubic-bezier(0.22, 1, 0.36, 1)"
            );
          } catch {
            // Keep basic attribute
          }
          target.className = kept.join(" ");
        } else {
          target.removeAttribute("data-alif-anim");
          target.className = kept.join(" ");
          htmlTarget.style.removeProperty("--alif-dur");
          htmlTarget.style.removeProperty("--alif-delay");
          htmlTarget.style.removeProperty("--alif-ease");
        }
      }
      break;
    }
    case "set-keyframes": {
      if (target) {
        if (mutation.keyframesRaw) target.setAttribute("data-alif-keyframes", mutation.keyframesRaw);
        else target.removeAttribute("data-alif-keyframes");
      }
      break;
    }
    case "set-path": {
      if (target) {
        if (mutation.pathRaw) target.setAttribute("data-alif-path", mutation.pathRaw);
        else target.removeAttribute("data-alif-path");
      }
      break;
    }
    case "set-fx": {
      if (target) {
        if (mutation.fxRaw) target.setAttribute("data-alif-fx", mutation.fxRaw);
        else target.removeAttribute("data-alif-fx");
      }
      break;
    }
    case "add-adj-layer": {
      const scope = mutation.scope ?? "page";
      const backdrop = doc.getElementById("scene-backdrop");
      const adj = doc.createElement("div");
      adj.className = "alif-adj-layer";
      adj.setAttribute("data-alif-lr", mutation.lrRaw || JSON.stringify({ scope }));
      adj.style.cssText =
        scope === "page"
          ? "position:fixed;inset:0;pointer-events:none;z-index:15;"
          : "position:absolute;inset:0;pointer-events:none;z-index:5;";
      const host =
        scope === "page"
          ? doc.body
          : target && target.tagName.toUpperCase() !== "IMG"
          ? target
          : backdrop || doc.body;
      host.appendChild(adj);
      structural = true;
      const refreshed = collectEditableWalkElements(doc);
      const adjIdx = refreshed.indexOf(adj);
      if (adjIdx >= 0) nextEid = `e${adjIdx}`;
      break;
    }
    case "move-order": {
      const tIdx = mutation.targetEid.startsWith("e")
        ? Number(mutation.targetEid.slice(1))
        : -1;
      const refEl = tIdx >= 0 && tIdx < elements.length ? elements[tIdx] : null;
      if (
        target &&
        refEl &&
        target !== refEl &&
        !isProtectedElement(target) &&
        !isFixedChromeElement(target) &&
        !isFixedChromeElement(refEl) &&
        target.getAttribute("data-alif-locked") !== "true" &&
        refEl.parentElement
      ) {
        if (!target.contains(refEl)) {
          if (mutation.position === "before") {
            refEl.parentElement.insertBefore(target, refEl);
          } else {
            refEl.parentElement.insertBefore(target, refEl.nextSibling);
          }
          structural = true;
          const refreshed = collectEditableWalkElements(doc);
          const movedIdx = refreshed.indexOf(target);
          if (movedIdx >= 0) nextEid = `e${movedIdx}`;
        }
      }
      break;
    }
    case "set-text": {
      if (target && target.getAttribute("data-alif-locked") !== "true") {
        writeEditableTextWithNewlines(target, mutation.text);
      }
      break;
    }
    case "set-image": {
      if (target && target.getAttribute("data-alif-locked") !== "true") {
        if (target.tagName.toUpperCase() === "IMG") {
          target.setAttribute("src", mutation.src);
          if (target.id === "portrait-bg") {
            target.setAttribute("data-alif-custom-src", mutation.src);
          }
          if (mutation.alt !== undefined) {
            target.setAttribute("alt", mutation.alt);
          }
          target.removeAttribute("hidden");
        } else {
          (target as HTMLElement).style.backgroundImage = `url("${mutation.src.replace(/"/g, '\\"')}")`;
          (target as HTMLElement).style.backgroundSize = "cover";
          (target as HTMLElement).style.backgroundPosition = "center";
        }
      }
      break;
    }
    case "set-style": {
      if (target && target.getAttribute("data-alif-locked") !== "true") {
        if (isFixedChromeElement(target)) {
          const safeStyle: Partial<HtmlElementStyleState> = { ...mutation.style };
          delete safeStyle.transform;
          delete safeStyle.position;
          delete safeStyle.width;
          delete safeStyle.height;
          applyStyleToDomElement(target as HTMLElement, safeStyle);
        } else {
          applyStyleToDomElement(target as HTMLElement, mutation.style);
        }
      }
      break;
    }
    case "set-attr": {
      if (target) {
        if (mutation.locked !== undefined) {
          if (mutation.locked) target.setAttribute("data-alif-locked", "true");
          else target.removeAttribute("data-alif-locked");
        }
        if (mutation.href !== undefined && (target.tagName.toUpperCase() === "A" || target.hasAttribute("href"))) {
          target.setAttribute("href", mutation.href);
        }
        if (mutation.target !== undefined && target.tagName.toUpperCase() === "A") {
          if (mutation.target) target.setAttribute("target", mutation.target);
          else target.removeAttribute("target");
        }
        if (mutation.alt !== undefined && target.tagName.toUpperCase() === "IMG") {
          target.setAttribute("alt", mutation.alt);
        }
        if (mutation.hidden !== undefined) {
          if (target.id === "portrait-bg") {
            if (mutation.hidden) {
              target.setAttribute("data-alif-hidden", "true");
              (target as HTMLElement).style.display = "none";
            } else {
              target.removeAttribute("data-alif-hidden");
              (target as HTMLElement).style.display = "";
            }
          } else if (mutation.hidden) {
            (target as HTMLElement).style.display = "none";
          } else if ((target as HTMLElement).style.display === "none") {
            (target as HTMLElement).style.display = "";
          }
        }
      }
      break;
    }
    case "move-sibling": {
      if (
        target &&
        target.parentElement &&
        !isProtectedElement(target) &&
        !isFixedChromeElement(target) &&
        target.getAttribute("data-alif-locked") !== "true"
      ) {
        const siblings = getReorderableSiblings(target);
        const sIdx = siblings.indexOf(target);
        if (mutation.direction === "up" && sIdx > 0) {
          target.parentElement.insertBefore(target, siblings[sIdx - 1]);
          structural = true;
        } else if (mutation.direction === "down" && sIdx >= 0 && sIdx < siblings.length - 1) {
          target.parentElement.insertBefore(siblings[sIdx + 1], target);
          structural = true;
        }
        if (structural) {
          const refreshed = collectEditableWalkElements(doc);
          const movedIdx = refreshed.indexOf(target);
          if (movedIdx >= 0) nextEid = `e${movedIdx}`;
        }
      }
      break;
    }
    case "duplicate": {
      if (target && target.parentElement && !isProtectedElement(target) && !isFixedChromeRoot(target)) {
        const clone = target.cloneNode(true) as Element;
        if (clone.id) clone.removeAttribute("id");
        clone.removeAttribute("data-alif-locked");
        target.parentElement.insertBefore(clone, target.nextSibling);
        structural = true;
        const refreshed = collectEditableWalkElements(doc);
        const cloneIdx = refreshed.indexOf(clone);
        if (cloneIdx >= 0) nextEid = `e${cloneIdx}`;
      }
      break;
    }
    case "delete": {
      if (
        target &&
        target.parentElement &&
        !isProtectedElement(target) &&
        !isFixedChromeRoot(target) &&
        target.getAttribute("data-alif-locked") !== "true"
      ) {
        target.remove();
        structural = true;
        nextEid = undefined;
      }
      break;
    }
    case "insert-element": {
      const targetInMain = target && !isFixedChromeElement(target);
      const container =
        targetInMain && target.tagName.toUpperCase() !== "IMG" && target.tagName.toUpperCase() !== "INPUT"
          ? target.tagName.toUpperCase() === "A" ||
            target.tagName.toUpperCase() === "BUTTON" ||
            target.tagName.toUpperCase() === "SPAN" ||
            target.tagName.toUpperCase() === "P" ||
            /^H[1-6]$/.test(target.tagName.toUpperCase())
            ? target.parentElement || doc.body
            : target
          : doc.querySelector("#main-artboard, .stage-content, .fest-glass-section, main, #scroll-container") || doc.body;

      let created: HTMLElement;
      if (mutation.preset === "heading") {
        created = doc.createElement("h2");
        created.textContent = mutation.text || "New Heading";
        created.style.fontSize = "28px";
        created.style.fontWeight = "700";
        created.style.marginTop = "12px";
      } else if (mutation.preset === "subheading") {
        created = doc.createElement("h3");
        created.textContent = mutation.text || "New Subheading";
        created.style.fontSize = "20px";
        created.style.fontWeight = "600";
        created.style.marginTop = "10px";
      } else if (mutation.preset === "caption") {
        created = doc.createElement("p");
        created.textContent = mutation.text || "Caption text";
        created.style.fontSize = "12px";
        created.style.opacity = "0.78";
        created.style.marginTop = "6px";
      } else if (mutation.preset === "button") {
        const btn = doc.createElement("a");
        btn.setAttribute("href", "#");
        btn.className = "plain-cta";
        btn.textContent = mutation.text || "Explore More";
        btn.style.display = "inline-flex";
        btn.style.marginTop = "12px";
        created = btn;
      } else if (mutation.preset === "image") {
        const img = doc.createElement("img");
        img.setAttribute("src", mutation.src || "assets/brand/favicon.png");
        img.setAttribute("alt", mutation.text || "Alif 2k26 image");
        img.style.maxWidth = "100%";
        img.style.borderRadius = "14px";
        img.style.marginTop = "12px";
        img.style.display = "block";
        created = img;
      } else if (mutation.preset === "card") {
        const card = doc.createElement("div");
        card.className = "fest-glass-card";
        card.style.padding = "18px";
        card.style.borderRadius = "18px";
        card.style.border = "1px solid rgba(255,255,255,0.2)";
        card.style.backgroundColor = "rgba(255,255,255,0.1)";
        card.style.backdropFilter = "blur(14px)";
        card.style.marginTop = "14px";
        const cardTitle = doc.createElement("h3");
        cardTitle.textContent = mutation.text || "Glass Card Title";
        cardTitle.style.margin = "0 0 6px 0";
        cardTitle.style.fontWeight = "700";
        const cardBody = doc.createElement("p");
        cardBody.textContent = "Tap to customize this card content and style.";
        cardBody.style.margin = "0";
        card.appendChild(cardTitle);
        card.appendChild(cardBody);
        created = card;
      } else if (mutation.preset === "badge") {
        const badge = doc.createElement("span");
        badge.textContent = mutation.text || "ALIF 2K26";
        badge.style.display = "inline-block";
        badge.style.padding = "4px 12px";
        badge.style.borderRadius = "999px";
        badge.style.backgroundColor = "#0038FF";
        badge.style.color = "#FFFFFF";
        badge.style.fontSize = "11px";
        badge.style.fontWeight = "800";
        badge.style.letterSpacing = "0.08em";
        badge.style.marginTop = "10px";
        created = badge;
      } else if (mutation.preset === "divider") {
        const hr = doc.createElement("div");
        hr.style.width = "100%";
        hr.style.height = "1px";
        hr.style.backgroundColor = "rgba(255,255,255,0.22)";
        hr.style.margin = "16px 0";
        created = hr;
      } else if (mutation.preset === "countdown") {
        const box = doc.createElement("div");
        box.className = "countdown-box";
        box.style.display = "inline-flex";
        box.style.flexDirection = "column";
        box.style.alignItems = "center";
        box.style.padding = "12px 18px";
        box.style.borderRadius = "14px";
        box.style.border = "1px solid rgba(255,255,255,0.2)";
        box.style.backgroundColor = "rgba(255,255,255,0.08)";
        box.style.marginTop = "12px";
        const num = doc.createElement("strong");
        num.textContent = "20 Dec";
        num.style.fontSize = "22px";
        const lbl = doc.createElement("span");
        lbl.textContent = mutation.text || "Alif 2k26 Kickoff";
        lbl.style.fontSize = "11px";
        box.appendChild(num);
        box.appendChild(lbl);
        created = box;
      } else {
        created = doc.createElement("p");
        created.textContent = mutation.text || "Tap to edit paragraph text.";
        created.style.marginTop = "10px";
      }

      container.appendChild(created);
      structural = true;
      const refreshed = collectEditableWalkElements(doc);
      const createdIdx = refreshed.indexOf(created);
      if (createdIdx >= 0) nextEid = `e${createdIdx}`;
      break;
    }
  }

  return {
    html: serializeHtmlDocument(doc),
    structural,
    nextEid,
  };
}

export function materializeFooterIntoHtml(
  cleanHtml: string,
  footerOuterHtml: string
): string {
  const doc = parseCleanHtml(cleanHtml);
  const host = doc.getElementById("site-footer");
  if (!host) return cleanHtml;
  const fragDoc = parseCleanHtml(`<body>${footerOuterHtml}</body>`);
  fragDoc.querySelectorAll("[data-alif-eid], [data-alif-selected], [data-alif-hover], [contenteditable]").forEach((el) => {
    el.removeAttribute("data-alif-eid");
    el.removeAttribute("data-alif-selected");
    el.removeAttribute("data-alif-hover");
    el.removeAttribute("contenteditable");
  });
  host.innerHTML = fragDoc.body.innerHTML;
  return serializeHtmlDocument(doc);
}

export function parseHtmlNavbar(cleanHtml: string): HtmlNavbarModel {
  const defaultModel: HtmlNavbarModel = {
    brandText: "Alif 2k26",
    brandHref: "index.html",
    links: [
      { label: "Home", href: "index.html" },
      { label: "Results", href: "results.html" },
      { label: "Programs", href: "programs.html" },
      { label: "Scoreboard", href: "leaderboard.html" },
      { label: "Downloads", href: "downloads.html" },
      { label: "Team", href: "team.html" },
    ],
  };
  if (!cleanHtml) return defaultModel;
  const doc = parseCleanHtml(cleanHtml);
  const header = doc.querySelector("header.plain-top-header, header.site-nav, header");
  if (!header) return defaultModel;
  const brandEl = header.querySelector(".plain-top-brand, a");
  const navLinks = Array.from(header.querySelectorAll("nav a, .plain-top-link"));
  return {
    brandText: (brandEl?.textContent || "").trim() || defaultModel.brandText,
    brandHref: brandEl?.getAttribute("href") || defaultModel.brandHref,
    links:
      navLinks.length > 0
        ? navLinks.map((a) => ({
            label: (a.textContent || "").trim() || "Link",
            href: a.getAttribute("href") || "index.html",
          }))
        : defaultModel.links,
  };
}

export function applyNavbarToHtml(
  cleanHtml: string,
  navbar: HtmlNavbarModel,
  activeHref?: string
): string {
  const doc = parseCleanHtml(cleanHtml);
  let header = doc.querySelector("header.plain-top-header, header.site-nav, header");
  if (!header) {
    header = doc.createElement("header");
    header.className = "plain-top-header print-hidden";
    const inner = doc.createElement("div");
    inner.className = "plain-top-header-inner";
    header.appendChild(inner);
    doc.body.insertBefore(header, doc.body.firstChild);
  }
  const inner = header.querySelector(".plain-top-header-inner") || header;
  let brandEl = inner.querySelector(".plain-top-brand") as HTMLAnchorElement | null;
  if (!brandEl) {
    brandEl = doc.createElement("a");
    brandEl.className = "plain-top-brand";
    inner.insertBefore(brandEl, inner.firstChild);
  }
  brandEl.textContent = navbar.brandText || "Alif 2k26";
  brandEl.setAttribute("href", navbar.brandHref || "index.html");

  let navEl = inner.querySelector("nav");
  if (!navEl) {
    navEl = doc.createElement("nav");
    navEl.className = "plain-top-nav";
    navEl.setAttribute("aria-label", "Primary Navigation");
    inner.appendChild(navEl);
  }
  navEl.innerHTML = "";
  for (const item of navbar.links) {
    const a = doc.createElement("a");
    a.setAttribute("href", item.href || "index.html");
    a.className = "plain-top-link";
    a.textContent = item.label || "Link";
    if (activeHref && item.href === activeHref) {
      a.setAttribute("aria-current", "page");
    }
    navEl.appendChild(a);
  }
  return serializeHtmlDocument(doc);
}

export function parseHtmlFooter(cleanHtml: string): HtmlFooterModel {
  const fallback: HtmlFooterModel = {
    orgName: "Al Manhajul Hidaya",
    address: "Nediyiruppu, Malappuram DT, Kerala, India – 673638",
    phone: "+91 9895580156",
    email: "manhajulhidayacm@gmail.com",
    description:
      "Manhaj Art Fiesta — the annual arts and literary confluence of Al Manhajul Hidaya Da'wa Campus.",
    copyright: "© 2026 Al Manhajul Hidaya. All Rights Reserved.",
    links: [
      { label: "Home", href: "index.html" },
      { label: "Programs", href: "programs.html" },
      { label: "Results", href: "results.html" },
      { label: "Scoreboard", href: "leaderboard.html" },
      { label: "Schedule", href: "schedule.html" },
      { label: "Downloads", href: "downloads.html" },
      { label: "Gallery", href: "gallery.html" },
      { label: "Find Me", href: "candidate-search.html" },
      { label: "Admin Portal", href: "admin.html" },
    ],
  };
  if (!cleanHtml) return fallback;
  const doc = parseCleanHtml(cleanHtml);

  const contactFooter = doc.getElementById("contact");
  if (contactFooter) {
    const heading = (contactFooter.querySelector(".footer-heading")?.textContent || "").trim();
    const cols = Array.from(contactFooter.querySelectorAll(".footer-col"));
    const addrEl = cols[0]?.querySelector(".footer-text");
    const telEl = contactFooter.querySelector('a[href^="tel:"]');
    const mailEl = contactFooter.querySelector('a[href^="mailto:"]');
    const navAnchors = Array.from(contactFooter.querySelectorAll(".footer-nav a"));
    const copyEl = contactFooter.querySelector(".footer-copyright");
    return {
      orgName: heading || fallback.orgName,
      address: (addrEl?.textContent || "").trim() || fallback.address,
      phone: (telEl?.textContent || "").trim() || fallback.phone,
      email: (mailEl?.textContent || "").trim() || fallback.email,
      description: fallback.description,
      copyright: (copyEl?.textContent || "").trim() || fallback.copyright,
      links:
        navAnchors.length > 0
          ? navAnchors.map((a) => ({
              label: (a.textContent || "").trim() || "Link",
              href: a.getAttribute("href") || "index.html",
            }))
          : fallback.links,
    };
  }

  const staticFooter = doc.querySelector("#site-footer footer, footer.site-footer-wrap");
  if (staticFooter) {
    const orgEl = staticFooter.querySelector("[data-footer-org], .footer-org-name");
    const descEl = staticFooter.querySelector("[data-footer-desc], p");
    const addrEl = staticFooter.querySelector("[data-footer-address]");
    const phoneEl = staticFooter.querySelector("[data-footer-phone]");
    const emailEl = staticFooter.querySelector("[data-footer-email]");
    const copyEl = staticFooter.querySelector("[data-footer-copyright]");
    const navAnchors = Array.from(staticFooter.querySelectorAll(".footer-quick-links a, .footer-nav a"));
    return {
      orgName: (orgEl?.textContent || "").trim() || fallback.orgName,
      address: (addrEl?.textContent || "").trim() || fallback.address,
      phone: (phoneEl?.textContent || "").trim() || fallback.phone,
      email: (emailEl?.textContent || "").trim() || fallback.email,
      description: (descEl?.textContent || "").trim() || fallback.description,
      copyright: (copyEl?.textContent || "").trim() || fallback.copyright,
      links:
        navAnchors.length > 0
          ? navAnchors.map((a) => ({
              label: (a.textContent || "").trim() || "Link",
              href: a.getAttribute("href") || "index.html",
            }))
          : fallback.links,
    };
  }

  return fallback;
}

function escapeHtmlText(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildStaticSubpageFooterHtml(footer: HtmlFooterModel): string {
  const quickLinks = footer.links
    .map(
      (l) =>
        `<a href="${escapeHtmlText(l.href)}" class="footer-chip-link">${escapeHtmlText(l.label)}</a>`
    )
    .join("");
  const telHref = `tel:${footer.phone.replace(/\s+/g, "")}`;
  return `
    <footer class="site-footer-wrap print-hidden">
      <div class="site-footer-card fest-glass-footer">
        <div class="footer-rainbow-strip"></div>
        <div class="footer-inner">
          <div class="footer-grid">
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <div style="font-size:19px;font-weight:900;color:#0038FF;letter-spacing:-0.02em;">
                  Alif 2k26 — Manhaj Art Fiesta
                </div>
                <span class="badge-pill" style="background:#FFD100;color:#0038FF;margin-top:4px;">
                  20 – 22 Dec 2026 • Official Edition
                </span>
              </div>
              <p data-footer-desc="1" style="margin:0;font-size:13.5px;line-height:1.65;color:#475569;">
                ${escapeHtmlText(footer.description)}
              </p>
              <div style="border-radius:16px;border:1px solid rgba(0,168,120,0.22);background:rgba(0,168,120,0.08);padding:10px 14px;">
                <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.16em;color:#0D9488;">
                  Organized By
                </div>
                <div data-footer-org="1" class="footer-org-name" style="font-size:13px;font-weight:800;color:#0F172A;margin-top:2px;">
                  ${escapeHtmlText(footer.orgName)}
                </div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="font-size:11.5px;font-weight:900;text-transform:uppercase;letter-spacing:0.16em;color:#0038FF;">
                Explore Platform
              </div>
              <div class="footer-quick-links">
                ${quickLinks}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="font-size:11.5px;font-weight:900;text-transform:uppercase;letter-spacing:0.16em;color:#E6007E;">
                Campus Venue &amp; Connect
              </div>
              <div style="font-size:12.5px;line-height:1.6;color:#334155;font-weight:600;">
                <div data-footer-address="1">${escapeHtmlText(footer.address)}</div>
                <div data-footer-phone="1" style="color:#0F172A;font-weight:800;margin-top:4px;"><a href="${escapeHtmlText(telHref)}">${escapeHtmlText(footer.phone)}</a></div>
                <div data-footer-email="1" style="color:#475569;"><a href="mailto:${escapeHtmlText(footer.email)}">${escapeHtmlText(footer.email)}</a></div>
              </div>
            </div>
          </div>
          <div class="footer-bottom-bar">
            <div data-footer-copyright="1" style="font-size:12px;font-weight:700;color:#475569;">
              ${escapeHtmlText(footer.copyright)}
            </div>
          </div>
        </div>
      </div>
    </footer>
  `;
}

export function applyFooterToHtml(
  cleanHtml: string,
  footer: HtmlFooterModel
): string {
  const doc = parseCleanHtml(cleanHtml);
  const contactFooter = doc.getElementById("contact");

  if (contactFooter) {
    const heading = contactFooter.querySelector(".footer-heading");
    if (heading) heading.textContent = footer.orgName;
    const cols = Array.from(contactFooter.querySelectorAll(".footer-col"));
    const addrEl = cols[0]?.querySelector(".footer-text");
    if (addrEl) addrEl.textContent = footer.address;

    const telEl = contactFooter.querySelector('a[href^="tel:"]');
    if (telEl) {
      telEl.textContent = footer.phone;
      telEl.setAttribute("href", `tel:${footer.phone.replace(/\s+/g, "")}`);
    }
    const mailEl = contactFooter.querySelector('a[href^="mailto:"]');
    if (mailEl) {
      mailEl.textContent = footer.email;
      mailEl.setAttribute("href", `mailto:${footer.email}`);
    }
    const navEl = contactFooter.querySelector(".footer-nav");
    if (navEl) {
      navEl.innerHTML = "";
      for (const link of footer.links) {
        const a = doc.createElement("a");
        a.setAttribute("href", link.href || "index.html");
        a.textContent = link.label || "Link";
        navEl.appendChild(a);
      }
    }
    const copyEl = contactFooter.querySelector(".footer-copyright");
    if (copyEl) copyEl.textContent = footer.copyright;
    return serializeHtmlDocument(doc);
  }

  let host = doc.getElementById("site-footer");
  if (!host) {
    host = doc.createElement("div");
    host.id = "site-footer";
    doc.body.appendChild(host);
  }
  host.innerHTML = buildStaticSubpageFooterHtml(footer);
  return serializeHtmlDocument(doc);
}

export function parseHtmlPageMeta(cleanHtml: string): HtmlPageMetaModel {
  if (!cleanHtml) {
    return { title: "Alif 2k26", description: "", bodyBg: "" };
  }
  const doc = parseCleanHtml(cleanHtml);
  const title = (doc.title || "").trim();
  const desc = doc.querySelector('meta[name="description"]')?.getAttribute("content") || "";
  const bodyBg = doc.body?.style?.backgroundColor || "";
  return { title, description: desc, bodyBg };
}

export function applyPageMetaToHtml(
  cleanHtml: string,
  meta: Partial<HtmlPageMetaModel>
): string {
  const doc = parseCleanHtml(cleanHtml);
  if (meta.title !== undefined) {
    doc.title = meta.title;
  }
  if (meta.description !== undefined && doc.head) {
    let metaEl = doc.head.querySelector('meta[name="description"]');
    if (!metaEl) {
      metaEl = doc.createElement("meta");
      metaEl.setAttribute("name", "description");
      doc.head.appendChild(metaEl);
    }
    metaEl.setAttribute("content", meta.description);
  }
  if (meta.bodyBg !== undefined && doc.body) {
    doc.body.style.backgroundColor = meta.bodyBg;
  }
  return serializeHtmlDocument(doc);
}

export function buildCleanNewHtmlPage(title: string): string {
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${safeTitle} — Alif 2K26</title>
  <link rel="icon" type="image/png" href="assets/brand/favicon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/styles.css" />
  <script defer src="js/layout.js"></script>
</head>
<body class="public-body public-soft-backdrop">
  <header class="plain-top-header print-hidden">
    <div class="plain-top-header-inner">
      <a href="index.html" class="plain-top-brand">Alif 2k26</a>
      <nav class="plain-top-nav" aria-label="Primary Navigation">
        <a href="index.html" class="plain-top-link">Home</a>
        <a href="results.html" class="plain-top-link">Results</a>
        <a href="programs.html" class="plain-top-link">Programs</a>
        <a href="leaderboard.html" class="plain-top-link">Scoreboard</a>
        <a href="downloads.html" class="plain-top-link">Downloads</a>
        <a href="team.html" class="plain-top-link">Team</a>
      </nav>
    </div>
  </header>

  <main class="page-main">
    <div class="fest-container">
      <section class="fest-glass-section">
        <div class="section-header-row">
          <div>
            <div class="section-eyebrow" style="color:#0038FF;">• ALIF 2K26</div>
            <h1 class="section-title">${safeTitle}</h1>
            <p class="section-subtitle">Edit this page directly in the Visual Site Editor.</p>
          </div>
        </div>
      </section>
    </div>
  </main>

  <div id="site-footer"></div>
</body>
</html>
`;
}
