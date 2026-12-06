import React, { Suspense, lazy } from "react";
import { LazyFallback } from "@/components/ui/LazyFallback";

const LoginPortalView = lazy(() => import("@/components/portals/LoginPortalView"));

export default function LoginPage() {
  return (
    <Suspense fallback={<LazyFallback label="Loading sign in..." />}>
      <LoginPortalView />
    </Suspense>
  );
}
