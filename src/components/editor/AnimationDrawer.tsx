import React, { useMemo, useState } from "react";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { KeyframeTimeline } from "@/components/editor/KeyframeTimeline";
import {
  ANIMATION_CATEGORIES,
  ANIMATION_PRESETS,
  EASING_OPTIONS,
  TRIGGER_OPTIONS,
  createDefaultAnimationConfig,
  isWebglImagePreset,
  parseAnimationConfig,
  serializeAnimationConfig,
  type AnimationCategory,
  type AnimationEasingId,
  type AnimationTrigger,
  type ElementAnimationConfig,
} from "@/lib/siteEditor/animationRegistry";
import { generateCodeExports } from "@/lib/siteEditor/keyframeEngine";
import {
  MOTION_PATH_PRESETS,
  buildMotionPathSvgPoints,
  createDefaultMotionPathConfig,
  parseMotionPathConfig,
  serializeMotionPathConfig,
  type MotionPathConfig,
  type MotionPathPresetId,
} from "@/lib/siteEditor/motionPathEngine";
import {
  createDefaultImageFxConfig,
  parseImageFxConfig,
  serializeImageFxConfig,
} from "@/lib/siteEditor/webglImageEffects";
import { Check, Copy, Search, Sparkles, Trash2, X } from "@/components/editor/icons";

function PlayTriangleIcon({ size = 11, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill={color}>
      <polygon points="2.5,1.5 10.5,6 2.5,10.5" />
    </svg>
  );
}

type StudioTab = "gallery" | "keyframes" | "motion-code";
type CodeFormat = "css" | "js" | "gsap";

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
  const requestHtmlKeyframePlay = useEditorStore((s) => s.requestHtmlKeyframePlay);

  const activeConfig = useMemo(
    () => parseAnimationConfig(selected?.animRaw),
    [selected?.animRaw]
  );
  const activeFxConfig = useMemo(
    () => parseImageFxConfig(selected?.fxRaw),
    [selected?.fxRaw]
  );
  const activePathConfig = useMemo(
    () => parseMotionPathConfig(selected?.pathRaw),
    [selected?.pathRaw]
  );

  const [studioTab, setStudioTab] = useState<StudioTab>("gallery");
  const [category, setCategory] = useState<AnimationCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [draftDuration, setDraftDuration] = useState<number>(0.75);
  const [draftDelay, setDraftDelay] = useState<number>(0);
  const [draftTrigger, setDraftTrigger] = useState<AnimationTrigger>("load");
  const [draftEasing, setDraftEasing] = useState<AnimationEasingId>("ease-out");
  const [draftIntensity, setDraftIntensity] = useState<number>(1);
  const [draftSpeed, setDraftSpeed] = useState<number>(1);
  const [draftDirX, setDraftDirX] = useState<number>(0);
  const [draftDirY, setDraftDirY] = useState<number>(0);
  const [draftDirZ, setDraftDirZ] = useState<number>(1);
  const [showDirSliders, setShowDirSliders] = useState(false);

  const [codeFormat, setCodeFormat] = useState<CodeFormat>("css");

  const effectiveDuration = activeConfig ? activeConfig.duration : draftDuration;
  const effectiveDelay = activeConfig ? activeConfig.delay : draftDelay;
  const effectiveTrigger = activeConfig ? activeConfig.trigger : draftTrigger;
  const effectiveEasing = activeConfig ? activeConfig.easing : draftEasing;
  const effectiveIntensity = activeConfig?.intensity ?? draftIntensity;
  const effectiveSpeed = activeConfig?.speed ?? draftSpeed;
  const effectiveDirX = activeConfig?.dirX ?? draftDirX;
  const effectiveDirY = activeConfig?.dirY ?? draftDirY;
  const effectiveDirZ = activeConfig?.dirZ ?? draftDirZ;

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

    // Also sync data-alif-fx whenever a WebGL/Shader image preset is applied or removed
    if (cfg && isWebglImagePreset(cfg.id)) {
      const fxDef = createDefaultImageFxConfig(cfg.id);
      const fxRaw = serializeImageFxConfig({
        ...fxDef,
        intensity: cfg.intensity ?? 1,
        speed: cfg.speed ?? 1,
        dirX: cfg.dirX ?? 0,
        dirY: cfg.dirY ?? 0,
        dirZ: cfg.dirZ ?? 1,
        interactive: cfg.trigger === "cursor" || cfg.trigger === "hover",
        scrollScrub: cfg.trigger === "scroll-scrub",
        duration: cfg.duration,
        trigger: cfg.trigger === "click" ? "hover" : cfg.trigger,
      });
      mutateSelectedHtmlElement(label, { type: "set-fx", fxRaw }, coalesceKey ? `${coalesceKey}-fx` : undefined);
    } else if (!cfg && selected.fxRaw) {
      mutateSelectedHtmlElement("Clear FX", { type: "set-fx", fxRaw: "" });
    }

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
      intensity: draftIntensity,
      speed: draftSpeed,
      dirX: draftDirX,
      dirY: draftDirY,
      dirZ: draftDirZ,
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
    if (patch.intensity !== undefined) setDraftIntensity(patch.intensity);
    if (patch.speed !== undefined) setDraftSpeed(patch.speed);
    if (patch.dirX !== undefined) setDraftDirX(patch.dirX);
    if (patch.dirY !== undefined) setDraftDirY(patch.dirY);
    if (patch.dirZ !== undefined) setDraftDirZ(patch.dirZ);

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
      trigger: base.trigger === "cursor" ? "cursor" : "load",
      easing: activeConfig?.id === id ? effectiveEasing : base.easing,
      intensity: effectiveIntensity,
      speed: effectiveSpeed,
      dirX: effectiveDirX,
      dirY: effectiveDirY,
      dirZ: effectiveDirZ,
    });
    requestHtmlAnimPreview(selected.eid, raw);
  };

  const commitPathConfig = (cfg: MotionPathConfig | null, label: string, coalesceKey?: string) => {
    if (!selected) {
      onShowToast?.("Tap any element on the page first");
      return;
    }
    const pathRaw = serializeMotionPathConfig(cfg);
    mutateSelectedHtmlElement(label, { type: "set-path", pathRaw }, coalesceKey);
    if (cfg) {
      requestHtmlKeyframePlay(selected.eid, "play", { pathRaw });
    }
  };

  const currentPath: MotionPathConfig = useMemo(
    () => activePathConfig || createDefaultMotionPathConfig("curved-arc"),
    [activePathConfig]
  );

  const codeSnippets = useMemo(
    () =>
      generateCodeExports({
        elementTag: selected?.tagName,
        animRaw: selected?.animRaw,
        kfRaw: selected?.keyframesRaw,
        pathRaw: selected?.pathRaw,
        fxRaw: selected?.fxRaw,
      }),
    [selected?.tagName, selected?.animRaw, selected?.keyframesRaw, selected?.pathRaw, selected?.fxRaw]
  );

  const activeSnippet = codeSnippets[codeFormat];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      onShowToast?.(`Copied ${codeFormat.toUpperCase()} code`);
    } catch {
      onShowToast?.("Copy failed — select text manually");
    }
  };

  return (
    <div
      style={{
        backgroundColor: "#0B0D14",
        borderTop: "1px solid #232838",
        display: "flex",
        flexDirection: "column",
        maxHeight: 500,
        color: "#F8FAFC",
      }}
    >
      {/* Top Studio Header */}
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
              PRO ANIMATION STUDIO ({ANIMATION_PRESETS.length})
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
                  maxWidth: 115,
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
              disabled={!activeConfig && !activeFxConfig}
              onClick={() => commitConfig(null, "Remove animation")}
              style={{
                height: 28,
                padding: "0 8px",
                borderRadius: 8,
                border: "1px solid #30222A",
                backgroundColor: activeConfig || activeFxConfig ? "#2A151B" : "#141720",
                color: activeConfig || activeFxConfig ? "#FCA5A5" : "#64748B",
                opacity: activeConfig || activeFxConfig ? 1 : 0.45,
                fontSize: 10,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: 4,
                cursor: activeConfig || activeFxConfig ? "pointer" : "not-allowed",
              }}
            >
              <Trash2 size={11} color={activeConfig || activeFxConfig ? "#FCA5A5" : "#64748B"} />
              <span>Clear</span>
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

        {/* 3 Clean Top Switcher Pills */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 5 }}>
          {(
            [
              { id: "gallery", label: "1. Gallery & FX" },
              { id: "keyframes", label: "2. ◆ Keyframes" },
              { id: "motion-code", label: "3. Path & Code" },
            ] as const
          ).map((tab) => {
            const active = studioTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudioTab(tab.id)}
                style={{
                  height: 29,
                  borderRadius: 8,
                  border: `1px solid ${active ? "#38BDF8" : "#242A3B"}`,
                  backgroundColor: active ? "rgba(56,189,248,0.18)" : "#131722",
                  color: active ? "#38BDF8" : "#CBD5E1",
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: GALLERY (CATALOGUE) */}
      {studioTab === "gallery" && (
        <>
          <div
            style={{
              padding: "7px 10px",
              borderBottom: "1px solid #1C2030",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {/* Search Input + Category Filter Pills */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div
                style={{
                  flex: "0 0 148px",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  height: 29,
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
                  placeholder="Search 350+ effects..."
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
                  const count =
                    cat.id === "all"
                      ? ANIMATION_PRESETS.length
                      : ANIMATION_PRESETS.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      style={{
                        height: 25,
                        padding: "0 9px",
                        borderRadius: 999,
                        border: `1px solid ${active ? "#22D3EE" : "#252B3B"}`,
                        backgroundColor: active ? "#22D3EE" : "#141824",
                        color: active ? "#061018" : "#CBD5E1",
                        fontSize: 9.5,
                        fontWeight: 800,
                        whiteSpace: "nowrap",
                        cursor: "pointer",
                      }}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Configuration Controls Row */}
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
              <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, fontWeight: 700 }}>
                  <span style={{ color: "#94A3B8" }}>Duration</span>
                  <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
                    {effectiveDuration.toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={8.0}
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

              <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, fontWeight: 700 }}>
                  <span style={{ color: "#94A3B8" }}>Delay</span>
                  <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
                    {effectiveDelay.toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4.0}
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

              <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, fontWeight: 700 }}>
                  <span style={{ color: "#94A3B8" }}>Intensity</span>
                  <span style={{ color: "#F59E0B", fontVariantNumeric: "tabular-nums" }}>
                    {effectiveIntensity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={2.0}
                  step={0.05}
                  value={effectiveIntensity}
                  onChange={(e) =>
                    updateActiveParam(
                      { intensity: Number(e.target.value) },
                      "Animation intensity",
                      `anim-int-${selected?.eid}`
                    )
                  }
                  style={{ width: "100%", accentColor: "#F59E0B", height: 4, cursor: "pointer" }}
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, fontWeight: 700 }}>
                  <span style={{ color: "#94A3B8" }}>Speed</span>
                  <span style={{ color: "#F59E0B", fontVariantNumeric: "tabular-nums" }}>
                    {effectiveSpeed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={3.0}
                  step={0.05}
                  value={effectiveSpeed}
                  onChange={(e) =>
                    updateActiveParam(
                      { speed: Number(e.target.value) },
                      "Animation speed",
                      `anim-spd-${selected?.eid}`
                    )
                  }
                  style={{ width: "100%", accentColor: "#F59E0B", height: 4, cursor: "pointer" }}
                />
              </label>

              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 9.5, fontWeight: 700, color: "#94A3B8" }}>Trigger</span>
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
                    height: 24,
                    borderRadius: 6,
                    border: "1px solid #2A3142",
                    backgroundColor: "#0B0D14",
                    color: "#F8FAFC",
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: "0 5px",
                  }}
                >
                  {TRIGGER_OPTIONS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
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
                    height: 24,
                    borderRadius: 6,
                    border: "1px solid #2A3142",
                    backgroundColor: "#0B0D14",
                    color: "#F8FAFC",
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: "0 5px",
                  }}
                >
                  {EASING_OPTIONS.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowDirSliders((v) => !v)}
                  style={{
                    height: 24,
                    padding: "0 7px",
                    borderRadius: 6,
                    border: `1px solid ${showDirSliders ? "#38BDF8" : "#262C3D"}`,
                    backgroundColor: showDirSliders ? "rgba(56,189,248,0.16)" : "#0B0D14",
                    color: showDirSliders ? "#38BDF8" : "#94A3B8",
                    fontSize: 9,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  XYZ
                </button>
              </div>

              {showDirSliders && (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 6,
                    paddingTop: 2,
                  }}
                >
                  {(
                    [
                      { key: "dirX", label: "Dir X", val: effectiveDirX },
                      { key: "dirY", label: "Dir Y", val: effectiveDirY },
                      { key: "dirZ", label: "Dir Z", val: effectiveDirZ },
                    ] as const
                  ).map((axis) => (
                    <label key={axis.key} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#94A3B8" }}>
                        <span>{axis.label}</span>
                        <span style={{ color: "#22D3EE" }}>{axis.val.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.1}
                        value={axis.val}
                        onChange={(e) =>
                          updateActiveParam(
                            { [axis.key]: Number(e.target.value) },
                            `Animation ${axis.label}`,
                            `anim-${axis.key}-${selected?.eid}`
                          )
                        }
                        style={{ width: "100%", accentColor: "#22D3EE" }}
                      />
                    </label>
                  ))}
                </div>
              )}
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
              const isActive = activeConfig?.id === preset.id || activeFxConfig?.id === preset.id;
              const isWebgl = isWebglImagePreset(preset.id);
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

                    {isWebgl && (
                      <span
                        style={{
                          position: "absolute",
                          bottom: 3,
                          left: 4,
                          fontSize: 7.5,
                          fontWeight: 900,
                          padding: "1px 4px",
                          borderRadius: 4,
                          backgroundColor: "rgba(245,158,11,0.18)",
                          color: "#FBBF24",
                          border: "1px solid rgba(245,158,11,0.35)",
                        }}
                      >
                        GL/FX
                      </span>
                    )}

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

                  <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: isActive ? "#22D3EE" : "#F8FAFC",
                        lineHeight: 1.2,
                      }}
                    >
                      {preset.name}
                    </span>
                    <span
                      style={{
                        fontSize: 9,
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
        </>
      )}

      {/* TAB 2: CAPCUT KEYFRAME TIMELINE */}
      {studioTab === "keyframes" && <KeyframeTimeline onShowToast={onShowToast} />}

      {/* TAB 3: MOTION PATH ENGINE & COPY/EXPORT CODE */}
      {studioTab === "motion-code" && (
        <div style={{ flex: 1, overflowY: "auto", padding: 10, display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Motion Path Section */}
          <div
            style={{
              backgroundColor: "#111520",
              border: "1px solid #1E2434",
              borderRadius: 10,
              padding: 9,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, fontWeight: 900, color: "#38BDF8" }}>
                MOTION PATH ENGINE (10 Trajectories)
              </span>
              <div style={{ display: "flex", gap: 5 }}>
                <button
                  type="button"
                  onClick={() => commitPathConfig(currentPath, "Preview motion path")}
                  style={{
                    height: 24,
                    padding: "0 8px",
                    borderRadius: 6,
                    border: "1px solid #22D3EE",
                    backgroundColor: "rgba(34,211,238,0.16)",
                    color: "#22D3EE",
                    fontSize: 9.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ▶ Play Path
                </button>
                {activePathConfig && (
                  <button
                    type="button"
                    onClick={() => commitPathConfig(null, "Remove motion path")}
                    style={{
                      height: 24,
                      padding: "0 8px",
                      borderRadius: 6,
                      border: "1px solid #3B222A",
                      backgroundColor: "#26131A",
                      color: "#FCA5A5",
                      fontSize: 9.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* 10 Motion Path Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {MOTION_PATH_PRESETS.map((mp) => {
                const isActive = activePathConfig?.id === mp.id;
                return (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() =>
                      commitPathConfig(
                        {
                          ...createDefaultMotionPathConfig(mp.id as MotionPathPresetId),
                          autoOrient: currentPath.autoOrient,
                          textAlongPath: currentPath.textAlongPath,
                        },
                        `Motion path (${mp.name})`
                      )
                    }
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      padding: 6,
                      borderRadius: 8,
                      border: isActive ? "1.5px solid #22D3EE" : "1px solid #232A3C",
                      backgroundColor: isActive ? "rgba(34,211,238,0.12)" : "#0B0D14",
                      color: "#F8FAFC",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{ width: 42, height: 30, flexShrink: 0, display: "flex", alignItems: "center" }}
                      dangerouslySetInnerHTML={{ __html: mp.svgPreview }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: isActive ? "#22D3EE" : "#F8FAFC" }}>
                        {mp.name}
                      </div>
                      <div style={{ fontSize: 8.5, color: "#94A3B8" }}>{mp.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Trajectory Preview + Custom SVG Path Input */}
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <svg
                viewBox="0 0 260 180"
                style={{
                  width: 112,
                  height: 78,
                  backgroundColor: "#07090F",
                  border: "1px solid #232A3C",
                  borderRadius: 8,
                  flexShrink: 0,
                }}
              >
                <path
                  d={buildMotionPathSvgPoints(currentPath)}
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                  fill="none"
                />
                <circle cx="130" cy="90" r="4" fill="#F59E0B" />
              </svg>

              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#E2E8F0" }}>
                    <input
                      type="checkbox"
                      checked={currentPath.autoOrient}
                      onChange={(e) =>
                        commitPathConfig({ ...currentPath, autoOrient: e.target.checked }, "Auto-orient path")
                      }
                    />
                    <span>Auto-Orient to Path</span>
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#E2E8F0" }}>
                    <input
                      type="checkbox"
                      checked={currentPath.textAlongPath}
                      onChange={(e) =>
                        commitPathConfig({ ...currentPath, textAlongPath: e.target.checked }, "Text along path")
                      }
                    />
                    <span>Text Along Path</span>
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#E2E8F0" }}>
                    <input
                      type="checkbox"
                      checked={currentPath.loop}
                      onChange={(e) =>
                        commitPathConfig({ ...currentPath, loop: e.target.checked }, "Path loop")
                      }
                    />
                    <span>Loop</span>
                  </label>
                </div>

                <input
                  value={currentPath.customSvgPath || ""}
                  onChange={(e) =>
                    commitPathConfig(
                      { ...currentPath, id: "custom-svg", customSvgPath: e.target.value },
                      "Custom SVG path",
                      "path-svg"
                    )
                  }
                  placeholder='Custom SVG path d="M -90 20 Q 0 -70 90 20"'
                  style={{
                    height: 26,
                    borderRadius: 6,
                    border: "1px solid #2A3142",
                    backgroundColor: "#07090F",
                    color: "#22D3EE",
                    fontSize: 9.5,
                    fontFamily: "monospace",
                    padding: "0 7px",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Copy / Export Code Section */}
          <div
            style={{
              backgroundColor: "#111520",
              border: "1px solid #1E2434",
              borderRadius: 10,
              padding: 9,
              display: "flex",
              flexDirection: "column",
              gap: 7,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 900, color: "#F59E0B" }}>
                EXPORT / COPY CODE
              </span>
              <div style={{ display: "flex", gap: 4 }}>
                {(
                  [
                    { id: "css", label: "CSS" },
                    { id: "js", label: "JS / WAAPI" },
                    { id: "gsap", label: "GSAP" },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setCodeFormat(fmt.id)}
                    style={{
                      height: 23,
                      padding: "0 8px",
                      borderRadius: 6,
                      border: `1px solid ${codeFormat === fmt.id ? "#F59E0B" : "#262C3D"}`,
                      backgroundColor: codeFormat === fmt.id ? "rgba(245,158,11,0.18)" : "#0B0D14",
                      color: codeFormat === fmt.id ? "#FBBF24" : "#94A3B8",
                      fontSize: 9.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {fmt.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleCopyCode}
                  style={{
                    height: 23,
                    padding: "0 8px",
                    borderRadius: 6,
                    border: "1px solid #22D3EE",
                    backgroundColor: "#22D3EE",
                    color: "#061018",
                    fontSize: 9.5,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    cursor: "pointer",
                  }}
                >
                  <Copy size={10} color="#061018" />
                  <span>Copy</span>
                </button>
              </div>
            </div>

            <pre
              style={{
                margin: 0,
                padding: 8,
                borderRadius: 8,
                backgroundColor: "#06080E",
                border: "1px solid #1E2536",
                color: "#BAE6FD",
                fontSize: 9.5,
                fontFamily: "monospace",
                lineHeight: 1.45,
                maxHeight: 150,
                overflow: "auto",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {activeSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
