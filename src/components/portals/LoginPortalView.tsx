import React, { useEffect, useState } from "react";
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
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckSquare,
  Eye,
  EyeOff,
  Gavel,
  Lock,
  Mail,
  Square,
  User,
} from "@/components/ui/Icons";
import { FESTIVAL_CONFIG } from "@/config/festival";
import { hasTenantAdmin } from "@/lib/api/publicApi";
import { isStageOpsRole, useAuthStore } from "@/stores/useAuthStore";
import { RoleKey } from "@/types/database";

function routeForRole(role?: RoleKey | null): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      const redir = new URLSearchParams(window.location.search).get("redirect");
      if (redir && redir.startsWith("/") && !redir.startsWith("//")) {
        return redir;
      }
    } catch {
      // ignore invalid URL search
    }
  }
  if (isStageOpsRole(role)) return "/admin";
  if (role === "team_leader") return "/team";
  if (role === "judge") return "/judge";
  return "/candidate";
}

export default function LoginPortalView() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const clearError = useAuthStore((s) => s.clearError);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [claimInitialAdmin, setClaimInitialAdmin] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
    if (profile) {
      router.replace(routeForRole(profile.role_key) as never);
    }
  }, [profile, router]);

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
          router.replace(routeForRole(loggedProfile.role_key) as never);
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
          router.replace(routeForRole(res.profile.role_key) as never);
        }
      }
    } catch {
      // Error surfaced via useAuthStore.error
    }
  };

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
        <View
          className="fest-glass-section mx-auto w-full max-w-md rounded-[30px] p-6 sm:p-8 shadow-2xl gap-6"
        >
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
              {mode === "signin" ? "Portal Sign In" : "Create Account"}
            </Text>
            <Text className="mt-1 text-xs text-[#475569]">
              Admin, Stage Ops, Team Leader, Judge &amp; Candidate workspace
            </Text>
          </View>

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
                  {mode === "signin" ? "Sign In" : "Create Account"}
                </Text>
              )}
            </Pressable>
          </View>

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
