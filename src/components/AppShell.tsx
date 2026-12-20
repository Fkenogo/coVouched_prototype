import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  Home,
  Inbox,
  KeyRound,
  Mail,
  Menu,
  Scale,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  isOperatorPersona,
  AuthorizedWorkspaces,
  FontPreset,
  Language,
  Person,
  PersonaId,
  RepAuthorityStatus,
  WorkspaceMode,
} from '../domain';
import { DemoControlsBar } from './DemoControlsBar';
import { PWAInstallButton } from './PWAInstallButton';

export type PersonalRoute =
  | 'discover'
  | 'public-passport'
  | 'for-you'
  | 'my-passport'
  | 'cv-import'
  | 'claim-invite'
  | 'requests'
  | 'connections'
  | 'share'
  | 'org-directory'
  | 'settings';

export type OrgTab = 'overview' | 'requests' | 'offers' | 'directory' | 'settings';
export type PartnerTab =
  | 'overview'
  | 'discover'
  | 'saved'
  | 'enquiries'
  | 'onboarding'
  | 'invitations';

export type AppRoute = PersonalRoute | 'org-workspace' | 'partner-workspace' | 'operator-workspace';

interface AppShellProps {
  maintenanceNotice: boolean;
  workspaceMode: WorkspaceMode;
  onSwitchWorkspace: (mode: WorkspaceMode) => void;
  authorizedWorkspaces: AuthorizedWorkspaces;
  activeOrgName?: string;
  activeOrgScope?: string;
  activePartnerName?: string;
  activePartnerScope?: string;
  orgTab: OrgTab;
  onChangeOrgTab: (tab: OrgTab) => void;
  partnerTab: PartnerTab;
  onChangePartnerTab: (tab: PartnerTab) => void;
  route: AppRoute;
  canGoBack: boolean;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  activePersona: PersonaId;
  activePerson?: Person;
  language: Language;
  fontPreset: FontPreset;
  isOnline: boolean;
  samuelCedarAuthority: RepAuthorityStatus;
  pendingRequestCount: number;
  orgPendingCount: number;
  partnerAlertCount: number;
  onChangePersona: (id: PersonaId) => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeFont: (font: FontPreset) => void;
  onSimulateSamuelAuthority: (status: RepAuthorityStatus) => void;
  onSelectDemoClaimToken: (token: string) => void;
  onResetDemo: () => void;
  onResetCache: () => void;
  t: (k: string) => string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  maintenanceNotice,
  workspaceMode,
  onSwitchWorkspace,
  authorizedWorkspaces,
  activeOrgName,
  activeOrgScope,
  activePartnerName,
  activePartnerScope,
  orgTab,
  onChangeOrgTab,
  partnerTab,
  onChangePartnerTab,
  route,
  canGoBack,
  onBack,
  onNavigate,
  activePersona,
  activePerson,
  language,
  fontPreset,
  isOnline,
  samuelCedarAuthority,
  pendingRequestCount,
  orgPendingCount,
  partnerAlertCount,
  onChangePersona,
  onChangeLanguage,
  onChangeFont,
  onSimulateSamuelAuthority,
  onSelectDemoClaimToken,
  onResetDemo,
  onResetCache,
  t,
  children,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const isSignedIn = activePersona !== 'visitor';

  const personalPrimaryNav: {
    id: PersonalRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isSignedIn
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

  const personalSecondaryNav: {
    id: PersonalRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    ...(isSignedIn
      ? [
          { id: 'cv-import' as const, label: t('nav.cvImport'), icon: FileSpreadsheet },
          { id: 'claim-invite' as const, label: t('nav.claimInvite'), icon: KeyRound },
          { id: 'connections' as const, label: t('nav.relationships'), icon: Users },
          { id: 'share' as const, label: t('nav.share'), icon: Share2 },
        ]
      : [{ id: 'claim-invite' as const, label: t('nav.claimInvite'), icon: KeyRound }]),
    { id: 'org-directory' as const, label: t('nav.orgDirectory'), icon: Building2 },
    { id: 'settings' as const, label: t('nav.settings'), icon: Settings },
  ];

  const orgNavItems: {
    id: OrgTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: t('orgNav.overview'), icon: Home },
    {
      id: 'requests',
      label: t('orgNav.requests'),
      icon: ClipboardCheck,
      badge: orgPendingCount,
    },
    { id: 'offers', label: t('orgNav.offers'), icon: FilePlus2 },
    { id: 'directory', label: t('orgNav.directory'), icon: Building2 },
    { id: 'settings', label: t('orgNav.settings'), icon: ShieldCheck },
  ];

  const partnerNavItems: {
    id: PartnerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: t('partnerNav.overview'), icon: Home },
    { id: 'discover', label: t('partnerNav.discover'), icon: Compass },
    { id: 'saved', label: t('partnerNav.saved'), icon: Bookmark },
    { id: 'enquiries', label: t('partnerNav.enquiries'), icon: Mail },
    {
      id: 'onboarding',
      label: t('partnerNav.onboarding'),
      icon: FolderKanban,
      badge: partnerAlertCount,
    },
    { id: 'invitations', label: t('partnerNav.invitations'), icon: Send },
  ];

  const operatorLabel = language === 'fr' ? 'Console opérateur' : 'Operator Console';
  const evaluationLabel = language === 'fr' ? 'Évaluations' : 'Evaluations';
  const workspaceChipLabel =
    workspaceMode === 'operator' ? operatorLabel :
    workspaceMode === 'procurement' ? evaluationLabel :
    workspaceMode === 'organisation'
      ? activeOrgName ?? t('ws.organisation')
      : workspaceMode === 'partner'
        ? `${t('ws.partner')} · ${activePartnerName ?? ''}`.replace(/ · $/, '')
        : t('ws.personal');

  const switchAndClose = (mode: WorkspaceMode) => {
    setAccountMenuOpen(false);
    onSwitchWorkspace(mode);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8F8] text-[#101820]">
      {/* Separate Demo Control Bar */}
      <DemoControlsBar
        activePersona={activePersona}
        language={language}
        fontPreset={fontPreset}
        isOnline={isOnline}
        samuelCedarAuthority={samuelCedarAuthority}
        onChangePersona={onChangePersona}
        onChangeLanguage={onChangeLanguage}
        onChangeFont={onChangeFont}
        onSimulateSamuelAuthority={onSimulateSamuelAuthority}
        onSelectDemoClaimToken={onSelectDemoClaimToken}
        onResetDemo={onResetDemo}
        onResetCache={onResetCache}
        t={t}
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#D9E0E3] bg-white">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-3 md:px-6">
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
              onClick={() => {
                onSwitchWorkspace('personal');
                onNavigate('discover');
              }}
              className="flex min-h-[44px] shrink-0 items-center rounded focus-visible:outline-2"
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8] sm:gap-2 sm:px-3"
              aria-expanded={accountMenuOpen}
              aria-label={t('nav.accountMenu')}
            >
              <Menu className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
              <span className="max-w-[118px] truncate sm:max-w-[180px]">{workspaceChipLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main layout: Desktop Workspace Sidebar + Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <aside
          aria-label="Workspace navigation"
          className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D9E0E3] bg-white px-4 py-5 md:flex"
        >
          <div className="space-y-5">
            {/* Shared Workspace Switcher */}
            <div>
              <p className="px-2 text-[11px] font-semibold text-[#52616B]">
                {t('ws.switcherLabel')}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1">
                {!isOperatorPersona(activePersona) && <>
                <button
                  type="button"
                  onClick={() => onSwitchWorkspace('personal')}
                  className={`flex min-h-[42px] items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs font-medium ${
                    workspaceMode === 'personal'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('ws.personal')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSwitchWorkspace('organisation')}
                  className={`flex min-h-[42px] items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs font-medium ${
                    workspaceMode === 'organisation'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {authorizedWorkspaces.organisations[0]?.org.name ?? t('ws.organisation')}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSwitchWorkspace('partner')}
                  className={`flex min-h-[42px] items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs font-medium ${
                    workspaceMode === 'partner'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{activePersona === 'bidder' ? (language === 'fr' ? 'Offres (Soumissionnaire)' : 'Bids (Bidder)') : t('ws.partner')}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSwitchWorkspace('procurement')}
                  className={`flex min-h-[42px] items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs font-medium ${
                    workspaceMode === 'procurement'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{evaluationLabel}</span>
                  </span>
                </button>
                </>}
                {isOperatorPersona(activePersona) && (
                  <button type="button" onClick={() => onSwitchWorkspace('operator')}
                    className={`min-h-[42px] rounded border px-2.5 py-1.5 text-left text-xs font-medium ${workspaceMode === 'operator' ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]' : 'border-[#D9E0E3] bg-white'}`}>
                    {operatorLabel}
                  </button>
                )}
              </div>
            </div>

            {/* Active Workspace Navigation */}
            <div className="border-t border-[#D9E0E3] pt-4">
              {workspaceMode === 'personal' && (
                <nav className="space-y-1" aria-label="Personal navigation">
                  {personalPrimaryNav.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        className={`flex min-h-[42px] w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-sm font-medium ${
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
                  <div className="my-2 border-t border-[#D9E0E3]" />
                  {personalSecondaryNav.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        className={`flex min-h-[40px] w-full items-center gap-2.5 rounded px-2.5 py-1.5 text-left text-sm font-medium ${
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
              )}

              {workspaceMode === 'organisation' && (
                <nav className="space-y-1" aria-label="Organisation navigation">
                  {orgNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = orgTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeOrgTab(item.id)}
                        className={`flex min-h-[42px] w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-sm font-medium ${
                          active
                            ? 'bg-[#EEF6FA] text-[#176480]'
                            : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="tabular-nums text-xs font-semibold text-[#8A4B00]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}

              {workspaceMode === 'partner' && activePersona !== 'bidder' && (
                <nav className="space-y-1" aria-label="Partner navigation">
                  {partnerNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = partnerTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangePartnerTab(item.id)}
                        className={`flex min-h-[42px] w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-sm font-medium ${
                          active
                            ? 'bg-[#EEF6FA] text-[#176480]'
                            : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="tabular-nums text-xs font-semibold text-[#8A4B00]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>
          </div>

          {/* Active Persona Summary */}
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
        <main
          className={`min-w-0 flex-1 px-3 py-4 md:px-8 md:py-6 md:pb-10 ${
            workspaceMode === 'personal' ? 'pb-24' : 'pb-10'
          }`}
        >
          {maintenanceNotice && (
            <div role="status" className="mb-4 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-sm text-[#8A4B00]">
              {language === 'fr' ? 'Avis de maintenance simulé. Certaines fonctions peuvent être retardées.' : 'Simulated maintenance notice. Some features may be delayed.'}
            </div>
          )}
          {!isOnline && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-xs font-medium text-[#8A4B00]"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('app.offlineBanner')}</span>
            </div>
          )}

          {/* Workspace Context Header & Mobile Task Navigation for Org & Partner */}
          {workspaceMode === 'organisation' && (
            <div className="mb-4 space-y-3">
              <div className="rounded-lg border border-[#D9E0E3] bg-white px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {t('ws.organisation')} · {t('ws.currentScope')}
                    </p>
                    <p className="truncate text-base font-semibold text-[#101820]">
                      {activeOrgName ?? t('ws.noOrgAccess')}
                    </p>
                    {activeOrgScope && (
                      <p className="text-xs text-[#52616B]">{activeOrgScope}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSwitchWorkspace('personal')}
                    className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] md:hidden"
                  >
                    {t('ws.personal')}
                  </button>
                </div>
              </div>

              {(authorizedWorkspaces.organisations.length > 0 || orgTab === 'directory') && (
                <nav
                  aria-label="Mobile organisation task navigation"
                  className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
                >
                  {orgNavItems.map((item) => {
                    const active = orgTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeOrgTab(item.id)}
                        className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? 'border-[#176480] bg-[#176480] text-white'
                            : 'border-[#D9E0E3] bg-white text-[#101820]'
                        }`}
                      >
                        {item.label}
                        {item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>
          )}

          {workspaceMode === 'partner' && activePersona !== 'bidder' && (
            <div className="mb-4 space-y-3">
              <div className="rounded-lg border border-[#D9E0E3] bg-white px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {t('ws.partner')} · {t('ws.currentScope')}
                    </p>
                    <p className="truncate text-base font-semibold text-[#101820]">
                      {activePartnerName ?? t('ws.noPartnerAccess')}
                    </p>
                    {activePartnerScope && (
                      <p className="text-xs text-[#52616B]">{activePartnerScope}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSwitchWorkspace('personal')}
                    className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] md:hidden"
                  >
                    {t('ws.personal')}
                  </button>
                </div>
              </div>

              {authorizedWorkspaces.partners.length > 0 && (
                <nav
                  aria-label="Mobile partner task navigation"
                  className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
                >
                  {partnerNavItems.map((item) => {
                    const active = partnerTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangePartnerTab(item.id)}
                        className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? 'border-[#176480] bg-[#176480] text-white'
                            : 'border-[#D9E0E3] bg-white text-[#101820]'
                        }`}
                      >
                        {item.label}
                        {item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Personal Bottom Navigation Bar — strictly preserved ONLY in Personal workspace */}
      {workspaceMode === 'personal' && (
        <nav
          aria-label="Mobile personal navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#D9E0E3] bg-white pb-safe md:hidden"
        >
          <div className={`grid h-15 items-center ${isSignedIn ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {personalPrimaryNav.map((item) => {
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
      )}

      {/* Compact Workspace & Account Drawer */}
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

              {/* Workspace Switcher inside Drawer */}
              <div className="mt-4 space-y-1.5">
                <p className="px-1 text-[11px] font-semibold text-[#52616B]">
                  {t('ws.switcherLabel')}
                </p>
                {!isOperatorPersona(activePersona) && <>
                <button
                  type="button"
                  onClick={() => switchAndClose('personal')}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded border px-3 py-2 text-left text-xs font-medium ${
                    workspaceMode === 'personal'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  <span>
                    {t('ws.personal')} · {t('ws.personalDesc')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchAndClose('organisation')}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded border px-3 py-2 text-left text-xs font-medium ${
                    workspaceMode === 'organisation'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  <span>
                    {authorizedWorkspaces.organisations[0]?.org.name ?? t('ws.noOrgAccess')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchAndClose('partner')}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded border px-3 py-2 text-left text-xs font-medium ${
                    workspaceMode === 'partner'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  <span>
                    {authorizedWorkspaces.partners[0]
                      ? `${t('ws.partner')} · ${authorizedWorkspaces.partners[0].name}`
                      : t('ws.noPartnerAccess')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchAndClose('procurement')}
                  className={`min-h-[44px] w-full rounded border px-3 py-2 text-left text-xs font-medium ${
                    workspaceMode === 'procurement'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  {evaluationLabel}
                </button>
                </>}
                {isOperatorPersona(activePersona) && (
                  <button type="button" onClick={() => switchAndClose('operator')}
                    className="min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-left text-xs font-medium text-[#176480]">
                    {operatorLabel}
                  </button>
                )}
              </div>

              {/* Personal Secondary & Tools */}
              {!isOperatorPersona(activePersona) && <div className="mt-5 space-y-1 border-t border-[#D9E0E3] pt-4">
                <p className="px-1 text-[11px] font-semibold text-[#52616B]">
                  {t('ws.personal')}
                </p>
                {personalSecondaryNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSwitchWorkspace('personal');
                        onNavigate(item.id);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
                    >
                      <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>}

              {/* Demo Persona Quick Switcher */}
              <div className="mt-5 space-y-2 border-t border-[#D9E0E3] pt-4">
                <p className="px-1 text-[11px] font-semibold text-[#52616B]">
                  {t('ws.demoSimSection')} · {t('app.personaLabel')}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['operator', operatorLabel],
                      ['operator-support', language === 'fr' ? 'Maya Niyonzima · Support' : 'Maya Niyonzima · Support'],
                      ['operator-commercial', language === 'fr' ? 'David Mugisha · Commercial' : 'David Mugisha · Commercial'],
                      ['visitor', t('app.visitorLabel')],
                      ['aline', 'Aline Ndayizeye · Burundi'],
                      ['jeanne', 'Jeanne Habimana · Burundi'],
                      ['grace', 'Grace Mutesi · Rwanda'],
                      ['kevin', 'Kevin Mwangi · Kenya'],
                      ['mariam', 'Mariam Niyonzima · Verifier'],
                      ['samuel', 'Samuel Kato · Cedar Bridge'],
                      ['daniel', 'Daniel Okello · Partner'],
                      ['buyer', 'Diane Uwase · Buyer / Chair'],
                      ['buyer-evaluator', 'Hassan Ndayishimiye · Evaluator'],
                      ['buyer-approver', 'Solange Iradukunda · Approver'],
                      ['bidder', 'Eric Mugisha · Bidder'],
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
