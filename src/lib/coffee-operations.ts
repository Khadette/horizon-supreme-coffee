import type { CoffeeIntake, DataSet, DryCategory, DryGrade, Grade, Role, StockMovement } from "./types";

export const DRY_GRADES: Record<DryCategory, DryGrade[]> = {
  FW: ["A", "B", "C1", "C2", "Triage"], Natural: ["A", "Triage"], Honey: ["A", "Triage"], Anaerobic: ["A", "Triage"],
};
export const isReceptionist = (role?: Role) => role === "intake_officer";
export const canPriceCoffee = (role?: Role) => role === "accountant" || role === "super_admin";
export function intakeAmount(i: CoffeeIntake, legacyPrice: (g: Grade) => number) {
  if (i.goodKg !== undefined) return i.pricedAt ? Math.round(i.goodKg * (i.goodPrice ?? 0) + (i.floaterKg ?? 0) * (i.floaterPrice ?? 0)) : 0;
  return Math.round(i.netWeight * (i.pricePerKg ?? legacyPrice(i.grade)));
}
export function priceDelivery(data: DataSet, id: string, good: number, floaters: number, actor: { role: Role; userId: string; factoryId: string | null }): DataSet {
  const i = data.intakes.find((row) => row.id === id);
  if (!canPriceCoffee(actor.role) || !i || (actor.role !== "super_admin" && actor.factoryId !== i.factoryId)) throw new Error("Only the assigned accountant can price this delivery");
  if (i.goodKg === undefined || i.pricedAt) throw new Error("Delivery is already priced or is a legacy entry");
  if (![good, floaters].every(Number.isFinite) || good < 0 || floaters < 0 || ((i.goodKg ?? 0) > 0 && good <= 0) || ((i.floaterKg ?? 0) > 0 && floaters <= 0)) throw new Error("Enter a positive price for each received cherry type");
  const priced = { ...data, intakes: data.intakes.map((row) => row.id === id ? { ...row, goodPrice: good, floaterPrice: floaters, pricedAt: new Date().toISOString(), pricedBy: actor.userId } : row) };
  return recoverAdvance(priced, id, actor.userId);
}
export function recoverAdvance(data: DataSet, id: string, cashierId: string): DataSet {
  const intake = data.intakes.find((i) => i.id === id);
  if (!intake || !intake.pricedAt) return data;
  const previous = data.payouts.filter((p) => p.intakeIds.includes(id)).reduce((sum, p) => sum + p.cashPaid + p.advanceDeduction, 0);
  const amount = Math.max(intakeAmount(intake, () => 0) - previous, 0);
  const open = data.advances.filter((a) => a.farmerId === intake.farmerId).reduce((s, a) => s + Math.max(a.amount - a.settled, 0), 0);
  let remaining = Math.min(amount, open);
  if (remaining <= 0) return data;
  const deduction = remaining;
  const advances = data.advances.map((a) => {
    if (a.farmerId !== intake.farmerId) return a;
    const settled = Math.min(remaining, Math.max(a.amount - a.settled, 0)); remaining -= settled;
    return { ...a, settled: a.settled + settled };
  });
  return { ...data, advances, intakes: data.intakes.map((i) => i.id === id && deduction === amount ? { ...i, status: "paid" as const } : i), payouts: [{ id: `PAY-${crypto.randomUUID()}`, receiptNo: `ADV-${crypto.randomUUID().slice(0,8)}`, farmerId: intake.farmerId, factoryId: intake.factoryId, date: new Date().toISOString(), intakeIds: [id], grossAmount: amount, advanceDeduction: deduction, cashPaid: 0, cashierId }, ...data.payouts] };
}
export function stockBalance(rows: StockMovement[], factoryId: string, category: DryCategory, grade: DryGrade) {
  return Math.round(rows.filter((m) => (m.approval === undefined || m.approval === "approved") && m.factoryId === factoryId && m.category === category && m.grade === grade).reduce((s, m) => s + (m.kind === "receipt" ? m.kg : -m.kg), 0) * 1000) / 1000;
}
export function recordStock(data: DataSet, input: Omit<StockMovement, "id" | "employeeId">, actor: { role: Role; userId: string; factoryId: string | null }): DataSet {
  if (!["storekeeper", "super_admin"].includes(actor.role) || (actor.role !== "super_admin" && actor.factoryId !== input.factoryId)) throw new Error("Only the assigned storekeeper can authorize stock movements");
  if (!data.factories.some((f) => f.id === input.factoryId) || !DRY_GRADES[input.category]?.includes(input.grade) || !["receipt", "dispatch"].includes(input.kind) || !Number.isFinite(input.kg) || input.kg <= 0 || !Number.isFinite(Date.parse(input.date)) || !input.reference.trim()) throw new Error("Enter a valid category, grade, weight and reference");
  const rows = data.stockMovements ?? [];
  const source = input.source ?? "inside";
  if (!input.party?.trim()) throw new Error("Enter where the coffee came from or its destination");
  if ((source === "outside" || input.kind === "dispatch") && !input.document) throw new Error("Upload the supporting document");
  const available = stockBalance(rows.filter((m) => (m.source ?? "inside") === source), input.factoryId, input.category, input.grade);
  if (input.kind === "dispatch" && input.kg > available) throw new Error("Dispatch exceeds available stock");
  return { ...data, stockMovements: [{ factoryId: input.factoryId, category: input.category, grade: input.grade, kind: input.kind, kg: input.kg, date: input.date, reference: input.reference.trim(), party: input.party.trim(), source, ...(input.document ? { document: input.document } : {}), approval: "pending", id: `STK-${crypto.randomUUID()}`, employeeId: actor.userId }, ...rows] };
}
// Half-open boundaries ensure a delivery at shift end belongs only to the next shift.
export function shiftRows(data: DataSet, factoryId: string, start: string, end: string) {
  const from = Date.parse(start), to = Date.parse(end);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) throw new Error("Shift end must be after shift start");
  return data.intakes.filter((i) => i.factoryId === factoryId && Date.parse(i.date) >= from && Date.parse(i.date) < to).sort((a, b) => a.date.localeCompare(b.date)).map((i) => ({ id: i.id, farmerId: i.farmerId, date: i.date, goodKg: i.goodKg ?? 0, floaterKg: i.floaterKg ?? 0, legacyKg: i.goodKg === undefined ? i.netWeight : 0 }));
}
export const kigaliLocalInput = (iso: string) => new Date(Date.parse(iso) + 7200000).toISOString().slice(0, 16);
export const fromKigaliInput = (value: string) => new Date(`${value}:00+02:00`).toISOString();