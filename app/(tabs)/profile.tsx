import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useAuthViewModel } from '@/features/auth/presentation/useAuthViewModel';
import { useProfileViewModel } from '@/features/profile/presentation/useProfileViewModel';
import { useSessionStore } from '@/shared/state/sessionStore';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';

export default function ProfileScreen() {
  const user = useSessionStore((s) => s.user);
  const { logout } = useAuthViewModel();
  const { profile, refresh } = useProfileViewModel();

  useEffect(() => {
    if (user?.uid) void refresh(user.uid);
  }, [refresh, user?.uid]);

  const badge =
    (profile?.currentRank ?? 9999) <= 3
      ? 'Top 3'
      : (profile?.currentRank ?? 9999) <= 10
        ? 'Top 10'
        : (profile?.currentRank ?? 9999) <= 50
          ? 'Top 50'
          : 'Rising';

  return (
    <View className="flex-1 bg-bids-background p-4">
      <Text className="mb-2 text-2xl font-bold text-white">Profile</Text>
      <Text className="mb-4 text-gray-300">{user?.email}</Text>
      <View className="mb-3 rounded-xl bg-bids-card p-3">
        <Text className="text-white">Daily Rank: #{profile?.currentRank ?? '-'}</Text>
        <Text className="text-white">Weekly Rank: #{profile?.weeklyRank ?? '-'}</Text>
        <Text className="text-white">Total Points: {profile?.totalPoints ?? 0}</Text>
        <Text className="text-bids-yellow">Badge: {badge}</Text>
        <Text className="text-orange-400">Streak: {profile?.streakCount ?? 0} days</Text>
      </View>
      <PrimaryButton label="Log out" onPress={logout} />
    </View>
  );
}
