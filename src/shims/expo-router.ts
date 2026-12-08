/**
 * Lightweight Vite web shim for `expo-router` used by EditorView.
 * Maps app routes to static HTML pages in `public/` or the `/editor` route.
 */
function normalizeTargetRoute(target: unknown): string {
  const raw = typeof target === "string" ? target.trim() : "/";
  if (!raw || raw === "/") return "/index.html";
  if (raw === "/admin") return "/admin.html";
  if (raw === "/login") return "/login.html";
  if (raw === "/results") return "/results.html";
  if (raw === "/programs") return "/programs.html";
  if (raw === "/schedule") return "/schedule.html";
  if (raw === "/gallery") return "/gallery.html";
  if (raw === "/downloads") return "/downloads.html";
  if (raw === "/leaderboard") return "/leaderboard.html";
  if (raw === "/candidate-search") return "/candidate-search.html";
  if (raw === "/judge") return "/judge.html";
  if (raw === "/team") return "/team.html";
  if (raw === "/candidate") return "/candidate.html";
  return raw;
}

export type Router = {
  replace: (path: unknown) => void;
  push: (path: unknown) => void;
  back: () => void;
};

export function useRouter(): Router {
  return {
    replace: (path: unknown) => {
      if (typeof window !== "undefined") {
        window.location.replace(normalizeTargetRoute(path));
      }
    },
    push: (path: unknown) => {
      if (typeof window !== "undefined") {
        window.location.assign(normalizeTargetRoute(path));
      }
    },
    back: () => {
      if (typeof window !== "undefined") {
        window.history.back();
      }
    },
  };
}

export function usePathname(): string {
  if (typeof window === "undefined") return "/editor";
  return window.location.pathname || "/editor";
}

export function useSegments(): string[] {
  const pathname = usePathname().replace(/^\/+|\/+$/g, "");
  return pathname ? pathname.split("/") : [];
}

export function useLocalSearchParams<
  T extends Record<string, string | string[]> = Record<string, string>
>(): T {
  if (typeof window === "undefined") return {} as T;
  const params: Record<string, string> = {};
  const sp = new URLSearchParams(window.location.search);
  sp.forEach((value, key) => {
    params[key] = value;
  });
  return params as T;
}

export const useGlobalSearchParams = useLocalSearchParams;
