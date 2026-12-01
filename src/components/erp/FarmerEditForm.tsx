import { useState } from "react";
import { toast } from "sonner";
import type { Farmer } from "@/lib/types";
import { useErp } from "@/lib/erp-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function FarmerEditForm({ farmer,onDone }: { farmer: Farmer;onDone: () => void }) {
 const { editFarmer,saving } = useErp(); const [name,setName] = useState(farmer.name);const [nationalId,setNationalId] = useState(farmer.nationalId ?? "");const [phone,setPhone] = useState(farmer.phone);const [location,setLocation] = useState(farmer.location);
 return <form className="space-y-3 border-y py-4" onSubmit={async (e) => { e.preventDefault();try { await editFarmer(farmer.id,{ name,nationalId,phone,location });toast.success("Farmer details saved");onDone(); } catch(err) { toast.error(err instanceof Error ? err.message : "Could not save farmer"); } }}><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="edit-farmer-name">Farmer name</Label><Input id="edit-farmer-name" required value={name} onChange={(e) => setName(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-farmer-id">National ID (optional)</Label><Input id="edit-farmer-id" maxLength={80} value={nationalId} onChange={(e) => setNationalId(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-farmer-phone">Phone</Label><Input id="edit-farmer-phone" value={phone} onChange={(e) => setPhone(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-farmer-location">Location</Label><Input id="edit-farmer-location" value={location} onChange={(e) => setLocation(e.target.value)} /></div></div><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onDone}>Cancel</Button><Button disabled={saving}>Save farmer details</Button></div></form>;
}
