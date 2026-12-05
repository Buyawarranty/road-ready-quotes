// Relaunch pause: one Super Admin switch (dealer_relaunch_pause.id = 1) that stops
// new warranties being issued and turns dealer sign-up into "register your interest".
// Cover already purchased is untouched: payment completion, claims, documents and
// cancellations keep working. Wording lives here so every screen, email and
// server refusal says the same thing.

export const RELAUNCH_DEALER_TITLE = "We're upgrading Panda Protect — back shortly";
export const RELAUNCH_DEALER_MESSAGE =
  "We're improving the Panda Protect dealer portal, so new warranties are paused until we relaunch. " +
  "Every warranty you have already purchased is honoured as usual: your customers stay covered and claims are handled as normal. " +
  "We'll email you as soon as new warranties are available again.";

export const RELAUNCH_SIGNUP_TITLE = "We're getting ready to relaunch";
export const RELAUNCH_SIGNUP_MESSAGE =
  "Panda Protect is being upgraded to give dealers a faster, simpler way to protect their customers. " +
  "New dealer accounts open again at relaunch. Register your interest today and you'll be first in line: " +
  "we'll be in touch over the coming months, ahead of relaunch, with your early access.";
export const RELAUNCH_SIGNUP_THANKS =
  "You're on the list. We're upgrading Panda Protect and will be in touch over the coming months, ahead of relaunch, with your early access.";

export const RELAUNCH_CUSTOMER_MESSAGE =
  "Panda Protect is being upgraded, so new warranties are paused until we relaunch. Warranties already purchased are honoured as usual. Please check back shortly.";

export const SALES_PAUSED_CODE = 'SALES_PAUSED';

/** Only an explicit saved "on" pauses sales; an unreadable setting never blocks a sale. */
export function relaunchPausedFromRow(row: { enabled?: unknown } | null | undefined, error?: unknown): boolean {
  return !error && row?.enabled === true;
}

// deno-lint-ignore no-explicit-any
export async function isRelaunchPaused(admin: any): Promise<boolean> {
  try {
    const { data, error } = await admin.from('dealer_relaunch_pause').select('enabled').eq('id', 1).maybeSingle();
    if (error) console.warn('relaunch pause setting unreadable', error.message);
    return relaunchPausedFromRow(data, error);
  } catch (e) {
    console.warn('relaunch pause setting unreadable', e);
    return false;
  }
}
