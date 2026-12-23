import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import * as Dialog from '@radix-ui/react-dialog';
import { CalendarDays, Home, MapPin, Menu, Route, Settings, TrendingUp, X } from 'lucide-react';
import { cn } from '../lib/cn.js';
import { useOnline } from '../hooks/useOnline.js';
import { OfflineBanner } from '../components/common/OfflineBanner.js';
import { UpdateToast } from '../components/pwa/UpdateToast.js';

const navItems = [
  { to: '/today', label: 'Today', icon: Home },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/properties', label: 'Properties', icon: MapPin },
  { to: '/stats', label: 'Stats', icon: TrendingUp },
  { to: '/mileage', label: 'Mileage', icon: Route },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-1 flex-col gap-1 px-3">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white',
              isActive && 'bg-white/15 text-white',
            )
          }
        >
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </div>
  );
}

export function AppLayout() {
  const isOnline = useOnline();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <nav className="hidden w-56 shrink-0 flex-col bg-navy text-white md:flex">
        <div className="px-6 py-5 text-lg font-semibold">TourPulse</div>
        <NavLinks />
      </nav>

      <header className="flex items-center gap-3 bg-navy px-4 py-3 text-white md:hidden">
        <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Trigger aria-label="Open menu" className="-ml-1 rounded-md p-1 hover:bg-white/10">
            <Menu size={24} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 flex w-64 max-w-[80vw] flex-col bg-navy pb-6 text-white shadow-xl"
            >
              <div className="flex items-center justify-between px-6 py-5">
                <Dialog.Title className="text-lg font-semibold">TourPulse</Dialog.Title>
                <Dialog.Close aria-label="Close menu" className="rounded-md p-1 hover:bg-white/10">
                  <X size={20} />
                </Dialog.Close>
              </div>
              <NavLinks onNavigate={() => setMenuOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <span className="text-lg font-semibold">TourPulse</span>
      </header>

      <div className="flex min-w-0 flex-1 flex-col">
        {!isOnline && <OfflineBanner />}
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
      <UpdateToast />
    </div>
  );
}
