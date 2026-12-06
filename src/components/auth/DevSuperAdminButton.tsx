import React from "react";
import { Pressable, Text, View } from "react-native";
import { ShieldCheck } from "@/components/ui/Icons";
import { isLocalDevHost, useAuthStore } from "@/stores/useAuthStore";

interface DevSuperAdminButtonProps {
  onEntered?: () => void;
  label?: string;
  compact?: boolean;
}

/**
 * Strictly localhost/127.0.0.1-only quick-enter button for local testing.
 * Returns null in all production environments and native builds.
 */
export function DevSuperAdminButton({
  onEntered,
  label = "Dev Super Admin (Localhost Only)",
  compact = false,
}: DevSuperAdminButtonProps) {
  const enterDevSuperAdmin = useAuthStore((s) => s.enterDevSuperAdmin);

  if (!isLocalDevHost()) return null;

  const handlePress = () => {
    const ok = enterDevSuperAdmin();
    if (ok) onEntered?.();
  };

  if (compact) {
    return (
      <Pressable
        onPress={handlePress}
        className="flex-row items-center gap-1.5 rounded-xl border border-amber-400/70 bg-amber-50 px-3 py-1.5 active:opacity-80"
      >
        <ShieldCheck size={13} color="#B45309" />
        <Text className="text-[11px] font-extrabold text-amber-800">
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View className="w-full gap-1.5">
      <Pressable
        onPress={handlePress}
        className="flex-row items-center justify-center gap-2 rounded-2xl border border-amber-400/80 bg-amber-50 py-2.5 px-4 active:opacity-80"
      >
        <ShieldCheck size={15} color="#B45309" />
        <Text className="text-xs font-extrabold text-amber-900">{label}</Text>
      </Pressable>
      <Text className="text-[10px] font-semibold text-amber-700/90 text-center">
        Local dev bypass (localhost / 127.0.0.1 only) — disabled in production.
      </Text>
    </View>
  );
}
