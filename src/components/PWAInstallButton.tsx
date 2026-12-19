import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../services/pwaManager';

interface PWAInstallButtonProps {
  t: (k: string) => string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t, compact }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-[#176480] bg-[#176480] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#125066] ${
          compact ? 'w-full' : ''
        }`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap">{t('app.installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-[#D9E0E3] bg-white px-3.5 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8] ${
            compact ? 'w-full' : ''
          }`}
        >
          <Download className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
          <span className="whitespace-nowrap">{t('app.installIos')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#101820]/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-xl border border-[#D9E0E3] bg-white p-5">
              <h3 id="ios-install-title" className="text-base font-semibold text-[#101820]">
                {t('app.installIosTitle')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52616B]">
                {t('app.installIosSteps')}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white"
              >
                {t('app.close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
