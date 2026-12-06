import React, { Suspense, lazy } from "react";
import { LazyFallback } from "@/components/ui/LazyFallback";

const AdminPortalView = lazy(() => import("@/components/portals/AdminPortalView"));

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<LazyFallback label="Loading admin dashboard..." />}>
      <AdminPortalView />
    </Suspense>
  );
}
