import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import {
  EditableSliderNumber,
  formatNumericValue,
} from "@/components/editor/EditableSliderNumber";
import type { EditorIconComponent } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";

export function DrawerSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
      {children}
    </Text>
  );
}

export function TouchSlider({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  unit = "",
  accentColor = "#FFFFFF",
  gradientTrack,
  onChange,
  onChangeEnd,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  accentColor?: string;
  gradientTrack?: string;
  onChange: (next: number) => void;
  onChangeEnd?: (finalValue: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const valLabelRef = useRef<HTMLInputElement | HTMLSpanElement | null>(null);
  const draggingRef = useRef(false);
  const startedTxRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const latestValRef = useRef<number>(value);
  const onChangeRef = useRef(onChange);
  const onChangeEndRef = useRef(onChangeEnd);
  onChangeRef.current = onChange;
  onChangeEndRef.current = onChangeEnd;

  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!draggingRef.current) {
      latestValRef.current = value;
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame !== "undefined") {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (draggingRef.current) {
        draggingRef.current = false;
        useEditorStore.getState().setSliderDragging(false);
      }
      if (startedTxRef.current) {
        startedTxRef.current = false;
        useEditorStore.getState().endTransaction();
      }
    };
  }, []);

  const fallbackDefault =
    defaultValue !== undefined
      ? defaultValue
      : min < 0 && max > 0
      ? 0
      : min;

  const snapClamp = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    const rounded = Math.round(stepped * 100) / 100;
    return Math.max(min, Math.min(max, rounded));
  };

  const computeFromClientX = (clientX: number): number | null => {
    const el = trackRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const rawVal = min + ratio * (max - min);
    return snapClamp(rawVal);
  };

  const applyDomVisuals = (val: number) => {
    const totalSpan = Math.max(1e-5, max - min);
    const vPct = Math.max(0, Math.min(100, ((val - min) / totalSpan) * 100));
    const dPct = Math.max(0, Math.min(100, ((fallbackDefault - min) / totalSpan) * 100));
    const fLeft = min < 0 && max > 0 ? Math.min(vPct, dPct) : 0;
    const fWidth = min < 0 && max > 0 ? Math.abs(vPct - dPct) : vPct;
    if (fillRef.current) {
      fillRef.current.style.left = `${fLeft}%`;
      fillRef.current.style.width = `${fWidth}%`;
    }
    if (thumbRef.current) {
      thumbRef.current.style.left = `${vPct}%`;
    }
    if (valLabelRef.current) {
      const txt = formatNumericValue(val, step);
      const display = `${min < 0 && val > 0 ? `+${txt}` : txt}${unit}`;
      if (valLabelRef.current instanceof HTMLInputElement) {
        valLabelRef.current.value = display;
      } else {
        valLabelRef.current.textContent = display;
      }
    }
  };

  const schedulePreview = (next: number) => {
    latestValRef.current = next;
    applyDomVisuals(next);
    if (typeof requestAnimationFrame === "undefined") {
      onChangeRef.current(next);
      return;
    }
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        onChangeRef.current(latestValRef.current);
      });
    }
  };

  const flushAndCommit = (finalVal: number, directCommit = false) => {
    if (rafRef.current !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    latestValRef.current = finalVal;
    applyDomVisuals(finalVal);
    if (directCommit && onChangeEndRef.current) {
      onChangeEndRef.current(finalVal);
      return;
    }
    onChangeRef.current(finalVal);
    onChangeEndRef.current?.(finalVal);
  };

  const activeValue = dragging ? latestValRef.current : value;
  const span = Math.max(1e-5, max - min);
  const valPct = Math.max(0, Math.min(100, ((activeValue - min) / span) * 100));
  const defPct = Math.max(
    0,
    Math.min(100, ((fallbackDefault - min) / span) * 100)
  );
  const fillLeft = min < 0 && max > 0 ? Math.min(valPct, defPct) : 0;
  const fillWidth =
    min < 0 && max > 0 ? Math.abs(valPct - defPct) : valPct;

  const isModified = Math.abs(activeValue - fallbackDefault) > step * 0.25;

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-2">
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            flushAndCommit(fallbackDefault, true);
          }}
          accessibilityLabel={`Reset ${label}`}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 8 }}
          className="flex-1 min-w-0 flex-row items-center gap-1.5 py-0.5"
        >
          <Text
            numberOfLines={1}
            className={`text-[11px] font-bold shrink ${
              isModified ? "text-[#FFFFFF]" : "text-[#A1A1AA]"
            }`}
          >
            {label}
          </Text>
          {isModified && (
            <Text className="text-[9px] font-extrabold uppercase text-[#FFFFFF] shrink-0">
              Reset
            </Text>
          )}
        </Pressable>
        <EditableSliderNumber
          value={activeValue}
          min={min}
          max={max}
          step={step}
          unit={unit}
          showPositiveSign
          labelRef={Platform.OS === "web" ? valLabelRef : undefined}
          ariaLabel={`${label} value`}
          onChange={(next) => flushAndCommit(next, true)}
        />
      </View>

      {Platform.OS === "web" ? (
        <div
          ref={trackRef}
          role="slider"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={activeValue}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            draggingRef.current = true;
            setDragging(true);
            useEditorStore.getState().setSliderDragging(true);
            if (!useEditorStore.getState().transaction) {
              useEditorStore.getState().beginTransaction(label);
              startedTxRef.current = true;
            }
            try {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } catch {
              // ignore pointer capture issues
            }
            const next = computeFromClientX(e.clientX);
            if (next !== null) {
              schedulePreview(next);
            }
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            e.stopPropagation();
            const next = computeFromClientX(e.clientX);
            if (next !== null) {
              schedulePreview(next);
            }
          }}
          onPointerUp={(e) => {
            if (!draggingRef.current) return;
            e.stopPropagation();
            draggingRef.current = false;
            try {
              if ((e.currentTarget as HTMLElement).hasPointerCapture?.(e.pointerId)) {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
            const next = computeFromClientX(e.clientX) ?? latestValRef.current;
            flushAndCommit(next);
            if (startedTxRef.current) {
              startedTxRef.current = false;
              useEditorStore.getState().endTransaction();
            }
            setDragging(false);
            useEditorStore.getState().setSliderDragging(false);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            if (draggingRef.current) {
              draggingRef.current = false;
              flushAndCommit(latestValRef.current);
              if (startedTxRef.current) {
                startedTxRef.current = false;
                useEditorStore.getState().endTransaction();
              }
              setDragging(false);
              useEditorStore.getState().setSliderDragging(false);
            }
          }}
          style={{
            position: "relative",
            height: 36,
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
            touchAction: "none",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: 6,
              borderRadius: 999,
              background: gradientTrack ?? "#0A0A0A",
              border: "1px solid #262626",
              overflow: "hidden",
            }}
          >
            {!gradientTrack && (
              <div
                ref={fillRef}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${fillLeft}%`,
                  width: `${fillWidth}%`,
                  backgroundColor: "#FFFFFF",
                  borderRadius: 999,
                }}
              />
            )}
          </div>
          <div
            ref={thumbRef}
            style={{
              position: "absolute",
              left: `${valPct}%`,
              transform: `translateX(-50%) scale(${dragging ? 1.18 : 1})`,
              width: 20,
              height: 20,
              borderRadius: 999,
              backgroundColor: "#FFFFFF",
              border: "2.5px solid #000000",
              boxShadow: dragging
                ? "0 0 0 5px rgba(255,255,255,0.22), 0 2px 8px rgba(0,0,0,0.65)"
                : "0 2px 6px rgba(0,0,0,0.55)",
              transition: dragging ? "none" : "transform 120ms ease",
              pointerEvents: "none",
            }}
          />
        </div>
      ) : (
        <View className="flex-row items-center gap-2 py-2">
          <Pressable
            onPress={() => {
              const next = snapClamp(value - step);
              onChange(next);
              onChangeEnd?.(next);
            }}
            className="min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[#0F1115] border border-[#262B36]"
          >
            <Text className="text-xs font-black text-[#E6E9EF]">-</Text>
          </Pressable>
          <View className="flex-1 h-2 rounded-full bg-[#262B36]" />
          <Pressable
            onPress={() => {
              const next = snapClamp(value + step);
              onChange(next);
              onChangeEnd?.(next);
            }}
            className="min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[#0F1115] border border-[#262B36]"
          >
            <Text className="text-xs font-black text-[#E6E9EF]">+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export function DrawerStepper({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  defaultValue,
  onChange,
  onChangeEnd,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number;
  onChange: (next: number) => void;
  onChangeEnd?: (finalValue: number) => void;
}) {
  return (
    <TouchSlider
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      unit={unit}
      defaultValue={defaultValue}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
    />
  );
}

export function DrawerPillButton({
  label,
  active,
  onPress,
  danger,
  icon: Icon,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  danger?: boolean;
  icon?: EditorIconComponent;
}) {
  const iconColor = active && !danger ? "#000000" : "#FFFFFF";
  return (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        onPress();
      }}
      className={`min-h-[40px] px-3 rounded-xl border flex-row items-center justify-center gap-1.5 ${
        danger
          ? "border-[#FFFFFF]/45 bg-[#141414]"
          : active
          ? "border-[#FFFFFF] bg-[#FFFFFF]"
          : "border-[#262626] bg-[#121212]"
      }`}
    >
      {Icon && <Icon size={14} color={iconColor} />}
      <Text
        className={`text-xs font-bold ${
          danger
            ? "text-[#FFFFFF]"
            : active
            ? "text-[#000000]"
            : "text-[#FFFFFF]"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
