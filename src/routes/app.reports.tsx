import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Eye,Download } from "lucide-react";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/erp/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select";
import { useErp,useScoped } from "@/lib/erp-store";
import { reportSections } from "@/lib/workspace-reports";
import { kigaliReportDay } from "@/lib/daily-report";
import { fmtDateTime } from "@/lib/format";
import { exportExcel } from "@/lib/excel";
import { ReportPreview } from "@/components/erp/ReportPreview";
import { SendReport } from "@/components/erp/SendReport";
import type { ReportSection } from "@/lib/types";
export const Route = createFileRoute("/app/reports")({ ssr:false,head:()=>pageHead("Reports"),component:Reports });
function Reports() {
 const { data,session,activePrice,refresh } = useErp();const { scope } = useScoped();const [factory,setFactory] = useState(scope ?? data.factories[0]?.id ?? "");const [day,setDay] = useState(kigaliReportDay(new Date().toISOString()));const [preview,setPreview] = useState<ReportSection[]|null>(null);const [title,setTitle] = useState("Report");const factoryId=scope ?? factory;
 let sections:ReportSection[]=[];let error="";try{sections=reportSections(data,factoryId,day,session?.role ?? "intake_officer",activePrice);}catch(e){error=e instanceof Error ? e.message:"Choose a date and station";}
 const sent=(data.staffReports ?? []).filter(r=>r.factoryId===factoryId && (session?.role === "super_admin" || r.toRole===session?.role || r.fromRole===session?.role));
 return <div className="space-y-6"><PageHeader title="Reports" actions={<><Button variant="outline" onClick={refresh}>Refresh reports</Button><SendReport day={day} /></>} /><div className="flex flex-wrap items-end gap-4">{!scope ? <div className="min-w-48 space-y-2"><Label>Station</Label><Select value={factory} onValueChange={setFactory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{data.factories.map(f=><SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent></Select></div>:null}<div className="space-y-2"><Label htmlFor="report-day">Report date (Kigali)</Label><Input id="report-day" type="date" value={day} onChange={e=>setDay(e.target.value)} /></div><Button variant="outline" disabled={!!error} onClick={()=>{setTitle(`Daily report · ${day}`);setPreview(sections);}}><Eye className="size-4" />View all</Button><Button disabled={!!error} onClick={()=>exportExcel(`station-${factoryId}-${day}`,sections)}><Download className="size-4" />Download Excel</Button></div>{error ? <p role="alert" className="text-destructive">{error}</p>:<section className="divide-y border-y">{sections.map(section=><div key={section.title} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><h2 className="font-semibold">{section.title}</h2><p className="text-xs text-muted-foreground">{section.rows.length} records</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={()=>{setTitle(section.title);setPreview([section]);}}><Eye className="size-4" />View report</Button><Button variant="outline" size="sm" disabled={!section.rows.length} onClick={()=>exportExcel(`${section.title}-${day}`,[section])}><Download className="size-4" />Excel</Button></div></div>)}</section>}
 <section className="space-y-3"><h2 className="font-semibold">Received and sent reports</h2>{sent.length ? sent.map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4"><div><p className="font-medium">{r.senderName} · {r.day}</p><p className="text-xs text-muted-foreground">{fmtDateTime(r.createdAt)} · {r.delivery === "sent" ? "Sent through the system":"Old workspace copy"}</p></div><Button variant="outline" size="sm" onClick={()=>{setTitle(`Report from ${r.senderName}`);setPreview(r.sections);}}><Eye className="size-4" />View report</Button></div>):<p className="text-sm text-muted-foreground">No staff reports yet.</p>}</section><ReportPreview title={title} sections={preview} onClose={()=>setPreview(null)} /></div>;
}
