import { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useFeedViewModel } from '@/features/feed/presentation/useFeedViewModel';
import { useLikesViewModel } from '@/features/likes/presentation/useLikesViewModel';
import { useModerationViewModel } from '@/features/moderation/presentation/useModerationViewModel';
import { useProfileViewModel } from '@/features/profile/presentation/useProfileViewModel';
import { useSessionStore } from '@/shared/state/sessionStore';
import { Card } from '@/shared/ui/Card';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { hasRiskyWord } from '@/shared/constants/moderation';

export default function FeedScreen() {
  const user = useSessionStore((s) => s.user);
  const { posts, refresh, createPost, loading } = useFeedViewModel();
  const { likePost } = useLikesViewModel();
  const { reportPost } = useModerationViewModel();
  const { profile, refresh: refreshProfile } = useProfileViewModel();
  const [content, setContent] = useState('');
  const risky = hasRiskyWord(content);
  const likeScale = useSharedValue(1);
  const likeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));

  useEffect(() => {
    void refresh();
    if (user?.uid) void refreshProfile(user.uid);
  }, [refresh, refreshProfile, user?.uid]);

  const now = Date.now();
  const restrictedUntil = Math.max(profile?.cooldownUntil ?? 0, profile?.bannedUntil ?? 0);
  const isRestricted = restrictedUntil > now;
  const restrictedLabel =
    profile?.bannedUntil && profile.bannedUntil > now
      ? 'Account temporarily restricted due to moderation penalties.'
      : 'Posting is temporarily on cooldown.';

  return (
    <View className="flex-1 bg-bids-background p-4">
      <TextInput
        className="mb-3 rounded-xl bg-bids-card p-3 text-white"
        placeholder="Drop a raw thought..."
        placeholderTextColor="#A0A0A0"
        value={content}
        onChangeText={setContent}
      />
      <PrimaryButton
        label="Post (+5)"
        disabled={isRestricted}
        onPress={async () => {
          if (!user || !content.trim()) return;
          await createPost(user.uid, user.email ?? 'anonymous', content.trim());
          setContent('');
        }}
      />
      {isRestricted && <Text className="mt-2 text-xs text-red-400">{restrictedLabel}</Text>}
      {risky && (
        <Text className="mt-2 text-xs text-yellow-400">
          This post may violate guidelines and could be hidden automatically.
        </Text>
      )}
      <FlatList
        className="mt-4"
        data={posts}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={refresh}
        renderItem={({ item }) => (
          <Card>
            <Text className="mb-2 text-xs text-bids-yellow">@{item.authorUsername}</Text>
            <Text className="text-white">{item.content}</Text>
            <Text className="mt-2 text-xs text-gray-400">Likes: {item.likeCount}</Text>
            <Animated.View className="mt-2" style={likeAnimatedStyle}>
              <PrimaryButton
                label="Like (+2)"
                onPress={async () => {
                  if (!user) return;
                  likeScale.value = withSpring(1.08, { damping: 8, stiffness: 220 });
                  await likePost(item.id, item.authorId, user.uid);
                  likeScale.value = withSpring(1, { damping: 12, stiffness: 180 });
                  await refresh();
                }}
              />
            </Animated.View>
            <View className="mt-2">
              <PrimaryButton
                label="Report"
                onPress={async () => {
                  if (!user) return;
                  await reportPost({
                    postId: item.id,
                    postAuthorId: item.authorId,
                    reporterId: user.uid,
                    reason: 'spam',
                  });
                  await refresh();
                }}
              />
            </View>
          </Card>
        )}
      />
    </View>
  );
}
