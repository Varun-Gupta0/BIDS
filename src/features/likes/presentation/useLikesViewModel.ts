import { useMemo } from 'react';
import { FirebaseLikeRepository } from '@/features/likes/data/firebaseLikeRepository';

export function useLikesViewModel() {
  const repo = useMemo(() => new FirebaseLikeRepository(), []);

  const likePost = (postId: string, postAuthorId: string, userId: string) =>
    repo.likePost(postId, postAuthorId, userId);
  const unlikePost = (postId: string, userId: string) => repo.unlikePost(postId, userId);

  return { likePost, unlikePost };
}
