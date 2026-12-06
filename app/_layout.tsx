import "../global.css";
import React, { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/useAuthStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 120_000,
      gcTime: 600_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function RootLayout() {
  const initializeAuth = useAuthStore((s) => s.initialize);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    if (typeof document !== "undefined") {
      document.documentElement.removeAttribute("data-fest-loading");
      document.documentElement.removeAttribute("data-private-loading");
    }
    const rafId =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame(() => {
            initializeAuth().catch(() => {});
          })
        : null;
    if (rafId === null) {
      initializeAuth().catch(() => {});
    }
    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
    };
  }, [initializeAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
