import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { exportToCSV } from "@/lib/csv";
import type { ReportSection } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { reportHeading } from "@/lib/report-columns";
import { fmtDateTime } from "@/lib/format";

const headings: Record<string, string> = { nationalId: "Farmer ID", goodKg: "Good cherries (kg)", floaterKg: "Floaters (kg)", legacyKg: "Old delivery (kg)", totalEarnings: "Total earnings (RWF)", totalPaid: "Total paid (RWF)", outstanding: "Outstanding balance (RWF)", openingKg: "Opening (kg)", receivedKg: "Received (kg)", dispatchedKg: "Sent out (kg)", closingKg: "Closing (kg)", amountRWF: "Value (RWF)", goodPrice: "Good cherry price", floaterPrice: "Floater price", cashPaid: "Paid (RWF)", advanceDeduction: "Advance used (RWF)", inputKg: "Received (kg)", expectedKg: "Expected (kg)", outputKg: "Finished (kg)" };
export function ReportTable({ section }: { section: ReportSection }) {
  const columns = [...new Set(section.rows.flatMap((row) => Object.keys(row)))];
  return <section className="space-y-3"><h3 className="text-sm font-semibold">{section.title}</h3>{section.rows.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow>{columns.map((key) => <TableHead key={key} className="whitespace-nowrap">{reportHeading(key)}</TableHead>)}</TableRow></TableHeader><TableBody>{section.rows.map((row, index) => <TableRow key={index}>{columns.map((key) => <TableCell key={key} className="text-xs whitespace-nowrap">{typeof row[key] === "string" && /^\d{4}-\d{2}-\d{2}T/.test(String(row[key])) ? fmtDateTime(String(row[key])) : row[key] ?? "—"}</TableCell>)}</TableRow>)}</TableBody></Table></div> : <p className="text-sm text-muted-foreground">No records for this report.</p>}</section>;
}
export function ReportPreview({ title, sections, onClose }: { title: string; sections: ReportSection[] | null; onClose: () => void }) {
  const { t } = useI18n();
  return <Dialog open={sections !== null} onOpenChange={(open) => !open && onClose()}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-5xl"><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>{sections?.map((section, i) => <div key={i} className="space-y-3 border-t pt-4"><div className="flex justify-end"><Button size="sm" variant="outline" disabled={!section.rows.length} onClick={() => exportToCSV(`${title}-${section.title}`, section.rows)}><Download className="size-4" />{t("common.download")}</Button></div><ReportTable section={section} /></div>)}</DialogContent></Dialog>;
}
