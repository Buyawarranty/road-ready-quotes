import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, ShieldCheck, Phone } from 'lucide-react';
import { DealerLayout } from '@/components/dealer/DealerLayout';
import { useRelaunchPause, RELAUNCH_DEALER_TITLE, RELAUNCH_DEALER_MESSAGE } from '@/lib/relaunchPause';
import { usePublicContact } from '@/lib/publicContact';
import { CLAIMS_PHONE, CLAIMS_PHONE_TEL, SALES_PHONE, SALES_PHONE_TEL } from '@/lib/contactNumbers';

/** Replaces the new-quote journey while the pause is on. */
export function RelaunchSalesPaused() {
  const contact = usePublicContact();
  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-card p-5 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary"><Wrench className="h-7 w-7" aria-hidden="true" /></span>
      <h1 className="mt-4 text-2xl font-black text-foreground">{RELAUNCH_DEALER_TITLE}</h1>
      <p className="mt-3 text-base text-muted-foreground">{RELAUNCH_DEALER_MESSAGE}</p>
      <p className="mt-4 flex items-start justify-center gap-2 text-sm font-semibold text-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">Your existing warranties, documents and claims are all still here.</span>
      </p>
      <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
        <Link to="/dealer-portal/warranties" className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">View my warranties</Link>
        <Link to="/dealer-portal/claims/new" className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground">Start a claim</Link>
      </div>
      {contact.phones && <div className="mt-6 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-6">
        <a href={CLAIMS_PHONE_TEL} className="inline-flex min-h-11 items-center gap-2 font-semibold text-foreground"><Phone className="h-4 w-4" aria-hidden="true" />Claims Helpline {CLAIMS_PHONE}</a>
        <a href={SALES_PHONE_TEL} className="inline-flex min-h-11 items-center gap-2 font-semibold text-foreground"><Phone className="h-4 w-4" aria-hidden="true" />Sales {SALES_PHONE}</a>
      </div>}
    </section>
  );
}

/** Wraps the pages that start a new warranty: while paused they show the notice instead. */
export function RelaunchGate({ children }: { children: React.ReactNode }) {
  const { paused, loading } = useRelaunchPause();
  if (loading) return null;
  if (paused) return <DealerLayout><RelaunchSalesPaused /></DealerLayout>;
  return <>{children}</>;
}
