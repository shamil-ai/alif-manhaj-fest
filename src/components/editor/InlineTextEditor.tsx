import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { resolveFontEntry } from "@/lib/siteEditor/fonts";
import type { SiteElement } from "@/lib/siteEditor/types";

export function measureTextAutoHeight(
  props: Record<string, unknown>,
  width: number
): number {
  if (Platform.OS !== "web" || typeof document === "undefined") return 48;
  const fontEntry = resolveFontEntry(props.fontFamily);
  const fontSize = Number(props.fontSize ?? 18);
  const lineHeight = Number(props.lineHeight ?? 1.3);
  const letterSpacing = Number(props.letterSpacing ?? 0);

  const probe = document.createElement("div");
  probe.style.position = "fixed";
  probe.style.left = "-99999px";
  probe.style.top = "-99999px";
  probe.style.width = `${Math.max(24, width)}px`;
  probe.style.fontFamily = fontEntry.cssFamily;
  probe.style.fontSize = `${fontSize}px`;
  probe.style.fontWeight = String(props.fontWeight ?? "700");
  probe.style.fontStyle = props.italic ? "italic" : "normal";
  probe.style.textTransform = props.uppercase ? "uppercase" : "none";
  probe.style.lineHeight = `${lineHeight * fontSize}px`;
  probe.style.letterSpacing = `${letterSpacing}px`;
  probe.style.whiteSpace = "pre-wrap";
  probe.style.wordBreak = "break-word";
  probe.setAttribute("dir", "auto");
  probe.textContent = String(props.text ?? "") || " ";
  document.body.appendChild(probe);
  const h = Math.max(24, Math.ceil(probe.scrollHeight) + 6);
  document.body.removeChild(probe);
  return h;
}

export function InlineTextEditor({
  element,
  zoom,
  onCommit,
  onCancel,
  onChangeFontSize,
}: {
  element: SiteElement;
  zoom: number;
  onCommit: (nextText: string) => void;
  onCancel: () => void;
  onChangeFontSize: (delta: number) => void;
}) {
  const initialText = String(element.props.text ?? "");
  const [text, setText] = useState(initialText);
  const composingRef = useRef(false);
  const committedRef = useRef(false);
  const pendingCommitRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const fontEntry = resolveFontEntry(element.props.fontFamily);
  const fontSize = Number(element.props.fontSize ?? 18);
  const lineHeight = Number(element.props.lineHeight ?? 1.3);
  const letterSpacing = Number(element.props.letterSpacing ?? 0);

  const liveH = Math.max(
    element.h,
    measureTextAutoHeight({ ...element.props, text }, element.w)
  );

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    if (initialText.trim().toLowerCase() === "tap to edit text") {
      el.select();
    } else {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [initialText]);

  const finishCommit = (forceValue?: string) => {
    if (committedRef.current) return;
    if (composingRef.current && forceValue === undefined) {
      pendingCommitRef.current = true;
      return;
    }
    committedRef.current = true;
    pendingCommitRef.current = false;
    onCommit(forceValue ?? textareaRef.current?.value ?? text);
  };

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: element.x * zoom,
          top: element.y * zoom,
          width: element.w * zoom,
          minHeight: liveH * zoom,
          transform: `rotate(${element.rotation}deg)`,
          transformOrigin: "center center",
          zIndex: 120,
        }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <textarea
          ref={textareaRef}
          dir="auto"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            const val = e.currentTarget.value;
            setText(val);
            if (pendingCommitRef.current && !committedRef.current) {
              finishCommit(val);
            }
          }}
          onBlur={() => finishCommit()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              committedRef.current = true;
              onCancel();
            } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              composingRef.current = false;
              finishCommit(textareaRef.current?.value ?? text);
            }
          }}
          style={{
            width: "100%",
            height: liveH * zoom,
            minHeight: element.h * zoom,
            padding: 2,
            margin: 0,
            border: "2px solid #8B3DFF",
            borderRadius: 6,
            background: "rgba(255,255,255,0.92)",
            outline: "none",
            resize: "none",
            overflow: "hidden",
            fontFamily: fontEntry.cssFamily,
            fontSize: fontSize * zoom,
            fontWeight: String(element.props.fontWeight ?? "700"),
            fontStyle: element.props.italic ? "italic" : "normal",
            textTransform: element.props.uppercase ? "uppercase" : "none",
            color: String(element.props.color ?? "#0F172A"),
            textAlign:
              (element.props.align as "left" | "center" | "right") ?? "left",
            lineHeight: `${lineHeight * fontSize * zoom}px`,
            letterSpacing: letterSpacing * zoom,
          }}
        />
      </div>

      {/* Quick inline bar lifted above soft keyboard via visualViewport --kb */}
      <div
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "fixed",
          left: "50%",
          transform: "translateX(-50%)",
          bottom: "calc(12px + var(--kb, 0px))",
          zIndex: 300,
        }}
      >
        <View className="flex-row items-center gap-1.5 rounded-2xl bg-white border border-slate-200 p-1.5 shadow-2xl">
          <Pressable
            onPress={() => {
              onChangeFontSize(-2);
              textareaRef.current?.focus();
            }}
            accessibilityLabel="Decrease font size"
            className="min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-slate-100"
          >
            <Text className="text-xs font-black text-slate-800">A-</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              onChangeFontSize(2);
              textareaRef.current?.focus();
            }}
            accessibilityLabel="Increase font size"
            className="min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-slate-100"
          >
            <Text className="text-xs font-black text-slate-800">A+</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              committedRef.current = true;
              pendingCommitRef.current = false;
              onCancel();
            }}
            accessibilityLabel="Cancel text edit"
            className="min-h-[42px] px-3 items-center justify-center rounded-xl bg-slate-100"
          >
            <Text className="text-xs font-bold text-slate-700">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              composingRef.current = false;
              finishCommit(textareaRef.current?.value ?? text);
            }}
            accessibilityLabel="Done editing text"
            className="min-h-[42px] px-3.5 items-center justify-center rounded-xl bg-[#8B3DFF]"
          >
            <Text className="text-xs font-extrabold text-white">Done</Text>
          </Pressable>
        </View>
      </div>
    </>
  );
}
