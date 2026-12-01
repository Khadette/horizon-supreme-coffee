import { DRY_GRADES } from "./coffee-operations";
import type { DryCategory, StockMovement } from "./types";

export const DRY_CATEGORIES = Object.keys(DRY_GRADES) as DryCategory[];
export const categoryName = (category: DryCategory) => category === "FW" ? "Fully Washed (F.W)" : category;
export function stockDayBounds(day: string) {
  const start = Date.parse(`${day}T00:00:00+02:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(start) || new Date(start + 7200000).toISOString().slice(0, 10) !== day) throw new Error("Choose a valid report date");
  return { start, end: start + 86400000 };
}
export function dailyStockReport(movements: StockMovement[], factoryId: string, day: string) {
  const { start, end } = stockDayBounds(day);
  return DRY_CATEGORIES.flatMap((category) => DRY_GRADES[category].map((grade) => {
    const rows = movements.filter((m) => (m.approval === undefined || m.approval === "approved") && m.factoryId === factoryId && m.category === category && m.grade === grade);
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const opening = round(rows.filter((m) => Date.parse(m.date) < start).reduce((sum, m) => sum + (m.kind === "receipt" ? m.kg : -m.kg), 0));
    const daily = rows.filter((m) => Date.parse(m.date) >= start && Date.parse(m.date) < end);
    const received = round(daily.filter((m) => m.kind === "receipt").reduce((sum, m) => sum + m.kg, 0));
    const dispatched = round(daily.filter((m) => m.kind === "dispatch").reduce((sum, m) => sum + m.kg, 0));
    return { category: categoryName(category), grade, openingKg: opening, receivedKg: received, dispatchedKg: dispatched, closingKg: round(opening + received - dispatched) };
  }));
}
