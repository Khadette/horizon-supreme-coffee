import { describe, expect, it } from "vitest";
import { buildDemoData } from "./demo-data";
import { pendingBalance, prepareIntake } from "./erp-rules";
import type { CoffeeIntake, Role } from "./types";

function setup() {
  const data = buildDemoData();
  const farmer = data.farmers.find((f) => f.status === "active");
  if (!farmer) throw new Error("Missing fixture farmer");
  const officer = { userId: "EMP-TEST", role: "intake_officer" as Role, factoryId: farmer.factoryId };
  const input = { farmerId: farmer.id, factoryId: farmer.factoryId, date: "2026-11-19T08:40:00Z", grossWeight: 105, netWeight: 100, moisture: 12, grade: "A" as const, employeeId: "ignored", pricePerKg: 500 };
  return { data, farmer, officer, input };
}

describe("farmer-screen deliveries", () => {
  it("saves coffee quantity, quality, accepted amount and receiving officer", () => {
    const { data, input, officer } = setup();
    const delivery = prepareIntake(data, input, officer, () => 900);
    expect(delivery).toMatchObject({ netWeight: 100, grade: "A", moisture: 12, pricePerKg: 500, employeeId: "EMP-TEST" });
    expect(delivery.netWeight * ("pricePerKg" in delivery ? delivery.pricePerKg : 0)).toBe(50000);
  });
  it("adds the new delivery amount to the accountant's unpaid balance", () => {
    const { data, input, officer, farmer } = setup();
    const before = pendingBalance(farmer.id, data, () => 900).gross;
    const intake: CoffeeIntake = { ...prepareIntake(data, input, officer, () => 900), id: "INT-TEST", status: "pending_payment", sync: "synced" };
    const saved = JSON.parse(JSON.stringify({ ...data, intakes: [intake, ...data.intakes] }));
    expect(pendingBalance(farmer.id, saved, () => 1200).gross - pendingBalance(farmer.id, data, () => 1200).gross).toBe(50000);
    expect(pendingBalance(farmer.id, saved, () => 900).gross).toBe(before + 50000);
  });
  it("blocks entry for inactive farmers", () => {
    const { data, input, officer, farmer } = setup();
    farmer.status = "inactive";
    expect(() => prepareIntake(data, input, officer, () => 500)).toThrow();
  });
  it("blocks non-intake roles and another factory's officer", () => {
    const { data, input, officer } = setup();
    for (const role of ["accountant", "farmer", "production_manager"] as const) {
      expect(() => prepareIntake(data, input, { ...officer, role }, () => 500)).toThrow();
    }
    expect(() => prepareIntake(data, input, { ...officer, factoryId: "OTHER" }, () => 500)).toThrow();
  });
  it("rejects invalid quantity, moisture, or price", () => {
    const { data, input, officer } = setup();
    for (const change of [{ netWeight: 0 }, { netWeight: 106 }, { moisture: 101 }, { moisture: -1 }, { pricePerKg: 0 }, { netWeight: NaN }]) {
      expect(() => prepareIntake(data, { ...input, ...change }, officer, () => 500)).toThrow();
    }
  });
});