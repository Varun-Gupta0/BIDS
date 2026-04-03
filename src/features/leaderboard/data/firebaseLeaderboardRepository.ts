import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';
import { UserProfile } from '@/shared/types/models';

export class FirebaseLeaderboardRepository {
  async getDailyLeaderboard(pageSize = 100) {
    const q = query(
      collection(db, 'users'),
      orderBy('dailyPoints', 'desc'),
      orderBy('username', 'asc'),
      limit(pageSize),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(
      (docItem) => ({ ...docItem.data(), uid: docItem.id }) as UserProfile,
    );
  }
}
