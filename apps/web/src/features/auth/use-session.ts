import { useCallback, useEffect, useState } from 'react';
import { AdminUser, getCurrentUser } from './auth-client';
import { readSessionToken } from './session-store';

export function useSession() {
  const [loading, setLoading] = useState(Boolean(readSessionToken()));
  const [user, setUser] = useState<AdminUser | null>(null);

  const restore = useCallback(async () => {
    if (!readSessionToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setUser(await getCurrentUser());
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Schedule the external session lookup without cascading an effect render.
    queueMicrotask(() => void restore());
  }, [restore]);

  return { user, loading, restore };
}
