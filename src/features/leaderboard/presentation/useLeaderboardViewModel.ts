import { useCallback, useMemo, useState } from 'react';
import { FirebaseLeaderboardRepository } from '@/features/leaderboard/data/firebaseLeaderboardRepository';
import { UserProfile } from '@/shared/types/models';

export function useLeaderboardViewModel() {
  const repo = useMemo(() => new FirebaseLeaderboardRepository(), []);
  const [rows, setRows] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await repo.getDailyLeaderboard();
      setRows(result);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  return { rows, loading, refresh };
}
