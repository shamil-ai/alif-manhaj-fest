import React, { useEffect, useRef, useState } from "react";
import { View, Text, Platform, ViewStyle } from "react-native";
import { getTranslations } from "@/config/i18n";

function computeRemaining(targetIso: string) {
  const diff = Math.max(0, Date.parse(targetIso) - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, days, hours, minutes, seconds };
}

const ACCENT_COLORS = ["#0038FF", "#FFD100", "#E6007E", "#FF5500"] as const;

export const CountdownTimer = React.memo(function CountdownTimer({
  targetIso,
  compact = false,
  inline = false,
  variant = "squircle",
}: {
  targetIso: string;
  compact?: boolean;
  inline?: boolean;
  variant?: "default" | "orb" | "squircle";
}) {
  const t = getTranslations();
  const [time, setTime] = useState(() => computeRemaining(targetIso));
  const [isVisible, setIsVisible] = useState(true);
  const hostRef = useRef<View | null>(null);

  useEffect(() => {
    setTime(computeRemaining(targetIso));
  }, [targetIso]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }
    const node = hostRef.current as unknown as Element | null;
    if (!node || typeof (node as Element).getBoundingClientRect !== "function") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setIsVisible(visible && document.visibilityState !== "hidden");
      },
      { threshold: 0.05 }
    );
    observer.observe(node);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        setIsVisible(false);
      } else {
        setTime(computeRemaining(targetIso));
        setIsVisible(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [targetIso]);

  const isEnded = time.diff <= 0;

  useEffect(() => {
    if (!isVisible || isEnded) return;
    const id = setInterval(() => {
      setTime(computeRemaining(targetIso));
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso, isVisible, isEnded]);

  if (time.diff <= 0) {
    if (inline) {
      return (
        <View ref={hostRef} collapsable={false}>
          <Text className="text-sm sm:text-base font-extrabold text-[#00A878]">
            {t.hero.festivalLiveNow}
          </Text>
        </View>
      );
    }
    return (
      <View
        ref={hostRef}
        collapsable={false}
        className="self-center flex-row items-center gap-2.5 px-5 py-2.5"
        style={
          Platform.OS === "web"
            ? ({
                borderRadius: 20,
                backgroundColor: "rgba(255, 255, 255, 0.92)",
                backdropFilter: "blur(14px)",
                border: "1.5px solid rgba(0, 168, 120, 0.35)",
                boxShadow: "0 10px 24px rgba(0, 168, 120, 0.14)",
              } as unknown as ViewStyle)
            : {
                borderRadius: 20,
                backgroundColor: "#FFFFFF",
                borderWidth: 1.5,
                borderColor: "rgba(0, 168, 120, 0.35)",
              }
        }
      >
        <View className="h-2.5 w-2.5 rounded-full bg-[#00A878] animate-pulse" />
        <Text className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#00A878]">
          {t.hero.festivalLiveNow}
        </Text>
      </View>
    );
  }

  const units = [
    { label: t.hero.days, val: time.days, color: ACCENT_COLORS[0] },
    { label: t.hero.hours, val: time.hours, color: ACCENT_COLORS[1] },
    { label: t.hero.minutes, val: time.minutes, color: ACCENT_COLORS[2] },
    { label: t.hero.seconds, val: time.seconds, color: ACCENT_COLORS[3] },
  ];

  if (variant === "squircle" || variant === "orb") {
    return (
      <View
        ref={hostRef}
        collapsable={false}
        style={
          Platform.OS === "web"
            ? ({
                display: "flex",
                flexDirection: "row",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 22,
              } as unknown as ViewStyle)
            : {
                flexDirection: "row",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 22,
              }
        }
      >
        {units.map((u) => (
          <View
            key={u.label}
            className="items-center justify-center overflow-hidden"
            style={
              Platform.OS === "web"
                ? ({
                    width: "clamp(66px, 16vw, 86px)",
                    height: "clamp(66px, 16vw, 82px)",
                    borderRadius: 20,
                    backgroundColor: "rgba(255, 255, 255, 0.88)",
                    backdropFilter: "blur(14px)",
                    WebkitBackdropFilter: "blur(14px)",
                    border: "1px solid rgba(255, 255, 255, 0.86)",
                    boxShadow: "0 10px 26px rgba(0, 56, 255, 0.10)",
                  } as unknown as ViewStyle)
                : {
                    width: 74,
                    height: 74,
                    borderRadius: 20,
                    backgroundColor: "rgba(255, 255, 255, 0.92)",
                    borderWidth: 1,
                    borderColor: "#FFFFFF",
                  }
            }
          >
            {/* Top 4px Accent Strip */}
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 4,
                backgroundColor: u.color,
              }}
            />
            <Text
              className={
                Platform.OS === "web"
                  ? "fest-countdown-num font-extrabold tabular-nums text-[#0F172A]"
                  : "font-extrabold tabular-nums text-[#0F172A]"
              }
              style={
                Platform.OS === "web"
                  ? undefined
                  : { fontSize: 26, fontWeight: "800" }
              }
            >
              {String(u.val).padStart(2, "0")}
            </Text>
            <Text
              className="mt-0.5 font-bold uppercase tracking-wider text-[#475569]"
              style={{ fontSize: 11.5 }}
            >
              {u.label}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  if (inline) {
    return (
      <View ref={hostRef} collapsable={false}>
        <Text className="text-sm sm:text-base font-extrabold text-[#0038FF] tabular-nums">
          {time.days}d {String(time.hours).padStart(2, "0")}h{" "}
          {String(time.minutes).padStart(2, "0")}m{" "}
          {String(time.seconds).padStart(2, "0")}s
        </Text>
      </View>
    );
  }

  if (compact) {
    return (
      <View ref={hostRef} className="flex-row flex-wrap items-center gap-2">
        {units.map((u) => (
          <View
            key={u.label}
            className="flex-row items-baseline rounded-2xl bg-white/95 px-3 py-1.5 border border-[#0038FF]/15 shadow-sm"
          >
            <Text className="text-sm font-extrabold text-[#0F172A] tabular-nums">
              {String(u.val).padStart(2, "0")}
            </Text>
            <Text
              className="ml-1 text-[10px] font-extrabold uppercase"
              style={{ color: u.color === "#FFD100" ? "#FF5500" : u.color }}
            >
              {u.label.slice(0, 1)}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View ref={hostRef} className="mt-4">
      <Text className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#0038FF]">
        {t.hero.countdownTitle}
      </Text>
      <View className="flex-row flex-wrap gap-2.5">
        {units.map((u) => (
          <View
            key={u.label}
            className="min-w-[70px] items-center rounded-[20px] border border-[#0038FF]/15 bg-white/90 px-3.5 py-2.5 shadow-sm overflow-hidden"
          >
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 3.5,
                backgroundColor: u.color,
              }}
            />
            <Text className="text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {String(u.val).padStart(2, "0")}
            </Text>
            <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#475569]">
              {u.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
});
