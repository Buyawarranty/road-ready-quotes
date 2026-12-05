// Client side of the relaunch pause. The switch and the wording are shared with the
// server (supabase/functions/_shared/relaunchPause.ts), which is what actually refuses
// new warranties; these screens only explain it.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { relaunchPausedFromRow } from '../../supabase/functions/_shared/relaunchPause';

export * from '../../supabase/functions/_shared/relaunchPause';

export const RELAUNCH_PAUSE_QUERY_KEY = ['relaunch-pause'] as const;

export function useRelaunchPause() {
  const query = useQuery({
    queryKey: RELAUNCH_PAUSE_QUERY_KEY, staleTime: 60000, retry: 1,
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)('dealer_relaunch_pause').select('enabled').eq('id', 1).maybeSingle();
      return relaunchPausedFromRow(data, error);
    },
  });
  return { paused: query.data === true, loading: query.isLoading };
}
