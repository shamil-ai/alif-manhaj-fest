import { createClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://xlqysqfwixlgfsoedukt.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhscXlzcWZ3aXhsZ2Zzb2VkdWt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMTg3OTcsImV4cCI6MjExMTY5NDc5N30.hrSsOJir_J_c4XzQMLPj2jrHlECXTq3Ea7KA5FaYBAk";

const envSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const envSupabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

const supabaseUrl =
  envSupabaseUrl && !envSupabaseUrl.includes("YOUR_PROJECT_REF")
    ? envSupabaseUrl
    : DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  envSupabaseAnonKey && !envSupabaseAnonKey.includes("YOUR_SUPABASE")
    ? envSupabaseAnonKey
    : DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const webStorageAdapter = {
  getItem: (key: string): Promise<string | null> => {
    if (typeof window === "undefined") return Promise.resolve(null);
    try {
      return Promise.resolve(window.localStorage.getItem(key));
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem: (key: string, value: string): Promise<void> => {
    if (typeof window === "undefined") return Promise.resolve();
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    return Promise.resolve();
  },
  removeItem: (key: string): Promise<void> => {
    if (typeof window === "undefined") return Promise.resolve();
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
    return Promise.resolve();
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: webStorageAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: "implicit",
    },
  }
);
