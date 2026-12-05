import React from 'react';
import { Wrench } from 'lucide-react';
import {
  RELAUNCH_DEALER_TITLE, RELAUNCH_DEALER_MESSAGE, RELAUNCH_SIGNUP_TITLE, RELAUNCH_SIGNUP_MESSAGE,
} from '@/lib/relaunchPause';

/** Slim notice shown across the signed-in dealer portal while the pause is on. */
export function RelaunchDealerBanner() {
  return (
    <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4">
      <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-foreground">{RELAUNCH_DEALER_TITLE}</p>
        <p className="mt-1 text-sm text-foreground">{RELAUNCH_DEALER_MESSAGE}</p>
      </div>
    </div>
  );
}

/** Notice for dealerships registering their interest while the pause is on. */
export function RelaunchSignupNotice({ className = '' }: { className?: string }) {
  return (
    <div role="status" className={`flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-left ${className}`}>
      <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-foreground">{RELAUNCH_SIGNUP_TITLE}</p>
        <p className="mt-1 text-sm text-foreground">{RELAUNCH_SIGNUP_MESSAGE}</p>
      </div>
    </div>
  );
}
