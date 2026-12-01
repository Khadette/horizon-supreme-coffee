import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Download, Eye, Wallet } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/page-head";
import { useErp,useScoped } from "@/lib/erp-store";
import { advanceBalance } from "@/lib/operations";
import { exportExcel } from "@/lib/excel";
import { rwf,kg,fmtDateTime } from "@/lib/format";
import { PageHeader,KpiCard } from "@/components/erp/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { ReportPreview,ReportTable } from "@/components/erp/ReportPreview";
import { FarmerDetails } from "@/components/erp/FarmerDetails";
export const Route = createFileRoute("/app/advances")({ ssr: false,head: () => pageHead("Farmer advances"),component: Advances });
function Advances() {
 const { data,session,addAdvance,saving } = useErp();const { farmers,advances,payouts } = useScoped();const [open,setOpen] = useState(false);const [farmerId,setFarmerId] = useState("");const [amount,setAmount] = useState("");const [note,setNote] = useState("");const [preview,setPreview] = useState(false);const [selected,setSelected] = useState<string | null>(null);
 if (session?.role !== "accountant" && session?.role !== "super_admin") return <p>Only the cashier and Super Admin can view advances.</p>;
 const balances = farmers.map((f) => ({ farmer: f.name,nationalId: f.nationalId || "Not provided",...advanceBalance(data,f.id) })).filter((r) => r.given > 0);
 const history = advances.map((a) => ({ farmer: farmers.find((f) => f.id === a.farmerId)?.name ?? "Unknown farmer",nationalId: farmers.find((f) => f.id === a.farmerId)?.nationalId || "Not provided",date: a.date,given: a.amount,recovered: a.settled,remaining: a.amount-a.settled,note: a.note }));
 const recovery = payouts.filter((p) => p.advanceDeduction > 0).map((p) => ({ farmer: farmers.find((f) => f.id === p.farmerId)?.name ?? "Unknown farmer",date: p.date,recovered: p.advanceDeduction,receipt: p.receiptNo }));
 const sections = [{ title: "Advance balances",rows: balances },{ title: "Advance history",rows: history },{ title: "Coffee used to repay advances",rows: recovery }];
 return <div className="space-y-6"><PageHeader title="Farmer advances" actions={<><Button variant="outline" onClick={() => setPreview(true)}><Eye className="size-4" />View report</Button><Button variant="outline" onClick={() => exportExcel("farmer-advances",sections)}><Download className="size-4" />Download Excel</Button><Button onClick={() => setOpen(true)}><Plus className="size-4" />Give advance</Button></>} /><div className="grid gap-4 sm:grid-cols-3"><KpiCard label="Money given" value={rwf(balances.reduce((s,r) => s+r.given,0))} icon={<Wallet className="size-4" />} /><KpiCard label="Recovered from coffee" value={rwf(balances.reduce((s,r) => s+r.recovered,0))} tone="success" /><KpiCard label="Still to recover" value={rwf(balances.reduce((s,r) => s+r.remaining,0))} tone="warning" /></div>
 <section className="space-y-3"><h2 className="font-semibold">Farmer balances</h2>{farmers.filter((f) => advanceBalance(data,f.id).given > 0).map((f) => { const b = advanceBalance(data,f.id);return <div key={f.id} className="grid gap-3 border-b py-4 sm:grid-cols-3"><div><Button variant="link" className="h-auto p-0" onClick={() => setSelected(f.id)}>{f.name}</Button><p className="text-xs text-muted-foreground">{f.nationalId || "No national ID yet"}</p></div><div className="text-sm"><p>Advance: <strong>{rwf(b.given)}</strong></p><p>Recovered: {rwf(b.recovered)}</p><p>Remaining: <strong>{rwf(b.remaining)}</strong></p></div><div className="text-sm text-muted-foreground"><p>At current prices (estimate)</p><p>Good cherries: {b.goodKgEstimate === null ? "Price not set" : kg(b.goodKgEstimate)}</p><p>Floaters only: {b.floaterKgEstimate === null ? "Price not set" : kg(b.floaterKgEstimate)}</p></div></div>; })}</section><ReportTable section={sections[1] ?? { title: "Advance history",rows: [] }} /><ReportPreview title="Farmer advances" sections={preview ? sections : null} onClose={() => setPreview(false)} /><FarmerDetails farmerId={selected} onClose={() => setSelected(null)} />
 <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Give farmer advance</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={async (e) => { e.preventDefault();const f = farmers.find((f) => f.id === farmerId);if (!f) return;try { await addAdvance({ farmerId:f.id,factoryId:f.factoryId,amount:Number(amount),note,date:new Date().toISOString() });setOpen(false);setAmount("");setNote("");toast.success("Advance saved"); } catch(err) { toast.error(err instanceof Error ? err.message : "Could not save advance"); } }}><Label>Farmer</Label><Select value={farmerId} onValueChange={setFarmerId}><SelectTrigger><SelectValue placeholder="Choose farmer" /></SelectTrigger><SelectContent>{farmers.filter((f) => f.status === "active").map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent></Select><Label htmlFor="advance-amount">Amount given (RWF)</Label><Input id="advance-amount" type="number" min="1" step="1" required value={amount} onChange={(e) => setAmount(e.target.value)} /><Label htmlFor="advance-note">Note</Label><Input id="advance-note" value={note} onChange={(e) => setNote(e.target.value)} /><Button disabled={!farmerId || saving}>Save advance</Button></form></DialogContent></Dialog></div>;
}
