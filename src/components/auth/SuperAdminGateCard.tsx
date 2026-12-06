import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, LogIn, LogOut, Shield } from "@/components/ui/Icons";
import { DevSuperAdminButton } from "@/components/auth/DevSuperAdminButton";
import {
  isLocalDevHost,
  isStageOpsRole,
  useAuthStore,
} from "@/stores/useAuthStore";

export function SuperAdminGateCard() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  const isInactive = Boolean(profile && profile.is_active === false);
  const hasAdminPortal = Boolean(
    profile && !isInactive && isStageOpsRole(profile.role_key)
  );

  return (
    <View className="flex-1 items-center justify-center bg-[#FFFDF7] p-6">
      <View className="fest-glass-section w-full max-w-md rounded-[30px] p-7 items-center shadow-xl gap-4">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#E6007E]/12">
          <Shield size={28} color="#E6007E" />
        </View>

        <View className="items-center gap-1.5">
          <Text className="text-lg font-black text-[#0F172A] text-center">
            {isInactive ? "Account Disabled" : "Super Admin Access Required"}
          </Text>
          <Text className="text-xs text-slate-600 text-center leading-5">
            {isInactive && profile
              ? `Your account (${profile.full_name}) is currently inactive. Ask a Super Admin to reactivate it or switch accounts.`
              : profile
              ? `Signed in as ${profile.full_name} (role: ${profile.role_key}). The Visual Site Editor requires role_key = 'super_admin'.`
              : "The Visual Site Editor is restricted exclusively to Super Admin accounts (role_key = 'super_admin')."}
          </Text>
        </View>

        <View className="flex-row flex-wrap justify-center gap-2.5">
          {hasAdminPortal && (
            <Pressable
              onPress={() => router.replace("/admin" as never)}
              className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl bg-[#0038FF] px-4"
            >
              <ArrowLeft size={14} color="#FFFFFF" />
              <Text className="text-xs font-extrabold text-white">
                Back to Admin
              </Text>
            </Pressable>
          )}

          {!profile ? (
            <Pressable
              onPress={() =>
                router.replace("/login?redirect=%2Feditor" as never)
              }
              className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl bg-[#0038FF] px-4"
            >
              <LogIn size={14} color="#FFFFFF" />
              <Text className="text-xs font-extrabold text-white">
                Sign In as Super Admin
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={async () => {
                await signOut();
                router.replace("/login?redirect=%2Feditor" as never);
              }}
              className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl border border-[#E6007E]/30 bg-[#E6007E]/10 px-4"
            >
              <LogOut size={14} color="#E6007E" />
              <Text className="text-xs font-extrabold text-[#E6007E]">
                Switch Account
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={() => router.replace("/" as never)}
            className="min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4"
          >
            <Text className="text-xs font-bold text-[#334155]">
              Back to Home
            </Text>
          </Pressable>
        </View>

        {isLocalDevHost() && (
          <View className="w-full pt-3 border-t border-slate-200/80">
            <DevSuperAdminButton />
          </View>
        )}
      </View>
    </View>
  );
}
