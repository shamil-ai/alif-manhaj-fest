import React, { Suspense, lazy } from "react";
import { LazyFallback } from "@/components/ui/LazyFallback";

const TeamPortalView = lazy(() => import("@/components/portals/TeamPortalView"));

export default function TeamPortalPage() {
  return (
    <Suspense fallback={<LazyFallback label="Loading team portal..." />}>
      <TeamPortalView />
    </Suspense>
  );
}
