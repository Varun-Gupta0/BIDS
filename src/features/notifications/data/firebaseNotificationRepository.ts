import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
  doc,
} from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';
import { AppNotification } from '@/shared/types/models';

export class FirebaseNotificationRepository {
  async listByUser(userId: string, pageSize = 50) {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(pageSize),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(
      (item) => ({ id: item.id, ...item.data() }) as AppNotification,
    );
  }

  async markRead(notificationId: string) {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  }
}
