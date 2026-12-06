import React, { Suspense, lazy } from "react";
import { SuperAdminGateCard } from "@/components/auth/SuperAdminGateCard";
import { LazyFallback } from "@/components/ui/LazyFallback";
import { isSuperAdminRole, useAuthStore } from "@/stores/useAuthStore";

const EditorView = lazy(() => import("@/components/editor/EditorView"));

export default function SiteEditorPage() {
  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const isSuperAdmin =
    isSuperAdminRole(profile?.role_key) && profile?.is_active !== false;

  if (!initialized) {
    return <LazyFallback label="Verifying Super Admin permissions..." />;
  }

  if (!isSuperAdmin) {
    return <SuperAdminGateCard />;
  }

  return (
    <Suspense fallback={<LazyFallback label="Loading page editor..." />}>
      <EditorView />
    </Suspense>
  );
}
