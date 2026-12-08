const SESSION_KEY = 'kidplanner.session-token';
let memoryToken: string | null = null;

export function readSessionToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    memoryToken = sessionStorage.getItem(SESSION_KEY);
  } catch {
    // Some private browsing modes disable storage; memory remains the fallback.
  }
  return memoryToken;
}

export function writeSessionToken(token: string): void {
  memoryToken = token;
  try {
    // D-09: only sessionStorage may persist the bearer token.
    sessionStorage.setItem(SESSION_KEY, token);
  } catch {
    // The in-memory token still keeps the current page session usable.
  }
}

export function clearSessionToken(): void {
  memoryToken = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing persisted is left in memory.
  }
}
