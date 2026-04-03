export type UserProfile = {
  uid: string;
  email: string;
  username: string;
  bio: string;
  totalPoints: number;
  dailyPoints: number;
  currentRank: number;
  previousRank: number;
  weeklyPoints?: number;
  weeklyRank?: number;
  totalRank?: number;
  createdAt: number;
  bannedUntil?: number;
  cooldownUntil?: number;
  strikes?: number;
  trustScore?: number;
  totalPosts?: number;
  uniqueOutInteractions?: number;
  daysActive?: number;
  rivalUids?: string[];
  streakCount?: number;
  lastActiveDate?: string;
};

export type Post = {
  id: string;
  authorId: string;
  authorUsername: string;
  content: string;
  likeCount: number;
  createdAt: number;
  hidden?: boolean;
  reportCount?: number;
  moderation?: {
    reason: string;
    word?: string;
    flaggedAt?: number;
  };
};

export type AppNotification = {
  id: string;
  userId: string;
  type:
    | 'like'
    | 'rank_change'
    | 'daily_reminder'
    | 'rank_dropped'
    | 'surpassed'
    | 'close_to_top3';
  payload: Record<string, string | number>;
  read: boolean;
  createdAt: number;
};

export type PostReport = {
  id: string;
  postId: string;
  postAuthorId: string;
  reporterId: string;
  reason: 'spam' | 'harassment' | 'hate' | 'nudity' | 'other';
  details?: string;
  createdAt: number;
};
