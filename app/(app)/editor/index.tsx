import React, { Suspense, lazy, useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LazyFallback } from "@/components/ui/LazyFallback";
import { isAdminRole, isSuperAdminRole, useAuthStore } from "@/stores/useAuthStore";

const EditorView = lazy(() => import("@/components/editor/EditorView"));

export default function SiteEditorPage() {
  const router = useRouter();
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const isSuperAdmin = isSuperAdminRole(profile?.role_key);

  useEffect(() => {
    if (!initialized || isSuperAdmin) return;
    const fallbackRoute = isAdminRole(profile?.role_key) ? "/admin" : "/";
    router.replace(fallbackRoute as never);
  }, [initialized, isSuperAdmin, profile?.role_key, router]);

  if (!initialized) {
    return <LazyFallback label="Verifying Super Admin permissions..." />;
  }

  if (!isSuperAdmin) {
    return (
      <View className="flex-1 items-center justify-center bg-[#FFFDF7] p-6 gap-3">
        <Text className="text-lg font-black text-[#0F172A]">
          Super Admin Access Required
        </Text>
        <Text className="text-xs text-slate-600 text-center max-w-sm">
          The Visual Site Editor is restricted exclusively to Super Admin accounts.
        </Text>
        <Pressable
          onPress={() => router.replace("/" as never)}
          className="min-h-[44px] items-center justify-center rounded-xl bg-[#0038FF] px-5"
        >
          <Text className="text-xs font-extrabold text-white">Back to Home</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Suspense fallback={<LazyFallback label="Loading page editor..." />}>
      <EditorView />
    </Suspense>
  );
}
