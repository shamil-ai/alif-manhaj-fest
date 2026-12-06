import React, { Component, Suspense, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import type { EditorTool, ToolContext } from "@/components/editor/tools/registry";

class DrawerErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View className="p-4 gap-2 items-center">
          <Text className="text-xs font-bold text-[#F87171]">
            This tool failed to load.
          </Text>
          <Pressable
            onPress={() => {
              this.setState({ hasError: false });
              this.props.onReset();
            }}
            className="min-h-[40px] px-4 rounded-full border border-white/30 bg-[#14161C] items-center justify-center"
          >
            <Text className="text-xs font-bold text-white">Close</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export function PropertyDrawer({
  tool,
  ctx,
  onCancel,
  onApply,
}: {
  tool: EditorTool | undefined;
  ctx: ToolContext;
  onCancel: () => void;
  onApply: () => void;
}) {
  if (!tool || tool.kind !== "drawer" || !tool.Drawer) return null;
  const DrawerComponent = tool.Drawer;

  const stopAll = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
  };

  return (
    <div
      role="region"
      aria-label={`${tool.label} properties`}
      onClick={stopAll}
      onPointerDown={stopAll}
      onPointerMove={stopAll}
      onPointerUp={stopAll}
      onPointerCancel={stopAll}
      onTouchStart={stopAll}
      onTouchMove={stopAll}
      onTouchEnd={stopAll}
      onWheel={stopAll}
      style={{
        maxHeight: "46dvh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#0E1015",
        borderTop: "1px solid #1E2129",
        zIndex: 40,
      }}
    >
      <View className="flex-row items-center justify-between px-3 py-1.5 border-b border-[#1C1F26]">
        <Pressable
          onPress={onCancel}
          accessibilityLabel="Cancel changes"
          className="min-h-[38px] min-w-[40px] items-center justify-center rounded-full active:opacity-70"
        >
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth={2.3} strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </Pressable>
        <Text className="text-xs font-bold tracking-wide text-white">
          {tool.label}
        </Text>
        <Pressable
          onPress={onApply}
          accessibilityLabel="Apply changes"
          className="min-h-[38px] min-w-[40px] items-center justify-center rounded-full active:opacity-70"
        >
          <svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </Pressable>
      </View>

      <div style={{ overflowY: "auto", padding: 12, touchAction: "pan-y" }}>
        <DrawerErrorBoundary key={tool.id} onReset={onCancel}>
          <Suspense
            fallback={
              <Text className="text-xs text-[#8B92A0] py-4 text-center">
                Loading...
              </Text>
            }
          >
            <DrawerComponent ctx={ctx} />
          </Suspense>
        </DrawerErrorBoundary>
      </div>
    </div>
  );
}
