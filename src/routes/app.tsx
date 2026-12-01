import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { useErp } from "@/lib/erp-store";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app")({
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  const { session } = useErp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const restricted = session?.role === "intake_officer" && !["/app", "/app/intake", "/app/farmers", "/app/reports"].includes(pathname);

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-lg font-semibold">Injira mbere / Please sign in</h1>
        <Button asChild>
          <Link to="/">Injira / Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <AppShell>
      {restricted ? <div className="space-y-4"><p>Reception / Kwakira kawa</p><Button asChild><Link to="/app/intake">Coffee reception / Kwakira kawa</Link></Button></div> : <Outlet />}
    </AppShell>
  );
}
