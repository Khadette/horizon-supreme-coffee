import { useState } from "react";
import { toast } from "sonner";
import { useErp, useScoped } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import { fmtDateTime, kg, rwf } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canPriceCoffee } from "@/lib/coffee-operations";
export function AccountantPricing() {
  const { data, session, priceIntake } = useErp(); const { intakes, farmers } = useScoped(); const { t } = useI18n();
  const [id, setId] = useState<string | null>(null); const [good, setGood] = useState(""); const [floaters, setFloaters] = useState("");
  const rows = intakes.filter((i) => i.goodKg !== undefined && !i.pricedAt); const current = rows.find((i) => i.id === id);
  const valid = good !== "" && floaters !== "" && [Number(good), Number(floaters)].every(Number.isFinite) && Number(good) >= 0 && Number(floaters) >= 0 && (!current?.goodKg || Number(good) > 0) && (!current?.floaterKg || Number(floaters) > 0);
  if (!canPriceCoffee(session?.role)) return null;
  return <section className="my-6"><h2 className="mb-3 text-base font-semibold">{t("coffee.priceQueue")} ({rows.length})</h2><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>{t("common.farmer")}</TableHead><TableHead>{t("common.date")}</TableHead><TableHead>{t("coffee.good")}</TableHead><TableHead>{t("coffee.floaters")}</TableHead><TableHead /></TableRow></TableHeader><TableBody>{rows.map((i) => <TableRow key={i.id}><TableCell>{farmers.find((f) => f.id === i.farmerId)?.name}</TableCell><TableCell className="text-xs whitespace-nowrap">{fmtDateTime(i.date)}</TableCell><TableCell>{kg(i.goodKg ?? 0)}</TableCell><TableCell>{kg(i.floaterKg ?? 0)}</TableCell><TableCell><Button size="sm" onClick={() => { setId(i.id); setGood(String(data.cherryPrices?.good ?? "")); setFloaters(String(data.cherryPrices?.floaters ?? 0)); }}>{t("coffee.approve")}</Button></TableCell></TableRow>)}</TableBody></Table></div>
    <Dialog open={!!current} onOpenChange={(o) => !o && setId(null)}><DialogContent><DialogHeader><DialogTitle>{farmers.find((f) => f.id === current?.farmerId)?.name}</DialogTitle></DialogHeader>{current ? <><p className="text-xs text-muted-foreground">{current.id} · {fmtDateTime(current.date)}</p><div className="grid gap-3 sm:grid-cols-2"><Card className="gap-3 p-4"><Label htmlFor="good-price">{t("coffee.good")} · RWF/KG</Label><p>{kg(current.goodKg ?? 0)}</p><Input id="good-price" type="number" min="0" step="any" value={good} onChange={(e) => setGood(e.target.value)} /><p className="num font-semibold">{rwf((current.goodKg ?? 0) * Number(good))}</p></Card><Card className="gap-3 p-4"><Label htmlFor="floater-price">{t("coffee.floaters")} · RWF/KG</Label><p>{kg(current.floaterKg ?? 0)}</p><Input id="floater-price" type="number" min="0" step="any" value={floaters} onChange={(e) => setFloaters(e.target.value)} /><p className="num font-semibold">{rwf((current.floaterKg ?? 0) * Number(floaters))}</p></Card></div><p className="text-lg font-semibold num">{t("common.total")}: {rwf((current.goodKg ?? 0) * Number(good) + (current.floaterKg ?? 0) * Number(floaters))}</p><Button disabled={!valid} onClick={async () => { try { await priceIntake(current.id, Number(good), Number(floaters)); setId(null); toast.success(t("coffee.approve")); } catch(e) { toast.error(e instanceof Error ? e.message : "Could not save pricing"); } }}>{t("coffee.approve")}</Button></> : null}</DialogContent></Dialog>
  </section>;
}
