import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/erp/bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useErp } from "@/lib/erp-store";
import { useI18n } from "@/lib/i18n";
export const Route = createFileRoute("/app/pricing")({ ssr: false, head: () => pageHead("Cherry Prices"), component: Pricing });
function Pricing() {
 const { data, setCherryPrices } = useErp(); const { t } = useI18n(); const [good, setGood] = useState(String(data.cherryPrices?.good ?? "")); const [floaters, setFloaters] = useState(String(data.cherryPrices?.floaters ?? ""));
 return <div><PageHeader title={t("pricing.title")} /><form className="max-w-2xl space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await setCherryPrices(Number(good), Number(floaters)); toast.success(t("common.save")); } catch (err) { toast.error(err instanceof Error ? err.message : "Unable to save"); } }}><div className="grid gap-4 sm:grid-cols-2"><Card className="p-4"><Label htmlFor="current-good">{t("coffee.good")} · RWF/KG</Label><Input required id="current-good" type="number" min="0.001" step="any" value={good} onChange={(e) => setGood(e.target.value)} /></Card><Card className="p-4"><Label htmlFor="current-floaters">{t("coffee.floaters")} · RWF/KG</Label><Input required id="current-floaters" type="number" min="0" step="any" value={floaters} onChange={(e) => setFloaters(e.target.value)} /></Card></div><Button type="submit">{t("common.save")}</Button></form></div>;
}
