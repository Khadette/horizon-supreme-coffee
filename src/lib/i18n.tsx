import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "rw" | "en";

const dict = {
  "app.name": { rw: "Horizon Supreme Coffee L.T.D", en: "Horizon Supreme Coffee L.T.D" },
  "app.tagline": {
    rw: "Uburyo bwo kugenzura kawa kuva ku muhinzi kugera ku ifu",
    en: "Farmer-to-flour coffee supply chain control",
  },
  "nav.dashboard": { rw: "Ikibaho", en: "Dashboard" },
  "nav.farmers": { rw: "Abahinzi", en: "Farmers" },
  "nav.intake": { rw: "Kwakira kawa", en: "Coffee received" },
  "nav.pricing": { rw: "Ibiciro bya buri munsi", en: "Daily Pricing" },
  "nav.payments": { rw: "Kwishyura abahinzi", en: "Farmer Payments" },
  "nav.reconciliation": { rw: "Kugenzura amafaranga", en: "Cash check" },
  "nav.production": { rw: "Umusaruro", en: "Production" },
  "nav.reports": { rw: "Raporo", en: "Reports" },
  "nav.audit": { rw: "Ibyakozwe muri sisitemu", en: "Activity log" },
  "nav.factories": { rw: "Uruganda", en: "Factories" },
  "nav.portal": { rw: "Urubuga rw'umuhinzi", en: "Farmer Portal" },
  "nav.operations": { rw: "Imirimo", en: "Operations" },
  "nav.finance": { rw: "Imari", en: "Finance" },
  "nav.admin": { rw: "Ubuyobozi", en: "Administration" },

  "common.search": { rw: "Shakisha", en: "Search" },
  "common.export": { rw: "Kuramo Excel", en: "Download Excel" },
  "nav.advances": { rw: "Avansi z'abahinzi", en: "Farmer advances" },
  "nav.staff": { rw: "Abakozi", en: "Team members" },
  "common.print": { rw: "Gucapa", en: "Print" },
  "common.download": { rw: "Kuramo", en: "Download" },
  "common.save": { rw: "Bika", en: "Save" },
  "common.cancel": { rw: "Hagarika", en: "Cancel" },
  "common.confirm": { rw: "Emeza", en: "Confirm" },
  "common.all": { rw: "Byose", en: "All" },
  "common.allFactories": { rw: "Uruganda rwose", en: "All Factories" },
  "common.today": { rw: "Uyu munsi", en: "Today" },
  "common.week": { rw: "Iki cyumweru", en: "This Week" },
  "common.month": { rw: "Uku kwezi", en: "This Month" },
  "common.range": { rw: "Igihe nahisemo", en: "Custom Range" },
  "common.status": { rw: "Imiterere", en: "Status" },
  "common.date": { rw: "Itariki", en: "Date" },
  "common.time": { rw: "Isaha", en: "Time" },
  "common.grade": { rw: "Icyiciro", en: "Grade" },
  "common.factory": { rw: "Uruganda", en: "Factory" },
  "common.farmer": { rw: "Umuhinzi", en: "Farmer" },
  "common.amount": { rw: "Amafaranga", en: "Amount" },
  "common.weight": { rw: "Uburemere", en: "Weight" },
  "common.employee": { rw: "Umukozi", en: "Employee" },
  "common.actions": { rw: "Ibikorwa", en: "Actions" },
  "common.details": { rw: "Ibisobanuro", en: "Details" },
  "common.empty": { rw: "Nta makuru abonetse.", en: "No records found." },
  "common.loading": { rw: "Biratunganywa...", en: "Loading..." },
  "common.back": { rw: "Subira inyuma", en: "Back" },
  "common.logout": { rw: "Sohoka", en: "Log out" },
  "common.language": { rw: "Ururimi", en: "Language" },
  "common.notifications": { rw: "Amatangazo", en: "Notifications" },
  "common.new": { rw: "Bishya", en: "New" },
  "common.filters": { rw: "Muyunguruzi", en: "Filters" },
  "common.total": { rw: "Igiteranyo", en: "Total" },
  "common.phone": { rw: "Telefone", en: "Phone" },
  "common.location": { rw: "Aho aherereye", en: "Location" },
  "common.active": { rw: "Arakora", en: "Active" },
  "common.inactive": { rw: "Ntakora", en: "Inactive" },
  "common.paid": { rw: "Yishyuwe", en: "Paid" },
  "common.pending": { rw: "Bitegereje", en: "Pending" },
  "common.viewAll": { rw: "Reba byose", en: "View all" },
  "common.demoData": {
    rw: "Amakuru y'ikitegererezo (demo)",
    en: "Practice workspace",
  },

  "auth.title": { rw: "Injira muri sisitemu", en: "Sign in" },
  "auth.employee": { rw: "Umukozi", en: "Employee" },
  "auth.farmer": { rw: "Umuhinzi", en: "Farmer" },
  "auth.email": { rw: "Imeyili cyangwa izina", en: "Email or username" },
  "auth.password": { rw: "Ijambobanga", en: "Password" },
  "auth.farmerId": { rw: "Nimero y'umuhinzi cyangwa telefone", en: "Farmer ID or phone" },
  "auth.login": { rw: "Injira", en: "Log in" },
  "auth.forgot": { rw: "Wibagiwe ijambobanga?", en: "Forgot password?" },
  "auth.demoHint": {
    rw: "Hitamo uruhare ugerageze sisitemu",
    en: "Pick a role to explore the system",
  },
  "auth.role": { rw: "Uruhare", en: "Role" },

  "role.super_admin": { rw: "Umuyobozi mukuru", en: "Super Admin" },
  "role.intake_officer": { rw: "Umwakirizi w'ikawa", en: "Receptionist" },
  "role.storekeeper": { rw: "Umubitsi w'ikawa", en: "Storekeeper" },
  "nav.store": { rw: "Ububiko bwa kawa", en: "Dry Coffee Store" },
  "coffee.good": { rw: "Inzima", en: "Good cherries / Inzima" },
  "coffee.floaters": { rw: "Ibihuhwe", en: "Floaters / Ibihuhwe" },
  "coffee.priceQueue": { rw: "Kawa itegereje ibiciro", en: "Coffee waiting for prices" },
  "coffee.approve": { rw: "Emeza ibiciro", en: "Save prices" },
  "coffee.unpriced": { rw: "Itegereje umucungamari", en: "Awaiting accountant" },
  "coffee.legacy": { rw: "Amakuru ya kera", en: "Old delivery" },
  "shift.title": { rw: "Raporo y'igihe cy'akazi", en: "Shift reports" },
  "shift.start": { rw: "Intangiriro (Kigali)", en: "Start (Kigali time)" },
  "shift.end": { rw: "Iherezo (Kigali)", en: "End (Kigali time)" },
  "shift.photo": { rw: "Amafoto ya raporo yanditse", en: "Written report photos" },
  "shift.close": { rw: "Soza igihe cy'akazi", en: "Close shift" },
  "shift.compare": { rw: "Gereranya raporo", en: "Compare reports" },
  "store.receipt": { rw: "Kwakira kawa yumye", en: "Receive dry coffee" },
  "store.dispatch": { rw: "Emeza isohoka", en: "Send out coffee" },
  "store.balance": { rw: "Kawa isigaye", en: "Remaining stock" },
  "store.category": { rw: "Uburyo bwo gutunganya", en: "Coffee type" },
  "store.reference": { rw: "Nimero / Aho ijya", en: "Reference / Destination" },
  "store.daily": { rw: "Igiteranyo cy'umunsi", en: "Daily stock totals" },
  "role.accountant": { rw: "Umubitsi / Umucungamari", en: "Accountant / Cashier" },
  "role.production_manager": { rw: "Umuyobozi w'umusaruro", en: "Production Manager" },
  "role.farmer": { rw: "Umuhinzi", en: "Farmer" },

  "kpi.coffeeReceived": { rw: "Kawa yakiriwe", en: "Total Coffee Received" },
  "kpi.farmers": { rw: "Abahinzi bose", en: "Total Farmers" },
  "kpi.paid": { rw: "Amafaranga yishyuwe", en: "Total Amount Paid" },
  "kpi.outstanding": { rw: "Amafaranga asigaye", en: "Outstanding Payments" },
  "kpi.flour": { rw: "Ifu ya kawa yabonetse", en: "Total Finished Flour" },
  "kpi.factories": { rw: "Uruganda rukora", en: "Active Factories" },
  "kpi.advances": { rw: "Inguzanyo", en: "Advances" },
  "kpi.drawer": { rw: "Amafaranga mu kasho", en: "Cash Drawer Balance" },
  "kpi.farmersPaid": { rw: "Abahinzi bishyuwe", en: "Farmers Paid" },
  "kpi.todayPayments": { rw: "Amafaranga y'uyu munsi", en: "Today's Payments" },
  "kpi.input": { rw: "Kawa yinjiye (KG)", en: "Coffee Input KG" },
  "kpi.expected": { rw: "Ifu iteganijwe (KG)", en: "Expected Output KG" },
  "kpi.actual": { rw: "Ifu yabonetse (KG)", en: "Actual Output KG" },
  "kpi.variance": { rw: "Itandukaniro / Igihombo", en: "Variance / Loss" },
  "kpi.batchesToday": { rw: "Uduce tw'uyu munsi", en: "Today's Batches" },
  "kpi.batchesActive": { rw: "Uduce dukora", en: "Active Batches" },
  "kpi.batchesDone": { rw: "Uduce twarangiye", en: "Completed Batches" },

  "chart.intakeTrend": { rw: "Uko kawa yinjiye", en: "Coffee Intake Trend" },
  "chart.factoryCompare": { rw: "Gereranya inganda", en: "Factory Comparison" },
  "chart.production": { rw: "Incamake y'umusaruro", en: "Production Overview" },
  "chart.payments": { rw: "Incamake y'ubwishyu", en: "Payment Overview" },

  "farmers.nationalId": { rw: "Indangamuntu", en: "Farmer ID / National ID" },
  "farmers.totalPaid": { rw: "Amafaranga yose yishyuwe", en: "Total paid" },
  "report.view": { rw: "Reba raporo", en: "View report" },
  "report.saved": { rw: "Raporo zibitswe", en: "Saved report copies" },
  "report.cashier": { rw: "Ohereza ku mucungamari", en: "Send to Cashier" },
  "report.manager": { rw: "Ohereza ku muyobozi", en: "Send to Manager" },
  "report.admin": { rw: "Ohereza ku muyobozi mukuru", en: "Send to Super Admin" },
  "farmers.title": { rw: "Gucunga abahinzi", en: "Farmers" },
  "farmers.new": { rw: "Andika umuhinzi mushya", en: "Register Farmer" },
  "farmers.delivered": { rw: "Kawa yatanze", en: "Coffee Delivered" },
  "farmers.earnings": { rw: "Amafaranga yinjiye", en: "Total Earnings" },
  "farmers.balance": { rw: "Umwenda usigaye", en: "Outstanding Balance" },
  "farmers.profile": { rw: "Umwirondoro", en: "Farmer name" },
  "farmers.sales": { rw: "Amateka y'ubugurizi", en: "Sales History" },
  "farmers.payments": { rw: "Amateka y'ubwishyu", en: "Payment History" },
  "farmers.ledger": { rw: "Igitabo cy'imari", en: "Farmer balances" },
  "farmers.advances": { rw: "Inguzanyo", en: "Advances" },
  "farmers.activity": { rw: "Ibyakozwe", en: "Activity" },
  "farmers.remove": { rw: "Kuraho umuhinzi", en: "Deactivate Farmer" },
  "farmers.reactivate": { rw: "Ongera umuhinzi", en: "Reactivate Farmer" },
  "farmers.reason": { rw: "Impamvu", en: "Removal Reason" },
  "farmers.notes": { rw: "Ibisobanuro birambuye", en: "Detailed Notes" },
  "farmers.stopped": { rw: "Ntagitanga kawa", en: "No longer supplies coffee" },
  "farmers.moved": { rw: "Yarimutse", en: "Relocated" },
  "farmers.cooperative": { rw: "Yagiye mu rindi koperative", en: "Joined another cooperative" },
  "farmers.policy": { rw: "Yarenze ku mabwiriza", en: "Policy violation" },
  "farmers.deceased": { rw: "Yitabye Imana", en: "Deceased" },
  "farmers.other": { rw: "Indi mpamvu", en: "Other" },
  "pay.remaining": { rw: "Amafaranga asigaye kwishyurwa", en: "Remaining Balance" },
  "pay.invalid": { rw: "Andika amafaranga atarenga umwenda n’inguzanyo.", en: "Enter valid amounts within the balance and open advance." },
  "cloud.signin": { rw: "Injira ubike muri Cloud", en: "Sign in to save to Cloud" },

  "intake.title": { rw: "Kwakira kawa", en: "Coffee received" },
  "intake.new": { rw: "Kwakira kawa bishya", en: "Receive coffee" },
  "intake.gross": { rw: "Uburemere bwose (KG)", en: "Gross Weight KG" },
  "intake.net": { rw: "Uburemere nyako (KG)", en: "Net Weight KG" },
  "intake.moisture": { rw: "Ubuhehere (%)", en: "Moisture %" },
  "intake.slip": { rw: "Inyemezabwakire", en: "Intake Slip" },
  "intake.receiving": { rw: "Amakuru y'uwakiriye", en: "Receiving Information" },
  "intake.coffeeInfo": { rw: "Amakuru ya kawa", en: "Coffee Information" },
  "intake.offline": { rw: "Nta murandasi", en: "Offline Mode" },
  "intake.online": { rw: "Kuri murandasi", en: "Online" },
  "intake.pendingSync": { rw: "Bitegereje kohererezwa", en: "Pending Sync" },
  "intake.syncNow": { rw: "Ohereza ubu", en: "Sync now" },
  "intake.synced": { rw: "Byoherejwe", en: "Synced" },
  "intake.saved": { rw: "Kawa yanditswe neza", en: "Coffee intake saved" },
  "intake.saveAccountant": { rw: "Bika ku mucungamari", en: "Save for accountant" },
  "intake.accountantReport": { rw: "Kuramo raporo y'umucungamari", en: "Download accountant report" },
  "intake.invalid": { rw: "Andika inzima n'ibihuhwe bitari munsi ya zeru, byose hamwe birenze zeru.", en: "Enter non-negative cherry quantities with a total greater than zero." },
  "intake.saveFailed": { rw: "Kawa ntiyabitswe. Reba amakuru wongere ugerageze.", en: "Delivery could not be saved. Check the details and try again." },

  "pricing.title": { rw: "Ibiciro bya kawa ku munsi", en: "Daily Coffee Pricing" },
  "pricing.pricePerKg": { rw: "Igiciro / KG", en: "Price / KG" },
  "pricing.effective": { rw: "Itariki bitangira", en: "Effective Date" },
  "pricing.new": { rw: "Shyiraho igiciro", en: "Create Price" },

  "pay.title": { rw: "Kwishyura umuhinzi", en: "Farmer Payment" },
  "pay.unpaid": { rw: "Kawa itishyuwe", en: "Unpaid Coffee" },
  "pay.gross": { rw: "Amafaranga yose", en: "Amount owed" },
  "pay.deduction": { rw: "Kugabanya inguzanyo", en: "Advance used" },
  "pay.payable": { rw: "Agomba kwishyurwa", en: "Amount to pay" },
  "pay.cash": { rw: "Amafaranga atanzwe", en: "Amount paid" },
  "pay.receipt": { rw: "Inyemezabwishyu", en: "Cash Receipt" },
  "pay.receiptNo": { rw: "Nimero y'inyemezabwishyu", en: "Receipt Number" },
  "pay.cashier": { rw: "Umucungamari", en: "Cashier" },
  "pay.signature": { rw: "Umukono", en: "Signature" },
  "pay.done": { rw: "Ubwishyu bwemejwe", en: "Payment confirmed" },
  "pay.recent": { rw: "Ubwishyu buheruka", en: "Recent Payments" },

  "rec.opening": { rw: "Amafaranga yo mu ntangiriro", en: "Opening Cash" },
  "rec.received": { rw: "Amafaranga yinjiye", en: "Cash Received" },
  "rec.paidOut": { rw: "Amafaranga yasohotse", en: "Cash Paid Out" },
  "rec.expected": { rw: "Asigaye ateganijwe", en: "Expected Closing" },
  "rec.actual": { rw: "Asigaye nyako", en: "Actual Closing" },
  "rec.difference": { rw: "Itandukaniro", en: "Difference" },
  "rec.submit": { rw: "Ohereza igenzura", en: "Submit Reconciliation" },
  "rec.balanced": { rw: "Bihwanye", en: "Balanced" },
  "rec.variance": { rw: "Hari itandukaniro", en: "Variance" },

  "prod.title": { rw: "Umusaruro", en: "Production" },
  "prod.newBatch": { rw: "Ushyireho agace gashya", en: "New Batch" },
  "prod.batch": { rw: "Agace", en: "Batch" },
  "prod.peeling": { rw: "Ibyahwanyijwe (KG)", en: "Peeling / Handling KG" },
  "prod.yield": { rw: "Ijanisha ry'umusaruro", en: "Yield Formula" },
  "prod.manager": { rw: "Umuyobozi", en: "Manager" },
  "prod.history": { rw: "Amateka y'umusaruro", en: "Production History" },
  "prod.above": { rw: "Hejuru y'iteganijwe", en: "Above expected" },
  "prod.below": { rw: "Munsi y'iteganijwe", en: "Below expected" },
  "prod.recordOutput": { rw: "Andika ifu yabonetse", en: "Record actual output" },

  "reports.title": { rw: "Raporo", en: "Reports" },
  "reports.intake": { rw: "Raporo y'ikwakira kawa", en: "Coffee Intake Report" },
  "reports.payment": { rw: "Raporo y'ubwishyu", en: "Farmer Payment Report" },
  "reports.ledger": { rw: "Raporo y'igitabo cy'imari", en: "Financial Ledger Report" },
  "reports.production": { rw: "Raporo y'umusaruro", en: "Production Report" },
  "reports.performance": { rw: "Imikorere y'inganda", en: "Factory Performance Report" },
  "reports.outstanding": { rw: "Raporo y'umwenda usigaye", en: "Outstanding Payments Report" },
  "reports.reconciliation": { rw: "Raporo y'igenzura ry'amafaranga", en: "Cash Reconciliation Report" },

  "portal.sold": { rw: "Kawa yagurishijwe", en: "Total Coffee Sold" },
  "portal.earnings": { rw: "Amafaranga yinjiye", en: "Total Earnings" },
  "portal.paid": { rw: "Amafaranga yahawe", en: "Amount Paid" },
  "portal.balance": { rw: "Umwenda usigaye", en: "Outstanding Balance" },

  "notif.payment": { rw: "Ubwishyu bwemejwe", en: "Payment confirmed" },
  "notif.intake": { rw: "Kawa nshya yakiriwe", en: "New intake recorded" },
  "notif.sync": { rw: "Kohereza byarangiye", en: "Sync completed" },
  "notif.outstanding": { rw: "Hari umwenda usigaye", en: "Outstanding payments" },

  "audit.title": { rw: "Ibyakozwe muri sisitemu", en: "Activity log" },
  "audit.action": { rw: "Igikorwa", en: "Action" },
  "audit.module": { rw: "Igice", en: "Module" },
  "audit.record": { rw: "Inyandiko", en: "Record" },
  "audit.user": { rw: "Umukoresha", en: "User" },

  "fac.title": { rw: "Gucunga inganda", en: "Factory Management" },
  "fac.employees": { rw: "Abakozi", en: "Employees" },
  "fac.output": { rw: "Umusaruro", en: "Production Output" },
  "fac.new": { rw: "Ongeraho uruganda", en: "Add Factory" },
} as const;

export type TKey = keyof typeof dict;

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("rw");

  useEffect(() => {
    const stored = localStorage.getItem("coffee-erp-lang");
    if (stored === "rw" || stored === "en") setLangState(stored);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("coffee-erp-lang", l);
  }, []);

  const t = useCallback((k: TKey) => dict[k]?.[lang] ?? k, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
