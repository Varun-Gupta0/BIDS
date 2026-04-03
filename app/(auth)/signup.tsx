import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useAuthViewModel } from '@/features/auth/presentation/useAuthViewModel';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';

export default function SignupScreen() {
  const { signUp, loading, error } = useAuthViewModel();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');

  return (
    <View className="flex-1 justify-center bg-bids-background px-5">
      <Text className="mb-6 text-3xl font-bold text-white">Create Account</Text>
      <TextInput className="mb-3 rounded-xl bg-bids-card p-3 text-white" placeholder="Username" placeholderTextColor="#A0A0A0" value={username} onChangeText={setUsername} />
      <TextInput className="mb-3 rounded-xl bg-bids-card p-3 text-white" placeholder="Bio" placeholderTextColor="#A0A0A0" value={bio} onChangeText={setBio} />
      <TextInput className="mb-3 rounded-xl bg-bids-card p-3 text-white" placeholder="Email" placeholderTextColor="#A0A0A0" value={email} onChangeText={setEmail} autoCapitalize="none" />
      <TextInput className="mb-4 rounded-xl bg-bids-card p-3 text-white" placeholder="Password" placeholderTextColor="#A0A0A0" value={password} onChangeText={setPassword} secureTextEntry />
      {!!error && <Text className="mb-3 text-red-400">{error}</Text>}
      <PrimaryButton
        label={loading ? 'Creating...' : 'Sign up'}
        onPress={async () => {
          await signUp(email, password, username, bio);
          router.replace('/(tabs)/leaderboard?onboarding=1');
        }}
      />
      <Link href="/(auth)/login" className="mt-4 text-bids-yellow">
        Back to sign in
      </Link>
    </View>
  );
}
