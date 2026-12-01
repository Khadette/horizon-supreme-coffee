import { describe, expect, it } from "vitest";
import { buildDemoData } from "./demo-data";
import { buildDailyReport, kigaliReportDay, REPORT_CHAIN } from "./daily-report";

function fixture() {
  const data = buildDemoData();
  data.intakes = [{ id: "INT-DAILY", farmerId: "FR1000", factoryId: "FAC-KGL", date: "2026-11-18T22:30:00Z", grossWeight: 105, netWeight: 100, moisture: 12, grade: "A", employeeId: "EMP-002", status: "pending_payment", sync: "synced", pricePerKg: 500 }];
  data.payouts = [];
  data.reconciliations = [];
  data.batches = [];
  return data;
}

describe("daily staff reports", () => {
  it("routes intake officer reports to the accountant", () => {
    expect(REPORT_CHAIN.intake_officer).toBe("accountant");
  });
  it("routes accountant reports to the manager", () => {
    expect(REPORT_CHAIN.accountant).toBe("production_manager");
  });
  it("routes manager reports to the super admin", () => {
    expect(REPORT_CHAIN.production_manager).toBe("super_admin");
  });
  it("includes gross, net, quality and the accepted price in the daily snapshot", () => {
    const data = fixture();
    const report = buildDailyReport(data, "FAC-KGL", "2026-11-19", "intake_officer");
    expect(report.totals).toMatchObject({ grossKg: 105, netKg: 100, amountRWF: 50000 });
    expect(report.intakes[0]).toMatchObject({ grade: "A", moisture: 12, pricePerKg: 500 });
    const first = data.intakes[0];
    if (!first) throw new Error("Missing intake");
    first.netWeight = 200;
    expect(report.intakes[0]?.netWeight).toBe(100);
  });
  it("groups records by Kigali day and excludes other factories and dates", () => {
    expect(kigaliReportDay("2026-11-18T22:30:00Z")).toBe("2026-11-19");
    const data = fixture();
    expect(buildDailyReport(data, "FAC-NOR", "2026-11-19", "intake_officer").intakes).toHaveLength(0);
    expect(buildDailyReport(data, "FAC-KGL", "2026-11-18", "intake_officer").intakes).toHaveLength(0);
  });
  it("includes financial records only at accountant and manager stages", () => {
    const data = fixture();
    data.payouts = [{ id: "PAY-DAILY", receiptNo: "RCP-DAILY", farmerId: "FR1000", factoryId: "FAC-KGL", date: "2026-11-19T08:00:00Z", intakeIds: ["INT-DAILY"], grossAmount: 50000, cashPaid: 20000, advanceDeduction: 1000, cashierId: "EMP-003" }];
    expect(buildDailyReport(data, "FAC-KGL", "2026-11-19", "intake_officer").payouts).toHaveLength(0);
    expect(buildDailyReport(data, "FAC-KGL", "2026-11-19", "accountant").totals).toMatchObject({ cashPaidRWF: 20000, advanceDeductionRWF: 1000 });
  });
  it("does not silently reprice old deliveries with missing accepted prices", () => {
    const data = fixture();
    const intake = data.intakes[0];
    if (!intake) throw new Error("Missing intake");
    delete intake.pricePerKg;
    expect(() => buildDailyReport(data, "FAC-KGL", "2026-11-19", "intake_officer")).toThrow("Accepted delivery price is missing");
  });
});