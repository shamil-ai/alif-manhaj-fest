import { lazy } from "react";
import {
  AlignIcon,
  BlendTabIcon,
  CropIcon,
  EditIcon,
  GridIcon,
  ImageIcon,
  LayersIcon,
  MonitorSmartphone,
  MoveIcon,
  Palette,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  TextTabIcon,
  Upload,
} from "@/components/editor/icons";
import {
  createDefaultElement,
  ungroupInDoc,
  updateArtboardInDoc,
} from "@/components/editor/editorHelpers";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  registerTool as rawRegisterTool,
  type EditorTool,
  type ToolContext,
} from "./registry";
import { EDITOR_ICONS, type EditorIconKey } from "@/components/editor/editorIcons";

const TOOL_ICON_KEYS: Record<string, EditorIconKey> = {
  // Pages
  "pages.switch": "pages.switch",
  "pages.add": "pages.add",
  "pages.setup": "pages.height",
  "pages.chrome": "chrome.navbar",
  "pages.brandKit": "site.brandKit",
  "pages.layers": "pages.layers",
  "pages.responsive": "pages.responsive",

  // Text (Add)
  "text.addText": "text.addText",
  "text.addHeading": "text.addHeading",
  "text.addSubheading": "text.addSubheading",
  "text.addBody": "text.addBody",
  "text.addCaption": "text.addCaption",
  "text.quotes": "text.quotes",

  // Text (Selected)
  "text.edit": "text.edit",
  "text.font": "text.font",
  "text.color": "text.color",
  "text.format": "text.style",
  "text.spacing": "text.spacing",
  "text.effects": "text.effects",
  "text.anim": "text.anim",
  "text.position": "text.position",
  "text.ungroup": "action.ungroup",
  "txt.textOnPath": "text.onPath",

  // Elements (Add)
  "el.addImage": "el.addImage",
  "el.shapes": "el.addRect",
  "el.stickers": "el.stickers",
  "el.drawHub": "el.draw",
  "el.widgets": "site.widgets",
  "el.gallery": "el.gallery",

  // Image (Selected)
  "img.replace": "img.replace",
  "img.crop": "img.crop",
  "img.cutout": "img.eraseColor",
  "img.style": "img.radius",

  // Shape / Smart / Vector (Selected)
  "shape.type": "shape.type",
  "shape.fill": "shape.fill",
  "shape.stroke": "shape.stroke",
  "smart.edit": "smart.edit",
  "smart.style": "el.proStyle",
  "path.editDraw": "el.draw",
  "path.bezierProps": "path.bezierProps",
  "sticker.style": "el.iconColor",

  // Shared Element Hubs
  "el.effects": "fx.glass",
  "el.anim": "anim.panel",
  "el.position": "el.align",
  "el.ungroup": "action.ungroup",

  // Canvas
  "canvas.bg": "canvas.color",
  "canvas.size": "canvas.size",
  "canvas.gridRulers": "canvas.gridRulers",
  "canvas.transparent": "canvas.transparent",
  "canvas.brandKit": "site.globalTheme",

  // Adjust
  "adjust.light": "adjust.light",
  "adjust.color": "adjust.color",
  "adjust.curve": "adjust.curve",
  "adjust.blur": "adjust.blur",
  "adjust.effects": "adjust.effects",
  "adjust.layer": "adjust.layer",

  // Blend
  "blend.mode": "blend.mode",
  "blend.feather": "blend.feather",
  "blend.colorMatch": "blend.colorMatch",
  "blend.contactShadow": "blend.contactShadow",
  "blend.rimLight": "blend.rimLight",
};

function registerTool(tool: EditorTool): void {
  const mappedKey = TOOL_ICON_KEYS[tool.id];
  const meta = mappedKey ? EDITOR_ICONS[mappedKey] : undefined;
  rawRegisterTool(
    meta
      ? {
          ...tool,
          icon: meta.component,
          iconColor: meta.color,
          iconBgTint: meta.bgTint,
        }
      : tool
  );
}

// Grouped Mobile Hubs
const TextFontHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.TextFontHubDrawer })));
const TextColorHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.TextColorHubDrawer })));
const TextFormatHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.TextFormatHubDrawer })));
const TextSpacingHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.TextSpacingHubDrawer })));
const TextEffectsHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.TextEffectsHubDrawer })));
const AddShapeHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.AddShapeHubDrawer })));
const VectorCreateHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.VectorCreateHubDrawer })));
const AddWidgetHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.AddWidgetHubDrawer })));
const ImageCropHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ImageCropHubDrawer })));
const ImageCutoutHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ImageCutoutHubDrawer })));
const ImageStyleHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ImageStyleHubDrawer })));
const ShapeFormHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ShapeFormHubDrawer })));
const ShapeFillHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ShapeFillHubDrawer })));
const ShapeBorderHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ShapeBorderHubDrawer })));
const SmartEditHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.SmartEditHubDrawer })));
const PathEditHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.PathEditHubDrawer })));
const StickerStyleHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.StickerStyleHubDrawer })));
const ElementEffectsHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ElementEffectsHubDrawer })));
const ElementArrangeHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.ElementArrangeHubDrawer })));
const PageAddHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.PageAddHubDrawer })));
const PageSetupHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.PageSetupHubDrawer })));
const SiteChromeHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.SiteChromeHubDrawer })));
const CanvasBgHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.CanvasBgHubDrawer })));
const CanvasGridHubDrawer = lazy(() => import("./drawers/GroupedDrawers").then((m) => ({ default: m.CanvasGridHubDrawer })));

// Direct Single-Purpose Drawers
const PagesManagerDrawer = lazy(() => import("./drawers/PageDrawers").then((m) => ({ default: m.PagesManagerDrawer })));
const TextQuotesDrawer = lazy(() => import("./drawers/TextProDrawers").then((m) => ({ default: m.TextQuotesDrawer })));
const StickersDrawer = lazy(() => import("./drawers/VectorDrawers").then((m) => ({ default: m.StickersDrawer })));
const DrawDrawer = lazy(() => import("./drawers/VectorDrawers").then((m) => ({ default: m.DrawDrawer })));
const TextOnPathDrawer = lazy(() => import("./drawers/VectorDrawers").then((m) => ({ default: m.TextOnPathDrawer })));
const AnimDrawer = lazy(() => import("./drawers/CanvaDrawers").then((m) => ({ default: m.AnimDrawer })));
const ProStyleDrawer = lazy(() => import("./drawers/ProStyleDrawer").then((m) => ({ default: m.ProStyleDrawer })));
const CanvasSizeDrawer = lazy(() => import("./drawers/CanvasDrawers").then((m) => ({ default: m.CanvasSizeDrawer })));
const BrandKitDrawer = lazy(() => import("@/editor/modules/brand-kit/BrandKitDrawer").then((m) => ({ default: m.BrandKitDrawer })));

const AdjustLightDrawer = lazy(() => import("./drawers/AdjustDrawers").then((m) => ({ default: m.AdjustLightDrawer })));
const AdjustColorDrawer = lazy(() => import("./drawers/AdjustDrawers").then((m) => ({ default: m.AdjustColorDrawer })));
const AdjustCurveDrawer = lazy(() => import("./drawers/AdjustDrawers").then((m) => ({ default: m.AdjustCurveDrawer })));
const AdjustBlurDrawer = lazy(() => import("./drawers/AdjustDrawers").then((m) => ({ default: m.AdjustBlurDrawer })));
const AdjustEffectsDrawer = lazy(() => import("./drawers/AdjustDrawers").then((m) => ({ default: m.AdjustEffectsDrawer })));
const AdjustmentLayerDrawer = lazy(() => import("./drawers/AdjustmentLayerDrawer").then((m) => ({ default: m.AdjustmentLayerDrawer })));

const BlendModeDrawer = lazy(() => import("./drawers/BlendDrawers").then((m) => ({ default: m.BlendModeDrawer })));
const EdgeFeatherDrawer = lazy(() => import("./drawers/BlendDrawers").then((m) => ({ default: m.EdgeFeatherDrawer })));
const ColorMatchDrawer = lazy(() => import("./drawers/BlendDrawers").then((m) => ({ default: m.ColorMatchDrawer })));
const ContactShadowDrawer = lazy(() => import("./drawers/BlendDrawers").then((m) => ({ default: m.ContactShadowDrawer })));
const RimLightDrawer = lazy(() => import("./drawers/BlendDrawers").then((m) => ({ default: m.RimLightDrawer })));

function addTextPreset(
  ctx: ToolContext,
  preset: "text" | "heading" | "subheading" | "body" | "caption",
  label: string
) {
  const resolved = ctx.ensureEditableArtboard();
  if (!resolved) return;
  const { section: sec, artboard: ab } = resolved;
  const el = createDefaultElement(preset, ab);
  ctx.commit("Add " + label, (d) =>
    updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
      ...curAb,
      elements: [...curAb.elements, el],
    }))
  );
  ctx.selectElement(sec.id, el.id);
}

let registered = false;

export function registerAllTools(): void {
  if (registered) return;
  registered = true;

  // ==========================================
  // 1. PAGES TAB (clean unified page tools)
  // ==========================================
  registerTool({ id: "pages.switch", tab: "pages", label: "Pages", icon: LayersIcon, order: 10, appliesTo: "page", kind: "drawer", Drawer: PagesManagerDrawer });
  registerTool({ id: "pages.add", tab: "pages", label: "Add", icon: Plus, order: 20, appliesTo: "page", kind: "drawer", Drawer: PageAddHubDrawer });
  registerTool({ id: "pages.setup", tab: "pages", label: "Setup", icon: SlidersHorizontal, order: 30, appliesTo: "page", kind: "drawer", Drawer: PageSetupHubDrawer });
  registerTool({ id: "pages.chrome", tab: "pages", label: "Nav/Footer", icon: SlidersHorizontal, order: 40, appliesTo: "page", kind: "drawer", Drawer: SiteChromeHubDrawer });
  registerTool({ id: "pages.brandKit", tab: "pages", label: "Brand", icon: Palette, order: 50, appliesTo: "page", kind: "drawer", Drawer: BrandKitDrawer });
  registerTool({ id: "pages.layers", tab: "pages", label: "Layers", icon: LayersIcon, order: 60, appliesTo: "page", kind: "action", run: (ctx) => ctx.onOpenLayers() });
  registerTool({ id: "pages.responsive", tab: "pages", label: "Check", icon: MonitorSmartphone, order: 70, appliesTo: "page", kind: "action", run: (ctx) => ctx.onToggleResponsivePanel?.() });

  // ==========================================
  // 2. TEXT TAB — ADD MODE (6 clean buttons)
  // ==========================================
  const noTextSelected = (ctx: ToolContext) =>
    ctx.htmlMode
      ? !ctx.selectedHtmlElement?.isTextEditable
      : !ctx.selectedElement ||
        (ctx.selectedElement.kind !== "text" && ctx.selectedElement.kind !== "path");

  registerTool({ id: "text.addText", tab: "text", label: "Add Text", icon: TextTabIcon, order: 10, appliesTo: noTextSelected, kind: "action", run: (ctx) => addTextPreset(ctx, "text", "Text") });
  registerTool({ id: "text.addHeading", tab: "text", label: "Heading", icon: TextTabIcon, order: 20, appliesTo: noTextSelected, kind: "action", run: (ctx) => addTextPreset(ctx, "heading", "Heading") });
  registerTool({ id: "text.addSubheading", tab: "text", label: "Subhead", icon: TextTabIcon, order: 30, appliesTo: noTextSelected, kind: "action", run: (ctx) => addTextPreset(ctx, "subheading", "Subheading") });
  registerTool({ id: "text.addBody", tab: "text", label: "Body", icon: TextTabIcon, order: 40, appliesTo: noTextSelected, kind: "action", run: (ctx) => addTextPreset(ctx, "body", "Body") });
  registerTool({ id: "text.addCaption", tab: "text", label: "Caption", icon: TextTabIcon, order: 50, appliesTo: noTextSelected, kind: "action", run: (ctx) => addTextPreset(ctx, "caption", "Caption") });
  registerTool({ id: "text.quotes", tab: "text", label: "Quotes", icon: Sparkles, order: 60, appliesTo: noTextSelected, kind: "drawer", Drawer: TextQuotesDrawer });

  // ==========================================
  // 3. TEXT TAB — TEXT SELECTED (8 clean buttons)
  // ==========================================
  registerTool({ id: "text.edit", tab: "text", label: "Edit", icon: EditIcon, order: 10, appliesTo: ["text"], kind: "action", run: (ctx) => ctx.selectedElement && ctx.onStartEditText(ctx.selectedElement.id) });
  registerTool({ id: "text.font", tab: "text", label: "Font", icon: TextTabIcon, order: 20, appliesTo: ["text"], kind: "drawer", Drawer: TextFontHubDrawer });
  registerTool({ id: "text.color", tab: "text", label: "Colour", icon: Palette, order: 30, appliesTo: ["text"], kind: "drawer", Drawer: TextColorHubDrawer });
  registerTool({ id: "text.format", tab: "text", label: "Format", icon: AlignIcon, order: 40, appliesTo: ["text"], kind: "drawer", Drawer: TextFormatHubDrawer });
  registerTool({ id: "text.spacing", tab: "text", label: "Spacing", icon: SlidersHorizontal, order: 50, appliesTo: ["text"], kind: "drawer", Drawer: TextSpacingHubDrawer });
  registerTool({ id: "text.effects", tab: "text", label: "Effects", icon: Sparkles, order: 60, appliesTo: ["text"], kind: "drawer", Drawer: TextEffectsHubDrawer });
  registerTool({ id: "text.anim", tab: "text", label: "Animate", icon: Sparkles, order: 70, appliesTo: ["text"], kind: "drawer", Drawer: AnimDrawer });
  registerTool({ id: "text.position", tab: "text", label: "Position", icon: MoveIcon, order: 80, appliesTo: ["text"], kind: "drawer", Drawer: ElementArrangeHubDrawer });
  registerTool({
    id: "text.ungroup",
    tab: "text",
    label: "Ungroup",
    icon: LayersIcon,
    order: 90,
    appliesTo: (ctx) => ctx.selectedElement?.kind === "text" && Boolean(ctx.selectedElement.groupId),
    kind: "action",
    run: (ctx) => {
      const gid = ctx.selectedElement?.groupId;
      const sec = ctx.selectedSection;
      if (!gid || !sec) return;
      ctx.commit("Ungroup", (d) => ungroupInDoc(d, sec.id, ctx.breakpoint, gid));
      useEditorStore.getState().enterGroup(null);
      ctx.onShowToast("Ungrouped elements");
    },
  });

  // Text on Path when a Bezier Path is selected
  registerTool({ id: "txt.textOnPath", tab: "text", label: "On Path", icon: TextTabIcon, order: 10, appliesTo: ["path"], kind: "drawer", Drawer: TextOnPathDrawer });

  // ==========================================
  // 4. ELEMENTS TAB — ADD MODE (6 clean buttons)
  // ==========================================
  registerTool({ id: "el.addImage", tab: "elements", label: "Image", icon: Upload, order: 10, appliesTo: "none", kind: "action", run: (ctx) => ctx.onOpenAssetPicker("insert") });
  registerTool({ id: "el.shapes", tab: "elements", label: "Shapes", icon: Square, order: 20, appliesTo: "none", kind: "drawer", Drawer: AddShapeHubDrawer });
  registerTool({ id: "el.stickers", tab: "elements", label: "Stickers", icon: Sparkles, order: 30, appliesTo: "none", kind: "drawer", Drawer: StickersDrawer });
  registerTool({ id: "el.drawHub", tab: "elements", label: "Draw", icon: EditIcon, order: 40, appliesTo: "none", kind: "drawer", Drawer: VectorCreateHubDrawer });
  registerTool({ id: "el.widgets", tab: "elements", label: "Widgets", icon: Sparkles, order: 50, appliesTo: "none", kind: "drawer", Drawer: AddWidgetHubDrawer });
  registerTool({ id: "el.gallery", tab: "elements", label: "Gallery", icon: ImageIcon, order: 60, appliesTo: "none", kind: "action", run: (ctx) => ctx.onOpenAssetPicker("insert") });

  // ==========================================
  // 5. ELEMENTS TAB — IMAGE SELECTED (7 clean buttons)
  // ==========================================
  registerTool({ id: "img.replace", tab: "elements", label: "Replace", icon: RefreshCw, order: 10, appliesTo: ["image"], kind: "action", run: (ctx) => ctx.onOpenAssetPicker("replace-image") });
  registerTool({ id: "img.crop", tab: "elements", label: "Crop", icon: CropIcon, order: 20, appliesTo: ["image"], kind: "drawer", Drawer: ImageCropHubDrawer });
  registerTool({ id: "img.cutout", tab: "elements", label: "Cutout", icon: Sparkles, order: 30, appliesTo: ["image"], kind: "drawer", Drawer: ImageCutoutHubDrawer });
  registerTool({ id: "img.style", tab: "elements", label: "Style", icon: Square, order: 40, appliesTo: ["image"], kind: "drawer", Drawer: ImageStyleHubDrawer });

  // ==========================================
  // 6. ELEMENTS TAB — SHAPE SELECTED (6 clean buttons)
  // ==========================================
  registerTool({ id: "shape.type", tab: "elements", label: "Shape", icon: Square, order: 10, appliesTo: ["shape"], kind: "drawer", Drawer: ShapeFormHubDrawer });
  registerTool({ id: "shape.fill", tab: "elements", label: "Fill", icon: Palette, order: 20, appliesTo: ["shape"], kind: "drawer", Drawer: ShapeFillHubDrawer });
  registerTool({ id: "shape.stroke", tab: "elements", label: "Border", icon: Square, order: 30, appliesTo: ["shape"], kind: "drawer", Drawer: ShapeBorderHubDrawer });

  // ==========================================
  // 7. ELEMENTS TAB — SMART / STICKER / PATH / DRAW
  // ==========================================
  registerTool({ id: "smart.edit", tab: "elements", label: "Edit", icon: Sparkles, order: 10, appliesTo: ["smart"], kind: "drawer", Drawer: SmartEditHubDrawer });
  registerTool({ id: "smart.style", tab: "elements", label: "Style", icon: SlidersHorizontal, order: 20, appliesTo: ["smart"], kind: "drawer", Drawer: ProStyleDrawer });
  registerTool({ id: "path.editDraw", tab: "elements", label: "Draw", icon: EditIcon, order: 10, appliesTo: ["draw"], kind: "drawer", Drawer: DrawDrawer });
  registerTool({ id: "path.bezierProps", tab: "elements", label: "Path", icon: Sparkles, order: 10, appliesTo: ["path"], kind: "drawer", Drawer: PathEditHubDrawer });
  registerTool({ id: "sticker.style", tab: "elements", label: "Style", icon: Palette, order: 15, appliesTo: ["sticker", "path", "draw"], kind: "drawer", Drawer: StickerStyleHubDrawer });

  // Shared tail for all non-text elements
  registerTool({ id: "el.effects", tab: "elements", label: "Effects", icon: Sparkles, order: 60, appliesTo: ["image", "shape", "sticker", "smart", "path", "draw"], kind: "drawer", Drawer: ElementEffectsHubDrawer });
  registerTool({ id: "el.anim", tab: "elements", label: "Animate", icon: Sparkles, order: 70, appliesTo: ["image", "shape", "sticker", "smart", "path", "draw"], kind: "drawer", Drawer: AnimDrawer });
  registerTool({ id: "el.position", tab: "elements", label: "Position", icon: AlignIcon, order: 80, appliesTo: ["image", "shape", "sticker", "smart", "path", "draw"], kind: "drawer", Drawer: ElementArrangeHubDrawer });
  registerTool({
    id: "el.ungroup",
    tab: "elements",
    label: "Ungroup",
    icon: LayersIcon,
    order: 90,
    appliesTo: (ctx) =>
      Boolean(ctx.selectedElement && ctx.selectedElement.kind !== "text" && ctx.selectedElement.groupId),
    kind: "action",
    run: (ctx) => {
      const gid = ctx.selectedElement?.groupId;
      const sec = ctx.selectedSection;
      if (!gid || !sec) return;
      ctx.commit("Ungroup", (d) => ungroupInDoc(d, sec.id, ctx.breakpoint, gid));
      useEditorStore.getState().enterGroup(null);
      ctx.onShowToast("Ungrouped elements");
    },
  });

  // ==========================================
  // 8. CANVAS TAB (5 clean buttons)
  // ==========================================
  registerTool({ id: "canvas.bg", tab: "canvas", label: "Background", icon: Palette, order: 10, appliesTo: "page", kind: "drawer", Drawer: CanvasBgHubDrawer });
  registerTool({ id: "canvas.size", tab: "canvas", label: "Size", icon: SlidersHorizontal, order: 20, appliesTo: "page", kind: "drawer", Drawer: CanvasSizeDrawer });
  registerTool({ id: "canvas.gridRulers", tab: "canvas", label: "Grid", icon: GridIcon, order: 30, appliesTo: "page", kind: "drawer", Drawer: CanvasGridHubDrawer });
  registerTool({
    id: "canvas.transparent",
    tab: "canvas",
    label: "Clear BG",
    icon: Square,
    order: 40,
    appliesTo: "page",
    kind: "action",
    run: (ctx) => {
      if (ctx.selectedSection?.kind === "artboard") {
        ctx.commit("Transparent section background", (d) =>
          updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => ({
            ...ab,
            background: { ...ab.background, color: "transparent", path: undefined, assetId: undefined, builtinId: undefined },
          }))
        );
      } else {
        ctx.commit("Transparent page background", (d) => ({
          ...d,
          pageBackground: { ...(d.pageBackground ?? {}), color: "transparent", path: undefined, assetId: undefined, builtinId: undefined },
        }));
      }
      ctx.onShowToast("Background cleared");
    },
  });
  registerTool({ id: "canvas.brandKit", tab: "canvas", label: "Theme", icon: Palette, order: 50, appliesTo: "page", kind: "drawer", Drawer: BrandKitDrawer });

  // ==========================================
  // 9. ADJUST TAB (6 clean buttons)
  // ==========================================
  registerTool({ id: "adjust.light", tab: "adjust", label: "Light", icon: SlidersHorizontal, order: 10, appliesTo: "page", kind: "drawer", Drawer: AdjustLightDrawer });
  registerTool({ id: "adjust.color", tab: "adjust", label: "Color", icon: Palette, order: 20, appliesTo: "page", kind: "drawer", Drawer: AdjustColorDrawer });
  registerTool({ id: "adjust.curve", tab: "adjust", label: "Curve", icon: SlidersHorizontal, order: 30, appliesTo: "page", kind: "drawer", Drawer: AdjustCurveDrawer });
  registerTool({ id: "adjust.blur", tab: "adjust", label: "Blur", icon: SlidersHorizontal, order: 40, appliesTo: "page", kind: "drawer", Drawer: AdjustBlurDrawer });
  registerTool({ id: "adjust.effects", tab: "adjust", label: "Effects", icon: Sparkles, order: 50, appliesTo: "page", kind: "drawer", Drawer: AdjustEffectsDrawer });
  registerTool({ id: "adjust.layer", tab: "adjust", label: "Adj Layer", icon: LayersIcon, order: 60, appliesTo: "page", kind: "drawer", Drawer: AdjustmentLayerDrawer });

  // ==========================================
  // 10. BLEND TAB (5 clean buttons)
  // ==========================================
  registerTool({ id: "blend.mode", tab: "blend", label: "Mode", icon: BlendTabIcon, order: 10, appliesTo: "page", kind: "drawer", Drawer: BlendModeDrawer });
  registerTool({ id: "blend.feather", tab: "blend", label: "Feather", icon: SlidersHorizontal, order: 20, appliesTo: ["image", "shape"], kind: "drawer", Drawer: EdgeFeatherDrawer });
  registerTool({ id: "blend.colorMatch", tab: "blend", label: "Match", icon: Palette, order: 30, appliesTo: ["image", "shape"], kind: "drawer", Drawer: ColorMatchDrawer });
  registerTool({ id: "blend.contactShadow", tab: "blend", label: "Shadow", icon: Sparkles, order: 40, appliesTo: ["image", "shape"], kind: "drawer", Drawer: ContactShadowDrawer });
  registerTool({ id: "blend.rimLight", tab: "blend", label: "Rim Light", icon: Sparkles, order: 50, appliesTo: ["image", "shape"], kind: "drawer", Drawer: RimLightDrawer });
}
