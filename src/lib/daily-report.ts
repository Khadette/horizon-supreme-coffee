import type { DataSet, Role } from "./types";

export type ReportingRole = "intake_officer" | "accountant" | "production_manager";

export const REPORT_CHAIN: Record<ReportingRole, Role> = {
  intake_officer: "accountant",
  accountant: "production_manager",
  production_manager: "super_admin",
};

export function kigaliReportDay(date: string) {
  const value = new Date(date);
  if (!Number.isFinite(value.getTime())) throw new Error("Invalid report date");
  // Rwanda observes UTC+2 year-round; UTC arithmetic avoids browser locale differences.
  return new Date(value.getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function buildDailyReport(data: DataSet, factoryId: string, day: string, role: ReportingRole) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(`${day}T00:00:00Z`)) || new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) !== day) throw new Error("Invalid report day");
  if (!data.factories.some((f) => f.id === factoryId)) throw new Error("Unknown report factory");
  const daily = <T extends { factoryId: string; date: string }>(rows: T[]) => rows.filter((row) => row.factoryId === factoryId && kigaliReportDay(row.date) === day);
  const intakes = daily(data.intakes).map((intake) => {
    if (intake.pricePerKg === undefined) throw new Error("Accepted delivery price is missing");
    return { ...intake, amountRWF: Math.round(intake.netWeight * intake.pricePerKg) };
  });
  const payouts = role === "intake_officer" ? [] : daily(data.payouts).map((row) => ({ ...row, intakeIds: [...row.intakeIds] }));
  const reconciliations = role === "intake_officer" ? [] : daily(data.reconciliations).map((row) => ({ ...row }));
  const batches = role === "production_manager" ? daily(data.batches).map((row) => ({ ...row })) : [];
  return {
    day, factoryId, fromRole: role, toRole: REPORT_CHAIN[role],
    intakes, payouts, reconciliations, batches,
    totals: {
      grossKg: intakes.reduce((sum, row) => sum + row.grossWeight, 0),
      netKg: intakes.reduce((sum, row) => sum + row.netWeight, 0),
      amountRWF: intakes.reduce((sum, row) => sum + row.amountRWF, 0),
      cashPaidRWF: payouts.reduce((sum, row) => sum + row.cashPaid, 0),
      advanceDeductionRWF: payouts.reduce((sum, row) => sum + row.advanceDeduction, 0),
    },
  };
}