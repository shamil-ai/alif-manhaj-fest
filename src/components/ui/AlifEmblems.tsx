import React from "react";
import Svg, { Circle, G, Line, Path, Polygon } from "react-native-svg";

/**
 * Multi-petal circular Alif 2k26 geometric crest used in Navbar, Timeline, and Footer.
 * Luminous light-theme emblem harmonized with the vibrant festival palette.
 */
export const AlifCrestEmblem = React.memo(function AlifCrestEmblem({
  size = 32,
}: {
  size?: number;
}) {
  const petalColors = [
    "#0038FF",
    "#FFD100",
    "#E6007E",
    "#FF5500",
    "#00A878",
    "#0055FF",
    "#FF1F8F",
    "#0D9488",
  ];

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle
        cx={20}
        cy={20}
        r={18.8}
        fill="#FFFFFF"
        stroke="rgba(0, 56, 255, 0.18)"
        strokeWidth={1.4}
      />
      <G>
        {petalColors.map((fill, idx) => {
          const angle = idx * 45;
          return (
            <Path
              key={idx}
              d="M20 4.5 C22.5 9.2, 22.5 13.5, 20 16.4 C17.5 13.5, 17.5 9.2, 20 4.5 Z"
              fill={fill}
              transform={`rotate(${angle} 20 20)`}
            />
          );
        })}
      </G>
      <Circle cx={20} cy={20} r={5.4} fill="#FFFFFF" stroke="#0038FF" strokeWidth={1.2} />
      <Circle cx={20} cy={20} r={2.3} fill="#E6007E" />
    </Svg>
  );
});

/**
 * Colorful segmented geometric ring badge for the "Find Me" pill button.
 */
export const FindMeRingBadge = React.memo(function FindMeRingBadge({
  size = 20,
}: {
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2.5 A9.5 9.5 0 0 1 21.5 12"
        fill="none"
        stroke="#00A878"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M21.5 12 A9.5 9.5 0 0 1 12 21.5"
        fill="none"
        stroke="#0038FF"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M12 21.5 A9.5 9.5 0 0 1 2.5 12"
        fill="none"
        stroke="#E6007E"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M2.5 12 A9.5 9.5 0 0 1 12 2.5"
        fill="none"
        stroke="#FFD100"
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={12} r={2.8} fill="#FF5500" />
    </Svg>
  );
});

/**
 * Gold sunburst SVG medallion for section header highlights.
 */
export const SunburstMedallion = React.memo(function SunburstMedallion({
  size = 28,
}: {
  size?: number;
}) {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Circle cx={18} cy={18} r={16.5} fill="#FEF3C7" stroke="#FFD100" strokeWidth={1.6} />
      {rays.map((angle) => (
        <Line
          key={angle}
          x1={18}
          y1={4.5}
          x2={18}
          y2={9.2}
          stroke="#FF5500"
          strokeWidth={2}
          strokeLinecap="round"
          transform={`rotate(${angle} 18 18)`}
        />
      ))}
      <Circle cx={18} cy={18} r={6.2} fill="#FFD100" />
      <Circle cx={18} cy={18} r={2.5} fill="#FFFFFF" />
    </Svg>
  );
});

/**
 * Unique geometric SVG symbol per team index for medallions & ribbon stars.
 */
export const TeamGeometricMark = React.memo(function TeamGeometricMark({
  index,
  color,
  size = 20,
}: {
  index: number;
  color: string;
  size?: number;
}) {
  const variant = ((index % 7) + 7) % 7;

  if (variant === 0) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Polygon
          points="12,2 14.4,7.8 20.5,6.2 16.8,11.4 22,14.5 16,15.8 17.5,21.5 12,17.8 6.5,21.5 8,15.8 2,14.5 7.2,11.4 3.5,6.2 9.6,7.8"
          fill={color}
        />
        <Circle cx={12} cy={12} r={2.4} fill="#FFFFFF" />
      </Svg>
    );
  }

  if (variant === 1) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {[0, 30, 60, 90, 120, 150].map((angle) => (
          <Line
            key={angle}
            x1={12}
            y1={3.2}
            x2={12}
            y2={20.8}
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            transform={`rotate(${angle} 12 12)`}
          />
        ))}
        <Circle cx={12} cy={12} r={3.2} fill="#FFFFFF" stroke={color} strokeWidth={1.6} />
      </Svg>
    );
  }

  if (variant === 2) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z"
          fill={color}
        />
        <Circle cx={12} cy={12} r={2.2} fill="#FFFFFF" />
      </Svg>
    );
  }

  if (variant === 3) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M15.5 4.2 A8 8 0 1 0 19.8 16.5 A6.2 6.2 0 1 1 15.5 4.2 Z"
          fill={color}
        />
        <Circle cx={16.5} cy={9} r={2} fill={color} />
      </Svg>
    );
  }

  if (variant === 4) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <Path
            key={angle}
            d="M12 3 C13.6 5.8, 13.6 8.2, 12 10 C10.4 8.2, 10.4 5.8, 12 3 Z"
            fill={color}
            transform={`rotate(${angle} 12 12)`}
          />
        ))}
        <Circle cx={12} cy={12} r={3.1} fill={color} />
      </Svg>
    );
  }

  if (variant === 5) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Polygon points="5,5 19,5 19,19 5,19" fill="none" stroke={color} strokeWidth={2.2} />
        <Polygon
          points="5,5 19,5 19,19 5,19"
          fill="none"
          stroke={color}
          strokeWidth={2.2}
          transform="rotate(45 12 12)"
        />
        <Circle cx={12} cy={12} r={2.5} fill={color} />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon points="12,2.5 21,12 12,21.5 3,12" fill={color} />
      <Polygon points="12,6.5 17,12 12,17.5 7,12" fill="#FFFFFF" />
      <Circle cx={12} cy={12} r={2.1} fill={color} />
    </Svg>
  );
});
