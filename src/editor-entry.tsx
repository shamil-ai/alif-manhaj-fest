import "./shims/patchReactCreateElement";
import "../global.css";
import React, { Component, Suspense, lazy, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SpinningLoader } from "@/components/editor/icons";
import { isAdminRole, isSuperAdminRole, useAuthStore } from "@/stores/useAuthStore";

const EditorView = lazy(() => import("@/components/editor/EditorView"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 120_000,
      gcTime: 600_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function EditorLoadingScreen({ label }: { label: string }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        background: "#000000",
        color: "#FFFFFF",
        fontFamily: "Outfit, Inter, system-ui, sans-serif",
      }}
    >
      <SpinningLoader size={28} color="#FFFFFF" />
      <div style={{ fontSize: "13px", fontWeight: 700, color: "#A1A1AA" }}>
        {label}
      </div>
    </div>
  );
}

function EditorAppRoot() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const isSuperAdmin = isSuperAdminRole(profile?.role_key);

  useEffect(() => {
    initializeAuth().catch(() => {});
  }, [initializeAuth]);

  useEffect(() => {
    if (!initialized || isSuperAdmin) return;
    const fallback = isAdminRole(profile?.role_key)
      ? "/admin.html"
      : "/login.html?redirect=%2Feditor";
    window.location.replace(fallback);
  }, [initialized, isSuperAdmin, profile?.role_key]);

  if (!initialized) {
    return <EditorLoadingScreen label="Verifying Super Admin session..." />;
  }

  if (!isSuperAdmin) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
          padding: "24px",
          background: "#FFFDF7",
          color: "#0F172A",
          fontFamily: "Outfit, Inter, system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 900 }}>
          Super Admin Access Required
        </h1>
        <p style={{ margin: 0, fontSize: "13px", color: "#475569", maxWidth: "360px" }}>
          The Visual Site Editor is restricted exclusively to Super Admin accounts.
        </p>
        <div style={{ display: "flex", gap: "10px" }}>
          <a
            href="/login.html?redirect=%2Feditor"
            style={{
              padding: "10px 18px",
              borderRadius: "12px",
              background: "#0038FF",
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: 800,
              textDecoration: "none",
            }}
          >
            Sign In
          </a>
          <a
            href="/index.html"
            style={{
              padding: "10px 18px",
              borderRadius: "12px",
              border: "1px solid #CBD5E1",
              color: "#0F172A",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<EditorLoadingScreen label="Loading Visual Site Editor..." />}>
      <EditorView />
    </Suspense>
  );
}

class EditorErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[EditorErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      const msg = this.state.error.message || String(this.state.error);
      const stack = this.state.error.stack || "";
      return (
        <div
          style={{
            minHeight: "100vh",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "#000000",
            color: "#FFFFFF",
            fontFamily: "Outfit, Inter, system-ui, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: "560px",
              width: "100%",
              background: "#0A0A0A",
              border: "1px solid #262626",
              borderRadius: "16px",
              padding: "24px",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#A1A1AA",
                marginBottom: "8px",
              }}
            >
              Visual Editor Error
            </div>
            <h1 style={{ margin: "0 0 10px 0", fontSize: "20px", fontWeight: 800 }}>
              Something went wrong while rendering the editor
            </h1>
            <pre
              style={{
                margin: "0 0 16px 0",
                padding: "12px",
                borderRadius: "10px",
                background: "#000000",
                border: "1px solid #262626",
                color: "#E4E4E7",
                fontSize: "12px",
                lineHeight: 1.5,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                maxHeight: "220px",
                overflow: "auto",
              }}
            >
              {stack ? `${msg}\n\n${stack}` : msg}
            </pre>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: "10px 16px",
                  borderRadius: "10px",
                  border: 0,
                  background: "#FFFFFF",
                  color: "#000000",
                  fontSize: "13px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Reload Editor
              </button>
              <a
                href="/admin.html"
                style={{
                  padding: "10px 16px",
                  borderRadius: "10px",
                  border: "1px solid #333333",
                  background: "#121212",
                  color: "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Back to Admin
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(
    <EditorErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <EditorAppRoot />
      </QueryClientProvider>
    </EditorErrorBoundary>
  );
}
