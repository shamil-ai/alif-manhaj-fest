import React, { useEffect, useRef, useState } from "react";
import { StyleProp, Text, TextStyle, View } from "react-native";

export const AnimatedCounter = React.memo(function AnimatedCounter({
  target,
  durationMs = 950,
  suffix = "",
  className = "",
  style,
}: {
  target: number;
  durationMs?: number;
  suffix?: string;
  className?: string;
  style?: StyleProp<TextStyle>;
}) {
  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [value, setValue] = useState(prefersReduced ? target : 0);
  const [hasEntered, setHasEntered] = useState(prefersReduced);
  const hostRef = useRef<View | null>(null);

  useEffect(() => {
    if (prefersReduced) {
      setValue(target);
      setHasEntered(true);
      return;
    }

    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      setHasEntered(true);
      return;
    }

    const node = hostRef.current as unknown as Element | null;
    if (!node || typeof (node as Element).getBoundingClientRect !== "function") {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [prefersReduced, target]);

  useEffect(() => {
    if (!hasEntered || prefersReduced) {
      if (prefersReduced) setValue(target);
      return;
    }

    let rafId = 0;
    const start = Date.now();

    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, target, durationMs, prefersReduced]);

  return (
    <View ref={hostRef} collapsable={false}>
      <Text className={className} style={style}>
        {value}
        {suffix}
      </Text>
    </View>
  );
});
