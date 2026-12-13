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
  ImageIcon,
  Lock,
  Plus,
  SlidersHorizontal,
  Sparkles,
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

type LayerFilterMode = "media" | "all" | "text" | "raw";

const HTML_CHECKERBOARD_BG =
  "repeating-conic-gradient(#2a2d35 0% 25%, #3c404a 0% 50%) 50% / 10px 10px";

function resolveThumbUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return `/${trimmed.replace(/^\.?\//, "")}`;
}

function SixDotGrip() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "3px 3px",
        gridTemplateRows: "3px 3px 3px",
        gap: 3,
        padding: "6px 4px",
        opacity: 0.72,
      }}
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <span
          key={idx}
          style={{
            width: 3,
            height: 3,
            borderRadius: 999,
            backgroundColor: "#CBD5E1",
            display: "block",
          }}
        />
      ))}
    </div>
  );
}

function formatBadgeColors(badge: string): { bg: string; text: string } {
  const b = badge.toUpperCase();
  if (b === "WEBP" || b === "PNG" || b === "JPG" || b === "JPEG" || b === "SVG") {
    return { bg: "rgba(56,189,248,0.16)", text: "#38BDF8" };
  }
  if (b === "BG" || b === "CANVAS") {
    return { bg: "rgba(16,185,129,0.18)", text: "#34D399" };
  }
  if (b === "LR" || b === "ADJ") {
    return { bg: "rgba(250,204,21,0.18)", text: "#FACC15" };
  }
  if (b === "CARD") {
    return { bg: "rgba(168,85,247,0.18)", text: "#C084FC" };
  }
  return { bg: "rgba(148,163,184,0.16)", text: "#CBD5E1" };
}

function HtmlLayersList() {
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const selectedHtmlElement = useEditorStore((s) => s.selectedHtmlElement);
  const selectHtmlElement = useEditorStore((s) => s.selectHtmlElement);
  const requestScrollToHtmlEid = useEditorStore((s) => s.requestScrollToHtmlEid);
  const htmlLayerThumbnails = useEditorStore((s) => s.htmlLayerThumbnails);
  const mutateHtmlElementByEid = useEditorStore((s) => s.mutateHtmlElementByEid);
  const requestHtmlLayerAction = useEditorStore((s) => s.requestHtmlLayerAction);

  const [filterMode, setFilterMode] = useState<LayerFilterMode>("media");
  const [collapsedArtboards, setCollapsedArtboards] = useState<{
    navbar: boolean;
    main: boolean;
    footer: boolean;
  }>({ navbar: false, main: false, footer: false });
  const [menuEid, setMenuEid] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    dragEid: string;
    overEid: string | null;
    position: "before" | "after";
  } | null>(null);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const allNodes = useMemo(() => readHtmlElementsTree(htmlContent), [htmlContent]);

  const navbarNodes = useMemo(
    () => allNodes.filter((n) => n.artboard === "navbar" && (filterMode === "raw" || n.layerType !== "other")),
    [allNodes, filterMode]
  );

  const footerNodes = useMemo(
    () => allNodes.filter((n) => n.artboard === "footer" && (filterMode === "raw" || n.layerType !== "other")),
    [allNodes, filterMode]
  );

  const mainRawNodes = useMemo(
    () => allNodes.filter((n) => n.artboard === "main"),
    [allNodes]
  );

  const counts = useMemo(() => {
    let media = 0;
    let text = 0;
    for (const n of mainRawNodes) {
      if (
        n.layerType === "bg" ||
        n.layerType === "sky" ||
        n.layerType === "image" ||
        n.layerType === "adj" ||
        n.layerType === "card"
      ) {
        media++;
      } else if (n.layerType === "text") {
        text++;
      }
    }
    return { media, text, all: mainRawNodes.length };
  }, [mainRawNodes]);

  const visibleMainNodes = useMemo(() => {
    if (filterMode === "media") {
      return mainRawNodes.filter(
        (n) =>
          n.layerType === "bg" ||
          n.layerType === "sky" ||
          n.layerType === "image" ||
          n.layerType === "adj" ||
          n.layerType === "card"
      );
    }
    if (filterMode === "text") {
      return mainRawNodes.filter((n) => n.layerType === "text");
    }
    if (filterMode === "all") {
      return mainRawNodes.filter((n) => n.layerType !== "other" || n.hasLightroom);
    }
    return mainRawNodes;
  }, [mainRawNodes, filterMode]);

  const visibleNodes = visibleMainNodes;

  const handleSelectNode = (node: HtmlLayerNode) => {
    requestScrollToHtmlEid(node.eid);
  };

  const handleToggleHide = (node: HtmlLayerNode) => {
    mutateHtmlElementByEid(node.eid, node.hidden ? "Show layer" : "Hide layer", {
      type: "set-attr",
      hidden: !node.hidden,
    });
  };

  const handleToggleLock = (node: HtmlLayerNode) => {
    mutateHtmlElementByEid(node.eid, node.locked ? "Unlock layer" : "Lock layer", {
      type: "set-attr",
      locked: !node.locked,
    });
  };

  const handleDuplicateNode = (node: HtmlLayerNode) => {
    if (node.isProtected) return;
    mutateHtmlElementByEid(node.eid, "Duplicate layer", { type: "duplicate" });
    setMenuEid(null);
  };

  const handleDeleteNode = (node: HtmlLayerNode) => {
    if (node.isProtected || node.locked) return;
    mutateHtmlElementByEid(node.eid, "Delete layer", { type: "delete" });
    if (selectedHtmlElement?.eid === node.eid) {
      selectHtmlElement(null);
    }
    if (menuEid === node.eid) setMenuEid(null);
  };

  const handleAddAdjLayer = () => {
    const res = mutateHtmlElementByEid(
      selectedHtmlElement?.eid || "root",
      "Add Adjustment Layer",
      { type: "add-adj-layer" }
    );
    setFilterMode("media");
    if (res.nextEid) {
      requestScrollToHtmlEid(res.nextEid);
      requestHtmlLayerAction("adjust", res.nextEid);
    }
  };

  const handleGripPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    node: HtmlLayerNode
  ) => {
    if (node.isProtected || node.isPositionLocked || node.locked || node.layerType === "sky") return;
    e.stopPropagation();
    e.preventDefault();
    setMenuEid(null);
    setDragState({ dragEid: node.eid, overEid: node.eid, position: "before" });

    let latestOver: string | null = node.eid;
    let latestPos: "before" | "after" = "before";

    const findTargetAtY = (clientY: number) => {
      let bestEid: string | null = null;
      let bestDist = Infinity;
      let bestPos: "before" | "after" = "before";
      for (const candidate of visibleNodes) {
        const el = rowRefs.current[candidate.eid];
        if (!el || candidate.eid === node.eid) continue;
        if (candidate.isProtected || candidate.isPositionLocked || candidate.layerType === "sky") continue;
        const r = el.getBoundingClientRect();
        const mid = r.top + r.height / 2;
        const dist = Math.abs(clientY - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestEid = candidate.eid;
          bestPos = clientY < mid ? "before" : "after";
        }
      }
      return { bestEid, bestPos };
    };

    const onMove = (ev: PointerEvent) => {
      const { bestEid, bestPos } = findTargetAtY(ev.clientY);
      latestOver = bestEid;
      latestPos = bestPos;
      setDragState({ dragEid: node.eid, overEid: bestEid, position: bestPos });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (latestOver && latestOver !== node.eid) {
        mutateHtmlElementByEid(node.eid, "Reorder layer", {
          type: "move-order",
          targetEid: latestOver,
          position: latestPos,
        });
      }
      setDragState(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        backgroundColor: "#0B0D12",
      }}
    >
      {/* Top Action Header (+ Image / BG, + Adj Layer) */}
      <div
        style={{
          padding: "8px 10px",
          borderBottom: "1px solid #1E222E",
          display: "flex",
          flexDirection: "column",
          gap: 7,
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            onClick={() => requestHtmlLayerAction("add-image")}
            style={{
              flex: 1,
              height: 32,
              borderRadius: 9,
              border: "1px solid #2A344B",
              backgroundColor: "#141824",
              color: "#38BDF8",
              fontSize: 11,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              cursor: "pointer",
            }}
          >
            <Plus size={13} color="#38BDF8" />
            <span>Image / BG</span>
          </button>
          <button
            type="button"
            onClick={handleAddAdjLayer}
            style={{
              flex: 1,
              height: 32,
              borderRadius: 9,
              border: "1px solid rgba(250,204,21,0.35)",
              backgroundColor: "rgba(250,204,21,0.1)",
              color: "#FACC15",
              fontSize: 11,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              cursor: "pointer",
            }}
          >
            <Sparkles size={12} color="#FACC15" />
            <span>+ Adj Layer</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div
          style={{
            display: "flex",
            gap: 4,
            overflowX: "auto",
            scrollbarWidth: "none",
          }}
        >
          {(
            [
              { id: "media", label: `Media & BG (${counts.media})` },
              { id: "all", label: `All (${counts.all})` },
              { id: "text", label: `Text (${counts.text})` },
              { id: "raw", label: "Raw DOM" },
            ] as const
          ).map((f) => {
            const active = filterMode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                style={{
                  padding: "4px 9px",
                  borderRadius: 999,
                  border: `1px solid ${active ? "#FFFFFF" : "#242836"}`,
                  backgroundColor: active ? "#FFFFFF" : "#141720",
                  color: active ? "#000000" : "#94A3B8",
                  fontSize: 10,
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable 3-Artboard PixelLab Visual Layer Stack */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 8,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {(
          [
            {
              id: "navbar" as const,
              title: "Artboard 1: Navbar",
              badge: "Position Locked",
              badgeColor: "#FBBF24",
              badgeBg: "rgba(245,158,11,0.14)",
              badgeBorder: "rgba(245,158,11,0.35)",
              nodes: navbarNodes,
            },
            {
              id: "main" as const,
              title: "Artboard 2: Main Page (Unified)",
              badge: "Unified Canvas",
              badgeColor: "#38BDF8",
              badgeBg: "rgba(56,189,248,0.14)",
              badgeBorder: "rgba(56,189,248,0.35)",
              nodes: visibleMainNodes,
            },
            {
              id: "footer" as const,
              title: "Artboard 3: Footer",
              badge: "Position Locked",
              badgeColor: "#FBBF24",
              badgeBg: "rgba(245,158,11,0.14)",
              badgeBorder: "rgba(245,158,11,0.35)",
              nodes: footerNodes,
            },
          ]
        ).map((artboardSec) => {
          const isCollapsed = collapsedArtboards[artboardSec.id];
          return (
            <div
              key={artboardSec.id}
              style={{
                borderRadius: 11,
                border: "1px solid #1E2434",
                backgroundColor: "#0E1119",
                overflow: "hidden",
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setCollapsedArtboards((cur) => ({
                    ...cur,
                    [artboardSec.id]: !cur[artboardSec.id],
                  }))
                }
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "7px 9px",
                  backgroundColor: "#141824",
                  border: "none",
                  borderBottom: isCollapsed ? "none" : "1px solid #1E2434",
                  cursor: "pointer",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                  {isCollapsed ? (
                    <ChevronRight size={13} color="#94A3B8" />
                  ) : (
                    <ChevronDown size={13} color="#94A3B8" />
                  )}
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 900,
                      color: "#F8FAFC",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {artboardSec.title}
                  </span>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: "#64748B" }}>
                    ({artboardSec.nodes.length})
                  </span>
                </div>

                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    color: artboardSec.badgeColor,
                    backgroundColor: artboardSec.badgeBg,
                    border: `1px solid ${artboardSec.badgeBorder}`,
                    padding: "2px 6px",
                    borderRadius: 999,
                    whiteSpace: "nowrap",
                  }}
                >
                  {artboardSec.badge}
                </span>
              </button>

              {!isCollapsed && (
                <div style={{ padding: 6, display: "flex", flexDirection: "column", gap: 6 }}>
                  {artboardSec.nodes.length === 0 ? (
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        backgroundColor: "#121621",
                        color: "#64748B",
                        fontSize: 10,
                        textAlign: "center",
                      }}
                    >
                      {artboardSec.id === "main"
                        ? 'No matching layers in this filter. Try "All" or add an Image / Adjustment layer above.'
                        : "Use Nav/Footer Editor or tap on stage to edit text & links."}
                    </div>
                  ) : (
                    artboardSec.nodes.map((node) => {
            const isSelected = selectedHtmlElement?.eid === node.eid;
            const liveThumb = resolveThumbUrl(
              htmlLayerThumbnails[node.eid] || node.thumbSrc
            );
            const badgeStyle = formatBadgeColors(node.formatBadge || "DOM");
            const canDrag = !node.isProtected && !node.isPositionLocked && !node.locked && node.layerType !== "sky";
            const isDropBefore =
              dragState?.overEid === node.eid && dragState.position === "before";
            const isDropAfter =
              dragState?.overEid === node.eid && dragState.position === "after";
            const isDragging = dragState?.dragEid === node.eid;
            const menuOpen = menuEid === node.eid;
            const canEditImage =
              node.isImage || node.layerType === "bg" || node.layerType === "image";
            const canDelete = !node.isProtected && !node.isPositionLocked && !node.locked;

            return (
              <div
                key={node.eid}
                ref={(el) => {
                  rowRefs.current[node.eid] = el;
                }}
                style={{ position: "relative" }}
              >
                {isDropBefore && (
                  <div
                    style={{
                      height: 3,
                      borderRadius: 999,
                      backgroundColor: "#EF4444",
                      boxShadow: "0 0 8px rgba(239,68,68,0.8)",
                      marginBottom: 4,
                    }}
                  />
                )}

                <div
                  onClick={() => handleSelectNode(node)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 6px 6px 2px",
                    borderRadius: 10,
                    border: `1.5px solid ${isSelected ? "#38BDF8" : "#222634"}`,
                    backgroundColor: isSelected
                      ? "rgba(56,189,248,0.12)"
                      : "#141720",
                    opacity: isDragging ? 0.5 : node.hidden ? 0.48 : 1,
                    cursor: "pointer",
                  }}
                >
                  {/* Far-left 6-dot Drag Grip */}
                  <div
                    onPointerDown={(e) => handleGripPointerDown(e, node)}
                    onClick={(e) => e.stopPropagation()}
                    title={canDrag ? "Drag to reorder" : "Fixed layer order"}
                    style={{
                      touchAction: "none",
                      cursor: canDrag ? "grab" : "default",
                      opacity: canDrag ? 1 : 0.22,
                      flexShrink: 0,
                    }}
                  >
                    <SixDotGrip />
                  </div>

                  {/* 56x40 PNG Checkerboard Thumbnail */}
                  <div
                    style={{
                      width: 56,
                      height: 40,
                      borderRadius: 7,
                      overflow: "hidden",
                      border: "1px solid #303545",
                      background: HTML_CHECKERBOARD_BG,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      position: "relative",
                    }}
                  >
                    {liveThumb ? (
                      <img
                        src={liveThumb}
                        alt={node.label}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: node.layerType === "bg" ? "cover" : "contain",
                          display: "block",
                        }}
                      />
                    ) : node.layerType === "adj" ? (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          background:
                            "linear-gradient(135deg, rgba(250,204,21,0.35), rgba(56,189,248,0.35), rgba(236,72,153,0.35))",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <SlidersHorizontal size={16} color="#FACC15" />
                      </div>
                    ) : node.layerType === "sky" ? (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          background:
                            node.eid === "sky:birds"
                              ? "linear-gradient(180deg, #1E3A8A, #38BDF8)"
                              : "linear-gradient(180deg, #334155, #94A3B8)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Sparkles size={15} color="#FFFFFF" />
                      </div>
                    ) : node.layerType === "card" ? (
                      <div
                        style={{
                          width: 42,
                          height: 26,
                          borderRadius: 5,
                          backgroundColor:
                            node.swatchColor && node.swatchColor !== "transparent"
                              ? node.swatchColor
                              : "rgba(56,189,248,0.22)",
                          border: "1px solid rgba(255,255,255,0.28)",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          padding: "2px 4px",
                          fontSize: 9,
                          fontWeight: 800,
                          color: "#F8FAFC",
                          textAlign: "center",
                          lineHeight: 1.15,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {node.previewText || node.label}
                      </div>
                    )}
                  </div>

                  {/* Title + Type Pill + Lightroom Dot */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: "#F8FAFC",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          flex: 1,
                        }}
                      >
                        {node.label}
                      </span>
                      {node.hasLightroom && (
                        <span
                          title="Lightroom adjustments active"
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 999,
                            backgroundColor: "#FACC15",
                            boxShadow: "0 0 6px rgba(250,204,21,0.8)",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        marginTop: 3,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          padding: "1px 5px",
                          borderRadius: 4,
                          backgroundColor: badgeStyle.bg,
                          color: badgeStyle.text,
                          letterSpacing: 0.3,
                        }}
                      >
                        {node.formatBadge}
                      </span>
                      {Boolean(node.previewText) && (
                        <span
                          style={{
                            fontSize: 9,
                            color: "#94A3B8",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {node.previewText}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right 2x2 PixelLab Action Icon Grid */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "24px 24px",
                      gridTemplateRows: "22px 22px",
                      gap: 3,
                      flexShrink: 0,
                    }}
                  >
                    {/* 1. Lock / Unlock */}
                    <button
                      type="button"
                      title={node.locked ? "Unlock layer" : "Lock layer"}
                      onClick={() => handleToggleLock(node)}
                      style={{
                        width: 24,
                        height: 22,
                        borderRadius: 5,
                        border: `1px solid ${node.locked ? "rgba(239,68,68,0.65)" : "#282D3B"}`,
                        backgroundColor: node.locked ? "rgba(239,68,68,0.16)" : "#1B1F2B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      {node.locked ? (
                        <Lock size={11} color="#EF4444" />
                      ) : (
                        <Unlock size={11} color="#E2E8F0" />
                      )}
                    </button>

                    {/* 2. Edit Quick Actions */}
                    <button
                      type="button"
                      title="Layer edit & Lightroom actions"
                      onClick={() => {
                        handleSelectNode(node);
                        setMenuEid((cur) => (cur === node.eid ? null : node.eid));
                      }}
                      style={{
                        width: 24,
                        height: 22,
                        borderRadius: 5,
                        border: `1px solid ${menuOpen ? "#38BDF8" : "#282D3B"}`,
                        backgroundColor: menuOpen ? "rgba(56,189,248,0.18)" : "#1B1F2B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      <EditIcon size={11} color={menuOpen ? "#38BDF8" : "#E2E8F0"} />
                    </button>

                    {/* 3. Hide / Show Eye */}
                    <button
                      type="button"
                      title={node.hidden ? "Show layer" : "Hide layer"}
                      onClick={() => handleToggleHide(node)}
                      style={{
                        width: 24,
                        height: 22,
                        borderRadius: 5,
                        border: `1px solid ${node.hidden ? "rgba(239,68,68,0.65)" : "#282D3B"}`,
                        backgroundColor: node.hidden ? "rgba(239,68,68,0.16)" : "#1B1F2B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      {node.hidden ? (
                        <EyeOff size={11} color="#EF4444" />
                      ) : (
                        <Eye size={11} color="#E2E8F0" />
                      )}
                    </button>

                    {/* 4. Delete */}
                    <button
                      type="button"
                      disabled={!canDelete}
                      title={canDelete ? "Delete layer" : "Core layer protected"}
                      onClick={() => handleDeleteNode(node)}
                      style={{
                        width: 24,
                        height: 22,
                        borderRadius: 5,
                        border: "1px solid #282D3B",
                        backgroundColor: canDelete ? "#22171B" : "#161922",
                        opacity: canDelete ? 1 : 0.28,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: canDelete ? "pointer" : "not-allowed",
                        padding: 0,
                      }}
                    >
                      <Trash2 size={11} color={canDelete ? "#FCA5A5" : "#64748B"} />
                    </button>
                  </div>
                </div>

                {/* Quick Actions Menu when Edit pencil clicked */}
                {menuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      marginTop: 4,
                      padding: 6,
                      borderRadius: 9,
                      border: "1px solid #2A3142",
                      backgroundColor: "#10131C",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 5,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuEid(null);
                        requestHtmlLayerAction("adjust", node.eid);
                      }}
                      style={{
                        padding: "5px 8px",
                        borderRadius: 7,
                        border: "1px solid rgba(56,189,248,0.4)",
                        backgroundColor: "rgba(56,189,248,0.14)",
                        color: "#38BDF8",
                        fontSize: 10,
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        cursor: "pointer",
                      }}
                    >
                      <SlidersHorizontal size={11} color="#38BDF8" />
                      <span>Adjust (Lightroom)</span>
                    </button>

                    {canEditImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuEid(null);
                          requestHtmlLayerAction("replace-image", node.eid);
                        }}
                        style={{
                          padding: "5px 8px",
                          borderRadius: 7,
                          border: "1px solid #2D3244",
                          backgroundColor: "#1B1E28",
                          color: "#FFFFFF",
                          fontSize: 10,
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          cursor: "pointer",
                        }}
                      >
                        <ImageIcon size={11} color="#FFFFFF" />
                        <span>Replace Image</span>
                      </button>
                    )}

                    {node.layerType !== "sky" && node.layerType !== "adj" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuEid(null);
                          requestHtmlLayerAction("edit-text", node.eid);
                        }}
                        style={{
                          padding: "5px 8px",
                          borderRadius: 7,
                          border: "1px solid #2D3244",
                          backgroundColor: "#1B1E28",
                          color: "#E2E8F0",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Edit Text
                      </button>
                    )}

                    {node.layerType !== "sky" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuEid(null);
                          requestHtmlLayerAction("transform", node.eid);
                        }}
                        style={{
                          padding: "5px 8px",
                          borderRadius: 7,
                          border: "1px solid #2D3244",
                          backgroundColor: "#1B1E28",
                          color: "#E2E8F0",
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Transform / Blend
                      </button>
                    )}

                    {!node.isProtected && (
                      <button
                        type="button"
                        onClick={() => handleDuplicateNode(node)}
                        style={{
                          padding: "5px 8px",
                          borderRadius: 7,
                          border: "1px solid #2D3244",
                          backgroundColor: "#1B1E28",
                          color: "#C4B5FD",
                          fontSize: 10,
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          cursor: "pointer",
                        }}
                      >
                        <Copy size={11} color="#C4B5FD" />
                        <span>Duplicate</span>
                      </button>
                    )}
                  </div>
                )}

                {isDropAfter && (
                  <div
                    style={{
                      height: 3,
                      borderRadius: 999,
                      backgroundColor: "#EF4444",
                      boxShadow: "0 0 8px rgba(239,68,68,0.8)",
                      marginTop: 4,
                    }}
                  />
                )}
              </div>
                    );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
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
