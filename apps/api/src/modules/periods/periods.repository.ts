// Persistence interface. The concrete implementation depends on decision D-07 (see docs/decisions.md).
export type PeriodsRepository = Record<string, never>;

export const PERIODS_REPOSITORY = Symbol('PERIODS_REPOSITORY');
