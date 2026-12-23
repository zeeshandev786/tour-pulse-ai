import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useInstallPrompt } from '../../hooks/useInstallPrompt.js';
import { Button } from '../ui/button.js';

const DISMISS_KEY = 'tp_install_dismissed_until';
const VISIT_COUNT_KEY = 'tp_today_visits';
const DISMISS_DAYS = 14;

const isStandalone =
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

function shouldShow(): boolean {
  if (isStandalone) return false;
  const dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
  if (Date.now() < dismissedUntil) return false;

  const visits = Number(localStorage.getItem(VISIT_COUNT_KEY) ?? 0) + 1;
  localStorage.setItem(VISIT_COUNT_KEY, String(visits));
  return visits >= 2;
}

export function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const { canInstall, promptInstall } = useInstallPrompt();

  useEffect(() => {
    setVisible(shouldShow());
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
    setVisible(false);
  }

  if (!visible || (!canInstall && !isIOS)) return null;

  return (
    <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-[var(--radius-card)] bg-navy px-4 py-3 text-white">
      {isIOS ? (
        <Link to="/install" className="text-sm">
          Install TourPulse: tap Share, then Add to Home Screen.
        </Link>
      ) : (
        <span className="text-sm">Install TourPulse on your phone for one-tap access.</span>
      )}
      <div className="flex shrink-0 gap-2">
        {!isIOS && (
          <Button size="sm" variant="secondary" onClick={promptInstall}>
            Install app
          </Button>
        )}
        <Button size="sm" variant="ghost" className="text-white hover:bg-white/10" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}
