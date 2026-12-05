import { describe, expect, it } from 'vitest';
import {
  relaunchPausedFromRow, RELAUNCH_DEALER_MESSAGE, RELAUNCH_SIGNUP_MESSAGE,
} from '../../../supabase/functions/_shared/relaunchPause';

describe('relaunch pause', () => {
  it('pauses new warranties only when the switch is saved as on', () => {
    expect(relaunchPausedFromRow({ enabled: true })).toBe(true);
    expect(relaunchPausedFromRow({ enabled: false })).toBe(false);
  });

  it('never blocks a sale when the switch cannot be read', () => {
    expect(relaunchPausedFromRow(null)).toBe(false);
    expect(relaunchPausedFromRow({ enabled: true }, { message: 'timeout' })).toBe(false);
    expect(relaunchPausedFromRow({ enabled: 'true' })).toBe(false);
  });

  it('tells dealers purchased warranties are honoured and new ones wait for relaunch', () => {
    expect(RELAUNCH_DEALER_MESSAGE).toContain('already purchased is honoured as usual');
    expect(RELAUNCH_DEALER_MESSAGE).toContain('new warranties are paused until we relaunch');
  });

  it('tells new dealerships they will hear back over the coming months', () => {
    expect(RELAUNCH_SIGNUP_MESSAGE).toContain('over the coming months');
  });
});
