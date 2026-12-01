import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useErp, farmerTotals } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { fmtDateTime, kg, rwf } from "@/lib/format";
import { useState } from "react";
import { Plus, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FarmerIntakeForm } from "./FarmerIntakeForm";
import { FarmerEditForm } from "./FarmerEditForm";
import { canManageFarmers, intakeRemaining } from "@/lib/erp-rules";
import { intakeAmount, isReceptionist } from "@/lib/coffee-operations";
import { exportToCSV } from "@/lib/csv";
export function FarmerDetails({ farmerId, onClose }: { farmerId: string | null; onClose: () => void }) {
  const { data, activePrice, session } = useErp(); const { t } = useI18n(); const [adding, setAdding] = useState(false); const [editing,setEditing] = useState(false);
  const farmer = data.farmers.find((f) => f.id === farmerId); if (!farmer) return null;
  const money = !isReceptionist(session?.role);
  const receive = canManageFarmers(session?.role) && farmer.status === "active" && (session?.role === "super_admin" || session?.factoryId === farmer.factoryId);
  const totals = farmerTotals(farmer.id, data, activePrice);
  return <Dialog open onOpenChange={(o) => { if (!o) { setAdding(false); onClose(); } }}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{farmer.name}</DialogTitle></DialogHeader>
    <div className="text-sm text-muted-foreground">{farmer.id} · {t("farmers.nationalId")}: {farmer.nationalId ?? "—"} · {farmer.phone} · {farmer.location}</div>
    {canManageFarmers(session?.role) ? <Button variant="outline" className="self-start" onClick={() => setEditing(!editing)}>Edit farmer details</Button> : null}
    {editing ? <FarmerEditForm farmer={farmer} onDone={() => setEditing(false)} /> : null}
    <dl className="grid grid-cols-2 gap-3 border-y py-4 text-sm"><div><dt>{t("farmers.delivered")}</dt><dd className="num text-lg font-semibold">{kg(totals.weight)}</dd></div>{money ? <><div><dt>{t("farmers.earnings")}</dt><dd className="num text-lg font-semibold">{rwf(totals.earnings)}</dd></div><div><dt>{t("farmers.balance")}</dt><dd className="num text-lg font-semibold">{rwf(totals.outstanding)}</dd></div><div><dt>{t("pay.cash")}</dt><dd className="num text-lg font-semibold">{rwf(totals.paid)}</dd></div></> : null}</dl>
    {farmer.removal ? <div className="text-sm"><p>{t("farmers.reason")}: {farmer.removal.reason}</p><p>{farmer.removal.notes}</p><p className="text-xs text-muted-foreground">{farmer.removal.officerName} · {fmtDateTime(farmer.removal.date)}</p></div> : null}
    <div className="flex flex-wrap gap-2">{receive ? <Button disabled={adding} onClick={() => setAdding(true)}><Plus className="size-4" />{t("intake.new")}</Button> : null}<Button variant="outline" disabled={!totals.intakes.length} onClick={() => exportToCSV(`farmer-${farmer.id}`, totals.intakes.map((i) => ({ id: i.id, farmer: farmer.name, nationalId: farmer.nationalId ?? "", date: i.date, goodKg: i.goodKg ?? null, floaterKg: i.floaterKg ?? null, legacyKg: i.goodKg === undefined ? i.netWeight : null, ...(money ? { goodPrice: i.goodPrice ?? null, floaterPrice: i.floaterPrice ?? null, amountRWF: intakeAmount(i, activePrice), remainingRWF: intakeRemaining(i.id, data, activePrice) } : {}) })))}><Download className="size-4" />{t("intake.accountantReport")}</Button></div>
    {adding && receive ? <FarmerIntakeForm key={farmer.id} farmer={farmer} onDone={() => setAdding(false)} /> : null}
    <h3 className="font-semibold text-sm">{t("farmers.sales")}</h3>
    {totals.intakes.map((i) => <div key={i.id} className="border-b py-3 text-sm space-y-1"><p className="font-medium">{i.id}</p><p className="text-xs text-muted-foreground">{fmtDateTime(i.date)} · {data.employees.find((e) => e.id === i.employeeId)?.name}</p>{i.goodKg !== undefined ? <p>{t("coffee.good")}: {kg(i.goodKg)} · {t("coffee.floaters")}: {kg(i.floaterKg ?? 0)}</p> : <p>{t("coffee.legacy")}: {kg(i.netWeight)} · {i.grade} · {i.moisture}%</p>}{money ? <p className="num font-semibold">{i.goodKg !== undefined && !i.pricedAt ? t("coffee.unpriced") : rwf(intakeAmount(i, activePrice))} · {t("pay.remaining")}: {rwf(intakeRemaining(i.id, data, activePrice))}</p> : null}</div>)}
    {money ? <><h3 className="font-semibold text-sm">{t("farmers.payments")}</h3>{totals.payouts.map((p) => <div key={p.id} className="border-b py-2 text-sm"><p>{p.receiptNo} · {rwf(p.cashPaid)}</p><p>{t("pay.deduction")}: {rwf(p.advanceDeduction)}</p><p className="text-xs text-muted-foreground">{fmtDateTime(p.date)}</p></div>)}<h3 className="font-semibold text-sm">{t("farmers.advances")}</h3>{totals.advances.map((a) => <div key={a.id} className="border-b py-2 text-sm"><p>{rwf(a.amount)} · {t("pay.remaining")}: {rwf(a.amount - a.settled)}</p><p>{a.note}</p><p className="text-xs text-muted-foreground">{fmtDateTime(a.date)}</p></div>)}</> : null}
  </DialogContent></Dialog>;
}
