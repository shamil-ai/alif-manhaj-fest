import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, TextInput, View } from "react-native";

export interface EditableSliderNumberProps {
  /** Current numeric value. */
  value: number;
  /** Minimum allowed value (inclusive). */
  min: number;
  /** Maximum allowed value (inclusive). */
  max: number;
  /** Step size used to determine decimal precision (integers when step >= 1). */
  step?: number;
  /** Unit suffix displayed next to the value (e.g. "px", "%", "°", "x", "ms"). */
  unit?: string;
  /** Commit callback invoked when a valid value is submitted via Enter/Done or blur. */
  onChange: (next: number) => void;
  /** Show a leading "+" for positive values when min < 0. */
  showPositiveSign?: boolean;
  /** Optional custom formatter for display mode (e.g. `(v) => v.toFixed(1)`). */
  formatValue?: (val: number) => string;
  /** Optional ref attached to the input element for zero-lag DOM text updates during slider drag. */
  labelRef?: React.RefObject<HTMLInputElement | HTMLSpanElement | null>;
  /** Visual variant ("dark" for monochrome black/white UI, "light" for light floating bars). */
  variant?: "dark" | "light";
  /** Disable editing. */
  disabled?: boolean;
  /** Optional accessible label. */
  ariaLabel?: string;
  /** Optional inline style overrides for the outer pill wrapper. */
  style?: React.CSSProperties;
}

/** Derive decimal places from step so integer steps keep integers and decimal steps keep decimals. */
function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0 || step >= 1) return 0;
  const s = step.toString();
  if (s.includes("e-")) {
    const exp = parseInt(s.split("e-")[1] ?? "2", 10);
    return Math.min(4, Math.max(0, exp));
  }
  const dotIdx = s.indexOf(".");
  if (dotIdx === -1) return 0;
  return Math.min(4, s.length - dotIdx - 1);
}

/** Format a numeric value cleanly for display or pre-filling edit mode. */
export function formatNumericValue(value: number, step = 1): string {
  if (!Number.isFinite(value)) return "0";
  const precision = getStepPrecision(step);
  if (precision === 0) {
    return String(Math.round(value));
  }
  const factor = Math.pow(10, precision);
  const rounded = Math.round(value * factor) / factor;
  return rounded.toFixed(precision).replace(/\.?0+$/, "");
}

/** Parse, strip trailing units, clamp to [min, max], and round to step precision. */
export function parseAndClampValue(
  rawDraft: string,
  min: number,
  max: number,
  step: number,
  unit: string
): number | null {
  let s = rawDraft.trim();
  if (!s) return null;

  if (unit) {
    const escapedUnit = unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    s = s.replace(new RegExp(`${escapedUnit}$`, "i"), "").trim();
  }
  s = s.replace(/(px|%|°|deg|ms|rem|em|x)$/i, "").trim();

  if (!s || s === "-" || s === "+" || s === "." || s === "-.") return null;
  const parsed = Number(s);
  if (!Number.isFinite(parsed)) return null;

  const clamped = Math.max(min, Math.min(max, parsed));
  const precision = getStepPrecision(step);
  if (precision === 0) {
    return Math.max(min, Math.min(max, Math.round(clamped)));
  }
  const factor = Math.pow(10, precision);
  const rounded = Math.round(clamped * factor) / factor;
  return Math.max(min, Math.min(max, rounded));
}

/**
 * Single-tap inline numeric pill input for every slider in the editor.
 * Renders a real `<input type="text" inputMode="decimal">` so a single tap on
 * Android/iOS immediately opens the Number Pad instead of triggering browser
 * text-selection menus (`Copy | Select all`).
 */
export function EditableSliderNumber({
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  showPositiveSign = false,
  formatValue,
  labelRef,
  variant = "dark",
  disabled = false,
  ariaLabel,
  style,
}: EditableSliderNumberProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusedRef = useRef(false);
  const settledRef = useRef(false);
  const justFocusedRef = useRef(false);

  const isLight = variant === "light";

  const formattedNumber = formatValue
    ? formatValue(value)
    : formatNumericValue(value, step);
  const signedPrefix =
    showPositiveSign && min < 0 && value > 0 && !formattedNumber.startsWith("+")
      ? "+"
      : "";
  const displayText = `${signedPrefix}${formattedNumber}${unit}`;

  const setCombinedInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (labelRef && "current" in labelRef) {
        (
          labelRef as React.MutableRefObject<HTMLInputElement | HTMLSpanElement | null>
        ).current = node;
      }
    },
    [labelRef]
  );

  const commitEdit = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    focusedRef.current = false;
    justFocusedRef.current = false;
    const raw = inputRef.current?.value ?? draft;
    const next = parseAndClampValue(raw, min, max, step, unit);
    setFocused(false);
    if (next !== null) {
      onChange(next);
    } else if (inputRef.current) {
      inputRef.current.value = displayText;
    }
  }, [draft, min, max, step, unit, onChange, displayText]);

  const cancelEdit = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    focusedRef.current = false;
    justFocusedRef.current = false;
    setFocused(false);
    if (inputRef.current) {
      inputRef.current.value = displayText;
    }
  }, [displayText]);

  useEffect(() => {
    if (disabled && focusedRef.current) {
      cancelEdit();
    }
  }, [disabled, cancelEdit]);

  if (Platform.OS !== "web") {
    return (
      <View className="min-w-[66px] h-[30px] flex-row items-center justify-end rounded-md border border-white/25 bg-[#141414] px-2">
        <TextInput
          value={focused ? draft : displayText}
          editable={!disabled}
          selectTextOnFocus
          keyboardType="numeric"
          inputMode="decimal"
          returnKeyType="done"
          onFocus={() => {
            if (disabled) return;
            focusedRef.current = true;
            settledRef.current = false;
            setDraft(formattedNumber);
            setFocused(true);
          }}
          onChangeText={(txt) => {
            if (focusedRef.current) setDraft(txt);
          }}
          onSubmitEditing={commitEdit}
          onBlur={() => {
            if (focusedRef.current) commitEdit();
          }}
          accessibilityLabel={ariaLabel ?? "Edit numeric value"}
          className="min-w-[44px] p-0 text-right text-xs font-semibold text-white"
        />
      </View>
    );
  }

  const activeText = focused ? draft : displayText;
  const charWidth = Math.max(5, Math.min(10, activeText.length + 1.5));

  return (
    <span
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "flex-end",
        flexShrink: 0,
        verticalAlign: "middle",
        touchAction: "manipulation",
        ...style,
      }}
    >
      <input
        ref={setCombinedInputRef}
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        readOnly={disabled}
        disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel ?? "Edit numeric value"}
        value={activeText}
        onFocus={(e) => {
          if (disabled) return;
          focusedRef.current = true;
          settledRef.current = false;
          justFocusedRef.current = true;
          const raw = formattedNumber;
          const el = e.currentTarget;
          el.value = raw;
          setDraft(raw);
          setFocused(true);
          try {
            el.setSelectionRange(0, raw.length);
          } catch {
            try {
              el.select();
            } catch {
              // ignore
            }
          }
          if (typeof requestAnimationFrame !== "undefined") {
            requestAnimationFrame(() => {
              if (
                focusedRef.current &&
                typeof document !== "undefined" &&
                document.activeElement === el &&
                el.value === raw
              ) {
                try {
                  el.setSelectionRange(0, raw.length);
                } catch {
                  // ignore
                }
              }
            });
          }
        }}
        onMouseUp={(e) => {
          if (justFocusedRef.current) {
            justFocusedRef.current = false;
            e.preventDefault();
          }
        }}
        onChange={(e) => {
          if (!focusedRef.current) return;
          setDraft(e.target.value);
        }}
        onBlur={() => {
          if (focusedRef.current) {
            commitEdit();
          }
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          e.nativeEvent?.stopPropagation?.();
          if (e.key === "Enter") {
            e.preventDefault();
            commitEdit();
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelEdit();
            e.currentTarget.blur();
          }
        }}
        style={{
          minWidth: 66,
          width: `${charWidth}ch`,
          maxWidth: 100,
          height: 30,
          padding: "0 8px",
          margin: 0,
          borderRadius: 6,
          boxSizing: "border-box",
          backgroundColor: isLight ? "#FFFFFF" : "#141414",
          border: focused
            ? isLight
              ? "1px solid #0F172A"
              : "1px solid #FFFFFF"
            : isLight
            ? "1px solid rgba(15, 23, 42, 0.25)"
            : "1px solid rgba(255, 255, 255, 0.25)",
          color: isLight ? "#0F172A" : "#FFFFFF",
          fontSize: 12,
          fontWeight: 600,
          fontVariantNumeric: "tabular-nums",
          textAlign: "right",
          lineHeight: "28px",
          outline: "none",
          touchAction: "manipulation",
          cursor: disabled ? "default" : "text",
        }}
      />
    </span>
  );
}
