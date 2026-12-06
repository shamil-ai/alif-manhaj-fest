import { Router } from "expo-router";

declare global {
  interface Window {
    __consoTransition?: {
      go: (href: string, label?: string, onNavigate?: () => void) => void;
      playTransition: (label?: string, onCovered?: () => void) => void;
    };
    __festCurtain?: {
      playTransition: (label?: string, onCovered?: () => void) => void;
    };
  }
}

/**
 * Navigates between Expo Router SPA routes with Consolium's 5-band SVG curtain sweep
 * when running on web, falling back cleanly to standard Expo Router navigation.
 */
export function navigateWithCurtain(
  router: Router,
  href: string,
  label: string
): void {
  if (typeof window !== "undefined") {
    if (
      window.__consoTransition &&
      typeof window.__consoTransition.go === "function"
    ) {
      window.__consoTransition.go(href, label, () => {
        router.push(href as never);
      });
      return;
    }
    if (
      window.__festCurtain &&
      typeof window.__festCurtain.playTransition === "function"
    ) {
      window.__festCurtain.playTransition(label, () => {
        router.push(href as never);
      });
      return;
    }
  }
  router.push(href as never);
}
