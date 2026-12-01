import { exportExcel } from "./excel";
// Preserve existing callers while all report downloads now produce real Excel workbooks.
export function exportToCSV(filename: string, rows: Array<Record<string, string | number | null | undefined>>) {
  return exportExcel(filename, [{ title: "Report", rows: rows.map((row) => Object.fromEntries(Object.entries(row).map(([k,v]) => [k,v ?? null]))) }]);
}
