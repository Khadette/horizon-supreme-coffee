import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, SectionCard, StatusBadge, EmptyState } from "@/components/erp/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useErp, useScoped } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { fmtDate, rwf } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/reconciliation")({
  ssr: false,
  head: () => pageHead("Cash Reconciliation"),
  component: Reconciliation,
});

function Reconciliation() {
  const { t } = useI18n();
  const { data, addReconciliation, session } = useErp();
  const { scope, reconciliations } = useScoped();

  const [opening, setOpening] = useState("500000");
  const [received, setReceived] = useState("800000");
  const [paid, setPaid] = useState("650000");
  const [actualClosing, setActualClosing] = useState("650000");

  const expected = (Number(opening) || 0) + (Number(received) || 0) - (Number(paid) || 0);
  const diff = (Number(actualClosing) || 0) - expected;

  const factoryName = (id: string) => data.factories.find((f) => f.id === id)?.name ?? id;
  const cashier = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;

  const submit = async () => {
    const factoryId = scope ?? data.factories[0]?.id;
    if (!factoryId) return;
    try { await addReconciliation({
      factoryId,
      date: new Date().toISOString(),
      openingCash: Number(opening) || 0,
      cashReceived: Number(received) || 0,
      cashPaid: Number(paid) || 0,
      actualClosing: Number(actualClosing) || 0,
      cashierId: session?.userId ?? "EMP-002",
    }); toast.success("Cash check saved"); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not save cash check"); }
  };

  return (
    <div>
      <PageHeader title={t("nav.reconciliation")} />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title={t("rec.submit")} className="lg:col-span-1">
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>{t("rec.opening")}</Label>
              <Input type="number" value={opening} onChange={(e) => setOpening(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("rec.received")}</Label>
              <Input type="number" value={received} onChange={(e) => setReceived(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("rec.paidOut")}</Label>
              <Input type="number" value={paid} onChange={(e) => setPaid(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("rec.actual")}</Label>
              <Input type="number" value={actualClosing} onChange={(e) => setActualClosing(e.target.value)} />
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
              <span>{t("rec.expected")}</span>
              <span className="num font-semibold">{rwf(expected)}</span>
            </div>
            <div className="flex items-center justify-between p-3 text-sm">
              <span>{t("rec.difference")}</span>
              <StatusBadge
                status={diff === 0 ? "ok" : "bad"}
                label={diff === 0 ? t("rec.balanced") : `${rwf(Math.abs(diff))} ${diff > 0 ? "+" : "−"}`}
              />
            </div>
            <Button className="w-full" onClick={submit}>
              {t("rec.submit")}
            </Button>
          </div>
        </SectionCard>

        <SectionCard title={t("reports.reconciliation")} className="lg:col-span-2">
          {reconciliations.length === 0 ? (
            <EmptyState message={t("common.empty")} />
          ) : (
            <div className="-m-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.date")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("common.factory")}</TableHead>
                    <TableHead className="num">{t("rec.opening")}</TableHead>
                    <TableHead className="num">{t("rec.received")}</TableHead>
                    <TableHead className="num">{t("rec.paidOut")}</TableHead>
                    <TableHead className="num">{t("rec.actual")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="hidden lg:table-cell">{t("pay.cashier")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reconciliations.slice(0, 25).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="num text-xs">{fmtDate(r.date)}</TableCell>
                      <TableCell className="hidden text-sm md:table-cell">{factoryName(r.factoryId)}</TableCell>
                      <TableCell className="num text-sm">{rwf(r.openingCash)}</TableCell>
                      <TableCell className="num text-sm">{rwf(r.cashReceived)}</TableCell>
                      <TableCell className="num text-sm">{rwf(r.cashPaid)}</TableCell>
                      <TableCell className="num text-sm font-medium">{rwf(r.actualClosing)}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={r.status === "balanced" ? "ok" : "bad"}
                          label={r.status === "balanced" ? t("rec.balanced") : t("rec.variance")}
                        />
                      </TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{cashier(r.cashierId)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
