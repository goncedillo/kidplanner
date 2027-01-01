import { readSessionToken } from '../auth/session-store';

const apiURL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

export type ChildCurrency = 'money' | 'coins';

export interface ChildProfile {
  id: string;
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: ChildCurrency | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatedChildProfile extends ChildProfile {
  code: string;
}

export interface ChildProfileInput {
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: ChildCurrency | null;
}

async function childrenFetch(
  groupId: string,
  path = '',
  init: RequestInit = {},
): Promise<Response> {
  const token = readSessionToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(
    `${apiURL}/api/groups/${encodeURIComponent(groupId)}/children${path}`,
    {
      ...init,
      headers,
      credentials: 'omit',
      cache: 'no-store',
    },
  );
  if (!response.ok) throw new Error(`CHILDREN_${response.status}`);
  return response;
}

export async function listChildren(groupId: string): Promise<ChildProfile[]> {
  // FR-C01, FR-C03: profiles are scoped by the existing session token and group route.
  return (await childrenFetch(groupId)).json() as Promise<ChildProfile[]>;
}

export async function createChildren(
  groupId: string,
  names: string[],
): Promise<CreatedChildProfile[]> {
  // FR-C02, BR-05: plaintext codes exist only in this no-store response.
  return (
    await childrenFetch(groupId, '', {
      method: 'POST',
      body: JSON.stringify({ names }),
    })
  ).json() as Promise<CreatedChildProfile[]>;
}

export async function updateChild(
  groupId: string,
  childId: string,
  input: ChildProfileInput,
): Promise<ChildProfile> {
  // FR-C03: the API requires all editable profile fields together.
  return (
    await childrenFetch(groupId, `/${encodeURIComponent(childId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  ).json() as Promise<ChildProfile>;
}

export async function regenerateChildCode(
  groupId: string,
  childId: string,
): Promise<CreatedChildProfile> {
  // FR-C04, BR-06: the new plaintext code exists only in this no-store response; never retried.
  return (
    await childrenFetch(
      groupId,
      `/${encodeURIComponent(childId)}/regenerate-code`,
      { method: 'POST' },
    )
  ).json() as Promise<CreatedChildProfile>;
}
