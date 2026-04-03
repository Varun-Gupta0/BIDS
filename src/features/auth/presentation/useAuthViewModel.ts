import { useMemo, useState } from 'react';
import { FirebaseAuthRepository } from '@/features/auth/data/firebaseAuthRepository';

export function useAuthViewModel() {
  const repo = useMemo(() => new FirebaseAuthRepository(), []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      await repo.signIn(email, password);
    } catch (e) {
      setError('Failed to sign in');
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    username: string,
    bio: string,
  ) => {
    setLoading(true);
    setError(null);
    try {
      await repo.signUp(email, password, username, bio);
    } catch (e) {
      setError('Failed to create account');
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await repo.logout();
  };

  return { loading, error, signIn, signUp, logout };
}
