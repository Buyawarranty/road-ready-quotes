import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { contactChannelsFromRow, publicFooterEnabled, canAccessFooterSettings } from '@/lib/publicContact';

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


describe('public footer visibility', () => {
  it('hides the entire footer while off', () => {
    expect(publicFooterEnabled({ footer_enabled: false })).toBe(false);
  });
  it('restores the footer independently of phone and WhatsApp', () => {
    const row = { footer_enabled: true, phones_enabled: false, whatsapp_enabled: false };
    expect(publicFooterEnabled(row)).toBe(true);
    expect(contactChannelsFromRow(row)).toEqual({ phones: false, whatsapp: false });
  });
  it('stays hidden for missing settings and failed reads', () => {
    for (const row of [null, {}, { footer_enabled: 'true' }]) expect(publicFooterEnabled(row)).toBe(false);
    expect(publicFooterEnabled({ footer_enabled: true }, new Error('offline'))).toBe(false);
  });
  it('defaults section access off except for Super Admin', () => {
    expect(canAccessFooterSettings('super_admin')).toBe(true);
    for (const role of ['admin', 'dev_tester', 'manager', 'bdm', 'sales']) expect(canAccessFooterSettings(role)).toBe(false);
  });
  it('allows explicitly granted staff to view settings without changing server write permissions', () => {
    expect(canAccessFooterSettings('admin', { 'tab_footer-settings': true })).toBe(true);
    expect(canAccessFooterSettings('admin', { 'tab_footer-settings': false })).toBe(false);
    expect(canAccessFooterSettings(null, { 'tab_footer-settings': true })).toBe(false);
  });
});
