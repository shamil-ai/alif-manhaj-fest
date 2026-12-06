import React, { Suspense, lazy } from "react";
import { LazyFallback } from "@/components/ui/LazyFallback";

const JudgePortalView = lazy(() => import("@/components/portals/JudgePortalView"));

export default function JudgePortalPage() {
  return (
    <Suspense fallback={<LazyFallback label="Loading judge portal..." />}>
      <JudgePortalView />
    </Suspense>
  );
}
