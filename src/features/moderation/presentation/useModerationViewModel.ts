import { useMemo, useState } from 'react';
import { FirebaseReportRepository } from '@/features/moderation/data/firebaseReportRepository';
import { PostReport } from '@/shared/types/models';

export function useModerationViewModel() {
  const repo = useMemo(() => new FirebaseReportRepository(), []);
  const [loading, setLoading] = useState(false);

  const reportPost = async (report: Omit<PostReport, 'id' | 'createdAt'>) => {
    setLoading(true);
    try {
      await repo.reportPost(report);
    } finally {
      setLoading(false);
    }
  };

  return { loading, reportPost };
}

