import React from "react";
import type { FxSvgDef } from "./buildFxStyle";

export function FxDefs({ defs }: { defs: FxSvgDef[] }) {
  if (defs.length === 0) return null;

  const unique = new Map<string, FxSvgDef>();
  for (const d of defs) {
    if (!unique.has(d.id)) unique.set(d.id, d);
  }

  return (
    <svg
      width={0}
      height={0}
      aria-hidden="true"
      style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
    >
      <defs>
        {Array.from(unique.values()).map((def) => {
          if (def.kind === "feather") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="-20%"
                y="-20%"
                width="140%"
                height="140%"
              >
                <feGaussianBlur
                  in="SourceAlpha"
                  stdDeviation={def.stdDeviation}
                  result="blurredAlpha"
                />
                <feComposite
                  in="SourceGraphic"
                  in2="blurredAlpha"
                  operator="in"
                />
              </filter>
            );
          }

          if (def.kind === "curve") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                colorInterpolationFilters="sRGB"
              >
                <feComponentTransfer>
                  <feFuncR type="table" tableValues={def.rTable} />
                  <feFuncG type="table" tableValues={def.gTable} />
                  <feFuncB type="table" tableValues={def.bTable} />
                </feComponentTransfer>
              </filter>
            );
          }

          if (def.kind === "sharpen") {
            const k = def.amount;
            const center = (1 + 4 * k).toFixed(3);
            const side = (-k).toFixed(3);
            const matrix = `0 ${side} 0 ${side} ${center} ${side} 0 ${side} 0`;
            return (
              <filter
                key={def.id}
                id={def.id}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
              >
                <feConvolveMatrix
                  order="3"
                  kernelMatrix={matrix}
                  preserveAlpha="true"
                />
              </filter>
            );
          }

          if (def.kind === "refraction") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018 0.024"
                  numOctaves={2}
                  seed={7}
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale={def.scale}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            );
          }

          return null;
        })}
      </defs>
    </svg>
  );
}
