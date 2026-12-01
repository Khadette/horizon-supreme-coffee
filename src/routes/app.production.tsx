import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useErp, useScoped, batchMath } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { exportToCSV } from "@/lib/csv";
import { fmtDate, kg, rwf } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/production")({
  ssr: false,
  head: () => pageHead("Production"),
  component: Production,
});

function Production() {
  const { t } = useI18n();
  const { data, addBatch, completeBatch, session } = useErp();
  const { scope, batches } = useScoped();
  const isAdmin = session?.role === "super_admin";

  const [open, setOpen] = useState(false);
  const [factoryId, setFactoryId] = useState(scope ?? data.factories[0]?.id ?? "");
  const [inputKg, setInputKg] = useState("1500");
  const [yieldRate, setYieldRate] = useState("0.18");

  const [recordFor, setRecordFor] = useState<string | null>(null);
  const [actual, setActual] = useState("");

  const done = batches.filter((b) => b.status === "completed");
  const input = batches.reduce((s, b) => s + b.inputKg, 0);
  const expected = batches.reduce((s, b) => s + batchMath(b).expected, 0);
  const output = batches.reduce((s, b) => s + (b.actualOutputKg ?? 0), 0);
  const variance = output - done.reduce((s, b) => s + batchMath(b).expected, 0);

  const manager = (id: string) => data.employees.find((e) => e.id === id)?.name ?? id;
  const factoryName = (id: string) => data.factories.find((f) => f.id === id)?.name ?? id;

  const create = async () => {
    try { await addBatch({
      factoryId,
      date: new Date().toISOString(),
      inputKg: Number(inputKg) || 0,
      peelingKg: Math.round((Number(inputKg) || 0) * 0.94),
      yieldRate: Number(yieldRate) || 0.18,
      actualOutputKg: null,
      managerId: session?.userId ?? "EMP-004",
    }); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not save batch"); return; }
    setOpen(false);
  };

  const record = async () => {
    try { if (recordFor) await completeBatch(recordFor, Number(actual) || 0); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not save output"); return; }
    setRecordFor(null);
    setActual("");
  };

  return (
    <div>
      <PageHeader
        title={t("prod.title")}
        subtitle={scope ? factoryName(scope) : t("common.allFactories")}
        actions={
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="size-4" />
            {t("prod.newBatch")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("kpi.input")} value={kg(input)} />
        <KpiCard label={t("kpi.expected")} value={kg(Math.round(expected))} />
        <KpiCard label={t("kpi.actual")} value={kg(Math.round(output))} tone="success" />
        <KpiCard
          label={t("kpi.variance")}
          value={rwf(0).replace(/[\d,]+ RWF/, `${variance >= 0 ? "+" : ""}${Math.round(variance)}`) }
          hint={variance >= 0 ? t("prod.above") : t("prod.below")}
          tone={variance >= 0 ? "success" : "destructive"}
        />
      </div>

      <div className="mt-4 mb-4 flex justify-end">
        <Button
          variant="outline"
          onClick={() =>
            exportToCSV(
              "production-batches",
              batches.map((b) => ({
                id: b.id,
                factory: factoryName(b.factoryId),
                date: b.date,
                inputKg: b.inputKg,
                peelingKg: b.peelingKg,
                yieldRate: b.yieldRate,
                actualOutputKg: b.actualOutputKg,
                manager: manager(b.managerId),
                status: b.status,
              })),
            )
          }
        >
          {t("common.export")}
        </Button>
      </div>

      <SectionCard title={t("prod.history")}>
        {batches.length === 0 ? (
          <EmptyState message={t("common.empty")} />
        ) : (
          <div className="-m-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("prod.batch")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("common.factory")}</TableHead>
                  <TableHead>{t("common.date")}</TableHead>
                  <TableHead className="num">{t("kpi.input")}</TableHead>
                  <TableHead className="num hidden sm:table-cell">{t("prod.peeling")}</TableHead>
                  <TableHead className="num">{t("kpi.actual")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  <TableHead>{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.slice(0, 40).map((b) => {
                  const m = batchMath(b);
                  return (
                    <TableRow key={b.id}>
                      <TableCell className="num text-xs">{b.id}</TableCell>
                      <TableCell className="hidden text-sm md:table-cell">{factoryName(b.factoryId)}</TableCell>
                      <TableCell className="num text-xs">{fmtDate(b.date)}</TableCell>
                      <TableCell className="num text-sm">{b.inputKg}</TableCell>
                      <TableCell className="num hidden text-sm sm:table-cell">{b.peelingKg}</TableCell>
                      <TableCell className="num text-sm">
                        {b.actualOutputKg === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className={m.variance !== null && m.variance < 0 ? "font-medium text-destructive" : "font-medium"}>
                            {b.actualOutputKg}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={b.status === "completed" ? "ok" : "warn"}
                          label={b.status === "completed" ? t("common.paid").replace(/.*/, b.status) : b.status}
                        />
                      </TableCell>
                      <TableCell>
                        {b.status === "active" ? (
                          <Button size="sm" variant="outline" onClick={() => { setRecordFor(b.id); setActual(String(Math.round(m.expected))); }}>
                            {t("prod.recordOutput")}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("prod.newBatch")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {isAdmin || !scope ? (
              <div className="space-y-2">
                <Label>{t("common.factory")}</Label>
                <Select value={factoryId} onValueChange={setFactoryId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.factories.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{t("kpi.input")}</Label>
                <Input type="number" value={inputKg} onChange={(e) => setInputKg(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("prod.yield")}</Label>
                <Input type="number" step="0.01" value={yieldRate} onChange={(e) => setYieldRate(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("kpi.expected")}: {kg(Math.round((Number(inputKg) || 0) * (Number(yieldRate) || 0)))}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={create}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={recordFor !== null} onOpenChange={(o) => !o && setRecordFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("prod.recordOutput")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("kpi.actual")}</Label>
              <Input type="number" value={actual} onChange={(e) => setActual(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecordFor(null)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={record}>{t("common.confirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
