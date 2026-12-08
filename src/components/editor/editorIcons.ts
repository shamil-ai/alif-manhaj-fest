// Re-exports from the centralized, zero-duplication color-coded tool icon registry.
import type { EditorIconComponent } from "@/components/editor/tools/registry";
import {
  TOOL_ICON_REGISTRY,
  assertUniqueToolIcons,
  hexToRgbaTint,
  type ToolIconId,
  type ToolIconRegistryEntry,
} from "@/editor/config/toolIconRegistry";

export type EditorIconKey = ToolIconId;
export type EditorIconEntry = ToolIconRegistryEntry & {
  component: EditorIconComponent;
};

export const EDITOR_ICONS: Record<EditorIconKey, EditorIconEntry> = Object.fromEntries(
  (Object.entries(TOOL_ICON_REGISTRY) as [ToolIconId, ToolIconRegistryEntry][]).map(
    ([key, val]) => [key, { ...val, component: val.icon }]
  )
) as Record<EditorIconKey, EditorIconEntry>;

export function getEditorIcon(key: EditorIconKey): EditorIconComponent {
  const item = TOOL_ICON_REGISTRY[key] ?? TOOL_ICON_REGISTRY["action.more"];
  return item.icon;
}

export function getEditorIconMeta(key: EditorIconKey): EditorIconEntry {
  const item = TOOL_ICON_REGISTRY[key] ?? TOOL_ICON_REGISTRY["action.more"];
  return { ...item, component: item.icon };
}

export function assertUniqueEditorIcons(): { total: number; unique: number } {
  return assertUniqueToolIcons();
}

export { hexToRgbaTint };
