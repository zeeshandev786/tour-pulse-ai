import { Navigate, Outlet } from 'react-router';
import { useAuth } from './AuthProvider.js';
import { SplashScreen } from '../components/common/SplashScreen.js';

export function RequireAuth() {
  const { status } = useAuth();
  if (status === 'loading') return <SplashScreen />;
  if (status === 'unauthenticated') return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RequireOnboarding() {
  const { user } = useAuth();
  if (user && !user.onboarding.completedAt) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function RedirectIfAuthed() {
  const { status } = useAuth();
  if (status === 'loading') return <SplashScreen />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
