import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useAuthViewModel } from '@/features/auth/presentation/useAuthViewModel';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';

export default function LoginScreen() {
  const { signIn, loading, error } = useAuthViewModel();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <View className="flex-1 justify-center bg-bids-background px-5">
      <Text className="mb-6 text-3xl font-bold text-white">BIDS</Text>
      <TextInput
        className="mb-3 rounded-xl bg-bids-card p-3 text-white"
        placeholder="Email"
        placeholderTextColor="#A0A0A0"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      <TextInput
        className="mb-4 rounded-xl bg-bids-card p-3 text-white"
        placeholder="Password"
        placeholderTextColor="#A0A0A0"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {!!error && <Text className="mb-3 text-red-400">{error}</Text>}
      <PrimaryButton
        label={loading ? 'Signing in...' : 'Sign in'}
        onPress={async () => {
          await signIn(email, password);
          router.replace('/(tabs)/feed');
        }}
      />
      <Link href="/(auth)/signup" className="mt-4 text-bids-yellow">
        Create account
      </Link>
    </View>
  );
}
