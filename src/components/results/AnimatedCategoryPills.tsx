import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View, ViewStyle } from "react-native";

export interface CategoryFilterOption {
  id: string;
  name: string;
}

/**
 * Horizontal category filter strip with a smooth GPU-translated sliding
 * highlight pill on web and tactile spring press feedback everywhere.
 */
export const AnimatedCategoryPills = React.memo(function AnimatedCategoryPills({
  categories,
  selectedCategory,
  onSelectCategory,
}: {
  categories: CategoryFilterOption[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}) {
  const options = useMemo(
    () => [{ id: "all", name: "All Categories" }, ...categories],
    [categories]
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const syncIndicator = useCallback(() => {
    if (Platform.OS !== "web") return;
    const activeBtn = pillRefs.current[selectedCategory];
    if (!activeBtn) {
      setIndicator((prev) => ({ ...prev, ready: false }));
      return;
    }
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [selectedCategory]);

  useLayoutEffect(() => {
    syncIndicator();
  }, [syncIndicator, options]);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onResize = () => syncIndicator();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [syncIndicator]);

  if (Platform.OS !== "web") {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {options.map((opt) => {
          const active = selectedCategory === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => onSelectCategory(opt.id)}
              className={`rounded-[16px] px-4 py-2 border ${
                active ? "bg-[#0038FF] border-[#0038FF]" : "bg-white border-slate-200"
              }`}
            >
              <Text
                className={`text-xs font-extrabold ${
                  active ? "text-white" : "text-[#334155]"
                }`}
              >
                {opt.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <div
      style={{
        overflowX: "auto",
        scrollbarWidth: "none",
        WebkitOverflowScrolling: "touch",
      }}
    >
      <div
        ref={trackRef}
        style={{
          position: "relative",
          display: "inline-flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          padding: 4,
          borderRadius: 18,
          backgroundColor: "rgba(241, 245, 249, 0.9)",
          border: "1px solid rgba(226, 232, 240, 0.9)",
        }}
      >
        {indicator.ready && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 4,
              bottom: 4,
              left: 0,
              width: indicator.width,
              borderRadius: 14,
              backgroundColor: "#0038FF",
              boxShadow: "0 4px 14px rgba(0, 56, 255, 0.25)",
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              transition:
                "transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1), width 280ms cubic-bezier(0.34, 1.56, 0.64, 1)",
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
        )}

        {options.map((opt) => {
          const active = selectedCategory === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              ref={(el) => {
                pillRefs.current[opt.id] = el;
              }}
              onClick={() => onSelectCategory(opt.id)}
              className="fest-spring-press"
              style={
                {
                  position: "relative",
                  zIndex: 1,
                  padding: "8px 14px",
                  borderRadius: 14,
                  border: "none",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  fontSize: 12,
                  fontWeight: 800,
                  backgroundColor:
                    !indicator.ready && active ? "#0038FF" : "transparent",
                  color: active ? "#FFFFFF" : "#334155",
                  transition: "color 200ms ease, transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                } as unknown as ViewStyle & React.CSSProperties
              }
            >
              {opt.name}
            </button>
          );
        })}
      </div>
    </div>
  );
});
