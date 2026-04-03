import { create } from 'zustand';
import { User } from 'firebase/auth';

type SessionState = {
  user: User | null;
  isAuthReady: boolean;
  setUser: (user: User | null) => void;
  setAuthReady: (ready: boolean) => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  isAuthReady: false,
  setUser: (user) => set({ user }),
  setAuthReady: (isAuthReady) => set({ isAuthReady }),
}));
