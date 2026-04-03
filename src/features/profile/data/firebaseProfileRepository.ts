import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';
import { UserProfile } from '@/shared/types/models';

export class FirebaseProfileRepository {
  async getProfile(uid: string) {
    const snapshot = await getDoc(doc(db, 'users', uid));
    if (!snapshot.exists()) return null;
    return snapshot.data() as UserProfile;
  }
}
