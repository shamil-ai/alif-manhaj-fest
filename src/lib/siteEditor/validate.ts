import { HOME_SECTION_REGISTRY } from "@/components/home/sections/registry";
import { buildDefaultChromeConfig } from "@/lib/siteEditor/chromeDefaults";
import { isBuiltinAssetId } from "@/lib/siteEditor/builtinAssets";
import { DEFAULT_FONT_ID, isAllowedFontId } from "@/lib/siteEditor/fonts";
import type {
  Adjust,
  Artboard,
  ArtboardBackground,
  ArtboardGridConfig,
  BlendMode,
  ChromeBarConfig,
  ChromeItemKind,
  ChromeLayerItem,
  DropCapConfig,
  Effects,
  ElementIconConfig,
  ElementLayout,
  Fx,
  ProStyleConfig,
  Pt,
  ResponsiveBreakpointKey,
  ResponsiveElementOverride,
  ResponsiveSectionOverride,
  SiteDocument,
  SiteElement,
  SiteElementKind,
  SiteSection,
  TypographyConfig,
} from "@/lib/siteEditor/types";

const MAX_SECTIONS = 40;
const MAX_ELEMENTS_PER_ARTBOARD = 300;
const MAX_STRING_LEN = 5000;
const SHORT_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>|<!/;
const COLOR_RE =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;
const SAFE_GRADIENT_RE =
  /^(linear|radial)-gradient\(\s*[a-zA-Z0-9#%.,\s()-]{3,400}\)$/;
const UNSAFE_CSS_RE = /(url\(|expression\(|javascript:|<|>|;|\{|\})/i;
const STORAGE_PATH_RE =
  /^(?:public\/)?[a-zA-Z0-9_-]{1,128}\/(?:[a-zA-Z0-9._-]+\/)*[a-zA-Z0-9._-]+\.(webp|png|jpe?g|avif|gif|svg|woff2?|ttf|otf|mp4|webm|mp3|wav|pdf)(?:\?[^\s"'<>]*)?$/i;
const EDITOR_PATH_RE =
  /^(?:\/[a-zA-Z0-9._\/%-]+\.(webp|png|jpe?g|avif|gif|svg|woff2?|ttf|otf|mp4|webm|mp3|wav|pdf)(?:\?[^\s"'<>]*)?|https:\/\/[^\s"'<>]+|data:image\/(?:webp|png|jpe?g|avif|gif|svg\+xml);base64,[a-zA-Z0-9+\/=]+)$/i;
const SAFE_FONT_URL_RE =
  /^(?:\/(?:uploads\/)?fonts\/[a-zA-Z0-9._\/%-]+\.(woff2?|ttf|otf)|https:\/\/[^\s"'<>]+\.(woff2?|ttf|otf))(?:\?[^\s"'<>]*)?$/i;

const VALID_ELEMENT_KINDS = new Set<SiteElementKind>([
  "text",
  "image",
  "shape",
  "path",
  "draw",
  "sticker",
  "smart",
  "adjustment",
]);

const VALID_SHAPES = new Set([
  "rect",
  "rounded",
  "circle",
  "ellipse",
  "triangle",
  "star",
  "polygon",
  "heart",
  "bubble",
  "line",
]);

const VALID_SHADOWS = new Set([
  "none",
  "soft",
  "medium",
  "strong",
  "hard",
  "glow",
]);
const VALID_WEIGHTS = new Set([
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
]);
const VALID_SMART_TYPES = new Set([
  "cta-button",
  "stat-counter",
  "countdown-unit",
  "live-status",
  "event-date",
  "event-venue",
  "marquee",
  "festival-badge",
  "icon-box",
  "glass-card",
  "carousel",
  "accordion",
  "divider",
  "embed",
  "nav-pointer-tab",
  "nav-search",
  "nav-mobile-toggle",
  "world-map-svg",
  "trust-badge",
]);

const VALID_BLEND_MODES: ReadonlySet<string> = new Set([
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function clampNum(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (!isFiniteNum(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function isValidColor(value: unknown): value is string {
  return typeof value === "string" && COLOR_RE.test(value.trim());
}

export function isValidColorOrGradient(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const v = value.trim();
  if (v === "transparent") return true;
  if (COLOR_RE.test(v)) return true;
  return SAFE_GRADIENT_RE.test(v) && !UNSAFE_CSS_RE.test(v);
}

export function isValidStoragePath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return STORAGE_PATH_RE.test(trimmed) || EDITOR_PATH_RE.test(trimmed);
}

export function sanitizeLink(
  raw: unknown
): { href: string; newTab?: boolean } | undefined {
  if (!isRecord(raw) || typeof raw.href !== "string") return undefined;
  const href = raw.href.trim();
  if (!href || href.length > 1000) return undefined;
  const isInternalPath =
    href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/\\");
  const isHash = href.startsWith("#") && href.length > 1;
  const allowed =
    isInternalPath ||
    isHash ||
    /^https?:\/\//i.test(href) ||
    /^mailto:/i.test(href) ||
    /^tel:/i.test(href);
  if (!allowed) return undefined;
  return {
    href,
    newTab: typeof raw.newTab === "boolean" ? raw.newTab : undefined,
  };
}

function sanitizeHref(raw: unknown): string {
  return sanitizeLink({ href: typeof raw === "string" ? raw : "" })?.href ?? "/";
}

function stripHtmlRisk(text: unknown, maxLen = MAX_STRING_LEN): string {
  if (typeof text !== "string") return "";
  let out = text.slice(0, maxLen);
  while (HTML_TAG_RE.test(out)) {
    out = out.replace(/<\/?[a-zA-Z][^>]*>|<!/g, "");
  }
  return out;
}

function sanitizeCurvePoints(raw: unknown): Pt[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const pts = raw
    .slice(0, 16)
    .filter((p): p is Record<string, unknown> => isRecord(p))
    .map((p) => ({
      x: Math.round(clampNum(p.x, 0, 255, 0)),
      y: Math.round(clampNum(p.y, 0, 255, 0)),
    }))
    .sort((a, b) => a.x - b.x);
  return pts.length >= 2 ? pts : undefined;
}

export function sanitizeAdjust(raw: unknown): Adjust | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Adjust = {};

  if (raw.exposure !== undefined) out.exposure = clampNum(raw.exposure, -100, 100, 0);
  if (raw.brightness !== undefined) out.brightness = clampNum(raw.brightness, -100, 100, 0);
  if (raw.contrast !== undefined) out.contrast = clampNum(raw.contrast, -100, 100, 0);
  if (raw.highlights !== undefined) out.highlights = clampNum(raw.highlights, -100, 100, 0);
  if (raw.shadows !== undefined) out.shadows = clampNum(raw.shadows, -100, 100, 0);
  if (raw.whites !== undefined) out.whites = clampNum(raw.whites, -100, 100, 0);
  if (raw.blacks !== undefined) out.blacks = clampNum(raw.blacks, -100, 100, 0);
  if (raw.hue !== undefined) out.hue = clampNum(raw.hue, -180, 180, 0);
  if (raw.saturation !== undefined) out.saturation = clampNum(raw.saturation, -100, 100, 0);
  if (raw.vibrance !== undefined) out.vibrance = clampNum(raw.vibrance, -100, 100, 0);
  if (raw.temperature !== undefined) out.temperature = clampNum(raw.temperature, -100, 100, 0);
  if (raw.tint !== undefined) out.tint = clampNum(raw.tint, -100, 100, 0);
  if (raw.clarity !== undefined) out.clarity = clampNum(raw.clarity, 0, 100, 0);
  if (raw.sharpen !== undefined) out.sharpen = clampNum(raw.sharpen, 0, 100, 0);

  if (isRecord(raw.curve)) {
    const master = sanitizeCurvePoints(raw.curve.master) ?? [
      { x: 0, y: 0 },
      { x: 255, y: 255 },
    ];
    const r = sanitizeCurvePoints(raw.curve.r);
    const g = sanitizeCurvePoints(raw.curve.g);
    const b = sanitizeCurvePoints(raw.curve.b);
    out.curve = {
      master,
      ...(r ? { r } : {}),
      ...(g ? { g } : {}),
      ...(b ? { b } : {}),
    };
  }

  if (isRecord(raw.blur)) {
    const mode =
      raw.blur.mode === "radial" || raw.blur.mode === "linear"
        ? raw.blur.mode
        : "gaussian";
    const center = isRecord(raw.blur.center)
      ? {
          x: clampNum(raw.blur.center.x, 0, 100, 50),
          y: clampNum(raw.blur.center.y, 0, 100, 50),
        }
      : { x: 50, y: 50 };
    out.blur = {
      mode,
      amount: clampNum(raw.blur.amount, 0, 50, 0),
      focusSize: clampNum(raw.blur.focusSize, 5, 100, 50),
      feather: clampNum(raw.blur.feather, 0, 100, 30),
      invert: Boolean(raw.blur.invert),
      center,
      angle: clampNum(raw.blur.angle, 0, 360, 0),
    };
  }

  if (isRecord(raw.vignette)) {
    out.vignette = {
      amount: clampNum(raw.vignette.amount, 0, 100, 0),
      feather: clampNum(raw.vignette.feather, 0, 100, 50),
      color: isValidColor(raw.vignette.color)
        ? raw.vignette.color.trim()
        : "#000000",
      alpha: clampNum(raw.vignette.alpha, 0, 100, 60),
    };
  }

  if (isRecord(raw.noise)) {
    out.noise = {
      amount: clampNum(raw.noise.amount, 0, 100, 0),
      alpha: clampNum(raw.noise.alpha, 0, 100, 35),
      roughness: clampNum(raw.noise.roughness, 0, 100, 50),
    };
  }

  if (isRecord(raw.stripes)) {
    out.stripes = {
      opacity: clampNum(raw.stripes.opacity, 0, 100, 0),
      repeat: clampNum(raw.stripes.repeat, 2, 100, 12),
      angle: clampNum(raw.stripes.angle, 0, 360, 45),
      color: isValidColor(raw.stripes.color)
        ? raw.stripes.color.trim()
        : "#FFFFFF",
      alpha:
        raw.stripes.alpha !== undefined
          ? clampNum(raw.stripes.alpha, 0, 100, 100)
          : 100,
    };
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Per-kind props whitelist & sanitizer. Drops unknown props, clamps numbers,
 * and regex-checks colors, storage paths, and link schemes.
 */
export function sanitizeElementProps(
  kind: SiteElementKind,
  rawProps: unknown
): Record<string, unknown> {
  const p = isRecord(rawProps) ? rawProps : {};
  const link =
    sanitizeLink(p.link) ??
    (typeof p.href === "string" ? sanitizeLink({ href: p.href }) : undefined);

  if (kind === "text") {
    const isItalic = Boolean(p.italic) || p.fontStyle === "italic";
    const isUppercase = Boolean(p.uppercase) || p.textTransform === "uppercase";
    const out: Record<string, unknown> = {
      text: stripHtmlRisk(p.text ?? "Text", MAX_STRING_LEN),
      fontFamily: isAllowedFontId(p.fontFamily)
        ? String(p.fontFamily).trim()
        : DEFAULT_FONT_ID,
      fontSize: clampNum(p.fontSize, 6, 400, 18),
      fontWeight:
        typeof p.fontWeight === "string" && VALID_WEIGHTS.has(p.fontWeight)
          ? p.fontWeight
          : "700",
      color: isValidColor(p.color) ? p.color.trim() : "#0F172A",
      align:
        p.align === "center" || p.align === "right" || p.align === "justify"
          ? p.align
          : "left",
      verticalAlign:
        p.verticalAlign === "middle" || p.verticalAlign === "bottom"
          ? p.verticalAlign
          : "top",
      lineHeight: clampNum(p.lineHeight, 0.8, 3, 1.3),
      letterSpacing: clampNum(p.letterSpacing, -5, 40, 0),
      italic: isItalic,
      uppercase: isUppercase,
      underline: Boolean(p.underline),
      strikethrough: Boolean(p.strikethrough),
      shadow:
        typeof p.shadow === "string" && VALID_SHADOWS.has(p.shadow)
          ? p.shadow
          : "none",
      tag: p.tag === "h1" || p.tag === "h2" || p.tag === "h3" ? p.tag : "p",
      overflow: p.overflow === "hidden" ? "hidden" : "visible",
      autoHeight: Boolean(p.autoHeight),
    };
    if (
      p.backgroundColor === "transparent" ||
      isValidColor(p.backgroundColor)
    ) {
      out.backgroundColor = String(p.backgroundColor).trim();
    }
    if (isValidColor(p.strokeColor)) {
      out.strokeColor = p.strokeColor.trim();
    }
    if (p.strokeWidth !== undefined) {
      out.strokeWidth = clampNum(p.strokeWidth, 0, 20, 0);
    }
    if (p.padL !== undefined) out.padL = clampNum(p.padL, 0, 200, 0);
    if (p.padR !== undefined) out.padR = clampNum(p.padR, 0, 200, 0);
    if (p.curve !== undefined) out.curve = clampNum(p.curve, -180, 180, 0);
    if (typeof p.textShadowStyle === "string") {
      out.textShadowStyle = p.textShadowStyle.slice(0, 32);
    }
    if (typeof p.textEffectPreset === "string") {
      out.textEffectPreset = p.textEffectPreset.slice(0, 32);
    }
    if (typeof p.listStyle === "string") {
      out.listStyle = p.listStyle.slice(0, 24);
    }
    if (isValidColor(p.listMarkerColor)) {
      out.listMarkerColor = p.listMarkerColor.trim();
    }
    if (typeof p.background === "string" && isValidColor(p.background)) {
      out.background = p.background.trim();
    }
    if (isRecord(p.highlight)) {
      out.highlight = {
        color: isValidColor(p.highlight.color)
          ? p.highlight.color.trim()
          : "#3B82F6",
        opacity:
          p.highlight.opacity !== undefined
            ? clampNum(p.highlight.opacity, 0.05, 1, 1)
            : 1,
        padL: clampNum(p.highlight.padL, 0, 80, 8),
        padR: clampNum(p.highlight.padR, 0, 80, 8),
        padT: clampNum(p.highlight.padT, 0, 80, 4),
        padB: clampNum(p.highlight.padB, 0, 80, 4),
        radius: clampNum(p.highlight.radius, 0, 80, 6),
      };
    }
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "image") {
    const focusRaw = isRecord(p.focus) ? p.focus : {};
    const radiusVal = p.radius ?? p.borderRadius ?? 0;
    const out: Record<string, unknown> = {
      assetId:
        typeof p.assetId === "string" && SHORT_ID_RE.test(p.assetId)
          ? p.assetId
          : undefined,
      path: isValidStoragePath(p.path) ? p.path.trim() : undefined,
      builtinId: isBuiltinAssetId(p.builtinId) ? p.builtinId : undefined,
      alt: stripHtmlRisk(p.alt ?? "", 500),
      decorative: Boolean(p.decorative),
      fit: p.fit === "contain" ? "contain" : "cover",
      focus: {
        x: clampNum(focusRaw.x, 0, 100, 50),
        y: clampNum(focusRaw.y, 0, 100, 50),
      },
      zoom: clampNum(p.zoom, 1, 5, 1),
      radius: clampNum(radiusVal, 0, 1000, 0),
      flipX: Boolean(p.flipX ?? p.flipH),
      flipY: Boolean(p.flipY ?? p.flipV),
      contentRotate: clampNum(p.contentRotate, 0, 360, 0),
      shadow:
        typeof p.shadow === "string" && VALID_SHADOWS.has(p.shadow)
          ? p.shadow
          : "none",
    };
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "shape") {
    let fill: unknown = "#0038FF";
    if (p.fill === "transparent" || isValidColor(p.fill)) {
      fill = String(p.fill).trim();
    } else if (
      isRecord(p.fill) &&
      isValidColor(p.fill.from) &&
      isValidColor(p.fill.to)
    ) {
      fill = {
        from: p.fill.from.trim(),
        to: p.fill.to.trim(),
        angle: clampNum(p.fill.angle, 0, 360, 135),
      };
    }

    const shapeName =
      typeof p.shape === "string" && VALID_SHAPES.has(p.shape)
        ? p.shape
        : "rect";
    const radiusVal = p.radius ?? p.borderRadius ?? (shapeName === "rounded" ? 16 : 16);

    const out: Record<string, unknown> = {
      shape: shapeName,
      fill,
      stroke: isValidColor(p.stroke) ? p.stroke.trim() : undefined,
      strokeWidth: clampNum(p.strokeWidth, 0, 100, 0),
      strokeOpacity: clampNum(p.strokeOpacity, 0, 100, 100),
      radius: clampNum(radiusVal, 0, 1000, 16),
      borderRadius: clampNum(radiusVal, 0, 1000, 16),
      sides: clampNum(p.sides, 3, 12, 6),
      points: clampNum(p.points, 3, 12, 5),
      innerRadius: clampNum(p.innerRadius, 10, 90, 45),
      shadow:
        typeof p.shadow === "string" && VALID_SHADOWS.has(p.shadow)
          ? p.shadow
          : "none",
    };
    if (isRecord(p.fillGradient) && Array.isArray(p.fillGradient.stops)) {
      const stops = p.fillGradient.stops
        .slice(0, 8)
        .filter((s): s is Record<string, unknown> => isRecord(s) && isValidColor(s.color))
        .map((s) => ({
          color: String(s.color).trim(),
          at: clampNum(s.at, 0, 100, 0),
        }));
      if (stops.length >= 2) {
        out.fillGradient = {
          stops,
          angle: clampNum(p.fillGradient.angle, 0, 360, 135),
          kind: p.fillGradient.kind === "radial" ? "radial" : "linear",
        };
      }
    }
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "sticker") {
    const out: Record<string, unknown> = {
      stickerId:
        typeof p.stickerId === "string" && SHORT_ID_RE.test(p.stickerId)
          ? p.stickerId
          : "stk_star_1",
      color: isValidColor(p.color) ? p.color.trim() : "#3B82F6",
      stroke: isValidColor(p.stroke) ? p.stroke.trim() : undefined,
      strokeWidth: clampNum(p.strokeWidth, 0, 20, 0),
      shadow:
        typeof p.shadow === "string" && VALID_SHADOWS.has(p.shadow)
          ? p.shadow
          : "none",
    };
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "path") {
    const variant = p.variant === "bezier" ? "bezier" : "arrow";
    const headSet = new Set(["none", "triangle", "open", "circle", "diamond", "bar"]);
    const anchors = Array.isArray(p.anchors)
      ? p.anchors
          .slice(0, 200)
          .filter((a): a is Record<string, unknown> => isRecord(a))
          .map((a) => ({
            x: clampNum(a.x, -2000, 4000, 0),
            y: clampNum(a.y, -2000, 4000, 0),
            ...(isRecord(a.cp1)
              ? {
                  cp1: {
                    x: clampNum(a.cp1.x, -2000, 4000, 0),
                    y: clampNum(a.cp1.y, -2000, 4000, 0),
                  },
                }
              : {}),
            ...(isRecord(a.cp2)
              ? {
                  cp2: {
                    x: clampNum(a.cp2.x, -2000, 4000, 0),
                    y: clampNum(a.cp2.y, -2000, 4000, 0),
                  },
                }
              : {}),
          }))
      : [
          { x: 10, y: 140 },
          { x: 100, y: 20 },
          { x: 190, y: 140 },
        ];
    const out: Record<string, unknown> = {
      variant,
      color: isValidColor(p.color) ? p.color.trim() : "#3B82F6",
      thickness: clampNum(p.thickness, 1, 100, 4),
      startHead:
        typeof p.startHead === "string" && headSet.has(p.startHead)
          ? p.startHead
          : "none",
      endHead:
        typeof p.endHead === "string" && headSet.has(p.endHead)
          ? p.endHead
          : "triangle",
      closed: Boolean(p.closed),
      stroke: isValidColor(p.stroke) ? p.stroke.trim() : "#3B82F6",
      strokeWidth: clampNum(p.strokeWidth, 0, 100, 3),
      strokeOpacity: clampNum(p.strokeOpacity, 0, 100, 100),
      pathVisible: p.pathVisible !== false,
      fill:
        p.fill === "transparent" || p.fill === "none" || isValidColor(p.fill)
          ? String(p.fill).trim()
          : "none",
      anchors,
    };
    if (isRecord(p.textOnPath)) {
      const tp = p.textOnPath;
      out.textOnPath = {
        enabled: Boolean(tp.enabled),
        text: stripHtmlRisk(tp.text ?? "Text on Path", 500),
        fontFamily: isAllowedFontId(tp.fontFamily)
          ? String(tp.fontFamily).trim()
          : DEFAULT_FONT_ID,
        fontSize: clampNum(tp.fontSize, 8, 200, 22),
        fontWeight:
          typeof tp.fontWeight === "string" && VALID_WEIGHTS.has(tp.fontWeight)
            ? tp.fontWeight
            : "700",
        color: isValidColor(tp.color) ? tp.color.trim() : "#FFFFFF",
        letterSpacing: clampNum(tp.letterSpacing, -5, 40, 0),
        startOffset: clampNum(tp.startOffset, 0, 100, 50),
        flip: Boolean(tp.flip),
        dy: clampNum(tp.dy, -100, 100, 0),
      };
    }
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "draw") {
    const strokes = Array.isArray(p.strokes)
      ? p.strokes
          .slice(0, 200)
          .filter((s): s is Record<string, unknown> => isRecord(s) && Array.isArray(s.points))
          .map((s) => ({
            color: isValidColor(s.color) ? s.color.trim() : undefined,
            width: s.width !== undefined ? clampNum(s.width, 1, 48, 6) : undefined,
            opacity: s.opacity !== undefined ? clampNum(s.opacity, 0, 100, 100) : undefined,
            points: (s.points as unknown[])
              .slice(0, 500)
              .filter((pt): pt is Record<string, unknown> => isRecord(pt))
              .map((pt) => ({
                x: clampNum(pt.x, -2000, 4000, 0),
                y: clampNum(pt.y, -2000, 4000, 0),
              })),
          }))
          .filter((s) => s.points.length >= 1)
      : [];
    const out: Record<string, unknown> = {
      strokes,
      penSize: clampNum(p.penSize, 1, 48, 6),
      color: isValidColor(p.color) ? p.color.trim() : "#22C55E",
      opacity: clampNum(p.opacity, 0, 100, 100),
      glow: Boolean(p.glow),
    };
    if (typeof p.fontUrl === "string" && SAFE_FONT_URL_RE.test(p.fontUrl.trim())) {
      out.fontUrl = p.fontUrl.trim();
    }
    if (link) out.link = link;
    return out;
  }

  if (kind === "adjustment") {
    return {
      brightness: clampNum(p.brightness, 0, 200, 100),
      contrast: clampNum(p.contrast, 0, 200, 100),
      saturation: clampNum(p.saturation, 0, 200, 100),
      hueRotate: clampNum(p.hueRotate, -180, 180, 0),
      blur: clampNum(p.blur, 0, 20, 0),
      grayscale: clampNum(p.grayscale, 0, 100, 0),
      sepia: clampNum(p.sepia, 0, 100, 0),
    };
  }

  // kind === "smart"
  const smartType =
    typeof p.type === "string" && VALID_SMART_TYPES.has(p.type)
      ? p.type
      : "cta-button";

  const out: Record<string, unknown> = {
    type: smartType,
    fontFamily: isAllowedFontId(p.fontFamily) ? p.fontFamily : DEFAULT_FONT_ID,
    fontSize: clampNum(p.fontSize, 6, 400, 15),
    fontWeight:
      typeof p.fontWeight === "string" && VALID_WEIGHTS.has(p.fontWeight)
        ? p.fontWeight
        : "800",
    color: isValidColor(p.color) ? p.color.trim() : "#0038FF",
    textColor: isValidColor(p.textColor) ? p.textColor.trim() : "#FFFFFF",
    fillColor: isValidColor(p.fillColor) ? p.fillColor.trim() : "#0038FF",
    borderColor: isValidColor(p.borderColor)
      ? p.borderColor.trim()
      : "#0038FF",
    backgroundColor: isValidColor(p.backgroundColor)
      ? p.backgroundColor.trim()
      : "#0038FF",
    radius: clampNum(p.radius, 0, 1000, 20),
    label: stripHtmlRisk(p.label ?? "Action", 120),
    href:
      sanitizeLink({ href: typeof p.href === "string" ? p.href : "/results" })
        ?.href ?? "/results",
    variant: p.variant === "outline" ? "outline" : "filled",
    field: typeof p.field === "string" ? p.field.slice(0, 32) : "teams",
    showPlus: Boolean(p.showPlus),
    labelText: stripHtmlRisk(p.labelText ?? "", 80),
    labelSize: clampNum(p.labelSize, 6, 120, 11),
    labelColor: isValidColor(p.labelColor) ? p.labelColor.trim() : "#0F172A",
    showLabel: p.showLabel !== false,
    style: p.style === "plain" ? "plain" : "bubble",
    items: Array.isArray(p.items)
      ? p.items
          .filter((x): x is string => typeof x === "string")
          .slice(0, 30)
          .map((s) => stripHtmlRisk(s, 60))
      : undefined,
    speed: clampNum(p.speed, 5, 120, 28),
    direction: p.direction === "right" ? "right" : "left",
    letterSpacing: clampNum(p.letterSpacing, -5, 40, 2),
    icons: p.icons === "none" ? "none" : "teams",
    team: typeof p.team === "string" ? stripHtmlRisk(p.team, 64) : undefined,
    subtitle: typeof p.subtitle === "string" ? stripHtmlRisk(p.subtitle, 240) : undefined,
    description:
      typeof p.description === "string" ? stripHtmlRisk(p.description, 800) : undefined,
    embedUrl:
      typeof p.embedUrl === "string"
        ? sanitizeLink({ href: p.embedUrl })?.href ?? ""
        : undefined,
    dividerStyle:
      p.dividerStyle === "dashed" || p.dividerStyle === "dotted" || p.dividerStyle === "spacer"
        ? p.dividerStyle
        : "solid",
    dividerThickness:
      p.dividerThickness !== undefined ? clampNum(p.dividerThickness, 1, 20, 2) : undefined,
    slides: Array.isArray(p.slides)
      ? p.slides
          .filter((s): s is Record<string, unknown> => isRecord(s))
          .slice(0, 12)
          .map((s) => ({
            title: stripHtmlRisk(s.title ?? "Slide", 120),
            caption: stripHtmlRisk(s.caption ?? "", 200),
            imageUrl: typeof s.imageUrl === "string" ? s.imageUrl.slice(0, 1000) : "",
            bgColor: isValidColor(s.bgColor) ? String(s.bgColor).trim() : "#0F172A",
          }))
      : undefined,
    accordionItems: Array.isArray(p.accordionItems)
      ? p.accordionItems
          .filter((a): a is Record<string, unknown> => isRecord(a))
          .slice(0, 20)
          .map((a) => ({
            question: stripHtmlRisk(a.question ?? "Question", 200),
            answer: stripHtmlRisk(a.answer ?? "Answer", 800),
          }))
      : undefined,
    navVariant:
      typeof p.navVariant === "string"
        ? p.navVariant.slice(0, 32)
        : undefined,
    active: p.active !== undefined ? Boolean(p.active) : undefined,
    showDot: p.showDot !== undefined ? Boolean(p.showDot) : undefined,
    pointer:
      p.pointer === "down" || p.pointer === "right" || p.pointer === "none"
        ? p.pointer
        : undefined,
    badgeStyle:
      typeof p.badgeStyle === "string" ? p.badgeStyle.slice(0, 24) : undefined,
    navGroupTag:
      typeof p.navGroupTag === "string"
        ? p.navGroupTag.slice(0, 40)
        : undefined,
    menuItems: Array.isArray(p.menuItems)
      ? p.menuItems
          .filter((m): m is Record<string, unknown> => isRecord(m))
          .slice(0, 12)
          .map((m) => ({
            label: stripHtmlRisk(m.label ?? "Menu", 60),
            href:
              sanitizeLink({
                href: typeof m.href === "string" ? m.href : "/",
              })?.href ?? "/",
            sublabels: Array.isArray(m.sublabels)
              ? m.sublabels
                  .filter((x): x is string => typeof x === "string")
                  .slice(0, 8)
                  .map((s) => stripHtmlRisk(s, 40))
              : undefined,
          }))
      : undefined,
  };
  if (link) out.link = link;
  return out;
}

function sanitizeTexture(raw: unknown): Fx["texture"] | undefined {
  if (!isRecord(raw) || !isRecord(raw.source)) return undefined;
  const src = raw.source;
  const validPath = isValidStoragePath(src.path) ? src.path.trim() : undefined;
  const validBuiltin =
    typeof src.builtinId === "string" && isBuiltinAssetId(src.builtinId)
      ? src.builtinId
      : undefined;
  if (!validPath && !validBuiltin) return undefined;
  const blendMode =
    typeof raw.blendMode === "string" && VALID_BLEND_MODES.has(raw.blendMode)
      ? (raw.blendMode as BlendMode)
      : undefined;
  const opacity =
    raw.opacity !== undefined ? clampNum(raw.opacity, 0, 100, 100) : undefined;
  return {
    source: {
      ...(typeof src.assetId === "string" && SHORT_ID_RE.test(src.assetId)
        ? { assetId: src.assetId }
        : {}),
      ...(validPath ? { path: validPath } : {}),
      ...(validBuiltin ? { builtinId: validBuiltin } : {}),
    },
    maintainRatio: raw.maintainRatio !== false,
    scale: clampNum(raw.scale, 10, 400, 100),
    offset: isRecord(raw.offset)
      ? {
          x: clampNum(raw.offset.x, -500, 500, 0),
          y: clampNum(raw.offset.y, -500, 500, 0),
        }
      : { x: 0, y: 0 },
    ...(opacity !== undefined ? { opacity } : {}),
    ...(blendMode ? { blendMode } : {}),
  };
}

function sanitizeBackground(raw: unknown): ArtboardBackground | undefined {
  if (!isRecord(raw)) return undefined;
  const out: ArtboardBackground = {};
  if (isValidColorOrGradient(raw.color)) out.color = raw.color.trim();
  if (typeof raw.assetId === "string" && SHORT_ID_RE.test(raw.assetId)) {
    out.assetId = raw.assetId;
  }
  if (isValidStoragePath(raw.path)) out.path = raw.path.trim();
  if (isBuiltinAssetId(raw.builtinId)) {
    out.builtinId = raw.builtinId;
  }
  if (raw.fit === "contain" || raw.fit === "cover" || (raw.fit as string) === "tile") out.fit = raw.fit as any;
  if (raw.opacity !== undefined) {
    out.opacity = clampNum(raw.opacity, 0, 1, 1);
  }
  if (isRecord(raw.position)) {
    out.position = {
      x: clampNum(raw.position.x, 0, 100, 50),
      y: clampNum(raw.position.y, 0, 100, 50),
    };
  }
  if (raw.locked !== undefined) {
    out.locked = Boolean(raw.locked);
  }
  if (isRecord(raw.overlay) && isValidColor(raw.overlay.color)) {
    out.overlay = {
      color: raw.overlay.color.trim(),
      opacity: clampNum(raw.overlay.opacity, 0, 1, 0.3),
    };
  }
  if (isRecord(raw.fx)) {
    const bgFx: NonNullable<ArtboardBackground["fx"]> = {};
    if (
      isRecord(raw.fx.blend) &&
      typeof raw.fx.blend.mode === "string" &&
      VALID_BLEND_MODES.has(raw.fx.blend.mode)
    ) {
      bgFx.blend = { mode: raw.fx.blend.mode as BlendMode };
    }
    const adj = sanitizeAdjust(raw.fx.adjust);
    if (adj) {
      bgFx.adjust = adj;
    }
    const tex = sanitizeTexture(raw.fx.texture);
    if (tex) {
      bgFx.texture = tex;
    }
    if (Object.keys(bgFx).length > 0) {
      out.fx = bgFx;
    }
  }
  return out;
}

function checkStringLengths(
  value: unknown,
  path: string,
  errors: string[]
): void {
  if (typeof value === "string") {
    if (value.length > MAX_STRING_LEN) {
      errors.push(`${path} exceeds ${MAX_STRING_LEN} characters`);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      checkStringLengths(value[i], `${path}[${i}]`, errors);
    }
    return;
  }
  if (isRecord(value)) {
    for (const [k, v] of Object.entries(value)) {
      checkStringLengths(v, `${path}.${k}`, errors);
    }
  }
}

function validateBackgroundFields(
  raw: unknown,
  path: string,
  errors: string[]
): void {
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    errors.push(`${path} must be an object`);
    return;
  }
  if (raw.color !== undefined && !isValidColorOrGradient(raw.color)) {
    errors.push(`${path}.color is invalid`);
  }
  if (raw.path !== undefined && !isValidStoragePath(raw.path)) {
    errors.push(`${path}.path is not a valid site-assets storage path`);
  }
  if (raw.builtinId !== undefined && !isBuiltinAssetId(raw.builtinId)) {
    errors.push(`${path}.builtinId is not an allow-listed built-in asset`);
  }
  if (
    raw.opacity !== undefined &&
    (!isFiniteNum(raw.opacity) || raw.opacity < 0 || raw.opacity > 1)
  ) {
    errors.push(`${path}.opacity must be within [0, 1]`);
  }
  if (isRecord(raw.position)) {
    if (
      raw.position.x !== undefined &&
      (!isFiniteNum(raw.position.x) ||
        raw.position.x < 0 ||
        raw.position.x > 100)
    ) {
      errors.push(`${path}.position.x must be within [0, 100]`);
    }
    if (
      raw.position.y !== undefined &&
      (!isFiniteNum(raw.position.y) ||
        raw.position.y < 0 ||
        raw.position.y > 100)
    ) {
      errors.push(`${path}.position.y must be within [0, 100]`);
    }
  }
  if (raw.overlay !== undefined) {
    if (!isRecord(raw.overlay)) {
      errors.push(`${path}.overlay must be an object`);
    } else {
      if (!isValidColor(raw.overlay.color)) {
        errors.push(`${path}.overlay.color is invalid`);
      }
      if (
        raw.overlay.opacity !== undefined &&
        (!isFiniteNum(raw.overlay.opacity) ||
          raw.overlay.opacity < 0 ||
          raw.overlay.opacity > 1)
      ) {
        errors.push(`${path}.overlay.opacity must be within [0, 1]`);
      }
    }
  }
  if (raw.fx !== undefined) {
    if (!isRecord(raw.fx)) {
      errors.push(`${path}.fx must be an object`);
    } else {
      if (raw.fx.blend !== undefined) {
        if (
          !isRecord(raw.fx.blend) ||
          typeof raw.fx.blend.mode !== "string" ||
          !VALID_BLEND_MODES.has(raw.fx.blend.mode)
        ) {
          errors.push(`${path}.fx.blend.mode is invalid`);
        }
      }
      if (raw.fx.adjust !== undefined && !isRecord(raw.fx.adjust)) {
        errors.push(`${path}.fx.adjust must be an object`);
      }
      if (raw.fx.texture !== undefined && !isRecord(raw.fx.texture)) {
        errors.push(`${path}.fx.texture must be an object`);
      }
    }
  }
}

export function sanitizeFx(raw: unknown): Fx | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Fx = {};

  if (isRecord(raw.blend) && typeof raw.blend.mode === "string") {
    if (VALID_BLEND_MODES.has(raw.blend.mode)) {
      out.blend = { mode: raw.blend.mode as BlendMode };
    }
  }

  const adj = sanitizeAdjust(raw.adjust);
  if (adj) {
    out.adjust = adj;
  }

  if (isRecord(raw.effects)) {
    const eff: Effects = {};
    if (raw.effects.edgeFeather !== undefined) {
      eff.edgeFeather = clampNum(raw.effects.edgeFeather, 0, 50, 0);
    }
    if (isRecord(raw.effects.colorMatch)) {
      eff.colorMatch = {
        enabled: Boolean(raw.effects.colorMatch.enabled),
        intensity: clampNum(raw.effects.colorMatch.intensity, 0, 100, 40),
        sampled: isValidColor(raw.effects.colorMatch.sampled)
          ? raw.effects.colorMatch.sampled
          : undefined,
      };
    }
    if (isRecord(raw.effects.contactShadow)) {
      eff.contactShadow = {
        enabled: Boolean(raw.effects.contactShadow.enabled),
        distance: clampNum(raw.effects.contactShadow.distance, 0, 40, 8),
        softness: clampNum(raw.effects.contactShadow.softness, 0, 40, 14),
        opacity: clampNum(raw.effects.contactShadow.opacity, 0, 100, 45),
        angle: clampNum(raw.effects.contactShadow.angle, 0, 360, 90),
      };
    }
    if (isRecord(raw.effects.rimLight)) {
      eff.rimLight = {
        enabled: Boolean(raw.effects.rimLight.enabled),
        color: isValidColor(raw.effects.rimLight.color)
          ? raw.effects.rimLight.color
          : "#FFFFFF",
        size: clampNum(raw.effects.rimLight.size, 1, 40, 8),
        opacity: clampNum(raw.effects.rimLight.opacity, 0, 100, 70),
        angle: clampNum(raw.effects.rimLight.angle, 0, 360, 45),
      };
    }
    if (isRecord(raw.effects.stroke)) {
      eff.stroke = {
        enabled: Boolean(raw.effects.stroke.enabled),
        width: clampNum(raw.effects.stroke.width, 0, 100, 2),
        color: isValidColor(raw.effects.stroke.color)
          ? raw.effects.stroke.color
          : "#0F172A",
        opacity: clampNum(raw.effects.stroke.opacity, 0, 100, 100),
      };
    }
    if (raw.effects.blurRadius !== undefined) {
      eff.blurRadius = clampNum(raw.effects.blurRadius, 0, 40, 0);
    }
    if (isRecord(raw.effects.tint)) {
      eff.tint = {
        enabled: Boolean(raw.effects.tint.enabled),
        color: isValidColor(raw.effects.tint.color)
          ? raw.effects.tint.color
          : "#3B82F6",
        mode: raw.effects.tint.mode === "color" ? "color" : "multiply",
        strength: clampNum(raw.effects.tint.strength, 0, 100, 40),
      };
    }
    if (isRecord(raw.effects.shadow)) {
      eff.shadow = {
        enabled: Boolean(raw.effects.shadow.enabled),
        x: clampNum(raw.effects.shadow.x, -100, 100, 2),
        y: clampNum(raw.effects.shadow.y, -100, 100, 4),
        blur: clampNum(raw.effects.shadow.blur, 0, 80, 8),
        ...(raw.effects.shadow.spread !== undefined
          ? { spread: clampNum(raw.effects.shadow.spread, -40, 40, 0) }
          : {}),
        color: isValidColor(raw.effects.shadow.color)
          ? raw.effects.shadow.color
          : "#000000",
        opacity: clampNum(raw.effects.shadow.opacity, 0, 100, 50),
      };
    }
    if (isRecord(raw.effects.innerShadow)) {
      eff.innerShadow = {
        enabled: Boolean(raw.effects.innerShadow.enabled),
        x: clampNum(raw.effects.innerShadow.x, -50, 50, 0),
        y: clampNum(raw.effects.innerShadow.y, -50, 50, 2),
        blur: clampNum(raw.effects.innerShadow.blur, 0, 50, 6),
        color: isValidColor(raw.effects.innerShadow.color)
          ? raw.effects.innerShadow.color
          : "#000000",
      };
    }
    if (isRecord(raw.effects.emboss)) {
      eff.emboss = {
        enabled: Boolean(raw.effects.emboss.enabled),
        angle: clampNum(raw.effects.emboss.angle, 0, 360, 45),
        intensity: clampNum(raw.effects.emboss.intensity, 0, 100, 50),
        ambient: clampNum(raw.effects.emboss.ambient, 0, 100, 40),
        specular: clampNum(raw.effects.emboss.specular, 0, 100, 60),
        bevel: clampNum(raw.effects.emboss.bevel, 1, 20, 4),
      };
    }
    if (isRecord(raw.effects.reflection)) {
      eff.reflection = {
        enabled: Boolean(raw.effects.reflection.enabled),
        offset: clampNum(raw.effects.reflection.offset, 0, 100, 4),
        opacity: clampNum(raw.effects.reflection.opacity, 0, 100, 40),
        fade: clampNum(raw.effects.reflection.fade, 0, 100, 60),
      };
    }
    if (isRecord(raw.effects.rotate3d)) {
      eff.rotate3d = {
        x: clampNum(raw.effects.rotate3d.x, -85, 85, 0),
        y: clampNum(raw.effects.rotate3d.y, -85, 85, 0),
        ...(raw.effects.rotate3d.z !== undefined
          ? { z: clampNum(raw.effects.rotate3d.z, -180, 180, 0) }
          : {}),
        perspective: clampNum(raw.effects.rotate3d.perspective, 100, 3000, 800),
      };
    }
    if (isRecord(raw.effects.extrude)) {
      eff.extrude = {
        enabled: Boolean(raw.effects.extrude.enabled),
        depth: clampNum(raw.effects.extrude.depth, 0, 80, 12),
        darken: clampNum(raw.effects.extrude.darken, 0, 100, 40),
        ...(raw.effects.extrude.angle !== undefined
          ? { angle: clampNum(raw.effects.extrude.angle, 0, 360, 45) }
          : {}),
        ...(isValidColor(raw.effects.extrude.color)
          ? { color: raw.effects.extrude.color.trim() }
          : {}),
        mode:
          raw.effects.extrude.mode === "straight" ||
          raw.effects.extrude.mode === "perspective"
            ? raw.effects.extrude.mode
            : "oblique",
        rx: clampNum(raw.effects.extrude.rx, -85, 85, 0),
        ry: clampNum(raw.effects.extrude.ry, -85, 85, 0),
        rz: clampNum(raw.effects.extrude.rz, -85, 85, 0),
      };
    }
    if (isRecord(raw.effects.floorShadow)) {
      eff.floorShadow = {
        enabled: Boolean(raw.effects.floorShadow.enabled),
        opacity: clampNum(raw.effects.floorShadow.opacity, 0, 100, 40),
        blur: clampNum(raw.effects.floorShadow.blur, 0, 60, 16),
        expand: clampNum(raw.effects.floorShadow.expand, 0, 100, 10),
        ...(raw.effects.floorShadow.offsetY !== undefined
          ? { offsetY: clampNum(raw.effects.floorShadow.offsetY, -100, 100, 12) }
          : {}),
        ...(isValidColor(raw.effects.floorShadow.color)
          ? { color: raw.effects.floorShadow.color.trim() }
          : {}),
      };
    }
    if (isRecord(raw.effects.glow)) {
      eff.glow = {
        enabled: Boolean(raw.effects.glow.enabled),
        color: isValidColor(raw.effects.glow.color)
          ? raw.effects.glow.color
          : "#3B82F6",
        blur: clampNum(raw.effects.glow.blur, 0, 60, 16),
        opacity: clampNum(raw.effects.glow.opacity, 0, 100, 80),
      };
    }
    if (Object.keys(eff).length > 0) {
      out.effects = eff;
    }
  }

  const sanitizedTex = sanitizeTexture(raw.texture);
  if (sanitizedTex) {
    out.texture = sanitizedTex;
  }

  if (isRecord(raw.mask)) {
    if (
      raw.mask.kind === "shape" &&
      typeof raw.mask.shape === "string" &&
      [
        "circle",
        "rounded",
        "triangle",
        "star",
        "heart",
        "hexagon",
        "diamond",
      ].includes(raw.mask.shape)
    ) {
      out.mask = {
        kind: "shape",
        shape: raw.mask.shape as NonNullable<Fx["mask"]> extends {
          kind: "shape";
          shape: infer S;
        }
          ? S
          : never,
      };
    } else if (raw.mask.kind === "polygon" && Array.isArray(raw.mask.points)) {
      const pts = raw.mask.points
        .slice(0, 24)
        .filter((p): p is { x: number; y: number } => isRecord(p))
        .map((p) => ({
          x: clampNum(p.x, 0, 100, 50),
          y: clampNum(p.y, 0, 100, 50),
        }));
      if (pts.length >= 3) {
        out.mask = { kind: "polygon", points: pts };
      }
    }
  }

  if (isRecord(raw.glass)) {
    out.glass = {
      enabled: raw.glass.enabled !== false,
      ...(typeof raw.glass.presetId === "string"
        ? { presetId: raw.glass.presetId.slice(0, 64) }
        : {}),
      ...(raw.glass.backdropCard !== undefined
        ? { backdropCard: Boolean(raw.glass.backdropCard) }
        : {}),
      blur: clampNum(raw.glass.blur, 0, 48, 16),
      transparency: clampNum(raw.glass.transparency, 0, 100, 22),
      bevelShine: clampNum(raw.glass.bevelShine, 0, 100, 65),
      ...(raw.glass.depth3d !== undefined
        ? { depth3d: clampNum(raw.glass.depth3d, 0, 100, 50) }
        : {}),
      glareAngle: clampNum(raw.glass.glareAngle, 0, 360, 135),
      glareIntensity: clampNum(raw.glass.glareIntensity, 0, 100, 40),
      refraction: clampNum(raw.glass.refraction, 0, 48, 8),
      prismEdge: clampNum(raw.glass.prismEdge, 0, 100, 30),
      ...(isValidColor(raw.glass.tintColor)
        ? { tintColor: raw.glass.tintColor.trim() }
        : {}),
      causticShadow: clampNum(raw.glass.causticShadow, 0, 100, 35),
      ...(raw.glass.frostedNoise !== undefined
        ? { frostedNoise: clampNum(raw.glass.frostedNoise, 0, 100, 0) }
        : {}),
    };
  }
  if (typeof raw.preset3dId === "string" && raw.preset3dId.trim()) {
    out.preset3dId = raw.preset3dId.trim().slice(0, 64);
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

function checkNumericRange(
  val: unknown,
  min: number,
  max: number,
  fieldPath: string,
  errors: string[]
): void {
  if (val === undefined) return;
  if (!isFiniteNum(val) || val < min || val > max) {
    errors.push(`${fieldPath} must be within [${min}, ${max}]`);
  }
}

function checkColorField(
  val: unknown,
  fieldPath: string,
  errors: string[]
): void {
  if (val === undefined) return;
  if (!isValidColor(val)) {
    errors.push(`${fieldPath} has an invalid color`);
  }
}

function validateElement(
  el: unknown,
  path: string,
  errors: string[]
): SiteElement | null {
  if (!isRecord(el)) {
    errors.push(`${path} must be an object`);
    return null;
  }

  if (typeof el.id !== "string" || !SHORT_ID_RE.test(el.id)) {
    errors.push(`${path}.id must be a short alphanumeric id (1-64 chars)`);
  }
  if (
    typeof el.kind !== "string" ||
    !VALID_ELEMENT_KINDS.has(el.kind as SiteElementKind)
  ) {
    errors.push(`${path}.kind is invalid`);
    return null;
  }
  if (typeof el.name !== "string") {
    errors.push(`${path}.name must be a string`);
  }
  if (!isFiniteNum(el.x) || Math.abs(el.x) > 10000) {
    errors.push(`${path}.x must be a finite number within [-10000, 10000]`);
  }
  if (!isFiniteNum(el.y) || Math.abs(el.y) > 10000) {
    errors.push(`${path}.y must be a finite number within [-10000, 10000]`);
  }
  if (!isFiniteNum(el.w) || el.w <= 0 || el.w > 10000) {
    errors.push(`${path}.w must be > 0 and <= 10000`);
  }
  if (!isFiniteNum(el.h) || el.h <= 0 || el.h > 10000) {
    errors.push(`${path}.h must be > 0 and <= 10000`);
  }
  if (!isFiniteNum(el.rotation) || el.rotation < -360 || el.rotation > 360) {
    errors.push(`${path}.rotation must be within [-360, 360]`);
  }
  if (!isFiniteNum(el.opacity) || el.opacity < 0 || el.opacity > 1) {
    errors.push(`${path}.opacity must be within [0, 1]`);
  }
  if (!isFiniteNum(el.z) || Math.abs(el.z) > 10000) {
    errors.push(`${path}.z must be a finite number`);
  }
  if (typeof el.locked !== "boolean") {
    errors.push(`${path}.locked must be boolean`);
  }
  if (typeof el.hidden !== "boolean") {
    errors.push(`${path}.hidden must be boolean`);
  }
  if (!isRecord(el.props)) {
    errors.push(`${path}.props must be an object`);
  } else {
    const p = el.props;
    if (isRecord(p.link) && typeof p.link.href === "string") {
      if (!sanitizeLink(p.link)) {
        errors.push(`${path}.props.link.href has an unsafe or invalid scheme`);
      }
    }

    if (el.kind === "text") {
      if (typeof p.text === "string" && HTML_TAG_RE.test(p.text)) {
        errors.push(
          `${path}.props.text must be plain text (HTML is not allowed)`
        );
      }
      if (p.fontFamily !== undefined && !isAllowedFontId(p.fontFamily)) {
        errors.push(`${path}.props.fontFamily is not allow-listed`);
      }
      checkColorField(p.color, `${path}.props.color`, errors);
      if (p.backgroundColor !== undefined && p.backgroundColor !== "transparent") {
        checkColorField(p.backgroundColor, `${path}.props.backgroundColor`, errors);
      }
      checkColorField(p.strokeColor, `${path}.props.strokeColor`, errors);
      checkNumericRange(p.fontSize, 6, 400, `${path}.props.fontSize`, errors);
      checkNumericRange(p.lineHeight, 0.8, 3, `${path}.props.lineHeight`, errors);
      checkNumericRange(
        p.letterSpacing,
        -5,
        40,
        `${path}.props.letterSpacing`,
        errors
      );
    } else if (el.kind === "image") {
      if (typeof p.alt === "string" && HTML_TAG_RE.test(p.alt)) {
        errors.push(`${path}.props.alt must be plain text (HTML is not allowed)`);
      }
      if (p.path !== undefined && !isValidStoragePath(p.path)) {
        errors.push(`${path}.props.path is not a valid site-assets storage path`);
      }
      if (p.builtinId !== undefined && !isBuiltinAssetId(p.builtinId)) {
        errors.push(`${path}.props.builtinId is not an allow-listed built-in asset`);
      }
      checkNumericRange(p.zoom, 1, 5, `${path}.props.zoom`, errors);
      checkNumericRange(p.radius, 0, 1000, `${path}.props.radius`, errors);
      if (isRecord(p.focus)) {
        checkNumericRange(p.focus.x, 0, 100, `${path}.props.focus.x`, errors);
        checkNumericRange(p.focus.y, 0, 100, `${path}.props.focus.y`, errors);
      }
    } else if (el.kind === "shape") {
      if (p.fill !== undefined && p.fill !== "transparent") {
        if (typeof p.fill === "string") {
          checkColorField(p.fill, `${path}.props.fill`, errors);
        } else if (isRecord(p.fill)) {
          if (!isValidColor(p.fill.from) || !isValidColor(p.fill.to)) {
            errors.push(`${path}.props.fill gradient has invalid color`);
          }
          checkNumericRange(
            p.fill.angle,
            0,
            360,
            `${path}.props.fill.angle`,
            errors
          );
        } else {
          errors.push(`${path}.props.fill must be a color or gradient object`);
        }
      }
      checkColorField(p.stroke, `${path}.props.stroke`, errors);
      checkNumericRange(
        p.strokeWidth,
        0,
        100,
        `${path}.props.strokeWidth`,
        errors
      );
      checkNumericRange(p.radius, 0, 1000, `${path}.props.radius`, errors);
    } else if (el.kind === "sticker") {
      checkColorField(p.color, `${path}.props.color`, errors);
      checkColorField(p.stroke, `${path}.props.stroke`, errors);
    } else if (el.kind === "path") {
      checkColorField(p.color, `${path}.props.color`, errors);
      checkColorField(p.stroke, `${path}.props.stroke`, errors);
    } else if (el.kind === "draw") {
      checkColorField(p.color, `${path}.props.color`, errors);
    } else if (el.kind === "smart") {
      if (
        p.type !== undefined &&
        (typeof p.type !== "string" || !VALID_SMART_TYPES.has(p.type))
      ) {
        errors.push(`${path}.props.type is unknown`);
      }
      if (typeof p.href === "string" && !sanitizeLink({ href: p.href })) {
        errors.push(`${path}.props.href has an unsafe or invalid scheme`);
      }
      if (typeof p.label === "string" && HTML_TAG_RE.test(p.label)) {
        errors.push(`${path}.props.label must be plain text`);
      }
      if (typeof p.labelText === "string" && HTML_TAG_RE.test(p.labelText)) {
        errors.push(`${path}.props.labelText must be plain text`);
      }
      if (p.fontFamily !== undefined && !isAllowedFontId(p.fontFamily)) {
        errors.push(`${path}.props.fontFamily is not allow-listed`);
      }
      checkColorField(p.color, `${path}.props.color`, errors);
      checkColorField(p.textColor, `${path}.props.textColor`, errors);
      checkColorField(p.fillColor, `${path}.props.fillColor`, errors);
      checkColorField(p.borderColor, `${path}.props.borderColor`, errors);
      checkColorField(p.backgroundColor, `${path}.props.backgroundColor`, errors);
      checkColorField(p.labelColor, `${path}.props.labelColor`, errors);
      checkNumericRange(p.fontSize, 6, 400, `${path}.props.fontSize`, errors);
      checkNumericRange(p.radius, 0, 1000, `${path}.props.radius`, errors);
      checkNumericRange(p.labelSize, 6, 120, `${path}.props.labelSize`, errors);
      checkNumericRange(p.speed, 5, 120, `${path}.props.speed`, errors);
      checkNumericRange(
        p.letterSpacing,
        -5,
        40,
        `${path}.props.letterSpacing`,
        errors
      );
    }
  }

  if (errors.length > 0) return null;

  const fx = sanitizeFx(el.fx);
  let anim: SiteElement["anim"];
  if (isRecord(el.anim) && typeof el.anim.type === "string" && el.anim.type.trim()) {
    anim = {
      type: el.anim.type.trim().slice(0, 48),
      delay: clampNum(el.anim.delay, 0, 5000, 0),
      duration: clampNum(el.anim.duration, 100, 6000, 600),
      ...(typeof el.anim.easing === "string"
        ? { easing: el.anim.easing.slice(0, 64) }
        : {}),
      ...(typeof el.anim.loop === "boolean" ? { loop: el.anim.loop } : {}),
      ...(el.anim.trigger === "on-load" ||
      el.anim.trigger === "on-scroll" ||
      el.anim.trigger === "on-hover"
        ? { trigger: el.anim.trigger }
        : {}),
      once: el.anim.once !== false,
    };
  }

  let typography: TypographyConfig | undefined;
  if (isRecord(el.typography)) {
    const t = el.typography;
    let dropCap: DropCapConfig | undefined;
    if (isRecord(t.dropCap)) {
      const l = t.dropCap.lines === 2 || t.dropCap.lines === 4 ? t.dropCap.lines : 3;
      dropCap = {
        enabled: Boolean(t.dropCap.enabled),
        lines: l,
        ...(isValidColor(t.dropCap.color) ? { color: t.dropCap.color.trim() } : {}),
        ...(typeof t.dropCap.fontFamily === "string"
          ? { fontFamily: t.dropCap.fontFamily.slice(0, 64) }
          : {}),
        ...(isValidColor(t.dropCap.background)
          ? { background: t.dropCap.background.trim() }
          : {}),
        ...(t.dropCap.padding !== undefined
          ? { padding: clampNum(t.dropCap.padding, 0, 32, 4) }
          : {}),
        ...(t.dropCap.borderRadius !== undefined
          ? { borderRadius: clampNum(t.dropCap.borderRadius, 0, 40, 8) }
          : {}),
      };
    }
    typography = {
      align:
        t.align === "center" ||
        t.align === "right" ||
        t.align === "justify" ||
        t.align === "justify-all"
          ? t.align
          : "left",
      textTransform:
        t.textTransform === "uppercase" ||
        t.textTransform === "lowercase" ||
        t.textTransform === "capitalize" ||
        t.textTransform === "small-caps"
          ? t.textTransform
          : "none",
      letterSpacing: clampNum(t.letterSpacing, -10, 40, 0),
      lineHeight: clampNum(t.lineHeight, 0.8, 4, 1.3),
      wordSpacing: clampNum(t.wordSpacing, -10, 40, 0),
      fontWeight: clampNum(t.fontWeight, 100, 900, 700),
      italic: Boolean(t.italic),
      underline: Boolean(t.underline),
      strikethrough: Boolean(t.strikethrough),
      scriptMode: t.scriptMode === "sup" || t.scriptMode === "sub" ? t.scriptMode : "normal",
      ...(t.strokeWidth !== undefined
        ? { strokeWidth: clampNum(t.strokeWidth, 0, 20, 0) }
        : {}),
      ...(isValidColor(t.strokeColor) ? { strokeColor: t.strokeColor.trim() } : {}),
      ...(typeof t.gradientFill === "string" && isValidColor(t.gradientFill)
        ? { gradientFill: t.gradientFill.trim() }
        : {}),
      ...(typeof t.textureFillUrl === "string"
        ? { textureFillUrl: t.textureFillUrl.slice(0, 1000) }
        : {}),
      ...(isValidColor(t.highlightColor)
        ? { highlightColor: t.highlightColor.trim() }
        : {}),
      ...(t.curveRadius !== undefined
        ? { curveRadius: clampNum(t.curveRadius, -200, 200, 0) }
        : {}),
      ...(typeof t.listStyle === "string" &&
      [
        "none",
        "bullet",
        "numbered",
        "star",
        "arrow",
        "check",
        "plus",
        "dash",
        "diamond",
      ].includes(t.listStyle)
        ? { listStyle: t.listStyle as TypographyConfig["listStyle"] }
        : { listStyle: "none" }),
      ...(isValidColor(t.listMarkerColor)
        ? { listMarkerColor: t.listMarkerColor.trim() }
        : {}),
      ...(dropCap ? { dropCap } : {}),
    };
  }

  let proStyle: ProStyleConfig | undefined;
  if (isRecord(el.proStyle)) {
    const ps = el.proStyle;
    const pad = isRecord(ps.padding) ? ps.padding : {};
    const mar = isRecord(ps.margin) ? ps.margin : {};
    const br = isRecord(ps.borderRadius) ? ps.borderRadius : {};
    const r3 = isRecord(ps.rotate3d) ? ps.rotate3d : {};
    const adj = isRecord(ps.adjustments) ? ps.adjustments : {};
    const vis = isRecord(ps.visibility) ? ps.visibility : {};
    proStyle = {
      padding: {
        top: clampNum(pad.top, 0, 120, 0),
        right: clampNum(pad.right, 0, 120, 0),
        bottom: clampNum(pad.bottom, 0, 120, 0),
        left: clampNum(pad.left, 0, 120, 0),
        linked: pad.linked !== false,
      },
      margin: {
        top: clampNum(mar.top, -120, 200, 0),
        right: clampNum(mar.right, -120, 200, 0),
        bottom: clampNum(mar.bottom, -120, 200, 0),
        left: clampNum(mar.left, -120, 200, 0),
        linked: mar.linked !== false,
      },
      borderRadius: {
        tl: clampNum(br.tl, 0, 200, 0),
        tr: clampNum(br.tr, 0, 200, 0),
        br: clampNum(br.br, 0, 200, 0),
        bl: clampNum(br.bl, 0, 200, 0),
        linked: br.linked !== false,
      },
      blendMode:
        typeof ps.blendMode === "string" &&
        [
          "normal",
          "multiply",
          "screen",
          "overlay",
          "darken",
          "lighten",
          "color-dodge",
          "color-burn",
          "soft-light",
          "hard-light",
          "difference",
          "luminosity",
        ].includes(ps.blendMode)
          ? (ps.blendMode as ProStyleConfig["blendMode"])
          : "normal",
      clipMask:
        typeof ps.clipMask === "string" &&
        ["none", "circle", "squircle", "rounded-rect", "star", "hexagon", "arch", "blob"].includes(ps.clipMask)
          ? (ps.clipMask as ProStyleConfig["clipMask"])
          : "none",
      flipX: Boolean(ps.flipX),
      flipY: Boolean(ps.flipY),
      rotate3d: {
        x: clampNum(r3.x, -80, 80, 0),
        y: clampNum(r3.y, -80, 80, 0),
        perspective: clampNum(r3.perspective, 200, 2400, 800),
      },
      adjustments: {
        brightness: clampNum(adj.brightness, 0, 250, 100),
        contrast: clampNum(adj.contrast, 0, 250, 100),
        saturation: clampNum(adj.saturation, 0, 250, 100),
        hue: clampNum(adj.hue, -180, 180, 0),
        warmth: clampNum(adj.warmth, -100, 100, 0),
        blur: clampNum(adj.blur, 0, 40, 0),
        vignette: clampNum(adj.vignette, 0, 100, 0),
      },
      visibility: {
        mobile: vis.mobile !== false,
        desktop: vis.desktop !== false,
      },
      ...(isRecord(ps.link) && typeof ps.link.url === "string"
        ? {
            link: {
              url: sanitizeHref(ps.link.url),
              openInNewTab: Boolean(ps.link.openInNewTab),
              ...(typeof ps.link.actionType === "string"
                ? {
                    actionType: ps.link.actionType as NonNullable<
                      ProStyleConfig["link"]
                    >["actionType"],
                  }
                : {}),
              ...(typeof ps.link.popupTitle === "string"
                ? { popupTitle: stripHtmlRisk(ps.link.popupTitle, 120) }
                : {}),
              ...(typeof ps.link.popupBody === "string"
                ? { popupBody: stripHtmlRisk(ps.link.popupBody, 600) }
                : {}),
            },
          }
        : {}),
      ...(isRecord(ps.icon) && typeof ps.icon.name === "string"
        ? {
            icon: {
              name: ps.icon.name.slice(0, 48),
              position:
                ps.icon.position === "right" ||
                ps.icon.position === "top" ||
                ps.icon.position === "center"
                  ? ps.icon.position
                  : "left",
              ...(ps.icon.size !== undefined
                ? { size: clampNum(ps.icon.size, 10, 96, 18) }
                : {}),
              ...(isValidColor(ps.icon.color)
                ? { color: ps.icon.color.trim() }
                : {}),
              ...(isValidColor(ps.icon.badgeBg)
                ? { badgeBg: ps.icon.badgeBg.trim() }
                : {}),
            } satisfies ElementIconConfig,
          }
        : {}),
      ...(ps.bgColor === "transparent" || isValidColor(ps.bgColor)
        ? { bgColor: String(ps.bgColor).trim() }
        : {}),
      ...(ps.borderColor === "transparent" || isValidColor(ps.borderColor)
        ? { borderColor: String(ps.borderColor).trim() }
        : {}),
      ...(ps.borderWidth !== undefined
        ? { borderWidth: clampNum(ps.borderWidth, 0, 24, 0) }
        : {}),
    };
  }

  let layout: ElementLayout | undefined;
  if (isRecord(el.layout)) {
    const validJustify = new Set([
      "flex-start",
      "center",
      "flex-end",
      "space-between",
      "space-around",
    ]);
    const validAlign = new Set(["flex-start", "center", "flex-end", "stretch"]);
    layout = {
      display: el.layout.display === "flex" ? "flex" : "block",
      flexDirection: el.layout.flexDirection === "column" ? "column" : "row",
      justifyContent:
        typeof el.layout.justifyContent === "string" &&
        validJustify.has(el.layout.justifyContent)
          ? (el.layout.justifyContent as ElementLayout["justifyContent"])
          : "flex-start",
      alignItems:
        typeof el.layout.alignItems === "string" &&
        validAlign.has(el.layout.alignItems)
          ? (el.layout.alignItems as ElementLayout["alignItems"])
          : "center",
      gap: clampNum(el.layout.gap, 0, 64, 8),
      padding: clampNum(el.layout.padding, 0, 64, 8),
      flexWrap: el.layout.flexWrap === "wrap" ? "wrap" : "nowrap",
    };
  }

  const responsiveOverrides = sanitizeElementResponsiveOverrides(el.responsiveOverrides);

  return {
    id: el.id as string,
    kind: el.kind as SiteElementKind,
    name: el.name as string,
    x: el.x as number,
    y: el.y as number,
    w: el.w as number,
    h: el.h as number,
    rotation: clampNum(el.rotation, -360, 360, 0),
    opacity: clampNum(el.opacity, 0, 1, 1),
    z: el.z as number,
    locked: Boolean(el.locked),
    hidden: Boolean(el.hidden),
    ...(typeof el.groupId === "string" && SHORT_ID_RE.test(el.groupId)
      ? { groupId: el.groupId }
      : {}),
    ...(isRecord(el.pct)
      ? {
          pct: {
            x: clampNum(el.pct.x, -50, 150, 0),
            y: clampNum(el.pct.y, -50, 150, 0),
            w: clampNum(el.pct.w, 1, 200, 10),
            h: clampNum(el.pct.h, 1, 200, 10),
          },
        }
      : {}),
    ...(isFiniteNum(el.aspectRatio) && el.aspectRatio > 0
      ? { aspectRatio: clampNum(el.aspectRatio, 0.05, 50, 1) }
      : {}),
    ...(el.lockRatio !== undefined ? { lockRatio: Boolean(el.lockRatio) } : {}),
    ...(layout ? { layout } : {}),
    ...(typography ? { typography } : {}),
    ...(proStyle ? { proStyle } : {}),
    ...(anim ? { anim } : {}),
    ...(responsiveOverrides ? { responsiveOverrides } : {}),
    props: sanitizeElementProps(el.kind as SiteElementKind, el.props),
    ...(fx ? { fx } : {}),
  };
}

function validateArtboard(
  ab: unknown,
  path: string,
  errors: string[]
): Artboard | null {
  if (!isRecord(ab)) {
    errors.push(`${path} must be an object`);
    return null;
  }
  if (!isFiniteNum(ab.width) || ab.width <= 0 || ab.width > 10000) {
    errors.push(`${path}.width must be > 0 and <= 10000`);
  }
  if (!isFiniteNum(ab.height) || ab.height <= 0 || ab.height > 10000) {
    errors.push(`${path}.height must be > 0 and <= 10000`);
  }
  if (!Array.isArray(ab.elements)) {
    errors.push(`${path}.elements must be an array`);
    return null;
  }
  if (ab.elements.length > MAX_ELEMENTS_PER_ARTBOARD) {
    errors.push(
      `${path}.elements exceeds limit of ${MAX_ELEMENTS_PER_ARTBOARD}`
    );
  }
  validateBackgroundFields(ab.background, `${path}.background`, errors);
  const elements: SiteElement[] = [];
  for (let i = 0; i < ab.elements.length; i++) {
    const clean = validateElement(
      ab.elements[i],
      `${path}.elements[${i}]`,
      errors
    );
    if (clean) elements.push(clean);
  }
  if (errors.length > 0) return null;

  let guides: Artboard["guides"];
  if (isRecord(ab.guides)) {
    const v = Array.isArray(ab.guides.v)
      ? ab.guides.v
          .filter((n): n is number => isFiniteNum(n))
          .slice(0, 20)
          .map((n) => clampNum(n, 0, 10000, 0))
      : [];
    const h = Array.isArray(ab.guides.h)
      ? ab.guides.h
          .filter((n): n is number => isFiniteNum(n))
          .slice(0, 20)
          .map((n) => clampNum(n, 0, 10000, 0))
      : [];
    if (v.length > 0 || h.length > 0) {
      guides = { v, h };
    }
  }

  let groups: Artboard["groups"];
  if (isRecord(ab.groups)) {
    const cleanGroups: Record<string, { name: string; collapsed?: boolean }> = {};
    for (const [gid, gval] of Object.entries(ab.groups)) {
      if (SHORT_ID_RE.test(gid) && isRecord(gval)) {
        cleanGroups[gid] = {
          name: stripHtmlRisk(gval.name ?? "Group", 80) || "Group",
          collapsed: Boolean(gval.collapsed),
        };
      }
    }
    if (Object.keys(cleanGroups).length > 0) {
      groups = cleanGroups;
    }
  }

  let gridConfig: ArtboardGridConfig | undefined;
  if (isRecord(ab.gridConfig)) {
    gridConfig = {
      enabled: Boolean(ab.gridConfig.enabled),
      size: clampNum(ab.gridConfig.size, 8, 64, 16),
      opacity: clampNum(ab.gridConfig.opacity, 5, 50, 15),
    };
  }

  return {
    width: ab.width as number,
    height: ab.height as number,
    background: sanitizeBackground(ab.background),
    ...(guides ? { guides } : {}),
    ...(groups ? { groups } : {}),
    ...(gridConfig ? { gridConfig } : {}),
    elements,
  };
}

function sanitizeElementResponsiveOverrides(
  raw: unknown
): Partial<Record<ResponsiveBreakpointKey, ResponsiveElementOverride>> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Partial<Record<ResponsiveBreakpointKey, ResponsiveElementOverride>> = {};
  for (const bp of ["mobile", "tablet", "desktop"] as const) {
    const ov = raw[bp];
    if (!isRecord(ov)) continue;
    const clean: ResponsiveElementOverride = {};
    if (isFiniteNum(ov.x)) clean.x = clampNum(ov.x, -10000, 10000, 0);
    if (isFiniteNum(ov.y)) clean.y = clampNum(ov.y, -10000, 10000, 0);
    if (isFiniteNum(ov.w)) clean.w = clampNum(ov.w, 1, 10000, 100);
    if (isFiniteNum(ov.h)) clean.h = clampNum(ov.h, 1, 10000, 40);
    if (isFiniteNum(ov.rotation)) clean.rotation = clampNum(ov.rotation, -360, 360, 0);
    if (isFiniteNum(ov.opacity)) clean.opacity = clampNum(ov.opacity, 0, 1, 1);
    if (typeof ov.hidden === "boolean") clean.hidden = ov.hidden;
    if (isFiniteNum(ov.fontSize)) clean.fontSize = clampNum(ov.fontSize, 6, 400, 16);
    if (isValidColor(ov.color)) clean.color = ov.color.trim();
    if (Object.keys(clean).length > 0) out[bp] = clean;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeSectionResponsiveOverrides(
  raw: unknown
): Partial<Record<ResponsiveBreakpointKey, ResponsiveSectionOverride>> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Partial<Record<ResponsiveBreakpointKey, ResponsiveSectionOverride>> = {};
  for (const bp of ["mobile", "tablet", "desktop"] as const) {
    const ov = raw[bp];
    if (!isRecord(ov)) continue;
    const clean: ResponsiveSectionOverride = {};
    if (isFiniteNum(ov.width)) clean.width = clampNum(ov.width, 240, 10000, 390);
    if (isFiniteNum(ov.height)) clean.height = clampNum(ov.height, 40, 10000, 480);
    if (Object.keys(clean).length > 0) out[bp] = clean;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function validateSection(
  sec: unknown,
  path: string,
  errors: string[]
): SiteSection | null {
  if (!isRecord(sec)) {
    errors.push(`${path} must be an object`);
    return null;
  }
  if (typeof sec.id !== "string" || !SHORT_ID_RE.test(sec.id)) {
    errors.push(`${path}.id must be a short alphanumeric id (1-64 chars)`);
  }
  if (typeof sec.name !== "string") {
    errors.push(`${path}.name must be a string`);
  }
  if (typeof sec.visible !== "boolean") {
    errors.push(`${path}.visible must be boolean`);
  }
  if (sec.kind === "builtin") {
    if (
      typeof sec.builtinType !== "string" ||
      !(sec.builtinType in HOME_SECTION_REGISTRY)
    ) {
      errors.push(`${path}.builtinType is unknown`);
      return null;
    }
    if (errors.length > 0) return null;
    return {
      id: sec.id as string,
      name: sec.name as string,
      visible: Boolean(sec.visible),
      kind: "builtin",
      builtinType: sec.builtinType as SiteSection["builtinType"],
    };
  }
  if (sec.kind === "artboard") {
    if (!isRecord(sec.artboards) || !sec.artboards.mobile) {
      errors.push(`${path}.artboards.mobile is required for artboard sections`);
      return null;
    }
    const mobile = validateArtboard(
      sec.artboards.mobile,
      `${path}.artboards.mobile`,
      errors
    );
    const tablet =
      sec.artboards.tablet !== undefined
        ? validateArtboard(
            sec.artboards.tablet,
            `${path}.artboards.tablet`,
            errors
          )
        : undefined;
    const desktop =
      sec.artboards.desktop !== undefined
        ? validateArtboard(
            sec.artboards.desktop,
            `${path}.artboards.desktop`,
            errors
          )
        : undefined;

    if (errors.length > 0 || !mobile) return null;
    const secOverrides = sanitizeSectionResponsiveOverrides(sec.responsiveOverrides);
    const out: SiteSection = {
      id: sec.id as string,
      name: sec.name as string,
      visible: Boolean(sec.visible),
      kind: "artboard",
      artboards: {
        mobile,
        ...(tablet ? { tablet } : {}),
        ...(desktop ? { desktop } : {}),
      },
      ...(secOverrides ? { responsiveOverrides: secOverrides } : {}),
    };
    if (
      isRecord(sec.origin) &&
      typeof sec.origin.builtinType === "string" &&
      sec.origin.builtinType in HOME_SECTION_REGISTRY
    ) {
      out.origin = {
        builtinType: sec.origin.builtinType as SiteSection["builtinType"] &
          string,
      };
    }
    return out;
  }

  errors.push(`${path}.kind must be 'builtin' or 'artboard'`);
  return null;
}

const VALID_CHROME_KINDS = new Set<ChromeItemKind>([
  "brand",
  "logo",
  "title",
  "subtitle",
  "badge",
  "link",
  "find-me",
  "portal-cta",
  "description",
  "organizer",
  "address",
  "contact-phone",
  "contact-email",
  "social",
  "copyright",
  "back-to-top",
  "custom-text",
]);

function sanitizeChromeBar(raw: unknown): ChromeBarConfig | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return undefined;
  const cleanItems: ChromeLayerItem[] = [];
  for (let i = 0; i < Math.min(raw.items.length, 60); i++) {
    const it = raw.items[i];
    if (!isRecord(it)) continue;
    const id =
      typeof it.id === "string" && SHORT_ID_RE.test(it.id)
        ? it.id
        : `chr_${i + 1}`;
    const kind: ChromeItemKind =
      typeof it.kind === "string" && VALID_CHROME_KINDS.has(it.kind as ChromeItemKind)
        ? (it.kind as ChromeItemKind)
        : "custom-text";
    const safeLink =
      typeof it.href === "string" ? sanitizeLink({ href: it.href }) : undefined;
    const item: ChromeLayerItem = {
      id,
      kind,
      label: stripHtmlRisk(it.label ?? "Item", 600),
      visible: it.visible !== false,
      locked: Boolean(it.locked),
      order: clampNum(it.order, 0, 500, i + 1),
    };
    if (typeof it.sublabel === "string" && it.sublabel.trim()) {
      item.sublabel = stripHtmlRisk(it.sublabel, 200);
    }
    if (safeLink) item.href = safeLink.href;
    if (typeof it.sectionId === "string" && SHORT_ID_RE.test(it.sectionId)) {
      item.sectionId = it.sectionId;
    }
    if (typeof it.moduleKey === "string" && SHORT_ID_RE.test(it.moduleKey)) {
      item.moduleKey = it.moduleKey;
    }
    if (
      it.socialKey === "whatsapp" ||
      it.socialKey === "mail" ||
      it.socialKey === "phone" ||
      it.socialKey === "maps" ||
      it.socialKey === "instagram" ||
      it.socialKey === "youtube"
    ) {
      item.socialKey = it.socialKey;
    }
    if (isValidColor(it.color)) item.color = it.color.trim();
    if (isValidColor(it.bgColor)) item.bgColor = it.bgColor.trim();
    if (isFiniteNum(it.fontSize)) {
      item.fontSize = clampNum(it.fontSize, 8, 64, 14);
    }
    if (typeof it.fontWeight === "string" && VALID_WEIGHTS.has(it.fontWeight)) {
      item.fontWeight = it.fontWeight;
    }
    cleanItems.push(item);
  }

  return {
    visible: raw.visible !== false,
    backgroundColor: isValidColor(raw.backgroundColor)
      ? raw.backgroundColor.trim()
      : "#FFFFFF",
    ...(typeof raw.gradientBg === "string" && raw.gradientBg.trim()
      ? { gradientBg: raw.gradientBg.trim().slice(0, 240) }
      : {}),
    ...(isValidColor(raw.textColor) ? { textColor: raw.textColor.trim() } : {}),
    ...(isFiniteNum(raw.paddingY)
      ? { paddingY: clampNum(raw.paddingY, 8, 96, 28) }
      : {}),
    ...(raw.alignment === "left" || raw.alignment === "center" || raw.alignment === "split"
      ? { alignment: raw.alignment }
      : {}),
    ...(raw.backToTopVisible !== undefined
      ? { backToTopVisible: Boolean(raw.backToTopVisible) }
      : {}),
    ...(typeof raw.logoUrl === "string" && raw.logoUrl.trim()
      ? { logoUrl: sanitizeHref(raw.logoUrl) }
      : {}),
    ...(isFiniteNum(raw.logoSize)
      ? { logoSize: clampNum(raw.logoSize, 20, 140, 44) }
      : {}),
    frosted: raw.frosted !== false,
    blurPx: clampNum(raw.blurPx, 0, 48, 18),
    opacity: clampNum(raw.opacity, 0.1, 1, 0.88),
    accentColor: isValidColor(raw.accentColor)
      ? raw.accentColor.trim()
      : "#0038FF",
    items: cleanItems.sort((a, b) => a.order - b.order),
  };
}

export function validateSiteDocument(
  doc: unknown
): { ok: true; doc: SiteDocument } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!isRecord(doc)) {
    return { ok: false, errors: ["Document must be an object"] };
  }
  if (doc.schema !== 1) {
    errors.push("Document schema must equal 1");
  }
  if (!Array.isArray(doc.sections)) {
    errors.push("Document sections must be an array");
    return { ok: false, errors };
  }
  if (doc.sections.length > MAX_SECTIONS) {
    errors.push(`Document exceeds maximum of ${MAX_SECTIONS} sections`);
  }

  checkStringLengths(doc, "doc", errors);
  validateBackgroundFields(doc.pageBackground, "doc.pageBackground", errors);

  const sections: SiteSection[] = [];
  for (let i = 0; i < doc.sections.length; i++) {
    const clean = validateSection(
      doc.sections[i],
      `doc.sections[${i}]`,
      errors
    );
    if (clean) sections.push(clean);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const sanitizedDoc: SiteDocument = {
    schema: 1,
    sections,
  };

  if (typeof doc.responsiveSyncEnabled === "boolean") {
    sanitizedDoc.responsiveSyncEnabled = doc.responsiveSyncEnabled;
  }

  if (doc.chromeMigrated === true) {
    sanitizedDoc.chromeMigrated = true;
  }

  if (Array.isArray(doc.customFonts)) {
    const cleanFonts = doc.customFonts
      .filter(
        (f): f is { family: string; url: string } =>
          isRecord(f) &&
          typeof f.family === "string" &&
          f.family.trim().length > 0 &&
          typeof f.url === "string" &&
          SAFE_FONT_URL_RE.test(f.url.trim())
      )
      .slice(0, 32)
      .map((f) => ({
        family: f.family.trim().slice(0, 64),
        url: f.url.trim(),
      }));
    if (cleanFonts.length > 0) {
      sanitizedDoc.customFonts = cleanFonts;
    }
  }

  if (doc.pageBackground !== undefined) {
    const bg = sanitizeBackground(doc.pageBackground);
    if (bg) {
      sanitizedDoc.pageBackground = {
        ...bg,
        scroll:
          isRecord(doc.pageBackground) && doc.pageBackground.scroll === "fixed"
            ? "fixed"
            : "normal",
      };
    }
  }

  if (isRecord(doc.chrome)) {
    const navbar = sanitizeChromeBar(doc.chrome.navbar);
    const footer = sanitizeChromeBar(doc.chrome.footer);
    if (navbar || footer) {
      const fallback = buildDefaultChromeConfig();
      sanitizedDoc.chrome = {
        navbar: navbar ?? fallback.navbar,
        footer: footer ?? fallback.footer,
      };
    }
  }

  if (isRecord(doc.brandKit)) {
    const bk = doc.brandKit;
    sanitizedDoc.brandKit = {
      colors: Array.isArray(bk.colors)
        ? bk.colors.filter((c): c is string => isValidColor(c)).slice(0, 24)
        : [],
      fonts: Array.isArray(bk.fonts)
        ? bk.fonts.filter((f): f is string => typeof f === "string").slice(0, 16)
        : [],
      ...(isValidColor(bk.primaryColor) ? { primaryColor: bk.primaryColor.trim() } : {}),
      ...(isValidColor(bk.accentColor) ? { accentColor: bk.accentColor.trim() } : {}),
      ...(isAllowedFontId(bk.defaultFont) ? { defaultFont: String(bk.defaultFont).trim() } : {}),
      ...(isFiniteNum(bk.containerWidth)
        ? { containerWidth: clampNum(bk.containerWidth, 320, 1600, 1280) }
        : {}),
    };
  }

  if (isRecord(doc.seo)) {
    const seo = doc.seo;
    sanitizedDoc.seo = {
      ...(typeof seo.title === "string" ? { title: stripHtmlRisk(seo.title, 120) } : {}),
      ...(typeof seo.description === "string"
        ? { description: stripHtmlRisk(seo.description, 320) }
        : {}),
      ...(typeof seo.ogImage === "string" ? { ogImage: sanitizeHref(seo.ogImage) } : {}),
    };
  }

  return { ok: true, doc: sanitizedDoc };
}
