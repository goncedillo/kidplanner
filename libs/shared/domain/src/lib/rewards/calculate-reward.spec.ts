import { calculateReward } from './calculate-reward';

describe('calculateReward', () => {
  it('returns the full amount when all tasks are completed', () => {
    expect(calculateReward(10, 5, 5)).toBe(10);
  });

  it('returns zero when no task is completed', () => {
    expect(calculateReward(10, 0, 5)).toBe(0);
  });

  it('is proportional to completed tasks', () => {
    expect(calculateReward(10, 2, 4)).toBe(5);
  });

  it('returns zero when there are no tasks', () => {
    expect(calculateReward(10, 0, 0)).toBe(0);
  });

  it('rounds to 2 decimals', () => {
    expect(calculateReward(10, 1, 3)).toBe(3.33);
  });

  it('throws when completed exceeds total', () => {
    expect(() => calculateReward(10, 6, 5)).toThrow(RangeError);
  });

  it('throws on negative amounts', () => {
    expect(() => calculateReward(-1, 0, 1)).toThrow(RangeError);
  });
});
