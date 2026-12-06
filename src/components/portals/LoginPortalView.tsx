import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckSquare,
  Eye,
  EyeOff,
  Gavel,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  ShieldCheck,
  Square,
  User,
} from "@/components/ui/Icons";
import { DevSuperAdminButton } from "@/components/auth/DevSuperAdminButton";
import { FESTIVAL_CONFIG } from "@/config/festival";
import { hasTenantAdmin } from "@/lib/api/publicApi";
import {
  isAdminRole,
  isLocalDevHost,
  isStageOpsRole,
  isSuperAdminRole,
  routeForRole,
  useAuthStore,
} from "@/stores/useAuthStore";
import { RoleKey } from "@/types/database";

function sanitizeRedirect(raw?: string | string[]): string | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

function roleLabel(role?: RoleKey | null): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "festival_admin":
      return "Festival Admin";
    case "stage_manager":
      return "Stage Manager";
    case "announcer":
      return "Announcer";
    case "team_leader":
      return "Team Leader";
    case "judge":
      return "Judge";
    case "candidate":
      return "Candidate";
    default:
      return role || "Unknown";
  }
}

export default function LoginPortalView() {
  const router = useRouter();
  const params = useLocalSearchParams<{ redirect?: string }>();
  const requestedRedirect = useMemo(
    () => sanitizeRedirect(params.redirect),
    [params.redirect]
  );

  const profile = useAuthStore((s) => s.profile);
  const isDevBypass = useAuthStore((s) => s.isDevBypass);
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signOut = useAuthStore((s) => s.signOut);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const clearError = useAuthStore((s) => s.clearError);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [adminFocus, setAdminFocus] = useState<boolean>(
    requestedRedirect === "/admin" || requestedRedirect === "/editor"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [claimInitialAdmin, setClaimInitialAdmin] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [refreshingRole, setRefreshingRole] = useState(false);

  const { data: adminExists = true, refetch: refetchAdminCheck } = useQuery({
    queryKey: ["has-tenant-admin"],
    queryFn: hasTenantAdmin,
  });

  useEffect(() => {
    if (!adminExists && mode === "signup") {
      setClaimInitialAdmin(true);
    }
  }, [adminExists, mode]);

  useEffect(() => {
    if (requestedRedirect === "/admin" || requestedRedirect === "/editor") {
      setAdminFocus(true);
    }
  }, [requestedRedirect]);

  // Auto-route ONLY when the active logged-in user is authorized for Admin / Super Admin
  // (or requested /editor and holds super_admin). Non-admin logged-in users remain on /login
  // with a clear status card so they are never trapped or confused.
  useEffect(() => {
    if (!initialized || !profile || profile.is_active === false) return;

    if (requestedRedirect === "/editor") {
      if (isSuperAdminRole(profile.role_key)) {
        router.replace("/editor" as never);
      }
      return;
    }

    if (isAdminRole(profile.role_key)) {
      const target =
        requestedRedirect && requestedRedirect !== "/login"
          ? requestedRedirect
          : "/admin";
      router.replace(target as never);
    }
  }, [initialized, profile, requestedRedirect, router]);

  const navigateAfterAuth = (loggedProfile: NonNullable<typeof profile>) => {
    if (loggedProfile.is_active === false) {
      setStatusMessage(
        "Your account profile is currently inactive (is_active = false). Ask a Super Admin to reactivate it or sign out."
      );
      return;
    }

    if (requestedRedirect === "/editor") {
      if (isSuperAdminRole(loggedProfile.role_key)) {
        router.replace("/editor" as never);
      } else {
        setStatusMessage(
          `Signed in as ${loggedProfile.full_name} (${roleLabel(
            loggedProfile.role_key
          )}). The Visual Site Editor requires role_key = 'super_admin'.`
        );
      }
      return;
    }

    if (isAdminRole(loggedProfile.role_key)) {
      const target =
        requestedRedirect && requestedRedirect !== "/login"
          ? requestedRedirect
          : "/admin";
      router.replace(target as never);
      return;
    }

    if (isStageOpsRole(loggedProfile.role_key)) {
      if (adminFocus) {
        setStatusMessage(
          `Signed in with Stage Ops role (${loggedProfile.role_key}). You can open Stage Ops in /admin, though full Admin / Super Admin settings require festival_admin or super_admin.`
        );
      } else {
        router.replace("/admin" as never);
      }
      return;
    }

    // Team Leader / Judge: route to their portal unless Admin-only sign-in was requested
    if (
      (loggedProfile.role_key === "team_leader" ||
        loggedProfile.role_key === "judge") &&
      !adminFocus &&
      requestedRedirect !== "/admin"
    ) {
      router.replace(routeForRole(loggedProfile.role_key) as never);
      return;
    }

    // Non-admin (candidate, or team_leader/judge requesting admin access): stay on /login
    // and surface the clear active-session status card instead of redirecting away silently.
    setStatusMessage(
      `Signed in as ${loggedProfile.full_name} with role '${loggedProfile.role_key}'. Admin Dashboard requires 'festival_admin' or 'super_admin'.`
    );
  };

  const handleSubmit = async () => {
    clearError();
    setStatusMessage(null);
    if (!email.trim() || !password) {
      setStatusMessage("Please enter your email address and password.");
      return;
    }

    try {
      if (mode === "signin") {
        const loggedProfile = await signIn(email, password);
        if (loggedProfile) {
          navigateAfterAuth(loggedProfile);
        }
      } else {
        if (!fullName.trim()) {
          setStatusMessage("Please enter your full name.");
          return;
        }
        if (password.length < 6) {
          setStatusMessage("Password must be at least 6 characters.");
          return;
        }
        const res = await signUp({
          email,
          password,
          fullName,
          claimInitialAdmin: !adminExists && claimInitialAdmin,
        });
        await refetchAdminCheck();
        if (res.needsEmailVerification) {
          setStatusMessage(
            "Account created! Please confirm your email address, then sign in."
          );
          setMode("signin");
        } else if (res.profile) {
          navigateAfterAuth(res.profile);
        }
      }
    } catch {
      // Error surfaced via useAuthStore.error
    }
  };

  const handleRefreshRole = async () => {
    setRefreshingRole(true);
    setStatusMessage(null);
    try {
      const updated = await refreshProfile();
      if (!updated) {
        setStatusMessage("Could not load profile permissions.");
      } else if (
        requestedRedirect === "/editor" &&
        isSuperAdminRole(updated.role_key) &&
        updated.is_active !== false
      ) {
        router.replace("/editor" as never);
      } else if (isAdminRole(updated.role_key) && updated.is_active !== false) {
        router.replace("/admin" as never);
      } else {
        setStatusMessage(
          `Role checked: your account currently has role_key = '${updated.role_key}' (${
            updated.is_active ? "active" : "inactive"
          }).`
        );
      }
    } finally {
      setRefreshingRole(false);
    }
  };

  const showLoggedInRoleCard = Boolean(
    initialized &&
      profile &&
      (profile.is_active === false ||
        !isAdminRole(profile.role_key) ||
        (requestedRedirect === "/editor" && !isSuperAdminRole(profile.role_key)))
  );

  return (
    <View nativeID="bg-canvas-layer" className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingVertical: 28,
          paddingHorizontal: 16,
        }}
      >
        <View className="fest-glass-section mx-auto w-full max-w-md rounded-[30px] p-6 sm:p-8 shadow-2xl gap-6">
          {/* Top Back Button + Emblem */}
          <View className="flex-row items-center justify-between">
            <Pressable
              onPress={() => router.push("/" as never)}
              className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/18 bg-white px-3 py-1.5 shadow-sm"
            >
              <ArrowLeft size={13} color="#0038FF" />
              <Text className="text-xs font-extrabold text-[#0038FF]">
                Public Site
              </Text>
            </Pressable>

            <View className="h-9 w-16 items-center justify-center rounded-xl bg-white border border-slate-100 px-2 shadow-sm">
              <Image
                source={{ uri: FESTIVAL_CONFIG.assets.logoPath }}
                style={{ width: 48, height: 22 }}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Typography Header */}
          <View>
            <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#E6007E]">
              • ALIF 2K26 PORTAL ACCESS
            </Text>
            <Text className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A]">
              {showLoggedInRoleCard
                ? "Signed-In Account Status"
                : mode === "signin"
                ? "Portal Sign In"
                : "Create Account"}
            </Text>
            <Text className="mt-1 text-xs text-[#475569]">
              Super Admin, Festival Admin, Stage Ops, Team Leader, Judge &amp;
              Candidate access
            </Text>
          </View>

          {showLoggedInRoleCard && profile ? (
            <View className="gap-4">
              <View
                className={`rounded-2xl border p-4 gap-2 ${
                  profile.is_active === false
                    ? "border-[#E6007E]/35 bg-[#E6007E]/8"
                    : "border-amber-300 bg-amber-50/80"
                }`}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2 flex-1">
                    <Shield size={18} color="#FF5500" />
                    <Text className="text-sm font-black text-[#0F172A]">
                      {profile.full_name}
                    </Text>
                  </View>
                  <View className="rounded-full bg-white border border-amber-300 px-2.5 py-0.5">
                    <Text className="text-[10px] font-extrabold uppercase text-amber-800">
                      {roleLabel(profile.role_key)}
                    </Text>
                  </View>
                </View>

                {profile.email && (
                  <Text className="text-xs font-medium text-[#475569]">
                    {profile.email}
                  </Text>
                )}

                <Text className="text-xs font-semibold text-[#334155] leading-5 mt-1">
                  {profile.is_active === false
                    ? "Your account profile is deactivated (is_active = false). Contact a Super Admin to reactivate it or sign out to switch accounts."
                    : requestedRedirect === "/editor"
                    ? `The Visual Site Editor requires role_key = 'super_admin'. Your account currently has role_key = '${profile.role_key}'.`
                    : isStageOpsRole(profile.role_key)
                    ? `You are signed in with '${profile.role_key}' Stage Ops access. Full Admin settings require 'festival_admin' or 'super_admin' (Visual Site Editor requires 'super_admin').`
                    : `Your account currently has role_key = '${profile.role_key}', which does not have Admin or Super Admin privileges for /admin or /editor.`}
                </Text>
              </View>

              {statusMessage && (
                <View className="rounded-2xl p-3 border bg-[#0038FF]/8 border-[#0038FF]/25">
                  <Text className="text-xs font-bold text-[#0038FF]">
                    {statusMessage}
                  </Text>
                </View>
              )}

              <View className="gap-2.5">
                {profile.is_active !== false && (
                  <Pressable
                    onPress={() =>
                      router.replace(routeForRole(profile.role_key) as never)
                    }
                    className="flex-row items-center justify-center gap-2 rounded-2xl bg-[#0038FF] py-3 px-4 shadow-sm"
                  >
                    <ShieldCheck size={15} color="#FFFFFF" />
                    <Text className="text-xs font-extrabold text-white">
                      {isStageOpsRole(profile.role_key)
                        ? "Open Admin Dashboard (/admin)"
                        : `Open ${roleLabel(profile.role_key)} Portal (${routeForRole(
                            profile.role_key
                          )})`}
                    </Text>
                  </Pressable>
                )}

                <View className="flex-row gap-2.5">
                  {!isDevBypass && (
                    <Pressable
                      onPress={handleRefreshRole}
                      disabled={refreshingRole}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-[#0038FF]/25 bg-white py-2.5 px-3"
                    >
                      <RefreshCw size={13} color="#0038FF" />
                      <Text className="text-xs font-extrabold text-[#0038FF]">
                        {refreshingRole ? "Checking..." : "Refresh Role"}
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={async () => {
                      setStatusMessage(null);
                      clearError();
                      await signOut();
                    }}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-[#E6007E]/30 bg-[#E6007E]/10 py-2.5 px-3"
                  >
                    <LogOut size={13} color="#E6007E" />
                    <Text className="text-xs font-extrabold text-[#E6007E]">
                      Sign Out / Switch
                    </Text>
                  </Pressable>
                </View>

                {isLocalDevHost() && !isSuperAdminRole(profile.role_key) && (
                  <View className="pt-2 border-t border-slate-200/80">
                    <DevSuperAdminButton
                      onEntered={() =>
                        router.replace(
                          (requestedRedirect === "/editor"
                            ? "/editor"
                            : "/admin") as never
                        )
                      }
                    />
                  </View>
                )}
              </View>
            </View>
          ) : (
            <>
              {/* Mode Toggle Tabs */}
              <View className="flex-row rounded-2xl border border-slate-200 bg-[#F1F5F9] p-1">
                {(
                  [
                    { id: "signin", label: "Sign In" },
                    { id: "signup", label: "Create Account" },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      onPress={() => {
                        setMode(tab.id);
                        clearError();
                        setStatusMessage(null);
                      }}
                      className={`flex-1 rounded-xl py-2 items-center ${
                        active ? "bg-[#0038FF] shadow-sm" : ""
                      }`}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          active ? "text-white" : "text-[#475569]"
                        }`}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Sign-In Target Toggle */}
              {mode === "signin" && (
                <View className="flex-row rounded-2xl border border-slate-200 bg-white p-1 gap-1">
                  <Pressable
                    onPress={() => setAdminFocus(true)}
                    className={`flex-1 rounded-xl py-1.5 px-2 items-center ${
                      adminFocus ? "bg-[#0F172A]" : "bg-transparent"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        adminFocus ? "text-white" : "text-[#475569]"
                      }`}
                    >
                      Admin / Super Admin
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setAdminFocus(false)}
                    className={`flex-1 rounded-xl py-1.5 px-2 items-center ${
                      !adminFocus ? "bg-[#0F172A]" : "bg-transparent"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        !adminFocus ? "text-white" : "text-[#475569]"
                      }`}
                    >
                      All Portals
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Form Fields */}
              <View className="gap-4">
                {mode === "signup" && (
                  <View>
                    <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF] mb-1.5">
                      Full Name
                    </Text>
                    <View className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
                      <User size={16} color="#0038FF" />
                      <TextInput
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder="Enter your full name"
                        placeholderTextColor="#94A3B8"
                        className="flex-1 text-sm font-medium text-[#0F172A] outline-none pl-2.5"
                      />
                    </View>
                  </View>
                )}

                <View>
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF] mb-1.5">
                    Email Address
                  </Text>
                  <View className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <Mail size={16} color="#0038FF" />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      placeholder="name@campus.edu"
                      placeholderTextColor="#94A3B8"
                      className="flex-1 text-sm font-medium text-[#0F172A] outline-none pl-2.5"
                    />
                  </View>
                </View>

                <View>
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-[#0038FF] mb-1.5">
                    Password
                  </Text>
                  <View className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <Lock size={16} color="#0038FF" />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#94A3B8"
                      onSubmitEditing={() => {
                        void handleSubmit();
                      }}
                      returnKeyType="go"
                      className="flex-1 text-sm font-medium text-[#0F172A] outline-none pl-2.5 pr-2"
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      accessibilityLabel={
                        showPassword ? "Hide password" : "Show password"
                      }
                      hitSlop={8}
                    >
                      {showPassword ? (
                        <EyeOff size={17} color="#64748B" />
                      ) : (
                        <Eye size={17} color="#64748B" />
                      )}
                    </Pressable>
                  </View>
                </View>

                {/* First Festival Admin Bootstrap */}
                {mode === "signup" && !adminExists && (
                  <Pressable
                    onPress={() => setClaimInitialAdmin((prev) => !prev)}
                    className="flex-row items-center gap-2.5 rounded-2xl border border-[#FFD100] bg-[#FFD100]/20 p-3"
                  >
                    {claimInitialAdmin ? (
                      <CheckSquare size={18} color="#FF5500" />
                    ) : (
                      <Square size={18} color="#64748B" />
                    )}
                    <View className="flex-1">
                      <Text className="text-xs font-extrabold text-[#0F172A]">
                        Initialize as First Festival Admin
                      </Text>
                      <Text className="text-[11px] text-[#475569]">
                        No admin exists yet. Check to claim initial admin setup.
                      </Text>
                    </View>
                  </Pressable>
                )}

                {(error || statusMessage) && (
                  <View
                    className={`rounded-2xl p-3 border ${
                      error
                        ? "bg-[#E6007E]/10 border-[#E6007E]/30"
                        : "bg-[#00A878]/12 border-[#00A878]/35"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        error ? "text-[#E6007E]" : "text-[#00A878]"
                      }`}
                    >
                      {error || statusMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  onPress={handleSubmit}
                  disabled={loading}
                  className="mt-1 items-center justify-center rounded-2xl py-3.5 shadow-lg active:scale-[0.985]"
                  style={
                    Platform.OS === "web"
                      ? ({
                          backgroundImage:
                            "linear-gradient(135deg, #0038FF 0%, #0055FF 100%)",
                          boxShadow: "0 10px 24px rgba(0, 56, 255, 0.28)",
                        } as unknown as ViewStyle)
                      : { backgroundColor: "#0038FF" }
                  }
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-sm font-extrabold uppercase tracking-wider text-white">
                      {mode === "signin"
                        ? adminFocus
                          ? "Sign In to Admin"
                          : "Sign In"
                        : "Create Account"}
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}

          {/* Localhost-only Dev Super Admin Quick Enter */}
          {isLocalDevHost() && !showLoggedInRoleCard && (
            <View className="border-t border-slate-200/80 pt-4">
              <DevSuperAdminButton
                onEntered={() =>
                  router.replace(
                    (requestedRedirect === "/editor"
                      ? "/editor"
                      : "/admin") as never
                  )
                }
              />
            </View>
          )}

          {/* Judge Tablet Token Link */}
          <View className="border-t border-slate-200/80 pt-5 gap-3">
            <Text className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B] text-center">
              Judging on a Campus Tablet?
            </Text>
            <Pressable
              onPress={() => router.push("/judge" as never)}
              className="flex-row items-center justify-center gap-2 rounded-2xl border border-[#E6007E]/35 bg-[#E6007E]/8 py-2.5 px-4"
            >
              <Gavel size={15} color="#E6007E" />
              <Text className="text-xs font-extrabold text-[#E6007E]">
                Open Judge Tablet Token
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
