import { useCallback, useMemo, useState } from 'react';
import { FirebaseNotificationRepository } from '@/features/notifications/data/firebaseNotificationRepository';
import { AppNotification } from '@/shared/types/models';

export function useNotificationsViewModel(userId: string) {
  const repo = useMemo(() => new FirebaseNotificationRepository(), []);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const next = await repo.listByUser(userId);
      setItems(next);
    } finally {
      setLoading(false);
    }
  }, [repo, userId]);

  const markRead = useCallback(
    async (notificationId: string) => {
      await repo.markRead(notificationId);
      await refresh();
    },
    [repo, refresh],
  );

  return { items, loading, refresh, markRead };
}
