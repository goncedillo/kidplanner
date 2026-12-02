/**
 * Computes the reward (coins or money) a child earns when a period closes.
 *
 * Rule BR-01 (see docs/requirements.md):
 *   reward = periodAmount * completedTasks / totalTasks
 *
 * - If there are no tasks, the reward is 0.
 * - The result is rounded to 2 decimals.
 */
export function calculateReward(
  periodAmount: number,
  completedTasks: number,
  totalTasks: number,
): number {
  if (periodAmount < 0) {
    throw new RangeError('periodAmount must be >= 0');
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
  return Math.round(((periodAmount * completedTasks) / totalTasks) * 100) / 100;
}
