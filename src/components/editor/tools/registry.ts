import type { ComponentType, ForwardRefExoticComponent, LazyExoticComponent } from "react";
import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import type {
  SiteArtboard,
  SiteDocument,
  SiteElement,
  SiteSection,
} from "@/lib/siteEditor/types";
import type { EditorBreakpoint } from "@/components/editor/useEditorStore";
import type { SelectedHtmlElementInfo } from "@/lib/siteEditor/htmlBridge";

export type AssetPickerMode =
  | "insert"
  | "replace-image"
  | "artboard-bg"
  | "page-bg"
  | "texture-element"
  | "texture-section-bg"
  | "texture-page-bg";

export type EditorTab =
  | "pages"
  | "text"
  | "elements"
  | "canvas"
  | "adjust"
  | "animations"
  | "blend"
  | "siteBuilder";

export interface ToolContext {
  htmlMode?: boolean;
  selectedHtmlElement?: SelectedHtmlElementInfo | null;
  doc: SiteDocument;
  breakpoint: EditorBreakpoint;
  selection: {
    sectionId: string | null;
    elementId: string | null;
  };
  selectedSection: SiteSection | undefined;
  selectedElement: SiteElement | undefined;
  activeArtboard: SiteArtboard | undefined;
  commit: (
    label: string,
    producer: (doc: SiteDocument) => SiteDocument,
    coalesceKey?: string
  ) => void;
  preview: (producer: (doc: SiteDocument) => SiteDocument) => void;
  selectSection: (sectionId: string | null) => void;
  selectElement: (sectionId: string | null, elementId: string | null) => void;
  setClipboard: (el: SiteElement | null) => void;
  openDrawer: (toolId: string) => void;
  closeDrawer: (apply?: boolean) => void;
  onOpenAssetPicker: (mode: AssetPickerMode) => void;
  onStartCrop: (elementId: string) => void;
  onStartEditText: (elementId: string) => void;
  onShowToast: (text: string, href?: string) => void;
  onOpenLayers: () => void;
  onToggleResponsivePanel?: () => void;
  keepRatio: boolean;
  onToggleKeepRatio: () => void;
  homeData?: HomeDataContextValue;
  ensureEditableArtboard: () => {
    section: SiteSection;
    artboard: SiteArtboard;
  } | null;
}

export interface DrawerProps {
  ctx: ToolContext;
}

export type EditorIconComponent =
  | ComponentType<{ size?: number; color?: string }>
  | ForwardRefExoticComponent<any>;

export interface EditorTool {
  id: string;
  tab: EditorTab;
  label: string;
  icon: EditorIconComponent;
  iconColor?: string;
  iconBgTint?: string;
  order: number;
  appliesTo:
    | "none"
    | "page"
    | SiteElement["kind"][]
    | ((ctx: ToolContext) => boolean);
  kind: "action" | "drawer";
  run?: (ctx: ToolContext) => void;
  Drawer?: LazyExoticComponent<ComponentType<DrawerProps>>;
}

const registry = new Map<string, EditorTool>();

export function registerTool(tool: EditorTool): void {
  registry.set(tool.id, tool);
}

const TOOL_ID_ALIASES: Record<string, string> = {
  "pages.height": "pages.setup",
  "pages.rename": "pages.setup",
  "pages.templates": "pages.add",
  "chrome.navbar": "pages.chrome",
  "chrome.footer": "pages.chrome",
  "site.navbar": "pages.chrome",
  "site.footer": "pages.chrome",
  "site.brandKit": "pages.brandKit",
  "site.globalTheme": "pages.brandKit",
  "site.addSection": "pages.add",
  "site.widgets": "el.widgets",
  "site.responsive": "pages.setup",
  "text.size": "text.font",
  "text.styles": "text.font",
  "text.customFont": "text.font",
  "text.highlight": "text.color",
  "text.texture": "text.color",
  "text.typography": "text.format",
  "text.iconList": "text.format",
  "text.advanced": "text.spacing",
  "text.lineHeight": "text.spacing",
  "text.padding": "text.spacing",
  "text.curve": "text.spacing",
  "text.shadow": "text.effects",
  "text.shadowPro": "text.effects",
  "text.glass3d": "text.effects",
  "text.effectsStudio": "text.effects",
  "text.nudge": "text.position",
  "text.alignObj": "text.position",
  "text.opacity": "text.position",
  "text.rotate": "text.position",
  "text.link": "text.position",
  "text.linkAction": "text.position",
  "text.proStyle": "text.position",
  "img.cropPresets": "img.crop",
  "img.flip": "img.crop",
  "img.relSize": "img.crop",
  "img.eraser": "img.cutout",
  "img.eraseColor": "img.cutout",
  "img.mask": "img.cutout",
  "img.compress": "img.cutout",
  "img.radius": "img.style",
  "img.stroke": "img.style",
  "img.tint": "img.style",
  "img.texture": "img.style",
  "img.shadow": "el.effects",
  "el.shadowPro": "el.effects",
  "el.glass3d": "el.effects",
  "el.rotate3d": "el.effects",
  "el.extrude3d": "el.effects",
  "el.reflection": "el.effects",
  "el.align": "el.position",
  "el.nudge": "el.position",
  "el.proStyle": "el.position",
  "el.linkAction": "el.position",
  "shape.radius": "shape.type",
  "shape.blur": "shape.type",
  "shape.mask": "shape.type",
  "shape.texture": "shape.fill",
  "canvas.color": "canvas.bg",
  "canvas.gradient": "canvas.bg",
  "canvas.image": "canvas.bg",
  "canvas.fitFocus": "canvas.bg",
  "canvas.overlay": "canvas.bg",
  "canvas.texture": "canvas.bg",
  "canvas.guides": "canvas.gridRulers",
};

export function getToolById(id: string): EditorTool | undefined {
  return registry.get(id) ?? registry.get(TOOL_ID_ALIASES[id] ?? "");
}

export function toolApplies(tool: EditorTool, ctx: ToolContext): boolean {
  const { appliesTo } = tool;
  if (typeof appliesTo === "function") {
    return appliesTo(ctx);
  }
  if (ctx.htmlMode) {
    const sel = ctx.selectedHtmlElement;
    if (appliesTo === "none") {
      return !sel;
    }
    if (appliesTo === "page") {
      return true;
    }
    if (Array.isArray(appliesTo)) {
      if (!sel) return false;
      if (appliesTo.includes("text") && sel.isTextEditable) return true;
      if (appliesTo.includes("image") && (sel.isImage || Boolean(sel.bgImageUrl))) return true;
      if (appliesTo.includes("shape") && !sel.isImage) return true;
      return false;
    }
    return false;
  }
  if (appliesTo === "none") {
    return !ctx.selectedElement;
  }
  if (appliesTo === "page") {
    return Boolean(ctx.selectedSection);
  }
  if (Array.isArray(appliesTo)) {
    return Boolean(
      ctx.selectedElement && appliesTo.includes(ctx.selectedElement.kind)
    );
  }
  return false;
}

export function getToolsFor(tab: EditorTab, ctx: ToolContext): EditorTool[] {
  const out: EditorTool[] = [];
  for (const tool of registry.values()) {
    if (tool.tab === tab && toolApplies(tool, ctx)) {
      out.push(tool);
    }
  }
  out.sort((a, b) => a.order - b.order);
  return out;
}
