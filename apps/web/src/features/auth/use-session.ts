import { useCallback, useEffect, useState } from 'react';
import { AdminUser, getCurrentUser } from './auth-client';
import { readSessionToken } from './session-store';

export function useSession() {
  const [loading, setLoading] = useState(Boolean(readSessionToken()));
  const [user, setUser] = useState<AdminUser | null>(null);

  const restore = async () => {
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
  };

  useEffect(() => {
    void restore();
  }, []);

  return { user, loading, restore };
}
