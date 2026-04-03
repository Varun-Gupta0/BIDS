import { Stack } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect } from 'react';
import { auth } from '@/shared/lib/firebase/client';
import { useSessionStore } from '@/shared/state/sessionStore';
import '../global.css';

export default function RootLayout() {
  const setUser = useSessionStore((s) => s.setUser);
  const setAuthReady = useSessionStore((s) => s.setAuthReady);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [setAuthReady, setUser]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
