import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Compass,
  FileSpreadsheet,
  Home,
  Inbox,
  Menu,
  Settings,
  Share2,
  Sparkles,
  UserCircle2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { FontPreset, Language, Person, PersonaId } from '../domain';
import { DemoControlsBar } from './DemoControlsBar';
import { PWAInstallButton } from './PWAInstallButton';

export type AppRoute =
  | 'discover'
  | 'public-passport'
  | 'for-you'
  | 'my-passport'
  | 'cv-import'
  | 'requests'
  | 'connections'
  | 'share'
  | 'org-workspace'
  | 'partner-workspace'
  | 'settings';

interface AppShellProps {
  route: AppRoute;
  canGoBack: boolean;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  activePersona: PersonaId;
  activePerson?: Person;
  language: Language;
  fontPreset: FontPreset;
  isOnline: boolean;
  pendingRequestCount: number;
  onChangePersona: (id: PersonaId) => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeFont: (font: FontPreset) => void;
  onResetDemo: () => void;
  onResetCache: () => void;
  t: (k: string) => string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  route,
  canGoBack,
  onBack,
  onNavigate,
  activePersona,
  activePerson,
  language,
  fontPreset,
  isOnline,
  pendingRequestCount,
  onChangePersona,
  onChangeLanguage,
  onChangeFont,
  onResetDemo,
  onResetCache,
  t,
  children,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const isSignedIn = activePersona !== 'visitor';

  const personalNavItems: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    isSignedIn
      ? [
          { id: 'for-you', label: t('nav.home'), icon: Home },
          { id: 'my-passport', label: t('nav.passport'), icon: UserCircle2 },
          { id: 'discover', label: t('nav.discover'), icon: Compass },
          { id: 'requests', label: t('nav.requests'), icon: Inbox },
        ]
      : [
          { id: 'discover', label: t('nav.discover'), icon: Compass },
          { id: 'my-passport', label: t('term.createPassport'), icon: Sparkles },
        ];

  const secondaryPersonalItems: {
    id: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'cv-import', label: t('nav.cvImport'), icon: FileSpreadsheet },
    { id: 'connections', label: t('nav.relationships'), icon: Users },
    { id: 'share', label: t('nav.share'), icon: Share2 },
  ];

  const workspaceItems: {
    id: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'org-workspace', label: t('nav.orgWorkspace'), icon: Building2 },
    { id: 'partner-workspace', label: t('nav.partnerWorkspace'), icon: Briefcase },
    { id: 'settings', label: t('nav.settings'), icon: Settings },
  ];

  const navigateAndClose = (next: AppRoute) => {
    setAccountMenuOpen(false);
    onNavigate(next);
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] text-[#101820] flex flex-col">
      {/* Collapsible mobile / desktop demo control bar */}
      <DemoControlsBar
        activePersona={activePersona}
        language={language}
        fontPreset={fontPreset}
        isOnline={isOnline}
        onChangePersona={onChangePersona}
        onChangeLanguage={onChangeLanguage}
        onChangeFont={onChangeFont}
        onResetDemo={onResetDemo}
        onResetCache={onResetCache}
        t={t}
      />

      {/* Sticky compact top header */}
      <header className="sticky top-0 z-30 border-b border-[#D9E0E3] bg-white">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-4 px-3 md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {canGoBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-[#101820] hover:bg-[#F1F4F6] md:hidden"
                aria-label={t('nav.back')}
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="flex min-h-[44px] items-center gap-2 rounded focus-visible:outline-2"
              aria-label="coVouched home"
            >
              <img
                src="/assets/aistudio/image_78ba8f1f.png"
                alt="coVouched"
                className="h-7 w-auto object-contain"
              />
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden sm:block">
              <PWAInstallButton t={t} />
            </div>

            <button
              type="button"
              onClick={() => setAccountMenuOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
              aria-expanded={accountMenuOpen}
              aria-label={t('nav.accountMenu')}
            >
              <Menu className="h-4 w-4 text-[#176480]" aria-hidden="true" />
              <span className="max-w-[130px] truncate">
                {activePerson ? activePerson.fullName : t('nav.accountMenu')}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main layout: Desktop sidebar + Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <aside
          aria-label="Primary navigation"
          className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D9E0E3] bg-white px-4 py-5 md:flex"
        >
          <div className="space-y-6">
            <div>
              <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                {isSignedIn ? t('term.workPassport') : t('term.explorePassports')}
              </p>
              <nav className="mt-2 space-y-1">
                {personalNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#EEF6FA] text-[#176480]'
                          : 'text-[#101820] hover:bg-[#F8F8F8]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'requests' && pendingRequestCount > 0 && (
                        <span className="tabular-nums text-xs font-semibold text-[#8A4B00]">
                          {pendingRequestCount}
                        </span>
                      )}
                    </button>
                  );
                })}
                {isSignedIn &&
                  secondaryPersonalItems.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#EEF6FA] text-[#176480]'
                            : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
              </nav>
            </div>

            <div className="border-t border-[#D9E0E3] pt-4">
              <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                {t('nav.accountMenu')}
              </p>
              <nav className="mt-2 space-y-1">
                {workspaceItems.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#EEF6FA] text-[#176480]'
                          : 'text-[#101820] hover:bg-[#F8F8F8]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="border-t border-[#D9E0E3] pt-4">
            {isSignedIn ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#101820]">{activePerson?.fullName}</p>
                <p className="text-[11px] text-[#52616B]">
                  {language === 'fr' ? activePerson?.roleSummaryFr : activePerson?.roleSummaryEn}
                </p>
                <button
                  type="button"
                  onClick={() => onChangePersona('visitor')}
                  className="min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52616B] hover:text-[#101820]"
                >
                  {t('nav.signOut')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAccountMenuOpen(true)}
                className="min-h-[44px] w-full rounded bg-[#176480] px-3 py-2 text-xs font-medium text-white hover:bg-[#125066]"
              >
                {t('nav.signIn')}
              </button>
            )}
          </div>
        </aside>

        {/* Scrollable main canvas */}
        <main className="min-w-0 flex-1 px-3 py-4 pb-24 md:px-8 md:py-6 md:pb-10">
          {!isOnline && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-xs font-medium text-[#8A4B00]"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('app.offlineBanner')}</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar — strictly personal passport navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#D9E0E3] bg-white pb-safe md:hidden"
      >
        <div
          className={`grid h-15 items-center ${
            isSignedIn ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {personalNavItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium ${
                  active ? 'text-[#176480]' : 'text-[#52616B]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
                {item.id === 'requests' && pendingRequestCount > 0 && (
                  <span className="absolute right-3 top-1.5 tabular-nums text-[10px] font-bold text-[#8A4B00]">
                    {pendingRequestCount}
                  </span>
                )}
              </button>
            );
          })}
          {!isSignedIn && (
            <button
              type="button"
              onClick={() => setAccountMenuOpen(true)}
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium text-[#52616B]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{t('nav.signIn')}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Account & Workspaces Menu Drawer */}
      {accountMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#101820]/45"
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.accountMenu')}
        >
          <div className="flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l border-[#D9E0E3] bg-white p-5">
            <div>
              <div className="flex items-center justify-between border-b border-[#D9E0E3] pb-3">
                <div className="flex items-center gap-2">
                  <img
                    src="/assets/aistudio/image_d53207cc.png"
                    alt=""
                    className="h-6 w-6 object-contain"
                  />
                  <h2 className="text-base font-semibold text-[#101820]">
                    {t('nav.accountMenu')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(false)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-[#52616B] hover:bg-[#F1F4F6]"
                  aria-label={t('app.close')}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {isSignedIn && (
                <div className="mt-4 space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                    {t('term.myPassport')}
                  </p>
                  {secondaryPersonalItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateAndClose(item.id)}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
                      >
                        <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 space-y-1 border-t border-[#D9E0E3] pt-4">
                <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                  {t('nav.orgWorkspace')} & {t('nav.partnerWorkspace')}
                </p>
                {workspaceItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateAndClose(item.id)}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
                    >
                      <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-2 border-t border-[#D9E0E3] pt-4">
                <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                  {t('app.personaLabel')}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['visitor', t('app.visitorLabel')],
                      ['aline', 'Aline Ndayizeye · Burundi'],
                      ['jeanne', 'Jeanne Habimana · Burundi'],
                      ['grace', 'Grace Mutesi · Rwanda'],
                      ['kevin', 'Kevin Mwangi · Kenya'],
                      ['mariam', 'Mariam Niyonzima · Verifier'],
                      ['samuel', 'Samuel Kato · Cedar Bridge'],
                      ['daniel', 'Daniel Okello · Partner'],
                    ] as [PersonaId, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onChangePersona(id);
                        setAccountMenuOpen(false);
                      }}
                      className={`flex min-h-[40px] items-center justify-between rounded border px-3 py-1.5 text-left text-xs font-medium ${
                        activePersona === id
                          ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                          : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                      }`}
                    >
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-[#D9E0E3] pt-4">
              <PWAInstallButton t={t} compact />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
