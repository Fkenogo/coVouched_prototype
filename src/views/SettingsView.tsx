import React from 'react';
import { RefreshCw, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import { FontPreset, Language, PROTOTYPE_VERSION } from '../domain';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsViewProps {
  language: Language;
  fontPreset: FontPreset;
  offlineCachingEnabled: boolean;
  isOnline: boolean;
  onChangeLanguage: (lang: Language) => void;
  onChangeFont: (font: FontPreset) => void;
  onToggleOfflineCaching: (enabled: boolean) => void;
  onResetDemo: () => void;
  onResetCache: () => void;
  t: (k: string) => string;
}

import { TaxonomyNotice } from '../components/TaxonomyNotice';

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  fontPreset,
  offlineCachingEnabled,
  isOnline,
  onChangeLanguage,
  onChangeFont,
  onToggleOfflineCaching,
  onResetDemo,
  onResetCache,
  t,
}) => {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-[#101820]">{t('settings.title')}</h1>

      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-[#101820]">Language / Langue</span>
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as Language)}
              className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-[#101820]">{t('app.fontLabel')}</span>
            <select
              value={fontPreset}
              onChange={(e) => onChangeFont(e.target.value as FontPreset)}
              className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
            >
              <option value="instrument-ibm">Instrument Sans + IBM Plex Sans (Default)</option>
              <option value="geist">Geist</option>
              <option value="bricolage-inter">Bricolage Grotesque + Inter</option>
            </select>
          </label>
        </div>

        <div className="border-t border-[#D9E0E3] pt-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#101820]">{t('settings.offlineCaching')}</p>
              <p className="text-xs text-[#52616B]">{t('settings.offlineCachingHelp')}</p>
            </div>
            <input
              type="checkbox"
              checked={offlineCachingEnabled}
              onChange={(e) => onToggleOfflineCaching(e.target.checked)}
              aria-label={t('settings.offlineCaching')}
              className="h-5 w-5 accent-[#176480]"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-[#52616B]">
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4 text-[#35642B]" aria-hidden="true" />
                <span>{t('app.onlineLabel')}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
                <span>{t('app.offlineLabel')}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{PROTOTYPE_VERSION}</span>
          </div>
        </div>

        <div className="border-t border-[#D9E0E3] pt-4">
          <PWAInstallButton t={t} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#101820]">{t('app.resetDemo')}</h2>
          <p className="text-xs text-[#52616B]">{t('settings.demoResetHelp')}</p>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] bg-white px-4 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('app.resetDemo')}</span>
          </button>
        </div>

        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#101820]">{t('settings.cacheResetTitle')}</h2>
          <p className="text-xs text-[#52616B]">{t('settings.cacheResetHelp')}</p>
          <button
            type="button"
            onClick={onResetCache}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#176480] bg-[#EEF6FA] px-4 py-2 text-xs font-medium text-[#176480]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t('app.resetCache')}</span>
          </button>
        </div>
      </section>
      <TaxonomyNotice language={language} className="text-xs text-[#52616B]" />
    </div>
  );
};
