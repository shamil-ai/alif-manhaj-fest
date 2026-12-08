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

          if (def.kind === "outline") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
              >
                <feMorphology
                  in="SourceAlpha"
                  operator="dilate"
                  radius={def.radius}
                  result="dilated"
                />
                <feFlood
                  floodColor={def.color}
                  floodOpacity={def.opacity}
                  result="strokeCol"
                />
                <feComposite
                  in="strokeCol"
                  in2="dilated"
                  operator="in"
                  result="outline"
                />
                <feMerge>
                  <feMergeNode in="outline" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            );
          }

          if (def.kind === "emboss3d") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="-15%"
                y="-15%"
                width="130%"
                height="130%"
              >
                <feGaussianBlur
                  in="SourceAlpha"
                  stdDeviation={def.stdDev}
                  result="embBlur"
                />
                <feSpecularLighting
                  in="embBlur"
                  surfaceScale={def.surfaceScale}
                  specularConstant={def.specular}
                  specularExponent={18}
                  lightingColor="#FFFFFF"
                  result="embSpec"
                >
                  <feDistantLight azimuth={def.angle} elevation={38} />
                </feSpecularLighting>
                <feComposite
                  in="embSpec"
                  in2="SourceAlpha"
                  operator="in"
                  result="embClip"
                />
                <feComposite
                  in="SourceGraphic"
                  in2="embClip"
                  operator="arithmetic"
                  k1={0}
                  k2={1}
                  k3={0.9}
                  k4={0}
                />
              </filter>
            );
          }

          if (def.kind === "innershadow3d") {
            return (
              <filter
                key={def.id}
                id={def.id}
                x="-20%"
                y="-20%"
                width="140%"
                height="140%"
              >
                <feOffset dx={def.dx} dy={def.dy} />
                <feGaussianBlur stdDeviation={def.stdDev} result="offsetBlur" />
                <feComposite
                  operator="out"
                  in="SourceGraphic"
                  in2="offsetBlur"
                  result="inverse"
                />
                <feFlood
                  floodColor={def.color}
                  floodOpacity={0.78}
                  result="shadowFlood"
                />
                <feComposite
                  operator="in"
                  in="shadowFlood"
                  in2="inverse"
                  result="innerShadow"
                />
                <feComposite
                  operator="over"
                  in="innerShadow"
                  in2="SourceGraphic"
                />
              </filter>
            );
          }

          if (def.kind === "glass3d") {
            const hasRefract = def.refractionScale > 0;
            const hasCaustic = def.causticOpacity > 0.01;
            const hasRim = def.rimOpacity > 0.01;
            return (
              <filter
                key={def.id}
                id={def.id}
                x="-28%"
                y="-28%"
                width="156%"
                height="156%"
                colorInterpolationFilters="sRGB"
              >
                {hasRefract && (
                  <>
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.016 0.022"
                      numOctaves={2}
                      seed={11}
                      result="glassNoise"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="glassNoise"
                      scale={def.refractionScale}
                      xChannelSelector="R"
                      yChannelSelector="G"
                      result="refractedGraphic"
                    />
                    <feDisplacementMap
                      in="SourceAlpha"
                      in2="glassNoise"
                      scale={def.refractionScale}
                      xChannelSelector="R"
                      yChannelSelector="G"
                      result="refractedAlpha"
                    />
                  </>
                )}

                <feGaussianBlur
                  in={hasRefract ? "refractedAlpha" : "SourceAlpha"}
                  stdDeviation={def.bevelBlur}
                  result="curvedAlpha"
                />

                <feSpecularLighting
                  in="curvedAlpha"
                  surfaceScale={def.surfaceScale}
                  specularConstant={def.specularConst}
                  specularExponent={def.specularExp}
                  lightingColor="#FFFFFF"
                  result="specRaw"
                >
                  <fePointLight x={def.lightX} y={def.lightY} z={def.lightZ} />
                </feSpecularLighting>

                <feComposite
                  in="specRaw"
                  in2={hasRefract ? "refractedAlpha" : "SourceAlpha"}
                  operator="in"
                  result="specClipped"
                />

                {hasRim && (
                  <>
                    <feMorphology
                      in={hasRefract ? "refractedAlpha" : "SourceAlpha"}
                      operator="erode"
                      radius={1.5}
                      result="innerCore"
                    />
                    <feComposite
                      in={hasRefract ? "refractedAlpha" : "SourceAlpha"}
                      in2="innerCore"
                      operator="out"
                      result="rimRing"
                    />
                    <feFlood
                      floodColor="#FFFFFF"
                      floodOpacity={def.rimOpacity}
                      result="rimWhite"
                    />
                    <feComposite
                      in="rimWhite"
                      in2="rimRing"
                      operator="in"
                      result="rimHighlight"
                    />
                  </>
                )}

                <feComposite
                  in={hasRefract ? "refractedGraphic" : "SourceGraphic"}
                  in2="specClipped"
                  operator="arithmetic"
                  k1={0}
                  k2={1}
                  k3={1}
                  k4={0}
                  result="glassLit"
                />

                {hasRim && (
                  <feComposite
                    in="rimHighlight"
                    in2="glassLit"
                    operator="over"
                    result="glassRimmed"
                  />
                )}

                {hasCaustic && (
                  <>
                    <feOffset
                      in={hasRefract ? "refractedAlpha" : "SourceAlpha"}
                      dx={0}
                      dy={6}
                      result="caustOff"
                    />
                    <feGaussianBlur
                      in="caustOff"
                      stdDeviation={def.causticBlur}
                      result="caustBlur"
                    />
                    <feFlood
                      floodColor={def.causticColor}
                      floodOpacity={def.causticOpacity}
                      result="caustCol"
                    />
                    <feComposite
                      in="caustCol"
                      in2="caustBlur"
                      operator="in"
                      result="caustShadow"
                    />
                  </>
                )}

                <feMerge>
                  {hasCaustic && <feMergeNode in="caustShadow" />}
                  <feMergeNode in={hasRim ? "glassRimmed" : "glassLit"} />
                </feMerge>
              </filter>
            );
          }

          return null;
        })}
      </defs>
    </svg>
  );
}
