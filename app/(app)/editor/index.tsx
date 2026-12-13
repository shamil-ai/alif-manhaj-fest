import React, { Suspense, lazy, useEffect } from "react";
import { Platform, Pressable, Text, View, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import { LazyFallback } from "@/components/ui/LazyFallback";
import {
  isAdminRole,
  isLocalDevHost,
  isSuperAdminRole,
  useAuthStore,
} from "@/stores/useAuthStore";

const EditorView = lazy(() => import("@/components/editor/EditorView"));

const fullHeightDarkStyle: ViewStyle | undefined =
  Platform.OS === "web"
    ? ({
        minHeight: "100dvh",
        width: "100%",
        backgroundColor: "#090d16",
      } as unknown as ViewStyle)
    : undefined;

export default function SiteEditorPage() {
  const router = useRouter();
  const initializeAuth = useAuthStore((s) => s.initialize);
  const enterDevSuperAdmin = useAuthStore((s) => s.enterDevSuperAdmin);
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const isSuperAdmin = isSuperAdminRole(profile?.role_key);
  const canLocalDev = Platform.OS === "web" && isLocalDevHost();

  useEffect(() => {
    initializeAuth().catch(() => {});
  }, [initializeAuth]);

  if (!initialized) {
    return (
      <View
        className="flex-1 bg-[#090d16]"
        style={fullHeightDarkStyle}
      >
        <LazyFallback label="Verifying Super Admin permissions..." />
      </View>
    );
  }

  if (!profile) {
    return (
      <View
        className="flex-1 items-center justify-center bg-[#090d16] p-6 gap-4"
        style={fullHeightDarkStyle}
      >
        <Text className="text-lg font-black text-white text-center">
          Super Admin Sign In Required
        </Text>
        <Text className="text-xs text-[#94A3B8] text-center max-w-sm">
          Sign in with a Super Admin account to open the Visual Site Editor.
        </Text>
        <View className="flex-row flex-wrap items-center justify-center gap-2.5">
          {canLocalDev && (
            <Pressable
              onPress={() => {
                enterDevSuperAdmin();
              }}
              className="min-h-[44px] items-center justify-center rounded-xl bg-[#38BDF8] px-5"
            >
              <Text className="text-xs font-extrabold text-[#090d16]">
                Dev Super Admin (Localhost)
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              if (Platform.OS === "web" && typeof window !== "undefined") {
                window.location.href = "/login?redirect=%2Feditor";
              } else {
                router.push("/login" as never);
              }
            }}
            className="min-h-[44px] items-center justify-center rounded-xl bg-white px-5"
          >
            <Text className="text-xs font-extrabold text-black">Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (Platform.OS === "web" && typeof window !== "undefined") {
                window.location.href = "/index.html";
              } else {
                router.replace("/" as never);
              }
            }}
            className="min-h-[44px] items-center justify-center rounded-xl border border-[#334155] bg-[#111827] px-4"
          >
            <Text className="text-xs font-bold text-white">Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!isSuperAdmin) {
    const canAdmin = isAdminRole(profile.role_key);
    return (
      <View
        className="flex-1 items-center justify-center bg-[#090d16] p-6 gap-4"
        style={fullHeightDarkStyle}
      >
        <Text className="text-lg font-black text-white text-center">
          Super Admin Access Required
        </Text>
        <Text className="text-xs text-[#94A3B8] text-center max-w-sm">
          The Visual Site Editor is restricted exclusively to Super Admin accounts.
        </Text>
        <View className="flex-row flex-wrap items-center justify-center gap-2.5">
          {canLocalDev && (
            <Pressable
              onPress={() => {
                enterDevSuperAdmin();
              }}
              className="min-h-[44px] items-center justify-center rounded-xl bg-[#38BDF8] px-5"
            >
              <Text className="text-xs font-extrabold text-[#090d16]">
                Dev Super Admin (Localhost)
              </Text>
            </Pressable>
          )}
          {canAdmin && (
            <Pressable
              onPress={() => router.replace("/admin" as never)}
              className="min-h-[44px] items-center justify-center rounded-xl bg-white px-5"
            >
              <Text className="text-xs font-extrabold text-black">Open Admin</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              if (Platform.OS === "web" && typeof window !== "undefined") {
                window.location.href = "/index.html";
              } else {
                router.replace("/" as never);
              }
            }}
            className="min-h-[44px] items-center justify-center rounded-xl border border-[#334155] bg-[#111827] px-4"
          >
            <Text className="text-xs font-bold text-white">Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#090d16]" style={fullHeightDarkStyle}>
      <Suspense fallback={<LazyFallback label="Loading page editor..." />}>
        <EditorView />
      </Suspense>
    </View>
  );
}
