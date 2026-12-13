import { create } from "zustand";
import { Session } from "@supabase/supabase-js";
import { FESTIVAL_CONFIG } from "@/config/festival";
import { supabase } from "@/lib/supabase";
import { Profile, RoleKey } from "@/types/database";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;

export function isAdminRole(role?: RoleKey | null): boolean {
  return role === "super_admin" || role === "festival_admin";
}

export function isSuperAdminRole(role?: RoleKey | null): boolean {
  return role === "super_admin";
}

export function isStageOpsRole(role?: RoleKey | null): boolean {
  return isAdminRole(role) || role === "stage_manager" || role === "announcer";
}

export function isLocalDevHost(): boolean {
  if (typeof window === "undefined" || !window.location?.hostname) return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  teamId: string | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  signIn: (email: string, password: string) => Promise<Profile | null>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    claimInitialAdmin?: boolean;
  }) => Promise<{ profile: Profile | null; needsEmailVerification: boolean }>;
  signOut: () => Promise<void>;
  clearError: () => void;
  enterDevSuperAdmin: () => boolean;
}

let authSubscriptionAttached = false;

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
    const { data: bootstrapped } = await supabase.rpc("bootstrap_user_profile", {
      p_tenant_id: TENANT_ID,
      p_full_name: fallbackName || "Festival User",
      p_claim_initial_admin: false,
    });
    if (bootstrapped && (bootstrapped as Profile).id) {
      profile = bootstrapped as Profile;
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

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  teamId: null,
  initialized: false,
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  initialize: async () => {
    if (get().initialized) return;

    // Fast path for unauthenticated public visitors on web: avoid blocking or
    // hitting auth endpoints when no Supabase auth token exists in localStorage.
    if (typeof window !== "undefined") {
      try {
        const hasStoredToken = Object.keys(window.localStorage).some(
          (k) => k.startsWith("sb-") && k.endsWith("-auth-token")
        );
        if (!hasStoredToken) {
          if (!authSubscriptionAttached) {
            authSubscriptionAttached = true;
            supabase.auth.onAuthStateChange(async (_event, nextSession) => {
              if (!nextSession?.user) {
                set({ session: null, profile: null, teamId: null });
                return;
              }
              const metaName =
                (nextSession.user.user_metadata?.full_name as
                  | string
                  | undefined) || nextSession.user.email;
              const { profile, teamId } = await fetchProfileAndTeam(
                nextSession.user.id,
                metaName
              );
              set({ session: nextSession, profile, teamId });
            });
          }
          set({
            session: null,
            profile: null,
            teamId: null,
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
      const authLookup = (async () => {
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
          return { session, profile, teamId };
        }
        return { session: null, profile: null, teamId: null };
      })();

      const timeoutPromise = new Promise<{
        session: Session | null;
        profile: Profile | null;
        teamId: string | null;
      }>((resolve) =>
        setTimeout(
          () => resolve({ session: null, profile: null, teamId: null }),
          5000
        )
      );

      const { session, profile, teamId } = await Promise.race([
        authLookup,
        timeoutPromise,
      ]);

      set({ session, profile, teamId, initialized: true, loading: false });

      if (!authSubscriptionAttached) {
        authSubscriptionAttached = true;
        supabase.auth.onAuthStateChange(async (_event, nextSession) => {
          if (!nextSession?.user) {
            set({ session: null, profile: null, teamId: null });
            return;
          }
          const metaName =
            (nextSession.user.user_metadata?.full_name as string | undefined) ||
            nextSession.user.email;
          const { profile, teamId } = await fetchProfileAndTeam(
            nextSession.user.id,
            metaName
          );
          set({ session: nextSession, profile, teamId });
        });
      }
    } catch (err) {
      set({
        initialized: true,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load session",
      });
    }
  },

  refreshProfile: async () => {
    const session = get().session;
    if (!session?.user) return null;
    const { profile, teamId } = await fetchProfileAndTeam(session.user.id);
    set({ profile, teamId });
    return profile;
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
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
      set({ session: data.session, profile, teamId, loading: false });
      return profile;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign in failed";
      set({ loading: false, error: message });
      throw err;
    }
  },

  signUp: async ({ email, password, fullName, claimInitialAdmin = false }) => {
    set({ loading: true, error: null });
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
    set({ loading: true, error: null });
    try {
      await supabase.auth.signOut();
      set({ session: null, profile: null, teamId: null, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Sign out failed",
      });
    }
  },

  enterDevSuperAdmin: () => {
    if (!isLocalDevHost()) return false;
    set({
      initialized: true,
      loading: false,
      error: null,
      profile: {
        id: "dev-super-admin",
        tenant_id: TENANT_ID,
        role_key: "super_admin",
        username: "dev-super-admin",
        phone: null,
        email: "dev@localhost",
        full_name: "Dev Super Admin",
        team_id: null,
        is_active: true,
        must_change_password: false,
      },
    });
    return true;
  },
}));
