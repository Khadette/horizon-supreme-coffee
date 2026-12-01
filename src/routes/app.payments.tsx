import { AccountantPricing } from "@/components/erp/AccountantPricing";
import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Banknote } from "lucide-react";
import { KpiCard, PageHeader, SectionCard, StatusBadge, EmptyState } from "@/components/erp/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useErp, useScoped } from "@/lib/erp-store";
import { FarmerDetails } from "@/components/erp/FarmerDetails";
import { canPay, pendingBalance } from "@/lib/erp-rules";
import { useI18n } from "@/lib/i18n";
import { exportToCSV } from "@/lib/csv";
import { fmtDate, kg, rwf } from "@/lib/format";
import { SendReport } from "@/components/erp/SendReport";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

export const Route = createFileRoute("/app/payments")({
  ssr: false,
  head: () => pageHead("Farmer Payments"),
  component: Payments,
});

function Payments() {
  const { t } = useI18n();
  const { data, addPayout, activePrice, session } = useErp();
  const { intakes, farmers, advances, payouts } = useScoped();

  const [selected, setSelected] = useState<string | null>(null);
  const [cash, setCash] = useState("");
  const [payFor, setPayFor] = useState<string | null>(null);
  const [deduction, setDeduction] = useState("0");

  const unpaidByFarmer = useMemo(() => {
    return farmers.map((f) => { const b = pendingBalance(f.id, data, activePrice); return { farmer: f, ...b }; }).filter((u) => u.gross > 0);
  }, [data, farmers, activePrice]);

  const today = new Date().toISOString().slice(0, 10);
  const totalPaid = payouts.reduce((s, p) => s + p.cashPaid, 0);
  const todayPaid = payouts.filter((p) => p.date.slice(0, 10) === today).reduce((s, p) => s + p.cashPaid, 0);

  const farmerName = (id: string) => farmers.find((f) => f.id === id)?.name ?? id;
  const cashier = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;

  const current = payFor ? unpaidByFarmer.find((u) => u.farmer.id === payFor) : null;
  const ded = Number(deduction);
  const paidCash = Number(cash);
  const valid = !!current && canPay(session?.role) && cash !== "" && Number.isInteger(paidCash) && Number.isInteger(ded) && paidCash >= 0 && ded >= 0 && ded <= current.openAdvance && paidCash + ded > 0 && paidCash + ded <= current.gross;
  const payable = current ? Math.max(current.gross - ded, 0) : 0;

  const confirmPay = async () => {
    if (!current || !valid) return;
    try { await addPayout({
      farmerId: current.farmer.id,
      factoryId: current.farmer.factoryId,
      date: new Date().toISOString(),
      intakeIds: current.intakes.map((i) => i.id),
      grossAmount: Math.round(current.gross),
      advanceDeduction: Math.min(ded, Math.round(current.gross)),
      cashPaid: paidCash,
      cashierId: session?.userId ?? "EMP-002",
    }); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save payment"); return; }
    setPayFor(null);
    setDeduction("0");
  };

  return (
    <div>
      <PageHeader title={t("pay.title")} actions={<><Button variant="outline" asChild><Link to="/app/advances">Farmer advances</Link></Button><SendReport /></>} />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label={t("kpi.paid")} value={rwf(totalPaid)} tone="success" />
        <KpiCard label={t("kpi.todayPayments")} value={rwf(todayPaid)} />
        <KpiCard label={t("pay.unpaid")} value={String(unpaidByFarmer.length)} hint={t("common.farmer")} tone={unpaidByFarmer.length ? "warning" : "default"} />
      </div>

      <AccountantPricing />
      <SectionCard title={t("pay.unpaid")} className="mt-4">
        {unpaidByFarmer.length === 0 ? (
          <EmptyState message={t("common.empty")} />
        ) : (
          <div className="-m-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.farmer")}</TableHead>
                  <TableHead className="num">{t("common.weight")}</TableHead>
                  <TableHead className="num">{t("pay.gross")}</TableHead>
                  <TableHead className="num hidden sm:table-cell">{t("pay.deduction")}</TableHead>
                  <TableHead className="num">{t("pay.payable")}</TableHead>
                  <TableHead>{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {unpaidByFarmer.map((u) => (
                  <TableRow key={u.farmer.id}>
                    <TableCell>
                      <Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={() => setSelected(u.farmer.id)}>{u.farmer.name}</Button>
                      <span className="num block text-xs text-muted-foreground">{u.farmer.id}</span>
                    </TableCell>
                    <TableCell className="num text-sm">{kg(u.intakes.reduce((s, i) => s + i.netWeight, 0))}</TableCell>
                    <TableCell className="num text-sm">{rwf(u.gross)}</TableCell>
                    <TableCell className="num hidden text-sm text-muted-foreground sm:table-cell">{rwf(u.openAdvance)}</TableCell>
                    <TableCell className="num text-sm font-semibold">{rwf(u.gross - u.openAdvance)}</TableCell>
                    <TableCell>
                      <Button size="sm" disabled={!canPay(session?.role)} onClick={() => { setPayFor(u.farmer.id); setDeduction(String(Math.round(u.openAdvance))); setCash(String(Math.round(u.gross - u.openAdvance))); }}>
                        <Banknote className="size-4" />
                        {t("pay.cash")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <SectionCard title={t("pay.recent")} className="mt-4">
        {payouts.length === 0 ? (
          <EmptyState message={t("common.empty")} />
        ) : (
          <div className="-m-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("pay.receiptNo")}</TableHead>
                  <TableHead>{t("common.date")}</TableHead>
                  <TableHead>{t("common.farmer")}</TableHead>
                  <TableHead className="num">{t("pay.gross")}</TableHead>
                  <TableHead className="num hidden sm:table-cell">{t("pay.deduction")}</TableHead>
                  <TableHead className="num">{t("pay.cash")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("pay.cashier")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payouts.slice(0, 30).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="num text-xs font-medium">{p.receiptNo}</TableCell>
                    <TableCell className="num text-xs">{fmtDate(p.date)}</TableCell>
                    <TableCell className="text-sm"><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={() => setSelected(p.farmerId)}>{farmerName(p.farmerId)}</Button></TableCell>
                    <TableCell className="num text-sm">{rwf(p.grossAmount)}</TableCell>
                    <TableCell className="num hidden text-sm text-muted-foreground sm:table-cell">{rwf(p.advanceDeduction)}</TableCell>
                    <TableCell className="num text-sm font-semibold">{rwf(p.cashPaid)}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{cashier(p.cashierId)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <FarmerDetails farmerId={selected} onClose={() => setSelected(null)} />
      <Dialog open={!!current} onOpenChange={(o) => !o && setPayFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("pay.receipt")}</DialogTitle>
          </DialogHeader>
          {current ? (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border p-3 text-sm">
                <p className="font-semibold">{current.farmer.name}</p>
                <p className="num text-xs text-muted-foreground">
                  {current.farmer.id} · {current.intakes.length} × {t("intake.title")} · {kg(current.intakes.reduce((s, i) => s + i.netWeight, 0))}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">{t("pay.gross")}</p>
                  <p className="num font-semibold">{rwf(current.gross)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("pay.deduction")}</p>
                  <Input aria-label={t("pay.deduction")} min="0" max={current.openAdvance} type="number" value={deduction} onChange={(e) => setDeduction(e.target.value)} className="mt-1 h-8" />
                </div>
              </div>
              <div className="space-y-2"><Label htmlFor="cash-paid">{t("pay.cash")} (RWF)</Label><Input id="cash-paid" type="number" min="0" max={payable} step="1" value={cash} onChange={(e) => setCash(e.target.value)} /></div>
              {!valid ? <p className="text-sm text-destructive">{t("pay.invalid")}</p> : null}
              <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                <span className="text-sm font-medium">{t("pay.payable")}</span>
                <span className="num text-lg font-bold">{rwf(payable)}</span>
              </div>
              <div className="flex justify-between text-sm"><span>{t("pay.remaining")}</span><span className="num font-semibold">{rwf(Math.max(current.gross - ded - paidCash, 0))}</span></div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayFor(null)}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!valid} onClick={confirmPay}>{t("common.confirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
