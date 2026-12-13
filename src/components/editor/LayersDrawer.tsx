import React, { useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  EditIcon,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from "@/components/editor/icons";
import {
  deleteGroupInDoc,
  getActiveArtboard,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { makeEditorId, useEditorStore } from "@/components/editor/useEditorStore";
import { useHomeData } from "@/components/home/HomeDataContext";
import {
  applyHtmlMutation,
  readHtmlElementsTree,
  type HtmlLayerNode,
} from "@/lib/siteEditor/htmlBridge";
import { convertBuiltinSection } from "@/lib/siteEditor/convert";
import type { SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

const KIND_BADGE: Record<SiteElement["kind"], { label: string; color: string }> = {
  image: { label: "IMG", color: "#FFFFFF" },
  text: { label: "TXT", color: "#FFFFFF" },
  shape: { label: "SHP", color: "#FFFFFF" },
  sticker: { label: "STK", color: "#FFFFFF" },
  path: { label: "PATH", color: "#FFFFFF" },
  draw: { label: "DRAW", color: "#FFFFFF" },
  adjustment: { label: "ADJ", color: "#FFFFFF" },
  smart: { label: "SMART", color: "#FFFFFF" },
};

const DEFAULT_KIND_BADGE = { label: "EL", color: "#FFFFFF" };

const CHECKERBOARD_BG =
  Platform.OS === "web"
    ? ({
        backgroundColor: "#111827",
        backgroundImage:
          "repeating-conic-gradient(#1f2937 0% 25%, #0f172a 0% 50%)",
        backgroundSize: "10px 10px",
      } as Record<string, unknown>)
    : {};

function GripIcon({ color = "#64748B" }: { color?: string }) {
  return (
    <svg width={14} height={16} viewBox="0 0 14 16" fill={color}>
      <circle cx="4.5" cy="3.5" r="1.3" />
      <circle cx="9.5" cy="3.5" r="1.3" />
      <circle cx="4.5" cy="8" r="1.3" />
      <circle cx="9.5" cy="8" r="1.3" />
      <circle cx="4.5" cy="12.5" r="1.3" />
      <circle cx="9.5" cy="12.5" r="1.3" />
    </svg>
  );
}

function LayerThumbnail({ el }: { el: SiteElement }) {
  const props = el.props;
  if (el.kind === "image") {
    const src = typeof props.src === "string" ? props.src : "";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          overflow: "hidden",
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        {src ? (
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none",
            }}
          />
        ) : (
          <span style={{ fontSize: 9, fontWeight: 800, color: "#64748B" }}>IMG</span>
        )}
      </div>
    );
  }

  if (el.kind === "text") {
    const textVal = typeof props.text === "string" ? props.text.trim().slice(0, 3) : "";
    const textColor = typeof props.color === "string" ? props.color : "#F8FAFC";
    const textFont = typeof props.fontFamily === "string" ? props.fontFamily : "sans-serif";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 2,
          overflow: "hidden",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        <span
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: textColor,
            fontFamily: textFont,
            lineHeight: 1,
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {textVal || "Aa"}
        </span>
      </div>
    );
  }

  if (el.kind === "shape") {
    const isCircle = props.shape === "circle";
    const br = typeof props.borderRadius === "number" ? props.borderRadius : 4;
    const fill = typeof props.fill === "string" ? props.fill : "#3B82F6";
    const strokeW = typeof props.strokeWidth === "number" ? props.strokeWidth : 0;
    const strokeCol = typeof props.stroke === "string" ? props.stroke : "#FFFFFF";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: isCircle ? 999 : Math.min(8, br),
            backgroundColor: fill,
            border: strokeW > 0 ? `${Math.min(2, strokeW)}px solid ${strokeCol}` : "none",
          }}
        />
      </div>
    );
  }

  if (el.kind === "path") {
    const strokeCol = typeof props.stroke === "string" ? props.stroke : "#34D399";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <path
            d="M4 17 C8 5, 16 19, 20 7"
            stroke={strokeCol}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <circle cx="4" cy="17" r="2" fill="#3B82F6" />
          <circle cx="20" cy="7" r="2" fill="#3B82F6" />
        </svg>
      </div>
    );
  }

  if (el.kind === "draw") {
    const strokes = Array.isArray(props.strokes) ? (props.strokes as { color?: string }[]) : [];
    const drawColor =
      typeof strokes[0]?.color === "string"
        ? strokes[0].color
        : typeof props.color === "string"
        ? props.color
        : "#FB923C";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <path
            d="M4 15 Q9 6 13 13 T20 8"
            stroke={drawColor}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (el.kind === "adjustment") {
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        <svg width={22} height={22} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" fill="none" stroke="#60A5FA" strokeWidth="2" />
          <path d="M12 3a9 9 0 0 0 0 18z" fill="#60A5FA" />
        </svg>
      </div>
    );
  }

  if (el.kind === "sticker") {
    const svgHtml = typeof props.svg === "string" ? props.svg : "";
    return (
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 6,
          border: "1px solid #374151",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 3,
          ...(CHECKERBOARD_BG as React.CSSProperties),
        }}
      >
        {svgHtml ? (
          <div
            style={{ width: 26, height: 26, pointerEvents: "none" }}
            dangerouslySetInnerHTML={{ __html: svgHtml }}
          />
        ) : (
          <span style={{ fontSize: 9, fontWeight: 800, color: "#FBBF24" }}>STK</span>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: 6,
        border: "1px solid #374151",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...(CHECKERBOARD_BG as React.CSSProperties),
      }}
    >
      <span style={{ fontSize: 9, fontWeight: 800, color: "#818CF8" }}>SMT</span>
    </div>
  );
}

type LayerDisplayItem =
  | { kind: "element"; el: SiteElement; inGroup: boolean }
  | {
      kind: "group";
      groupId: string;
      name: string;
      collapsed: boolean;
      members: SiteElement[];
    };

function HtmlLayersList() {
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const selectedHtmlElement = useEditorStore((s) => s.selectedHtmlElement);
  const selectHtmlElement = useEditorStore((s) => s.selectHtmlElement);
  const requestScrollToHtmlEid = useEditorStore((s) => s.requestScrollToHtmlEid);
  const commitHtml = useEditorStore((s) => s.commitHtml);

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const nodes = useMemo(() => readHtmlElementsTree(htmlContent), [htmlContent]);

  const grouped = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, HtmlLayerNode[]>();
    for (const node of nodes) {
      const grp = node.semanticGroup || "Page Content";
      if (!map.has(grp)) {
        map.set(grp, []);
        order.push(grp);
      }
      map.get(grp)!.push(node);
    }
    return order.map((name) => ({ name, items: map.get(name)! }));
  }, [nodes]);

  const handleSelectNode = (node: HtmlLayerNode) => {
    requestScrollToHtmlEid(node.eid);
  };

  const handleToggleHide = (node: HtmlLayerNode) => {
    const res = applyHtmlMutation(htmlContent, node.eid, {
      type: "set-attr",
      hidden: !node.hidden,
    });
    if (res.html !== htmlContent) {
      commitHtml(node.hidden ? "Show element" : "Hide element", res.html);
    }
  };

  const handleToggleLock = (node: HtmlLayerNode) => {
    const res = applyHtmlMutation(htmlContent, node.eid, {
      type: "set-attr",
      locked: !node.locked,
    });
    if (res.html !== htmlContent) {
      commitHtml(node.locked ? "Unlock element" : "Lock element", res.html);
    }
  };

  const handleMoveSibling = (node: HtmlLayerNode, direction: "up" | "down") => {
    if (node.isProtected || node.locked) return;
    const res = applyHtmlMutation(htmlContent, node.eid, {
      type: "move-sibling",
      direction,
    });
    if (res.html !== htmlContent) {
      commitHtml(`Move element ${direction}`, res.html);
    }
  };

  const handleDuplicateNode = (node: HtmlLayerNode) => {
    if (node.isProtected) return;
    const res = applyHtmlMutation(htmlContent, node.eid, { type: "duplicate" });
    if (res.html !== htmlContent) {
      commitHtml("Duplicate element", res.html);
    }
  };

  const handleDeleteNode = (node: HtmlLayerNode) => {
    if (node.isProtected || node.locked) return;
    const res = applyHtmlMutation(htmlContent, node.eid, { type: "delete" });
    if (res.html !== htmlContent) {
      commitHtml(
        "Delete element",
        res.html,
        selectedHtmlElement?.eid === node.eid ? null : undefined
      );
      if (selectedHtmlElement?.eid === node.eid) {
        selectHtmlElement(null);
      }
    }
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ padding: 10, gap: 8 }}
    >
      <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] px-1">
        HTML Page Layers ({nodes.length})
      </Text>
      {grouped.length === 0 ? (
        <View className="p-4 rounded-xl border border-[#262626] bg-[#121212]">
          <Text className="text-xs text-[#A1A1AA]">
            No editable HTML elements found on this page.
          </Text>
        </View>
      ) : (
        grouped.map((group) => {
          const collapsed = Boolean(collapsedGroups[group.name]);
          return (
            <View
              key={group.name}
              className="rounded-xl border border-[#262626] bg-[#0F0F12] overflow-hidden"
            >
              <Pressable
                onPress={() =>
                  setCollapsedGroups((cur) => ({
                    ...cur,
                    [group.name]: !cur[group.name],
                  }))
                }
                className="flex-row items-center justify-between px-2.5 py-2 bg-[#16161B] border-b border-[#262626]"
              >
                <View className="flex-row items-center gap-1.5">
                  {collapsed ? (
                    <ChevronRight size={13} color="#A1A1AA" />
                  ) : (
                    <ChevronDown size={13} color="#A1A1AA" />
                  )}
                  <Text className="text-[11px] font-extrabold text-white">
                    {group.name}
                  </Text>
                </View>
                <Text className="text-[10px] font-bold text-[#71717A]">
                  {group.items.length}
                </Text>
              </Pressable>

              {!collapsed && (
                <View className="p-1.5 gap-1">
                  {group.items.map((node) => {
                    const isSelected = selectedHtmlElement?.eid === node.eid;
                    return (
                      <Pressable
                        key={node.eid}
                        onPress={() => handleSelectNode(node)}
                        style={{
                          marginLeft: Math.max(0, (node.depth - 1) * 8),
                          borderWidth: 1,
                          borderColor: isSelected ? "#38BDF8" : "#262626",
                          backgroundColor: isSelected
                            ? "rgba(56,189,248,0.12)"
                            : "#121212",
                          borderRadius: 9,
                          paddingHorizontal: 8,
                          paddingVertical: 6,
                        }}
                        className="flex-row items-center justify-between gap-1.5"
                      >
                        <View className="flex-1 min-w-0">
                          <View className="flex-row items-center gap-1.5">
                            <View className="px-1.5 py-0.5 rounded bg-[#18181B] border border-[#333333]">
                              <Text className="text-[9px] font-extrabold text-[#38BDF8]">
                                {node.tagName}
                              </Text>
                            </View>
                            <Text
                              numberOfLines={1}
                              className="text-[11px] font-bold text-white flex-1"
                            >
                              {node.label}
                            </Text>
                          </View>
                          {Boolean(node.previewText) && (
                            <Text
                              numberOfLines={1}
                              className="text-[10px] text-[#A1A1AA] mt-0.5"
                            >
                              {node.previewText}
                            </Text>
                          )}
                        </View>
                        <View className="flex-row items-center gap-0.5">
                          {node.canMoveUp && !node.locked && (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation?.();
                                handleMoveSibling(node, "up");
                              }}
                              className="p-1 rounded bg-[#18181B]"
                              accessibilityLabel="Move up"
                            >
                              <ChevronUp size={12} color="#38BDF8" />
                            </Pressable>
                          )}
                          {node.canMoveDown && !node.locked && (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation?.();
                                handleMoveSibling(node, "down");
                              }}
                              className="p-1 rounded bg-[#18181B]"
                              accessibilityLabel="Move down"
                            >
                              <ChevronDown size={12} color="#3B82F6" />
                            </Pressable>
                          )}
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation?.();
                              handleToggleHide(node);
                            }}
                            className="p-1 rounded bg-[#18181B]"
                            accessibilityLabel={node.hidden ? "Show" : "Hide"}
                          >
                            {node.hidden ? (
                              <EyeOff size={12} color="#71717A" />
                            ) : (
                              <Eye size={12} color="#10B981" />
                            )}
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation?.();
                              handleToggleLock(node);
                            }}
                            className="p-1 rounded bg-[#18181B]"
                            accessibilityLabel={node.locked ? "Unlock" : "Lock"}
                          >
                            {node.locked ? (
                              <Lock size={12} color="#F59E0B" />
                            ) : (
                              <Unlock size={12} color="#71717A" />
                            )}
                          </Pressable>
                          {!node.isProtected && (
                            <>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  handleDuplicateNode(node);
                                }}
                                className="p-1 rounded bg-[#18181B]"
                                accessibilityLabel="Duplicate"
                              >
                                <Copy size={12} color="#818CF8" />
                              </Pressable>
                              {!node.locked && (
                                <Pressable
                                  onPress={(e) => {
                                    e.stopPropagation?.();
                                    handleDeleteNode(node);
                                  }}
                                  className="p-1 rounded bg-[#2A1215]"
                                  accessibilityLabel="Delete"
                                >
                                  <Trash2 size={12} color="#FCA5A5" />
                                </Pressable>
                              )}
                            </>
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

export function LayersDrawer() {
  const htmlMode = useEditorStore((s) => s.htmlMode);
  if (htmlMode) {
    return <HtmlLayersList />;
  }
  return <ArtboardLayersDrawer />;
}

function ArtboardLayersDrawer() {
  const doc = useEditorStore((s) => s.doc);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElement = useEditorStore((s) => s.selectElement);
  const enterGroup = useEditorStore((s) => s.enterGroup);
  const commit = useEditorStore((s) => s.commit);
  const homeData = useHomeData();

  const allGlobalGroups = useMemo(() => {
    const list: Array<{
      sectionId: string;
      sectionName: string;
      groupId: string;
      name: string;
      members: SiteElement[];
    }> = [];
    for (const sec of doc.sections) {
      const ab = getActiveArtboard(sec, breakpoint);
      if (!ab) continue;
      const seen = new Set<string>();
      for (const el of ab.elements) {
        if (!el.groupId || seen.has(el.groupId)) continue;
        seen.add(el.groupId);
        const members = ab.elements.filter((m) => m.groupId === el.groupId);
        list.push({
          sectionId: sec.id,
          sectionName: sec.name,
          groupId: el.groupId,
          name: ab.groups?.[el.groupId]?.name || el.groupId,
          members,
        });
      }
    }
    return list;
  }, [doc.sections, breakpoint]);

  const [renamingKey, setRenamingKey] = useState<string | null>(null);
  const [multiSelect, setMultiSelect] = useState(false);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTargetIndex, setDragTargetIndex] = useState<number | null>(null);

  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragStateRef = useRef<{
    dragType: "element" | "group";
    dragKey: string;
    startIdx: number;
  } | null>(null);

  const section = doc.sections.find((s) => s.id === selectedSectionId);
  const artboard = getActiveArtboard(section, breakpoint);

  const sortedLayers = useMemo(() => {
    if (!artboard) return [];
    return [...artboard.elements].sort((a, b) => b.z - a.z);
  }, [artboard]);

  const displayItems = useMemo<LayerDisplayItem[]>(() => {
    if (!artboard) return [];
    const items: LayerDisplayItem[] = [];
    const seenGroups = new Set<string>();
    const byGroup = new Map<string, SiteElement[]>();

    for (const el of sortedLayers) {
      if (el.groupId) {
        const list = byGroup.get(el.groupId) ?? [];
        list.push(el);
        byGroup.set(el.groupId, list);
      }
    }

    for (const el of sortedLayers) {
      if (el.groupId) {
        if (seenGroups.has(el.groupId)) continue;
        seenGroups.add(el.groupId);
        const members = byGroup.get(el.groupId) ?? [el];
        const meta = artboard.groups?.[el.groupId];
        const collapsed = meta?.collapsed ?? false;
        items.push({
          kind: "group",
          groupId: el.groupId,
          name: meta?.name || `Group (${members.length})`,
          collapsed,
          members,
        });
        if (!collapsed) {
          for (const m of members) {
            items.push({ kind: "element", el: m, inGroup: true });
          }
        }
      } else {
        items.push({ kind: "element", el, inGroup: false });
      }
    }
    return items;
  }, [artboard, sortedLayers]);

  if (!section || section.kind !== "artboard" || !artboard) {
    return (
      <View className="p-4 gap-3">
        <Text className="text-xs font-semibold text-[#9AA3B2]">
          {section?.kind === "builtin"
            ? `"${section.name}" is currently a built-in section. Tap below to inspect & reorder every element layer.`
            : "Tap any section on the canvas to view its layers."}
        </Text>
        {section?.kind === "builtin" && (
          <Pressable
            onPress={() => {
              const converted = convertBuiltinSection(section, homeData);
              if (converted.kind === "artboard") {
                commit(`Edit ${section.name} layers`, (prev) => ({
                  ...prev,
                  sections: prev.sections.map((s) =>
                    s.id === section.id ? converted : s
                  ),
                }));
              }
            }}
            className="min-h-[44px] rounded-xl bg-[#3B82F6] items-center justify-center px-3"
          >
            <Text className="text-xs font-extrabold text-white">
              Show Editable Layers
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const reorderElementsByDrop = (
    dragType: "element" | "group",
    dragKey: string,
    targetDisplayIdx: number
  ) => {
    // Build a flat list of element IDs from displayItems to preserve collapsed groups cleanly
    const targetItem = displayItems[targetDisplayIdx];
    commit("Reorder layer", (prev) =>
      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => {
        const currentSorted = [...ab.elements].sort((a, b) => b.z - a.z);
        const movingIds = new Set<string>(
          dragType === "group"
            ? currentSorted.filter((e) => e.groupId === dragKey).map((e) => e.id)
            : [dragKey]
        );
        if (movingIds.size === 0) return ab;

        const movingEls = currentSorted.filter((e) => movingIds.has(e.id));
        const remaining = currentSorted.filter((e) => !movingIds.has(e.id));

        let anchorId: string | null = null;
        let insertAfter = false;
        if (targetItem) {
          if (targetItem.kind === "element") {
            anchorId = targetItem.el.id;
          } else {
            anchorId = targetItem.members[0]?.id ?? null;
          }
        }
        if (!targetItem && targetDisplayIdx >= displayItems.length) {
          insertAfter = true;
        }

        let insertAt = insertAfter ? remaining.length : 0;
        if (anchorId && !insertAfter) {
          const found = remaining.findIndex((e) => e.id === anchorId);
          if (found >= 0) {
            const origDragIdx = displayItems.findIndex((it) =>
              dragType === "group"
                ? it.kind === "group" && it.groupId === dragKey
                : it.kind === "element" && it.el.id === dragKey
            );
            insertAt = targetDisplayIdx > origDragIdx ? found + 1 : found;
          }
        }

        const next = [...remaining];
        next.splice(Math.max(0, Math.min(next.length, insertAt)), 0, ...movingEls);
        const total = next.length;
        return {
          ...ab,
          elements: next.map((el, i) => ({ ...el, z: total - i })),
        };
      })
    );
  };

  const handleGripPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    dragType: "element" | "group",
    dragKey: string,
    rowIdx: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    dragStateRef.current = { dragType, dragKey, startIdx: rowIdx };
    setDraggingId(dragKey);
    setDragTargetIndex(rowIdx);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    const pointerY = e.clientY;
    let bestIdx = dragStateRef.current.startIdx;
    let bestDist = Infinity;

    displayItems.forEach((item, idx) => {
      const key =
        item.kind === "group" ? `grp:${item.groupId}` : `el:${item.el.id}`;
      const node = rowRefs.current.get(key);
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const dist = Math.abs(pointerY - midY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setDragTargetIndex(bestIdx);
  };

  const handleGripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const { dragType, dragKey, startIdx } = dragStateRef.current;
    const targetIdx = dragTargetIndex ?? startIdx;
    dragStateRef.current = null;
    setDraggingId(null);
    setDragTargetIndex(null);
    if (targetIdx !== startIdx) {
      reorderElementsByDrop(dragType, dragKey, targetIdx);
    }
  };

  // Grouping helper state
  const selectedElements = artboard.elements.filter((e) =>
    checkedIds.includes(e.id)
  );
  const canGroup = selectedElements.length >= 2;
  const activeElObj = artboard.elements.find((e) => e.id === selectedElementId);
  const canUngroup =
    selectedElements.some((e) => Boolean(e.groupId)) ||
    Boolean(activeElObj?.groupId);

  const handleGroupSelected = () => {
    if (!canGroup) return;
    const gid = `grp_${makeEditorId("el")}`;
    const existingCount = Object.keys(artboard.groups ?? {}).length;
    const label = `Group ${existingCount + 1}`;
    const targetIds = new Set(checkedIds);

    commit("Group layers", (prev) =>
      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
        ...ab,
        groups: {
          ...(ab.groups ?? {}),
          [gid]: { name: label, collapsed: true },
        },
        elements: ab.elements.map((el) =>
          targetIds.has(el.id) ? { ...el, groupId: gid } : el
        ),
      }))
    );
    setMultiSelect(false);
    setCheckedIds([]);
  };

  const handleUngroup = () => {
    const groupIdsToDissolve = new Set<string>();
    for (const el of selectedElements) {
      if (el.groupId) groupIdsToDissolve.add(el.groupId);
    }
    if (groupIdsToDissolve.size === 0 && activeElObj?.groupId) {
      groupIdsToDissolve.add(activeElObj.groupId);
    }
    if (groupIdsToDissolve.size === 0) return;

    commit("Ungroup layers", (prev) =>
      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => {
        const nextGroups = { ...(ab.groups ?? {}) };
        for (const gid of groupIdsToDissolve) {
          delete nextGroups[gid];
        }
        return {
          ...ab,
          groups: nextGroups,
          elements: ab.elements.map((el) =>
            el.groupId && groupIdsToDissolve.has(el.groupId)
              ? { ...el, groupId: undefined }
              : el
          ),
        };
      })
    );
    setCheckedIds([]);
  };

  const handleAddAdjustmentLayer = () => {
    const newId = makeEditorId("el");
    const maxZ = artboard.elements.reduce((m, e) => Math.max(m, e.z), 0);
    const props = sanitizeElementProps("adjustment", {
      brightness: 105,
      contrast: 108,
      saturation: 105,
      hueRotate: 0,
      blur: 0,
      grayscale: 0,
      sepia: 0,
    });
    commit("Add adjustment layer", (prev) =>
      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
        ...ab,
        elements: [
          ...ab.elements,
          {
            id: newId,
            kind: "adjustment",
            name: "Adjustment",
            x: 0,
            y: 0,
            w: ab.width,
            h: ab.height,
            z: maxZ + 1,
            rotation: 0,
            opacity: 1,
            locked: false,
            hidden: false,
            props,
          },
        ],
      }))
    );
    selectElement(section.id, newId);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        backgroundColor: "#111827",
      }}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 8, gap: 4 }}
      >
        {doc.sections.length > 1 && (
          <View className="mb-2 gap-1.5 rounded-xl border border-[#262626] bg-[#0A0A0A] p-2">
            <Text className="text-[10px] font-black uppercase tracking-wider text-[#A1A1AA]">
              Page Sections &amp; Groups
            </Text>
            <View className="flex-row flex-wrap gap-1.5">
              {doc.sections.map((sec) => {
                const activeSec = sec.id === section.id;
                return (
                  <Pressable
                    key={`sec_chip_${sec.id}`}
                    onPress={() => {
                      enterGroup(null);
                      selectSection(sec.id);
                    }}
                    className={`rounded-lg px-2 py-1 border ${
                      activeSec
                        ? "bg-[#FFFFFF] border-[#FFFFFF]"
                        : "bg-[#121212] border-[#262626]"
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-extrabold ${
                        activeSec ? "text-[#000000]" : "text-[#FFFFFF]"
                      }`}
                    >
                      {sec.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {allGlobalGroups.length > 0 && (
              <View className="mt-1 gap-1">
                {allGlobalGroups.map((grp) => {
                  const firstId = grp.members[0]?.id;
                  const isActiveGroup =
                    selectedSectionId === grp.sectionId &&
                    grp.members.some((m) => m.id === selectedElementId);
                  const allLocked = grp.members.every((m) => Boolean(m.locked));
                  const allHidden = grp.members.every((m) => Boolean(m.hidden));
                  return (
                    <div
                      key={`g_${grp.sectionId}_${grp.groupId}`}
                      style={{
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        padding: "5px 8px",
                        borderRadius: 8,
                        backgroundColor: isActiveGroup ? "#1A1A1A" : "#121212",
                        border: isActiveGroup
                          ? "1px solid #FFFFFF"
                          : "1px solid #262626",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          enterGroup(null);
                          if (firstId) selectElement(grp.sectionId, firstId);
                          else selectSection(grp.sectionId);
                        }}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          textAlign: "left",
                          background: "transparent",
                          border: "none",
                          padding: 0,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 900,
                            padding: "1px 4px",
                            borderRadius: 4,
                            backgroundColor: "#262626",
                            color: "#FFFFFF",
                          }}
                        >
                          GRP
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: "#FFFFFF",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {grp.name}
                        </span>
                        <span style={{ fontSize: 10, color: "#A1A1AA", marginLeft: "auto" }}>
                          {grp.members.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commit("Toggle group lock", (prev) =>
                            updateArtboardInDoc(prev, grp.sectionId, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((m) =>
                                m.groupId === grp.groupId
                                  ? { ...m, locked: !allLocked }
                                  : m
                              ),
                            }))
                          )
                        }
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          border: allLocked ? "1px solid #FFFFFF" : "1px solid #262626",
                          backgroundColor: allLocked ? "#FFFFFF" : "#121212",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                        title={allLocked ? "Unlock group" : "Lock group"}
                      >
                        {allLocked ? (
                          <Lock size={11} color="#000000" />
                        ) : (
                          <Unlock size={11} color="#FFFFFF" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commit("Toggle group visibility", (prev) =>
                            updateArtboardInDoc(prev, grp.sectionId, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((m) =>
                                m.groupId === grp.groupId
                                  ? { ...m, hidden: !allHidden }
                                  : m
                              ),
                            }))
                          )
                        }
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          border: "1px solid #262626",
                          backgroundColor: "#121212",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                        title={allHidden ? "Show group" : "Hide group"}
                      >
                        {allHidden ? (
                          <EyeOff size={11} color="#A1A1AA" />
                        ) : (
                          <Eye size={11} color="#FFFFFF" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          commit("Delete group", (prev) =>
                            deleteGroupInDoc(prev, grp.sectionId, breakpoint, grp.groupId)
                          );
                          if (selectedSectionId === grp.sectionId) {
                            selectElement(grp.sectionId, null);
                          }
                        }}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          border: "1px solid #333333",
                          backgroundColor: "#121212",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                        title="Delete group"
                      >
                        <Trash2 size={11} color="#FFFFFF" />
                      </button>
                    </div>
                  );
                })}
              </View>
            )}
          </View>
        )}
        {displayItems.length === 0 ? (
          <View className="p-4 items-center">
            <Text className="text-xs text-[#9AA3B2]">
              No layers yet. Use Text or Elements below to add layers.
            </Text>
          </View>
        ) : (
          displayItems.map((item, idx) => {
            if (item.kind === "group") {
              const groupKey = `grp:${item.groupId}`;
              const isDraggingThis = draggingId === item.groupId;
              const isDropTarget =
                draggingId !== null && dragTargetIndex === idx;
              const allLocked = item.members.every((m) => Boolean(m.locked));
              const allHidden = item.members.every((m) => Boolean(m.hidden));
              const memberSelected = item.members.some(
                (m) => m.id === selectedElementId
              );

              return (
                <div
                  key={groupKey}
                  ref={(el) => {
                    if (el) rowRefs.current.set(groupKey, el);
                    else rowRefs.current.delete(groupKey);
                  }}
                  style={{
                    height: 52,
                    padding: "6px 8px",
                    gap: 8,
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    borderRadius: 10,
                    backgroundColor: memberSelected ? "#141414" : "#0A0A0A",
                    border: isDropTarget
                      ? "1.5px solid #FFFFFF"
                      : memberSelected
                      ? "1px solid #FFFFFF"
                      : "1px solid #262626",
                    opacity: isDraggingThis ? 0.55 : allHidden ? 0.45 : 1,
                    userSelect: "none",
                  }}
                >
                  <div
                    onPointerDown={(e) =>
                      handleGripPointerDown(e, "group", item.groupId, idx)
                    }
                    onPointerMove={handleGripPointerMove}
                    onPointerUp={handleGripPointerUp}
                    onPointerCancel={handleGripPointerUp}
                    style={{
                      width: 24,
                      height: 40,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "grab",
                      touchAction: "none",
                      flexShrink: 0,
                    }}
                    title="Drag to reorder group"
                  >
                    <GripIcon />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      commit("Toggle group folder", (prev) =>
                        updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                          ...ab,
                          groups: {
                            ...(ab.groups ?? {}),
                            [item.groupId]: {
                              name: item.name,
                              collapsed: !item.collapsed,
                            },
                          },
                        }))
                      )
                    }
                    style={{
                      width: 24,
                      height: 36,
                      border: "none",
                      background: "transparent",
                      color: "#94A3B8",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                      flexShrink: 0,
                    }}
                    aria-label={item.collapsed ? "Expand group" : "Collapse group"}
                  >
                    {item.collapsed ? (
                      <ChevronRight size={14} color="#94A3B8" />
                    ) : (
                      <ChevronDown size={14} color="#94A3B8" />
                    )}
                  </button>

                  <div
                    onClick={() => {
                      const first = item.members[0];
                      enterGroup(null);
                      if (first) selectElement(section.id, first.id);
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    {renamingKey === groupKey ? (
                      <TextInput
                        value={item.name}
                        autoFocus
                        onBlur={() => setRenamingKey(null)}
                        onSubmitEditing={() => setRenamingKey(null)}
                        onChangeText={(txt) =>
                          commit(
                            "Rename group",
                            (prev) =>
                              updateArtboardInDoc(
                                prev,
                                section.id,
                                breakpoint,
                                (ab) => ({
                                  ...ab,
                                  groups: {
                                    ...(ab.groups ?? {}),
                                    [item.groupId]: {
                                      collapsed: item.collapsed,
                                      name: txt,
                                    },
                                  },
                                })
                              ),
                            `rename-grp-${item.groupId}`
                          )
                        }
                        className="rounded border border-[#3B82F6] bg-[#181B22] px-1.5 py-0.5 text-xs font-bold text-[#E6E9EF]"
                      />
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 900,
                            padding: "1px 4px",
                            borderRadius: 4,
                            backgroundColor: "#1E293B",
                            color: "#FBBF24",
                            flexShrink: 0,
                          }}
                        >
                          GRP
                        </span>
                        <span
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setRenamingKey(groupKey);
                          }}
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#F8FAFC",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() =>
                        commit("Toggle group lock", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((m) =>
                              m.groupId === item.groupId
                                ? { ...m, locked: !allLocked }
                                : m
                            ),
                          }))
                        )
                      }
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: "1px solid #1F2937",
                        backgroundColor: allLocked ? "rgba(245,158,11,0.18)" : "#181B22",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                      title={allLocked ? "Unlock group" : "Lock group"}
                    >
                      {allLocked ? (
                        <Lock size={13} color="#F59E0B" />
                      ) : (
                        <Unlock size={13} color="#94A3B8" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        commit("Toggle group visibility", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((m) =>
                              m.groupId === item.groupId
                                ? { ...m, hidden: !allHidden }
                                : m
                            ),
                          }))
                        )
                      }
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: "1px solid #1F2937",
                        backgroundColor: "#181B22",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                      title={allHidden ? "Show group" : "Hide group"}
                    >
                      {allHidden ? (
                        <EyeOff size={13} color="#64748B" />
                      ) : (
                        <Eye size={13} color="#E2E8F0" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        commit("Delete group", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => {
                            const nextGroups = { ...(ab.groups ?? {}) };
                            delete nextGroups[item.groupId];
                            return {
                              ...ab,
                              groups: nextGroups,
                              elements: ab.elements.filter(
                                (m) => m.groupId !== item.groupId
                              ),
                            };
                          })
                        );
                      }}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: "1px solid rgba(239,68,68,0.35)",
                        backgroundColor: "rgba(239,68,68,0.12)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                      title="Delete group"
                    >
                      <Trash2 size={13} color="#EF4444" />
                    </button>
                  </div>
                </div>
              );
            }

            const el = item.el;
            const rowKey = `el:${el.id}`;
            const active = selectedElementId === el.id;
            const badge = KIND_BADGE[el.kind] ?? {
              ...DEFAULT_KIND_BADGE,
              label: String(el?.kind ?? "EL").toUpperCase().slice(0, 5),
            };
            const isChecked = checkedIds.includes(el.id);
            const isDraggingThis = draggingId === el.id;
            const isDropTarget =
              draggingId !== null && dragTargetIndex === idx;

            return (
              <div
                key={el.id}
                ref={(node) => {
                  if (node) rowRefs.current.set(rowKey, node);
                  else rowRefs.current.delete(rowKey);
                }}
                style={{
                  height: 52,
                  padding: "6px 8px",
                  paddingLeft: item.inGroup ? 18 : 8,
                  gap: 8,
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  borderRadius: 10,
                  backgroundColor: active ? "#141414" : "#0A0A0A",
                  border: isDropTarget
                    ? "1.5px solid #FFFFFF"
                    : active
                    ? "1px solid #FFFFFF"
                    : "1px solid #262626",
                  opacity: isDraggingThis ? 0.5 : el.hidden ? 0.45 : 1,
                  userSelect: "none",
                }}
              >
                {multiSelect ? (
                  <button
                    type="button"
                    onClick={() => toggleCheck(el.id)}
                    style={{
                      width: 24,
                      height: 36,
                      border: "none",
                      background: "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                    aria-label={`Select ${el.name}`}
                  >
                    <span
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        border: isChecked
                          ? "2px solid #FFFFFF"
                          : "1.5px solid #A1A1AA",
                        backgroundColor: isChecked ? "#FFFFFF" : "transparent",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#000000",
                        fontSize: 10,
                        fontWeight: 900,
                      }}
                    >
                      {isChecked ? "✓" : ""}
                    </span>
                  </button>
                ) : (
                  <div
                    onPointerDown={(e) =>
                      handleGripPointerDown(e, "element", el.id, idx)
                    }
                    onPointerMove={handleGripPointerMove}
                    onPointerUp={handleGripPointerUp}
                    onPointerCancel={handleGripPointerUp}
                    style={{
                      width: 24,
                      height: 40,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "grab",
                      touchAction: "none",
                      flexShrink: 0,
                    }}
                    title="Drag to reorder layer"
                  >
                    <GripIcon />
                  </div>
                )}

                <div
                  onClick={() => {
                    if (multiSelect) {
                      toggleCheck(el.id);
                    } else {
                      if (el.groupId) enterGroup(el.groupId);
                      else enterGroup(null);
                      selectElement(section.id, el.id);
                    }
                  }}
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    flex: 1,
                    minWidth: 0,
                    cursor: "pointer",
                  }}
                >
                  <LayerThumbnail el={el} />

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      gap: 2,
                    }}
                  >
                    {renamingKey === rowKey ? (
                      <TextInput
                        value={el.name}
                        autoFocus
                        onBlur={() => setRenamingKey(null)}
                        onSubmitEditing={() => setRenamingKey(null)}
                        onChangeText={(txt) =>
                          commit(
                            "Rename layer",
                            (prev) =>
                              updateElementInDoc(
                                prev,
                                section.id,
                                breakpoint,
                                el.id,
                                (cur) => ({ ...cur, name: txt })
                              ),
                            `rename-el-${el.id}`
                          )
                        }
                        className="rounded border border-[#3B82F6] bg-[#181B22] px-1.5 py-0.5 text-xs font-bold text-[#E6E9EF]"
                      />
                    ) : (
                      <>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <span
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setRenamingKey(rowKey);
                            }}
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: "#E2E8F0",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {el.name}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 900,
                              color: badge?.color ?? "#FFFFFF",
                              backgroundColor: "#141414",
                              border: "1px solid #262626",
                              borderRadius: 4,
                              padding: "0px 4px",
                              lineHeight: "14px",
                            }}
                          >
                            {badge?.label ?? "EL"}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenamingKey(rowKey);
                            }}
                            style={{
                              border: "none",
                              background: "transparent",
                              padding: 0,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                            }}
                            title="Rename layer"
                          >
                            <EditIcon size={10} color="#64748B" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right compact action icons: Lock, Eye, Delete (always clickable even when locked) */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    flexShrink: 0,
                  }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commit("Toggle lock", (prev) =>
                        updateElementInDoc(
                          prev,
                          section.id,
                          breakpoint,
                          el.id,
                          (cur) => ({ ...cur, locked: !cur.locked })
                        )
                      );
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: el.locked
                        ? "1px solid #FFFFFF"
                        : "1px solid #262626",
                      backgroundColor: el.locked ? "#FFFFFF" : "#121212",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                    title={el.locked ? "Unlock layer" : "Lock layer"}
                    aria-label={el.locked ? "Unlock layer" : "Lock layer"}
                  >
                    {el.locked ? (
                      <Lock size={13} color="#000000" />
                    ) : (
                      <Unlock size={13} color="#FFFFFF" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commit("Toggle visibility", (prev) =>
                        updateElementInDoc(
                          prev,
                          section.id,
                          breakpoint,
                          el.id,
                          (cur) => ({ ...cur, hidden: !cur.hidden })
                        )
                      );
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: "1px solid #262626",
                      backgroundColor: "#121212",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                    title={el.hidden ? "Show layer" : "Hide layer"}
                    aria-label={el.hidden ? "Show layer" : "Hide layer"}
                  >
                    {el.hidden ? (
                      <EyeOff size={13} color="#A1A1AA" />
                    ) : (
                      <Eye size={13} color="#FFFFFF" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commit("Delete layer", (prev) =>
                        updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                          ...ab,
                          elements: ab.elements.filter((x) => x.id !== el.id),
                        }))
                      );
                      if (selectedElementId === el.id) {
                        selectElement(section.id, null);
                      }
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      border: "1px solid #333333",
                      backgroundColor: "#121212",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                    title="Delete layer"
                    aria-label="Delete layer"
                  >
                    <Trash2 size={13} color="#FFFFFF" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </ScrollView>

      {/* Bottom Toolbar: Multi-Select, Group/Ungroup, + Adj */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          padding: "8px",
          borderTop: "1px solid #262626",
          backgroundColor: "#000000",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setMultiSelect((m) => !m);
            setCheckedIds([]);
          }}
          style={{
            minHeight: 36,
            padding: "0 10px",
            borderRadius: 8,
            border: multiSelect ? "1px solid #FFFFFF" : "1px solid #262626",
            backgroundColor: multiSelect ? "#FFFFFF" : "#121212",
            color: multiSelect ? "#000000" : "#FFFFFF",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          {multiSelect ? `Done (${checkedIds.length})` : "Select"}
        </button>

        {canGroup && (
          <button
            type="button"
            onClick={handleGroupSelected}
            style={{
              minHeight: 36,
              flex: 1,
              padding: "0 10px",
              borderRadius: 8,
              border: "none",
              backgroundColor: "#FFFFFF",
              color: "#000000",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Group ({checkedIds.length})
          </button>
        )}

        {!canGroup && canUngroup && (
          <button
            type="button"
            onClick={handleUngroup}
            style={{
              minHeight: 36,
              flex: 1,
              padding: "0 10px",
              borderRadius: 8,
              border: "1px solid #FFFFFF",
              backgroundColor: "#121212",
              color: "#FFFFFF",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Ungroup
          </button>
        )}

        <button
          type="button"
          onClick={handleAddAdjustmentLayer}
          style={{
            minHeight: 36,
            padding: "0 10px",
            borderRadius: 8,
            border: "1px solid #262626",
            backgroundColor: "#121212",
            color: "#FFFFFF",
            fontSize: 11,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            gap: 4,
            cursor: "pointer",
            marginLeft: "auto",
          }}
          title="Add non-destructive Adjustment Layer"
        >
          <Plus size={13} color="#FFFFFF" />
          <span>Adj</span>
        </button>
      </div>
    </div>
  );
}
