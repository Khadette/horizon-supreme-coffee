import type { CoffeeIntake, DataSet, Farmer, Grade, Payout, Role } from "./types";
import { intakeAmount } from "./coffee-operations";

export const canManageFarmers = (role?: Role) => role === "super_admin" || role === "intake_officer";
export const canPay = (role?: Role) => role === "super_admin" || role === "accountant";

export function prepareFarmer(data: DataSet, input: Omit<Farmer, "id" | "joinedAt" | "status">, actor: { role: Role; factoryId: string | null }) {
  const nationalId = input.nationalId?.trim() ?? "";
  if (!canManageFarmers(actor.role) || (actor.role !== "super_admin" && actor.factoryId !== input.factoryId)) throw new Error("You cannot register a farmer for this factory");
  if (!input.name.trim() || nationalId.length > 80 || !data.factories.some((f) => f.id === input.factoryId)) throw new Error("Enter the farmer name and factory");
  if (nationalId && data.farmers.some((f) => f.nationalId?.toLowerCase() === nationalId.toLowerCase())) throw new Error("This farmer ID is already registered");
  return { ...input, name: input.name.trim(), nationalId };
}

export function updateFarmer(data: DataSet, id: string, input: { name: string; nationalId: string; phone: string; location: string }, actor: { role: Role; factoryId: string | null }) {
  const farmer = data.farmers.find((f) => f.id === id);
  if (!farmer) throw new Error("Farmer not found");
  const prepared = prepareFarmer({ ...data, farmers: data.farmers.filter((f) => f.id !== id) }, { ...farmer, ...input }, actor);
  return { ...data, farmers: data.farmers.map((f) => f.id === id ? { ...f, ...prepared } : f) };
}

export function prepareIntake(
  data: DataSet,
  input: Omit<CoffeeIntake, "id" | "status" | "sync">,
  officer: { userId: string; role: Role; factoryId: string | null },
  price: (grade: Grade) => number,
) {
  const farmer = data.farmers.find((f) => f.id === input.farmerId);
  if (!canManageFarmers(officer.role) || !farmer || farmer.status !== "active" || input.factoryId !== farmer.factoryId || (officer.role !== "super_admin" && officer.factoryId !== farmer.factoryId)) {
    throw new Error("Only an authorized intake officer can receive coffee from an active farmer");
  }
  if (input.goodKg !== undefined) {
    const goodKg = input.goodKg, floaterKg = input.floaterKg ?? 0;
    if (![goodKg, floaterKg].every(Number.isFinite) || goodKg < 0 || floaterKg < 0 || goodKg + floaterKg <= 0 || !Number.isFinite(Date.parse(input.date))) throw new Error("Enter valid good cherry and floater quantities");
    return { farmerId: input.farmerId, factoryId: input.factoryId, date: input.date, goodKg, floaterKg, grossWeight: goodKg + floaterKg, netWeight: goodKg + floaterKg, moisture: 0, grade: "A" as const, employeeId: officer.userId };
  }
  const pricePerKg = input.pricePerKg ?? price(input.grade);
  if (![input.grossWeight, input.netWeight, input.moisture, pricePerKg].every(Number.isFinite) || input.netWeight <= 0 || input.grossWeight < input.netWeight || input.moisture < 0 || input.moisture > 100 || pricePerKg <= 0 || !["A", "B", "C"].includes(input.grade) || !Number.isFinite(Date.parse(input.date))) {
    throw new Error("Invalid coffee quantity, quality, date, or price");
  }
  return { ...input, employeeId: officer.userId, pricePerKg };
}

export function intakeRemaining(id: string, data: DataSet, price: (g: Grade) => number) {
  const intake = data.intakes.find((i) => i.id === id);
  if (!intake) return 0;
  const gross = intakeAmount(intake, price);
  const covered = data.payouts.reduce((sum, p) => {
    if (!p.intakeIds.includes(id)) return sum;
    let available = p.cashPaid + p.advanceDeduction;
    for (const linkedId of p.intakeIds) {
      const linked = data.intakes.find((i) => i.id === linkedId);
      const amount = linked ? intakeAmount(linked, price) : 0;
      const allocation = Math.min(available, amount);
      if (linkedId === id) return sum + allocation;
      available -= allocation;
    }
    return sum;
  }, 0);
  return Math.max(gross - covered, 0);
}

export function pendingBalance(farmerId: string, data: DataSet, price: (g: Grade) => number) {
  const intakes = data.intakes.filter((i) => i.farmerId === farmerId && i.status === "pending_payment" && (i.goodKg === undefined || !!i.pricedAt));
  const gross = intakes.reduce((s, i) => s + intakeRemaining(i.id, data, price), 0);
  const openAdvance = data.advances.filter((a) => a.farmerId === farmerId).reduce((s, a) => s + Math.max(a.amount - a.settled, 0), 0);
  return { intakes, gross, openAdvance: Math.min(openAdvance, gross) };
}

export function applyPayment(data: DataSet, payout: Payout, price: (g: Grade) => number): DataSet {
  const balance = pendingBalance(payout.farmerId, data, price);
  if (!Number.isInteger(payout.cashPaid) || !Number.isInteger(payout.advanceDeduction) || payout.cashPaid < 0 || payout.advanceDeduction < 0 || payout.advanceDeduction > balance.openAdvance || payout.cashPaid + payout.advanceDeduction > balance.gross || payout.cashPaid + payout.advanceDeduction <= 0) throw new Error("Invalid payment amount");
  if (payout.intakeIds.length !== balance.intakes.length || new Set(payout.intakeIds).size !== payout.intakeIds.length || payout.intakeIds.some((id) => !balance.intakes.some((i) => i.id === id))) throw new Error("Payment records have changed");
  const result = { ...data, payouts: [payout, ...data.payouts] };
  let deduction = payout.advanceDeduction;
  return { ...result,
    intakes: data.intakes.map((i) => payout.intakeIds.includes(i.id) && balance.gross <= payout.cashPaid + payout.advanceDeduction ? { ...i, status: "paid" as const } : i),
    advances: data.advances.map((a) => {
      if (a.farmerId !== payout.farmerId) return a;
      const paid = Math.min(deduction, Math.max(a.amount - a.settled, 0));
      deduction -= paid;
      return { ...a, settled: a.settled + paid };
    }),
  };
}

export function deactivateFarmer(data: DataSet, id: string, reason: string, notes: string, officer: { userId: string; name: string; role: Role; factoryId: string | null }): DataSet {
  const farmer = data.farmers.find((f) => f.id === id);
  if (!canManageFarmers(officer.role) || !farmer || (officer.role !== "super_admin" && farmer.factoryId !== officer.factoryId) || !reason.trim()) throw new Error("A removal reason and authorized officer are required");
  const date = new Date().toISOString();
  return { ...data, farmers: data.farmers.map((f) => f.id === id ? { ...f, status: "inactive", removal: { reason: reason.trim(), notes: notes.trim(), date, officerId: officer.userId, officerName: officer.name } } : f), auditLogs: [{ id: `LOG-${crypto.randomUUID()}`, user: officer.name, role: officer.role, action: "Farmer Deactivated", module: "Farmers", record: `${id} · ${reason.trim()} · ${notes.trim()}`, factoryId: farmer.factoryId, date }, ...data.auditLogs] };
}