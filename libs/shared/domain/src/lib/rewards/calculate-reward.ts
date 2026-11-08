/**
 * Computes the reward (coins or money) a child earns when a period closes.
 *
 * Rule BR-01 (see docs/requirements.md):
 *   reward = weeklyAmount * completedTasks / totalTasks
 *
 * - If there are no tasks, the reward is 0.
 * - The result is rounded to 2 decimals.
 */
export function calculateReward(
  weeklyAmount: number,
  completedTasks: number,
  totalTasks: number
): number {
  if (weeklyAmount < 0) {
    throw new RangeError('weeklyAmount must be >= 0');
  }
  if (totalTasks < 0 || completedTasks < 0) {
    throw new RangeError('task counts must be >= 0');
  }
  if (completedTasks > totalTasks) {
    throw new RangeError('completedTasks cannot exceed totalTasks');
  }
  if (totalTasks === 0) {
    return 0;
  }
  return Math.round(((weeklyAmount * completedTasks) / totalTasks) * 100) / 100;
}
