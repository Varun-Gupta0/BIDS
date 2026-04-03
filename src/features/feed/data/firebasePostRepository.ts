import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';
import { POINT_RULES } from '@/shared/constants/points';
import { Post } from '@/shared/types/models';

export class FirebasePostRepository {
  async createPost(post: Omit<Post, 'id' | 'likeCount' | 'createdAt'>) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const postCountQ = query(
      collection(db, 'posts'),
      where('authorId', '==', post.authorId),
      where('createdAt', '>=', todayStart.getTime()),
    );
    const countSnapshot = await getDocs(postCountQ);
    if (countSnapshot.size >= POINT_RULES.MAX_POSTS_PER_DAY) {
      throw new Error('Daily post limit reached');
    }

    await addDoc(collection(db, 'posts'), {
      ...post,
      likeCount: 0,
      createdAt: Date.now(),
    });
  }

  async listLatestPosts(pageSize = 25) {
    const q = query(
      collection(db, 'posts'),
      where('hidden', '!=', true),
      orderBy('createdAt', 'desc'),
      limit(pageSize),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(
      (docItem) => ({ id: docItem.id, ...docItem.data() }) as Post,
    );
  }
}
