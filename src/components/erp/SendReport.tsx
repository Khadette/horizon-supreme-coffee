import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useErp } from "@/lib/erp-store";
import { kigaliReportDay } from "@/lib/daily-report";
import { isReportingRole,reportSections } from "@/lib/workspace-reports";
import { ReportTable } from "./ReportPreview";
export function SendReport({day:initialDay}:{day?:string}){
 const {data,session,activePrice,saveReportCopy,saving}=useErp();const [open,setOpen]=useState(false);const [day,setDay]=useState(initialDay ?? kigaliReportDay(new Date().toISOString()));
 if(!session || !isReportingRole(session.role) || !session.factoryId)return null;
 const title=session.role === "intake_officer" ? "Send report to cashier":session.role === "accountant" ? "Send report to manager":"Send report to Super Admin";
 let sections:ReturnType<typeof reportSections>=[];let error="";try{sections=reportSections(data,session.factoryId,day,session.role,activePrice);}catch(e){error=e instanceof Error ? e.message:"Choose a valid report date";}
 return <><Button variant="outline" onClick={()=>{if(initialDay)setDay(initialDay);setOpen(true);}}><Send className="size-4" />{title}</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl"><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader><div className="space-y-2"><Label htmlFor="send-report-day">Report date (Kigali)</Label><Input id="send-report-day" type="date" value={day} onChange={e=>setDay(e.target.value)} /></div>{error ? <p className="text-destructive">{error}</p>:sections.map(s=><ReportTable key={s.title} section={s} />)}<Button disabled={!!error || saving} onClick={async()=>{try{await saveReportCopy(session.factoryId ?? "",day);toast.success("Report sent");setOpen(false);}catch(e){toast.error(e instanceof Error ? e.message:"Could not send report");}}}><Send className="size-4" />Send report</Button></DialogContent></Dialog></>;
}
