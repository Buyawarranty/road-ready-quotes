import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { contactChannelsFromRow } from '@/lib/publicContact';

describe('public contact channels switch', () => {
  it('hides phone numbers and WhatsApp while both switches are off', () => {
    expect(contactChannelsFromRow({ phones_enabled: false, whatsapp_enabled: false })).toEqual({ phones: false, whatsapp: false });
  });
  it('turns each channel back on independently', () => {
    expect(contactChannelsFromRow({ phones_enabled: true, whatsapp_enabled: false })).toEqual({ phones: true, whatsapp: false });
    expect(contactChannelsFromRow({ phones_enabled: false, whatsapp_enabled: true })).toEqual({ phones: false, whatsapp: true });
  });
  it('keeps both hidden when the setting cannot be read', () => {
    expect(contactChannelsFromRow(null)).toEqual({ phones: false, whatsapp: false });
    expect(contactChannelsFromRow({ phones_enabled: true, whatsapp_enabled: true }, new Error('offline'))).toEqual({ phones: false, whatsapp: false });
  });
});
