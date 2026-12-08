import React from "react";
import type { ObjectGlassComputed } from "@/components/site/fx/VisualEffectsEngine";
import type { Fx, Gradient } from "@/lib/siteEditor/types";

export type ShapeKind =
  | "rect"
  | "rounded"
  | "circle"
  | "ellipse"
  | "triangle"
  | "star"
  | "polygon"
  | "heart"
  | "bubble"
  | "line";

export const HEART_SVG_PATH =
  "M50 88 C20 66 4 46 4 28 C4 14 15 4 28 4 C37 4 45 9 50 17 C55 9 63 4 72 4 C85 4 96 14 96 28 C96 46 80 66 50 88 Z";

export const BUBBLE_SVG_PATH =
  "M10 6 H90 Q96 6 96 12 V68 Q96 74 90 74 H42 L24 94 L28 74 H10 Q4 74 4 68 V12 Q4 6 10 6 Z";

function buildPolygonPoints(sides: number): string {
  const n = Math.max(3, Math.min(12, Math.round(sides)));
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const x = 50 + 48 * Math.cos(a);
    const y = 50 + 48 * Math.sin(a);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

function buildStarPoints(points: number, innerRatio = 0.45): string {
  const n = Math.max(3, Math.min(12, Math.round(points)));
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? 48 : 48 * innerRatio;
    const a = (Math.PI * i) / n - Math.PI / 2;
    const x = 50 + r * Math.cos(a);
    const y = 50 + r * Math.sin(a);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

export function ShapeSvg({
  id,
  shape,
  props,
  fx,
  textureUrl,
  objectGlass,
  objectFilter,
}: {
  id: string;
  shape: ShapeKind;
  props: Record<string, unknown>;
  fx?: Fx;
  textureUrl?: string;
  objectGlass?: ObjectGlassComputed;
  objectFilter?: string;
}) {
  const fillRaw = props.fill;
  const fill = typeof fillRaw === "string" ? fillRaw : "#3B82F6";
  const legacyGrad =
    fillRaw && typeof fillRaw === "object" && "from" in fillRaw && "to" in fillRaw
      ? {
          kind: "linear" as const,
          angle: Number((fillRaw as { angle?: number }).angle ?? 135),
          stops: [
            { color: String((fillRaw as { from: string }).from), at: 0 },
            { color: String((fillRaw as { to: string }).to), at: 100 },
          ],
        }
      : undefined;
  const fillGradient = (props.fillGradient as Gradient | undefined) ?? legacyGrad;
  const stroke = String(props.stroke ?? "#0F172A");
  const strokeWidth = Number(props.strokeWidth ?? 0);
  const strokeOpacity = Number(props.strokeOpacity ?? 100) / 100;
  const borderRadius = Number(
    props.borderRadius ?? props.radius ?? (shape === "rounded" ? 16 : 0)
  );
  const sides = Number(props.sides ?? 6);
  const starPoints = Number(props.points ?? 5);
  const innerRadius = Number(props.innerRadius ?? 45) / 100;

  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `sh-grad-${safeId}`;
  const texId = `sh-tex-${safeId}`;
  const glassGradId = `sh-gl-${safeId}`;
  const glassGlossId = `sh-gls-${safeId}`;

  const isGlassActive = Boolean(objectGlass?.enabled);

  const baseFillAttr = isGlassActive
    ? `url(#${glassGradId})`
    : fillGradient && fillGradient.stops?.length >= 2
    ? `url(#${gradId})`
    : fill;

  const effStroke = isGlassActive && strokeWidth <= 0
    ? `rgba(255, 255, 255, ${(0.28 + (objectGlass?.bevel ?? 0.5) * 0.55).toFixed(2)})`
    : strokeWidth > 0
    ? stroke
    : "none";
  const effStrokeWidth = isGlassActive && strokeWidth <= 0 ? 1.6 : strokeWidth;

  const commonProps = {
    fill: shape === "line" ? "none" : baseFillAttr,
    stroke: effStroke,
    strokeWidth: effStrokeWidth,
    strokeOpacity: isGlassActive && strokeWidth <= 0 ? 1 : strokeOpacity,
    vectorEffect: "non-scaling-stroke" as const,
  };

  const texScale = Math.max(0.1, (fx?.texture?.scale ?? 100) / 100);
  const texOffX = ((fx?.texture?.offset?.x ?? 0) / 200) * texScale;
  const texOffY = ((fx?.texture?.offset?.y ?? 0) / 200) * texScale;
  const texOpacity = Math.min(1, Math.max(0, (fx?.texture?.opacity ?? 100) / 100));
  const texBlend =
    fx?.texture?.blendMode && fx.texture.blendMode !== "normal"
      ? fx.texture.blendMode
      : undefined;

  const renderShapeGeom = (overrideProps: Record<string, unknown>) => {
    if (shape === "line") {
      return (
        <line
          x1="0"
          y1="50"
          x2="100"
          y2="50"
          {...overrideProps}
          strokeWidth={Math.max(2, strokeWidth || 4)}
          stroke={isGlassActive ? (objectGlass?.tintColor ?? fill) : fill}
        />
      );
    }
    if (shape === "rect" || shape === "rounded") {
      return (
        <rect
          x="1"
          y="1"
          width="98"
          height="98"
          rx={Math.min(50, Math.max(0, borderRadius))}
          ry={Math.min(50, Math.max(0, borderRadius))}
          {...overrideProps}
        />
      );
    }
    if (shape === "circle" || shape === "ellipse") {
      return <ellipse cx="50" cy="50" rx="49" ry="49" {...overrideProps} />;
    }
    if (shape === "triangle") {
      return <polygon points="50,2 98,98 2,98" {...overrideProps} />;
    }
    if (shape === "polygon") {
      return <polygon points={buildPolygonPoints(sides)} {...overrideProps} />;
    }
    if (shape === "star") {
      return (
        <polygon
          points={buildStarPoints(starPoints, innerRadius)}
          {...overrideProps}
        />
      );
    }
    if (shape === "heart") {
      return <path d={HEART_SVG_PATH} {...overrideProps} />;
    }
    if (shape === "bubble") {
      return <path d={BUBBLE_SVG_PATH} {...overrideProps} />;
    }
    return null;
  };

  const glassAlpha1 = objectGlass
    ? Math.min(0.72, 0.22 + (objectGlass.transparency / 100) * 0.42 + objectGlass.glareInt * 0.22)
    : 0.45;
  const glassAlpha2 = objectGlass
    ? Math.min(0.55, 0.08 + (objectGlass.transparency / 100) * 0.36)
    : 0.18;

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{
        display: "block",
        overflow: "visible",
        ...(objectFilter ? { filter: objectFilter } : {}),
      }}
    >
      <defs>
        {isGlassActive && objectGlass && (
          <>
            <linearGradient
              id={glassGradId}
              gradientTransform={`rotate(${objectGlass.glareAngle}, 0.5, 0.5)`}
            >
              <stop
                offset="0%"
                stopColor="#FFFFFF"
                stopOpacity={glassAlpha1.toFixed(2)}
              />
              <stop
                offset="48%"
                stopColor={objectGlass.tintColor}
                stopOpacity={glassAlpha2.toFixed(2)}
              />
              <stop
                offset="100%"
                stopColor={objectGlass.tintColor}
                stopOpacity={Math.min(0.68, glassAlpha2 + 0.14).toFixed(2)}
              />
            </linearGradient>
            <radialGradient id={glassGlossId} cx="30%" cy="24%" r="60%">
              <stop
                offset="0%"
                stopColor="#FFFFFF"
                stopOpacity={(0.25 + objectGlass.glareInt * 0.6).toFixed(2)}
              />
              <stop
                offset="55%"
                stopColor="#FFFFFF"
                stopOpacity={(0.08 * objectGlass.glareInt).toFixed(2)}
              />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </>
        )}
        {fillGradient && fillGradient.stops?.length >= 2 && (
          fillGradient.kind === "radial" ? (
            <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
              {fillGradient.stops.map((s, idx) => (
                <stop key={idx} offset={`${s.at}%`} stopColor={s.color} />
              ))}
            </radialGradient>
          ) : (
            <linearGradient
              id={gradId}
              gradientTransform={`rotate(${fillGradient.angle ?? 135}, 0.5, 0.5)`}
            >
              {fillGradient.stops.map((s, idx) => (
                <stop key={idx} offset={`${s.at}%`} stopColor={s.color} />
              ))}
            </linearGradient>
          )
        )}
        {textureUrl && fx?.texture && (
          <pattern
            id={texId}
            patternUnits="objectBoundingBox"
            patternContentUnits="objectBoundingBox"
            x={texOffX}
            y={texOffY}
            width={texScale}
            height={texScale}
          >
            <image
              href={textureUrl}
              x={0}
              y={0}
              width={texScale}
              height={texScale}
              preserveAspectRatio={
                fx.texture.maintainRatio !== false ? "xMidYMid slice" : "none"
              }
            />
          </pattern>
        )}
      </defs>

      {renderShapeGeom(commonProps)}
      {isGlassActive && objectGlass && shape !== "line" && (
        renderShapeGeom({
          fill: `url(#${glassGlossId})`,
          stroke: "none",
          pointerEvents: "none",
        })
      )}
      {textureUrl && fx?.texture && shape !== "line" &&
        renderShapeGeom({
          fill: `url(#${texId})`,
          stroke: "none",
          opacity: texOpacity,
          style: texBlend ? { mixBlendMode: texBlend } : undefined,
        })}
    </svg>
  );
}
