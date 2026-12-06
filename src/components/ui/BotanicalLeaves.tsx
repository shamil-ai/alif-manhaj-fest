import React from "react";
import { Platform, Pressable, Text, View, ViewStyle } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Stop,
  Circle,
  G,
} from "react-native-svg";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";

const LEAF_GRADIENTS: Array<{
  id: string;
  from: string;
  to: string;
  accent: string;
  glow: string;
}> = [
  {
    id: "leafGradEmerald",
    from: "#00A878",
    to: "#0D9488",
    accent: "#00A878",
    glow: "rgba(0, 168, 120, 0.24)",
  },
  {
    id: "leafGradBlueTeal",
    from: "#0038FF",
    to: "#00A878",
    accent: "#0038FF",
    glow: "rgba(0, 56, 255, 0.22)",
  },
  {
    id: "leafGradSunsetGold",
    from: "#FF5500",
    to: "#FFD100",
    accent: "#FF5500",
    glow: "rgba(255, 85, 0, 0.24)",
  },
  {
    id: "leafGradPinkOrange",
    from: "#E6007E",
    to: "#FF5500",
    accent: "#E6007E",
    glow: "rgba(230, 0, 126, 0.24)",
  },
];

/**
 * Decorative top-left and top-right tropical botanical leaf clusters
 * rendered purely with custom inline SVG & gentle wind-sway animation.
 */
export const CornerLeafCluster = React.memo(function CornerLeafCluster({
  side,
}: {
  side: "left" | "right";
}) {
  const isRight = side === "right";
  const webClass = Platform.OS === "web"
    ? `leaf-sway-float ${isRight ? "leaf-sway-delay-2" : "leaf-sway-delay-1"}`
    : undefined;

  return (
    <View
      pointerEvents="none"
      className={webClass}
      style={
        Platform.OS === "web"
          ? ({
              position: "absolute",
              top: 72,
              ...(isRight ? { right: -10 } : { left: -10 }),
              width: "clamp(80px, 12vw, 135px)",
              height: "clamp(100px, 15vw, 170px)",
              zIndex: 5,
              transform: isRight ? "scaleX(-1)" : undefined,
            } as unknown as ViewStyle)
          : {
              position: "absolute",
              top: 64,
              ...(isRight ? { right: -8 } : { left: -8 }),
              width: 92,
              height: 118,
              zIndex: 5,
              transform: isRight ? [{ scaleX: -1 }] : undefined,
            }
      }
    >
      <Svg width="100%" height="100%" viewBox="0 0 140 175">
        <Defs>
          <LinearGradient id={`cornerLeafA-${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#00A878" />
            <Stop offset="100%" stopColor="#0D9488" />
          </LinearGradient>
          <LinearGradient id={`cornerLeafB-${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFD100" />
            <Stop offset="100%" stopColor="#FF5500" />
          </LinearGradient>
          <LinearGradient id={`cornerLeafC-${side}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#0038FF" />
            <Stop offset="100%" stopColor="#00A878" />
          </LinearGradient>
        </Defs>
        {/* Main sweeping emerald frond */}
        <Path
          d="M8 22 C44 14, 92 26, 114 68 C78 78, 36 62, 8 22 Z"
          fill={`url(#cornerLeafA-${side})`}
          opacity={0.92}
        />
        <Path
          d="M10 24 Q64 38 106 64"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
        {/* Lower teal-blue fern leaf */}
        <Path
          d="M4 62 C38 66, 74 88, 86 128 C52 126, 20 100, 4 62 Z"
          fill={`url(#cornerLeafC-${side})`}
          opacity={0.86}
        />
        <Path
          d="M7 66 Q46 88 80 122"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
        />
        {/* Sunburst & coral accent leaf */}
        <Path
          d="M16 12 C48 2, 80 8, 98 30 C70 36, 42 30, 16 12 Z"
          fill={`url(#cornerLeafB-${side})`}
          opacity={0.88}
        />
        <Circle cx={116} cy={42} r={4} fill="#E6007E" opacity={0.8} />
        <Circle cx={96} cy={94} r={3} fill="#FFD100" opacity={0.9} />
      </Svg>
    </View>
  );
});

/**
 * Custom SVG-illustrated botanical leaf stat container with midrib, lateral veins,
 * vibrant gradient fill, frosted-white inner pill shield, and AnimatedCounter.
 */
export const BotanicalLeafStatCard = React.memo(function BotanicalLeafStatCard({
  variant,
  target,
  suffix = "",
  label,
  sublabel,
  tiltDeg = 0,
  delayIndex = 1,
  onPress,
}: {
  variant: 0 | 1 | 2 | 3;
  target: number;
  suffix?: string;
  label: string;
  sublabel?: string;
  tiltDeg?: number;
  delayIndex?: 1 | 2 | 3 | 4;
  onPress?: () => void;
}) {
  const palette = LEAF_GRADIENTS[variant % LEAF_GRADIENTS.length];
  const gradId = `${palette.id}-${delayIndex}`;
  const delayClass = `leaf-sway-delay-${delayIndex}`;

  const content = (
    <View
      className={
        Platform.OS === "web"
          ? `leaf-sway-float ${delayClass} relative w-full h-full items-center justify-center`
          : "relative w-full h-full items-center justify-center"
      }
      style={
        Platform.OS === "web"
          ? ({
              filter: `drop-shadow(0 14px 26px ${palette.glow})`,
            } as unknown as ViewStyle)
          : undefined
      }
    >
      {/* Bespoke Inline SVG Botanical Leaf Blade + Midrib + Lateral Veins */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 220 245"
        style={{ position: "absolute", inset: 0 }}
      >
        <Defs>
          <LinearGradient id={gradId} x1="12%" y1="6%" x2="88%" y2="94%">
            <Stop offset="0%" stopColor={palette.from} />
            <Stop offset="100%" stopColor={palette.to} />
          </LinearGradient>
        </Defs>

        {/* Outer soft luminous aura outline */}
        <Path
          d="M110 12 C164 36, 204 88, 196 146 C190 190, 152 218, 110 222 C68 218, 30 190, 24 146 C16 88, 56 36, 110 12 Z"
          fill={`url(#${gradId})`}
          stroke="rgba(255,255,255,0.85)"
          strokeWidth={3}
        />

        {/* Curved Petiole / Stem */}
        <Path
          d="M110 218 Q109 232 100 241"
          stroke={palette.to}
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />

        {/* Central Midrib & Lateral Botanical Veins */}
        <G stroke="rgba(255, 255, 255, 0.55)" strokeLinecap="round" fill="none">
          <Path d="M110 24 L110 216" strokeWidth={2.6} />
          <Path d="M110 62 Q82 54 62 70" strokeWidth={1.8} />
          <Path d="M110 62 Q138 54 158 70" strokeWidth={1.8} />
          <Path d="M110 98 Q74 88 46 108" strokeWidth={1.8} />
          <Path d="M110 98 Q146 88 174 108" strokeWidth={1.8} />
          <Path d="M110 136 Q72 126 42 148" strokeWidth={1.8} />
          <Path d="M110 136 Q148 126 178 148" strokeWidth={1.8} />
          <Path d="M110 174 Q82 168 60 186" strokeWidth={1.6} />
          <Path d="M110 174 Q138 168 160 186" strokeWidth={1.6} />
        </G>
      </Svg>

      {/* Crisp Frosted-White Inner Shield/Pill for Stat Readability */}
      <View
        className="relative z-10 items-center justify-center px-3.5 py-3"
        style={
          Platform.OS === "web"
            ? ({
                width: "76%",
                borderRadius: 24,
                backgroundColor: "rgba(255, 255, 255, 0.93)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                border: "1.5px solid rgba(255, 255, 255, 0.98)",
                boxShadow: "0 8px 20px rgba(15, 23, 42, 0.12)",
                transform: `rotate(${-tiltDeg * 0.45}deg)`,
              } as unknown as ViewStyle)
            : {
                width: "76%",
                borderRadius: 24,
                backgroundColor: "rgba(255, 255, 255, 0.94)",
                borderWidth: 1.5,
                borderColor: "#FFFFFF",
              }
        }
      >
        <AnimatedCounter
          target={target}
          suffix={suffix}
          className="text-[26px] sm:text-3xl font-black tracking-tight tabular-nums"
          style={{ color: palette.accent }}
        />
        <Text
          className="mt-0.5 text-center text-[11px] sm:text-[13px] font-bold uppercase tracking-wider text-[#0F172A]"
          numberOfLines={1}
        >
          {label}
        </Text>
        {sublabel ? (
          <Text
            className="mt-0.5 text-center text-[10px] font-semibold text-[#475569]"
            numberOfLines={1}
          >
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} className="w-full h-full active:scale-[0.97]">
        {content}
      </Pressable>
    );
  }
  return content;
});
