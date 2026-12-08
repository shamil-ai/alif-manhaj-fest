import React, {
  Component,
  Suspense,
  lazy,
  useState,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { DrawerProps, ToolContext } from "@/components/editor/tools/registry";
import {
  cloneElementWithOffset,
  cloneSectionWithFreshIds,
  createDefaultElement,
  deleteGroupInDoc,
  duplicateGroupInDoc,
  getActiveTargetIds,
  isWholeGroupActive,
  ungroupInDoc,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import {
  Circle,
  CropIcon,
  EditIcon,
  Maximize2,
  Minus,
  MousePointerClick,
  Radio,
  RotateCcw,
  SpinningLoader,
  Square,
  Ungroup,
} from "@/components/editor/icons";
import { getEditorIcon } from "@/components/editor/editorIcons";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  DrawerPillButton,
  DrawerSectionLabel,
} from "@/components/editor/tools/drawers/DrawerPrimitives";

// Lazy-loaded existing drawers (100% preserved)
const PagesManagerDrawer = lazy(() => import("./PageDrawers").then((m) => ({ default: m.PagesManagerDrawer })));
const PageRenameDrawer = lazy(() => import("./PageDrawers").then((m) => ({ default: m.PageRenameDrawer })));
const PageHeightDrawer = lazy(() => import("./PageDrawers").then((m) => ({ default: m.PageHeightDrawer })));
const PageAddPresetDrawer = lazy(() => import("./PageDrawers").then((m) => ({ default: m.PageAddPresetDrawer })));

const PositionDrawer = lazy(() => import("./SharedElementDrawers").then((m) => ({ default: m.PositionDrawer })));
const RelativePositionDrawer = lazy(() => import("./SharedElementDrawers").then((m) => ({ default: m.RelativePositionDrawer })));
const OpacityDrawer = lazy(() => import("./SharedElementDrawers").then((m) => ({ default: m.OpacityDrawer })));
const RotateDrawer = lazy(() => import("./SharedElementDrawers").then((m) => ({ default: m.RotateDrawer })));
const LinkDrawer = lazy(() => import("./SharedElementDrawers").then((m) => ({ default: m.LinkDrawer })));

const TextSizeDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextSizeDrawer })));
const TextColorDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextColorDrawer })));
const TextFontDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextFontDrawer })));
const TextSpacingDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextSpacingDrawer })));
const TextLineHeightDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextLineHeightDrawer })));
const TextShadowDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextShadowDrawer })));
const TextAutoHeightDrawer = lazy(() => import("./TextDrawers").then((m) => ({ default: m.TextAutoHeightDrawer })));

const CanvaTextStylesDrawer = lazy(() => import("./CanvaTextGroupedDrawers").then((m) => ({ default: m.CanvaTextStylesDrawer })));
const CanvaTextFormatDrawer = lazy(() => import("./CanvaTextGroupedDrawers").then((m) => ({ default: m.CanvaTextFormatDrawer })));
const CanvaTextAdvancedDrawer = lazy(() => import("./CanvaTextGroupedDrawers").then((m) => ({ default: m.CanvaTextAdvancedDrawer })));

const TextPaddingDrawer = lazy(() => import("./TextProDrawers").then((m) => ({ default: m.TextPaddingDrawer })));
const TextHighlightDrawer = lazy(() => import("./TextProDrawers").then((m) => ({ default: m.TextHighlightDrawer })));
const TextCurveDrawer = lazy(() => import("./TextProDrawers").then((m) => ({ default: m.TextCurveDrawer })));

const TextShadowProDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.TextShadowProDrawer })));
const InnerShadowDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.InnerShadowDrawer })));
const EmbossDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.EmbossDrawer })));
const Rotate3dDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.Rotate3dDrawer })));
const Extrude3dDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.Extrude3dDrawer })));
const ReflectionDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.ReflectionDrawer })));
const GlowDrawer = lazy(() => import("./TextEffectsDrawers").then((m) => ({ default: m.GlowDrawer })));

const ImageRelativeSizeDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ImageRelativeSizeDrawer })));
const ImageFlipDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ImageFlipDrawer })));
const ImageRadiusDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ImageRadiusDrawer })));
const ImageShadowDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ImageShadowDrawer })));
const ImageAltTextDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ImageAltTextDrawer })));
const ShapeFillDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ShapeFillDrawer })));
const ShapeStrokeDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ShapeStrokeDrawer })));
const ShapeRadiusDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.ShapeRadiusDrawer })));
const SmartElementDrawer = lazy(() => import("./ElementDrawers").then((m) => ({ default: m.SmartElementDrawer })));

const ShapeTypeDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.ShapeTypeDrawer })));
const ShapeBlurDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.ShapeBlurDrawer })));
const TextureDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.TextureDrawer })));
const MaskDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.MaskDrawer })));
const ImageTintDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.ImageTintDrawer })));
const ImageStrokeDrawer = lazy(() => import("./ShapeProDrawers").then((m) => ({ default: m.ImageStrokeDrawer })));

const ImageCropPresetsDrawer = lazy(() => import("./ImageProDrawers").then((m) => ({ default: m.ImageCropPresetsDrawer })));
const ImageEraserDrawer = lazy(() => import("./ImageProDrawers").then((m) => ({ default: m.ImageEraserDrawer })));
const ImageEraseColorDrawer = lazy(() => import("./ImageProDrawers").then((m) => ({ default: m.ImageEraseColorDrawer })));
const ImageCompressDrawer = lazy(() => import("./ImageProDrawers").then((m) => ({ default: m.ImageCompressDrawer })));

const CanvasColorDrawer = lazy(() => import("./CanvasDrawers").then((m) => ({ default: m.CanvasColorDrawer })));
const CanvasGradientDrawer = lazy(() => import("./CanvasDrawers").then((m) => ({ default: m.CanvasGradientDrawer })));
const CanvasImageDrawer = lazy(() => import("./CanvasDrawers").then((m) => ({ default: m.CanvasImageDrawer })));
const CanvasFitFocusDrawer = lazy(() => import("./CanvasDrawers").then((m) => ({ default: m.CanvasFitFocusDrawer })));
const CanvasOverlayDrawer = lazy(() => import("./CanvasDrawers").then((m) => ({ default: m.CanvasOverlayDrawer })));

const TemplatesDrawer = lazy(() => import("./CanvaDrawers").then((m) => ({ default: m.TemplatesDrawer })));
const GuidesDrawer = lazy(() => import("./CanvaDrawers").then((m) => ({ default: m.GuidesDrawer })));
const ArrowDrawer = lazy(() => import("./VectorDrawers").then((m) => ({ default: m.ArrowDrawer })));
const DrawDrawer = lazy(() => import("./VectorDrawers").then((m) => ({ default: m.DrawDrawer })));
const BezierDrawer = lazy(() => import("./VectorDrawers").then((m) => ({ default: m.BezierDrawer })));
const BezierPathPropsDrawer = lazy(() => import("./VectorDrawers").then((m) => ({ default: m.BezierPathPropsDrawer })));
const TextOnPathDrawer = lazy(() => import("./VectorDrawers").then((m) => ({ default: m.TextOnPathDrawer })));

const FontUploadDrawer = lazy(() => import("./FontUploadDrawer").then((m) => ({ default: m.FontUploadDrawer })));
const GridRulersDrawer = lazy(() => import("./GridRulersDrawer").then((m) => ({ default: m.GridRulersDrawer })));
const ResponsiveLayoutDrawer = lazy(() => import("./ResponsiveLayoutDrawer").then((m) => ({ default: m.ResponsiveLayoutDrawer })));
const NavbarEditorDrawer = lazy(() => import("./SiteChromeDrawer").then((m) => ({ default: m.NavbarEditorDrawer })));
const FooterEditorDrawer = lazy(() => import("./SiteChromeDrawer").then((m) => ({ default: m.FooterEditorDrawer })));
const NavbarPresetsDrawer = lazy(() => import("./SiteChromePresetsDrawer").then((m) => ({ default: m.NavbarPresetsDrawer })));
const FooterPresetsDrawer = lazy(() => import("./SiteChromePresetsDrawer").then((m) => ({ default: m.FooterPresetsDrawer })));
const VisualEffectsDrawer = lazy(() => import("./VisualEffectsDrawer").then((m) => ({ default: m.VisualEffectsDrawer })));
const AlignmentDrawer = lazy(() => import("./AlignmentDrawer").then((m) => ({ default: m.AlignmentDrawer })));
const TypographyDrawer = lazy(() => import("./TypographyDrawer").then((m) => ({ default: m.TypographyDrawer })));
const ProStyleDrawer = lazy(() => import("./ProStyleDrawer").then((m) => ({ default: m.ProStyleDrawer })));
const IconColorDrawer = lazy(() => import("./IconColorDrawer").then((m) => ({ default: m.IconColorDrawer })));

const NudgePadDrawer = lazy(() => import("@/editor/modules/alignment-snap/NudgePadDrawer").then((m) => ({ default: m.NudgePadDrawer })));
const TextIconListDrawer = lazy(() => import("@/editor/modules/text-studio/TextStudioDrawers").then((m) => ({ default: m.TextIconListDrawer })));
const TextEffectsStudioDrawer = lazy(() => import("@/editor/modules/text-studio/TextStudioDrawers").then((m) => ({ default: m.TextEffectsStudioDrawer })));
const SectionPresetsDrawer = lazy(() => import("@/editor/modules/site-builder/SiteBuilderDrawers").then((m) => ({ default: m.SectionPresetsDrawer })));
const WidgetsDrawer = lazy(() => import("@/editor/modules/site-builder/SiteBuilderDrawers").then((m) => ({ default: m.WidgetsDrawer })));
const ClickActionsDrawer = lazy(() => import("@/editor/modules/site-builder/SiteBuilderDrawers").then((m) => ({ default: m.ClickActionsDrawer })));
const ResponsiveViewDrawer = lazy(() => import("@/editor/modules/site-builder/SiteBuilderDrawers").then((m) => ({ default: m.ResponsiveViewDrawer })));

interface SubTabSpec {
  id: string;
  label: string;
  render: (ctx: ToolContext) => ReactNode;
}

class SubTabErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <View className="p-3 rounded-xl border border-[#333333] bg-[#121212]">
          <Text className="text-xs font-bold text-[#FFFFFF]">
            Could not load this option. Try switching sub-tabs.
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

function LazyWrap({
  Comp,
  ctx,
}: {
  Comp: LazyExoticComponent<ComponentType<DrawerProps>>;
  ctx: ToolContext;
}) {
  return (
    <Suspense
      fallback={
        <View className="py-4 flex-row items-center justify-center gap-2">
          <SpinningLoader size={15} color="#FFFFFF" />
          <Text className="text-xs font-semibold text-[#A1A1AA]">
            Loading...
          </Text>
        </View>
      }
    >
      <Comp ctx={ctx} />
    </Suspense>
  );
}

function HubShell({
  ctx,
  tabs,
  initialTab,
}: {
  ctx: ToolContext;
  tabs: SubTabSpec[];
  initialTab?: string;
}) {
  const [activeId, setActiveId] = useState(initialTab ?? tabs[0]?.id ?? "");
  const current = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <View className="gap-3">
      {tabs.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingBottom: 2 }}
        >
          {tabs.map((t) => {
            const active = current?.id === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={(e) => {
                  e.stopPropagation();
                  setActiveId(t.id);
                }}
                className={
                  "min-h-[34px] px-3 rounded-full border items-center justify-center " +
                  (active
                    ? "bg-[#FFFFFF] border-[#FFFFFF]"
                    : "bg-[#121212] border-[#262626]")
                }
              >
                <Text
                  className={
                    "text-[11px] font-extrabold " +
                    (active ? "text-[#000000]" : "text-[#A1A1AA]")
                  }
                >
                  {t?.label ?? ""}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {current && (
        <SubTabErrorBoundary key={current.id}>
          <View className="gap-3">{current.render(ctx)}</View>
        </SubTabErrorBoundary>
      )}
    </View>
  );
}

function addPreset(
  ctx: ToolContext,
  preset:
    | "rect"
    | "ellipse"
    | "line"
    | "cta-button"
    | "live-status",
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
  ctx.closeDrawer(true);
}

// ==========================================
// 1. TEXT HUBS
// ==========================================
export function TextFontHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "font", label: "Fonts", render: (c) => <LazyWrap Comp={TextFontDrawer} ctx={c} /> },
        { id: "styles", label: "Text Styles", render: (c) => <LazyWrap Comp={CanvaTextStylesDrawer} ctx={c} /> },
        {
          id: "size",
          label: "Size",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={TextSizeDrawer} ctx={c} />
              <LazyWrap Comp={TextAutoHeightDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "upload", label: "Upload Font", render: (c) => <LazyWrap Comp={FontUploadDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function TextColorHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "color", label: "Colour", render: (c) => <LazyWrap Comp={TextColorDrawer} ctx={c} /> },
        { id: "highlight", label: "Highlight", render: (c) => <LazyWrap Comp={TextHighlightDrawer} ctx={c} /> },
        { id: "texture", label: "Texture", render: (c) => <LazyWrap Comp={TextureDrawer} ctx={c} /> },
        { id: "icon", label: "Icon Badge", render: (c) => <LazyWrap Comp={IconColorDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function TextFormatHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "format", label: "Format", render: (c) => <LazyWrap Comp={CanvaTextFormatDrawer} ctx={c} /> },
        { id: "lists", label: "Icon Lists", render: (c) => <LazyWrap Comp={TextIconListDrawer} ctx={c} /> },
        { id: "typo", label: "Pro Type", render: (c) => <LazyWrap Comp={TypographyDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function TextSpacingHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "advanced", label: "Spacing & Anchor", render: (c) => <LazyWrap Comp={CanvaTextAdvancedDrawer} ctx={c} /> },
        {
          id: "padding",
          label: "Padding & Line",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={TextPaddingDrawer} ctx={c} />
              <LazyWrap Comp={TextSpacingDrawer} ctx={c} />
              <LazyWrap Comp={TextLineHeightDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "curve", label: "Curve", render: (c) => <LazyWrap Comp={TextCurveDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function TextEffectsHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "presets", label: "Presets", render: (c) => <LazyWrap Comp={TextEffectsStudioDrawer} ctx={c} /> },
        {
          id: "shadow",
          label: "Shadow",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={TextShadowDrawer} ctx={c} />
              <LazyWrap Comp={TextShadowProDrawer} ctx={c} />
              <LazyWrap Comp={InnerShadowDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "glow",
          label: "Glow & Emboss",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={GlowDrawer} ctx={c} />
              <LazyWrap Comp={EmbossDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "3d",
          label: "3D & Glass",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={VisualEffectsDrawer} ctx={c} />
              <LazyWrap Comp={Extrude3dDrawer} ctx={c} />
              <LazyWrap Comp={Rotate3dDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "reflect",
          label: "Reflect & Mask",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={ReflectionDrawer} ctx={c} />
              <LazyWrap Comp={MaskDrawer} ctx={c} />
            </View>
          ),
        },
      ]}
    />
  );
}

// ==========================================
// 2. ELEMENTS ADD HUBS
// ==========================================
export function AddShapeHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "basic",
          label: "Basic Shapes",
          render: (c) => (
            <View className="gap-2">
              <DrawerSectionLabel>Tap to insert shape</DrawerSectionLabel>
              <View className="flex-row flex-wrap gap-2">
                <DrawerPillButton label="Rectangle" icon={Square} onPress={() => addPreset(c, "rect", "Rectangle")} />
                <DrawerPillButton label="Circle / Ellipse" icon={Circle} onPress={() => addPreset(c, "ellipse", "Ellipse")} />
                <DrawerPillButton label="Divider Line" icon={Minus} onPress={() => addPreset(c, "line", "Line")} />
              </View>
            </View>
          ),
        },
        { id: "arrow", label: "Arrow", render: (c) => <LazyWrap Comp={ArrowDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function VectorCreateHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "draw", label: "Freehand Draw", render: (c) => <LazyWrap Comp={DrawDrawer} ctx={c} /> },
        { id: "bezier", label: "Bezier Pen", render: (c) => <LazyWrap Comp={BezierDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function AddWidgetHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "quick",
          label: "Quick Smart",
          render: (c) => (
            <View className="gap-2">
              <DrawerSectionLabel>Festival Interactive Blocks</DrawerSectionLabel>
              <View className="flex-row flex-wrap gap-2">
                <DrawerPillButton label="CTA Button" icon={MousePointerClick} onPress={() => addPreset(c, "cta-button", "Button")} />
                <DrawerPillButton label="Live Status" icon={Radio} onPress={() => addPreset(c, "live-status", "Live Data")} />
              </View>
            </View>
          ),
        },
        { id: "widgets", label: "Site Widgets", render: (c) => <LazyWrap Comp={WidgetsDrawer} ctx={c} /> },
      ]}
    />
  );
}

// ==========================================
// 3. IMAGE HUBS
// ==========================================
export function ImageCropHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "ratios",
          label: "Crop & Ratios",
          render: (c) => (
            <View className="gap-3">
              <View className="flex-row flex-wrap gap-2">
                <DrawerPillButton
                  active
                  label="Free Crop"
                  icon={CropIcon}
                  onPress={() => {
                    if (c.selectedElement) {
                      c.closeDrawer(true);
                      c.onStartCrop(c.selectedElement.id);
                    }
                  }}
                />
                <DrawerPillButton
                  label="Fit Frame"
                  icon={Maximize2}
                  onPress={() => {
                    if (!c.selectedElement || !c.selectedSection) return;
                    c.commit("Fit frame to image", (d) =>
                      updateElementInDoc(d, c.selectedSection!.id, c.breakpoint, c.selectedElement!.id, (cur) =>
                        cur.kind === "image" ? { ...cur, props: { ...cur.props, fit: "contain" } } : cur
                      )
                    );
                  }}
                />
                <DrawerPillButton
                  label="Reset Crop"
                  icon={RotateCcw}
                  onPress={() => {
                    if (!c.selectedElement || !c.selectedSection) return;
                    c.commit("Reset crop", (d) =>
                      updateElementInDoc(d, c.selectedSection!.id, c.breakpoint, c.selectedElement!.id, (cur) =>
                        cur.kind === "image" ? { ...cur, props: { ...cur.props, crop: undefined, focus: { x: 50, y: 50 }, zoom: 1 } } : cur
                      )
                    );
                  }}
                />
              </View>
              <LazyWrap Comp={ImageCropPresetsDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "flip", label: "Flip", render: (c) => <LazyWrap Comp={ImageFlipDrawer} ctx={c} /> },
        { id: "size", label: "Size %", render: (c) => <LazyWrap Comp={ImageRelativeSizeDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ImageCutoutHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "bg", label: "BG Remove", render: (c) => <LazyWrap Comp={ImageEraseColorDrawer} ctx={c} /> },
        { id: "eraser", label: "Eraser", render: (c) => <LazyWrap Comp={ImageEraserDrawer} ctx={c} /> },
        { id: "mask", label: "Mask", render: (c) => <LazyWrap Comp={MaskDrawer} ctx={c} /> },
        { id: "compress", label: "Compress", render: (c) => <LazyWrap Comp={ImageCompressDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ImageStyleHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "frame",
          label: "Radius & Border",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={ImageRadiusDrawer} ctx={c} />
              <LazyWrap Comp={ImageStrokeDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "tint",
          label: "Tint & Texture",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={ImageTintDrawer} ctx={c} />
              <LazyWrap Comp={TextureDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "icon", label: "Icon", render: (c) => <LazyWrap Comp={IconColorDrawer} ctx={c} /> },
        {
          id: "pro",
          label: "Pro & Alt",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={ProStyleDrawer} ctx={c} />
              <LazyWrap Comp={ImageAltTextDrawer} ctx={c} />
            </View>
          ),
        },
      ]}
    />
  );
}

// ==========================================
// 4. SHAPE, SMART, PATH & SHARED ELEMENT HUBS
// ==========================================
export function ShapeFormHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "type", label: "Shape Form", render: (c) => <LazyWrap Comp={ShapeTypeDrawer} ctx={c} /> },
        {
          id: "radius",
          label: "Radius & Blur",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={ShapeRadiusDrawer} ctx={c} />
              <LazyWrap Comp={ShapeBlurDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "mask", label: "Mask", render: (c) => <LazyWrap Comp={MaskDrawer} ctx={c} /> },
        { id: "flex", label: "Flex Layout", render: (c) => <LazyWrap Comp={ResponsiveLayoutDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ShapeFillHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "fill", label: "Fill", render: (c) => <LazyWrap Comp={ShapeFillDrawer} ctx={c} /> },
        { id: "texture", label: "Texture", render: (c) => <LazyWrap Comp={TextureDrawer} ctx={c} /> },
        { id: "icon", label: "Icon", render: (c) => <LazyWrap Comp={IconColorDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ShapeBorderHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "stroke", label: "Stroke", render: (c) => <LazyWrap Comp={ShapeStrokeDrawer} ctx={c} /> },
        { id: "pro", label: "Pro Style", render: (c) => <LazyWrap Comp={ProStyleDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function SmartEditHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "config", label: "Configure", render: (c) => <LazyWrap Comp={SmartElementDrawer} ctx={c} /> },
        { id: "icon", label: "Icon & Color", render: (c) => <LazyWrap Comp={IconColorDrawer} ctx={c} /> },
        { id: "flex", label: "Flex Layout", render: (c) => <LazyWrap Comp={ResponsiveLayoutDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function PathEditHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "path", label: "Path Props", render: (c) => <LazyWrap Comp={BezierPathPropsDrawer} ctx={c} /> },
        { id: "top", label: "Text on Path", render: (c) => <LazyWrap Comp={TextOnPathDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function StickerStyleHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "icon", label: "Icon & Color", render: (c) => <LazyWrap Comp={IconColorDrawer} ctx={c} /> },
        { id: "pro", label: "Pro Style", render: (c) => <LazyWrap Comp={ProStyleDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ElementEffectsHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "glass", label: "3D & Glass", render: (c) => <LazyWrap Comp={VisualEffectsDrawer} ctx={c} /> },
        {
          id: "shadow",
          label: "Shadow",
          render: (c) => (
            <View className="gap-3">
              {c.selectedElement?.kind === "image" && <LazyWrap Comp={ImageShadowDrawer} ctx={c} />}
              <LazyWrap Comp={TextShadowProDrawer} ctx={c} />
              <LazyWrap Comp={InnerShadowDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "glow",
          label: "Glow & Outline",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={GlowDrawer} ctx={c} />
              <LazyWrap Comp={EmbossDrawer} ctx={c} />
              {c.selectedElement?.kind !== "shape" && (
                <LazyWrap Comp={ImageStrokeDrawer} ctx={c} />
              )}
            </View>
          ),
        },
        {
          id: "3d",
          label: "3D Tilt",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={Rotate3dDrawer} ctx={c} />
              <LazyWrap Comp={Extrude3dDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "reflect", label: "Reflect", render: (c) => <LazyWrap Comp={ReflectionDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function ElementArrangeHubDrawer({ ctx }: DrawerProps) {
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  const enterGroup = useEditorStore((s) => s.enterGroup);
  const wholeGroup = isWholeGroupActive(ctx.activeArtboard, ctx.selectedElement, enteredGroupId);
  const groupId = ctx.selectedElement?.groupId;

  const bringFront = () => {
    if (!ctx.selectedElement || !ctx.selectedSection || !ctx.activeArtboard) return;
    const targetIds = new Set(getActiveTargetIds(ctx.activeArtboard, ctx.selectedElement, enteredGroupId));
    ctx.commit("Bring to front", (d) =>
      updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => {
        const rest = ab.elements.filter((e) => !targetIds.has(e.id));
        const targets = ab.elements.filter((e) => targetIds.has(e.id));
        const merged = [...rest, ...targets];
        return { ...ab, elements: merged.map((el, i) => ({ ...el, z: i + 1 })) };
      })
    );
  };

  const sendBack = () => {
    if (!ctx.selectedElement || !ctx.selectedSection || !ctx.activeArtboard) return;
    const targetIds = new Set(getActiveTargetIds(ctx.activeArtboard, ctx.selectedElement, enteredGroupId));
    ctx.commit("Send to back", (d) =>
      updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => {
        const targets = ab.elements.filter((e) => targetIds.has(e.id));
        const rest = ab.elements.filter((e) => !targetIds.has(e.id));
        const merged = [...targets, ...rest];
        return { ...ab, elements: merged.map((el, i) => ({ ...el, z: i + 1 })) };
      })
    );
  };

  const duplicateEl = () => {
    if (!ctx.selectedElement || !ctx.selectedSection || !ctx.activeArtboard) return;
    if (wholeGroup && groupId) {
      let createdElId: string | null = null;
      ctx.commit("Duplicate group", (d) => {
        const res = duplicateGroupInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, groupId);
        createdElId = res.firstElementId;
        return res.doc;
      });
      if (createdElId) ctx.selectElement(ctx.selectedSection.id, createdElId);
      return;
    }
    const maxZ = ctx.activeArtboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const clone = cloneElementWithOffset(ctx.selectedElement, maxZ);
    ctx.commit("Duplicate element", (d) =>
      updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => ({
        ...ab,
        elements: [...ab.elements, clone],
      }))
    );
    ctx.selectElement(ctx.selectedSection.id, clone.id);
  };

  const toggleLock = () => {
    if (!ctx.selectedElement || !ctx.selectedSection || !ctx.activeArtboard) return;
    const targetIds = new Set(getActiveTargetIds(ctx.activeArtboard, ctx.selectedElement, enteredGroupId));
    const nextLocked = !ctx.selectedElement.locked;
    ctx.commit(nextLocked ? "Lock" : "Unlock", (d) =>
      updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => ({
        ...ab,
        elements: ab.elements.map((e) =>
          targetIds.has(e.id) ? { ...e, locked: nextLocked } : e
        ),
      }))
    );
  };

  const toggleVisibility = () => {
    if (!ctx.selectedElement || !ctx.selectedSection || !ctx.activeArtboard) return;
    const targetIds = new Set(getActiveTargetIds(ctx.activeArtboard, ctx.selectedElement, enteredGroupId));
    const nextHidden = !ctx.selectedElement.hidden;
    ctx.commit(nextHidden ? "Hide layer" : "Show layer", (d) =>
      updateArtboardInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, (ab) => ({
        ...ab,
        elements: ab.elements.map((e) =>
          targetIds.has(e.id) ? { ...e, hidden: nextHidden } : e
        ),
      }))
    );
    if (nextHidden) ctx.selectElement(ctx.selectedSection.id, null);
  };

  const handleUngroup = () => {
    if (!groupId || !ctx.selectedSection) return;
    ctx.commit("Ungroup", (d) =>
      ungroupInDoc(d, ctx.selectedSection!.id, ctx.breakpoint, groupId)
    );
    enterGroup(null);
    ctx.onShowToast("Group ungrouped into editable elements");
  };

  const deleteEl = () => {
    if (!ctx.selectedElement || !ctx.selectedSection) return;
    const secId = ctx.selectedSection.id;
    if (wholeGroup && groupId) {
      ctx.commit("Delete group", (d) =>
        deleteGroupInDoc(d, secId, ctx.breakpoint, groupId)
      );
      ctx.selectElement(secId, null);
      ctx.closeDrawer(true);
      return;
    }
    const id = ctx.selectedElement.id;
    ctx.commit("Delete element", (d) =>
      updateArtboardInDoc(d, secId, ctx.breakpoint, (ab) => ({
        ...ab,
        elements: ab.elements.filter((e) => e.id !== id),
      }))
    );
    ctx.selectElement(secId, null);
    ctx.closeDrawer(true);
  };

  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "arrange",
          label: "Arrange",
          render: (c) => (
            <View className="gap-3">
              <View className="flex-row flex-wrap gap-2">
                {wholeGroup && groupId && (
                  <DrawerPillButton
                    label="Edit Children"
                    icon={EditIcon}
                    active
                    onPress={() => {
                      enterGroup(groupId);
                      c.closeDrawer(true);
                    }}
                  />
                )}
                {groupId && (
                  <DrawerPillButton label="Ungroup" icon={Ungroup} onPress={handleUngroup} />
                )}
                <DrawerPillButton label="To Front" icon={getEditorIcon("el.bringFront")} onPress={bringFront} />
                <DrawerPillButton label="To Back" icon={getEditorIcon("el.sendBack")} onPress={sendBack} />
                <DrawerPillButton label="Duplicate" icon={getEditorIcon("el.duplicate")} onPress={duplicateEl} />
                <DrawerPillButton
                  label={ctx.selectedElement?.locked ? "Unlock" : "Lock"}
                  icon={getEditorIcon(ctx.selectedElement?.locked ? "action.unlock" : "action.lock")}
                  onPress={toggleLock}
                />
                <DrawerPillButton
                  label={ctx.selectedElement?.hidden ? "Show" : "Hide"}
                  icon={getEditorIcon(ctx.selectedElement?.hidden ? "action.visible" : "action.hidden")}
                  onPress={toggleVisibility}
                />
                <DrawerPillButton danger label="Delete" icon={getEditorIcon("action.delete")} onPress={deleteEl} />
              </View>
              <LazyWrap Comp={RelativePositionDrawer} ctx={c} />
              <LazyWrap Comp={PositionDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "align",
          label: "Align & Nudge",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={NudgePadDrawer} ctx={c} />
              <LazyWrap Comp={AlignmentDrawer} ctx={c} />
            </View>
          ),
        },
        {
          id: "transform",
          label: "Opacity & Rotate",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={OpacityDrawer} ctx={c} />
              <LazyWrap Comp={RotateDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "style", label: "Box Style", render: (c) => <LazyWrap Comp={ProStyleDrawer} ctx={c} /> },
        {
          id: "link",
          label: "Link & Action",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={LinkDrawer} ctx={c} />
              <LazyWrap Comp={ClickActionsDrawer} ctx={c} />
            </View>
          ),
        },
      ]}
    />
  );
}

// ==========================================
// 5. PAGES & CANVAS HUBS
// ==========================================
export function PageAddHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "blank", label: "Blank Page", render: (c) => <LazyWrap Comp={PageAddPresetDrawer} ctx={c} /> },
        { id: "sections", label: "Sections", render: (c) => <LazyWrap Comp={SectionPresetsDrawer} ctx={c} /> },
        { id: "templates", label: "Templates", render: (c) => <LazyWrap Comp={TemplatesDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function PageSetupHubDrawer({ ctx }: DrawerProps) {
  const moveSection = (delta: -1 | 1) => {
    const sec = ctx.selectedSection;
    if (!sec) return;
    ctx.commit(delta < 0 ? "Move page up" : "Move page down", (d) => {
      const idx = d.sections.findIndex((s) => s.id === sec.id);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= d.sections.length) return d;
      const next = [...d.sections];
      [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
      return { ...d, sections: next };
    });
  };

  const duplicateSection = () => {
    const sec = ctx.selectedSection;
    if (!sec) return;
    const clone = cloneSectionWithFreshIds(sec);
    ctx.commit("Duplicate section", (d) => ({ ...d, sections: [...d.sections, clone] }));
    ctx.selectSection(clone.id);
  };

  const deleteSection = () => {
    const sec = ctx.selectedSection;
    if (!sec || ctx.doc.sections.length <= 1) {
      ctx.onShowToast("Cannot delete the last page");
      return;
    }
    ctx.commit("Delete page", (d) => ({
      ...d,
      sections: d.sections.filter((s) => s.id !== sec.id),
    }));
    ctx.selectSection(ctx.doc.sections.find((s) => s.id !== sec.id)?.id ?? null);
  };

  return (
    <HubShell
      ctx={ctx}
      tabs={[
        {
          id: "section",
          label: "Section",
          render: (c) => (
            <View className="gap-3">
              <View className="flex-row flex-wrap gap-2">
                <DrawerPillButton label="Move Up" icon={getEditorIcon("pages.moveUp")} onPress={() => moveSection(-1)} />
                <DrawerPillButton label="Move Down" icon={getEditorIcon("pages.moveDown")} onPress={() => moveSection(1)} />
                <DrawerPillButton label="Duplicate" icon={getEditorIcon("el.duplicate")} onPress={duplicateSection} />
                <DrawerPillButton danger label="Delete" icon={getEditorIcon("action.delete")} onPress={deleteSection} />
              </View>
              <LazyWrap Comp={PageRenameDrawer} ctx={c} />
              <LazyWrap Comp={PageHeightDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "viewport", label: "Viewport", render: (c) => <LazyWrap Comp={ResponsiveViewDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function SiteChromeHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "nav-presets", label: "Navbar Presets", render: (c) => <LazyWrap Comp={NavbarPresetsDrawer} ctx={c} /> },
        { id: "footer-presets", label: "Footer Presets", render: (c) => <LazyWrap Comp={FooterPresetsDrawer} ctx={c} /> },
        { id: "navbar", label: "Nav Layers", render: (c) => <LazyWrap Comp={NavbarEditorDrawer} ctx={c} /> },
        { id: "footer", label: "Footer Layers", render: (c) => <LazyWrap Comp={FooterEditorDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function CanvasBgHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "color", label: "Color", render: (c) => <LazyWrap Comp={CanvasColorDrawer} ctx={c} /> },
        { id: "gradient", label: "Gradient", render: (c) => <LazyWrap Comp={CanvasGradientDrawer} ctx={c} /> },
        {
          id: "image",
          label: "Image",
          render: (c) => (
            <View className="gap-3">
              <LazyWrap Comp={CanvasImageDrawer} ctx={c} />
              <LazyWrap Comp={CanvasFitFocusDrawer} ctx={c} />
            </View>
          ),
        },
        { id: "texture", label: "Texture", render: (c) => <LazyWrap Comp={TextureDrawer} ctx={c} /> },
        { id: "overlay", label: "Overlay", render: (c) => <LazyWrap Comp={CanvasOverlayDrawer} ctx={c} /> },
      ]}
    />
  );
}

export function CanvasGridHubDrawer({ ctx }: DrawerProps) {
  return (
    <HubShell
      ctx={ctx}
      tabs={[
        { id: "grid", label: "Grid & Rulers", render: (c) => <LazyWrap Comp={GridRulersDrawer} ctx={c} /> },
        { id: "guides", label: "Guides", render: (c) => <LazyWrap Comp={GuidesDrawer} ctx={c} /> },
      ]}
    />
  );
}
