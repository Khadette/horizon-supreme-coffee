import { z } from "zod";
import type { DataSet, Role, StockMovement, Grade } from "./types";
import { DRY_GRADES, priceDelivery, recordStock, stockBalance, shiftRows } from "./coffee-operations";
import { applyPayment, canPay, deactivateFarmer, prepareFarmer, prepareIntake, updateFarmer } from "./erp-rules";
import { reportSections, saveWorkspaceReport } from "./workspace-reports";

export interface Actor { userId: string; role: Role; name: string; factoryId: string | null }
export const operationSchema = z.object({ action: z.enum(["farmer.add", "farmer.update", "farmer.remove", "farmer.restore", "intake.add", "intake.price", "cherry.prices", "advance.add", "payout.add", "stock.add", "stock.review", "dry.price", "dry.pay", "report.send", "batch.add", "batch.complete", "cash.check", "shift.save"]), payload: z.unknown() });
export type Operation = z.input<typeof operationSchema>;
const text = z.string().trim().min(1).max(200);
const amount = z.number().finite().int().nonnegative();
const positive = z.number().finite().positive();
const category = z.enum(["FW", "Natural", "Honey", "Anaerobic"]);
const grade = z.enum(["A", "B", "C1", "C2", "Triage"]);
const farmerInput = z.object({ name: text, nationalId: z.string().trim().max(80).default(""), phone: z.string().max(80), location: z.string().max(200), factoryId: text });
const stockInput = z.object({ factoryId: text, category, grade, kind: z.enum(["receipt", "dispatch"]), kg: positive, date: z.string().datetime(), reference: text, source: z.enum(["inside", "outside"]), party: text, document: z.object({ name: text, path: text.max(600) }).optional() });
const legacyPrice = (data: DataSet) => (g: Grade) => data.prices.find((p) => p.grade === g && p.status === "active")?.pricePerKg ?? 0;
const scope = (actor: Actor, factoryId: string) => { if (actor.role !== "super_admin" && actor.factoryId !== factoryId) throw new Error("This station is not assigned to you"); };
const role = (actor: Actor, allowed: Role[]) => { if (!allowed.includes(actor.role)) throw new Error("You are not allowed to make this change"); };
export function dryPayable(data: DataSet, movement: StockMovement) {
  const total = movement.approval === "approved" && movement.kind === "receipt" && movement.source === "outside" && movement.pricePerKg !== undefined ? Math.round(movement.kg * movement.pricePerKg) : 0;
  const paid = (data.dryPayments ?? []).filter((p) => p.movementId === movement.id).reduce((sum, p) => sum + p.amount, 0);
  return { total, paid, remaining: Math.max(total - paid, 0) };
}
export function advanceBalance(data: DataSet, farmerId: string) {
  const given = data.advances.filter((a) => a.farmerId === farmerId).reduce((sum, a) => sum + a.amount, 0);
  const recovered = data.advances.filter((a) => a.farmerId === farmerId).reduce((sum, a) => sum + a.settled, 0);
  const remaining = Math.max(given - recovered, 0);
  const goodKgEstimate = data.cherryPrices?.good ? Math.ceil(remaining / data.cherryPrices.good * 1000) / 1000 : null;
  const floaterKgEstimate = data.cherryPrices?.floaters ? Math.ceil(remaining / data.cherryPrices.floaters * 1000) / 1000 : null;
  return { given, recovered, remaining, goodKgEstimate, floaterKgEstimate };
}
export function runOperation(current: DataSet, operation: Operation, actor: Actor): { data: DataSet; recordId: string } {
  const op = operationSchema.parse(operation); let data = current; let recordId = "";
  const now = new Date().toISOString(); const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
  switch (op.action) {
    case "farmer.add": {
      const input = farmerInput.parse(op.payload); const farmer = { ...prepareFarmer(data, input, actor), id: id("FR"), joinedAt: now, status: "active" as const };
      recordId = farmer.id; data = { ...data, farmers: [farmer, ...data.farmers] }; break;
    }
    case "farmer.update": {
      const input = farmerInput.omit({ factoryId: true }).extend({ id: text }).parse(op.payload); recordId = input.id; data = updateFarmer(data, input.id, input, actor); break;
    }
    case "farmer.remove": {
      const input = z.object({ id: text, reason: text, notes: z.string().max(2000) }).parse(op.payload); recordId = input.id; data = deactivateFarmer(data, input.id, input.reason, input.notes, actor); break;
    }
    case "farmer.restore": {
      role(actor, ["super_admin", "intake_officer"]); const input = z.object({ id: text }).parse(op.payload); const farmer = data.farmers.find((f) => f.id === input.id); if (!farmer) throw new Error("Farmer not found"); scope(actor, farmer.factoryId); recordId = input.id;
      data = { ...data, farmers: data.farmers.map((f) => f.id === input.id ? { ...f, status: "active" as const } : f) }; break;
    }
    case "intake.add": {
      const input = z.object({ farmerId: text, factoryId: text, goodKg: z.number().finite().nonnegative(), floaterKg: z.number().finite().nonnegative() }).parse(op.payload);
      recordId = id("INT"); const intake = { ...prepareIntake(data, { ...input, date: now, grossWeight: input.goodKg + input.floaterKg, netWeight: input.goodKg + input.floaterKg, moisture: 0, grade: "A", employeeId: actor.userId }, actor, legacyPrice(data)), id: recordId, status: "pending_payment" as const, sync: "synced" as const };
      data = { ...data, intakes: [intake, ...data.intakes] }; break;
    }
    case "intake.price": {
      const input = z.object({ id: text, good: z.number().finite().nonnegative(), floaters: z.number().finite().nonnegative() }).parse(op.payload); recordId = input.id; data = priceDelivery(data, input.id, input.good, input.floaters, actor); break;
    }
    case "cherry.prices": {
      role(actor, ["super_admin", "accountant"]); const input = z.object({ good: positive, floaters: z.number().finite().nonnegative() }).parse(op.payload); data = { ...data, cherryPrices: input }; break;
    }
    case "advance.add": {
      role(actor, ["super_admin", "accountant"]); const input = z.object({ farmerId: text, factoryId: text, amount: amount.positive(), note: z.string().max(2000) }).parse(op.payload); scope(actor, input.factoryId);
      if (!data.farmers.some((f) => f.id === input.farmerId && f.factoryId === input.factoryId && f.status === "active")) throw new Error("Choose an active farmer at this station");
      recordId = id("ADV"); data = { ...data, advances: [{ ...input, id: recordId, date: now, settled: 0 }, ...data.advances] }; break;
    }
    case "payout.add": {
      if (!canPay(actor.role)) throw new Error("Only the cashier can record payments"); const input = z.object({ farmerId: text, factoryId: text, intakeIds: z.array(text), grossAmount: amount, advanceDeduction: amount, cashPaid: amount }).parse(op.payload); scope(actor, input.factoryId);
      if (!data.farmers.some((f) => f.id === input.farmerId && f.factoryId === input.factoryId)) throw new Error("Farmer not found at this station");
      recordId = id("PAY"); data = applyPayment(data, { ...input, id: recordId, receiptNo: id("RCP"), date: now, cashierId: actor.userId }, legacyPrice(data)); break;
    }
    case "stock.add": {
      const input = stockInput.parse(op.payload); recordId = ""; const { document, ...fields } = input; data = recordStock(data, { ...fields, ...(document ? { document } : {}) }, actor); recordId = data.stockMovements?.[0]?.id ?? ""; break;
    }
    case "stock.review": {
      role(actor, ["super_admin", "production_manager"]); const input = z.object({ id: text, decision: z.enum(["approved", "rejected"]), note: z.string().max(2000) }).parse(op.payload);
      const movement = data.stockMovements?.find((m) => m.id === input.id); if (!movement || movement.approval !== "pending") throw new Error("This record is no longer waiting for approval"); scope(actor, movement.factoryId);
      if (input.decision === "rejected" && !input.note.trim()) throw new Error("Enter why this record was rejected");
      if (input.decision === "approved" && movement.kind === "dispatch" && movement.kg > stockBalance((data.stockMovements ?? []).filter((m) => (m.source ?? "inside") === movement.source), movement.factoryId, movement.category, movement.grade)) throw new Error("There is not enough approved stock");
      recordId = input.id; data = { ...data, stockMovements: data.stockMovements?.map((m) => m.id === input.id ? { ...m, approval: input.decision, reviewedAt: now, reviewedBy: actor.userId, reviewNote: input.note.trim() } : m) ?? [] }; break;
    }
    case "dry.price": {
      role(actor, ["super_admin", "accountant"]); const input = z.object({ factoryId: text, category, grade, pricePerKg: positive }).parse(op.payload); scope(actor, input.factoryId); if (!DRY_GRADES[input.category].includes(input.grade)) throw new Error("Choose a valid grade");
      data = { ...data, dryPrices: [{ ...input, date: now }, ...(data.dryPrices ?? [])] }; break;
    }
    case "dry.pay": {
      role(actor, ["super_admin", "accountant"]); const input = z.object({ id: text, amount: amount.positive() }).parse(op.payload); const m = data.stockMovements?.find((row) => row.id === input.id);
      if (!m || m.approval !== "approved" || m.source !== "outside" || m.kind !== "receipt") throw new Error("Only approved outside receipts can be paid"); scope(actor, m.factoryId);
      const price = m.pricePerKg ?? data.dryPrices?.find((p) => p.factoryId === m.factoryId && p.category === m.category && p.grade === m.grade)?.pricePerKg;
      if (!price) throw new Error("Set the dry coffee price first");
      const priced = { ...m, pricePerKg: price, pricedAt: m.pricedAt ?? now };
      if (input.amount > dryPayable(data, priced).remaining) throw new Error("Payment exceeds the remaining balance");
      recordId = id("DRYPAY"); data = { ...data, stockMovements: data.stockMovements?.map((row) => row.id === m.id ? priced : row) ?? [], dryPayments: [{ id: recordId, movementId: m.id, factoryId: m.factoryId, amount: input.amount, date: now, cashierId: actor.userId }, ...(data.dryPayments ?? [])] }; break;
    }
    case "report.send": {
      const input = z.object({ factoryId: text, day: text }).parse(op.payload); const report = { ...saveWorkspaceReport(data, input, actor, legacyPrice(data)), delivery: "sent" as const }; recordId = report.id; data = { ...data, staffReports: [report, ...(data.staffReports ?? [])] }; break;
    }
    case "batch.add": {
      role(actor, ["super_admin", "production_manager"]); const input = z.object({ factoryId: text, inputKg: positive, peelingKg: z.number().finite().nonnegative(), yieldRate: z.number().positive().max(1) }).parse(op.payload); scope(actor, input.factoryId); recordId = id("BTC"); data = { ...data, batches: [{ ...input, id: recordId, date: now, actualOutputKg: null, managerId: actor.userId, status: "active" }, ...data.batches] }; break;
    }
    case "batch.complete": {
      role(actor, ["super_admin", "production_manager"]); const input = z.object({ id: text, actual: positive }).parse(op.payload); const batch = data.batches.find((b) => b.id === input.id); if (!batch || batch.status !== "active") throw new Error("Batch not found"); scope(actor, batch.factoryId); data = { ...data, batches: data.batches.map((b) => b.id === input.id ? { ...b, actualOutputKg: input.actual, status: "completed" } : b) }; break;
    }
    case "cash.check": {
      role(actor, ["super_admin", "accountant"]); const input = z.object({ factoryId: text, openingCash: amount, cashReceived: amount, cashPaid: amount, actualClosing: amount }).parse(op.payload); scope(actor, input.factoryId); recordId = id("REC"); data = { ...data, reconciliations: [{ ...input, id: recordId, date: now, cashierId: actor.userId, status: input.openingCash + input.cashReceived - input.cashPaid === input.actualClosing ? "balanced" : "variance" }, ...data.reconciliations] }; break;
    }
    case "shift.save": {
      role(actor, ["super_admin", "intake_officer"]); const input = z.object({ factoryId: text, start: z.string().datetime(), end: z.string().datetime(), photos: z.array(z.object({ name: text, dataUrl: z.string().max(1500000) })).max(4) }).parse(op.payload); scope(actor, input.factoryId);
      const rows = shiftRows(data, input.factoryId, input.start, input.end);
      if (Date.parse(input.end) > Date.now() || (data.shiftReports ?? []).some((r) => r.factoryId === input.factoryId && Date.parse(input.start) < Date.parse(r.end) && Date.parse(input.end) > Date.parse(r.start))) throw new Error("This shift is in the future or overlaps a closed shift");
      recordId = id("SHIFT"); data = { ...data, shiftReports: [{ ...input, intakeRows: rows, id: recordId, createdAt: now, employeeId: actor.userId }, ...(data.shiftReports ?? [])] }; break;
    }
  }
  return { recordId, data: { ...data, auditLogs: [{ id: id("LOG"), user: actor.name, role: actor.role, action: op.action, module: op.action.split(".")[0] ?? "Operations", record: recordId, factoryId: actor.factoryId ?? data.factories[0]?.id ?? "", date: now }, ...data.auditLogs] } };
}
export function visibleWorkspace(data: DataSet, actor: Actor): DataSet {
  if (actor.role === "super_admin") return data;
  const station = <T extends { factoryId: string }>(rows: T[]) => rows.filter((r) => r.factoryId === actor.factoryId);
  const receptionist = actor.role === "intake_officer";
  const intakes = station(data.intakes).map((i) => {
    if (!receptionist) return i;
    const { pricePerKg: _p, goodPrice: _g, floaterPrice: _f, pricedAt: _at, pricedBy: _by, ...safe } = i; return safe;
  });
  return { ...data, factories: data.factories.filter((f) => f.id === actor.factoryId), employees: data.employees.filter((e) => e.factoryId === actor.factoryId), farmers: station(data.farmers), intakes, prices: receptionist ? [] : data.prices, advances: receptionist ? [] : station(data.advances), payouts: receptionist ? [] : station(data.payouts), reconciliations: receptionist ? [] : station(data.reconciliations), batches: station(data.batches), stockMovements: receptionist ? [] : station(data.stockMovements ?? []), dryPayments: receptionist ? [] : station(data.dryPayments ?? []), dryPrices: receptionist ? [] : station(data.dryPrices ?? []), shiftReports: station(data.shiftReports ?? []), staffReports: (data.staffReports ?? []).filter((r) => r.factoryId === actor.factoryId && (r.toRole === actor.role || r.fromRole === actor.role)), auditLogs: receptionist ? [] : station(data.auditLogs), notifications: [], ...(receptionist ? { cherryPrices: { good: 0, floaters: 0 } } : {}) };
}
