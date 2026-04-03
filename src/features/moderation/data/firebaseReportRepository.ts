import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/shared/lib/firebase/client';
import { PostReport } from '@/shared/types/models';

export class FirebaseReportRepository {
  async reportPost(input: Omit<PostReport, 'id' | 'createdAt'>) {
    const id = `${input.postId}_${input.reporterId}`;
    await setDoc(doc(db, 'postReports', id), { ...input, createdAt: Date.now() });
  }
}

