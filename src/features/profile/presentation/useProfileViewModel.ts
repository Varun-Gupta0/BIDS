import { useCallback, useMemo, useState } from 'react';
import { FirebaseProfileRepository } from '@/features/profile/data/firebaseProfileRepository';
import { UserProfile } from '@/shared/types/models';

export function useProfileViewModel() {
  const repo = useMemo(() => new FirebaseProfileRepository(), []);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async (uid: string) => {
    if (!uid) return;
    setLoading(true);
    try {
      const next = await repo.getProfile(uid);
      setProfile(next);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  return { profile, loading, refresh };
}
