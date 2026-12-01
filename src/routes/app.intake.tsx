import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Download } from "lucide-react";
import { PageHeader, EmptyState, StatusBadge } from "@/components/erp/bits";
import { FarmerIntakeForm } from "@/components/erp/FarmerIntakeForm";
import { FarmerDetails } from "@/components/erp/FarmerDetails";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useErp, useScoped } from "@/lib/erp-store";
import { canManageFarmers } from "@/lib/erp-rules";
import { useI18n } from "@/lib/i18n";
import { exportToCSV } from "@/lib/csv";
import { fmtDateTime, kg } from "@/lib/format";
import { receptionRows } from "@/lib/workspace-reports";
import { SendReport } from "@/components/erp/SendReport";
export const Route = createFileRoute("/app/intake")({ ssr: false, head: () => pageHead("Cherry Reception"), component: Intake });
function Intake() {
  const { t } = useI18n(); const { session,data,activePrice } = useErp(); const { intakes, farmers } = useScoped();
  const [search, setSearch] = useState(""); const [open, setOpen] = useState(false); const [farmerId, setFarmerId] = useState(""); const [selected, setSelected] = useState<string | null>(null);
  const farmer = farmers.find((f) => f.id === farmerId);
  const rows = intakes.filter((i) => !search || `${i.id} ${farmers.find((f) => f.id === i.farmerId)?.name}`.toLowerCase().includes(search.toLowerCase()));
  const exported = receptionRows(data,rows,session?.role ?? "intake_officer",activePrice);
  return <div><PageHeader title={t("intake.title")} subtitle={`${rows.length} · ${kg(rows.reduce((s,i) => s+i.netWeight,0))}`} actions={<><SendReport /><Button variant="outline" onClick={() => exportToCSV("cherry-reception", exported)}><Download className="size-4" />{t("common.export")}</Button>{canManageFarmers(session?.role) ? <Button onClick={() => setOpen(true)}><Plus className="size-4" />{t("intake.new")}</Button> : null}</>} />
    <Input aria-label={t("common.search")} className="mb-4 sm:max-w-xs" placeholder={t("common.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="overflow-x-auto">{!rows.length ? <EmptyState message={t("common.empty")} /> : <Table><TableHeader><TableRow><TableHead>ID</TableHead><TableHead>{t("common.date")}</TableHead><TableHead>{t("common.farmer")}</TableHead><TableHead>{t("coffee.good")} KG</TableHead><TableHead>{t("coffee.floaters")} KG</TableHead><TableHead>{t("common.status")}</TableHead></TableRow></TableHeader><TableBody>{rows.map((i) => <TableRow key={i.id}><TableCell className="text-xs">{i.id}</TableCell><TableCell className="whitespace-nowrap text-xs">{fmtDateTime(i.date)}</TableCell><TableCell><Button variant="link" className="h-auto p-0 whitespace-normal text-left" onClick={() => setSelected(i.farmerId)}>{farmers.find((f) => f.id === i.farmerId)?.name}</Button></TableCell><TableCell className="num">{i.goodKg ?? `${i.netWeight} (${t("coffee.legacy")})`}</TableCell><TableCell className="num">{i.floaterKg ?? "—"}</TableCell><TableCell><StatusBadge status={i.goodKg !== undefined && !i.pricedAt ? "warn" : "ok"} label={i.goodKg !== undefined && !i.pricedAt ? t("coffee.unpriced") : t("intake.saved")} /></TableCell></TableRow>)}</TableBody></Table>}</div>
    <FarmerDetails farmerId={selected} onClose={() => setSelected(null)} />
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{t("intake.new")}</DialogTitle></DialogHeader><Label>{t("common.farmer")}</Label><Select value={farmerId} onValueChange={setFarmerId}><SelectTrigger className="w-full"><SelectValue placeholder={t("common.farmer")} /></SelectTrigger><SelectContent>{farmers.filter((f) => f.status === "active").map((f) => <SelectItem key={f.id} value={f.id}>{f.name} · {f.id}</SelectItem>)}</SelectContent></Select>{farmer ? <FarmerIntakeForm key={farmer.id} farmer={farmer} onDone={() => setOpen(false)} /> : null}</DialogContent></Dialog>
  </div>;
}
