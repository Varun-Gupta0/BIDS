import { useCallback, useMemo, useState } from 'react';
import { FirebasePostRepository } from '@/features/feed/data/firebasePostRepository';
import { Post } from '@/shared/types/models';

export function useFeedViewModel() {
  const repo = useMemo(() => new FirebasePostRepository(), []);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await repo.listLatestPosts();
      setPosts(next);
    } catch {
      setError('Could not load feed');
    } finally {
      setLoading(false);
    }
  }, [repo]);

  const createPost = useCallback(
    async (authorId: string, authorUsername: string, content: string) => {
      await repo.createPost({ authorId, authorUsername, content });
      await refresh();
    },
    [repo, refresh],
  );

  return { posts, loading, error, refresh, createPost };
}
