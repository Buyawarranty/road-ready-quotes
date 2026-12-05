CREATE TABLE public.dealer_relaunch_pause (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.dealer_relaunch_pause (id, enabled) VALUES (1, false);
GRANT SELECT ON public.dealer_relaunch_pause TO anon, authenticated;
GRANT UPDATE ON public.dealer_relaunch_pause TO authenticated;
GRANT ALL ON public.dealer_relaunch_pause TO service_role;
ALTER TABLE public.dealer_relaunch_pause ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read the relaunch pause" ON public.dealer_relaunch_pause FOR SELECT USING (true);
CREATE POLICY "Super Admin updates the relaunch pause" ON public.dealer_relaunch_pause FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin'));