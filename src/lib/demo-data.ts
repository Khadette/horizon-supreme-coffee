// DEMO / SEED DATA ONLY — replace with backend API calls when the API is ready.
import type {
  Advance,
  AuditLog,
  Batch,
  CoffeeIntake,
  DataSet,
  Employee,
  Factory,
  Farmer,
  Grade,
  Notification,
  Payout,
  Price,
  Reconciliation,
} from "./types";

// deterministic pseudo random so the demo data is stable
let seed = 20260928;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)]!;
const between = (a: number, b: number) => a + rnd() * (b - a);

export const FACTORIES: Factory[] = [
  { id: "FAC-KGL", name: "Kigali Coffee Factory", location: "Gasabo, Kigali", status: "active", employees: 34 },
  { id: "FAC-NOR", name: "Northern Coffee Factory", location: "Musanze, Amajyaruguru", status: "active", employees: 27 },
  { id: "FAC-SOU", name: "Southern Coffee Factory", location: "Huye, Amajyepfo", status: "active", employees: 22 },
  { id: "FAC-EAS", name: "Eastern Coffee Factory", location: "Ngoma, Iburasirazuba", status: "active", employees: 18 },
];

export const EMPLOYEES: Employee[] = [
  { id: "EMP-001", name: "Isimbi Emelyne", role: "super_admin", factoryId: null, phone: "+250 788 100 001" },
  { id: "EMP-002", name: "Habimana Jean", role: "intake_officer", factoryId: "FAC-KGL", phone: "+250 788 100 002" },
  { id: "EMP-003", name: "Uwase Clarisse", role: "accountant", factoryId: "FAC-KGL", phone: "+250 788 100 003" },
  { id: "EMP-004", name: "Nshimiyimana Eric", role: "production_manager", factoryId: "FAC-KGL", phone: "+250 788 100 004" },
  { id: "EMP-005", name: "Mukamana Diane", role: "intake_officer", factoryId: "FAC-NOR", phone: "+250 788 100 005" },
  { id: "EMP-006", name: "Bizimana Patrick", role: "accountant", factoryId: "FAC-NOR", phone: "+250 788 100 006" },
  { id: "EMP-007", name: "Gatera Olivier", role: "production_manager", factoryId: "FAC-SOU", phone: "+250 788 100 007" },
  { id: "EMP-008", name: "Nyiraneza Aline", role: "intake_officer", factoryId: "FAC-EAS", phone: "+250 788 100 008" },
];

const FIRST = ["Mukamana", "Habimana", "Uwimana", "Niyonzima", "Nshuti", "Mutesi", "Bizimungu", "Uwase", "Kayitesi", "Munyaneza", "Ndayisaba", "Tuyishime", "Iradukunda", "Byiringiro", "Nkurunziza", "Umutoni"];
const LAST = ["Jean", "Alice", "Emmanuel", "Claudine", "Eric", "Josiane", "Fidele", "Solange", "Thierry", "Vestine", "Innocent", "Chantal", "Pascal", "Beatrice", "Aimable", "Consolee"];
const CELLS = ["Kinyinya", "Rusororo", "Kabuga", "Nyakabanda", "Rwaza", "Cyuve", "Kigoma", "Mbazi", "Sake", "Zaza", "Rukomo", "Tare"];

const GRADES: Grade[] = ["A", "B", "C"];
const PRICE_BY_GRADE: Record<Grade, number> = { A: 720, B: 610, C: 480 };

const dayOffsetISO = (daysAgo: number, hour: number, minute: number) => {
  const d = new Date("2026-09-28T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
};

function buildFarmers(): Farmer[] {
  const farmers: Farmer[] = [];
  for (let i = 0; i < 64; i++) {
    const factory = FACTORIES[i % FACTORIES.length]!;
    farmers.push({
      id: `FR${1000 + i}`,
      name: `${pick(FIRST)} ${pick(LAST)}`,
      phone: `+250 78${Math.floor(between(1, 9))} ${Math.floor(between(100, 999))} ${Math.floor(between(100, 999))}`,
      location: `${pick(CELLS)}, ${factory.location.split(",")[1]?.trim() ?? "Rwanda"}`,
      factoryId: factory.id,
      status: rnd() > 0.06 ? "active" : "inactive",
      joinedAt: dayOffsetISO(Math.floor(between(200, 900)), 9, 0),
    });
  }
  return farmers;
}

export function buildDemoData(): DataSet {
  const farmers = buildFarmers();

  const prices: Price[] = GRADES.map((g, i) => ({
    id: `PR-${g}`,
    grade: g,
    pricePerKg: PRICE_BY_GRADE[g],
    effectiveDate: dayOffsetISO(2, 6, 0),
    status: "active",
    factoryId: null,
    ...(i === -1 ? {} : {}),
  }));
  prices.push({
    id: "PR-A-OLD",
    grade: "A",
    pricePerKg: 690,
    effectiveDate: dayOffsetISO(20, 6, 0),
    status: "inactive",
    factoryId: null,
  });

  const intakes: CoffeeIntake[] = [];
  let n = 0;
  for (let day = 29; day >= 0; day--) {
    const perDay = Math.floor(between(4, 11));
    for (let k = 0; k < perDay; k++) {
      const farmer = pick(farmers);
      const officers = EMPLOYEES.filter(
        (e) => e.role === "intake_officer" && e.factoryId === farmer.factoryId,
      );
      const officer = officers[0] ?? EMPLOYEES[1]!;
      const gross = Math.round(between(40, 420));
      const net = Math.round(gross * between(0.93, 0.985));
      intakes.push({
        id: `INT-${(10000 + n++).toString()}`,
        farmerId: farmer.id,
        factoryId: farmer.factoryId,
        date: dayOffsetISO(day, Math.floor(between(7, 17)), Math.floor(between(0, 59))),
        grossWeight: gross,
        netWeight: net,
        moisture: Number(between(9.5, 14.5).toFixed(1)),
        grade: pick(GRADES),
        employeeId: officer.id,
        status: day > 3 ? "paid" : rnd() > 0.55 ? "paid" : "pending_payment",
        sync: "synced",
      });
    }
  }

  const advances: Advance[] = [];
  for (let i = 0; i < 22; i++) {
    const farmer = pick(farmers);
    const amount = Math.round(between(10, 90)) * 1000;
    advances.push({
      id: `ADV-${200 + i}`,
      farmerId: farmer.id,
      factoryId: farmer.factoryId,
      amount,
      date: dayOffsetISO(Math.floor(between(5, 40)), 10, 0),
      settled: rnd() > 0.5 ? amount : 0,
      note: "Inguzanyo y'ibikoresho / Input advance",
    });
  }

  const payouts: Payout[] = [];
  let r = 0;
  for (const intake of intakes.filter((i) => i.status === "paid")) {
    const price = PRICE_BY_GRADE[intake.grade];
    const gross = intake.netWeight * price;
    const cashiers = EMPLOYEES.filter(
      (e) => e.role === "accountant" && e.factoryId === intake.factoryId,
    );
    const deduction =
      rnd() > 0.85 ? Math.min(gross * 0.3, 40000) : 0;
    payouts.push({
      id: `PAY-${5000 + r}`,
      receiptNo: `RCP-${(2600 + r).toString()}`,
      farmerId: intake.farmerId,
      factoryId: intake.factoryId,
      date: intake.date,
      intakeIds: [intake.id],
      grossAmount: Math.round(gross),
      advanceDeduction: Math.round(deduction),
      cashPaid: Math.round(gross - deduction),
      cashierId: (cashiers[0] ?? EMPLOYEES[2]!).id,
    });
    r++;
  }

  const batches: Batch[] = [];
  for (let day = 24; day >= 0; day -= 2) {
    for (const factory of FACTORIES) {
      if (rnd() > 0.72) continue;
      const input = Math.round(between(600, 2600));
      const yieldRate = Number(between(0.16, 0.2).toFixed(3));
      const expected = input * yieldRate;
      const completed = day > 1;
      batches.push({
        id: `BTC-${factory.id.slice(4)}-${(900 + batches.length).toString()}`,
        factoryId: factory.id,
        date: dayOffsetISO(day, 8, 0),
        inputKg: input,
        peelingKg: Math.round(input * between(0.9, 0.98)),
        yieldRate,
        actualOutputKg: completed
          ? Number((expected * between(0.9, 1.06)).toFixed(1))
          : null,
        managerId:
          EMPLOYEES.find(
            (e) => e.role === "production_manager" && e.factoryId === factory.id,
          )?.id ?? "EMP-004",
        status: completed ? "completed" : "active",
      });
    }
  }

  const reconciliations: Reconciliation[] = FACTORIES.flatMap((f, idx) =>
    [1, 2, 3].map((day) => {
      const opening = 500000;
      const paid = Math.round(between(200000, 900000));
      const received = Math.round(between(600000, 1200000));
      const diff = rnd() > 0.7 ? Math.round(between(-8000, 8000)) : 0;
      return {
        id: `REC-${f.id.slice(4)}-${day}`,
        factoryId: f.id,
        date: dayOffsetISO(day, 18, 0),
        openingCash: opening,
        cashReceived: received,
        cashPaid: paid,
        actualClosing: opening + received - paid + diff,
        cashierId:
          EMPLOYEES.find((e) => e.role === "accountant" && e.factoryId === f.id)
            ?.id ?? EMPLOYEES[2]!.id,
        status: diff === 0 ? ("balanced" as const) : ("variance" as const),
      } satisfies Reconciliation & { id: string } as Reconciliation;
    }).map((x, i) => ({ ...x, id: `${x.id}-${idx}${i}` })),
  );

  const auditLogs: AuditLog[] = [];
  const actions: Array<[string, string]> = [
    ["Intake Created", "Coffee Intake"],
    ["Payment Created", "Payments"],
    ["Price Updated", "Daily Pricing"],
    ["Batch Completed", "Production"],
    ["Farmer Registered", "Farmers"],
    ["Reconciliation Submitted", "Cash Drawer"],
  ];
  for (let i = 0; i < 60; i++) {
    const emp = pick(EMPLOYEES.filter((e) => e.role !== "farmer"));
    const [action, module] = pick(actions);
    auditLogs.push({
      id: `LOG-${7000 + i}`,
      user: emp.name,
      role: emp.role,
      action,
      module,
      record: pick(farmers).id,
      factoryId: emp.factoryId ?? pick(FACTORIES).id,
      date: dayOffsetISO(Math.floor(between(0, 14)), Math.floor(between(7, 19)), Math.floor(between(0, 59))),
    });
  }
  auditLogs.sort((a, b) => (a.date < b.date ? 1 : -1));

  const notifications: Notification[] = [
    { id: "NT-1", titleKey: "notif.payment", body: "RCP-2611 · 184,500 RWF", date: dayOffsetISO(0, 10, 42), read: false, kind: "payment" },
    { id: "NT-2", titleKey: "notif.intake", body: "INT-10238 · 240 kg · Grade A", date: dayOffsetISO(0, 9, 12), read: false, kind: "intake" },
    { id: "NT-3", titleKey: "notif.sync", body: "3 records", date: dayOffsetISO(1, 17, 5), read: true, kind: "sync" },
    { id: "NT-4", titleKey: "notif.outstanding", body: "12 farmers", date: dayOffsetISO(1, 8, 30), read: true, kind: "alert" },
  ];

  return {
    factories: FACTORIES,
    employees: EMPLOYEES,
    farmers,
    intakes: intakes.sort((a, b) => (a.date < b.date ? 1 : -1)),
    prices,
    advances,
    payouts,
    batches: batches.sort((a, b) => (a.date < b.date ? 1 : -1)),
    reconciliations,
    auditLogs,
    notifications,
  };
}
