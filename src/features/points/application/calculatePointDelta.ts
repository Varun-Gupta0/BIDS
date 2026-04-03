import { POINT_RULES } from '@/shared/constants/points';

export function calculatePointDelta(currentDailyPoints: number, basePoints: number) {
  if (currentDailyPoints >= POINT_RULES.DAILY_POINTS_CAP) return 0;
  return Math.min(basePoints, POINT_RULES.DAILY_POINTS_CAP - currentDailyPoints);
}
