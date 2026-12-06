export interface BuiltinAssetEntry {
  id: string;
  label: string;
  url: string;
  width: number;
  height: number;
}

export const BUILTIN_ASSETS: readonly BuiltinAssetEntry[] = [
  {
    id: "alif-botanical-bg",
    label: "Alif Botanical Landscape (alif-botanical-bg.webp)",
    url: "/images/alif-botanical-bg.webp",
    width: 1080,
    height: 2520,
  },
] as const;

const BUILTIN_MAP = new Map<string, BuiltinAssetEntry>(
  BUILTIN_ASSETS.map((a) => [a.id, a])
);

export function isBuiltinAssetId(id: unknown): id is string {
  return typeof id === "string" && BUILTIN_MAP.has(id);
}

export function getBuiltinAsset(id: unknown): BuiltinAssetEntry | undefined {
  if (typeof id !== "string") return undefined;
  return BUILTIN_MAP.get(id);
}
