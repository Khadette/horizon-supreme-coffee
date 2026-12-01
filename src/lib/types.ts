export type Role =
  | "super_admin"
  | "intake_officer"
  | "accountant"
  | "production_manager"
  | "storekeeper"
  | "farmer";

export type Grade = "A" | "B" | "C";

export interface Factory {
  id: string;
  name: string;
  location: string;
  status: "active" | "inactive";
  employees: number;
}

export interface Employee {
  id: string;
  name: string;
  role: Role;
  factoryId: string | null;
  phone: string;
}

export interface Farmer {
  id: string;
  nationalId?: string;
  name: string;
  phone: string;
  location: string;
  factoryId: string;
  status: "active" | "inactive";
  joinedAt: string;
  removal?: { reason: string; notes: string; date: string; officerId: string; officerName: string };
}

export interface CoffeeIntake {
  id: string;
  farmerId: string;
  factoryId: string;
  date: string; // ISO datetime
  grossWeight: number;
  netWeight: number;
  moisture: number;
  grade: Grade;
  employeeId: string;
  status: "pending_payment" | "paid";
  sync: "synced" | "pending" | "syncing" | "failed";
  pricePerKg?: number;
  goodKg?: number;
  floaterKg?: number;
  goodPrice?: number;
  floaterPrice?: number;
  pricedAt?: string;
  pricedBy?: string;
}

export type DryCategory = "FW" | "Natural" | "Honey" | "Anaerobic";
export type DryGrade = "A" | "B" | "C1" | "C2" | "Triage";
export interface StockMovement {
  id: string;
  factoryId: string;
  category: DryCategory;
  grade: DryGrade;
  kind: "receipt" | "dispatch";
  kg: number;
  date: string;
  reference: string;
  employeeId: string;
  source?: "inside" | "outside";
  party?: string;
  document?: { name: string; path: string };
  approval?: "pending" | "approved" | "rejected";
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  pricePerKg?: number;
  pricedAt?: string;
}
export interface DryPayment { id: string; movementId: string; factoryId: string; amount: number; date: string; cashierId: string }
export interface DryPrice { category: DryCategory; grade: DryGrade; pricePerKg: number; factoryId: string; date: string }
export interface ShiftReport {
  id: string;
  factoryId: string;
  start: string;
  end: string;
  createdAt: string;
  employeeId: string;
  intakeRows: Array<{ id: string; farmerId: string; date: string; goodKg: number; floaterKg: number; legacyKg: number }>;
  photos: Array<{ name: string; dataUrl: string }>;
}

export interface Price {
  id: string;
  grade: Grade;
  pricePerKg: number;
  effectiveDate: string;
  status: "active" | "inactive";
  factoryId: string | null;
}

export interface Advance {
  id: string;
  farmerId: string;
  factoryId: string;
  amount: number;
  date: string;
  settled: number;
  note: string;
}

export interface Payout {
  id: string;
  receiptNo: string;
  farmerId: string;
  factoryId: string;
  date: string;
  intakeIds: string[];
  grossAmount: number;
  advanceDeduction: number;
  cashPaid: number;
  cashierId: string;
}

export interface Batch {
  id: string;
  factoryId: string;
  date: string;
  inputKg: number;
  peelingKg: number;
  yieldRate: number;
  actualOutputKg: number | null;
  managerId: string;
  status: "active" | "completed";
}

export interface Reconciliation {
  id: string;
  factoryId: string;
  date: string;
  openingCash: number;
  cashReceived: number;
  cashPaid: number;
  actualClosing: number;
  cashierId: string;
  status: "balanced" | "variance";
}

export interface AuditLog {
  id: string;
  user: string;
  role: Role;
  action: string;
  module: string;
  record: string;
  factoryId: string;
  date: string;
}

export interface Notification {
  id: string;
  titleKey: string;
  body: string;
  date: string;
  read: boolean;
  kind: "payment" | "intake" | "sync" | "alert";
}

export interface DataSet {
  factories: Factory[];
  employees: Employee[];
  farmers: Farmer[];
  intakes: CoffeeIntake[];
  prices: Price[];
  advances: Advance[];
  payouts: Payout[];
  batches: Batch[];
  reconciliations: Reconciliation[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  stockMovements?: StockMovement[];
  shiftReports?: ShiftReport[];
  cherryPrices?: { good: number; floaters: number };
  staffReports?: StaffReport[];
  dryPrices?: DryPrice[];
  dryPayments?: DryPayment[];
}

export type ReportRow = Record<string, string | number | null>;
export interface ReportSection { title: string; rows: ReportRow[] }
export interface StaffReport {
  id: string;
  factoryId: string;
  day: string;
  fromRole: Role;
  toRole: Role;
  senderName: string;
  createdAt: string;
  sections: ReportSection[];
  delivery: "workspace_copy" | "sent";
}
