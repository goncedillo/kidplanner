import { readSessionToken } from '../auth/session-store';

const apiURL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

export interface Group {
  id: string;
  name: string;
  code: string;
  periodType: 'daily' | 'weekly' | 'monthly';
}

async function groupsFetch(init: RequestInit = {}): Promise<Response> {
  const token = readSessionToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${apiURL}/api/groups`, {
    ...init,
    headers,
    credentials: 'omit',
  });
  if (!response.ok) throw new Error(`GROUPS_${response.status}`);
  return response;
}

export async function listGroups(): Promise<Group[]> {
  // FR-G02: the API filters the list by the current session's memberships.
  return (await groupsFetch()).json() as Promise<Group[]>;
}

export async function createGroup(name: string): Promise<Group> {
  // FR-G03, BR-04: only the name is sent; code and weekly period stay server-owned.
  return (
    await groupsFetch({
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  ).json() as Promise<Group>;
}
