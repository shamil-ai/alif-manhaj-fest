import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { usePathname, useRouter } from "expo-router";
import { ArrowLeft, LogOut, Palette, Shield } from "@/components/ui/Icons";
import { DevSuperAdminButton } from "@/components/auth/DevSuperAdminButton";
import {
  isAdminRole,
  isLocalDevHost,
  isStageOpsRole,
  isSuperAdminRole,
  routeForRole,
  useAuthStore,
} from "@/stores/useAuthStore";
import { RoleKey } from "@/types/database";

interface PortalShellProps {
  title: string;
  allowedRoles?: RoleKey[];
  allowAnonymous?: boolean;
  children: React.ReactNode;
}

const PORTAL_BACKDROP_STYLE: ViewStyle | undefined =
  Platform.OS === "web"
    ? ({
        backgroundImage:
          "radial-gradient(circle at 12% 8%, rgba(0, 56, 255, 0.08) 0%, transparent 40%), radial-gradient(circle at 88% 14%, rgba(255, 209, 0, 0.14) 0%, transparent 42%), radial-gradient(circle at 50% 90%, rgba(0, 168, 120, 0.10) 0%, transparent 50%)",
        backgroundColor: "#FFFDF7",
      } as unknown as ViewStyle)
    : { backgroundColor: "#FFFDF7" };

export function PortalShell({
  title,
  allowedRoles,
  allowAnonymous = false,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    profile,
    isDevBypass,
    initialized,
    loading,
    signOut,
    exitDevSuperAdmin,
  } = useAuthStore();

  const loginHref =
    pathname && pathname !== "/login"
      ? `/login?redirect=${encodeURIComponent(pathname)}`
      : "/login";

  if (!initialized || (loading && !profile && !allowAnonymous)) {
    return (
      <View
        className="flex-1 items-center justify-center p-6"
        style={PORTAL_BACKDROP_STYLE}
      >
        <ActivityIndicator size="large" color="#0038FF" />
        <Text className="mt-3 text-sm font-bold text-[#0038FF]">
          Loading portal session...
        </Text>
      </View>
    );
  }

  if (!allowAnonymous && !profile) {
    return (
      <View
        className="flex-1 items-center justify-center p-6"
        style={PORTAL_BACKDROP_STYLE}
      >
        <View className="fest-glass-section w-full max-w-md rounded-[30px] p-7 items-center shadow-xl gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#0038FF]/10">
            <Shield size={30} color="#0038FF" />
          </View>
          <View className="items-center gap-1.5">
            <Text className="text-xl font-black text-[#0F172A]">
              Sign In Required
            </Text>
            <Text className="text-center text-xs text-[#475569] leading-5">
              Please sign in with an authorized account to access {title}.
            </Text>
          </View>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => router.replace(loginHref as never)}
              className="rounded-2xl bg-[#0038FF] px-5 py-2.5 shadow-sm"
            >
              <Text className="text-xs font-extrabold text-white">
                Go to Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.replace("/" as never)}
              className="rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-[#0038FF]">
                Public Site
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

  if (!allowAnonymous && profile && profile.is_active === false) {
    return (
      <View
        className="flex-1 items-center justify-center p-6"
        style={PORTAL_BACKDROP_STYLE}
      >
        <View className="fest-glass-section w-full max-w-md rounded-[30px] p-7 items-center shadow-xl gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#E6007E]/12">
            <Shield size={30} color="#E6007E" />
          </View>
          <View className="items-center gap-1.5">
            <Text className="text-xl font-black text-[#0F172A]">
              Account Disabled
            </Text>
            <Text className="text-center text-xs text-[#475569] leading-5">
              Your account ({profile.full_name} • {profile.role_key}) is
              currently inactive. Contact a Super Admin or sign out to switch
              accounts.
            </Text>
          </View>
          <View className="flex-row gap-3">
            <Pressable
              onPress={async () => {
                await signOut();
                router.replace(loginHref as never);
              }}
              className="rounded-2xl bg-[#E6007E] px-5 py-2.5 shadow-sm"
            >
              <Text className="text-xs font-extrabold text-white">
                Sign Out &amp; Switch
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.replace("/" as never)}
              className="rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-[#0038FF]">
                Public Site
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  if (
    !allowAnonymous &&
    profile &&
    allowedRoles &&
    !allowedRoles.includes(profile.role_key)
  ) {
    const fallbackRoute = routeForRole(profile.role_key);

    return (
      <View
        className="flex-1 items-center justify-center p-6"
        style={PORTAL_BACKDROP_STYLE}
      >
        <View className="fest-glass-section w-full max-w-md rounded-[30px] p-7 items-center shadow-xl gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD100]/25">
            <Shield size={30} color="#FF5500" />
          </View>
          <View className="items-center gap-1.5">
            <Text className="text-xl font-black text-[#0F172A]">
              Access Restricted
            </Text>
            <Text className="text-center text-xs text-[#475569] leading-5">
              Your account role ({profile.role_key}) does not have access to{" "}
              {title}.
            </Text>
          </View>
          <View className="flex-row flex-wrap justify-center gap-2.5">
            <Pressable
              onPress={() => router.replace(fallbackRoute as never)}
              className="rounded-2xl bg-[#0038FF] px-4 py-2.5 shadow-sm"
            >
              <Text className="text-xs font-extrabold text-white">
                Open My Portal
              </Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                await signOut();
                router.replace(loginHref as never);
              }}
              className="rounded-2xl border border-[#E6007E]/30 bg-[#E6007E]/10 px-4 py-2.5"
            >
              <Text className="text-xs font-extrabold text-[#E6007E]">
                Switch Account
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.replace("/" as never)}
              className="rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-[#0038FF]">
                Public Site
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

  return (
    <View className="flex-1" style={PORTAL_BACKDROP_STYLE}>
      <View className="border-b border-[#0038FF]/10 bg-white/88 backdrop-blur-md px-4 py-3 print:hidden">
        <View className="mx-auto w-full max-w-7xl flex-row flex-wrap items-center justify-between gap-3">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.push("/" as never)}
              className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/18 bg-[#F8FAFC] px-3 py-1.5"
            >
              <ArrowLeft size={13} color="#0038FF" />
              <Text className="text-xs font-extrabold text-[#0038FF]">
                Public
              </Text>
            </Pressable>
            <View>
              <Text className="text-sm md:text-base font-black text-[#0F172A]">
                {title}
              </Text>
              {profile && (
                <Text className="text-[11px] font-semibold text-[#00A878]">
                  {profile.full_name} • {profile.role_key.replace("_", " ")}
                </Text>
              )}
            </View>
          </View>

          <View className="flex-row flex-wrap items-center gap-2">
            {isDevBypass && isLocalDevHost() && (
              <Pressable
                onPress={() => {
                  void exitDevSuperAdmin();
                }}
                className="rounded-xl border border-amber-400 bg-amber-50 px-2.5 py-1.5"
              >
                <Text className="text-[11px] font-extrabold text-amber-800">
                  Exit Dev Mode
                </Text>
              </Pressable>
            )}

            {profile && isStageOpsRole(profile.role_key) && (
              <>
                <Pressable
                  onPress={() => router.push("/admin" as never)}
                  className="rounded-xl border border-[#0038FF]/15 bg-[#F8FAFC] px-3 py-1.5"
                >
                  <Text className="text-xs font-bold text-[#0F172A]">Admin</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/judge" as never)}
                  className="rounded-xl border border-[#0038FF]/15 bg-[#F8FAFC] px-3 py-1.5"
                >
                  <Text className="text-xs font-bold text-[#0F172A]">Judge</Text>
                </Pressable>
                {isAdminRole(profile.role_key) && (
                  <>
                    <Pressable
                      onPress={() => router.push("/team" as never)}
                      className="rounded-xl border border-[#0038FF]/15 bg-[#F8FAFC] px-3 py-1.5"
                    >
                      <Text className="text-xs font-bold text-[#0F172A]">
                        Team
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push("/candidate" as never)}
                      className="rounded-xl border border-[#0038FF]/15 bg-[#F8FAFC] px-3 py-1.5"
                    >
                      <Text className="text-xs font-bold text-[#0F172A]">
                        Candidate
                      </Text>
                    </Pressable>
                  </>
                )}
                {isSuperAdminRole(profile.role_key) && pathname !== "/editor" && (
                  <Pressable
                    onPress={() => router.push("/editor" as never)}
                    className="flex-row items-center gap-1 rounded-xl border border-[#E6007E]/30 bg-[#E6007E]/10 px-3 py-1.5"
                  >
                    <Palette size={12} color="#E6007E" />
                    <Text className="text-xs font-extrabold text-[#E6007E]">
                      Editor
                    </Text>
                  </Pressable>
                )}
              </>
            )}

            {profile ? (
              <Pressable
                onPress={async () => {
                  await signOut();
                  router.replace("/login" as never);
                }}
                className="flex-row items-center gap-1.5 rounded-xl bg-[#E6007E]/10 border border-[#E6007E]/25 px-3 py-1.5"
              >
                <LogOut size={13} color="#E6007E" />
                <Text className="text-xs font-extrabold text-[#E6007E]">
                  Sign Out
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.push(loginHref as never)}
                className="rounded-xl bg-[#0038FF] px-3.5 py-1.5 shadow-sm"
              >
                <Text className="text-xs font-extrabold text-white">
                  Staff Login
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      <View className="flex-1">{children}</View>
    </View>
  );
}
