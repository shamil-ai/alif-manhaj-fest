import React, { Component, Suspense, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, SpinningLoader, X } from "@/components/editor/icons";
import type { EditorTool, ToolContext } from "@/components/editor/tools/registry";

class DrawerErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { hasError: boolean; errorMsg: string | null }
> {
  constructor(props: { children: ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, errorMsg: null };
  }

  static getDerivedStateFromError(err: unknown) {
    return {
      hasError: true,
      errorMsg: err instanceof Error ? err.message : String(err ?? "Unknown error"),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[PropertyDrawer]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View className="p-4 gap-2 items-center">
          <Text className="text-xs font-bold text-white text-center">
            Could not render this tool panel
            {this.state.errorMsg ? `: ${this.state.errorMsg}` : "."}
          </Text>
          <Pressable
            onPress={() => {
              this.setState({ hasError: false, errorMsg: null });
              this.props.onReset();
            }}
            className="min-h-[40px] px-4 rounded-full border border-[#333333] bg-[#121212] items-center justify-center"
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
  const toolLabel = tool?.label ?? "Tool";

  const stopAll = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
  };

  return (
    <div
      role="region"
      aria-label={`${toolLabel} properties`}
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
        backgroundColor: "#0A0A0A",
        borderTop: "1px solid #262626",
        zIndex: 40,
      }}
    >
      <View className="flex-row items-center justify-between px-3 py-1.5 border-b border-[#262626] bg-[#000000]">
        <Pressable
          onPress={onCancel}
          accessibilityLabel="Cancel changes"
          className="min-h-[38px] min-w-[40px] items-center justify-center rounded-full active:opacity-70"
        >
          <X size={18} color="#A1A1AA" />
        </Pressable>
        <Text className="text-xs font-bold tracking-wide text-white">
          {toolLabel}
        </Text>
        <Pressable
          onPress={onApply}
          accessibilityLabel="Apply changes"
          className="min-h-[38px] min-w-[40px] items-center justify-center rounded-full active:opacity-70"
        >
          <Check size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <div style={{ overflowY: "auto", padding: 12, touchAction: "pan-y" }}>
        <DrawerErrorBoundary key={tool.id} onReset={onCancel}>
          <Suspense
            fallback={
              <View className="py-5 flex-row items-center justify-center gap-2">
                <SpinningLoader size={16} color="#FFFFFF" />
                <Text className="text-xs font-semibold text-[#A1A1AA]">
                  Loading tool...
                </Text>
              </View>
            }
          >
            <DrawerComponent ctx={ctx} />
          </Suspense>
        </DrawerErrorBoundary>
      </div>
    </div>
  );
}
