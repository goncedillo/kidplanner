import type { Generated } from 'kysely';

export interface UserTable {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface SessionTable {
  id: string;
  expiresAt: Date;
  token: string;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
  ipAddress: string | null;
  userAgent: string | null;
  userId: string;
}

export interface AccountTable {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  accessTokenExpiresAt: Date | null;
  refreshTokenExpiresAt: Date | null;
  scope: string | null;
  password: string | null;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface VerificationTable {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface GroupTable {
  id: string;
  name: string;
  code: string;
  creatorId: string;
  periodType: 'daily' | 'weekly' | 'monthly';
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface GroupMembershipTable {
  id: string;
  userId: string;
  groupId: string;
  role: 'owner' | 'admin';
  createdAt: Generated<Date>;
}

export interface AppDatabase extends AuthDatabase {
  group: GroupTable;
  groupMembership: GroupMembershipTable;
}

export interface AuthDatabase {
  user: UserTable;
  session: SessionTable;
  account: AccountTable;
  verification: VerificationTable;
}
