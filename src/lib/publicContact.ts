// Public contact channels switch (Admin dashboard → Credit authorisations).
//
// Phone numbers and the WhatsApp link can be hidden from the public pages
// without removing any of the build: every public contact point asks this
// hook before it renders a number or a WhatsApp button. A channel only shows
// when its saved switch is explicitly on, so a failed read never publishes a
// line nobody is answering.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const PUBLIC_CONTACT_QUERY_KEY = ['public-contact-settings'] as const;

export interface PublicContactChannels { phones: boolean; whatsapp: boolean }

export function contactChannelsFromRow(row: unknown, error?: unknown): PublicContactChannels {
  if (error || !row || typeof row !== 'object') return { phones: false, whatsapp: false };
  const value = row as { phones_enabled?: unknown; whatsapp_enabled?: unknown };
  return { phones: value.phones_enabled === true, whatsapp: value.whatsapp_enabled === true };
}

/** Hidden on missing/failed reads; restoring the footer does not enable contact channels. */
export function publicFooterEnabled(row: unknown, error?: unknown): boolean {
  return !error && !!row && typeof row === 'object' && (row as { footer_enabled?: unknown }).footer_enabled === true;
}

export function canAccessFooterSettings(role: string | null | undefined, permissions?: Record<string, boolean> | null): boolean {
  return role === 'super_admin' || (!!role && permissions?.['tab_footer-settings'] === true);
}

export function usePublicContact(): PublicContactChannels & { footer: boolean; loading: boolean } {
  const query = useQuery({
    queryKey: PUBLIC_CONTACT_QUERY_KEY, staleTime: 60000, retry: 1,
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)('public_contact_settings').select('phones_enabled, whatsapp_enabled, footer_enabled').eq('id', 1).maybeSingle();
      return { ...contactChannelsFromRow(data, error), footer: publicFooterEnabled(data, error) };
    },
  });
  return { phones: query.data?.phones === true, whatsapp: query.data?.whatsapp === true, footer: query.data?.footer === true, loading: query.isLoading };
}
