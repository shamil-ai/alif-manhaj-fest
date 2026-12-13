import React, { Suspense, lazy } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LazyFallback } from "@/components/ui/LazyFallback";
import { isAdminRole, isSuperAdminRole, useAuthStore } from "@/stores/useAuthStore";

const EditorView = lazy(() => import("@/components/editor/EditorView"));

export default function SiteEditorPage() {
  const router = useRouter();
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const isSuperAdmin = isSuperAdminRole(profile?.role_key);

  if (!initialized) {
    return <LazyFallback label="Verifying Super Admin permissions..." />;
  }

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-[#000000] p-6 gap-4">
        <Text className="text-lg font-black text-white">
          Super Admin Sign In Required
        </Text>
        <Text className="text-xs text-[#A1A1AA] text-center max-w-sm">
          Sign in with a Super Admin account to open the Visual Site Editor.
        </Text>
        <View className="flex-row gap-2.5">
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
            className="min-h-[44px] items-center justify-center rounded-xl border border-[#333333] bg-[#121212] px-4"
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
      <View className="flex-1 items-center justify-center bg-[#000000] p-6 gap-4">
        <Text className="text-lg font-black text-white">
          Super Admin Access Required
        </Text>
        <Text className="text-xs text-[#A1A1AA] text-center max-w-sm">
          The Visual Site Editor is restricted exclusively to Super Admin accounts.
        </Text>
        <View className="flex-row gap-2.5">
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
            className="min-h-[44px] items-center justify-center rounded-xl border border-[#333333] bg-[#121212] px-4"
          >
            <Text className="text-xs font-bold text-white">Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Suspense fallback={<LazyFallback label="Loading page editor..." />}>
      <EditorView />
    </Suspense>
  );
}
