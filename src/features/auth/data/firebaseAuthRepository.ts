import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/shared/lib/firebase/client';
import { UserProfile } from '@/shared/types/models';

export class FirebaseAuthRepository {
  async signUp(email: string, password: string, username: string, bio: string) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const profile: UserProfile = {
      uid: result.user.uid,
      email,
      username,
      bio,
      totalPoints: 0,
      dailyPoints: 0,
      currentRank: 0,
      previousRank: 0,
      weeklyPoints: 0,
      weeklyRank: 0,
      totalRank: 0,
      createdAt: Date.now(),
      strikes: 0,
      trustScore: 0.1,
      totalPosts: 0,
      uniqueOutInteractions: 0,
      daysActive: 1,
      rivalUids: [],
      streakCount: 0,
    };
    await setDoc(doc(db, 'users', result.user.uid), profile);
    return result.user;
  }

  signIn(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  logout() {
    return signOut(auth);
  }
}
