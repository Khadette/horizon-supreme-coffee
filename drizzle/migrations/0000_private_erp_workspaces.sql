CREATE TABLE public.erp_workspaces (
 owner_id uuid PRIMARY KEY DEFAULT auth.uid(),
 dataset jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.erp_workspaces TO authenticated;
GRANT ALL ON public.erp_workspaces TO service_role;
ALTER TABLE public.erp_workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read workspace" ON public.erp_workspaces FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Owners create workspace" ON public.erp_workspaces FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners update workspace" ON public.erp_workspaces FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());