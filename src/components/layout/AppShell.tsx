import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Banknote,
  Bell,
  Building2,
  Coffee,
  Factory,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Cloud,
  Menu,
  ScrollText,
  Tags,
  Users,
  Wallet,
  WifiOff,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useErp } from "@/lib/erp-store";
import { useI18n, type TKey } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { fmtDateTime } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import logo from "@/assets/horizon_logo.png.asset.json";

interface NavItem {
  to: string;
  labelKey: TKey;
  icon: typeof Coffee;
  roles: Role[];
}

const NAV: Array<{ groupKey: TKey; items: NavItem[] }> = [
  {
    groupKey: "nav.operations",
    items: [
      { to: "/app/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, roles: ["super_admin", "intake_officer", "accountant", "production_manager", "storekeeper"] },
      { to: "/app/intake", labelKey: "nav.intake", icon: Coffee, roles: ["intake_officer", "accountant"] },
      { to: "/app/farmers", labelKey: "nav.farmers", icon: Users, roles: ["super_admin", "intake_officer", "accountant", "production_manager"] },
      { to: "/app/store", labelKey: "nav.store", icon: Factory, roles: ["super_admin", "storekeeper", "production_manager", "accountant"] },
      { to: "/app/production", labelKey: "nav.production", icon: Gauge, roles: ["super_admin", "production_manager"] },
    ],
  },
  {
    groupKey: "nav.finance",
    items: [
      { to: "/app/pricing", labelKey: "nav.pricing", icon: Tags, roles: ["super_admin", "accountant"] },
      { to: "/app/payments", labelKey: "nav.payments", icon: Banknote, roles: ["super_admin", "accountant"] },
      { to: "/app/advances", labelKey: "nav.advances", icon: Wallet, roles: ["super_admin", "accountant"] },
      { to: "/app/reconciliation", labelKey: "nav.reconciliation", icon: Wallet, roles: ["super_admin", "accountant"] },
    ],
  },
  {
    groupKey: "nav.admin",
    items: [
      { to: "/app/reports", labelKey: "nav.reports", icon: FileText, roles: ["super_admin", "accountant", "production_manager", "intake_officer", "storekeeper"] },
      { to: "/app/factories", labelKey: "nav.factories", icon: Building2, roles: ["super_admin"] },
      { to: "/app/staff", labelKey: "nav.staff", icon: Users, roles: ["super_admin"] },
      { to: "/app/audit", labelKey: "nav.audit", icon: ScrollText, roles: ["super_admin"] },
    ],
  },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const { session } = useErp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const role = session?.role ?? "super_admin";

  return (
    <nav className="space-y-6 px-3 py-4">
      {NAV.map((group) => {
        const items = group.items.filter((i) => i.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={group.groupKey}>
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
              {t(group.groupKey)}
            </p>
            <div className="space-y-1">
              {items.map((item) => {
                const active = pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {t(item.labelKey)}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5 border-b border-sidebar-border px-4 py-4">
      <span className="shrink-0 rounded-md bg-white p-1">
        <img src={logo.url} alt="" width={48} height={25} className="h-auto w-12" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-sidebar-foreground">{t("app.name")}</p>
        <p className="text-[11px] text-sidebar-foreground/60">Rwanda · RWF</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { data, session, logout, factoryId, setFactoryId, online, setOnline, markNotificationsRead, saveStatus, cloudUser } =
    useErp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNotifications = data.notifications.filter((n) => session?.role !== "intake_officer" || n.kind === "intake" || n.kind === "sync");
  const unread = visibleNotifications.filter((n) => !n.read).length;
  const isAdmin = session?.role === "super_admin";

  const onLogout = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await logout();
    navigate({ to: "/", replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar lg:flex">
        <Brand />
        <ScrollArea className="flex-1">
          <NavLinks />
        </ScrollArea>
        <div className="border-t border-sidebar-border px-4 py-3 text-[11px] text-sidebar-foreground/50">
          Company workspace
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur sm:px-4">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar p-0">
              <SheetTitle className="sr-only">{t("app.name")}</SheetTitle>
              <Brand />
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <Select
            value={factoryId ?? "all"}
            onValueChange={(v) => setFactoryId(v === "all" ? null : v)}
            disabled={!isAdmin}
          >
            <SelectTrigger className="h-9 w-[170px] sm:w-[220px]">
              <Factory className="size-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {isAdmin ? (
                <SelectItem value="all">{t("common.allFactories")}</SelectItem>
              ) : null}
              {data.factories.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              variant={online ? "ghost" : "destructive"}
              size="sm"
              onClick={() => setOnline(!online)}
              className="hidden gap-2 sm:inline-flex"
            >
              <WifiOff className="size-4" />
              {online ? t("intake.online") : t("intake.offline")}
            </Button>

            <div className="flex overflow-hidden rounded-md border">
              {(["rw", "en"] as const).map((l) => (
                <Button variant="ghost" size="sm"
                  key={l}
                  onClick={() => setLang(l)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-semibold uppercase transition-colors",
                    lang === l
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {l}
                </Button>
              ))}
            </div>

            <DropdownMenu onOpenChange={(o) => o && markNotificationsRead()}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="size-5" />
                  {unread > 0 ? (
                    <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                      {unread}
                    </span>
                  ) : null}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>{t("common.notifications")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {visibleNotifications.slice(0, 6).map((n) => (
                  <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5">
                    <span className="text-sm font-medium">{t(n.titleKey as TKey)}</span>
                    <span className="text-xs text-muted-foreground">{n.body}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {fmtDateTime(n.date)}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {(session?.name ?? "?").slice(0, 1)}
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-xs font-semibold">{session?.name}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {t(`role.${session?.role ?? "super_admin"}` as TKey)}
                    </span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col gap-1">
                  {session?.name}
                  <Badge variant="secondary" className="w-fit">
                    {t(`role.${session?.role ?? "super_admin"}` as TKey)}
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout}>
                  <LogOut className="size-4" /> {t("common.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {!online ? (
          <div className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive">
            <WifiOff className="size-3.5" /> {t("intake.offline")}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs text-muted-foreground" role="status"><span className="flex items-center gap-2"><Cloud className="size-3.5" />{saveStatus}</span>{!cloudUser ? <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs"><Link to="/">{t("cloud.signin")}</Link></Button> : null}</div>
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
  );
}
