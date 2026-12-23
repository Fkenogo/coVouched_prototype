import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FilePlus2,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Handshake,
  Home,
  Inbox,
  KeyRound,
  Lock,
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
  InstitutionWorkspaceContext,
  InstitutionWorkspaceType,
  Language,
  Person,
  PersonaId,
  RepAuthorityStatus,
  WorkspaceMode,
} from '../domain';
import { DemoControlsBar } from './DemoControlsBar';
import { PWAInstallButton } from './PWAInstallButton';
import { personalNavIds, PersonalNavId } from '../domain/personalWorkspace';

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
  | 'settings';

export type OrgTab =
  | 'overview'
  | 'requests'
  | 'offers'
  | 'directory'
  | 'settings'
  | 'evaluations'
  | 'bidprep'
  | 'reports'
  | 'partnerships';

export type PartnerTab =
  | 'overview'
  | 'assignments'
  | 'discover'
  | 'saved'
  | 'enquiries'
  | 'partnerships'
  | 'onboarding'
  | 'invitations'
  | 'reports';

export type AcademicTab = 'verification' | 'issuance' | 'partnerships' | 'audit';
export type ProcurementStep = 'assignment' | 'nominees' | 'matrix' | 'evidence' | 'report';

export type AppRoute =
  | PersonalRoute
  | 'org-workspace'
  | 'recruitment-workspace'
  | 'academic-workspace'
  | 'procurement-workspace'
  | 'operator-workspace';

export interface WorkspaceOption {
  key: string;
  mode: WorkspaceMode;
  label: string;
  sublabel: string;
  orgId?: string;
  contextId?: string;
  workspaceType?: InstitutionWorkspaceType;
  roleTitle?: string;
  legacyOrg?: boolean;
}

interface AppShellProps {
  registrantName?: string;
  /** False for a signed-in account that has not started a Work Passport. */
  hasPassport?: boolean;
  maintenanceNotice: boolean;
  workspaceMode: WorkspaceMode;
  activeWorkspaceKey: string;
  workspaceOptions: WorkspaceOption[];
  activeContext?: InstitutionWorkspaceContext;
  onSelectWorkspaceOption: (key: string) => void;
  authorizedWorkspaces: AuthorizedWorkspaces;
  activeOrgName?: string;
  activeOrgScope?: string;
  activePartnerName?: string;
  activePartnerScope?: string;
  orgTab: OrgTab;
  onChangeOrgTab: (tab: OrgTab) => void;
  partnerTab: PartnerTab;
  onChangePartnerTab: (tab: PartnerTab) => void;
  academicTab: AcademicTab;
  onChangeAcademicTab: (tab: AcademicTab) => void;
  procurementStep: ProcurementStep;
  onChangeProcurementStep: (step: ProcurementStep) => void;
  orgSettingsOpen: boolean;
  onToggleOrgSettings: (open: boolean) => void;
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

const wsTypeLabel = (lang: Language, type: WorkspaceMode): string => {
  const map: Record<WorkspaceMode, [string, string]> = {
    personal: ['Personal', 'Personnel'],
    organisation: ['Organisation', 'Organisation'],
    recruitment: ['Recruitment Agency', 'Agence de recrutement'],
    academic: ['Academic Institution', 'Institution académique'],
    procurement: ['Procurement Agency', 'Agence de marchés publics'],
    operator: ['Operator Console', 'Console opérateur'],
  };
  return lang === 'fr' ? map[type][1] : map[type][0];
};

export const AppShell: React.FC<AppShellProps> = ({
  registrantName,
  hasPassport: hasPassportProp,
  maintenanceNotice,
  workspaceMode,
  activeWorkspaceKey,
  workspaceOptions,
  activeContext,
  onSelectWorkspaceOption,
  authorizedWorkspaces,
  activeOrgName,
  activeOrgScope,
  activePartnerName,
  activePartnerScope,
  orgTab,
  onChangeOrgTab,
  partnerTab,
  onChangePartnerTab,
  academicTab,
  onChangeAcademicTab,
  procurementStep,
  onChangeProcurementStep,
  orgSettingsOpen,
  onToggleOrgSettings,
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
  const hasPassport = hasPassportProp !== false;

  const isSignedIn = activePersona !== 'visitor';
  const activeOption = workspaceOptions.find((o) => o.key === activeWorkspaceKey);
  const activeModeLabel = wsTypeLabel(language, workspaceMode);

  // One navigation for every personal persona (new, drafting or active), desktop and mobile.
  // CV import, the organisation directory and partner-invitation claims are not standalone
  // destinations: they live inside passport creation, record entry and institutional workspaces.
  const navMeta: Record<
    PersonalNavId,
    { label: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    'for-you': { label: t('nav.home'), icon: Home },
    'my-passport': { label: t('nav.passport'), icon: UserCircle2 },
    discover: { label: t('nav.discover'), icon: Compass },
    requests: { label: t('nav.requests'), icon: Inbox },
    connections: { label: t('nav.relationships'), icon: Users },
    share: { label: t('nav.share'), icon: Share2 },
    settings: { label: t('nav.settings'), icon: Settings },
  };
  const navIds = personalNavIds({ hasPassport });
  const toItems = (ids: PersonalNavId[]) =>
    ids.map((id) => ({ id: id as PersonalRoute, label: navMeta[id].label, icon: navMeta[id].icon }));

  const personalPrimaryNav: {
    id: PersonalRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isSignedIn
    ? toItems(navIds.primary)
    : [
        { id: 'discover', label: t('nav.discover'), icon: Compass },
        { id: 'my-passport', label: t('term.createPassport'), icon: Sparkles },
      ];

  const personalSecondaryNav: {
    id: PersonalRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isSignedIn ? toItems(navIds.secondary) : [toItems(['settings'])[0]];

  const legacyOrgNavItems: {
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

  const institutionalOrgNavItems: {
    id: OrgTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'evaluations', label: language === 'fr' ? 'Évaluations RH et présélection' : 'HR evaluations & shortlists', icon: Users },
    { id: 'bidprep', label: language === 'fr' ? 'Préparation privée de l’offre' : 'Private bid readiness', icon: Lock },
    { id: 'reports', label: language === 'fr' ? 'Rapports et analytique' : 'Reports & analytics', icon: BarChart3 },
    { id: 'partnerships', label: language === 'fr' ? 'Partenariats' : 'Partnerships', icon: Handshake },
    { id: 'directory', label: t('orgNav.directory'), icon: Building2 },
  ];
  const orgNavItems =
    activeContext?.workspaceType === 'organisation' ? institutionalOrgNavItems : legacyOrgNavItems;

  const recruitmentNavItems: {
    id: PartnerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: t('partnerNav.overview'), icon: Home },
    { id: 'assignments', label: language === 'fr' ? 'Missions clients et évaluations' : 'Client assignments & evaluations', icon: Briefcase },
    { id: 'discover', label: t('partnerNav.discover'), icon: Compass },
    { id: 'saved', label: language === 'fr' ? 'Talents et profils enregistrés' : 'Talent pools & saved profiles', icon: Bookmark },
    { id: 'enquiries', label: t('partnerNav.enquiries'), icon: Mail },
    { id: 'partnerships', label: language === 'fr' ? 'Partenariats' : 'Partnerships', icon: Handshake },
    {
      id: 'onboarding',
      label: t('partnerNav.onboarding'),
      icon: FolderKanban,
      badge: partnerAlertCount,
    },
    { id: 'invitations', label: t('partnerNav.invitations'), icon: Send },
    { id: 'reports', label: language === 'fr' ? 'Rapports' : 'Reports', icon: BarChart3 },
  ];

  const academicNavItems: {
    id: AcademicTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'verification', label: language === 'fr' ? 'Vérification des qualifications' : 'Qualification verification', icon: GraduationCap },
    { id: 'issuance', label: language === 'fr' ? 'Émission de dossiers' : 'Record issuance', icon: FilePlus2 },
    { id: 'partnerships', label: language === 'fr' ? 'Partenariats' : 'Partnerships', icon: Handshake },
    { id: 'audit', label: language === 'fr' ? 'Historique d’audit' : 'Audit history', icon: ShieldCheck },
  ];

  const procurementNavItems: {
    id: ProcurementStep;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'assignment', label: language === 'fr' ? '1. Évaluations d’équipe' : '1. Team evaluations', icon: FilePlus2 },
    { id: 'nominees', label: language === 'fr' ? '2. Équipe proposée' : '2. Proposed team', icon: Lock },
    { id: 'matrix', label: language === 'fr' ? '3. Matrice d’évaluation' : '3. Evaluation matrix', icon: BarChart3 },
  ];

  const activeInstitutionalTabId =
    workspaceMode === 'organisation'
      ? orgTab
      : workspaceMode === 'recruitment'
        ? partnerTab
        : workspaceMode === 'academic'
          ? academicTab
          : workspaceMode === 'procurement'
            ? procurementStep
            : '';
  const settingsLabel = language === 'fr' ? 'Paramètres de l’organisation' : 'Organisation settings';
  const onSelectInstitutionalNav = (id: string) => {
    onToggleOrgSettings(false);
    if (workspaceMode === 'organisation') onChangeOrgTab(id as OrgTab);
    else if (workspaceMode === 'recruitment') onChangePartnerTab(id as PartnerTab);
    else if (workspaceMode === 'academic') onChangeAcademicTab(id as AcademicTab);
    else if (workspaceMode === 'procurement') onChangeProcurementStep(id as ProcurementStep);
  };
  const activeInstitutionalNav =
    workspaceMode === 'organisation'
      ? orgNavItems
      : workspaceMode === 'recruitment'
        ? recruitmentNavItems
        : workspaceMode === 'academic'
          ? academicNavItems
          : workspaceMode === 'procurement'
            ? procurementNavItems
            : [];

  const contextName =
    workspaceMode === 'operator'
      ? wsTypeLabel(language, 'operator')
      : workspaceMode === 'personal'
        ? t('ws.personal')
        : activeContext
          ? activeContext.orgName
          : workspaceMode === 'organisation'
            ? activeOrgName ?? t('ws.organisation')
            : workspaceMode === 'recruitment'
              ? activePartnerName ?? (language === 'fr' ? 'Agence de recrutement' : 'Recruitment Agency')
              : wsTypeLabel(language, workspaceMode);
  const contextRole =
    workspaceMode === 'operator'
      ? activePerson?.fullName ?? 'Operator'
      : activeContext
        ? language === 'fr'
          ? activeContext.roleTitleFr
          : activeContext.roleTitleEn
        : workspaceMode === 'organisation'
          ? activeOrgScope
          : workspaceMode === 'recruitment'
            ? activePartnerScope
            : workspaceMode === 'personal'
              ? isSignedIn
                ? activePerson?.fullName
                : t('app.visitorLabel')
              : undefined;
  const contextScope =
    workspaceMode === 'operator'
      ? language === 'fr'
        ? 'Gestion de la plateforme et supervision des métadonnées uniquement'
        : 'Platform management and metadata-only evaluation oversight'
      : activeContext
        ? language === 'fr'
          ? activeContext.scopeNoteFr
          : activeContext.scopeNoteEn
        : undefined;

  const workspaceChipLabel =
    workspaceMode === 'personal'
      ? t('ws.personal')
      : `${wsTypeLabel(language, workspaceMode)} · ${contextName}`;

  const selectWorkspace = (key: string) => {
    setAccountMenuOpen(false);
    onSelectWorkspaceOption(key);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8F8] text-[#101820]">
      <DemoControlsBar
        activePersona={activePersona}
        registrantName={registrantName}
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
              onClick={() => onSelectWorkspaceOption('personal')}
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

          <div className="flex min-w-0 shrink items-center gap-2">
            <div className="hidden sm:block">
              <PWAInstallButton t={t} />
            </div>

            <button
              type="button"
              onClick={() => setAccountMenuOpen(true)}
              className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#101820] hover:bg-[#F8F8F8] sm:gap-2 sm:px-3"
              aria-expanded={accountMenuOpen}
              aria-label={t('nav.accountMenu')}
            >
              <Menu className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block max-w-[150px] truncate sm:max-w-[240px]">{workspaceChipLabel}</span>
                {contextRole && (
                  <span className="block max-w-[150px] truncate text-[10px] font-normal text-[#52616B] sm:max-w-[240px]">
                    {contextRole}
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <aside
          aria-label={language === 'fr' ? 'Navigation de l’espace' : 'Workspace navigation'}
          className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D9E0E3] bg-white px-4 py-5 md:flex"
        >
          <div className="space-y-4">
            {/* Active workspace context card */}
            <div className="rounded-lg border border-[#D9E0E3] bg-[#F8FAFB] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#176480]">
                {activeModeLabel}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#101820]">{contextName}</p>
              {contextRole && <p className="mt-0.5 text-xs text-[#52616B]">{contextRole}</p>}
              {contextScope && <p className="mt-1 text-[10px] leading-snug text-[#52616B]">{contextScope}</p>}
              <button
                type="button"
                onClick={() => setAccountMenuOpen(true)}
                className="mt-2 min-h-[34px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-[11px] font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {language === 'fr' ? 'Changer d’espace' : 'Switch workspace'}
              </button>
            </div>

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
                          active ? 'bg-[#EEF6FA] text-[#176480]' : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.id === 'requests' && pendingRequestCount > 0 && (
                          <span className="tabular-nums text-xs font-semibold text-[#8A4B00]">{pendingRequestCount}</span>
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
                          active ? 'bg-[#EEF6FA] text-[#176480]' : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              )}

              {workspaceMode !== 'personal' && workspaceMode !== 'operator' && (
                <nav
                  className="space-y-1"
                  aria-label={`${activeModeLabel} navigation`}
                >
                  {activeInstitutionalNav.map((item) => {
                    const Icon = item.icon;
                    const active = !orgSettingsOpen && activeInstitutionalTabId === item.id;
                    const badge = 'badge' in item ? item.badge : undefined;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectInstitutionalNav(item.id)}
                        className={`flex min-h-[42px] w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-sm font-medium ${
                          active ? 'bg-[#EEF6FA] text-[#176480]' : 'text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {badge !== undefined && badge > 0 && (
                          <span className="tabular-nums text-xs font-semibold text-[#8A4B00]">{badge}</span>
                        )}
                      </button>
                    );
                  })}
                  {activeContext && (
                    <button
                      type="button"
                      aria-current={orgSettingsOpen ? 'page' : undefined}
                      onClick={() => onToggleOrgSettings(true)}
                      className={`mt-2 flex min-h-[42px] w-full items-center gap-2.5 rounded border-t border-[#D9E0E3] px-2.5 py-1.5 text-left text-sm font-medium ${
                        orgSettingsOpen ? 'bg-[#EEF6FA] text-[#176480]' : 'text-[#101820] hover:bg-[#F8F8F8]'
                      }`}
                    >
                      <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{settingsLabel}</span>
                    </button>
                  )}
                </nav>
              )}
            </div>
          </div>

          <div className="border-t border-[#D9E0E3] pt-4">
            {isSignedIn ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#101820]">{activePerson?.fullName}</p>
                <p className="text-[11px] text-[#52616B]">
                  {activeContext
                    ? `${language === 'fr' ? activeContext.roleTitleFr : activeContext.roleTitleEn} · ${activeContext.orgName}`
                    : language === 'fr'
                      ? activePerson?.roleSummaryFr
                      : activePerson?.roleSummaryEn}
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

        <main
          className={`min-w-0 flex-1 px-3 py-4 md:px-8 md:py-6 md:pb-10 ${
            workspaceMode === 'personal' ? 'pb-24' : 'pb-10'
          }`}
        >
          {maintenanceNotice && (
            <div role="status" className="mb-4 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-sm text-[#8A4B00]">
              {language === 'fr'
                ? 'Avis de maintenance simulé. Certaines fonctions peuvent être retardées.'
                : 'Simulated maintenance notice. Some features may be delayed.'}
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

          {/* Mobile context header & horizontal nav for institutional workspaces */}
          {workspaceMode !== 'personal' && workspaceMode !== 'operator' && (
            <div className="mb-4 space-y-3 md:hidden">
              <div className="rounded-lg border border-[#D9E0E3] bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-[#52616B]">{activeModeLabel}</p>
                <p className="truncate text-base font-semibold text-[#101820]">{contextName}</p>
                {contextRole && <p className="text-xs text-[#52616B]">{contextRole}</p>}
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(true)}
                  className="mt-2 min-h-[36px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]"
                >
                  {language === 'fr' ? 'Changer d’espace' : 'Switch workspace'}
                </button>
              </div>
              <nav
                aria-label={language === 'fr' ? 'Navigation mobile de l’espace' : 'Mobile workspace navigation'}
                className="flex gap-1.5 overflow-x-auto pb-1"
              >
                {activeInstitutionalNav.map((item) => {
                  const active = !orgSettingsOpen && activeInstitutionalTabId === item.id;
                  const badge = 'badge' in item ? item.badge : undefined;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectInstitutionalNav(item.id)}
                      className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? 'border-[#176480] bg-[#176480] text-white'
                          : 'border-[#D9E0E3] bg-white text-[#101820]'
                      }`}
                    >
                      {item.label}
                      {badge !== undefined && badge > 0 ? ` (${badge})` : ''}
                    </button>
                  );
                })}
                {activeContext && (
                  <button
                    type="button"
                    aria-current={orgSettingsOpen ? 'page' : undefined}
                    onClick={() => onToggleOrgSettings(true)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                      orgSettingsOpen ? 'border-[#176480] bg-[#176480] text-white' : 'border-[#D9E0E3] bg-white text-[#101820]'
                    }`}
                  >
                    {settingsLabel}
                  </button>
                )}
              </nav>
            </div>
          )}

          {children}
        </main>
      </div>

      {workspaceMode === 'personal' && (
        <nav
          aria-label="Mobile personal navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#D9E0E3] bg-white pb-safe md:hidden"
        >
          <div
            className="grid h-15 items-center"
            style={{
              gridTemplateColumns: `repeat(${personalPrimaryNav.length + (isSignedIn ? 0 : 1)}, minmax(0, 1fr))`,
            }}
          >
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

      {/* Workspace & Account Drawer */}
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
                  <img src="/assets/aistudio/image_d53207cc.png" alt="" className="h-6 w-6 object-contain" />
                  <h2 className="text-base font-semibold text-[#101820]">{t('nav.accountMenu')}</h2>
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

              <div className="mt-4 space-y-1.5">
                <p className="px-1 text-[11px] font-semibold text-[#52616B]">{t('ws.switcherLabel')}</p>
                {workspaceOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => selectWorkspace(option.key)}
                    className={`flex min-h-[48px] w-full items-start justify-between gap-2 rounded border px-3 py-2 text-left text-xs font-medium ${
                      activeWorkspaceKey === option.key
                        ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                        : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{option.label}</span>
                      <span className="mt-0.5 block truncate text-[10px] font-normal text-[#52616B]">
                        {option.sublabel}
                      </span>
                    </span>
                    {activeWorkspaceKey === option.key && (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>

              {!isOperatorPersona(activePersona) && (
                <div className="mt-5 space-y-1 border-t border-[#D9E0E3] pt-4">
                  <p className="px-1 text-[11px] font-semibold text-[#52616B]">{t('ws.personal')}</p>
                  {personalSecondaryNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onSelectWorkspaceOption('personal');
                          onNavigate(item.id);
                        }}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
                      >
                        <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 space-y-2 border-t border-[#D9E0E3] pt-4">
                <p className="px-1 text-[11px] font-semibold text-[#52616B]">
                  {t('ws.demoSimSection')} · {t('app.personaLabel')}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['operator', language === 'fr' ? 'Alex Nkurunziza · Console opérateur' : 'Alex Nkurunziza · Operator Console'],
                      ['operator-support', 'Maya Niyonzima · Support'],
                      ['operator-commercial', 'David Mugisha · Commercial'],
                      ['visitor', t('app.visitorLabel')],
                      ['hr', language === 'fr' ? 'Claudine Mukamana · RH Cedar / Académique Horizon' : 'Claudine Mukamana · Cedar HR / Horizon Academic'],
                      ['aline', 'Aline Ndayizeye · Burundi'],
                      ['jeanne', 'Jeanne Habimana · Burundi'],
                      ['grace', 'Grace Mutesi · Rwanda'],
                      ['olivier', 'Olivier Ndikumana · Burundi'],
                      ['esther', 'Esther Uwimana · Burundi'],
                      ['kevin', 'Kevin Mwangi · Kenya'],
                      ['mariam', 'Mariam Niyonzima · Verifier'],
                      ['samuel', 'Samuel Kato · Cedar Bridge'],
                      ['daniel', language === 'fr' ? 'Daniel Okello · Agence Northfield' : 'Daniel Okello · Northfield Recruitment Agency'],
                      ['buyer', language === 'fr' ? 'Diane Uwase · Acheteuse / Présidente' : 'Diane Uwase · Buyer / Chair'],
                      ['buyer-evaluator', 'Hassan Ndayishimiye · Evaluator'],
                      ['buyer-approver', 'Solange Iradukunda · Approver'],
                      ['bidder', language === 'fr' ? 'Eric Mugisha · Offres Kigali Advisory' : 'Eric Mugisha · Kigali Advisory Bids'],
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

              {authorizedWorkspaces.organisations.length === 0 &&
                workspaceMode === 'organisation' &&
                !activeContext && (
                  <p className="mt-4 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2 text-[10px] text-[#8A4B00]">
                    {t('ws.noOrgAccess')}
                  </p>
                )}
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

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
