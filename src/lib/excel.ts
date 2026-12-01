import type { ReportSection } from "./types";
import { reportHeading } from "./report-columns";
import { fmtDateTime } from "./format";
export function excelRows(rows: Array<Record<string, string | number | null | undefined>>) {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return { keys, rows: rows.map((row) => Object.fromEntries(keys.map((key) => [reportHeading(key), typeof row[key] === "string" && /^\d{4}-\d{2}-\d{2}T/.test(String(row[key])) ? fmtDateTime(String(row[key])) : row[key] ?? null]))) };
}
export async function exportExcel(filename: string, sections: ReportSection[]) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const sheets = sections.filter((s) => s.rows.length);
  if (!sheets.length) return;
  const content = sheets.map((section) => {
    const normalized = excelRows(section.rows); const headings = normalized.keys.map(reportHeading);
    return [headings.map((value) => ({ value, fontWeight: "bold" as const, type: String })), ...normalized.rows.map((row) => headings.map((key) => { const value = row[key]; return typeof value === "number" ? { value, type: Number } : { value: value === null || value === undefined ? "" : String(value), type: String }; }))];
  });
  await writeXlsxFile(content.map((data,i) => ({ data, sheet: `${i + 1} ${sheets[i]?.title ?? "Report"}`.replace(/[\\/?*\[\]:]/g, " ").slice(0,31), columns: (sheets[i] ? excelRows(sheets[i].rows).keys : []).map(() => ({ width: 25 })) }))).toFile(`${filename.replace(/\.csv$|\.xlsx$/g, "")}.xlsx`);
}
