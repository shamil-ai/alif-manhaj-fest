import React, { useMemo, useRef, useState } from "react";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { makeEditorId } from "@/components/editor/useEditorStore";
import {
  buildBezierSvgPath,
  buildSmoothStrokePath,
  normalizeBezierAnchors,
  type BezierAnchor,
  type BezierPoint,
  type TextOnPathConfig,
} from "@/components/site/TextOnPathRenderer";
import type { SiteArtboard, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

export interface DrawStroke {
  color: string;
  width: number;
  opacity: number;
  points: BezierPoint[];
}

export interface BezierToolProps {
  mode: "draw" | "bezier";
  artboard: SiteArtboard;
  sectionId: string;
  existingElement?: SiteElement | null;
  onCancel: () => void;
  onCommitElement: (el: SiteElement, openTextOnPath?: boolean) => void;
}

const PEN_SWATCHES = [
  "#22C55E",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#FFFFFF",
  "#0F172A",
];

function computeSmoothHandles(anchors: BezierAnchor[], closed: boolean): BezierAnchor[] {
  const n = anchors.length;
  if (n < 2) return anchors;
  return anchors.map((pt, i) => {
    const prev = i > 0 ? anchors[i - 1] : closed ? anchors[n - 1] : null;
    const next = i < n - 1 ? anchors[i + 1] : closed ? anchors[0] : null;
    if (!prev || !next) {
      if (!prev && next) {
        const dx = (next.x - pt.x) * 0.25;
        const dy = (next.y - pt.y) * 0.25;
        return { ...pt, cp2: { x: pt.x + dx, y: pt.y + dy } };
      }
      if (prev && !next) {
        const dx = (pt.x - prev.x) * 0.25;
        const dy = (pt.y - prev.y) * 0.25;
        return { ...pt, cp1: { x: pt.x - dx, y: pt.y - dy } };
      }
      return pt;
    }
    const tx = (next.x - prev.x) * 0.22;
    const ty = (next.y - prev.y) * 0.22;
    return {
      x: pt.x,
      y: pt.y,
      cp1: { x: pt.x - tx, y: pt.y - ty },
      cp2: { x: pt.x + tx, y: pt.y + ty },
    };
  });
}

function pointToSegmentDist(p: BezierPoint, a: BezierPoint, b: BezierPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function BezierTool({
  mode,
  artboard,
  existingElement,
  onCancel,
  onCommitElement,
}: BezierToolProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // ---------------- FREEHAND DRAW STATE ----------------
  const initialStrokes = useMemo<DrawStroke[]>(() => {
    if (mode !== "draw" || !existingElement || existingElement.kind !== "draw") {
      return [];
    }
    const raw = Array.isArray(existingElement.props.strokes)
      ? (existingElement.props.strokes as {
          color?: string;
          width?: number;
          opacity?: number;
          points?: { x: number; y: number }[];
        }[])
      : [];
    const ox = existingElement.x;
    const oy = existingElement.y;
    const fallbackCol = String(existingElement.props.color ?? "#22C55E");
    const fallbackW = Number(existingElement.props.penSize ?? 6);
    const fallbackOp =
      typeof existingElement.props.opacity === "number"
        ? existingElement.props.opacity
        : 1;
    return raw
      .filter((s) => Array.isArray(s.points) && s.points.length > 0)
      .map((s) => ({
        color: String(s.color ?? fallbackCol),
        width: Number(s.width ?? fallbackW),
        opacity: typeof s.opacity === "number" ? s.opacity : fallbackOp,
        points: (s.points ?? []).map((p) => ({ x: p.x + ox, y: p.y + oy })),
      }));
  }, [mode, existingElement]);

  const [strokes, setStrokes] = useState<DrawStroke[]>(initialStrokes);
  const [liveStroke, setLiveStroke] = useState<DrawStroke | null>(null);
  const [penColor, setPenColor] = useState<string>(
    existingElement?.kind === "draw" && typeof existingElement.props.color === "string"
      ? existingElement.props.color
      : "#22C55E"
  );
  const [penWidth, setPenWidth] = useState<number>(
    existingElement?.kind === "draw" && typeof existingElement.props.penSize === "number"
      ? existingElement.props.penSize
      : 6
  );
  const [penOpacity, setPenOpacity] = useState<number>(
    existingElement?.kind === "draw" && typeof existingElement.props.opacity === "number"
      ? existingElement.props.opacity
      : 1
  );
  const [drawGlow, setDrawGlow] = useState<boolean>(
    existingElement?.kind === "draw" ? Boolean(existingElement.props.glow) : false
  );
  const [eraserOn, setEraserOn] = useState(false);

  // ---------------- BEZIER PATH STATE ----------------
  const initialAnchors = useMemo<BezierAnchor[]>(() => {
    if (mode !== "bezier" || !existingElement || existingElement.kind !== "path") {
      return [];
    }
    const ox = existingElement.x;
    const oy = existingElement.y;
    return normalizeBezierAnchors(existingElement.props.anchors).map((a) => ({
      x: a.x + ox,
      y: a.y + oy,
      cp1: a.cp1 ? { x: a.cp1.x + ox, y: a.cp1.y + oy } : undefined,
      cp2: a.cp2 ? { x: a.cp2.x + ox, y: a.cp2.y + oy } : undefined,
    }));
  }, [mode, existingElement]);

  const [anchors, setAnchors] = useState<BezierAnchor[]>(initialAnchors);
  const [bezierSubMode, setBezierSubMode] = useState<"add" | "edit" | "move">(
    initialAnchors.length >= 2 ? "edit" : "add"
  );
  const [selectedAnchorIdx, setSelectedAnchorIdx] = useState<number | null>(null);
  const [closed, setClosed] = useState<boolean>(
    existingElement?.kind === "path" ? Boolean(existingElement.props.closed) : false
  );
  const [pathVisible, setPathVisible] = useState<boolean>(
    existingElement?.kind === "path"
      ? existingElement.props.pathVisible !== false
      : true
  );
  const [strokeColor, setStrokeColor] = useState<string>(
    existingElement?.kind === "path" && typeof existingElement.props.stroke === "string"
      ? existingElement.props.stroke
      : "#3B82F6"
  );
  const [strokeWidth, setStrokeWidth] = useState<number>(
    existingElement?.kind === "path" && typeof existingElement.props.strokeWidth === "number"
      ? existingElement.props.strokeWidth
      : 3
  );
  const [fillColor, setFillColor] = useState<string>(
    existingElement?.kind === "path" && typeof existingElement.props.fill === "string"
      ? existingElement.props.fill
      : "transparent"
  );

  const dragRef = useRef<
    | null
    | { type: "draw" }
    | { type: "erase" }
    | { type: "pull"; idx: number }
    | { type: "anchor"; idx: number; startPt: BezierPoint; origAnchor: BezierAnchor }
    | { type: "cp1" | "cp2"; idx: number }
    | { type: "moveAll"; startPt: BezierPoint; origAnchors: BezierAnchor[] }
  >(null);

  const toArtboardPt = (e: React.PointerEvent): BezierPoint => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const sx = rect.width > 0 ? artboard.width / rect.width : 1;
    const sy = rect.height > 0 ? artboard.height / rect.height : 1;
    return {
      x: Math.round(((e.clientX - rect.left) * sx) * 10) / 10,
      y: Math.round(((e.clientY - rect.top) * sy) * 10) / 10,
    };
  };

  const eraseAtPoint = (pt: BezierPoint) => {
    setStrokes((prev) =>
      prev.filter((st) => {
        const thresh = Math.max(12, st.width * 0.8 + 8);
        for (let i = 0; i < st.points.length; i++) {
          const a = st.points[i];
          const b = st.points[Math.min(st.points.length - 1, i + 1)];
          if (pointToSegmentDist(pt, a, b) <= thresh) return false;
        }
        return true;
      })
    );
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const pt = toArtboardPt(e);

    if (mode === "draw") {
      if (eraserOn) {
        dragRef.current = { type: "erase" };
        eraseAtPoint(pt);
      } else {
        dragRef.current = { type: "draw" };
        setLiveStroke({
          color: penColor,
          width: penWidth,
          opacity: penOpacity,
          points: [pt],
        });
      }
      return;
    }

    // Bezier mode
    if (bezierSubMode === "add") {
      // Close path if tapping near first anchor
      if (anchors.length >= 3 && !closed) {
        const first = anchors[0];
        if (Math.hypot(pt.x - first.x, pt.y - first.y) <= 16) {
          setClosed(true);
          setSelectedAnchorIdx(0);
          return;
        }
      }
      const nextIdx = anchors.length;
      setAnchors((prev) => [...prev, { x: pt.x, y: pt.y }]);
      setSelectedAnchorIdx(nextIdx);
      dragRef.current = { type: "pull", idx: nextIdx };
      return;
    }

    if (bezierSubMode === "move") {
      dragRef.current = {
        type: "moveAll",
        startPt: pt,
        origAnchors: anchors.map((a) => ({
          x: a.x,
          y: a.y,
          cp1: a.cp1 ? { ...a.cp1 } : undefined,
          cp2: a.cp2 ? { ...a.cp2 } : undefined,
        })),
      };
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const activeDrag = dragRef.current;
    if (!activeDrag) return;
    e.stopPropagation();
    const pt = toArtboardPt(e);

    if (mode === "draw") {
      if (activeDrag.type === "erase") {
        eraseAtPoint(pt);
        return;
      }
      if (activeDrag.type === "draw") {
        setLiveStroke((cur) => {
          if (!cur) return cur;
          const last = cur.points[cur.points.length - 1];
          if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 2) return cur;
          return { ...cur, points: [...cur.points, pt] };
        });
      }
      return;
    }

    // Bezier drags
    if (activeDrag.type === "pull") {
      setAnchors((prev) =>
        prev.map((a, i) => {
          if (i !== activeDrag.idx) return a;
          const dx = pt.x - a.x;
          const dy = pt.y - a.y;
          if (Math.hypot(dx, dy) < 4) return a;
          return {
            ...a,
            cp2: { x: a.x + dx, y: a.y + dy },
            cp1: { x: a.x - dx, y: a.y - dy },
          };
        })
      );
      return;
    }

    if (activeDrag.type === "anchor") {
      const dx = pt.x - activeDrag.startPt.x;
      const dy = pt.y - activeDrag.startPt.y;
      const orig = activeDrag.origAnchor;
      setAnchors((prev) =>
        prev.map((a, i) =>
          i === activeDrag.idx
            ? {
                x: orig.x + dx,
                y: orig.y + dy,
                cp1: orig.cp1 ? { x: orig.cp1.x + dx, y: orig.cp1.y + dy } : undefined,
                cp2: orig.cp2 ? { x: orig.cp2.x + dx, y: orig.cp2.y + dy } : undefined,
              }
            : a
        )
      );
      return;
    }

    if (activeDrag.type === "cp1" || activeDrag.type === "cp2") {
      setAnchors((prev) =>
        prev.map((a, i) =>
          i === activeDrag.idx ? { ...a, [activeDrag.type]: pt } : a
        )
      );
      return;
    }

    if (activeDrag.type === "moveAll") {
      const dx = pt.x - activeDrag.startPt.x;
      const dy = pt.y - activeDrag.startPt.y;
      setAnchors(
        activeDrag.origAnchors.map((a) => ({
          x: a.x + dx,
          y: a.y + dy,
          cp1: a.cp1 ? { x: a.cp1.x + dx, y: a.cp1.y + dy } : undefined,
          cp2: a.cp2 ? { x: a.cp2.x + dx, y: a.cp2.y + dy } : undefined,
        }))
      );
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (mode === "draw" && dragRef.current?.type === "draw" && liveStroke) {
      setStrokes((prev) => [...prev, liveStroke]);
      setLiveStroke(null);
    }
    dragRef.current = null;
  };

  const commitDraw = () => {
    const allStrokes = liveStroke ? [...strokes, liveStroke] : strokes;
    if (allStrokes.length === 0) {
      onCancel();
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxStroke = penWidth;
    for (const st of allStrokes) {
      maxStroke = Math.max(maxStroke, st.width);
      for (const p of st.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    const pad = Math.ceil(maxStroke / 2) + 8;
    const x = Math.round(minX - pad);
    const y = Math.round(minY - pad);
    const w = Math.max(48, Math.round(maxX - minX + pad * 2));
    const h = Math.max(48, Math.round(maxY - minY + pad * 2));

    const localStrokes = allStrokes.map((st) => ({
      color: st.color,
      width: st.width,
      opacity: st.opacity,
      points: st.points.map((p) => ({
        x: Math.round((p.x - x) * 10) / 10,
        y: Math.round((p.y - y) * 10) / 10,
      })),
    }));

    const maxZ = artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const el: SiteElement = existingElement
      ? {
          ...existingElement,
          x,
          y,
          w,
          h,
          props: sanitizeElementProps("draw", {
            ...existingElement.props,
            strokes: localStrokes,
            penSize: penWidth,
            color: penColor,
            opacity: penOpacity,
            glow: drawGlow,
          }),
        }
      : {
          id: makeEditorId("el"),
          kind: "draw",
          name: "Freehand Draw",
          x,
          y,
          w,
          h,
          z: maxZ,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("draw", {
            strokes: localStrokes,
            penSize: penWidth,
            color: penColor,
            opacity: penOpacity,
            glow: drawGlow,
          }),
        };
    onCommitElement(el);
  };

  const commitBezier = (openTextOnPath?: boolean) => {
    const activeAnchors =
      anchors.length >= 2
        ? anchors
        : [
            { x: 40, y: 150, cp2: { x: 100, y: 40 } },
            { x: Math.min(artboard.width - 40, 320), y: 150, cp1: { x: 240, y: 40 } },
          ];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const a of activeAnchors) {
      const pts = [a, ...(a.cp1 ? [a.cp1] : []), ...(a.cp2 ? [a.cp2] : [])];
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    const pad = Math.max(24, Math.ceil(strokeWidth) + 14);
    const x = Math.round(minX - pad);
    const y = Math.round(minY - pad);
    const w = Math.max(80, Math.round(maxX - minX + pad * 2));
    const h = Math.max(60, Math.round(maxY - minY + pad * 2));

    const localAnchors: BezierAnchor[] = activeAnchors.map((a) => ({
      x: Math.round((a.x - x) * 10) / 10,
      y: Math.round((a.y - y) * 10) / 10,
      ...(a.cp1
        ? {
            cp1: {
              x: Math.round((a.cp1.x - x) * 10) / 10,
              y: Math.round((a.cp1.y - y) * 10) / 10,
            },
          }
        : {}),
      ...(a.cp2
        ? {
            cp2: {
              x: Math.round((a.cp2.x - x) * 10) / 10,
              y: Math.round((a.cp2.y - y) * 10) / 10,
            },
          }
        : {}),
    }));

    const existingTextOnPath =
      existingElement?.props.textOnPath &&
      typeof existingElement.props.textOnPath === "object"
        ? (existingElement.props.textOnPath as TextOnPathConfig)
        : undefined;

    const textOnPath: TextOnPathConfig | undefined = openTextOnPath
      ? {
          text: existingTextOnPath?.text || "CURVED TEXT",
          fontFamily: existingTextOnPath?.fontFamily || "sans-serif",
          fontSize: existingTextOnPath?.fontSize ?? 22,
          fontWeight: existingTextOnPath?.fontWeight || "700",
          color: existingTextOnPath?.color || "#FFFFFF",
          letterSpacing: existingTextOnPath?.letterSpacing ?? 1,
          offset: existingTextOnPath?.offset ?? 0,
          dy: existingTextOnPath?.dy ?? -6,
          align: existingTextOnPath?.align ?? "center",
          reverse: existingTextOnPath?.reverse ?? false,
        }
      : existingTextOnPath;

    const maxZ = artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const el: SiteElement = existingElement
      ? {
          ...existingElement,
          x,
          y,
          w,
          h,
          props: sanitizeElementProps("path", {
            ...existingElement.props,
            variant: "bezier",
            closed,
            stroke: strokeColor,
            strokeWidth,
            fill: fillColor,
            pathVisible,
            anchors: localAnchors,
            ...(textOnPath ? { textOnPath } : {}),
          }),
        }
      : {
          id: makeEditorId("el"),
          kind: "path",
          name: openTextOnPath ? "Text on Path" : "Bezier Path",
          x,
          y,
          w,
          h,
          z: maxZ,
          rotation: 0,
          opacity: 1,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("path", {
            variant: "bezier",
            closed,
            stroke: strokeColor,
            strokeWidth,
            fill: fillColor,
            pathVisible,
            anchors: localAnchors,
            ...(textOnPath ? { textOnPath } : {}),
          }),
        };
    onCommitElement(el, openTextOnPath);
  };

  const bezierPathD = buildBezierSvgPath(anchors, closed);

  return (
    <>
      {/* Full-artboard interactive SVG overlay */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${artboard.width} ${artboard.height}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 55,
          touchAction: "none",
          cursor:
            mode === "draw"
              ? eraserOn
                ? "cell"
                : "crosshair"
              : bezierSubMode === "move"
              ? "move"
              : "crosshair",
          userSelect: "none",
          WebkitUserSelect: "none",
        }}
      >
        {mode === "draw" && (
          <g style={{ filter: drawGlow ? `drop-shadow(0 0 8px ${penColor})` : undefined }}>
            {[...strokes, ...(liveStroke ? [liveStroke] : [])].map((st, idx) => (
              <path
                key={idx}
                d={buildSmoothStrokePath(st.points)}
                fill="none"
                stroke={st.color}
                strokeWidth={st.width}
                strokeOpacity={st.opacity}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        )}

        {mode === "bezier" && (
          <g>
            {bezierPathD ? (
              <path
                d={bezierPathD}
                fill={
                  fillColor && fillColor !== "transparent" ? fillColor : "none"
                }
                stroke={pathVisible ? strokeColor : "#3B82F6"}
                strokeWidth={pathVisible ? strokeWidth : 1.5}
                strokeOpacity={pathVisible ? 1 : 0.45}
                strokeDasharray={pathVisible ? undefined : "5 4"}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}

            {/* Control handles & anchors */}
            {anchors.map((a, i) => {
              const isSel = selectedAnchorIdx === i;
              return (
                <g key={i}>
                  {a.cp1 ? (
                    <>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={a.cp1.x}
                        y2={a.cp1.y}
                        stroke="#94A3B8"
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={a.cp1.x}
                        cy={a.cp1.y}
                        r={14}
                        fill="transparent"
                        style={{ touchAction: "none", cursor: "grab" }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          setSelectedAnchorIdx(i);
                          dragRef.current = { type: "cp1", idx: i };
                        }}
                      />
                      <circle
                        cx={a.cp1.x}
                        cy={a.cp1.y}
                        r={5}
                        fill="#F59E0B"
                        stroke="#111827"
                        strokeWidth={1.5}
                        style={{ pointerEvents: "none" }}
                      />
                    </>
                  ) : null}

                  {a.cp2 ? (
                    <>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={a.cp2.x}
                        y2={a.cp2.y}
                        stroke="#94A3B8"
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={a.cp2.x}
                        cy={a.cp2.y}
                        r={14}
                        fill="transparent"
                        style={{ touchAction: "none", cursor: "grab" }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          setSelectedAnchorIdx(i);
                          dragRef.current = { type: "cp2", idx: i };
                        }}
                      />
                      <circle
                        cx={a.cp2.x}
                        cy={a.cp2.y}
                        r={5}
                        fill="#F59E0B"
                        stroke="#111827"
                        strokeWidth={1.5}
                        style={{ pointerEvents: "none" }}
                      />
                    </>
                  ) : null}

                  {/* Anchor hit area (28px touch target) */}
                  <circle
                    cx={a.x}
                    cy={a.y}
                    r={14}
                    fill="transparent"
                    style={{ touchAction: "none", cursor: "pointer" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      if (bezierSubMode === "add" && i === 0 && anchors.length >= 3 && !closed) {
                        setClosed(true);
                        return;
                      }
                      svgRef.current?.setPointerCapture?.(e.pointerId);
                      setSelectedAnchorIdx(i);
                      if (bezierSubMode !== "move") {
                        const pt = toArtboardPt(e);
                        dragRef.current = {
                          type: "anchor",
                          idx: i,
                          startPt: pt,
                          origAnchor: {
                            x: a.x,
                            y: a.y,
                            cp1: a.cp1 ? { ...a.cp1 } : undefined,
                            cp2: a.cp2 ? { ...a.cp2 } : undefined,
                          },
                        };
                      }
                    }}
                  />
                  {/* Visible 12px anchor handle */}
                  <circle
                    cx={a.x}
                    cy={a.y}
                    r={isSel ? 7 : 6}
                    fill={i === 0 ? "#22C55E" : "#3B82F6"}
                    stroke={isSel ? "#FBBF24" : "#FFFFFF"}
                    strokeWidth={2}
                    style={{ pointerEvents: "none" }}
                  />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {/* Fixed Bottom Controls HUD */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          position: "fixed",
          bottom: 68,
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(96vw, 520px)",
          backgroundColor: "#111827",
          border: "1px solid #374151",
          borderRadius: 14,
          padding: "8px 10px",
          zIndex: 90,
          boxShadow: "0 12px 32px rgba(0,0,0,0.65)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {mode === "draw" ? (
          <>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 6,
              }}
            >
              {PEN_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => {
                    setEraserOn(false);
                    setPenColor(col);
                  }}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    backgroundColor: col,
                    border:
                      !eraserOn && penColor === col
                        ? "2px solid #3B82F6"
                        : "1px solid #374151",
                    cursor: "pointer",
                  }}
                />
              ))}
              <button
                type="button"
                onClick={() => setEraserOn((v) => !v)}
                style={{
                  minHeight: 36,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: eraserOn ? "1px solid #EF4444" : "1px solid #374151",
                  backgroundColor: eraserOn ? "rgba(239,68,68,0.2)" : "#1F2937",
                  color: eraserOn ? "#FCA5A5" : "#E2E8F0",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {eraserOn ? "Eraser ON" : "Eraser"}
              </button>
              <button
                type="button"
                onClick={() => setDrawGlow((v) => !v)}
                style={{
                  minHeight: 36,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: drawGlow ? "1px solid #3B82F6" : "1px solid #374151",
                  backgroundColor: drawGlow ? "rgba(59,130,246,0.2)" : "#1F2937",
                  color: drawGlow ? "#93C5FD" : "#E2E8F0",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Glow
              </button>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 11,
                color: "#CBD5E1",
                fontWeight: 700,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                <span>Size</span>
                <EditableNumberValue
                  value={penWidth}
                  min={1}
                  max={40}
                  step={1}
                  unit="px"
                  ariaLabel="Pen brush size"
                  onChange={setPenWidth}
                />
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={penWidth}
                  onChange={(e) => setPenWidth(Number(e.target.value))}
                  style={{ flex: 1, accentColor: "#FFFFFF" }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                <span>Op</span>
                <EditableNumberValue
                  value={Math.round(penOpacity * 100)}
                  min={10}
                  max={100}
                  step={1}
                  unit="%"
                  ariaLabel="Pen opacity percentage"
                  onChange={(pct) => setPenOpacity(pct / 100)}
                />
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(penOpacity * 100)}
                  onChange={(e) => setPenOpacity(Number(e.target.value) / 100)}
                  style={{ flex: 1, accentColor: "#FFFFFF" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={() => setStrokes((s) => s.slice(0, -1))}
                style={{
                  minHeight: 38,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  backgroundColor: "#1F2937",
                  color: "#E2E8F0",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => setStrokes([])}
                style={{
                  minHeight: 38,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  backgroundColor: "#1F2937",
                  color: "#FCA5A5",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onCancel}
                style={{
                  minHeight: 38,
                  padding: "0 12px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  backgroundColor: "#181B22",
                  color: "#94A3B8",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                  marginLeft: "auto",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitDraw}
                style={{
                  minHeight: 38,
                  padding: "0 14px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: "#3B82F6",
                  color: "#FFFFFF",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              {(
                [
                  { id: "add", label: "Add Pts" },
                  { id: "edit", label: "Edit Nodes" },
                  { id: "move", label: "Move" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBezierSubMode(m.id)}
                  style={{
                    minHeight: 36,
                    padding: "0 10px",
                    borderRadius: 8,
                    border:
                      bezierSubMode === m.id
                        ? "1px solid #3B82F6"
                        : "1px solid #374151",
                    backgroundColor:
                      bezierSubMode === m.id ? "rgba(59,130,246,0.22)" : "#1F2937",
                    color: bezierSubMode === m.id ? "#93C5FD" : "#E2E8F0",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {m.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setAnchors((a) => computeSmoothHandles(a, closed))}
                style={{
                  minHeight: 36,
                  padding: "0 9px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  backgroundColor: "#1F2937",
                  color: "#FBBF24",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Smooth
              </button>

              <button
                type="button"
                onClick={() => setClosed((c) => !c)}
                style={{
                  minHeight: 36,
                  padding: "0 9px",
                  borderRadius: 8,
                  border: closed ? "1px solid #3B82F6" : "1px solid #374151",
                  backgroundColor: closed ? "rgba(59,130,246,0.18)" : "#1F2937",
                  color: "#E2E8F0",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {closed ? "Closed" : "Open"}
              </button>

              <button
                type="button"
                onClick={() => setPathVisible((v) => !v)}
                style={{
                  minHeight: 36,
                  padding: "0 9px",
                  borderRadius: 8,
                  border: !pathVisible ? "1px solid #F59E0B" : "1px solid #374151",
                  backgroundColor: !pathVisible ? "rgba(245,158,11,0.18)" : "#1F2937",
                  color: !pathVisible ? "#FBBF24" : "#E2E8F0",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {pathVisible ? "Hide Path" : "Path Hidden"}
              </button>

              {selectedAnchorIdx !== null && anchors.length > 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setAnchors((prev) =>
                      prev.filter((_, i) => i !== selectedAnchorIdx)
                    );
                    setSelectedAnchorIdx(null);
                  }}
                  style={{
                    minHeight: 36,
                    padding: "0 9px",
                    borderRadius: 8,
                    border: "1px solid rgba(239,68,68,0.45)",
                    backgroundColor: "rgba(239,68,68,0.15)",
                    color: "#FCA5A5",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Del Node
                </button>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 11,
                color: "#CBD5E1",
                fontWeight: 700,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                <span>Stroke</span>
                <EditableNumberValue
                  value={strokeWidth}
                  min={0}
                  max={30}
                  step={1}
                  unit="px"
                  ariaLabel="Vector stroke width"
                  onChange={setStrokeWidth}
                />
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  style={{ flex: 1, accentColor: "#FFFFFF" }}
                />
              </div>
              <input
                type="color"
                value={strokeColor}
                onChange={(e) => setStrokeColor(e.target.value)}
                title="Stroke Color"
                style={{ width: 32, height: 28, border: "none", background: "transparent" }}
              />
              <button
                type="button"
                onClick={() =>
                  setFillColor((f) =>
                    f === "transparent" ? strokeColor : "transparent"
                  )
                }
                style={{
                  minHeight: 32,
                  padding: "0 8px",
                  borderRadius: 6,
                  border: "1px solid #374151",
                  backgroundColor:
                    fillColor !== "transparent" ? fillColor : "#1F2937",
                  color: "#FFFFFF",
                  fontSize: 10,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {fillColor === "transparent" ? "No Fill" : "Filled"}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={onCancel}
                style={{
                  minHeight: 38,
                  padding: "0 12px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                  backgroundColor: "#181B22",
                  color: "#94A3B8",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => commitBezier(true)}
                style={{
                  minHeight: 38,
                  padding: "0 12px",
                  borderRadius: 8,
                  border: "1px solid #3B82F6",
                  backgroundColor: "rgba(59,130,246,0.18)",
                  color: "#93C5FD",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                  marginLeft: "auto",
                }}
              >
                Done + Text
              </button>
              <button
                type="button"
                onClick={() => commitBezier(false)}
                style={{
                  minHeight: 38,
                  padding: "0 14px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: "#3B82F6",
                  color: "#FFFFFF",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
