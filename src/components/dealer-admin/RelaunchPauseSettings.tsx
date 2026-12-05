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
import { RELAUNCH_PAUSE_QUERY_KEY, RELAUNCH_DEALER_MESSAGE, RELAUNCH_SIGNUP_MESSAGE } from '@/lib/relaunchPause';

/** Super Admin only: pause new warranties and new dealer accounts while Panda Protect is being upgraded. */
export default function RelaunchPauseSettings() {
  const queryClient = useQueryClient();
  const [isSuper, setIsSuper] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [pending, setPending] = useState<boolean | null>(null);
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
        const { data, error } = await (supabase.from as any)('dealer_relaunch_pause').select('enabled').eq('id', 1).maybeSingle();
        if (!active) return;
        setIsSuper(true);
        if (error || !data) setLoadError('The relaunch pause setting could not be loaded.');
        else { setLoadError(''); setEnabled(data.enabled === true); }
      } catch { if (active) setLoadError('The relaunch pause setting could not be loaded.'); }
    })();
    return () => { active = false; };
  }, [attempt]);

  if (loadError) return <div className="space-y-3"><p role="alert" className="text-sm font-bold text-destructive">{loadError}</p><Button variant="outline" onClick={() => setAttempt(value => value + 1)}>Try loading the pause again</Button></div>;
  if (!isSuper || enabled === null) return null;

  const save = async (next: boolean) => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await dealerRequest<any>(signal => (supabase.from as any)('dealer_relaunch_pause').update({ enabled: next, updated_by: user?.id, updated_at: new Date().toISOString() }).eq('id', 1).select('enabled').abortSignal(signal).single(), 'The change could not be confirmed. Reload before trying again.');
      if (error || !data) throw new Error(error?.message || 'The change was not saved.');
      setEnabled(data.enabled === true);
      void queryClient.invalidateQueries({ queryKey: RELAUNCH_PAUSE_QUERY_KEY });
      toast.success(data.enabled ? 'Relaunch pause is on: new warranties are paused' : 'Relaunch pause is off: dealers can buy warranties again');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'The change could not be confirmed.'); }
    finally { setSaving(false); setPending(null); }
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-semibold">Relaunch pause
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${enabled ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>{enabled ? 'Sales are paused' : 'Sales are open'}</span></p>
            <p className="mt-1 text-sm text-muted-foreground">{enabled
              ? 'On: dealers and partner links cannot start a new warranty, and sign-up collects interest only. Warranties already purchased, claims, documents and cancellations carry on as usual.'
              : 'Off: dealers buy warranties and sign up as normal.'}</p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-sm font-bold">{enabled ? 'On' : 'Off'}<Switch checked={enabled} disabled={saving} onCheckedChange={value => setPending(value)} /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border p-3"><p className="text-xs font-bold text-muted-foreground">What signed-in dealers read</p><p className="mt-1 text-sm">{RELAUNCH_DEALER_MESSAGE}</p></div>
          <div className="rounded-lg border border-border p-3"><p className="text-xs font-bold text-muted-foreground">What new dealerships read</p><p className="mt-1 text-sm">{RELAUNCH_SIGNUP_MESSAGE}</p></div>
        </div>
      </CardContent>
      <AlertDialog open={pending !== null} onOpenChange={open => { if (!open && !saving) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending ? 'Pause new warranties?' : 'Reopen warranty sales?'}</AlertDialogTitle>
            <AlertDialogDescription>{pending
              ? 'Every dealer and partner link stops being able to start a new warranty straight away, and sign-up becomes “register your interest”. Warranties already purchased stay honoured.'
              : 'Dealers and partner links can buy warranties again straight away, and sign-up returns to normal.'}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={event => { event.preventDefault(); if (pending !== null) void save(pending); }}>{saving ? 'Saving…' : pending ? 'Yes, pause sales' : 'Yes, reopen sales'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
