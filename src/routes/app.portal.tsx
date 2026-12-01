import { intakeAmount } from "@/lib/coffee-operations";
import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Coffee, Wallet } from "lucide-react";
import { KpiCard, PageHeader, SectionCard, StatusBadge, EmptyState } from "@/components/erp/bits";
import { useErp, farmerTotals } from "@/lib/erp-store";
import { useI18n, type TKey } from "@/lib/i18n";
import { fmtDate, kg, rwf } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/app/portal")({
  ssr: false,
  head: () => pageHead("Farmer Portal"),
  component: Portal,
});

function Portal() {
  const { t } = useI18n();
  const { data, session, activePrice } = useErp();

  const farmer = data.farmers.find((f) => f.id === session?.farmerId) ?? data.farmers[0];
  if (!farmer) return <EmptyState message={t("common.empty")} />;

  const tot = farmerTotals(farmer.id, data, activePrice);

  return (
    <div>
      <PageHeader
        title={farmer.name}
        subtitle={`${farmer.id} · ${farmer.phone} · ${farmer.location}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("portal.sold")} value={kg(tot.weight)} icon={<Coffee className="size-4" />} hint={`${tot.intakes.length} ×`} />
        <KpiCard label={t("portal.earnings")} value={rwf(tot.earnings)} icon={<Banknote className="size-4" />} />
        <KpiCard label={t("portal.paid")} value={rwf(tot.paid)} icon={<Banknote className="size-4" />} tone="success" />
        <KpiCard
          label={t("portal.balance")}
          value={rwf(tot.outstanding)}
          icon={<Wallet className="size-4" />}
          tone={tot.outstanding > 0 ? "warning" : "default"}
        />
      </div>

      <SectionCard title={t("farmers.sales")} className="mt-4">
        {tot.intakes.length === 0 ? (
          <EmptyState message={t("common.empty")} />
        ) : (
          <div className="-m-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.date")}</TableHead>
                  <TableHead className="num">{t("intake.net")}</TableHead>
                  <TableHead>{t("common.grade")}</TableHead>
                  <TableHead className="num">{t("common.amount")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tot.intakes.slice(0, 25).map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="num text-xs">{fmtDate(i.date)}</TableCell>
                    <TableCell className="num text-sm font-medium">{i.netWeight}</TableCell>
                    <TableCell>
                      <StatusBadge status={i.grade === "A" ? "ok" : i.grade === "B" ? "warn" : "muted"} label={i.grade} />
                    </TableCell>
                    <TableCell className="num text-sm">{rwf(intakeAmount(i, activePrice))}</TableCell>
                    <TableCell>
                      <StatusBadge
                        status={i.status === "paid" ? "ok" : "warn"}
                        label={i.status === "paid" ? t("common.paid") : t("common.pending")}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard title={t("farmers.payments")}>
          {tot.payouts.length === 0 ? (
            <EmptyState message={t("common.empty")} />
          ) : (
            <div className="space-y-3">
              {tot.payouts.slice(0, 10).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="num text-sm font-medium">{p.receiptNo}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(p.date)}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-sm font-semibold">{rwf(p.cashPaid)}</p>
                    {p.advanceDeduction > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t("pay.deduction")}: {rwf(p.advanceDeduction)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title={t("farmers.advances")}>
          {tot.advances.length === 0 ? (
            <EmptyState message={t("common.empty")} />
          ) : (
            <div className="space-y-3">
              {tot.advances.slice(0, 10).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="num text-sm font-medium">{rwf(a.amount)}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(a.date)}</p>
                  </div>
                  <StatusBadge
                    status={a.settled >= a.amount ? "ok" : "warn"}
                    label={a.settled >= a.amount ? t("common.paid") : (t("common.pending") as TKey)}
                  />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
