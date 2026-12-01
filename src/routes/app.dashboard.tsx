import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import {
  Banknote,
  Coffee,
  FlaskConical,
  Users,
} from "lucide-react";
import { KpiCard, PageHeader, SectionCard, StatusBadge } from "@/components/erp/bits";
import { useErp, useScoped, farmerTotals } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { fmtTime, kg, rwf } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/app/dashboard")({
  ssr: false,
  head: () => pageHead("Dashboard"),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useI18n();
  const { data, activePrice, session } = useErp();
  const { scope, intakes, farmers, payouts, advances, batches, auditLogs } = useScoped();

  const received = intakes.reduce((s, i) => s + i.netWeight, 0);
  const paid = payouts.reduce((s, p) => s + p.cashPaid, 0);
  const advanceOpen = advances.reduce((s, a) => s + (a.amount - a.settled), 0);
  const outstanding = farmers.reduce((s, f) => s + farmerTotals(f.id, data, activePrice).outstanding, 0);
  const flour = batches.reduce((s, b) => s + (b.actualOutputKg ?? 0), 0);

  // last 14 days intake trend
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10);
    const total = intakes
      .filter((x) => x.date.slice(0, 10) === day)
      .reduce((s, x) => s + x.netWeight, 0);
    return { day, total };
  });
  const maxDay = Math.max(...days.map((d) => d.total), 1);

  const byFactory = data.factories.map((f) => ({
    name: f.name,
    kg: intakes.filter((i) => i.factoryId === f.id).reduce((s, i) => s + i.netWeight, 0),
  }));
  const maxFactory = Math.max(...byFactory.map((f) => f.kg), 1);

  return (
    <div>
      <PageHeader
        title={t("nav.dashboard")}
        subtitle={`${session?.name ?? ""} · ${scope ? data.factories.find((f) => f.id === scope)?.name ?? "" : t("common.allFactories")}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("kpi.coffeeReceived")} value={kg(received)} icon={<Coffee className="size-4" />} hint={`${intakes.length} ${t("intake.title").toLowerCase()}`} />
        <KpiCard label={t("kpi.farmers")} value={String(farmers.length)} icon={<Users className="size-4" />} />
        <KpiCard label={t("kpi.paid")} value={rwf(paid)} icon={<Banknote className="size-4" />} tone="success" />
        <KpiCard label={t("kpi.outstanding")} value={rwf(outstanding)} icon={<Banknote className="size-4" />} tone={outstanding > 0 ? "warning" : "default"} hint={`${rwf(advanceOpen)} ${t("kpi.advances").toLowerCase()}`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <SectionCard title={t("chart.intakeTrend")} className="lg:col-span-2">
          <div className="flex h-40 items-end gap-1.5">
            {days.map((d) => (
              <div key={d.day} className="group relative flex-1">
                <div
                  className="rounded-t bg-primary/70 transition-colors group-hover:bg-primary"
                  style={{ height: `${Math.max((d.total / maxDay) * 140, 3)}px` }}
                />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-1.5 py-0.5 text-[10px] text-background group-hover:block">
                  {d.day.slice(5)} · {kg(d.total)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            <span>{days[0]!.day.slice(5)}</span>
            <span>{days[days.length - 1]!.day.slice(5)}</span>
          </div>
        </SectionCard>

        <SectionCard title={t("chart.factoryCompare")}>
          <div className="space-y-3">
            {byFactory.map((f) => (
              <div key={f.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="truncate pr-2 font-medium">{f.name}</span>
                  <span className="num text-muted-foreground">{f.kg.toLocaleString()}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(f.kg / maxFactory) * 100}%` }} />
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
              <FlaskConical className="size-4" />
              {t("kpi.flour")}: <span className="num font-medium text-foreground">{kg(flour)}</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title={t("audit.title")} className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.date")}</TableHead>
              <TableHead>{t("audit.user")}</TableHead>
              <TableHead>{t("audit.action")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("audit.module")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {auditLogs.slice(0, 6).map((l) => (
              <TableRow key={l.id}>
                <TableCell className="num text-xs">{fmtTime(l.date)}</TableCell>
                <TableCell className="text-sm">{l.user}</TableCell>
                <TableCell className="text-sm">{l.action}</TableCell>
                <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{l.module}</TableCell>
                <TableCell>
                  <StatusBadge status="muted" label={l.record} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </div>
  );
}
