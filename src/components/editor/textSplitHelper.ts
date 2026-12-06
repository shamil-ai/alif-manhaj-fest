import { measureTextAutoHeight } from "@/components/editor/InlineTextEditor";
import { makeEditorId } from "@/components/editor/useEditorStore";
import type { SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";

export type TextSplitMode = "lines" | "words";

export function canSplitTextElement(
  el: SiteElement | null | undefined,
  mode?: TextSplitMode
): boolean {
  if (!el || el.kind !== "text") return false;
  const raw = typeof el.props.text === "string" ? el.props.text : "";
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (mode === "lines") return lines.length > 1;
  const words = raw
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (mode === "words") return words.length > 1;
  return lines.length > 1 || words.length > 1;
}

/**
 * Ungroups/splits a multi-line or multi-word text block into individually
 * selectable, movable SiteElement layers while preserving font styles.
 */
export function splitTextElement(
  el: SiteElement,
  mode: TextSplitMode,
  startingZ: number,
  artboardWidth: number
): SiteElement[] {
  if (el.kind !== "text") return [el];
  const raw = typeof el.props.text === "string" ? el.props.text : "";
  const fontSize = Number(el.props.fontSize) || 18;
  const lineHeight = Number(el.props.lineHeight) || 1.3;
  const fontFamily = String(el.props.fontFamily || "outfit");

  if (mode === "lines") {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (lines.length <= 1) return [el];

    let cursorY = el.y;
    const gap = Math.max(4, Math.round(fontSize * 0.25));

    return lines.map((line, index) => {
      const nextProps = sanitizeElementProps("text", {
        ...el.props,
        text: line.trim(),
      });
      const h = Math.max(
        24,
        measureTextAutoHeight(nextProps, el.w)
      );
      const child: SiteElement = {
        ...el,
        id: makeEditorId("el"),
        name: line.trim().slice(0, 28) || `${el.name} Line ${index + 1}`,
        x: el.x,
        y: Math.round(cursorY),
        w: el.w,
        h,
        z: startingZ + index,
        props: nextProps,
      };
      cursorY += h + gap;
      return child;
    });
  }

  const tokens = raw
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length <= 1) return [el];

  const approxCharW = Math.max(6, fontSize * 0.58);
  const wordGap = Math.max(6, Math.round(fontSize * 0.35));
  const rowGap = Math.max(4, Math.round(fontSize * lineHeight - fontSize + 6));
  const maxRight = Math.min(artboardWidth - 8, el.x + Math.max(el.w, 120));

  let cursorX = el.x;
  let cursorY = el.y;
  const singleRowH = Math.max(24, Math.round(fontSize * lineHeight + 10));

  return tokens.map((word, index) => {
    const estW = Math.max(
      28,
      Math.min(el.w, Math.round(word.length * approxCharW + 14))
    );
    if (cursorX > el.x && cursorX + estW > maxRight) {
      cursorX = el.x;
      cursorY += singleRowH + rowGap;
    }

    const child: SiteElement = {
      ...el,
      id: makeEditorId("el"),
      name: word.slice(0, 28),
      x: Math.round(cursorX),
      y: Math.round(cursorY),
      w: estW,
      h: singleRowH,
      z: startingZ + index,
      props: sanitizeElementProps("text", {
        ...el.props,
        text: word,
      }),
    };
    cursorX += estW + wordGap;
    return child;
  });
}
