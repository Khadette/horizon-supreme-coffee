import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { changeWorkspace, enrollUser, loadWorkspace } from "./team.functions";
import type { Actor, Operation } from "./operations";
import { intakeAmount } from "./coffee-operations";
import { pendingBalance } from "./erp-rules";
import type { Advance, Batch, CoffeeIntake, DataSet, Farmer, Grade, Payout, Reconciliation, StockMovement, ShiftReport } from "./types";
export interface Session extends Actor { farmerId?: string }
const emptyData = (): DataSet => ({ factories: [], employees: [], farmers: [], intakes: [], prices: [], advances: [], payouts: [], batches: [], reconciliations: [], auditLogs: [], notifications: [] });
interface Ctx {
  data: DataSet; session: Session | null; cloudUser: string | null; companyId: string | null; saveStatus: string; authError: string; saving: boolean;
  factoryId: string | null; setFactoryId: (id: string | null) => void; online: boolean; setOnline: (v: boolean) => void;
  refresh: () => Promise<void>; logout: () => Promise<void>; activePrice: (grade: Grade) => number;
  transact: (action: Operation["action"], payload: unknown) => Promise<{ data: DataSet; recordId: string }>;
  addFarmer: (f: Omit<Farmer,"id"|"joinedAt"|"status">) => Promise<Farmer>;
  editFarmer: (id: string, input: { name: string; nationalId: string; phone: string; location: string }) => Promise<void>;
  deactivate: (id: string, reason: string, notes: string) => Promise<void>; reactivate: (id: string) => Promise<void>;
  addIntake: (i: Omit<CoffeeIntake,"id"|"status"|"sync">, offline: boolean) => Promise<CoffeeIntake>;
  priceIntake: (id: string, good: number, floaters: number) => Promise<void>; setCherryPrices: (good: number, floaters: number) => Promise<void>;
  addAdvance: (a: Omit<Advance,"id"|"settled">) => Promise<void>; addPayout: (p: Omit<Payout,"id"|"receiptNo">) => Promise<Payout>;
  addStock: (input: Omit<StockMovement,"id"|"employeeId">) => Promise<void>;
  saveReportCopy: (factoryId: string, day: string) => Promise<void>;
  addBatch: (b: Omit<Batch,"id"|"status">) => Promise<Batch>; completeBatch: (id: string, actual: number) => Promise<void>;
  addReconciliation: (r: Omit<Reconciliation,"id"|"status">) => Promise<void>;
  saveShift: (input: Omit<ShiftReport,"id"|"createdAt"|"employeeId"|"intakeRows">) => Promise<void>;
  markNotificationsRead: () => void; syncPending: () => void;
}
const ErpCtx = createContext<Ctx | null>(null);
export function ErpProvider({ children }: { children: ReactNode }) {
  const load = useServerFn(loadWorkspace); const enroll = useServerFn(enrollUser); const change = useServerFn(changeWorkspace);
  const [data, setData] = useState<DataSet>(emptyData); const [session, setSession] = useState<Session | null>(null);
  const [cloudUser, setCloudUser] = useState<string | null>(null); const [companyId, setCompanyId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState("Sign in to save your work"); const [authError, setAuthError] = useState(""); const [saving,setSaving] = useState(false);
  const [factoryId,setFactoryId] = useState<string | null>(null); const [online,setOnline] = useState(true);
  const version = useRef(0); const activeUser = useRef<string | null>(null); const busy = useRef(false);
  const refresh = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { activeUser.current = null; setCloudUser(null); setCompanyId(null); setSession(null); setData(emptyData()); return; }
    activeUser.current = auth.user.id; setCloudUser(auth.user.id);
    try {
      await enroll(); const workspace = await load();
      if (activeUser.current !== auth.user.id) return;
      version.current = workspace.version; setData(workspace.data); setSession(workspace.actor); setCompanyId(workspace.companyId); setFactoryId((old) => workspace.actor.factoryId ?? (workspace.data.factories.some((f) => f.id === old) ? old : null)); setAuthError(""); setSaveStatus("Saved to Cloud");
    } catch (error) { if (activeUser.current === auth.user.id) { setSession(null); setCompanyId(null); setData(emptyData()); setAuthError(error instanceof Error ? error.message : "Could not load your account"); setSaveStatus("Account access is not ready"); } }
  }, [load,enroll]);
  useEffect(() => {
    void refresh();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { activeUser.current = null; setSession(null); setData(emptyData()); setCompanyId(null); setCloudUser(null); setAuthError(""); }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") { setTimeout(() => void refresh(),0); }
    });
    const focus = () => { if (!busy.current && activeUser.current) void refresh(); }; window.addEventListener("focus",focus);
    return () => { listener.subscription.unsubscribe(); window.removeEventListener("focus",focus); };
  }, [refresh]);
  useEffect(() => {
    if (!cloudUser || !session) return;
    try { localStorage.setItem(`coffee-erp-recovery-v2-${cloudUser}`,JSON.stringify(data)); } catch { /* Cloud remains the source of truth when device storage is full. */ }
  },[data,cloudUser,session]);
  const transact = async (action: Operation["action"], payload: unknown) => {
    if (!session || !companyId) throw new Error("Sign in with your assigned account first");
    if (busy.current) throw new Error("Please wait while the previous record is saved");
    if (!online || !navigator.onLine) throw new Error("Connect to the internet before saving this record");
    busy.current = true; setSaving(true); setSaveStatus("Saving…");
    try {
      const result = await change({ data: { operation: { action,payload },version: version.current } });
      version.current = result.version; setData(result.data); setSaveStatus("Saved to Cloud"); return result;
    } catch (error) { setSaveStatus("Not saved — please retry"); throw error; }
    finally { busy.current = false; setSaving(false); }
  };
  const logout = async () => { activeUser.current = null; setSession(null); setData(emptyData()); setCompanyId(null); setCloudUser(null); localStorage.removeItem("coffee-erp-session"); await supabase.auth.signOut(); };
  const value: Ctx = {
    data,session,cloudUser,companyId,saveStatus,authError,saving,factoryId,setFactoryId,online,setOnline,refresh,logout,transact,
    activePrice: (g) => data.prices.find((p) => p.grade === g && p.status === "active")?.pricePerKg ?? 0,
    addFarmer: async (input) => { const result = await transact("farmer.add",input); const record = result.data.farmers.find((f) => f.id === result.recordId); if (!record) throw new Error("Farmer was not saved"); return record; },
    editFarmer: async (id,input) => { await transact("farmer.update",{ id,...input }); },
    deactivate: async (id,reason,notes) => { await transact("farmer.remove",{ id,reason,notes }); },
    reactivate: async (id) => { await transact("farmer.restore",{ id }); },
    addIntake: async (input) => { const result = await transact("intake.add", input); const record = result.data.intakes.find((i) => i.id === result.recordId); if (!record) throw new Error("Delivery was not saved"); return record; },
    priceIntake: async (id,good,floaters) => { await transact("intake.price",{ id,good,floaters }); },
    setCherryPrices: async (good,floaters) => { await transact("cherry.prices",{ good,floaters }); },
    addAdvance: async (input) => { await transact("advance.add",input); },
    addPayout: async (input) => { const result = await transact("payout.add",input); const record = result.data.payouts.find((p) => p.id === result.recordId); if (!record) throw new Error("Payment was not saved"); return record; },
    addStock: async (input) => { await transact("stock.add",input); },
    saveReportCopy: async (factoryId,day) => { await transact("report.send",{ factoryId,day }); },
    addBatch: async (input) => { const result = await transact("batch.add",input); const record = result.data.batches.find((b) => b.id === result.recordId); if (!record) throw new Error("Batch was not saved"); return record; },
    completeBatch: async (id,actual) => { await transact("batch.complete",{ id,actual }); },
    addReconciliation: async (input) => { await transact("cash.check",input); },
    saveShift: async (input) => { await transact("shift.save",input); },
    markNotificationsRead: () => {}, syncPending: () => { void refresh(); },
  };
  return <ErpCtx.Provider value={value}>{children}</ErpCtx.Provider>;
}
export function useErp() { const ctx = useContext(ErpCtx); if (!ctx) throw new Error("useErp must be used inside ErpProvider"); return ctx; }
export function useScoped() {
  const { data,factoryId,session } = useErp(); const scope = session?.role === "super_admin" ? factoryId : session?.factoryId ?? factoryId;
  const match = <T extends { factoryId: string }>(rows: T[]) => scope ? rows.filter((r) => r.factoryId === scope) : rows;
  return { scope, farmers: match(data.farmers), intakes: match(data.intakes), payouts: match(data.payouts), advances: match(data.advances), batches: match(data.batches), reconciliations: match(data.reconciliations), auditLogs: match(data.auditLogs) };
}
export function farmerTotals(farmerId: string,data: DataSet,priceOf: (g: Grade) => number) {
  const intakes = data.intakes.filter((i) => i.farmerId === farmerId); const payouts = data.payouts.filter((p) => p.farmerId === farmerId); const advances = data.advances.filter((a) => a.farmerId === farmerId);
  const weight = intakes.reduce((s,i) => s+i.netWeight,0); const earnings = intakes.reduce((s,i) => s+intakeAmount(i,priceOf),0); const paid = payouts.reduce((s,p) => s+p.cashPaid,0); const advanceTotal = advances.reduce((s,a) => s+a.amount,0); const advanceOpen = advances.reduce((s,a) => s+a.amount-a.settled,0); const pending = pendingBalance(farmerId,data,priceOf);
  return { intakes,payouts,advances,weight,earnings,paid,advanceTotal,advanceOpen,outstanding: Math.max(pending.gross-pending.openAdvance,0) };
}
export function batchMath(b: Batch) { const expected = b.inputKg*b.yieldRate; return { expected,variance: b.actualOutputKg === null ? null : b.actualOutputKg-expected }; }
