import { Platform } from "react-native";
import { create } from "zustand";
import { Session } from "@supabase/supabase-js";
import { FESTIVAL_CONFIG } from "@/config/festival";
import { supabase } from "@/lib/supabase";
import { Profile, RoleKey } from "@/types/database";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;
const DEV_BYPASS_STORAGE_KEY = "fest_local_dev_super_admin_v1";

const DEV_SUPER_ADMIN_PROFILE: Profile = {
  id: "00000000-0000-4000-8000-000000000999",
  tenant_id: TENANT_ID,
  role_key: "super_admin",
  username: "dev-super-admin",
  phone: null,
  email: "dev-super-admin@localhost",
  full_name: "Dev Super Admin (Localhost)",
  team_id: null,
  is_active: true,
  must_change_password: false,
};

/**
 * Strictly true ONLY when running in a browser on localhost or 127.0.0.1.
 * Production domains and native builds always return false.
 */
export function isLocalDevHost(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  const host = window.location?.hostname?.toLowerCase() ?? "";
  return host === "localhost" || host === "127.0.0.1";
}

function readDevBypassFlag(): boolean {
  if (!isLocalDevHost()) return false;
  try {
    return window.sessionStorage.getItem(DEV_BYPASS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDevBypassFlag(enabled: boolean): void {
  if (!isLocalDevHost()) return;
  try {
    if (enabled) {
      window.sessionStorage.setItem(DEV_BYPASS_STORAGE_KEY, "1");
    } else {
      window.sessionStorage.removeItem(DEV_BYPASS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function isAdminRole(role?: RoleKey | null): boolean {
  return role === "super_admin" || role === "festival_admin";
}

export function isSuperAdminRole(role?: RoleKey | null): boolean {
  return role === "super_admin";
}

export function isStageOpsRole(role?: RoleKey | null): boolean {
  return isAdminRole(role) || role === "stage_manager" || role === "announcer";
}

export function routeForRole(role?: RoleKey | null): string {
  if (isStageOpsRole(role)) return "/admin";
  if (role === "team_leader") return "/team";
  if (role === "judge") return "/judge";
  return "/candidate";
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  teamId: string | null;
  isDevBypass: boolean;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  enterDevSuperAdmin: () => boolean;
  exitDevSuperAdmin: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Profile | null>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    claimInitialAdmin?: boolean;
  }) => Promise<{ profile: Profile | null; needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

let authSubscriptionAttached = false;

function hasPendingUrlAuth(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  const hash = window.location?.hash ?? "";
  const search = window.location?.search ?? "";
  return hash.includes("access_token=") || search.includes("code=");
}

async function fetchProfileAndTeam(
  userId: string,
  fallbackName?: string
): Promise<{ profile: Profile | null; teamId: string | null }> {
  const { data: existing, error: fetchErr } = await supabase.rpc(
    "get_my_login_profile"
  );

  let profile: Profile | null = null;
  if (!fetchErr && existing && (existing as Profile).id) {
    profile = existing as Profile;
  } else {
    const { data: bootstrapped, error: bootErr } = await supabase.rpc(
      "bootstrap_user_profile",
      {
        p_tenant_id: TENANT_ID,
        p_full_name: fallbackName || "Festival User",
        p_claim_initial_admin: false,
      }
    );
    if (bootstrapped && (bootstrapped as Profile).id) {
      profile = bootstrapped as Profile;
    } else if (fetchErr || bootErr) {
      console.warn(
        "[useAuthStore] Failed to load/bootstrap user profile:",
        fetchErr?.message || bootErr?.message
      );
    }
  }

  let teamId: string | null = null;
  if (profile?.role_key === "team_leader") {
    const { data: assignment } = await supabase
      .from("team_leader_assignments")
      .select("team_id")
      .eq("profile_id", userId)
      .limit(1)
      .maybeSingle();
    teamId = assignment?.team_id ?? null;
  }

  return { profile, teamId };
}

function attachAuthStateListener(
  set: (partial: Partial<AuthState>) => void,
  get: () => AuthState
): void {
  if (authSubscriptionAttached) return;
  authSubscriptionAttached = true;
  supabase.auth.onAuthStateChange(async (_event, nextSession) => {
    if (!nextSession?.user) {
      if (get().isDevBypass && isLocalDevHost()) {
        return;
      }
      set({ session: null, profile: null, teamId: null, isDevBypass: false });
      return;
    }
    if (get().isDevBypass && isLocalDevHost()) {
      return;
    }
    const metaName =
      (nextSession.user.user_metadata?.full_name as string | undefined) ||
      nextSession.user.email;
    const { profile, teamId } = await fetchProfileAndTeam(
      nextSession.user.id,
      metaName
    );
    writeDevBypassFlag(false);
    set({ session: nextSession, profile, teamId, isDevBypass: false });
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  teamId: null,
  isDevBypass: false,
  initialized: false,
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  enterDevSuperAdmin: () => {
    if (!isLocalDevHost()) return false;
    writeDevBypassFlag(true);
    set({
      profile: DEV_SUPER_ADMIN_PROFILE,
      teamId: null,
      isDevBypass: true,
      initialized: true,
      loading: false,
      error: null,
    });
    return true;
  },

  exitDevSuperAdmin: async () => {
    writeDevBypassFlag(false);
    const currentSession = get().session;
    if (currentSession?.user) {
      const metaName =
        (currentSession.user.user_metadata?.full_name as string | undefined) ||
        currentSession.user.email;
      const { profile, teamId } = await fetchProfileAndTeam(
        currentSession.user.id,
        metaName
      );
      set({ profile, teamId, isDevBypass: false });
      return;
    }
    set({ profile: null, teamId: null, isDevBypass: false });
  },

  initialize: async () => {
    if (get().initialized) return;

    if (readDevBypassFlag()) {
      attachAuthStateListener(set, get);
      set({
        session: null,
        profile: DEV_SUPER_ADMIN_PROFILE,
        teamId: null,
        isDevBypass: true,
        initialized: true,
        loading: false,
        error: null,
      });
      return;
    }

    // Fast path for unauthenticated public visitors on web: avoid blocking or
    // hitting auth endpoints when no Supabase auth token exists in localStorage.
    if (typeof window !== "undefined" && !hasPendingUrlAuth()) {
      try {
        const hasStoredToken = Object.keys(window.localStorage).some(
          (k) => k.startsWith("sb-") && k.endsWith("-auth-token")
        );
        if (!hasStoredToken) {
          attachAuthStateListener(set, get);
          set({
            session: null,
            profile: null,
            teamId: null,
            isDevBypass: false,
            initialized: true,
            loading: false,
          });
          return;
        }
      } catch {
        // Fall through to standard session lookup
      }
    }

    set({ loading: true, error: null });

    try {
      const { data } = await supabase.auth.getSession();
      const session = data.session ?? null;

      if (session?.user) {
        const metaName =
          (session.user.user_metadata?.full_name as string | undefined) ||
          session.user.email;
        const { profile, teamId } = await fetchProfileAndTeam(
          session.user.id,
          metaName
        );
        set({
          session,
          profile,
          teamId,
          isDevBypass: false,
          initialized: true,
          loading: false,
        });
      } else {
        set({
          session: null,
          profile: null,
          teamId: null,
          isDevBypass: false,
          initialized: true,
          loading: false,
        });
      }

      attachAuthStateListener(set, get);
    } catch (err) {
      set({
        initialized: true,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load session",
      });
    }
  },

  refreshProfile: async () => {
    if (get().isDevBypass && isLocalDevHost()) {
      return get().profile;
    }
    const session = get().session;
    if (!session?.user) return null;
    const { profile, teamId } = await fetchProfileAndTeam(
      session.user.id,
      (session.user.user_metadata?.full_name as string | undefined) ||
        session.user.email
    );
    set({ profile, teamId });
    return profile;
  },

  signIn: async (email, password) => {
    writeDevBypassFlag(false);
    set({ loading: true, error: null, isDevBypass: false });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.session?.user) {
        set({ loading: false });
        return null;
      }
      const metaName =
        (data.session.user.user_metadata?.full_name as string | undefined) ||
        data.session.user.email;
      const { profile, teamId } = await fetchProfileAndTeam(
        data.session.user.id,
        metaName
      );
      if (!profile) {
        const msg =
          "Signed in, but no profile record was found in public.profiles. Ask a Super Admin to verify your account.";
        set({
          session: data.session,
          profile: null,
          teamId: null,
          loading: false,
          error: msg,
        });
        return null;
      }
      set({
        session: data.session,
        profile,
        teamId,
        isDevBypass: false,
        loading: false,
      });
      return profile;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign in failed";
      set({ loading: false, error: message });
      throw err;
    }
  },

  signUp: async ({ email, password, fullName, claimInitialAdmin = false }) => {
    writeDevBypassFlag(false);
    set({ loading: true, error: null, isDevBypass: false });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      if (error) throw error;

      if (!data.session?.user) {
        set({ loading: false });
        return { profile: null, needsEmailVerification: true };
      }

      const { data: bootstrapped, error: bootErr } = await supabase.rpc(
        "bootstrap_user_profile",
        {
          p_tenant_id: TENANT_ID,
          p_full_name: fullName.trim(),
          p_claim_initial_admin: claimInitialAdmin,
        }
      );
      if (bootErr) throw bootErr;

      const profile = (bootstrapped as Profile) ?? null;
      set({
        session: data.session,
        profile,
        teamId: null,
        isDevBypass: false,
        loading: false,
      });
      return { profile, needsEmailVerification: false };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign up failed";
      set({ loading: false, error: message });
      throw err;
    }
  },

  signOut: async () => {
    writeDevBypassFlag(false);
    set({ loading: true, error: null, isDevBypass: false });
    try {
      await supabase.auth.signOut();
      set({
        session: null,
        profile: null,
        teamId: null,
        isDevBypass: false,
        loading: false,
      });
    } catch (err) {
      set({
        session: null,
        profile: null,
        teamId: null,
        isDevBypass: false,
        loading: false,
        error: err instanceof Error ? err.message : "Sign out failed",
      });
    }
  },
}));
