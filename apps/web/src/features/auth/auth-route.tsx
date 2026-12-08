import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useSession } from './use-session';

export function AuthRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useSession();
  if (loading) return null;
  return user ? children : <Navigate to="/admin/sign-in" replace />;
}
