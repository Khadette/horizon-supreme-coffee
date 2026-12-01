import { useState } from "react";
import { useErp, useScoped } from "@/lib/erp-store";
import { farmerBalanceRows } from "@/lib/workspace-reports";
import { FarmerDetails } from "./FarmerDetails";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { rwf } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
export function FarmerBalances() {
  const { data, activePrice } = useErp(); const { scope, farmers } = useScoped(); const { t } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  const rows = farmerBalanceRows(data, scope ?? null, activePrice);
  return <section className="mt-6 space-y-3"><h2 className="text-base font-semibold">{t("farmers.ledger")}</h2><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>{t("common.farmer")}</TableHead><TableHead>{t("farmers.earnings")}</TableHead><TableHead>{t("farmers.totalPaid")}</TableHead><TableHead>{t("farmers.balance")}</TableHead></TableRow></TableHeader><TableBody>{rows.map((row, i) => <TableRow key={farmers[i]?.id ?? i}><TableCell><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={() => setSelected(farmers[i]?.id ?? null)}>{row.farmer}</Button></TableCell><TableCell className="num whitespace-nowrap">{rwf(row.totalEarnings)}</TableCell><TableCell className="num whitespace-nowrap">{rwf(row.totalPaid)}</TableCell><TableCell className="num whitespace-nowrap font-semibold">{rwf(row.outstanding)}</TableCell></TableRow>)}</TableBody></Table></div><FarmerDetails farmerId={selected} onClose={() => setSelected(null)} /></section>;
}
