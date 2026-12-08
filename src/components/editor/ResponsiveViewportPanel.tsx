import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  Check,
  Copy,
  Laptop,
  Link2,
  Maximize2,
  Monitor,
  MonitorSmartphone,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Unlink,
  X,
} from "@/components/editor/icons";
import {
  DEVICE_PRESETS,
  VIEWPORT_HEIGHT_MAX,
  VIEWPORT_HEIGHT_MIN,
  VIEWPORT_SCALE_MAX,
  VIEWPORT_SCALE_SLIDER_MIN,
  VIEWPORT_WIDTH_MAX,
  VIEWPORT_WIDTH_MIN,
  type DeviceCategory,
  type DevicePreset,
} from "@/components/editor/responsiveDevices";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { useEditorStore } from "@/components/editor/useEditorStore";

function PresetCategoryIcon({
  category,
  presetId,
  color,
}: {
  category: DeviceCategory;
  presetId: string;
  color: string;
}) {
  if (category === "custom") return <SlidersHorizontal size={14} color={color} />;
  if (category === "mobile") return <Smartphone size={14} color={color} />;
  if (category === "tablet") return <Tablet size={14} color={color} />;
  if (presetId === "uhd-4k") return <Monitor size={14} color={color} />;
  return <Laptop size={14} color={color} />;
}

export function ResponsiveViewportPanel({
  visible,
  onClose,
  onTriggerAutoFit,
  onShowToast,
}: {
  visible: boolean;
  onClose: () => void;
  onTriggerAutoFit: () => void;
  onShowToast?: (msg: string) => void;
}) {
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const viewportPresetId = useEditorStore((s) => s.viewportPresetId);
  const viewportWidth = useEditorStore((s) => s.viewportWidth);
  const viewportHeight = useEditorStore((s) => s.viewportHeight);
  const zoom = useEditorStore((s) => s.zoom);
  const autoFitViewport = useEditorStore((s) => s.autoFitViewport);
  const responsiveSyncEnabled = useEditorStore(
    (s) => s.doc.responsiveSyncEnabled !== false
  );

  const setViewportSize = useEditorStore((s) => s.setViewportSize);
  const setViewportPreset = useEditorStore((s) => s.setViewportPreset);
  const setAutoFitViewport = useEditorStore((s) => s.setAutoFitViewport);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setResponsiveSyncEnabled = useEditorStore(
    (s) => s.setResponsiveSyncEnabled
  );
  const copyBreakpointLayout = useEditorStore((s) => s.copyBreakpointLayout);
  const resetBreakpointLayout = useEditorStore((s) => s.resetBreakpointLayout);

  if (!visible) return null;

  const scalePct = Math.round(zoom * 100);
  const sliderScalePct = Math.min(
    Math.round(VIEWPORT_SCALE_MAX * 100),
    Math.max(Math.round(VIEWPORT_SCALE_SLIDER_MIN * 100), scalePct)
  );
  const bpLabel =
    breakpoint === "desktop"
      ? "Desktop >=1024px"
      : breakpoint === "tablet"
      ? "Tablet 768–1023px"
      : "Mobile <768px";

  const handleSelectPreset = (preset: DevicePreset) => {
    if (preset.id === "custom") {
      useEditorStore.setState({ viewportPresetId: "custom" });
      return;
    }
    setViewportPreset(preset);
    onShowToast?.(`${preset.label} (${preset.width}×${preset.height})`);
  };

  return (
    <div
      style={{
        backgroundColor: "#000000",
        borderTop: "1px solid #262626",
        padding: "10px 10px 8px",
        maxHeight: "48vh",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      {/* Top Sync Toggle & Header Row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <MonitorSmartphone size={15} color="#FFFFFF" />
          <Text className="text-xs font-extrabold text-white">
            Responsive Viewport
          </Text>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "#A1A1AA",
              backgroundColor: "#121212",
              border: "1px solid #262626",
              borderRadius: 6,
              padding: "2px 6px",
            }}
          >
            {bpLabel}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Pressable
            onPress={() => {
              const next = !responsiveSyncEnabled;
              setResponsiveSyncEnabled(next);
              onShowToast?.(
                next
                  ? "Auto-Sync ON: Edits sync across Mobile & Desktop"
                  : "Auto-Sync OFF: Separate Mobile, Tablet & Desktop layouts"
              );
            }}
            accessibilityLabel="Toggle Auto-Sync Mobile and Desktop"
            style={{
              minHeight: 30,
              paddingHorizontal: 9,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: responsiveSyncEnabled ? "#FFFFFF" : "#333333",
              backgroundColor: responsiveSyncEnabled ? "#FFFFFF" : "#121212",
            }}
            className="flex-row items-center gap-1.5"
          >
            {responsiveSyncEnabled ? (
              <Link2 size={12} color="#000000" />
            ) : (
              <Unlink size={12} color="#FFFFFF" />
            )}
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: responsiveSyncEnabled ? "#000000" : "#FFFFFF",
              }}
            >
              Auto-Sync Mobile & Desktop: {responsiveSyncEnabled ? "ON" : "OFF"}
            </Text>
          </Pressable>

          <Pressable
            onPress={onClose}
            accessibilityLabel="Close responsive viewport panel"
            className="min-h-[30px] min-w-[30px] items-center justify-center rounded-lg bg-[#121212] border border-[#262626]"
          >
            <X size={14} color="#FFFFFF" />
          </Pressable>
        </div>
      </div>

      {/* Helper Actions Bar when Independent Mode (Auto-Sync OFF) */}
      {!responsiveSyncEnabled && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
            backgroundColor: "#0A0A0A",
            border: "1px solid #262626",
            borderRadius: 10,
            padding: "6px 8px",
          }}
        >
          <Pressable
            onPress={() => {
              copyBreakpointLayout("desktop", "mobile");
              onShowToast?.("Copied Desktop layout to Mobile");
            }}
            className="min-h-[28px] px-2.5 rounded-lg bg-[#121212] border border-[#333333] flex-row items-center gap-1.5 active:opacity-80"
          >
            <Copy size={11} color="#FFFFFF" />
            <Text className="text-[10px] font-bold text-white">
              Copy Desktop → Mobile
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              copyBreakpointLayout("mobile", "desktop");
              onShowToast?.("Copied Mobile layout to Desktop");
            }}
            className="min-h-[28px] px-2.5 rounded-lg bg-[#121212] border border-[#333333] flex-row items-center gap-1.5 active:opacity-80"
          >
            <Copy size={11} color="#FFFFFF" />
            <Text className="text-[10px] font-bold text-white">
              Copy Mobile → Desktop
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              resetBreakpointLayout(breakpoint);
              onShowToast?.(`Reset ${breakpoint} layout`);
            }}
            className="min-h-[28px] px-2.5 rounded-lg bg-[#121212] border border-[#333333] flex-row items-center gap-1.5 active:opacity-80"
          >
            <RotateCcw size={11} color="#FFFFFF" />
            <Text className="text-[10px] font-bold text-white">
              Reset Current Device
            </Text>
          </Pressable>
        </div>
      )}

      {/* Two-Column Body: Precision Sliders (Left) | Scrollable Presets (Right) */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          minHeight: 0,
          flex: 1,
        }}
      >
        {/* Left Column: Width / Height / Scale Sliders */}
        <div
          style={{
            flex: 1.05,
            backgroundColor: "#0A0A0A",
            border: "1px solid #262626",
            borderRadius: 12,
            padding: "8px 10px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          {/* Width Slider */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Text className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                Width
              </Text>
              <EditableNumberValue
                value={viewportWidth}
                min={VIEWPORT_WIDTH_MIN}
                max={VIEWPORT_WIDTH_MAX}
                step={1}
                unit="px"
                ariaLabel="Viewport width value"
                onChange={(nextW) => setViewportSize(nextW, viewportHeight)}
              />
            </div>
            <input
              type="range"
              aria-label="Viewport width"
              min={VIEWPORT_WIDTH_MIN}
              max={VIEWPORT_WIDTH_MAX}
              step={1}
              value={viewportWidth}
              onChange={(e) => setViewportSize(Number(e.target.value), viewportHeight)}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </div>

          {/* Height Slider */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 2,
              }}
            >
              <Text className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                Height
              </Text>
              <EditableNumberValue
                value={viewportHeight}
                min={VIEWPORT_HEIGHT_MIN}
                max={VIEWPORT_HEIGHT_MAX}
                step={1}
                unit="px"
                ariaLabel="Viewport height value"
                onChange={(nextH) => setViewportSize(viewportWidth, nextH)}
              />
            </div>
            <input
              type="range"
              aria-label="Viewport height"
              min={VIEWPORT_HEIGHT_MIN}
              max={VIEWPORT_HEIGHT_MAX}
              step={1}
              value={viewportHeight}
              onChange={(e) => setViewportSize(viewportWidth, Number(e.target.value))}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </div>

          {/* Scale Slider + Auto-Fit */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 2,
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Text className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Scale
                </Text>
                <EditableNumberValue
                  value={scalePct}
                  min={Math.round(VIEWPORT_SCALE_SLIDER_MIN * 100)}
                  max={Math.round(VIEWPORT_SCALE_MAX * 100)}
                  step={1}
                  unit="%"
                  ariaLabel="Viewport scale percentage value"
                  onChange={(nextPct) => {
                    setAutoFitViewport(false);
                    setZoom(nextPct / 100);
                  }}
                />
              </div>
              <Pressable
                onPress={() => {
                  setAutoFitViewport(true);
                  onTriggerAutoFit();
                }}
                accessibilityLabel="Auto-Fit viewport scale"
                style={{
                  minHeight: 22,
                  paddingHorizontal: 7,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: autoFitViewport ? "#FFFFFF" : "#333333",
                  backgroundColor: autoFitViewport ? "#FFFFFF" : "#121212",
                }}
                className="flex-row items-center gap-1"
              >
                <Maximize2
                  size={10}
                  color={autoFitViewport ? "#000000" : "#FFFFFF"}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "800",
                    color: autoFitViewport ? "#000000" : "#FFFFFF",
                  }}
                >
                  Auto-Fit
                </Text>
              </Pressable>
            </div>
            <input
              type="range"
              aria-label="Viewport scale percentage"
              min={Math.round(VIEWPORT_SCALE_SLIDER_MIN * 100)}
              max={Math.round(VIEWPORT_SCALE_MAX * 100)}
              step={1}
              value={sliderScalePct}
              onChange={(e) => {
                setAutoFitViewport(false);
                setZoom(Number(e.target.value) / 100);
              }}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </div>
        </div>

        {/* Right Column: Scrollable Device Presets List */}
        <ScrollView
          style={{
            flex: 1,
            maxHeight: 196,
            backgroundColor: "#0A0A0A",
            borderWidth: 1,
            borderColor: "#262626",
            borderRadius: 12,
            padding: 6,
          }}
        >
          <View className="gap-1 pb-1">
            {DEVICE_PRESETS.map((preset) => {
              const active = viewportPresetId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => handleSelectPreset(preset)}
                  accessibilityLabel={`Select ${preset.label} preset`}
                  style={{
                    minHeight: 34,
                    borderRadius: 8,
                    paddingHorizontal: 8,
                    borderWidth: 1,
                    borderColor: active ? "#FFFFFF" : "transparent",
                    backgroundColor: active ? "#FFFFFF" : "#121212",
                  }}
                  className="flex-row items-center justify-between gap-1.5 active:opacity-80"
                >
                  <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
                    <PresetCategoryIcon
                      category={preset.category}
                      presetId={preset.id}
                      color={active ? "#000000" : "#FFFFFF"}
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11,
                        fontWeight: active ? "800" : "700",
                        color: active ? "#000000" : "#FFFFFF",
                      }}
                    >
                      {preset.label}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    {preset.id !== "custom" && (
                      <Text
                        style={{
                          fontSize: 9,
                          fontWeight: "600",
                          color: active ? "#000000" : "#A1A1AA",
                        }}
                      >
                        {preset.width}×{preset.height}
                      </Text>
                    )}
                    {active && <Check size={11} color="#000000" />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </div>
    </div>
  );
}
