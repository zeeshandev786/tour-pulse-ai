import { Outlet } from 'react-router';

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="mb-8 text-xl font-semibold text-navy">TourPulse</div>
      <Outlet />
    </div>
  );
}
