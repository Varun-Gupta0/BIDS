import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';

export class FirebaseLikeRepository {
  async likePost(postId: string, postAuthorId: string, userId: string) {
    const likeId = `${postId}_${userId}`;
    await setDoc(doc(db, 'postLikes', likeId), {
      postId,
      postAuthorId,
      userId,
      createdAt: Date.now(),
    });
  }

  async unlikePost(postId: string, userId: string) {
    const likeId = `${postId}_${userId}`;
    await deleteDoc(doc(db, 'postLikes', likeId));
  }
}
