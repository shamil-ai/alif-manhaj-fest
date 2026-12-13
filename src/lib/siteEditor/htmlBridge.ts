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
  locked: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  imgSrc?: string;
  imgAlt?: string;
  bgImageUrl?: string;
  href?: string;
  target?: string;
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

export interface HtmlLayerNode {
  eid: string;
  tagName: string;
  label: string;
  semanticGroup: string;
  previewText: string;
  depth: number;
  isImage: boolean;
  isProtected: boolean;
  locked: boolean;
  hidden: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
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

const SKIP_WALK_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG"]);
const PROTECTED_IDS = new Set([
  "scene-backdrop",
  "scene-canvas",
  "portrait-bg",
  "scroll-container",
  "gallery-overlay",
  "site-footer",
]);
const PROTECTED_TAGS = new Set(["BODY", "MAIN", "HEADER"]);

function isProtectedElement(el: Element): boolean {
  const tag = el.tagName.toUpperCase();
  if (PROTECTED_TAGS.has(tag)) return true;
  if (el.id && PROTECTED_IDS.has(el.id)) return true;
  if (el.classList.contains("plain-top-header")) return true;
  return false;
}

function collectEditableWalkElements(doc: Document): Element[] {
  const out: Element[] = [];
  if (!doc.body) return out;

  const visit = (node: Element) => {
    const tag = node.tagName.toUpperCase();
    if (SKIP_WALK_TAGS.has(tag)) return;
    out.push(node);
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
  // while preserving scripts, stylesheets, canvas, and portrait sky layers.
  doc.querySelectorAll("[data-alif-editor-base], [data-alif-editor-ui]").forEach((n) => n.remove());
  doc.querySelectorAll("[data-alif-eid], [data-alif-selected], [data-alif-hover], [contenteditable]").forEach((el) => {
    el.removeAttribute("data-alif-eid");
    el.removeAttribute("data-alif-selected");
    el.removeAttribute("data-alif-hover");
    el.removeAttribute("contenteditable");
  });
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

export function buildElementLabel(el: Element): string {
  const tag = el.tagName.toLowerCase();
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
  const id = el.id ? `#${el.id}` : "";
  const firstClass = Array.from(el.classList).find((c) => !c.startsWith("alif-editor"));
  const cls = firstClass ? `.${firstClass}` : "";
  return `${tag}${id || cls}`;
}

function resolveSemanticGroup(el: Element): string {
  if (el.closest("header.plain-top-header, header.site-nav")) return "Navbar";
  if (el.closest("#home, .stage-hero")) return "Hero Stage";
  if (el.closest("#about")) return "About Stage";
  if (el.closest("#programs")) return "Programs Stage";
  if (el.closest("#results")) return "Results Stage";
  if (el.closest("#contact, #site-footer, footer")) return "Footer Stage";
  return "Page Content";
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
  const isImage = tagName === "IMG";
  const hasOnlyBr =
    el.children.length === 0 ||
    Array.from(el.children).every((c) => c.tagName === "BR");
  const text = readEditableTextWithNewlines(el);
  const isTextEditable =
    !isImage &&
    tagName !== "INPUT" &&
    tagName !== "SELECT" &&
    tagName !== "CANVAS" &&
    (hasOnlyBr || Boolean(text));
  const siblings = getReorderableSiblings(el);
  const sibIdx = siblings.indexOf(el);
  const protectedEl = isProtectedElement(el);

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
    locked: el.getAttribute("data-alif-locked") === "true",
    canMoveUp: !protectedEl && sibIdx > 0,
    canMoveDown: !protectedEl && sibIdx >= 0 && sibIdx < siblings.length - 1,
    imgSrc: isImage ? el.getAttribute("src") || (el as HTMLImageElement).src || "" : undefined,
    imgAlt: isImage ? el.getAttribute("alt") || "" : undefined,
    bgImageUrl: bgUrlMatch ? bgUrlMatch[1] : undefined,
    href: tagName === "A" ? el.getAttribute("href") || "" : undefined,
    target: tagName === "A" ? el.getAttribute("target") || "" : undefined,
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
      `;
      doc.head.appendChild(style);
    }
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
    if (el.id === "scene-backdrop" || el.id === "scene-canvas" || el.id === "portrait-bg") {
      return;
    }

    let depth = 0;
    let cur: Element | null = el.parentElement;
    while (cur && cur.tagName.toUpperCase() !== "BODY") {
      depth += 1;
      cur = cur.parentElement;
    }

    const rawText = readEditableTextWithNewlines(el);
    const previewText =
      tagName === "IMG"
        ? el.getAttribute("alt") || el.getAttribute("src") || "Image"
        : rawText.slice(0, 46);
    const siblings = getReorderableSiblings(el);
    const sibIdx = siblings.indexOf(el);
    const protectedEl = isProtectedElement(el);

    nodes.push({
      eid: `e${idx}`,
      tagName,
      label: buildElementLabel(el),
      semanticGroup: resolveSemanticGroup(el),
      previewText,
      depth: Math.min(depth, 6),
      isImage: tagName === "IMG",
      isProtected: protectedEl,
      locked: el.getAttribute("data-alif-locked") === "true",
      hidden: el.hasAttribute("hidden") || (el as HTMLElement).style?.display === "none",
      canMoveUp: !protectedEl && sibIdx > 0,
      canMoveDown: !protectedEl && sibIdx >= 0 && sibIdx < siblings.length - 1,
    });
  });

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
  const elements = collectEditableWalkElements(doc);
  const idx = eid.startsWith("e") ? Number(eid.slice(1)) : -1;
  const target = idx >= 0 && idx < elements.length ? elements[idx] : null;

  if (!target && mutation.type !== "insert-element") {
    return { html: cleanHtml, structural: false };
  }

  let structural = false;
  let nextEid: string | undefined = eid;

  switch (mutation.type) {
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
        applyStyleToDomElement(target as HTMLElement, mutation.style);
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
          if (mutation.hidden) {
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
      if (target && target.parentElement && !isProtectedElement(target)) {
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
        target.getAttribute("data-alif-locked") !== "true"
      ) {
        target.remove();
        structural = true;
        nextEid = undefined;
      }
      break;
    }
    case "insert-element": {
      const container =
        target && target.tagName.toUpperCase() !== "IMG" && target.tagName.toUpperCase() !== "INPUT"
          ? target.tagName.toUpperCase() === "A" ||
            target.tagName.toUpperCase() === "BUTTON" ||
            target.tagName.toUpperCase() === "SPAN" ||
            target.tagName.toUpperCase() === "P" ||
            /^H[1-6]$/.test(target.tagName.toUpperCase())
            ? target.parentElement || doc.body
            : target
          : doc.querySelector(".stage-content, .fest-glass-section, main") || doc.body;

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
