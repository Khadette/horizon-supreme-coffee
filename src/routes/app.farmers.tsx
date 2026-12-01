import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, UserMinus, RotateCcw } from "lucide-react";
import { PageHeader, SectionCard, StatusBadge, EmptyState } from "@/components/erp/bits";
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
import { useErp, useScoped, farmerTotals } from "@/lib/erp-store";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FarmerDetails } from "@/components/erp/FarmerDetails";
import { canManageFarmers } from "@/lib/erp-rules";
import { useI18n, type TKey } from "@/lib/i18n";
import { exportToCSV } from "@/lib/csv";
import { fmtDate, kg, rwf } from "@/lib/format";

export const Route = createFileRoute("/app/farmers")({
  ssr: false,
  head: () => pageHead("Farmer Management"),
  component: Farmers,
});

function Farmers() {
  const { t } = useI18n();
  const { data, addFarmer, activePrice, session, deactivate, reactivate } = useErp();
  const { scope, farmers } = useScoped();
  const showMoney = session?.role !== "intake_officer";
  const isAdmin = session?.role === "super_admin";

  const canManage = canManageFarmers(session?.role);
  const [selected, setSelected] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [factoryId, setFactoryId] = useState(scope ?? data.factories[0]?.id ?? "");

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return farmers.filter((f) => filter === "all" || f.status === filter)
      .map((f) => ({ f, tot: farmerTotals(f.id, data, activePrice) }))
      .filter(({ f }) => !q || f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || f.phone.includes(q) || f.nationalId?.toLowerCase().includes(q));
  }, [farmers, data, activePrice, search, filter]);

  const register = async () => {
    const targetFactory = isAdmin ? factoryId : (scope ?? data.factories[0]?.id);
    if (!name.trim() || !targetFactory || !canManage) return;
    try { await addFarmer({
      nationalId: nationalId.trim(),
      name: name.trim(),
      phone: phone.trim() || "+250 …",
      location: location.trim() || "—",
      factoryId: targetFactory,
    }); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save farmer"); return; }
    setNationalId("");
    setName("");
    setPhone("");
    setLocation("");
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        title={t("farmers.title")}
        subtitle={`${farmers.length} ${t("common.farmer").toLowerCase()}`}
        actions={
          canManage ? <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="size-4" />
            {t("farmers.new")}
          </Button> : null
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={t("common.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Button
          variant="outline"
          className="sm:ml-auto"
          onClick={() =>
            exportToCSV(
              "farmers",
              rows.map(({ f, tot }) => ({
                farmer: f.name,
                nationalId: f.nationalId ?? "",
                phone: f.phone,
                location: f.location,
                date: f.joinedAt,
                goodKg: tot.intakes.reduce((sum,i) => sum+(i.goodKg ?? 0),0),
                floaterKg: tot.intakes.reduce((sum,i) => sum+(i.floaterKg ?? 0),0),
                totalKg: tot.weight,
                ...(showMoney ? { totalEarnings: Math.round(tot.earnings), totalPaid: tot.paid, outstanding: Math.round(tot.outstanding) } : {}),
                status: f.status,
              })),
            )
          }
        >
          {t("common.export")}
        </Button>
      </div>

      <Tabs value={filter} onValueChange={setFilter} className="mb-4"><TabsList><TabsTrigger value="active">{t("common.active")}</TabsTrigger><TabsTrigger value="inactive">{t("common.inactive")}</TabsTrigger><TabsTrigger value="all">{t("common.all")}</TabsTrigger></TabsList></Tabs>
      <SectionCard title={t("farmers.title")}>
        {rows.length === 0 ? (
          <EmptyState message={t("common.empty")} />
        ) : (
          <div className="-m-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("farmers.nationalId")}</TableHead>
                  <TableHead>{t("farmers.profile")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("common.phone")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("common.location")}</TableHead>
                  <TableHead className="num">{t("farmers.delivered")}</TableHead>
                  {showMoney ? <TableHead className="num">{t("farmers.earnings")}</TableHead> : null}
                  {showMoney ? <TableHead className="num">{t("farmers.totalPaid")}</TableHead> : null}
                  {showMoney ? <TableHead className="num">{t("farmers.balance")}</TableHead> : null}
                  <TableHead>{t("common.status")}</TableHead>
                   <TableHead>{t("common.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, 60).map(({ f, tot }) => (
                  <TableRow key={f.id}>
                    <TableCell className="num text-xs">{f.nationalId ?? "—"}<span className="block text-muted-foreground">{f.id}</span></TableCell>
                    <TableCell>
                      <Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={() => setSelected(f.id)}>{f.name}</Button>
                      <span className="block text-xs text-muted-foreground">{fmtDate(f.joinedAt)}</span>
                    </TableCell>
                    <TableCell className="num hidden text-xs md:table-cell">{f.phone}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{f.location}</TableCell>
                    <TableCell className="num text-sm">{kg(tot.weight)}</TableCell>
                    {showMoney ? <TableCell className="num text-sm">{rwf(tot.earnings)}</TableCell> : null}
                    {showMoney ? <TableCell className="num text-sm">{rwf(tot.paid)}</TableCell> : null}
                    {showMoney ? <TableCell className="num text-sm font-medium">{rwf(tot.outstanding)}</TableCell> : null}
                    <TableCell>
                      <StatusBadge
                        status={f.status === "active" ? "ok" : "muted"}
                        label={f.status === "active" ? t("common.active") : t("common.inactive")}
                      />
                    </TableCell>
                    <TableCell>{canManage ? <Button variant="ghost" size="icon" title={t(f.status === "active" ? "farmers.remove" : "farmers.reactivate")} aria-label={t(f.status === "active" ? "farmers.remove" : "farmers.reactivate")} onClick={async () => { if (f.status === "inactive") { try { await reactivate(f.id); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not update farmer"); } } else { setRemoveId(f.id); setReason(""); setNotes(""); } }}>{f.status === "active" ? <UserMinus className="size-4" /> : <RotateCcw className="size-4" />}</Button> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <FarmerDetails farmerId={selected} onClose={() => setSelected(null)} />
      <Dialog open={removeId !== null} onOpenChange={(o) => !o && setRemoveId(null)}>
        <DialogContent><DialogHeader><DialogTitle>{t("farmers.remove")}</DialogTitle></DialogHeader>
          <p className="text-sm font-medium">{farmers.find((f) => f.id === removeId)?.name}</p>
          <Label>{t("farmers.reason")}</Label><Select value={reason} onValueChange={setReason}><SelectTrigger><SelectValue placeholder={t("farmers.reason")} /></SelectTrigger><SelectContent>{["stopped", "moved", "cooperative", "policy", "deceased", "other"].map((key) => <SelectItem value={key} key={key}>{t(`farmers.${key}` as TKey)}</SelectItem>)}</SelectContent></Select>
          <Label htmlFor="removal-notes">{t("farmers.notes")}</Label><Textarea id="removal-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <DialogFooter><Button variant="outline" onClick={() => setRemoveId(null)}>{t("common.cancel")}</Button><Button variant="destructive" disabled={!reason || (reason === "other" && !notes.trim())} onClick={async () => { if (!removeId) return; try { await deactivate(removeId, t(`farmers.${reason}` as TKey), notes); setRemoveId(null); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not update farmer"); } }}>{t("common.confirm")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("farmers.new")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("farmers.profile")}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Mukamana Diane" />
            </div>
<div className="space-y-2"><Label htmlFor="farmer-national-id">{t("farmers.nationalId")} (optional)</Label><Input id="farmer-national-id" maxLength={80} value={nationalId} onChange={(e) => setNationalId(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{t("common.phone")}</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+250 …" />
              </div>
              <div className="space-y-2">
                <Label>{t("common.location")}</Label>
                <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kinyinya, Gasabo" />
              </div>
            </div>
            {isAdmin ? (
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!name.trim()} onClick={register}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
