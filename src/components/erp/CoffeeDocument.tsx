import { useState } from "react";
import { Upload,FileText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useErp } from "@/lib/erp-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export interface CoffeeFile { name: string;path: string }
export function CoffeeDocumentUpload({ factoryId,value,onChange }: { factoryId: string;value: CoffeeFile | null;onChange: (file: CoffeeFile) => void }) {
 const { companyId,cloudUser } = useErp();const [busy,setBusy] = useState(false);
 return <div className="space-y-2"><Label htmlFor="coffee-document">Supporting document (PDF or photo, up to 5 MB)</Label><Input id="coffee-document" type="file" disabled={busy} accept="application/pdf,image/jpeg,image/png,image/webp" onChange={async (e) => { const file = e.target.files?.[0];if (!file || !companyId || !cloudUser) return;if (file.size > 5*1024*1024 || !["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)) { toast.error("Choose a PDF or photo up to 5 MB");return; }setBusy(true);const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";const path = `${companyId}/${factoryId}/${cloudUser}/${crypto.randomUUID()}.${extension}`;const { error } = await supabase.storage.from("coffee-documents").upload(path,file,{ contentType: file.type,upsert:false });setBusy(false);if (error) toast.error("Could not upload document. Please try again.");else onChange({ name:file.name,path }); }} />{busy ? <p role="status" className="text-sm">Uploading document…</p> : value ? <p className="flex items-center gap-2 text-sm"><FileText className="size-4" />{value.name}</p> : null}</div>;
}
export function CoffeeDocumentLink({ document }: { document: CoffeeFile }) {
 return <Button variant="link" className="h-auto max-w-48 whitespace-normal p-0 text-left text-xs" onClick={async () => { const { data,error } = await supabase.storage.from("coffee-documents").createSignedUrl(document.path,300);if (error || !data) { toast.error("Could not open this document");return; }window.open(data.signedUrl,"_blank","noopener,noreferrer"); }}><FileText className="size-3 shrink-0" />{document.name}</Button>;
}
