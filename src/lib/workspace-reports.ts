import { REPORT_CHAIN, kigaliReportDay, type ReportingRole } from "./daily-report";
import { intakeAmount } from "./coffee-operations";
import { pendingBalance } from "./erp-rules";
import { dailyStockReport, stockDayBounds } from "./stock-report";
import type { CoffeeIntake, DataSet, Grade, ReportSection, Role, StaffReport } from "./types";
export const isReportingRole = (role?: Role): role is ReportingRole => role === "intake_officer" || role === "accountant" || role === "production_manager";
export function receptionRows(data: DataSet, rows: CoffeeIntake[], role: Role, price: (g: Grade) => number) {
  return [...rows].sort((a,b) => a.date.localeCompare(b.date)).map((i) => {
    const farmer = data.farmers.find((f) => f.id === i.farmerId);
    return { receipt: i.id, farmer: farmer?.name ?? "Unknown farmer", nationalId: farmer?.nationalId || "Not provided", date: i.date, goodKg: i.goodKg ?? null, floaterKg: i.floaterKg ?? null, legacyKg: i.goodKg === undefined ? i.netWeight : null, totalKg: i.netWeight, ...(role !== "intake_officer" ? { goodPrice: i.goodPrice ?? null, floaterPrice: i.floaterPrice ?? null, amountRWF: i.goodKg !== undefined && !i.pricedAt ? null : intakeAmount(i,price) } : {}) };
  });
}
export function farmerBalanceRows(data: DataSet, factoryId: string | null, price: (g: Grade) => number) {
  return data.farmers.filter((f) => !factoryId || f.factoryId === factoryId).map((farmer) => {
    const deliveries = data.intakes.filter((i) => i.farmerId === farmer.id); const totalEarnings = deliveries.reduce((sum,i) => sum+intakeAmount(i,price),0); const totalPaid = data.payouts.filter((p) => p.farmerId === farmer.id).reduce((sum,p) => sum+p.cashPaid,0); const balance = pendingBalance(farmer.id,data,price);
    return { farmer: farmer.name,nationalId: farmer.nationalId || "Not provided",goodKg: deliveries.reduce((s,i) => s+(i.goodKg ?? 0),0),floaterKg: deliveries.reduce((s,i) => s+(i.floaterKg ?? 0),0),totalEarnings,totalPaid,outstanding: Math.max(balance.gross-balance.openAdvance,0) };
  });
}
export function reportSections(data: DataSet,factoryId: string,day: string,role: Role,price: (g: Grade) => number): ReportSection[] {
  stockDayBounds(day); if (!data.factories.some((f) => f.id === factoryId)) throw new Error("Choose a station");
  const daily = <T extends { factoryId: string; date: string }>(rows: T[]) => rows.filter((r) => r.factoryId === factoryId && kigaliReportDay(r.date) === day);
  const reception: ReportSection = { title: "Cherry deliveries",rows: receptionRows(data,daily(data.intakes),role,price) };
  if (role === "intake_officer") return [reception];
  const stocks: ReportSection[] = (["inside","outside"] as const).flatMap((source) => {
    const movements = (data.stockMovements ?? []).filter((m) => (m.source ?? "inside") === source);
    return [{ title: `${source === "inside" ? "Company" : "Outside"} dry stock`,rows: dailyStockReport(movements,factoryId,day) },{ title: `${source === "inside" ? "Company" : "Outside"} dry movements`,rows: daily(movements).map((m) => {
      const paid = (data.dryPayments ?? []).filter((p) => p.movementId === m.id).reduce((s,p) => s+p.amount,0);
      const rate = m.pricePerKg ?? data.dryPrices?.find((p) => p.factoryId === m.factoryId && p.category === m.category && p.grade === m.grade)?.pricePerKg;
      const value = source === "outside" && m.kind === "receipt" && m.approval === "approved" && rate ? Math.round(m.kg*rate) : null;
      return { receipt: m.id,date: m.date,category: m.category,grade: m.grade,action: m.kind === "receipt" ? "Received" : "Sent out",kg: m.kg,party: m.party ?? m.reference,reference: m.reference,approval: m.approval ?? "Approved (old record)",document: m.document?.name ?? "",...(source === "outside" ? { pricePerKg: rate ?? null,amountRWF: value,paid,outstanding: value === null ? null : Math.max(value-paid,0) } : {}) };
    }) }];
  });
  if (role === "storekeeper") return stocks;
  return [reception,{ title: "Farmer payments",rows: daily(data.payouts).map((p) => { const f = data.farmers.find((f) => f.id === p.farmerId); return { receipt: p.receiptNo,farmer: f?.name ?? "Unknown farmer",nationalId: f?.nationalId || "Not provided",date: p.date,cashPaid: p.cashPaid,advanceDeduction: p.advanceDeduction }; }) },{ title: "Farmer balances",rows: farmerBalanceRows(data,factoryId,price) },{ title: "Farmer advances",rows: data.advances.filter((a) => a.factoryId === factoryId).map((a) => { const f = data.farmers.find((f) => f.id === a.farmerId); return { farmer: f?.name ?? "Unknown farmer",nationalId: f?.nationalId || "Not provided",date: a.date,given: a.amount,recovered: a.settled,remaining: Math.max(a.amount-a.settled,0),note: a.note }; }) },...stocks,{ title: "Outside coffee payments",rows: daily(data.dryPayments ?? []).map((p) => { const m = data.stockMovements?.find((m) => m.id === p.movementId);return { receipt: p.id,date: p.date,party: m?.party ?? "Unknown supplier",category: m?.category ?? "",grade: m?.grade ?? "",kg: m?.kg ?? 0,amountRWF: p.amount }; }) },{ title: "Cash check",rows: daily(data.reconciliations).map((r) => ({ date: r.date,opening: r.openingCash,received: r.cashReceived,paid: r.cashPaid,closing: r.actualClosing,status: r.status })) },...(role === "production_manager" || role === "super_admin" ? [{ title: "Production",rows: daily(data.batches).map((b) => ({ batch: b.id,date: b.date,inputKg: b.inputKg,expectedKg: Math.round(b.inputKg*b.yieldRate),status: b.status })) }] : [])];
}
export function saveWorkspaceReport(data: DataSet,input: { factoryId: string; day: string },actor: { role: Role; factoryId: string | null; name: string },price: (g: Grade) => number): StaffReport {
  if (!isReportingRole(actor.role) || actor.factoryId !== input.factoryId) throw new Error("You can only send your station report");
  return { id: `RPT-${crypto.randomUUID()}`,factoryId: input.factoryId,day: input.day,fromRole: actor.role,toRole: REPORT_CHAIN[actor.role],senderName: actor.name,createdAt: new Date().toISOString(),sections: reportSections(data,input.factoryId,input.day,actor.role,price),delivery: "workspace_copy" };
}
