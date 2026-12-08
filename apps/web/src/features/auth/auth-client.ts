import {
  clearSessionToken,
  readSessionToken,
  writeSessionToken,
} from './session-store';

const apiURL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');
const testMode = import.meta.env.VITE_AUTH_TEST_MODE === 'true';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

async function authFetch(path: string, init: RequestInit = {}) {
  const token = readSessionToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${apiURL}/api/auth${path}`, {
    ...init,
    headers,
    credentials: 'omit',
  });
  if (!response.ok) throw new Error(`AUTH_${response.status}`);
  return response;
}

function saveBearer(response: Response): string {
  const token = response.headers.get('set-auth-token');
  if (!token) throw new Error('AUTH_TOKEN_MISSING');
  writeSessionToken(token);
  return token;
}

export async function requestEmailOtp(email: string): Promise<void> {
  if (testMode) return;
  await authFetch('/email-otp/send-verification-otp', {
    method: 'POST',
    body: JSON.stringify({ email, type: 'sign-in' }),
  });
}

export async function signInWithEmail(
  email: string,
  otp: string,
): Promise<void> {
  if (testMode) {
    if (otp !== '123456') throw new Error('AUTH_401');
    writeSessionToken('e2e-session-token');
    return;
  }
  const response = await authFetch('/sign-in/email-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
  saveBearer(response);
}

export async function signInWithGoogle(idToken: string): Promise<void> {
  if (testMode) {
    writeSessionToken('e2e-google-session-token');
    return;
  }
  const response = await authFetch('/one-tap/callback', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  saveBearer(response);
}

export async function getCurrentUser(): Promise<AdminUser | null> {
  if (testMode) {
    return readSessionToken()
      ? { id: 'e2e-user', email: 'admin@example.test', name: 'Admin' }
      : null;
  }
  const token = readSessionToken();
  if (!token) return null;
  const response = await fetch(`${apiURL}/api/me`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'omit',
  });
  if (response.status === 401) {
    clearSessionToken();
    return null;
  }
  if (!response.ok) throw new Error(`AUTH_${response.status}`);
  return response.json() as Promise<AdminUser>;
}

export async function signOut(): Promise<void> {
  try {
    if (!testMode) await authFetch('/sign-out', { method: 'POST' });
  } finally {
    clearSessionToken();
  }
}
