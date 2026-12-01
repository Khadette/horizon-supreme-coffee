import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useErp } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
import type { Farmer } from "@/lib/types";

export function FarmerIntakeForm({ farmer, onDone }: { farmer: Farmer; onDone: () => void }) {
  const { addIntake, session, online } = useErp();
  const { t } = useI18n();
  const [good, setGood] = useState("");
  const [floaters, setFloaters] = useState("0");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const valid = good !== "" && floaters !== "" && [Number(good), Number(floaters)].every(Number.isFinite) && Number(good) >= 0 && Number(floaters) >= 0 && Number(good) + Number(floaters) > 0;
  return <form className="space-y-4 py-4" onSubmit={async (event) => {
    event.preventDefault();
    if (!valid || !session || saving) return;
    setSaving(true);
    try {
      await addIntake({ farmerId: farmer.id, factoryId: farmer.factoryId, date: new Date().toISOString(), goodKg: Number(good), floaterKg: Number(floaters), grossWeight: Number(good) + Number(floaters), netWeight: Number(good) + Number(floaters), moisture: 0, grade: "A", employeeId: session.userId }, !online);
      toast.success(t("intake.saved")); onDone();
    } catch (e) { setError(e instanceof Error ? e.message : t("intake.saveFailed")); setSaving(false); }
  }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Card className="gap-3 p-4 border-success/30"><Label htmlFor="farmer-intake-good">{t("coffee.good")}</Label><Input autoFocus id="farmer-intake-good" type="number" min="0" step="0.001" required value={good} onChange={(e) => setGood(e.target.value)} /><span className="text-xs text-muted-foreground">KG</span></Card>
      <Card className="gap-3 p-4 border-warning/40"><Label htmlFor="farmer-intake-floaters">{t("coffee.floaters")}</Label><Input id="farmer-intake-floaters" type="number" min="0" step="0.001" required value={floaters} onChange={(e) => setFloaters(e.target.value)} /><span className="text-xs text-muted-foreground">KG</span></Card>
    </div>
    <p className="num text-sm font-semibold">{t("common.total")}: {valid ? (Number(good) + Number(floaters)).toLocaleString() : 0} kg</p>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>{t("common.cancel")}</Button><Button type="submit" disabled={!valid || saving}>{t("intake.saveAccountant")}</Button></div>
  </form>;
}
