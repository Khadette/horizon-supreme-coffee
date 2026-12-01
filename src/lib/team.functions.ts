import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { operationSchema, runOperation, visibleWorkspace, type Actor } from "./operations";
import type { DataSet } from "./types";
import type { Json } from "@/integrations/supabase/types";

export const enrollUser = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("enroll_coffee_user");
  if (error) throw new Error(error.message); return data;
});
export const loadWorkspace = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: membership, error } = await context.supabase.from("user_roles").select("company_id,role,station_id").eq("user_id", context.userId).single();
  if (error || !membership) throw new Error("Ask your administrator for an invitation");
  const role = z.enum(["super_admin","intake_officer","accountant","production_manager","storekeeper"]).parse(membership.role);
  const { data: profile } = await context.supabase.from("profiles").select("full_name").eq("id", context.userId).single();
  const actor: Actor = { userId: context.userId, role, factoryId: role === "super_admin" ? null : membership.station_id, name: profile?.full_name || "Team member" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: workspace, error: readError } = await supabaseAdmin.from("company_workspaces").select("dataset,version").eq("id", membership.company_id).single();
  if (readError || !workspace) throw new Error("Could not load your company records");
  const { data: staff } = await supabaseAdmin.from("company_staff").select("user_id,full_name,role,station_id").eq("company_id", membership.company_id).order("invited_at", { ascending: false }).limit(500);
  const dataset = workspace.dataset as unknown as DataSet;
  const employees = (staff ?? []).filter((s) => s.user_id && (actor.role === "super_admin" || s.station_id === actor.factoryId)).map((s) => ({ id: s.user_id ?? "", name: s.full_name, role: z.enum(["super_admin","intake_officer","accountant","production_manager","storekeeper"]).parse(s.role), factoryId: s.role === "super_admin" ? null : s.station_id, phone: "" }));
  return { companyId: membership.company_id, version: workspace.version, actor, data: visibleWorkspace({ ...dataset, employees }, actor) };
});
export const changeWorkspace = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: { operation: z.input<typeof operationSchema>; version: number }) => z.object({ operation: operationSchema, version: z.number().int().nonnegative() }).parse(input)).handler(async ({ context, data: input }) => {
  const { data: membership } = await context.supabase.from("user_roles").select("company_id,role,station_id").eq("user_id", context.userId).single();
  if (!membership) throw new Error("Ask your administrator for an invitation");
  const { data: profile } = await context.supabase.from("profiles").select("full_name").eq("id", context.userId).single();
  const actor: Actor = { userId: context.userId, role: z.enum(["super_admin","intake_officer","accountant","production_manager","storekeeper"]).parse(membership.role), factoryId: membership.role === "super_admin" ? null : membership.station_id, name: profile?.full_name || "Team member" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: workspace } = await supabaseAdmin.from("company_workspaces").select("dataset,version").eq("id", membership.company_id).single();
  if (!workspace || workspace.version !== input.version) throw new Error("Another user changed these records. Refresh and try again");
  if (input.operation.action === "stock.add") {
    const doc = z.object({ factoryId: z.string(), document: z.object({ name: z.string(), path: z.string() }).optional() }).parse(input.operation.payload);
    if (doc.document) {
      const prefix = `${membership.company_id}/${doc.factoryId}/${context.userId}/`;
      if (!doc.document.path.startsWith(prefix) || doc.document.path.includes("..")) throw new Error("Upload your own supporting document for this station");
      const { data: files, error } = await supabaseAdmin.storage.from("coffee-documents").list(prefix.slice(0,-1), { search: doc.document.path.slice(prefix.length), limit: 2 });
      if (error || !files?.some((f) => f.name === doc.document?.path.slice(prefix.length))) throw new Error("The supporting document was not uploaded");
    }
  }
  const result = runOperation(workspace.dataset as unknown as DataSet, input.operation, actor);
  const { data: version, error } = await supabaseAdmin.rpc("commit_coffee_workspace", { cid: membership.company_id, expected_version: input.version, new_dataset: result.data as unknown as Json });
  if (error) throw new Error(error.message);
  return { data: visibleWorkspace(result.data, actor), version, recordId: result.recordId };
});
export const listStaff = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: membership } = await context.supabase.from("user_roles").select("company_id,role").eq("user_id", context.userId).single();
  if (membership?.role !== "super_admin") throw new Error("Only Super Admin can view the team");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("company_staff").select("id,full_name,id_number,role,station_id,email,status").eq("company_id", membership.company_id).order("invited_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message); return data ?? [];
});
export const inviteStaff = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: { fullName: string; idNumber: string; role: string; station: string; email: string; password: string; origin: string }) => z.object({ fullName: z.string().trim().min(2).max(200), idNumber: z.string().trim().max(80), role: z.enum(["super_admin","intake_officer","accountant","production_manager","storekeeper"]), station: z.string().trim().min(2).max(120), email: z.string().email().transform((v) => v.toLowerCase()), password: z.string().min(8, "Password must have at least 8 characters").max(72), origin: z.string().url() }).parse(input)).handler(async ({ context, data: input }) => {
  const { data: membership } = await context.supabase.from("user_roles").select("company_id,role").eq("user_id", context.userId).single();
  if (membership?.role !== "super_admin") throw new Error("Only Super Admin can invite team members");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: workspace } = await supabaseAdmin.from("company_workspaces").select("dataset,version").eq("id", membership.company_id).single();
  if (!workspace) throw new Error("Could not load your company records");
  const ds = workspace.dataset as unknown as DataSet;
  const typed = input.station.trim();
  let factory = ds.factories.find((f) => f.id === typed || f.name.trim().toLowerCase() === typed.toLowerCase());
  if (!factory) {
    factory = { id: `STATION-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, name: typed, status: "active", location: "Rwanda", employees: 0 };
    const { error: stationError } = await supabaseAdmin.rpc("commit_coffee_workspace", { cid: membership.company_id, expected_version: workspace.version, new_dataset: { ...ds, factories: [...ds.factories, factory] } as unknown as Json });
    if (stationError) throw new Error("Could not save the new station. Try again");
  }
  input.station = factory.id;
  const { data: existing } = await supabaseAdmin.from("company_staff").select("id,company_id,status,role,station_id,email").eq("email", input.email).maybeSingle();
  if (existing && (existing.company_id !== membership.company_id || existing.status === "active")) throw new Error("This email already belongs to a registered team member");
  const { error: saveError } = await supabaseAdmin.from("company_staff").upsert({ ...(existing ? { id: existing.id } : {}), company_id: membership.company_id, full_name: input.fullName, id_number: input.idNumber, role: input.role, station_id: input.station, email: input.email }, { onConflict: "email" });
  if (saveError) throw new Error(saveError.message);
  const { error } = await supabaseAdmin.auth.admin.createUser({ email: input.email, password: input.password, email_confirm: true, user_metadata: { full_name: input.fullName, must_change_password: true } });
  if (error) {
    const exists = (error as { code?: string }).code === "email_exists" || /already been registered/i.test(error.message);
    if (exists) return { success: true, alreadyRegistered: true };
    console.error("createUser failed", error.message);
    throw new Error("Details saved, but the account could not be created. Try again.");
  }
  return { success: true, alreadyRegistered: false };
});
export const removeStaff = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: { staffId: string }) => z.object({ staffId: z.string().uuid() }).parse(input)).handler(async ({ context, data: input }) => {
  const { data: membership } = await context.supabase.from("user_roles").select("company_id,role").eq("user_id", context.userId).single();
  if (membership?.role !== "super_admin") throw new Error("Only Super Admin can remove team members");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: member } = await supabaseAdmin.from("company_staff").select("id,user_id,company_id").eq("id", input.staffId).maybeSingle();
  if (!member || member.company_id !== membership.company_id) throw new Error("Team member not found");
  if (member.user_id === context.userId) throw new Error("You cannot remove your own account");
  if (member.user_id) {
    const { error: roleError } = await supabaseAdmin.from("user_roles").delete().eq("user_id", member.user_id).eq("company_id", membership.company_id);
    if (roleError) throw new Error("Could not remove access. Try again");
  }
  const { error } = await supabaseAdmin.from("company_staff").delete().eq("id", member.id);
  if (error) throw new Error("Could not remove this team member. Try again");
  return { success: true };
});
