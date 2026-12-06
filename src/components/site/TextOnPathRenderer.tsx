import React from "react";
import { resolveFontEntry } from "@/lib/siteEditor/fonts";
import type { SiteElement } from "@/lib/siteEditor/types";

export interface BezierPoint {
  x: number;
  y: number;
}

export interface BezierAnchor extends BezierPoint {
  cp1?: BezierPoint;
  cp2?: BezierPoint;
}

export interface TextOnPathConfig {
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  color?: string;
  letterSpacing?: number;
  offset?: number; // -50 to 100 percentage shift
  dy?: number; // vertical baseline offset (-60 to 60 px)
  align?: "left" | "center" | "right";
  reverse?: boolean;
}

export function normalizeBezierAnchors(raw: unknown): BezierAnchor[] {
  if (!Array.isArray(raw)) return [];
  const out: BezierAnchor[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.x !== "number" || typeof obj.y !== "number") continue;
    const anchor: BezierAnchor = {
      x: Number.isFinite(obj.x) ? obj.x : 0,
      y: Number.isFinite(obj.y) ? obj.y : 0,
    };
    const cp1 = obj.cp1 as Record<string, unknown> | undefined;
    if (cp1 && typeof cp1.x === "number" && typeof cp1.y === "number") {
      anchor.cp1 = { x: cp1.x, y: cp1.y };
    }
    const cp2 = obj.cp2 as Record<string, unknown> | undefined;
    if (cp2 && typeof cp2.x === "number" && typeof cp2.y === "number") {
      anchor.cp2 = { x: cp2.x, y: cp2.y };
    }
    out.push(anchor);
  }
  return out;
}

export function buildBezierSvgPath(anchors: BezierAnchor[], closed: boolean): string {
  if (anchors.length === 0) return "";
  if (anchors.length === 1) {
    return `M ${anchors[0].x.toFixed(2)} ${anchors[0].y.toFixed(2)}`;
  }

  const segs: string[] = [
    `M ${anchors[0].x.toFixed(2)} ${anchors[0].y.toFixed(2)}`,
  ];

  const appendSegment = (a: BezierAnchor, b: BezierAnchor) => {
    if (a.cp2 || b.cp1) {
      const c1 = a.cp2 ?? a;
      const c2 = b.cp1 ?? b;
      segs.push(
        `C ${c1.x.toFixed(2)} ${c1.y.toFixed(2)}, ${c2.x.toFixed(2)} ${c2.y.toFixed(2)}, ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
      );
    } else {
      segs.push(`L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`);
    }
  };

  for (let i = 0; i < anchors.length - 1; i++) {
    appendSegment(anchors[i], anchors[i + 1]);
  }

  if (closed && anchors.length >= 2) {
    appendSegment(anchors[anchors.length - 1], anchors[0]);
    segs.push("Z");
  }

  return segs.join(" ");
}

export function reverseBezierAnchors(anchors: BezierAnchor[]): BezierAnchor[] {
  return [...anchors].reverse().map((a) => ({
    x: a.x,
    y: a.y,
    cp1: a.cp2 ? { ...a.cp2 } : undefined,
    cp2: a.cp1 ? { ...a.cp1 } : undefined,
  }));
}

export function buildSmoothStrokePath(points: BezierPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${(p.x + 0.1).toFixed(2)} ${p.y.toFixed(2)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }

  const cmds: string[] = [
    `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`,
  ];
  for (let i = 1; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    cmds.push(
      `Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}, ${midX.toFixed(2)} ${midY.toFixed(2)}`
    );
  }
  const last = points[points.length - 1];
  cmds.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
  return cmds.join(" ");
}

export function TextOnPathRenderer({
  element,
  mode,
  isSelected,
}: {
  element: SiteElement;
  mode: "edit" | "view" | "live";
  isSelected: boolean;
}) {
  const props = element.props;
  const rawAnchors = normalizeBezierAnchors(props.anchors);
  const anchors =
    rawAnchors.length >= 2
      ? rawAnchors
      : [
          { x: 12, y: 120, cp2: { x: 60, y: 20 } },
          { x: 188, y: 120, cp1: { x: 140, y: 20 } },
        ];

  const closed = Boolean(props.closed);
  const strokeCol = typeof props.stroke === "string" ? props.stroke : "#3B82F6";
  const strokeW = Math.max(0, Number(props.strokeWidth ?? 3));
  const strokeOpacity =
    typeof props.strokeOpacity === "number"
      ? Math.max(0, Math.min(1, props.strokeOpacity))
      : 1;
  const fillCol =
    typeof props.fill === "string" && props.fill !== "transparent" && props.fill !== ""
      ? props.fill
      : "none";
  const pathVisible = props.pathVisible !== false;

  const topRaw =
    props.textOnPath && typeof props.textOnPath === "object"
      ? (props.textOnPath as TextOnPathConfig)
      : undefined;
  const hasText = Boolean(topRaw?.text && topRaw.text.trim().length > 0);
  const textCfg: TextOnPathConfig = topRaw ?? {};
  const reverse = Boolean(textCfg.reverse);

  const displayPathD = buildBezierSvgPath(anchors, closed);
  const textPathAnchors = reverse ? reverseBezierAnchors(anchors) : anchors;
  const textPathD = buildBezierSvgPath(textPathAnchors, closed);
  const pathId = `textpath-${element.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const align =
    textCfg.align === "left" || textCfg.align === "right"
      ? textCfg.align
      : "center";
  const baseStart = align === "left" ? 0 : align === "right" ? 100 : 50;
  const offsetShift = typeof textCfg.offset === "number" ? textCfg.offset : 0;
  const startOffset = `${Math.max(-50, Math.min(150, baseStart + offsetShift))}%`;
  const textAnchor =
    align === "left" ? "start" : align === "right" ? "end" : "middle";
  const dy = typeof textCfg.dy === "number" ? textCfg.dy : 0;
  const fontSize = Math.max(8, Number(textCfg.fontSize ?? 22));
  const rawFont =
    typeof textCfg.fontFamily === "string" && textCfg.fontFamily
      ? textCfg.fontFamily
      : "default";
  const fontFamily = resolveFontEntry(rawFont).cssFamily;
  const fontWeight =
    typeof textCfg.fontWeight === "string" && textCfg.fontWeight
      ? textCfg.fontWeight
      : "700";
  const textColor =
    typeof textCfg.color === "string" && textCfg.color
      ? textCfg.color
      : "#FFFFFF";
  const letterSpacing =
    typeof textCfg.letterSpacing === "number" ? textCfg.letterSpacing : 0;

  const w = Math.max(40, element.w);
  const h = Math.max(40, element.h);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${w} ${h}`}
      style={{ display: "block", overflow: "visible" }}
    >
      {hasText && textPathD ? (
        <defs>
          <path id={pathId} d={textPathD} />
        </defs>
      ) : null}

      {/* Path stroke & optional fill (hidden completely when pathVisible === false) */}
      {pathVisible ? (
        <path
          d={displayPathD}
          fill={fillCol}
          stroke={strokeW > 0 ? strokeCol : "none"}
          strokeWidth={strokeW}
          strokeOpacity={strokeOpacity}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : mode === "edit" && isSelected ? (
        <path
          d={displayPathD}
          fill="none"
          stroke="#3B82F6"
          strokeOpacity={0.35}
          strokeWidth={1.2}
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}

      {/* Text along Bezier curve */}
      {hasText && textPathD ? (
        <text
          fill={textColor}
          fontFamily={fontFamily}
          fontSize={fontSize}
          fontWeight={fontWeight}
          letterSpacing={letterSpacing}
          dy={dy}
          style={{
            userSelect: "none",
          }}
        >
          <textPath
            href={`#${pathId}`}
            startOffset={startOffset}
            textAnchor={textAnchor}
          >
            {textCfg.text}
          </textPath>
        </text>
      ) : null}

      {/* Selection vertex hints only when pathVisible and editing */}
      {mode === "edit" &&
        isSelected &&
        pathVisible &&
        anchors.map((a, i) => (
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
                  opacity={0.7}
                />
                <circle cx={a.cp1.x} cy={a.cp1.y} r={3.5} fill="#F59E0B" />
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
                  opacity={0.7}
                />
                <circle cx={a.cp2.x} cy={a.cp2.y} r={3.5} fill="#F59E0B" />
              </>
            ) : null}
            <circle
              cx={a.x}
              cy={a.y}
              r={4.5}
              fill="#3B82F6"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          </g>
        ))}
    </svg>
  );
}
