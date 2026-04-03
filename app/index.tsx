import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';
import { useSessionStore } from '@/shared/state/sessionStore';

export default function Index() {
  const user = useSessionStore((s) => s.user);
  const isAuthReady = useSessionStore((s) => s.isAuthReady);

  if (!isAuthReady) {
    return (
      <View className="flex-1 items-center justify-center bg-bids-background">
        <Text className="text-white">Loading BIDS...</Text>
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(tabs)/feed" />;
}
