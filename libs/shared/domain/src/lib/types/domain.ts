// Types shared between web and api. Extend them as docs/domain-model.md evolves.

export type Role = 'admin' | 'kid';

export type TaskKind = 'simple' | 'multi';

export type TaskStatus = 'pending' | 'done' | 'approved';
