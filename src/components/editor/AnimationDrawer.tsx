import React, { useMemo, useState } from "react";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  ANIMATION_CATEGORIES,
  ANIMATION_PRESETS,
  EASING_OPTIONS,
  TRIGGER_OPTIONS,
  createDefaultAnimationConfig,
  parseAnimationConfig,
  serializeAnimationConfig,
  type AnimationCategory,
  type AnimationEasingId,
  type AnimationTrigger,
  type ElementAnimationConfig,
} from "@/lib/siteEditor/animationRegistry";
import { Check, Search, Sparkles, Trash2, X } from "@/components/editor/icons";

function PlayTriangleIcon({ size = 11, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill={color}>
      <polygon points="2.5,1.5 10.5,6 2.5,10.5" />
    </svg>
  );
}

export function AnimationDrawer({
  onClose,
  onShowToast,
}: {
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}) {
  const selected = useEditorStore((s) => s.selectedHtmlElement);
  const mutateSelectedHtmlElement = useEditorStore((s) => s.mutateSelectedHtmlElement);
  const requestHtmlAnimPreview = useEditorStore((s) => s.requestHtmlAnimPreview);

  const activeConfig = useMemo(
    () => parseAnimationConfig(selected?.animRaw),
    [selected?.animRaw]
  );

  const [category, setCategory] = useState<AnimationCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [draftDuration, setDraftDuration] = useState<number>(0.75);
  const [draftDelay, setDraftDelay] = useState<number>(0);
  const [draftTrigger, setDraftTrigger] = useState<AnimationTrigger>("load");
  const [draftEasing, setDraftEasing] = useState<AnimationEasingId>("ease-out");

  const effectiveDuration = activeConfig ? activeConfig.duration : draftDuration;
  const effectiveDelay = activeConfig ? activeConfig.delay : draftDelay;
  const effectiveTrigger = activeConfig ? activeConfig.trigger : draftTrigger;
  const effectiveEasing = activeConfig ? activeConfig.easing : draftEasing;

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANIMATION_PRESETS.filter((preset) => {
      if (category !== "all" && preset.category !== category) return false;
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        preset.id.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const commitConfig = (
    cfg: ElementAnimationConfig | null,
    label: string,
    coalesceKey?: string
  ) => {
    if (!selected) {
      onShowToast?.("Tap any element on the page first");
      return;
    }
    const animRaw = serializeAnimationConfig(cfg);
    mutateSelectedHtmlElement(
      label,
      {
        type: "set-anim",
        animRaw,
        cssClass: cfg ? `alif-anim-${cfg.id}` : "",
      },
      coalesceKey
    );
    if (cfg) {
      requestHtmlAnimPreview(selected.eid, animRaw);
    }
  };

  const applyPreset = (id: string) => {
    const def = createDefaultAnimationConfig(id);
    const nextCfg: ElementAnimationConfig = {
      ...def,
      trigger: def.trigger,
      duration: def.duration,
      delay: draftDelay,
      easing: def.easing,
    };
    setDraftDuration(nextCfg.duration);
    setDraftTrigger(nextCfg.trigger);
    setDraftEasing(nextCfg.easing);
    commitConfig(nextCfg, `Animate (${id})`);
  };

  const updateActiveParam = (
    patch: Partial<ElementAnimationConfig>,
    label: string,
    coalesceKey?: string
  ) => {
    if (patch.duration !== undefined) setDraftDuration(patch.duration);
    if (patch.delay !== undefined) setDraftDelay(patch.delay);
    if (patch.trigger !== undefined) setDraftTrigger(patch.trigger);
    if (patch.easing !== undefined) setDraftEasing(patch.easing);

    if (!selected || !activeConfig) return;
    const nextCfg: ElementAnimationConfig = { ...activeConfig, ...patch };
    commitConfig(nextCfg, label, coalesceKey);
  };

  const handlePreviewPresetCard = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!selected) {
      onShowToast?.("Tap any element on the page to preview animation");
      return;
    }
    const base =
      activeConfig?.id === id ? activeConfig : createDefaultAnimationConfig(id);
    const raw = serializeAnimationConfig({
      ...base,
      duration: activeConfig?.id === id ? effectiveDuration : base.duration,
      delay: 0,
      trigger: "load",
      easing: activeConfig?.id === id ? effectiveEasing : base.easing,
    });
    requestHtmlAnimPreview(selected.eid, raw);
  };

  return (
    <div
      style={{
        backgroundColor: "#0B0D14",
        borderTop: "1px solid #232838",
        display: "flex",
        flexDirection: "column",
        maxHeight: 440,
        color: "#F8FAFC",
      }}
    >
      {/* Top Header */}
      <div
        style={{
          padding: "8px 10px 6px",
          borderBottom: "1px solid #1C2030",
          display: "flex",
          flexDirection: "column",
          gap: 7,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <Sparkles size={14} color="#22D3EE" />
            <span
              style={{
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: 0.4,
                color: "#FFFFFF",
                whiteSpace: "nowrap",
              }}
            >
              ELEMENT ANIMATIONS ({ANIMATION_PRESETS.length} Effects)
            </span>
            {selected && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 6,
                  backgroundColor: "rgba(34,211,238,0.14)",
                  border: "1px solid rgba(34,211,238,0.35)",
                  color: "#22D3EE",
                  maxWidth: 110,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {selected.label}
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <button
              type="button"
              onClick={() => {
                requestHtmlAnimPreview("all");
                onShowToast?.("Playing page animations");
              }}
              style={{
                height: 28,
                padding: "0 9px",
                borderRadius: 8,
                border: "1px solid rgba(34,211,238,0.45)",
                backgroundColor: "rgba(34,211,238,0.14)",
                color: "#22D3EE",
                fontSize: 10,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: 4,
                cursor: "pointer",
              }}
            >
              <span>Preview Stage</span>
              <PlayTriangleIcon size={9} color="#22D3EE" />
            </button>

            <button
              type="button"
              disabled={!activeConfig}
              onClick={() => commitConfig(null, "Remove animation")}
              style={{
                height: 28,
                padding: "0 8px",
                borderRadius: 8,
                border: "1px solid #30222A",
                backgroundColor: activeConfig ? "#2A151B" : "#141720",
                color: activeConfig ? "#FCA5A5" : "#64748B",
                opacity: activeConfig ? 1 : 0.45,
                fontSize: 10,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: 4,
                cursor: activeConfig ? "pointer" : "not-allowed",
              }}
            >
              <Trash2 size={11} color={activeConfig ? "#FCA5A5" : "#64748B"} />
              <span>Remove Animation</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                height: 28,
                padding: "0 9px",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#FFFFFF",
                color: "#000000",
                fontSize: 10,
                fontWeight: 900,
                display: "flex",
                alignItems: "center",
                gap: 3,
                cursor: "pointer",
              }}
            >
              <X size={12} color="#000000" />
              <span>Done</span>
            </button>
          </div>
        </div>

        {/* Search Input + Category Filter Pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              flex: "0 0 155px",
              display: "flex",
              alignItems: "center",
              gap: 6,
              height: 30,
              padding: "0 8px",
              borderRadius: 8,
              border: "1px solid #262C3D",
              backgroundColor: "#131722",
            }}
          >
            <Search size={12} color="#94A3B8" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search animations..."
              style={{
                width: "100%",
                backgroundColor: "transparent",
                border: "none",
                outline: "none",
                color: "#F8FAFC",
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: 5,
              overflowX: "auto",
              scrollbarWidth: "none",
            }}
          >
            {ANIMATION_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  style={{
                    height: 26,
                    padding: "0 10px",
                    borderRadius: 999,
                    border: `1px solid ${active ? "#22D3EE" : "#252B3B"}`,
                    backgroundColor: active ? "#22D3EE" : "#141824",
                    color: active ? "#061018" : "#CBD5E1",
                    fontSize: 10,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Configuration Controls Row (Duration, Delay, Trigger, Easing) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: "6px 8px",
            borderRadius: 9,
            backgroundColor: "#111520",
            border: "1px solid #1E2434",
          }}
        >
          {/* Duration Slider */}
          <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}>
              <span style={{ color: "#94A3B8" }}>Duration</span>
              <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
                {effectiveDuration.toFixed(2)}s
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={5.0}
              step={0.05}
              value={effectiveDuration}
              onChange={(e) =>
                updateActiveParam(
                  { duration: Number(e.target.value) },
                  "Animation duration",
                  `anim-dur-${selected?.eid}`
                )
              }
              style={{ width: "100%", accentColor: "#22D3EE", height: 4, cursor: "pointer" }}
            />
          </label>

          {/* Delay Slider */}
          <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}>
              <span style={{ color: "#94A3B8" }}>Delay</span>
              <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
                {effectiveDelay.toFixed(2)}s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={3.0}
              step={0.05}
              value={effectiveDelay}
              onChange={(e) =>
                updateActiveParam(
                  { delay: Number(e.target.value) },
                  "Animation delay",
                  `anim-delay-${selected?.eid}`
                )
              }
              style={{ width: "100%", accentColor: "#22D3EE", height: 4, cursor: "pointer" }}
            />
          </label>

          {/* Trigger Dropdown */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8" }}>Trigger</span>
            <select
              value={effectiveTrigger}
              onChange={(e) =>
                updateActiveParam(
                  { trigger: e.target.value as AnimationTrigger },
                  "Animation trigger"
                )
              }
              style={{
                flex: 1,
                height: 26,
                borderRadius: 6,
                border: "1px solid #2A3142",
                backgroundColor: "#0B0D14",
                color: "#F8FAFC",
                fontSize: 10,
                fontWeight: 700,
                padding: "0 6px",
              }}
            >
              {TRIGGER_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Easing Dropdown */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8" }}>Easing</span>
            <select
              value={effectiveEasing}
              onChange={(e) =>
                updateActiveParam(
                  { easing: e.target.value as AnimationEasingId },
                  "Animation easing"
                )
              }
              style={{
                flex: 1,
                height: 26,
                borderRadius: 6,
                border: "1px solid #2A3142",
                backgroundColor: "#0B0D14",
                color: "#F8FAFC",
                fontSize: 10,
                fontWeight: 700,
                padding: "0 6px",
              }}
            >
              {EASING_OPTIONS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2-Column Scrollable Animation Card Grid */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 10,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
        }}
      >
        {!selected && (
          <div
            style={{
              gridColumn: "1 / -1",
              padding: "7px 10px",
              borderRadius: 8,
              backgroundColor: "rgba(56,189,248,0.09)",
              border: "1px solid rgba(56,189,248,0.28)",
              fontSize: 10,
              fontWeight: 700,
              color: "#7DD3FC",
            }}
          >
            Tap any Text, Image, Button, or Card on the canvas to apply an animation.
          </div>
        )}

        {filteredPresets.map((preset) => {
          const isActive = activeConfig?.id === preset.id;
          return (
            <div
              key={preset.id}
              onClick={() => applyPreset(preset.id)}
              style={{
                borderRadius: 11,
                border: isActive ? "1.5px solid #22D3EE" : "1px solid #222838",
                backgroundColor: isActive ? "rgba(34,211,238,0.1)" : "#131722",
                boxShadow: isActive ? "0 0 14px rgba(34,211,238,0.24)" : "none",
                padding: 7,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                cursor: "pointer",
                position: "relative",
              }}
            >
              {/* Dark Miniature Stage SVG Tile */}
              <div
                style={{
                  height: 52,
                  borderRadius: 8,
                  backgroundColor: "#080B12",
                  border: "1px solid #1E2436",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{ width: 64, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}
                  dangerouslySetInnerHTML={{ __html: preset.svgPreview }}
                />

                {/* Check Badge when Active */}
                {isActive && (
                  <div
                    style={{
                      position: "absolute",
                      top: 4,
                      left: 4,
                      width: 17,
                      height: 17,
                      borderRadius: 999,
                      backgroundColor: "#22D3EE",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Check size={10} color="#061018" />
                  </div>
                )}

                {/* Play Preview Button */}
                <button
                  type="button"
                  title="Preview animation on element"
                  onClick={(e) => handlePreviewPresetCard(e, preset.id)}
                  style={{
                    position: "absolute",
                    top: 4,
                    right: 4,
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.16)",
                    backgroundColor: "rgba(15,23,42,0.85)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <PlayTriangleIcon size={9} color="#22D3EE" />
                </button>
              </div>

              {/* Bold Animation Name + Descriptive Tag */}
              <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: isActive ? "#22D3EE" : "#F8FAFC",
                    lineHeight: 1.2,
                  }}
                >
                  {preset.name}
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    color: "#94A3B8",
                    lineHeight: 1.25,
                  }}
                >
                  {preset.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
