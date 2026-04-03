import { useEffect, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useLeaderboardViewModel } from '@/features/leaderboard/presentation/useLeaderboardViewModel';
import { Card } from '@/shared/ui/Card';
import { useSessionStore } from '@/shared/state/sessionStore';

export default function LeaderboardScreen() {
  const { rows, refresh } = useLeaderboardViewModel();
  const user = useSessionStore((s) => s.user);
  const params = useLocalSearchParams<{ onboarding?: string }>();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const currentUserIndex = useMemo(
    () => rows.findIndex((row) => row.uid === user?.uid),
    [rows, user?.uid],
  );
  const currentUser = currentUserIndex >= 0 ? rows[currentUserIndex] : null;
  const rivalSet = new Set(currentUser?.rivalUids ?? []);
  const [countdown, setCountdown] = useState('00:00:00');
  const glow = useSharedValue(0.4);

  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  useEffect(() => {
    glow.value = withRepeat(withSequence(withTiming(0.9, { duration: 900 }), withTiming(0.4, { duration: 900 })), -1, true);
  }, [glow]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const next = new Date(now);
      next.setUTCHours(24, 0, 0, 0);
      const diff = Math.max(0, next.getTime() - now.getTime());
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const badgeForRank = (rank: number) => {
    if (rank <= 3) return 'Top 3';
    if (rank <= 10) return 'Top 10';
    if (rank <= 50) return 'Top 50';
    return null;
  };

  return (
    <View className="flex-1 bg-bids-background p-4">
      <Text className="mb-4 text-2xl font-bold text-white">Daily Leaderboard</Text>
      <Text className="mb-3 text-xs text-gray-400">Daily reset in {countdown}</Text>
      {params.onboarding === '1' && currentUser && (
        <Animated.View entering={FadeInDown.duration(450)} className="mb-3 rounded-xl border border-[#5A4A00] bg-[#1A1A1A] p-3">
          <Text className="text-bids-yellow">
            You are ranked #{currentUserIndex + 1}. Reach Top 10 today.
          </Text>
        </Animated.View>
      )}
      <FlatList
        data={rows}
        keyExtractor={(item) => item.uid}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 35).duration(280)}>
            <View
              className={[
                index < 3 ? 'rounded-[14px] border border-[#5A4A00] bg-bids-card' : '',
                user?.uid === item.uid ? 'border border-bids-yellow rounded-[14px]' : '',
              ].join(' ')}
            >
              <Card>
                <Text
                  className={
                    index === 0
                      ? 'text-xl font-extrabold text-bids-gold'
                      : index < 3
                        ? 'text-lg font-bold text-bids-gold'
                        : 'text-lg text-white'
                  }
                >
                  #{index + 1} {item.username}
                </Text>
                <Text className="text-bids-yellow">{item.dailyPoints} points today</Text>
                {!!badgeForRank(index + 1) && (
                  <Text className="mt-1 text-xs text-yellow-300">{badgeForRank(index + 1)}</Text>
                )}
                {rows[index + 1] && (
                  <Text className="mt-1 text-xs text-gray-400">
                    Gap to next rank: {Math.max(0, item.dailyPoints - rows[index + 1].dailyPoints)} pts
                  </Text>
                )}
                {rivalSet.has(item.uid) && (
                  <Text className="mt-1 text-xs text-yellow-300">
                    Rival {currentUser ? `(${Math.abs((currentUser.dailyPoints ?? 0) - (item.dailyPoints ?? 0))} pts)` : ''}
                  </Text>
                )}
                {index < 3 && <Animated.View style={glowStyle} className="mt-1 h-[2px] rounded bg-bids-gold" />}
              </Card>
            </View>
          </Animated.View>
        )}
      />
      {currentUser && (
        <View className="mt-2 rounded-xl border border-bids-yellow bg-[#121212] p-3">
          <Text className="text-sm font-semibold text-bids-yellow">
            You: #{currentUserIndex + 1} - {currentUser.dailyPoints} pts
          </Text>
        </View>
      )}
    </View>
  );
}
