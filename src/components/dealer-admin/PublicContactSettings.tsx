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
import { PUBLIC_CONTACT_QUERY_KEY, contactChannelsFromRow } from '@/lib/publicContact';
import { SALES_PHONE, CLAIMS_PHONE } from '@/lib/contactNumbers';

type Channel = 'phones' | 'whatsapp';
const COLUMN: Record<Channel, string> = { phones: 'phones_enabled', whatsapp: 'whatsapp_enabled' };
const LOAD_ERROR = 'The contact details setting could not be loaded.';

/** Super Admin only: show or hide phone numbers and WhatsApp on the public pages. */
export default function PublicContactSettings() {
  const queryClient = useQueryClient();
  const [isSuper, setIsSuper] = useState(false);
  const [channels, setChannels] = useState<{ phones: boolean; whatsapp: boolean } | null>(null);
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
        if (!roles?.length) return;
        const { data, error } = await (supabase.from as any)('public_contact_settings').select('phones_enabled, whatsapp_enabled').eq('id', 1).maybeSingle();
        if (!active) return;
        setIsSuper(true);
        if (error || !data) setLoadError(LOAD_ERROR);
        else { setLoadError(''); setChannels(contactChannelsFromRow(data)); }
      } catch { if (active) setLoadError(LOAD_ERROR); }
    })();
    return () => { active = false; };
  }, [attempt]);

  if (loadError) return <div className="space-y-3"><p role="alert" className="text-sm font-bold text-destructive">{loadError}</p><Button variant="outline" onClick={() => setAttempt(value => value + 1)}>Try loading contact details again</Button></div>;
  if (!isSuper || channels === null) return null;

  const save = async (channel: Channel, next: boolean) => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await dealerRequest<any>(signal => (supabase.from as any)('public_contact_settings').update({ [COLUMN[channel]]: next, updated_by: user?.id, updated_at: new Date().toISOString() }).eq('id', 1).select('phones_enabled, whatsapp_enabled').abortSignal(signal).single(), 'The change could not be confirmed. Reload before trying again.');
      if (error || !data) throw new Error(error?.message || 'The change was not saved.');
      const saved = contactChannelsFromRow(data);
      setChannels(saved);
      void queryClient.invalidateQueries({ queryKey: PUBLIC_CONTACT_QUERY_KEY });
      const label = channel === 'phones' ? 'Phone numbers are' : 'WhatsApp is';
      toast.success(`${label} now ${saved[channel] ? 'showing on' : 'hidden from'} the public pages`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'The change could not be confirmed.'); }
    finally { setSaving(false); setPending(null); }
  };

  const rows: { channel: Channel; title: string; detail: string }[] = [
    { channel: 'phones', title: 'Phone numbers', detail: `Sales ${SALES_PHONE} and Claims Helpline ${CLAIMS_PHONE}` },
    { channel: 'whatsapp', title: 'WhatsApp', detail: 'The WhatsApp chat buttons and links' },
  ];
  const pendingLabel = pending?.channel === 'phones' ? 'phone numbers' : 'WhatsApp';

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div>
          <p className="font-semibold">Public contact details</p>
          <p className="mt-1 text-sm text-muted-foreground">Show or hide phone numbers and WhatsApp on the homepage, Contact us, the page header and footer, dealer sign-in and the relaunch notice. Email, the message form and callback requests always stay available.</p>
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
                <label className="flex shrink-0 items-center gap-2 text-sm font-bold">{on ? 'On' : 'Off'}<Switch checked={on} disabled={saving} aria-label={`Show ${row.title.toLowerCase()} on public pages`} onCheckedChange={value => setPending({ channel: row.channel, next: value })} /></label>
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
