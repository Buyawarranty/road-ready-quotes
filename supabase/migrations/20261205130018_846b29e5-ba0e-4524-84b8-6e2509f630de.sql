CREATE TABLE public.public_contact_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  phones_enabled boolean NOT NULL DEFAULT false,
  whatsapp_enabled boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.public_contact_settings (id, phones_enabled, whatsapp_enabled) VALUES (1, false, false);
GRANT SELECT ON public.public_contact_settings TO anon, authenticated;
GRANT UPDATE ON public.public_contact_settings TO authenticated;
GRANT ALL ON public.public_contact_settings TO service_role;
ALTER TABLE public.public_contact_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read the public contact settings" ON public.public_contact_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Super Admin updates the public contact settings" ON public.public_contact_settings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin'));