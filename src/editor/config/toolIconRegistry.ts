import type { EditorIconComponent } from "@/components/editor/tools/registry";

import Icon_nav_home from "lucide-react-native/dist/esm/icons/house.js";
import Icon_action_add from "lucide-react-native/dist/esm/icons/circle-plus.js";
import Icon_action_save from "lucide-react-native/dist/esm/icons/save.js";
import Icon_action_publish from "lucide-react-native/dist/esm/icons/rocket.js";
import Icon_action_preview from "lucide-react-native/dist/esm/icons/eye.js";
import Icon_action_openLive from "lucide-react-native/dist/esm/icons/external-link.js";
import Icon_action_undo from "lucide-react-native/dist/esm/icons/undo-2.js";
import Icon_action_redo from "lucide-react-native/dist/esm/icons/redo-2.js";
import Icon_action_layers from "lucide-react-native/dist/esm/icons/layers.js";
import Icon_action_history from "lucide-react-native/dist/esm/icons/history.js";
import Icon_action_grid from "lucide-react-native/dist/esm/icons/grid-3x3.js";
import Icon_action_more from "lucide-react-native/dist/esm/icons/ellipsis-vertical.js";
import Icon_action_zoom from "lucide-react-native/dist/esm/icons/zoom-in.js";
import Icon_action_rulers from "lucide-react-native/dist/esm/icons/ruler.js";
import Icon_action_pasteStyle from "lucide-react-native/dist/esm/icons/clipboard-paste.js";
import Icon_action_unlock from "lucide-react-native/dist/esm/icons/lock-open.js";
import Icon_action_visible from "lucide-react-native/dist/esm/icons/scan-eye.js";
import Icon_action_hidden from "lucide-react-native/dist/esm/icons/eye-off.js";
import Icon_action_ungroup from "lucide-react-native/dist/esm/icons/ungroup.js";

import Icon_tab_pages from "lucide-react-native/dist/esm/icons/book-open.js";
import Icon_tab_text from "lucide-react-native/dist/esm/icons/type.js";
import Icon_tab_elements from "lucide-react-native/dist/esm/icons/shapes.js";
import Icon_tab_canvas from "lucide-react-native/dist/esm/icons/frame.js";
import Icon_tab_adjust from "lucide-react-native/dist/esm/icons/sliders-horizontal.js";
import Icon_tab_blend from "lucide-react-native/dist/esm/icons/blend.js";
import Icon_tab_animations from "lucide-react-native/dist/esm/icons/sparkle.js";
import Icon_tab_siteBuilder from "lucide-react-native/dist/esm/icons/layout-template.js";

import Icon_el_align from "lucide-react-native/dist/esm/icons/align-center-horizontal.js";
import Icon_align_nudge from "lucide-react-native/dist/esm/icons/move.js";
import Icon_action_snap from "lucide-react-native/dist/esm/icons/magnet.js";
import Icon_el_duplicate from "lucide-react-native/dist/esm/icons/copy.js";
import Icon_action_copyStyle from "lucide-react-native/dist/esm/icons/paint-roller.js";
import Icon_action_lock from "lucide-react-native/dist/esm/icons/lock.js";
import Icon_action_delete from "lucide-react-native/dist/esm/icons/trash-2.js";
import Icon_action_group from "lucide-react-native/dist/esm/icons/group.js";
import Icon_align_left from "lucide-react-native/dist/esm/icons/align-start-vertical.js";
import Icon_align_centerH from "lucide-react-native/dist/esm/icons/align-center-vertical.js";
import Icon_align_right from "lucide-react-native/dist/esm/icons/align-end-vertical.js";
import Icon_align_top from "lucide-react-native/dist/esm/icons/align-start-horizontal.js";
import Icon_align_middleV from "lucide-react-native/dist/esm/icons/fold-vertical.js";
import Icon_align_bottom from "lucide-react-native/dist/esm/icons/align-end-horizontal.js";
import Icon_align_centerCanvas from "lucide-react-native/dist/esm/icons/locate-fixed.js";
import Icon_dist_horiz from "lucide-react-native/dist/esm/icons/align-horizontal-distribute-center.js";
import Icon_dist_vert from "lucide-react-native/dist/esm/icons/align-vertical-distribute-center.js";
import Icon_dist_spaceBetween from "lucide-react-native/dist/esm/icons/align-horizontal-space-between.js";
import Icon_dist_spaceEvenly from "lucide-react-native/dist/esm/icons/align-horizontal-space-around.js";

import Icon_pages_switch from "lucide-react-native/dist/esm/icons/arrow-left-right.js";
import Icon_pages_add from "lucide-react-native/dist/esm/icons/file-plus.js";
import Icon_pages_duplicate from "lucide-react-native/dist/esm/icons/files.js";
import Icon_pages_moveUp from "lucide-react-native/dist/esm/icons/chevron-up.js";
import Icon_pages_moveDown from "lucide-react-native/dist/esm/icons/chevron-down.js";
import Icon_pages_rename from "lucide-react-native/dist/esm/icons/file-pen-line.js";
import Icon_pages_height from "lucide-react-native/dist/esm/icons/move-vertical.js";
import Icon_pages_layers from "lucide-react-native/dist/esm/icons/layers-2.js";
import Icon_pages_responsive from "lucide-react-native/dist/esm/icons/monitor-smartphone.js";
import Icon_pages_delete from "lucide-react-native/dist/esm/icons/file-x.js";
import Icon_pages_templates from "lucide-react-native/dist/esm/icons/layout-dashboard.js";

import Icon_action_edit from "lucide-react-native/dist/esm/icons/pencil.js";
import Icon_text_typography from "lucide-react-native/dist/esm/icons/case-sensitive.js";
import Icon_text_style from "lucide-react-native/dist/esm/icons/bold.js";
import Icon_text_alignJustify from "lucide-react-native/dist/esm/icons/align-justify.js";
import Icon_text_listBullet from "lucide-react-native/dist/esm/icons/list-checks.js";
import Icon_text_effects from "lucide-react-native/dist/esm/icons/sparkles.js";
import Icon_text_curve from "lucide-react-native/dist/esm/icons/spline.js";
import Icon_text_color from "lucide-react-native/dist/esm/icons/palette.js";
import Icon_text_opacity from "lucide-react-native/dist/esm/icons/circle-dashed.js";
import Icon_text_anim from "lucide-react-native/dist/esm/icons/circle-play.js";
import Icon_text_addText from "lucide-react-native/dist/esm/icons/text-cursor-input.js";
import Icon_text_addHeading from "lucide-react-native/dist/esm/icons/heading-1.js";
import Icon_text_addSubheading from "lucide-react-native/dist/esm/icons/heading-2.js";
import Icon_text_addBody from "lucide-react-native/dist/esm/icons/pilcrow.js";
import Icon_text_addCaption from "lucide-react-native/dist/esm/icons/captions.js";
import Icon_text_edit from "lucide-react-native/dist/esm/icons/square-pen.js";
import Icon_text_size from "lucide-react-native/dist/esm/icons/a-large-small.js";
import Icon_text_font from "lucide-react-native/dist/esm/icons/letter-text.js";
import Icon_text_customFont from "lucide-react-native/dist/esm/icons/upload.js";
import Icon_text_dropCap from "lucide-react-native/dist/esm/icons/a-arrow-up.js";
import Icon_text_italic from "lucide-react-native/dist/esm/icons/italic.js";
import Icon_text_underline from "lucide-react-native/dist/esm/icons/underline.js";
import Icon_text_strike from "lucide-react-native/dist/esm/icons/strikethrough.js";
import Icon_text_sup from "lucide-react-native/dist/esm/icons/superscript.js";
import Icon_text_sub from "lucide-react-native/dist/esm/icons/subscript.js";
import Icon_text_caseUpper from "lucide-react-native/dist/esm/icons/case-upper.js";
import Icon_text_caseLower from "lucide-react-native/dist/esm/icons/case-lower.js";
import Icon_text_caseTitle from "lucide-react-native/dist/esm/icons/spell-check.js";
import Icon_text_listNumbered from "lucide-react-native/dist/esm/icons/list-ordered.js";
import Icon_text_align from "lucide-react-native/dist/esm/icons/text.js";
import Icon_text_alignLeft from "lucide-react-native/dist/esm/icons/align-left.js";
import Icon_text_alignCenter from "lucide-react-native/dist/esm/icons/align-center.js";
import Icon_text_alignRight from "lucide-react-native/dist/esm/icons/align-right.js";
import Icon_text_alignJustifyAll from "lucide-react-native/dist/esm/icons/wrap-text.js";
import Icon_text_spacing from "lucide-react-native/dist/esm/icons/move-horizontal.js";
import Icon_text_lineHeight from "lucide-react-native/dist/esm/icons/between-horizontal-start.js";
import Icon_text_wordSpacing from "lucide-react-native/dist/esm/icons/space.js";
import Icon_text_quotes from "lucide-react-native/dist/esm/icons/quote.js";
import Icon_text_padding from "lucide-react-native/dist/esm/icons/shrink.js";
import Icon_text_highlight from "lucide-react-native/dist/esm/icons/highlighter.js";
import Icon_text_gradientFill from "lucide-react-native/dist/esm/icons/rainbow.js";
import Icon_text_stroke from "lucide-react-native/dist/esm/icons/type-outline.js";
import Icon_text_shadow from "lucide-react-native/dist/esm/icons/moon-star.js";
import Icon_text_texture from "lucide-react-native/dist/esm/icons/image.js";
import Icon_text_mask from "lucide-react-native/dist/esm/icons/venetian-mask.js";
import Icon_text_rotate from "lucide-react-native/dist/esm/icons/rotate-cw.js";
import Icon_text_position from "lucide-react-native/dist/esm/icons/move-diagonal.js";
import Icon_text_relPosition from "lucide-react-native/dist/esm/icons/crosshair.js";
import Icon_text_autoHeight from "lucide-react-native/dist/esm/icons/chevrons-up-down.js";
import Icon_text_link from "lucide-react-native/dist/esm/icons/link-2.js";
import Icon_text_onPath from "lucide-react-native/dist/esm/icons/route.js";

import Icon_img_eraseColor from "lucide-react-native/dist/esm/icons/wand-sparkles.js";
import Icon_img_eraser from "lucide-react-native/dist/esm/icons/eraser.js";
import Icon_img_restoreBrush from "lucide-react-native/dist/esm/icons/paintbrush.js";
import Icon_img_crop from "lucide-react-native/dist/esm/icons/crop.js";
import Icon_img_flip from "lucide-react-native/dist/esm/icons/flip-horizontal-2.js";
import Icon_el_mask from "lucide-react-native/dist/esm/icons/pentagon.js";
import Icon_img_replace from "lucide-react-native/dist/esm/icons/refresh-cw.js";
import Icon_img_resetCrop from "lucide-react-native/dist/esm/icons/rotate-ccw.js";
import Icon_img_cropPresets from "lucide-react-native/dist/esm/icons/ratio.js";
import Icon_img_fitToFrame from "lucide-react-native/dist/esm/icons/maximize-2.js";
import Icon_img_relSize from "lucide-react-native/dist/esm/icons/scaling.js";
import Icon_img_flipY from "lucide-react-native/dist/esm/icons/flip-vertical-2.js";
import Icon_img_radius from "lucide-react-native/dist/esm/icons/radius.js";
import Icon_img_compress from "lucide-react-native/dist/esm/icons/file-archive.js";
import Icon_img_tint from "lucide-react-native/dist/esm/icons/paintbrush-vertical.js";
import Icon_img_stroke from "lucide-react-native/dist/esm/icons/square-dashed.js";

import Icon_el_addImage from "lucide-react-native/dist/esm/icons/image-plus.js";
import Icon_el_gallery from "lucide-react-native/dist/esm/icons/images.js";
import Icon_el_addRect from "lucide-react-native/dist/esm/icons/square.js";
import Icon_el_addEllipse from "lucide-react-native/dist/esm/icons/circle.js";
import Icon_el_addLine from "lucide-react-native/dist/esm/icons/minus.js";
import Icon_el_addButton from "lucide-react-native/dist/esm/icons/mouse-pointer-click.js";
import Icon_el_addLiveData from "lucide-react-native/dist/esm/icons/radio.js";
import Icon_el_stickers from "lucide-react-native/dist/esm/icons/sticker.js";
import Icon_el_arrow from "lucide-react-native/dist/esm/icons/move-up-right.js";
import Icon_el_draw from "lucide-react-native/dist/esm/icons/brush.js";
import Icon_el_bezier from "lucide-react-native/dist/esm/icons/pen-tool.js";
import Icon_el_glassEffects from "lucide-react-native/dist/esm/icons/diamond.js";
import Icon_el_layoutFlex from "lucide-react-native/dist/esm/icons/columns-2.js";
import Icon_el_proStyle from "lucide-react-native/dist/esm/icons/wrench.js";
import Icon_el_iconColor from "lucide-react-native/dist/esm/icons/badge-plus.js";
import Icon_el_bringFront from "lucide-react-native/dist/esm/icons/arrow-up-to-line.js";
import Icon_el_sendBack from "lucide-react-native/dist/esm/icons/arrow-down-to-line.js";
import Icon_shape_fill from "lucide-react-native/dist/esm/icons/paint-bucket.js";
import Icon_shape_type from "lucide-react-native/dist/esm/icons/hexagon.js";
import Icon_shape_stroke from "lucide-react-native/dist/esm/icons/framer.js";
import Icon_shape_blur from "lucide-react-native/dist/esm/icons/cloud-fog.js";
import Icon_smart_edit from "lucide-react-native/dist/esm/icons/settings-2.js";
import Icon_path_bezierProps from "lucide-react-native/dist/esm/icons/lasso.js";

import Icon_adjust_light from "lucide-react-native/dist/esm/icons/sun.js";
import Icon_adjust_contrast from "lucide-react-native/dist/esm/icons/contrast.js";
import Icon_adjust_warmth from "lucide-react-native/dist/esm/icons/thermometer-sun.js";
import Icon_adjust_color from "lucide-react-native/dist/esm/icons/droplets.js";
import Icon_adjust_clarity from "lucide-react-native/dist/esm/icons/focus.js";
import Icon_adjust_vignette from "lucide-react-native/dist/esm/icons/aperture.js";
import Icon_adjust_effects from "lucide-react-native/dist/esm/icons/film.js";
import Icon_adjust_curve from "lucide-react-native/dist/esm/icons/activity.js";
import Icon_adjust_blur from "lucide-react-native/dist/esm/icons/wind.js";
import Icon_adjust_layer from "lucide-react-native/dist/esm/icons/sliders-vertical.js";
import Icon_adjust_photoPro from "lucide-react-native/dist/esm/icons/camera.js";

import Icon_fx_glass from "lucide-react-native/dist/esm/icons/gem.js";
import Icon_fx_extrude from "lucide-react-native/dist/esm/icons/box.js";
import Icon_fx_shadowPro from "lucide-react-native/dist/esm/icons/eclipse.js";
import Icon_action_eyedropper from "lucide-react-native/dist/esm/icons/pipette.js";
import Icon_fx_presets3d from "lucide-react-native/dist/esm/icons/boxes.js";
import Icon_fx_innerShadow from "lucide-react-native/dist/esm/icons/disc.js";
import Icon_fx_emboss from "lucide-react-native/dist/esm/icons/stamp.js";
import Icon_fx_rotate3d from "lucide-react-native/dist/esm/icons/rotate-3d.js";
import Icon_fx_reflection from "lucide-react-native/dist/esm/icons/flip-vertical.js";
import Icon_fx_glow from "lucide-react-native/dist/esm/icons/sun-dim.js";
import Icon_fx_floorShadow from "lucide-react-native/dist/esm/icons/orbit.js";
import Icon_anim_panel from "lucide-react-native/dist/esm/icons/clapperboard.js";

import Icon_canvas_color from "lucide-react-native/dist/esm/icons/droplet.js";
import Icon_canvas_gradient from "lucide-react-native/dist/esm/icons/sunrise.js";
import Icon_canvas_transparent from "lucide-react-native/dist/esm/icons/ban.js";
import Icon_canvas_texture from "lucide-react-native/dist/esm/icons/wallpaper.js";
import Icon_canvas_image from "lucide-react-native/dist/esm/icons/image-up.js";
import Icon_canvas_fitFocus from "lucide-react-native/dist/esm/icons/scan.js";
import Icon_canvas_overlay from "lucide-react-native/dist/esm/icons/blinds.js";
import Icon_canvas_size from "lucide-react-native/dist/esm/icons/expand.js";
import Icon_canvas_gridRulers from "lucide-react-native/dist/esm/icons/pencil-ruler.js";
import Icon_canvas_guides from "lucide-react-native/dist/esm/icons/compass.js";

import Icon_blend_mode from "lucide-react-native/dist/esm/icons/circle-dot.js";
import Icon_blend_feather from "lucide-react-native/dist/esm/icons/feather.js";
import Icon_blend_colorMatch from "lucide-react-native/dist/esm/icons/scan-search.js";
import Icon_blend_contactShadow from "lucide-react-native/dist/esm/icons/octagon.js";
import Icon_blend_rimLight from "lucide-react-native/dist/esm/icons/zap.js";

import Icon_chrome_navbar from "lucide-react-native/dist/esm/icons/panel-top.js";
import Icon_chrome_footer from "lucide-react-native/dist/esm/icons/panel-bottom.js";
import Icon_site_addSection from "lucide-react-native/dist/esm/icons/layout-grid.js";
import Icon_site_widgets from "lucide-react-native/dist/esm/icons/puzzle.js";
import Icon_site_globalTheme from "lucide-react-native/dist/esm/icons/swatch-book.js";
import Icon_site_responsive from "lucide-react-native/dist/esm/icons/smartphone.js";
import Icon_site_brandKit from "lucide-react-native/dist/esm/icons/star.js";

export interface ToolIconRegistryEntry {
  icon: EditorIconComponent;
  iconName: string;
  color: string;
  bgTint: string;
  label: string;
}

/** Convert a 6-digit hex color to an rgba tint string. */
export function hexToRgbaTint(hex: string, alpha = 0.16): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(59, 130, 246, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function entry(
  icon: unknown,
  iconName: string,
  _color: string,
  label: string
): ToolIconRegistryEntry {
  return {
    icon: icon as EditorIconComponent,
    iconName,
    color: "#FFFFFF",
    bgTint: "rgba(255, 255, 255, 0.10)",
    label,
  };
}

/**
 * Strictly unique, color-coded icon registry for EVERY tool across the Studio.
 * Duplicate Lucide icon names throw an error during initialization.
 */
export const TOOL_ICON_REGISTRY = {
  // Top Bar & Core Navigation
  "nav.home": entry(Icon_nav_home, "house", "#3B82F6", "Home"),
  "action.add": entry(Icon_action_add, "circle-plus", "#10B981", "Add"),
  "action.save": entry(Icon_action_save, "save", "#14B8A6", "Save"),
  "action.publish": entry(Icon_action_publish, "rocket", "#8B5CF6", "Publish"),
  "action.preview": entry(Icon_action_preview, "eye", "#06B6D4", "Preview"),
  "action.openLive": entry(Icon_action_openLive, "external-link", "#2563EB", "Live Site"),
  "action.undo": entry(Icon_action_undo, "undo-2", "#F59E0B", "Undo"),
  "action.redo": entry(Icon_action_redo, "redo-2", "#F97316", "Redo"),
  "action.layers": entry(Icon_action_layers, "layers", "#6366F1", "Layers"),
  "action.history": entry(Icon_action_history, "history", "#F43F5E", "History"),
  "action.grid": entry(Icon_action_grid, "grid-3x3", "#EC4899", "Grid"),
  "action.more": entry(Icon_action_more, "ellipsis-vertical", "#94A3B8", "More"),
  "action.zoom": entry(Icon_action_zoom, "zoom-in", "#38BDF8", "Zoom"),
  "action.rulers": entry(Icon_action_rulers, "ruler", "#F59E0B", "Rulers"),
  "action.pasteStyle": entry(Icon_action_pasteStyle, "clipboard-paste", "#22C55E", "Paste Style"),
  "action.unlock": entry(Icon_action_unlock, "lock-open", "#FBBF24", "Unlock"),
  "action.visible": entry(Icon_action_visible, "scan-eye", "#10B981", "Show"),
  "action.hidden": entry(Icon_action_hidden, "eye-off", "#94A3B8", "Hide"),
  "action.ungroup": entry(Icon_action_ungroup, "ungroup", "#A78BFA", "Ungroup"),

  // Main Bottom Tabs
  "tab.pages": entry(Icon_tab_pages, "book-open", "#0EA5E9", "Pages"),
  "tab.text": entry(Icon_tab_text, "type", "#2563EB", "Text"),
  "tab.elements": entry(Icon_tab_elements, "shapes", "#9333EA", "Elements"),
  "tab.canvas": entry(Icon_tab_canvas, "frame", "#0D9488", "Canvas"),
  "tab.adjust": entry(Icon_tab_adjust, "sliders-horizontal", "#D97706", "Adjust"),
  "tab.animations": entry(Icon_tab_animations, "sparkle", "#22D3EE", "Animations"),
  "tab.blend": entry(Icon_tab_blend, "blend", "#D946EF", "Blend"),
  "tab.siteBuilder": entry(Icon_tab_siteBuilder, "layout-template", "#059669", "Site Builder"),

  // Canva Selection & Alignment
  "el.align": entry(Icon_el_align, "align-center-horizontal", "#EC4899", "Align/Dist"),
  "align.nudge": entry(Icon_align_nudge, "move", "#06B6D4", "1px Nudge"),
  "action.snap": entry(Icon_action_snap, "magnet", "#E11D48", "Snap Lock"),
  "el.duplicate": entry(Icon_el_duplicate, "copy", "#4F46E5", "Duplicate"),
  "action.copyStyle": entry(Icon_action_copyStyle, "paint-roller", "#84CC16", "Copy Style"),
  "action.lock": entry(Icon_action_lock, "lock", "#F59E0B", "Lock"),
  "action.delete": entry(Icon_action_delete, "trash-2", "#EF4444", "Delete"),
  "action.group": entry(Icon_action_group, "group", "#7C3AED", "Group"),
  "align.left": entry(Icon_align_left, "align-start-vertical", "#38BDF8", "Align Left"),
  "align.centerH": entry(Icon_align_centerH, "align-center-vertical", "#3B82F6", "Center H"),
  "align.right": entry(Icon_align_right, "align-end-vertical", "#6366F1", "Align Right"),
  "align.top": entry(Icon_align_top, "align-start-horizontal", "#10B981", "Align Top"),
  "align.middleV": entry(Icon_align_middleV, "fold-vertical", "#14B8A6", "Middle V"),
  "align.bottom": entry(Icon_align_bottom, "align-end-horizontal", "#0EA5E9", "Align Bottom"),
  "align.centerCanvas": entry(Icon_align_centerCanvas, "locate-fixed", "#EC4899", "Center Page"),
  "dist.horiz": entry(Icon_dist_horiz, "align-horizontal-distribute-center", "#A855F7", "Distribute H"),
  "dist.vert": entry(Icon_dist_vert, "align-vertical-distribute-center", "#D946EF", "Distribute V"),
  "dist.spaceBetween": entry(Icon_dist_spaceBetween, "align-horizontal-space-between", "#F59E0B", "Space Between"),
  "dist.spaceEvenly": entry(Icon_dist_spaceEvenly, "align-horizontal-space-around", "#F97316", "Space Evenly"),

  // Pages
  "pages.switch": entry(Icon_pages_switch, "arrow-left-right", "#0EA5E9", "Switch Page"),
  "pages.add": entry(Icon_pages_add, "file-plus", "#10B981", "New Page"),
  "pages.duplicate": entry(Icon_pages_duplicate, "files", "#6366F1", "Duplicate Page"),
  "pages.moveUp": entry(Icon_pages_moveUp, "chevron-up", "#38BDF8", "Move Up"),
  "pages.moveDown": entry(Icon_pages_moveDown, "chevron-down", "#3B82F6", "Move Down"),
  "pages.rename": entry(Icon_pages_rename, "file-pen-line", "#F59E0B", "Rename Page"),
  "pages.height": entry(Icon_pages_height, "move-vertical", "#14B8A6", "Section Height"),
  "pages.layers": entry(Icon_pages_layers, "layers-2", "#8B5CF6", "Page Layers"),
  "pages.responsive": entry(Icon_pages_responsive, "monitor-smartphone", "#FFFFFF", "Check"),
  "pages.delete": entry(Icon_pages_delete, "file-x", "#EF4444", "Delete Section"),
  "pages.templates": entry(Icon_pages_templates, "layout-dashboard", "#EC4899", "Templates"),

  // Text Studio
  "action.edit": entry(Icon_action_edit, "pencil", "#0284C7", "Edit Text"),
  "text.typography": entry(Icon_text_typography, "case-sensitive", "#3B82F6", "Typography"),
  "text.style": entry(Icon_text_style, "bold", "#6366F1", "Format"),
  "text.alignJustify": entry(Icon_text_alignJustify, "align-justify", "#14B8A6", "Justify"),
  "text.listBullet": entry(Icon_text_listBullet, "list-checks", "#10B981", "Icon Lists"),
  "text.effects": entry(Icon_text_effects, "sparkles", "#EAB308", "Text Effects"),
  "text.curve": entry(Icon_text_curve, "spline", "#F97316", "Curved Text"),
  "text.color": entry(Icon_text_color, "palette", "#F43F5E", "Text Color"),
  "text.opacity": entry(Icon_text_opacity, "circle-dashed", "#22D3EE", "Transparency"),
  "text.anim": entry(Icon_text_anim, "circle-play", "#A855F7", "Animate"),
  "text.addText": entry(Icon_text_addText, "text-cursor-input", "#2563EB", "Add Text"),
  "text.addHeading": entry(Icon_text_addHeading, "heading-1", "#3B82F6", "Heading"),
  "text.addSubheading": entry(Icon_text_addSubheading, "heading-2", "#0EA5E9", "Subheading"),
  "text.addBody": entry(Icon_text_addBody, "pilcrow", "#6366F1", "Body"),
  "text.addCaption": entry(Icon_text_addCaption, "captions", "#14B8A6", "Caption"),
  "text.edit": entry(Icon_text_edit, "square-pen", "#0284C7", "Inline Edit"),
  "text.size": entry(Icon_text_size, "a-large-small", "#2563EB", "Font Size"),
  "text.font": entry(Icon_text_font, "letter-text", "#3B82F6", "Font Family"),
  "text.customFont": entry(Icon_text_customFont, "upload", "#10B981", "Upload Font"),
  "text.dropCap": entry(Icon_text_dropCap, "a-arrow-up", "#F59E0B", "Drop Cap"),
  "text.italic": entry(Icon_text_italic, "italic", "#8B5CF6", "Italic"),
  "text.underline": entry(Icon_text_underline, "underline", "#06B6D4", "Underline"),
  "text.strike": entry(Icon_text_strike, "strikethrough", "#EC4899", "Strikethrough"),
  "text.sup": entry(Icon_text_sup, "superscript", "#14B8A6", "Superscript"),
  "text.sub": entry(Icon_text_sub, "subscript", "#0EA5E9", "Subscript"),
  "text.caseUpper": entry(Icon_text_caseUpper, "case-upper", "#F97316", "Uppercase"),
  "text.caseLower": entry(Icon_text_caseLower, "case-lower", "#84CC16", "Lowercase"),
  "text.caseTitle": entry(Icon_text_caseTitle, "spell-check", "#A855F7", "Title Case"),
  "text.listNumbered": entry(Icon_text_listNumbered, "list-ordered", "#059669", "Numbered List"),
  "text.align": entry(Icon_text_align, "text", "#14B8A6", "Text Align"),
  "text.alignLeft": entry(Icon_text_alignLeft, "align-left", "#38BDF8", "Left Align"),
  "text.alignCenter": entry(Icon_text_alignCenter, "align-center", "#3B82F6", "Center Align"),
  "text.alignRight": entry(Icon_text_alignRight, "align-right", "#6366F1", "Right Align"),
  "text.alignJustifyAll": entry(Icon_text_alignJustifyAll, "wrap-text", "#0D9488", "Justify All"),
  "text.spacing": entry(Icon_text_spacing, "move-horizontal", "#F59E0B", "Letter Spacing"),
  "text.lineHeight": entry(Icon_text_lineHeight, "between-horizontal-start", "#D97706", "Line Height"),
  "text.wordSpacing": entry(Icon_text_wordSpacing, "space", "#F97316", "Word Spacing"),
  "text.quotes": entry(Icon_text_quotes, "quote", "#EAB308", "Quotes"),
  "text.padding": entry(Icon_text_padding, "shrink", "#06B6D4", "Text Padding"),
  "text.highlight": entry(Icon_text_highlight, "highlighter", "#FACC15", "Background Pill"),
  "text.gradientFill": entry(Icon_text_gradientFill, "rainbow", "#EC4899", "Gradient Text"),
  "text.stroke": entry(Icon_text_stroke, "type-outline", "#8B5CF6", "Outline"),
  "text.shadow": entry(Icon_text_shadow, "moon-star", "#6366F1", "Text Shadow"),
  "text.texture": entry(Icon_text_texture, "image", "#84CC16", "Texture Fill"),
  "text.mask": entry(Icon_text_mask, "venetian-mask", "#A78BFA", "Text Mask"),
  "text.rotate": entry(Icon_text_rotate, "rotate-cw", "#38BDF8", "Rotate"),
  "text.position": entry(Icon_text_position, "move-diagonal", "#0EA5E9", "Position"),
  "text.relPosition": entry(Icon_text_relPosition, "crosshair", "#10B981", "Anchor"),
  "text.autoHeight": entry(Icon_text_autoHeight, "chevrons-up-down", "#14B8A6", "Auto Height"),
  "text.link": entry(Icon_text_link, "link-2", "#0EA5E9", "Click Action"),
  "text.onPath": entry(Icon_text_onPath, "route", "#FB923C", "Text on Path"),

  // Photoshop Image Studio & Elements
  "img.eraseColor": entry(Icon_img_eraseColor, "wand-sparkles", "#E879F9", "BG Remover"),
  "img.eraser": entry(Icon_img_eraser, "eraser", "#F472B6", "Pixel Eraser"),
  "img.restoreBrush": entry(Icon_img_restoreBrush, "paintbrush", "#34D399", "Restore Brush"),
  "img.crop": entry(Icon_img_crop, "crop", "#FBBF24", "Crop"),
  "img.flip": entry(Icon_img_flip, "flip-horizontal-2", "#38BDF8", "Flip"),
  "el.mask": entry(Icon_el_mask, "pentagon", "#A78BFA", "Shape Mask"),
  "img.replace": entry(Icon_img_replace, "refresh-cw", "#06B6D4", "Replace"),
  "img.resetCrop": entry(Icon_img_resetCrop, "rotate-ccw", "#F43F5E", "Reset Crop"),
  "img.cropPresets": entry(Icon_img_cropPresets, "ratio", "#F59E0B", "Aspect Crop"),
  "img.fitToFrame": entry(Icon_img_fitToFrame, "maximize-2", "#10B981", "Fit Frame"),
  "img.relSize": entry(Icon_img_relSize, "scaling", "#3B82F6", "Scale %"),
  "img.flipY": entry(Icon_img_flipY, "flip-vertical-2", "#0EA5E9", "Flip V"),
  "img.radius": entry(Icon_img_radius, "radius", "#8B5CF6", "Corner Radius"),
  "img.compress": entry(Icon_img_compress, "file-archive", "#F97316", "Compress"),
  "img.tint": entry(Icon_img_tint, "paintbrush-vertical", "#EC4899", "Image Tint"),
  "img.stroke": entry(Icon_img_stroke, "square-dashed", "#F59E0B", "Stroke/Outline"),
  "el.addImage": entry(Icon_el_addImage, "image-plus", "#38BDF8", "Add Image"),
  "el.gallery": entry(Icon_el_gallery, "images", "#06B6D4", "Media Library"),
  "el.addRect": entry(Icon_el_addRect, "square", "#6366F1", "Rectangle"),
  "el.addEllipse": entry(Icon_el_addEllipse, "circle", "#EC4899", "Circle"),
  "el.addLine": entry(Icon_el_addLine, "minus", "#94A3B8", "Divider Line"),
  "el.addButton": entry(Icon_el_addButton, "mouse-pointer-click", "#3B82F6", "Button"),
  "el.addLiveData": entry(Icon_el_addLiveData, "radio", "#10B981", "Live Widget"),
  "el.stickers": entry(Icon_el_stickers, "sticker", "#FBBF24", "Stickers"),
  "el.arrow": entry(Icon_el_arrow, "move-up-right", "#F97316", "Arrow"),
  "el.draw": entry(Icon_el_draw, "brush", "#A855F7", "Freehand Draw"),
  "el.bezier": entry(Icon_el_bezier, "pen-tool", "#8B5CF6", "Bezier Path"),
  "el.glassEffects": entry(Icon_el_glassEffects, "diamond", "#22D3EE", "Glass Card"),
  "el.layoutFlex": entry(Icon_el_layoutFlex, "columns-2", "#10B981", "Columns / Flex"),
  "el.proStyle": entry(Icon_el_proStyle, "wrench", "#6366F1", "Pro Style"),
  "el.iconColor": entry(Icon_el_iconColor, "badge-plus", "#EC4899", "Icon & Color"),
  "el.bringFront": entry(Icon_el_bringFront, "arrow-up-to-line", "#3B82F6", "Bring Front"),
  "el.sendBack": entry(Icon_el_sendBack, "arrow-down-to-line", "#64748B", "Send Back"),
  "shape.fill": entry(Icon_shape_fill, "paint-bucket", "#D946EF", "Shape Fill"),
  "shape.type": entry(Icon_shape_type, "hexagon", "#A78BFA", "Shape Form"),
  "shape.stroke": entry(Icon_shape_stroke, "framer", "#F59E0B", "Shape Border"),
  "shape.blur": entry(Icon_shape_blur, "cloud-fog", "#94A3B8", "Soft Blur"),
  "smart.edit": entry(Icon_smart_edit, "settings-2", "#3B82F6", "Edit Widget"),
  "path.bezierProps": entry(Icon_path_bezierProps, "lasso", "#10B981", "Path Props"),

  // Lightroom Adjustments
  "adjust.light": entry(Icon_adjust_light, "sun", "#FACC15", "Light"),
  "adjust.contrast": entry(Icon_adjust_contrast, "contrast", "#818CF8", "Contrast"),
  "adjust.warmth": entry(Icon_adjust_warmth, "thermometer-sun", "#FB923C", "Warmth"),
  "adjust.color": entry(Icon_adjust_color, "droplets", "#22D3EE", "Vibrance"),
  "adjust.clarity": entry(Icon_adjust_clarity, "focus", "#10B981", "Clarity"),
  "adjust.vignette": entry(Icon_adjust_vignette, "aperture", "#C084FC", "Vignette"),
  "adjust.effects": entry(Icon_adjust_effects, "film", "#FB7185", "Filters"),
  "adjust.curve": entry(Icon_adjust_curve, "activity", "#38BDF8", "Tone Curve"),
  "adjust.blur": entry(Icon_adjust_blur, "wind", "#94A3B8", "Detail/Blur"),
  "adjust.layer": entry(Icon_adjust_layer, "sliders-vertical", "#F59E0B", "Adj Layer"),
  "adjust.photoPro": entry(Icon_adjust_photoPro, "camera", "#06B6D4", "Photo Studio"),

  // PixelLab Styling
  "fx.glass": entry(Icon_fx_glass, "gem", "#06B6D4", "3D & Glass"),
  "fx.extrude": entry(Icon_fx_extrude, "box", "#6366F1", "3D Extrude"),
  "fx.shadowPro": entry(Icon_fx_shadowPro, "eclipse", "#8B5CF6", "Drop Shadow"),
  "action.eyedropper": entry(Icon_action_eyedropper, "pipette", "#EC4899", "Eyedropper"),
  "fx.presets3d": entry(Icon_fx_presets3d, "boxes", "#818CF8", "3D Presets"),
  "fx.innerShadow": entry(Icon_fx_innerShadow, "disc", "#A855F7", "Inner Shadow"),
  "fx.emboss": entry(Icon_fx_emboss, "stamp", "#F59E0B", "Emboss"),
  "fx.rotate3d": entry(Icon_fx_rotate3d, "rotate-3d", "#3B82F6", "3D Rotate"),
  "fx.reflection": entry(Icon_fx_reflection, "flip-vertical", "#22D3EE", "Reflection"),
  "fx.glow": entry(Icon_fx_glow, "sun-dim", "#FACC15", "Glow"),
  "fx.floorShadow": entry(Icon_fx_floorShadow, "orbit", "#6366F1", "Floor Shadow"),
  "anim.panel": entry(Icon_anim_panel, "clapperboard", "#A855F7", "Motion"),

  // Canvas & Blend
  "canvas.color": entry(Icon_canvas_color, "droplet", "#0EA5E9", "Canvas Color"),
  "canvas.gradient": entry(Icon_canvas_gradient, "sunrise", "#F97316", "Gradient"),
  "canvas.transparent": entry(Icon_canvas_transparent, "ban", "#64748B", "Transparent"),
  "canvas.texture": entry(Icon_canvas_texture, "wallpaper", "#84CC16", "Canvas Pattern"),
  "canvas.image": entry(Icon_canvas_image, "image-up", "#38BDF8", "Canvas Image"),
  "canvas.fitFocus": entry(Icon_canvas_fitFocus, "scan", "#14B8A6", "Fit/Focus"),
  "canvas.overlay": entry(Icon_canvas_overlay, "blinds", "#8B5CF6", "Overlay"),
  "canvas.size": entry(Icon_canvas_size, "expand", "#10B981", "Canvas Size"),
  "canvas.gridRulers": entry(Icon_canvas_gridRulers, "pencil-ruler", "#F59E0B", "Grid & Rulers"),
  "canvas.guides": entry(Icon_canvas_guides, "compass", "#06B6D4", "Guides"),
  "blend.mode": entry(Icon_blend_mode, "circle-dot", "#D946EF", "Blend Mode"),
  "blend.feather": entry(Icon_blend_feather, "feather", "#F472B6", "Feather"),
  "blend.colorMatch": entry(Icon_blend_colorMatch, "scan-search", "#22D3EE", "Color Match"),
  "blend.contactShadow": entry(Icon_blend_contactShadow, "octagon", "#6366F1", "Contact Shadow"),
  "blend.rimLight": entry(Icon_blend_rimLight, "zap", "#FACC15", "Rim Light"),

  // WordPress / Elementor Site Builder
  "chrome.navbar": entry(Icon_chrome_navbar, "panel-top", "#3B82F6", "Navbar Editor"),
  "chrome.footer": entry(Icon_chrome_footer, "panel-bottom", "#14B8A6", "Footer Editor"),
  "site.addSection": entry(Icon_site_addSection, "layout-grid", "#10B981", "Add Section"),
  "site.widgets": entry(Icon_site_widgets, "puzzle", "#F97316", "Widgets"),
  "site.globalTheme": entry(Icon_site_globalTheme, "swatch-book", "#D946EF", "Global Theme"),
  "site.responsive": entry(Icon_site_responsive, "smartphone", "#8B5CF6", "Responsive View"),
  "site.brandKit": entry(Icon_site_brandKit, "star", "#EAB308", "Brand Kit"),
} as const;

export type ToolIconId = keyof typeof TOOL_ICON_REGISTRY;

/** Verify strictly zero iconName reuse across all registered tools. */
export function assertUniqueToolIcons(): { total: number; unique: number } {
  const entries = Object.entries(TOOL_ICON_REGISTRY) as [
    ToolIconId,
    ToolIconRegistryEntry,
  ][];
  const seen = new Map<string, string>();
  const iconNames: string[] = [];
  for (const [key, item] of entries) {
    iconNames.push(item.iconName);
    const existing = seen.get(item.iconName);
    if (existing) {
      throw new Error(
        `[toolIconRegistry] Duplicate Lucide icon "${item.iconName}" assigned to "${existing}" and "${key}"`
      );
    }
    seen.set(item.iconName, key);
  }
  if (new Set(iconNames).size !== iconNames.length) {
    throw new Error("[toolIconRegistry] Duplicate iconNames detected");
  }
  return { total: entries.length, unique: seen.size };
}

export function getToolIconEntry(id: ToolIconId): ToolIconRegistryEntry {
  return TOOL_ICON_REGISTRY[id];
}

// Always assert uniqueness on module initialization
assertUniqueToolIcons();
