import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';

/** Wraps a screen that needs a signed-in user; otherwise sends them to /welcome. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Redirect href="/welcome" />;
  return <>{children}</>;
}
