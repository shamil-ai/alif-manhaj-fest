import type { HomeSectionType } from "@/components/home/sections/registry";

export type SiteSectionKind = "builtin" | "artboard";
export type SiteElementKind =
  | "text"
  | "image"
  | "shape"
  | "path"
  | "draw"
  | "sticker"
  | "smart"
  | "adjustment";

export type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion"
  | "hue"
  | "saturation"
  | "color"
  | "luminosity";

export type Pt = { x: number; y: number };

export interface Gradient {
  stops: { color: string; at: number }[];
  angle: number;
  kind: "linear" | "radial";
}

export interface Effects {
  edgeFeather?: number;
  colorMatch?: {
    enabled: boolean;
    intensity: number;
    sampled?: string;
  };
  contactShadow?: {
    enabled: boolean;
    distance: number;
    softness: number;
    opacity: number;
    angle: number;
  };
  rimLight?: {
    enabled: boolean;
    color: string;
    size: number;
    opacity: number;
    angle: number;
  };
  stroke?: {
    enabled: boolean;
    width: number;
    color: string;
    gradient?: Gradient;
    opacity: number;
  };
  blurRadius?: number;
  tint?: {
    enabled: boolean;
    color: string;
    mode: "multiply" | "color";
    strength: number;
  };
  shadow?: {
    enabled: boolean;
    x: number;
    y: number;
    blur: number;
    spread?: number;
    color: string;
    opacity: number;
  };
  innerShadow?: {
    enabled: boolean;
    x: number;
    y: number;
    blur: number;
    color: string;
  };
  emboss?: {
    enabled: boolean;
    angle: number;
    intensity: number;
    ambient: number;
    specular: number;
    bevel: number;
  };
  reflection?: {
    enabled: boolean;
    offset: number;
    opacity: number;
    fade: number;
  };
  rotate3d?: {
    x: number;
    y: number;
    z?: number;
    perspective: number;
  };
  extrude?: {
    enabled: boolean;
    depth: number;
    darken: number;
    angle?: number;
    color?: string;
    mode: "straight" | "oblique" | "perspective";
    rx: number;
    ry: number;
    rz: number;
  };
  floorShadow?: {
    enabled: boolean;
    opacity: number;
    blur: number;
    expand: number;
    offsetY?: number;
    color?: string;
  };
  glow?: {
    enabled: boolean;
    color: string;
    blur: number;
    opacity: number;
  };
}

export type MaskShape =
  | "circle"
  | "rounded"
  | "triangle"
  | "star"
  | "heart"
  | "hexagon"
  | "diamond";

export interface Adjust {
  exposure?: number;
  brightness?: number;
  contrast?: number;
  highlights?: number;
  shadows?: number;
  whites?: number;
  blacks?: number;
  hue?: number;
  saturation?: number;
  vibrance?: number;
  temperature?: number;
  tint?: number;
  clarity?: number;
  sharpen?: number;
  curve?: { master: Pt[]; r?: Pt[]; g?: Pt[]; b?: Pt[] };
  blur?: {
    mode: "gaussian" | "radial" | "linear";
    amount: number;
    focusSize: number;
    feather: number;
    invert: boolean;
    center: Pt;
    angle: number;
  };
  vignette?: { amount: number; feather: number; color: string; alpha: number };
  noise?: { amount: number; alpha: number; roughness: number };
  stripes?: { opacity: number; repeat: number; angle: number; color: string; alpha?: number };
}

export interface GlassEffectConfig {
  enabled?: boolean;
  presetId?: string;
  backdropCard?: boolean;
  blur?: number;
  transparency?: number;
  bevelShine?: number;
  depth3d?: number;
  glareAngle?: number;
  glareIntensity?: number;
  refraction?: number;
  prismEdge?: number;
  tintColor?: string;
  causticShadow?: number;
  frostedNoise?: number;
}

export interface Fx {
  blend?: { mode: BlendMode };
  adjust?: Adjust;
  effects?: Effects;
  glass?: GlassEffectConfig;
  preset3dId?: string;
  texture?: {
    source: { assetId?: string; path?: string; builtinId?: string };
    maintainRatio: boolean;
    scale: number;
    offset: Pt;
    opacity?: number;
    blendMode?: BlendMode;
  };
  mask?:
    | { kind: "shape"; shape: MaskShape }
    | { kind: "polygon"; points: Pt[] };
  original?: { assetId?: string; path?: string; builtinId?: string };
}

export interface ArtboardBackground {
  color?: string;
  assetId?: string;
  path?: string;
  builtinId?: string;
  fit?: "cover" | "contain";
  opacity?: number;
  position?: { x: number; y: number };
  locked?: boolean;
  overlay?: { color: string; opacity: number };
  fx?: {
    blend?: { mode: BlendMode };
    adjust?: Adjust;
    texture?: Fx["texture"];
  };
}

export interface ElementLayout {
  display?: "block" | "flex";
  flexDirection?: "row" | "column";
  justifyContent?:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around";
  alignItems?: "flex-start" | "center" | "flex-end" | "stretch";
  gap?: number;
  padding?: number;
  flexWrap?: "nowrap" | "wrap";
}

export interface DropCapConfig {
  enabled: boolean;
  lines: 2 | 3 | 4;
  color?: string;
  fontFamily?: string;
  background?: string;
  padding?: number;
  borderRadius?: number;
}

export interface TypographyConfig {
  align: "left" | "center" | "right" | "justify" | "justify-all";
  textTransform: "none" | "uppercase" | "lowercase" | "capitalize" | "small-caps";
  letterSpacing: number;
  lineHeight: number;
  wordSpacing: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  scriptMode: "normal" | "sup" | "sub";
  strokeWidth?: number;
  strokeColor?: string;
  gradientFill?: string;
  textureFillUrl?: string;
  highlightColor?: string;
  curveRadius?: number;
  listStyle?: "none" | "bullet" | "numbered";
  dropCap?: DropCapConfig;
}

export interface ElementIconConfig {
  name: string;
  position: "left" | "right" | "top" | "center";
  size?: number;
  color?: string;
  badgeBg?: string;
}

export interface ProStyleConfig {
  padding: { top: number; right: number; bottom: number; left: number; linked: boolean };
  margin: { top: number; right: number; bottom: number; left: number; linked: boolean };
  borderRadius: { tl: number; tr: number; br: number; bl: number; linked: boolean };
  blendMode:
    | "normal"
    | "multiply"
    | "screen"
    | "overlay"
    | "darken"
    | "lighten"
    | "color-dodge"
    | "color-burn"
    | "soft-light"
    | "hard-light"
    | "difference"
    | "luminosity";
  clipMask: "none" | "circle" | "squircle" | "rounded-rect" | "star" | "hexagon" | "arch" | "blob";
  flipX: boolean;
  flipY: boolean;
  rotate3d: { x: number; y: number; perspective: number };
  adjustments: {
    brightness: number;
    contrast: number;
    saturation: number;
    hue: number;
    warmth: number;
    blur: number;
    vignette: number;
  };
  visibility: { mobile: boolean; desktop: boolean };
  link?: {
    url: string;
    openInNewTab: boolean;
    actionType?: "internal" | "external" | "whatsapp" | "phone" | "email" | "scroll" | "popup";
    popupTitle?: string;
    popupBody?: string;
  };
  icon?: ElementIconConfig;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
}

export interface NavbarConfig {
  title?: string;
  subtitle?: string;
  logoUrl?: string;
  links?: { label: string; href: string }[];
  ctaLabel?: string;
  ctaHref?: string;
  showFindMe?: boolean;
  glassBlur?: number;
  bgColor?: string;
  bgOpacity?: number;
  textColor?: string;
  accentColor?: string;
}

export interface FooterConfig {
  brandTitle?: string;
  brandSubtitle?: string;
  logoUrl?: string;
  venueLine?: string;
  copyright?: string;
  links?: { label: string; href: string }[];
  socials?: {
    whatsapp?: string;
    email?: string;
    phone?: string;
    mapsUrl?: string;
  };
  glassBlur?: number;
  bgColor?: string;
  bgOpacity?: number;
  textColor?: string;
}

export type ResponsiveBreakpointKey = "mobile" | "tablet" | "desktop";

export interface ResponsiveElementOverride {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  rotation?: number;
  opacity?: number;
  hidden?: boolean;
  fontSize?: number;
  color?: string;
}

export interface ResponsiveSectionOverride {
  width?: number;
  height?: number;
}

export interface SiteElement {
  id: string;
  kind: SiteElementKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  z: number;
  locked: boolean;
  hidden: boolean;
  groupId?: string;
  layout?: ElementLayout;
  typography?: TypographyConfig;
  proStyle?: ProStyleConfig;
  pct?: { x: number; y: number; w: number; h: number };
  aspectRatio?: number;
  lockRatio?: boolean;
  responsiveOverrides?: Partial<Record<ResponsiveBreakpointKey, ResponsiveElementOverride>>;
  anim?: {
    type: string;
    delay: number;
    duration: number;
    easing?: string;
    loop?: boolean;
    trigger?: "on-load" | "on-scroll" | "on-hover";
    once: boolean;
  };
  props: Record<string, unknown>;
  fx?: Fx;
}

export interface ArtboardGridConfig {
  enabled?: boolean;
  size?: number;
  opacity?: number;
}

export interface Artboard {
  width: number;
  height: number;
  background?: ArtboardBackground;
  guides?: { v: number[]; h: number[] };
  groups?: Record<string, { name: string; collapsed?: boolean }>;
  gridConfig?: ArtboardGridConfig;
  elements: SiteElement[];
}

export type SiteArtboard = Artboard;

export interface SiteSection {
  id: string;
  name: string;
  visible: boolean;
  kind: SiteSectionKind;
  builtinType?: HomeSectionType;
  origin?: { builtinType: HomeSectionType };
  artboards?: {
    mobile: Artboard;
    tablet?: Artboard;
    desktop?: Artboard;
  };
  responsiveOverrides?: Partial<Record<ResponsiveBreakpointKey, ResponsiveSectionOverride>>;
}

export type ChromeRegion = "navbar" | "footer";

export type ChromeItemKind =
  | "brand"
  | "logo"
  | "title"
  | "subtitle"
  | "badge"
  | "link"
  | "find-me"
  | "portal-cta"
  | "description"
  | "organizer"
  | "address"
  | "contact-phone"
  | "contact-email"
  | "social"
  | "copyright"
  | "back-to-top"
  | "custom-text";

export interface ChromeLayerItem {
  id: string;
  kind: ChromeItemKind;
  label: string;
  sublabel?: string;
  href?: string;
  sectionId?: string;
  moduleKey?: string;
  socialKey?: "whatsapp" | "mail" | "phone" | "maps" | "instagram" | "youtube";
  visible: boolean;
  locked?: boolean;
  color?: string;
  bgColor?: string;
  fontSize?: number;
  fontWeight?: string;
  order: number;
}

export interface ChromeBarConfig {
  visible: boolean;
  backgroundColor?: string;
  gradientBg?: string;
  textColor?: string;
  paddingY?: number;
  alignment?: "left" | "center" | "split";
  backToTopVisible?: boolean;
  logoUrl?: string;
  logoSize?: number;
  frosted?: boolean;
  blurPx?: number;
  opacity?: number;
  accentColor?: string;
  items: ChromeLayerItem[];
}

export interface SiteChromeConfig {
  navbar: ChromeBarConfig;
  footer: ChromeBarConfig;
}

export interface CustomFontEntry {
  family: string;
  url: string;
}

export interface SiteDocument {
  schema: 1;
  sections: SiteSection[];
  responsiveSyncEnabled?: boolean;
  pageBackground?: ArtboardBackground & { scroll?: "normal" | "fixed" };
  chrome?: SiteChromeConfig;
  chromeMigrated?: boolean;
  customFonts?: CustomFontEntry[];
  brandKit?: {
    colors: string[];
    fonts: string[];
    primaryColor?: string;
    accentColor?: string;
    defaultFont?: string;
    containerWidth?: number;
  };
  seo?: {
    title?: string;
    description?: string;
    ogImage?: string;
  };
}

export interface SitePageRow {
  id: string;
  tenant_id: string;
  slug: string;
  title: string | null;
  published_version_id: string | null;
  created_at: string;
  updated_at: string;
}

export type SiteVersionStatus = "draft" | "published" | "archived";

export interface SitePageVersionRow {
  id: string;
  page_id: string;
  tenant_id: string;
  version_no: number;
  status: SiteVersionStatus;
  document: SiteDocument;
  note: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteAssetRow {
  id: string;
  tenant_id: string;
  storage_path: string;
  mime: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  alt: string | null;
  created_by: string | null;
  created_at: string;
}
