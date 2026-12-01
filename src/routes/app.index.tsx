import { pageHead } from "@/lib/page-head";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useErp } from "@/lib/erp-store";

export const Route = createFileRoute("/app/")({
  ssr: false,
  head: () => pageHead("Workspace"),
  component: AppIndex,
});

function AppIndex() {
  const { session } = useErp();
  if (session?.role === "farmer") return <Navigate to="/app/portal" replace />;
  return <Navigate to="/app/dashboard" replace />;
}
