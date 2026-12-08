/**
 * Lightweight Vite web shim for `@react-native/assets-registry/registry`.
 * Prevents Flow syntax parse errors in Vite/Rolldown when `react-native-svg`
 * or `expo-asset` imports `getAssetByID` / `registerAsset`.
 */
const assets: Array<Record<string, unknown>> = [];

export function registerAsset(asset: Record<string, unknown>): number {
  return assets.push(asset);
}

export function getAssetByID(assetId: number): Record<string, unknown> | undefined {
  return assets[assetId - 1];
}

export default { registerAsset, getAssetByID };
