import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { dealerRequest } from '@/lib/dealerRequest';
import { PUBLIC_CONTACT_QUERY_KEY, contactChannelsFromRow, publicFooterEnabled } from '@/lib/publicContact';
import { SALES_PHONE, CLAIMS_PHONE } from '@/lib/contactNumbers';

type Channel = 'phones' | 'whatsapp' | 'footer';
const COLUMN: Record<Channel, string> = { phones: 'phones_enabled', whatsapp: 'whatsapp_enabled', footer: 'footer_enabled' };
const LOAD_ERROR = 'The contact details setting could not be loaded.';

/** Super Admin only: show or hide phone numbers and WhatsApp on the public pages. */
export default function PublicContactSettings({ footerOnly = false }: { footerOnly?: boolean }) {
  const queryClient = useQueryClient();
  const [isSuper, setIsSuper] = useState(false);
  const [channels, setChannels] = useState<{ phones: boolean; whatsapp: boolean; footer: boolean } | null>(null);
  const [pending, setPending] = useState<{ channel: Channel; next: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'super_admin');
        if (!roles?.length && !footerOnly) return;
        const { data, error } = await (supabase.from as any)('public_contact_settings').select('phones_enabled, whatsapp_enabled, footer_enabled').eq('id', 1).maybeSingle();
        if (!active) return;
        setIsSuper(!!roles?.length);
        if (error || !data) setLoadError(LOAD_ERROR);
        else { setLoadError(''); setChannels({ ...contactChannelsFromRow(data), footer: publicFooterEnabled(data) }); }
      } catch { if (active) setLoadError(LOAD_ERROR); }
    })();
    return () => { active = false; };
  }, [attempt, footerOnly]);

  if (loadError) return <div className="space-y-3"><p role="alert" className="text-sm font-bold text-destructive">{loadError}</p><Button variant="outline" onClick={() => setAttempt(value => value + 1)}>Try loading contact details again</Button></div>;
  if ((!isSuper && !footerOnly) || channels === null) return null;

  const save = async (channel: Channel, next: boolean) => {
    if (!isSuper) return;
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await dealerRequest<any>(signal => (supabase.from as any)('public_contact_settings').update({ [COLUMN[channel]]: next, updated_by: user?.id, updated_at: new Date().toISOString() }).eq('id', 1).select('phones_enabled, whatsapp_enabled, footer_enabled').abortSignal(signal).single(), 'The change could not be confirmed. Reload before trying again.');
      if (error || !data) throw new Error(error?.message || 'The change was not saved.');
      const saved = { ...contactChannelsFromRow(data), footer: publicFooterEnabled(data) };
      setChannels(saved);
      void queryClient.invalidateQueries({ queryKey: PUBLIC_CONTACT_QUERY_KEY });
      const label = channel === 'phones' ? 'Phone numbers are' : channel === 'footer' ? 'The footer is' : 'WhatsApp is';
      toast.success(`${label} now ${saved[channel] ? 'showing on' : 'hidden from'} the public pages`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'The change could not be confirmed.'); }
    finally { setSaving(false); setPending(null); }
  };

  const rows: { channel: Channel; title: string; detail: string }[] = footerOnly ? [
    { channel: 'footer', title: 'Entire footer', detail: 'All footer content, links and company details. The design stays saved when hidden.' },
  ] : [
    { channel: 'phones', title: 'Phone numbers', detail: `Sales ${SALES_PHONE} and Claims Helpline ${CLAIMS_PHONE}` },
    { channel: 'whatsapp', title: 'WhatsApp', detail: 'The WhatsApp chat buttons and links' },
  ];
  const pendingLabel = pending?.channel === 'phones' ? 'phone numbers' : pending?.channel === 'footer' ? 'the entire footer' : 'WhatsApp';

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div>
          <h2 className="font-semibold">{footerOnly ? 'Footer settings' : 'Public contact details'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{footerOnly ? 'Show or hide the entire public footer. Nothing is deleted. Restoring it keeps phone and WhatsApp switches unchanged. Only Super Admin can change this setting.' : 'Show or hide phone numbers and WhatsApp on the homepage, Contact us, the page header and footer, dealer sign-in and the relaunch notice. Email, the message form and callback requests remain available on their pages.'}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map(row => {
            const on = channels[row.channel];
            return (
              <div key={row.channel} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold">{row.title}
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${on ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>{on ? 'Showing' : 'Hidden'}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">{row.detail}</p>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm font-bold">{on ? 'On' : 'Off'}<Switch checked={on} disabled={saving || !isSuper} aria-label={`Show ${row.title.toLowerCase()} on public pages`} onCheckedChange={value => setPending({ channel: row.channel, next: value })} /></label>
              </div>
            );
          })}
        </div>
      </CardContent>
      <AlertDialog open={pending !== null} onOpenChange={open => { if (!open && !saving) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.next ? `Show ${pendingLabel} again?` : `Hide ${pendingLabel}?`}</AlertDialogTitle>
            <AlertDialogDescription>{pending?.next
              ? `Visitors will see ${pendingLabel} on the public pages again straight away.`
              : `Visitors will no longer see ${pendingLabel} on the public pages. Nothing is deleted; switch it back on at any time.`}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={event => { event.preventDefault(); if (pending) void save(pending.channel, pending.next); }}>{saving ? 'Saving…' : pending?.next ? 'Yes, show' : 'Yes, hide'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
