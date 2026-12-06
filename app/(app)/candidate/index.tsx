import React, { Suspense, lazy } from "react";
import { LazyFallback } from "@/components/ui/LazyFallback";

const CandidatePortalView = lazy(
  () => import("@/components/portals/CandidatePortalView")
);

export default function CandidatePortalPage() {
  return (
    <Suspense fallback={<LazyFallback label="Loading participant portal..." />}>
      <CandidatePortalView />
    </Suspense>
  );
}
