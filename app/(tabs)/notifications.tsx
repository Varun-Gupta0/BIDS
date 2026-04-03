import { useEffect } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useNotificationsViewModel } from '@/features/notifications/presentation/useNotificationsViewModel';
import { useSessionStore } from '@/shared/state/sessionStore';
import { Card } from '@/shared/ui/Card';

export default function NotificationsScreen() {
  const user = useSessionStore((s) => s.user);
  const { items, refresh, markRead } = useNotificationsViewModel(user?.uid ?? '');

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const renderLabel = (type: string, payload: Record<string, string | number>) => {
    if (type === 'rank_dropped') {
      return `You dropped from #${payload.previousRank} to #${payload.currentRank}`;
    }
    if (type === 'surpassed') {
      return `You were surpassed. Now at #${payload.currentRank}`;
    }
    if (type === 'close_to_top3') {
      return `Only ${payload.pointsAway ?? 0} points away from Top 3`;
    }
    if (type === 'like') return 'Someone liked your post';
    if (type === 'daily_reminder') return 'Daily reminder: protect your rank';
    return type.replace('_', ' ');
  };

  return (
    <View className="flex-1 bg-bids-background p-4">
      <Text className="mb-4 text-2xl font-bold text-white">Notifications</Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => markRead(item.id)}>
            <Card>
              <Text className="text-white">{renderLabel(item.type, item.payload)}</Text>
              {!item.read && <Text className="text-bids-yellow">Unread</Text>}
            </Card>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
