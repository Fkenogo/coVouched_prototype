import { useEffect, useMemo, useState } from 'react';
import {
  DemoState,
  FontPreset,
  Language,
  PersonaId,
  RepAuthorityStatus,
  WorkspaceMode,
  isOperatorPersona,
  applyOperatorCommand,
  canOperatePlatform,
  getOperatorOperations,
  isPlatformAccountActive,
  OperatorCommand,
  addEndorsementOrRecommendation,
  addToPartnerShortlist,
  addWorkRecord,
  completePartnerCandidateClaim,
  createShareGrant,
  deletePartnerDraft,
  editWorkRecord,
  expireOrRevokeAttestation,
  getAuthorizedWorkspaceContexts,
  getAuthorizedWorkspaces,
  getInstitutionContext,
  listInstitutionAssignments,
  inviteVerifier,
  issueOrgRecordOffer,
  orgRespondToSharedRecord,
  projectOrganisationWorkspace,
  projectPartnerWorkspace,
  removeFromPartnerShortlist,
  requestRelationship,
  resolvePartnerDuplicate,
  respondToTeamShare,
  respondToEnquiry,
  respondToEvidenceRequest,
  respondToOrgOffer,
  respondToRelationship,
  respondToVerificationInvitation,
  revokeShareGrant,
  sendCollaborationEnquiry,
  recordPassportView,
  sendPartnerEnquiry,
  sendPartnerInvitation,
  setPassportVisibilityAndActivate,
  setRecordVisibility,
  stageSyntheticPartnerBatch,
  submitOrgClaim,
  toggleRepAuthority,
  updatePartnerDraftRecord,
  type InstitutionWorkspaceContext,
  registerDemoAccount,
  resolvePersonalRoute,
  registrantStage,
  signInDemoAccount,
  startWorkPassport,
  ensurePassportDraft,
  removeDraftWorkRecord,
  removeWorkRecord,
  resetRegistrantSlot,
  setPersonHeadline,
  workspaceNav,
  type HubPage,
  acceptInvitation,
  isBidderFirm,
  isEmployer,
  simulateAuthorityCheck,
  isRecruitmentAgency,
  mayEditPartnerDraft,
  agencyCan,
  respondToClaim,
  firmSharesOf,
  revokeFirmShare,
  requestAccess,
  pendingRequests,
  cancelAccessRequest,
} from './domain';
import { createTranslator } from './i18n/dictionary';
import {
  loadDemoState,
  readStaleSave,
  loadOfflineCachePref,
  resetDemoStorageOnly,
  saveDemoState,
  saveOfflineCachePref,
} from './services/persistence';
import { StaleDataNotice } from './components/StaleDataNotice';
import {
  resetApplicationCachesAndReload,
  syncOfflineCachingMode,
  useOnlineStatus,
} from './services/pwaManager';
import {
  AcademicTab,
  AppRoute,
  AppShell,
  OrgTab,
  PartnerTab,
  PersonalRoute,
  ProcurementStep,
  WorkspaceOption,
} from './components/AppShell';
import { DemoControlsBar } from './components/DemoControlsBar';
import { OnboardingBanner } from './components/OnboardingBanner';
import { PublicSite } from './public/PublicSite';
import {
  INSTITUTION_PERSONA,
  type InstitutionKind,
  type RegisterAttempt,
} from './public/PublicFlows';
import { DiscoverView } from './views/DiscoverView';
import { PublicPassportView } from './views/PublicPassportView';
import { MyPassportView } from './views/MyPassportView';
import { CvImportView } from './views/CvImportView';
import { ClaimPartnerInviteView } from './views/ClaimPartnerInviteView';
import { ForYouView } from './views/ForYouView';
import { PersonalOpportunities } from './views/opportunities/PersonalOpportunities';
import { WelcomeView } from './views/WelcomeView';
import { PassportCreationView } from './views/creation/PassportCreationView';
import { ResumeCreationCard } from './views/creation/ResumeCreationCard';
import { RequestsView } from './views/RequestsView';
import { CertificateReviewQueue } from './components/CertificateReviewQueue';
import { ConnectionsView } from './views/ConnectionsView';
import { SharePrivacyView } from './views/SharePrivacyView';
import { OrganisationDirectoryView } from './views/OrganisationDirectoryView';
import { OrganisationWorkspaceView } from './views/OrganisationWorkspaceView';
import { OrganisationSettingsView } from './views/OrganisationSettingsView';
import { WorkspaceOverview } from './views/WorkspaceOverview';
import { PartnerWorkspaceView } from './views/PartnerWorkspaceView';
import { ProfileView } from './views/ProfileView';
import { RequestsHub } from './views/RequestsHub';
import { RecruitmentAgencies } from './views/RecruitmentAgenciesView';
import { OperatorConsoleView } from './views/OperatorConsoleView';
import { ProcurementWorkspaceView } from './views/ProcurementWorkspaceView';
import { BuyerEnquiries, BuyerOverview, SubmittedRegister, type BuyerPage, type BuyerTarget } from './views/buyer/Buyer';
import { EmployerOrganisation } from './views/employer/Employer';
import { AcademicOverview, AcademicWorkspace, type AcademicIntent, type AcademicPage } from './views/academic/Academic';
import { AcademicClaim, AcademicPassport, LightweightAcademicResponses } from './views/academic/Holder';
import { BidderHub, type BidderPage } from './views/bidder/BidderHub';
import { ClaimCv } from './views/bidder/ClaimCvView';
import { SettingsView } from './views/SettingsView';
import {
  BidReadinessPanel,
  InstitutionalEvaluationWorkspace,
  InstitutionalPartnershipsPanel,
  InstitutionalReportsPanel,
} from './views/InstitutionalEvaluationWorkspace';

const workspaceTypeLabel = (lang: Language, type: WorkspaceMode): string => {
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

function defaultTabForContext(
  context: InstitutionWorkspaceContext
): { orgTab: OrgTab; partnerTab: PartnerTab; academicTab: AcademicTab; procurementStep: ProcurementStep } {
  if (context.workspaceType === 'organisation') {
    return {
      // A bidder firm replaces this with its Overview; the others open on evaluations.
      orgTab: 'evaluations',
      partnerTab: 'overview',
      academicTab: 'verification',
      procurementStep: 'assignment',
    };
  }
  if (context.workspaceType === 'recruitment') {
    return {
      orgTab: 'evaluations',
      partnerTab: 'overview',
      academicTab: 'verification',
      procurementStep: 'assignment',
    };
  }
  if (context.workspaceType === 'academic') {
    return {
      orgTab: 'evaluations',
      partnerTab: 'overview',
      academicTab: 'verification',
      procurementStep: 'assignment',
    };
  }
  return {
    orgTab: 'evaluations',
    partnerTab: 'overview',
    academicTab: 'verification',
    procurementStep: 'assignment',
  };
}

export default function App() {
  // Older saved data is never opened or saved over: the app does not mount until it is reset.
  const [stale, setStale] = useState(readStaleSave);
  if (stale) return <StaleDataNotice saved={stale} onReset={() => { resetDemoStorageOnly(); setStale(null); }} />;
  return <Prototype />;
}

function Prototype() {
  const [state, setState] = useState<DemoState>(() => ({
    ...loadDemoState(),
    offlineCachingEnabled: loadOfflineCachePref(),
  }));
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() =>
    canOperatePlatform(state, state.activePersona) ? 'operator' : 'personal'
  );
  const [activeWorkspaceKey, setActiveWorkspaceKey] = useState<string>(() =>
    canOperatePlatform(state, state.activePersona) ? 'operator' : 'personal'
  );
  const [routeStack, setRouteStack] = useState<PersonalRouteStack>(['discover']);
  const [orgTab, setOrgTab] = useState<OrgTab>('overview');
  const [partnerTab, setPartnerTab] = useState<PartnerTab>('overview');
  // Records made in the earlier partner screens are still opened there. Tied to who opened them, so switching closes them.
  const [legacy, setLegacy] = useState<{ owner: string; tab: PartnerTab } | null>(null);
  const [academicTab, setAcademicTab] = useState<AcademicTab>('verification');
  const [academicIntent, setAcademicIntent] = useState<AcademicIntent>(undefined);
  const [procurementStep, setProcurementStep] = useState<ProcurementStep>('assignment');
  const [buyerPage, setBuyerPage] = useState<BuyerPage>('assignment');
  const [buyerTarget, setBuyerTarget] = useState<BuyerTarget | null>(null);
  const [selectedPassportId, setSelectedPassportId] = useState<string>('pp-aline');
  const [demoClaimToken, setDemoClaimToken] = useState<string | undefined>(undefined);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState(false);
  const [onboardingJustActivated, setOnboardingJustActivated] = useState(false);
  const isOnline = useOnlineStatus();

  const currentPersonalRoute = routeStack[routeStack.length - 1];
  const currentAppRoute: AppRoute =
    workspaceMode === 'operator'
      ? 'operator-workspace'
      : workspaceMode === 'organisation'
        ? 'org-workspace'
        : workspaceMode === 'recruitment'
          ? 'recruitment-workspace'
          : workspaceMode === 'academic'
            ? 'academic-workspace'
            : workspaceMode === 'procurement'
              ? 'procurement-workspace'
              : currentPersonalRoute;

  const t = useMemo(() => createTranslator(state.language), [state.language]);

  // Local browsing history for For You; the command ignores it when personalisation is off.
  useEffect(() => {
    if (workspaceMode !== 'personal' || currentPersonalRoute !== 'public-passport') return;
    setState((prev) => recordPassportView(prev, prev.activePersona, selectedPassportId));
  }, [workspaceMode, currentPersonalRoute, selectedPassportId]);

  useEffect(() => {
    saveDemoState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.fontPreset = state.fontPreset;
    document.documentElement.lang = state.language;
  }, [state.fontPreset, state.language]);

  useEffect(() => {
    saveOfflineCachePref(state.offlineCachingEnabled);
    syncOfflineCachingMode(state.offlineCachingEnabled);
  }, [state.offlineCachingEnabled]);

  const authorizedWorkspaces = useMemo(
    () => getAuthorizedWorkspaces(state, state.activePersona),
    [state]
  );
  const workspaceContexts = useMemo(
    () => getAuthorizedWorkspaceContexts(state, state.activePersona),
    [state]
  );

  const workspaceOptions = useMemo<WorkspaceOption[]>(() => {
    const opts: WorkspaceOption[] = [];
    if (isOperatorPersona(state.activePersona)) {
      const person = state.people[state.activePersona];
      opts.push({
        key: 'operator',
        mode: 'operator',
        label: workspaceTypeLabel(state.language, 'operator'),
        sublabel: person?.fullName ?? 'Operator',
      });
      return opts;
    }
    opts.push({
      key: 'personal',
      mode: 'personal',
      label: t('ws.personal'),
      sublabel: t('ws.personalDesc'),
    });
    for (const ctx of workspaceContexts) {
      opts.push({
        key: `ctx:${ctx.membershipId}`,
        mode: ctx.workspaceType as WorkspaceMode,
        label: `${workspaceTypeLabel(state.language, ctx.workspaceType as WorkspaceMode)} · ${ctx.orgName}`,
        sublabel: `${state.language === 'fr' ? ctx.roleTitleFr : ctx.roleTitleEn}`,
        orgId: ctx.orgId,
        contextId: ctx.membershipId,
        workspaceType: ctx.workspaceType,
        roleTitle: state.language === 'fr' ? ctx.roleTitleFr : ctx.roleTitleEn,
      });
    }
    // Legacy organisation representative workspace (e.g. Samuel — verification authority, no HR membership)
    for (const org of authorizedWorkspaces.organisations) {
      if (workspaceContexts.some((c) => c.orgId === org.org.id)) continue;
      opts.push({
        key: `legacy-org:${org.org.id}`,
        mode: 'organisation',
        label: `${workspaceTypeLabel(state.language, 'organisation')} · ${org.org.name}`,
        sublabel: org.rep.roleTitle,
        orgId: org.org.id,
        legacyOrg: true,
        roleTitle: org.rep.roleTitle,
      });
    }
    return opts;
  }, [state.activePersona, state.language, state.people, workspaceContexts, authorizedWorkspaces, t]);

  // A shared page covering the workspace's own view; null shows that view. Entering lands on Overview.
  const [hubPage, setHubPage] = useState<HubPage | null>('overview');
  const [navVisit, setNavVisit] = useState(0);
  /** An opportunity to open on arrival, from For You. */
  const [opportunityId, setOpportunityId] = useState<string>();
  const enterHub = (_mode: string) => setHubPage('overview');

  const activeContext: InstitutionWorkspaceContext | undefined = useMemo(() => {
    if (!activeWorkspaceKey.startsWith('ctx:')) return undefined;
    const membershipId = activeWorkspaceKey.slice(4);
    return workspaceContexts.find((c) => c.membershipId === membershipId);
  }, [activeWorkspaceKey, workspaceContexts]);

  const navigate = (next: AppRoute, viaInvitation = false) => {
    if (next !== 'opportunities') setOpportunityId(undefined);
    if (isOperatorPersona(state.activePersona) && next !== 'operator-workspace') return;
    if (next === 'operator-workspace') {
      if (canOperatePlatform(state, state.activePersona)) {
        setWorkspaceMode('operator');
        setActiveWorkspaceKey('operator');
      }
      return;
    }
    if (next === 'org-workspace') {
      enterHub('organisation');
      setWorkspaceMode('organisation');
      return;
    }
    if (next === 'recruitment-workspace') {
      enterHub('recruitment');
      setPartnerTab('overview');
      setWorkspaceMode('recruitment');
      return;
    }
    if (next === 'academic-workspace') {
      enterHub('academic');
      setWorkspaceMode('academic');
      return;
    }
    if (next === 'procurement-workspace') {
      enterHub('procurement');
      setWorkspaceMode('procurement');
      return;
    }
    // Personal routes pass through the guard: retired or misplaced destinations redirect safely.
    const resolved = resolvePersonalRoute(next, {
      viaInvitation: !!demoClaimToken || viaInvitation,
      passportStarted: !needsPassportStart,
    });
    const target = resolved.route as PersonalRoute;
    if (resolved.notice) {
      showToast(
        resolved.notice === 'directory_moved'
          ? state.language === 'fr'
            ? 'L’annuaire des organisations fait désormais partie de la saisie d’une fiche. Les institutions revendiquent depuis leur espace.'
            : 'The organisation directory is now part of adding a record. Institutions claim an organisation from their own workspace.'
          : state.language === 'fr'
            ? 'Les invitations de partenaires s’ouvrent depuis le lien d’invitation ou la création du passeport.'
            : 'Partner invitations open from the invitation link or from creating your Work Passport.'
      );
    }
    setWorkspaceMode('personal');
    setActiveWorkspaceKey('personal');
    setRouteStack((prev) => (prev[prev.length - 1] === target ? prev : [...prev, target]));
  };

  const goBack = () => {
    if (workspaceMode === 'operator') return;
    if (workspaceMode !== 'personal') {
      setWorkspaceMode('personal');
      setActiveWorkspaceKey('personal');
      return;
    }
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handleSelectWorkspaceOption = (key: string) => {
    const option = workspaceOptions.find((o) => o.key === key);
    if (!option) return;
    if (option.key === 'personal') {
      setWorkspaceMode('personal');
      setActiveWorkspaceKey('personal');
      return;
    }
    if (option.mode === 'operator') {
      if (!canOperatePlatform(state, state.activePersona)) return;
      setWorkspaceMode('operator');
      setActiveWorkspaceKey(option.key);
      return;
    }
    if (option.legacyOrg) {
      setWorkspaceMode('organisation');
      setActiveWorkspaceKey(option.key);
      setOrgTab('overview');
      setHubPage('overview');
      return;
    }
    const ctx = workspaceContexts.find((c) => c.membershipId === option.contextId);
    if (!ctx) return;
    const tabs = defaultTabForContext(ctx);
    enterHub(ctx.workspaceType);
    setWorkspaceMode(ctx.workspaceType as WorkspaceMode);
    setActiveWorkspaceKey(option.key);
    setOrgTab(tabs.orgTab);
    setPartnerTab(tabs.partnerTab);
    setAcademicTab(tabs.academicTab);
    setProcurementStep(tabs.procurementStep);
    setStatusToast(null);
  };

  const applyPersona = (persona: PersonaId, base: DemoState = state) => {
    const ctxs = getAuthorizedWorkspaceContexts(base, persona);
    const nextState = { ...base, activePersona: persona };
    if (isOperatorPersona(persona)) {
      setState(nextState);
      setWorkspaceMode('operator');
      setActiveWorkspaceKey('operator');
      return;
    }
    const preferred =
      ctxs.find((c) => {
        if (persona === 'bidder') return c.workspaceType === 'organisation';
        if (persona === 'hr') return c.workspaceType === 'organisation';
        if (persona === 'daniel') return c.workspaceType === 'recruitment';
        if (['buyer', 'buyer-evaluator', 'buyer-approver'].includes(persona)) {
          return c.workspaceType === 'procurement';
        }
        return true;
      }) ?? ctxs[0];
    if (preferred) {
      const tabs = defaultTabForContext(preferred);
      enterHub(preferred.workspaceType);
      setState(nextState);
      setWorkspaceMode(preferred.workspaceType as WorkspaceMode);
      setActiveWorkspaceKey(`ctx:${preferred.membershipId}`);
      setOrgTab(tabs.orgTab);
      setPartnerTab(tabs.partnerTab);
      setAcademicTab(tabs.academicTab);
      setProcurementStep(tabs.procurementStep);
      return;
    }
    const legacyOrgs = getAuthorizedWorkspaces(nextState, persona).organisations;
    if (legacyOrgs.length > 0) {
      setState(nextState);
      setWorkspaceMode('organisation');
      setActiveWorkspaceKey(`legacy-org:${legacyOrgs[0].org.id}`);
      setOrgTab('overview');
      setHubPage('overview');
      return;
    }
    setState(nextState);
    setWorkspaceMode('personal');
    setActiveWorkspaceKey('personal');
    setRouteStack(['discover']);
  };

  const handlePersonaChange = (persona: PersonaId) => {
    setStatusToast(null);
    setOnboarding(false);
    setOnboardingJustActivated(false);
    if (persona === 'visitor') {
      window.location.hash = '#/';
    }
    if (!isPlatformAccountActive(state, persona)) {
      showToast(state.language === 'fr' ? 'Compte suspendu.' : 'Account suspended.');
      return;
    }
    applyPersona(persona);
  };

  /** An invited person accepts with their own details and lands in the workspace that invited them. */
  const handleAcceptInvitation = (reference: string, credentials: { email: string; password: string }) => {
    const res = acceptInvitation(state, reference, credentials);
    if (res.error || !res.personId) return res.error;
    applyPersona(res.personId, res.nextState);
    return undefined;
  };

  /** Public site sign-in: simulate the persona, optionally returning to the intended passport. */
  const handlePublicSignIn = (persona: Exclude<PersonaId, 'visitor'>, returnPassportId?: string) => {
    setOnboarding(false);
    setOnboardingJustActivated(false);
    if (!isPlatformAccountActive(state, persona)) {
      showToast(state.language === 'fr' ? 'Compte suspendu.' : 'Account suspended.');
      return;
    }
    applyPersona(persona);
    if (returnPassportId) {
      const personalLanding =
        !isOperatorPersona(persona) &&
        getAuthorizedWorkspaceContexts(state, persona).length === 0 &&
        getAuthorizedWorkspaces({ ...state, activePersona: persona }, persona).organisations.length === 0;
      if (personalLanding) {
        setSelectedPassportId(returnPassportId);
        setRouteStack(['discover', 'public-passport']);
      }
    }
  };

  /** "Create free Work Passport": simulated registration as the demo registrant, then guided draft. */
  /** Signs the simulated registrant account in. Where they land depends on their passport stage. */
  const openRegistrantSession = (nextState: DemoState) => {
    const stage = registrantStage(nextState);
    setState({ ...nextState, activePersona: 'jeanne' });
    setWorkspaceMode('personal');
    setActiveWorkspaceKey('personal');
    setOnboardingJustActivated(false);
    if (stage === 'drafting') {
      setOnboarding(true);
      setRouteStack(['my-passport']);
    } else {
      setOnboarding(false);
      setRouteStack(['for-you']);
    }
  };

  /** Account registration only: name, email, password. No passport is created. */
  const handleRegister = (input: { fullName: string; email: string; password: string }): RegisterAttempt => {
    const res = registerDemoAccount(state, input);
    if (res.outcome === 'created') {
      openRegistrantSession(res.nextState);
      return { outcome: 'created' };
    }
    if (res.outcome === 'duplicate_email') return { outcome: 'duplicate_email' };
    return { outcome: 'slot_in_use', existingName: res.existingName };
  };

  /** Clears only the registrant slot, then registers the new account. Other demo people are untouched. */
  const handleReplaceRegistrant = (input: { fullName: string; email: string; password: string }) => {
    const cleared = resetRegistrantSlot(state);
    const res = registerDemoAccount(cleared, input);
    if (res.outcome === 'created') openRegistrantSession(res.nextState);
  };

  /** Simulated email + password sign-in. Returns false for any wrong credential. */
  const handleSignInWithPassword = (input: { email: string; password: string }): boolean => {
    const res = signInDemoAccount(state, input);
    if (!res.ok) return false;
    openRegistrantSession(state);
    return true;
  };

  /** "Create your Work Passport": the passport only begins here. */
  const handleStartPassport = () => {
    setState((prev) => ensurePassportDraft(startWorkPassport(prev)));
    setOnboarding(true);
    setRouteStack(['my-passport']);
  };

  /** "Get started as an institution": simulated authorised entry into the matching workspace only. */
  const handleEnterInstitution = (kind: InstitutionKind) => {
    setOnboarding(false);
    const persona = INSTITUTION_PERSONA[kind];
    if (!isPlatformAccountActive(state, persona)) {
      showToast(state.language === 'fr' ? 'Compte suspendu.' : 'Account suspended.');
      return;
    }
    const ctx = getAuthorizedWorkspaceContexts(state, persona).find((c) => c.workspaceType === kind);
    if (!ctx) {
      applyPersona(persona);
      return;
    }
    const tabs = defaultTabForContext(ctx);
    setState((prev) => ({ ...prev, activePersona: persona }));
    enterHub(kind);
    setWorkspaceMode(kind as WorkspaceMode);
    setActiveWorkspaceKey(`ctx:${ctx.membershipId}`);
    setOrgTab(tabs.orgTab);
    setPartnerTab(tabs.partnerTab);
    setAcademicTab(tabs.academicTab);
    setProcurementStep(tabs.procurementStep);
  };

  const handleResetDemo = () => {
    const fresh = resetDemoStorageOnly();
    setState({
      ...fresh,
      language: state.language,
      fontPreset: state.fontPreset,
      offlineCachingEnabled: state.offlineCachingEnabled,
    });
    setWorkspaceMode('personal');
    setActiveWorkspaceKey('personal');
    setRouteStack(['discover']);
    setOrgTab('overview');
      setHubPage(null);
    setPartnerTab('overview');
    setAcademicTab('verification');
    setProcurementStep('assignment');
    setDemoClaimToken(undefined);
    showToast(t('app.resetDemoDone'));
  };

  const pendingRequestCount = useMemo(() => pendingRequests(state, state.activePersona).length, [state]);

  const firstAuthOrg = authorizedWorkspaces.organisations[0];
  const orgPendingCount = useMemo(() => {
    if (!firstAuthOrg) return 0;
    const proj = projectOrganisationWorkspace(state, firstAuthOrg.org.id, state.activePersona);
    if (!proj.authorized) return 0;
    return proj.sharedRecordsForVerification.filter(
      (item) =>
        item.decisionState === 'pending' ||
        item.decisionState === 'clarification_requested' ||
        item.decisionState === 'needs_new_decision'
    ).length;
  }, [firstAuthOrg, state]);

  const firstAuthPartner = authorizedWorkspaces.partners[0];
  const partnerAlertCount = useMemo(() => {
    if (!firstAuthPartner) return 0;
    const proj = projectPartnerWorkspace(state, firstAuthPartner.id, state.activePersona);
    if (!proj.authorized) return 0;
    return proj.drafts.filter(
      (d) =>
        !d.deletedAt &&
        (d.duplicateStatus === 'unresolved_duplicate' ||
          d.extractedRecords.some((rec) => rec.uncertainFields.length > 0))
    ).length;
  }, [firstAuthPartner, state]);

  // People who joined by accepting an invitation, so the demo switcher can return to them.
  const joinedMembers = Object.values(state.people)
    .filter((p) => p.id.startsWith('member-'))
    .map((p) => ({ id: p.id as PersonaId, name: p.fullName }));
  const samuelCedarAuthority: RepAuthorityStatus =
    state.organisations
      .find((o) => o.id === 'org-cedar')
      ?.representatives.find((r) => r.personId === 'samuel')?.authorityStatus ?? 'active';

  const activePerson =
    state.activePersona === 'visitor' ? undefined : state.people[state.activePersona];
  const activeOrgScope = firstAuthOrg
    ? [
        firstAuthOrg.rep.roleTitle,
        firstAuthOrg.rep.canVerifyRecords ? t('orgNav.requests') : null,
        firstAuthOrg.rep.canIssueOffers ? t('orgNav.offers') : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;
  const activePartnerScope = firstAuthPartner
    ? `${firstAuthPartner.city}, ${firstAuthPartner.country} · ${t('partner.agencyBadge')}`
    : undefined;

  const bidderOrgId = activeContext?.workspaceType === 'organisation' && workspaceMode === 'organisation' && isBidderFirm(state, activeContext.orgId) ? activeContext.orgId : undefined;
  const agencyOrgId = activeContext?.workspaceType === 'recruitment' && workspaceMode === 'recruitment' && isRecruitmentAgency(state, activeContext.orgId) ? activeContext.orgId : undefined;
  // The consulting-firm and agency workspaces share one hub.
  const legacyRepOrgId = activeWorkspaceKey.startsWith('legacy-org:') ? activeWorkspaceKey.slice(11) : undefined;
  const organisationOrgId = workspaceMode !== 'organisation' ? undefined : activeContext?.workspaceType === 'organisation' ? activeContext.orgId : legacyRepOrgId;
  const employerOrgId = organisationOrgId && isEmployer(state, organisationOrgId) ? organisationOrgId : undefined;
  const hubOrgId = bidderOrgId ?? agencyOrgId ?? employerOrgId;
  // Evaluation screens that predate the employer workspace stay reachable from Recruitment.
  const employerEarlier = Boolean(employerOrgId && activeContext && !hubPage && ['evaluations', 'reports', 'bidprep', 'partnerships'].includes(orgTab));
  const nav = workspaceNav({ mode: workspaceMode, orgId: activeContext?.orgId, member: Boolean(activeContext), bidderFirm: Boolean(bidderOrgId), employer: Boolean(employerOrgId) });
  // Anything that is not one of the hub's own pages falls back to the Overview.
  const hubTab: string = agencyOrgId ? partnerTab : orgTab;
  const bidderPage: BidderPage = (['talent', 'opportunities', 'verification', 'assignments', 'discover', 'saved', 'enquiries', 'clients'] as const).find((p) => p === hubTab) ?? 'overview';
  const activeNavId =
    (activeContext || employerOrgId) && hubPage && !(hubOrgId && hubPage === 'overview')
      ? `page:${hubPage}`
      : hubOrgId
        ? bidderPage === 'overview' ? 'page:overview' : bidderPage
        : workspaceMode === 'organisation'
        ? orgTab
        : workspaceMode === 'recruitment'
          ? partnerTab
          : workspaceMode === 'academic'
            ? academicTab
            : buyerPage;
  /** Choosing a destination again, even the current one, returns to that page's list. */
  const chooseNav = (id: string) => {
    setNavVisit((n) => n + 1);
    selectNav(id);
  };
  const openBuyer = (target: BuyerTarget) => {
    setNavVisit((n) => n + 1);
    setLegacy(null);
    setHubPage(null);
    setBuyerPage('assignment');
    setBuyerTarget(target);
  };
  const legacyOpen = Boolean(agencyOrgId && legacy && !hubPage && legacy.owner === `${activeWorkspaceKey}-${state.activePersona}`);
  // Onboarding drafts and invitations hold private candidate details: intake permission only.
  const legacyIntake = Boolean(agencyOrgId && agencyCan(state, state.activePersona, agencyOrgId, 'passports.intake'));
  const selectNav = (id: string) => {
    setLegacy(null);
    setAcademicIntent(undefined);
    if (id.startsWith('page:')) {
      setHubPage(id.slice(5) as HubPage);
      return;
    }
    setHubPage(null);
    if (workspaceMode === 'organisation') setOrgTab(id as OrgTab);
    else if (workspaceMode === 'recruitment') setPartnerTab(id as PartnerTab);
    else if (workspaceMode === 'academic') setAcademicTab(id as AcademicTab);
    else if (workspaceMode === 'procurement') {
      setBuyerPage(id as BuyerPage);
      setBuyerTarget(null);
      setProcurementStep('assignment');
    }
  };

  const orgAssignments =
    activeContext?.workspaceType === 'organisation'
      ? listInstitutionAssignments(state, state.activePersona, activeContext.orgId, 'organisation')
      : [];
  const orgContext =
    activeContext?.workspaceType === 'organisation'
      ? getInstitutionContext(
          state,
          state.activePersona,
          activeContext.orgId,
          'organisation'
        )
      : undefined;

  const showPublicSite =
    state.activePersona === 'visitor' &&
    !(workspaceMode === 'personal' && currentPersonalRoute === 'claim-invite');

  if (showPublicSite) {
    return (
      <>
        {statusToast && (
          <div
            role="status"
            className="fixed left-1/2 top-3 z-[70] -translate-x-1/2 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2 text-xs font-medium text-[#35642B] shadow"
          >
            {statusToast}
          </div>
        )}
        <PublicSite
          state={state}
          t={t}
          demoBarProps={{
            activePersona: state.activePersona,
            registrantName: state.registrant?.fullName,
            joinedMembers,
            language: state.language,
            fontPreset: state.fontPreset,
            isOnline,
            samuelCedarAuthority,
            onChangePersona: handlePersonaChange,
            onChangeLanguage: (language: Language) => setState((prev) => ({ ...prev, language })),
            onChangeFont: (fontPreset: FontPreset) => setState((prev) => ({ ...prev, fontPreset })),
            onSimulateSamuelAuthority: (status) =>
              setState((prev) => toggleRepAuthority(prev, 'org-cedar', 'samuel', status)),
            onSelectDemoClaimToken: (token) => {
              setDemoClaimToken(token);
              setWorkspaceMode('personal');
              setActiveWorkspaceKey('personal');
              setRouteStack((prev) =>
                prev[prev.length - 1] === 'claim-invite' ? prev : [...prev, 'claim-invite']
              );
            },
            onResetDemo: handleResetDemo,
            onResetCache: () => {
              void resetApplicationCachesAndReload();
            },
            t,
          }}
          onChangeLanguage={(language: Language) => setState((prev) => ({ ...prev, language }))}
          onSignIn={handlePublicSignIn}
          onRegister={handleRegister}
          onReplaceRegistrant={handleReplaceRegistrant}
          onSignInWithPassword={handleSignInWithPassword}
          onEnterInstitution={handleEnterInstitution}
          onAcceptInvitation={handleAcceptInvitation}
          claimForm={
            <>
            <ClaimCv
              state={state}
              lang={state.language}
              onRespond={(answer) => {
                const res = respondToClaim(state, answer.reference, answer);
                if (res.error) return res.error;
                if (res.personId) applyPersona(res.personId, res.nextState);
                else setState(res.nextState);
                return undefined;
              }}
            />
            <AcademicClaim state={state} lang={state.language} onClaimed={(next, personId) => applyPersona(personId, next)} />
            </>
          }
        />
      </>
    );
  }

  const needsPassportStart =
    state.activePersona === 'jeanne' && !!state.registrant && registrantStage(state) === 'no_passport';
  const onboardingPassport = state.passports.find((p) => p.ownerId === 'jeanne');
  /** The guided creation journey: the registrant (or seeded Jeanne) has no active passport yet. */
  const isCreatingPassport =
    state.activePersona === 'jeanne' && !needsPassportStart && onboardingPassport?.status !== 'active';
  const showOnboardingBanner =
    !isCreatingPassport &&
    onboarding &&
    state.activePersona === 'jeanne' &&
    workspaceMode === 'personal' &&
    (currentPersonalRoute === 'my-passport' || currentPersonalRoute === 'cv-import');

  return (
    <AppShell
      registrantName={state.registrant?.fullName}
      joinedMembers={joinedMembers}
      hasPassport={!needsPassportStart}
      maintenanceNotice={getOperatorOperations(state).maintenanceNotice}
      workspaceMode={workspaceMode}
      activeWorkspaceKey={activeWorkspaceKey}
      workspaceOptions={workspaceOptions}
      activeContext={activeContext}
      onSelectWorkspaceOption={handleSelectWorkspaceOption}
      authorizedWorkspaces={authorizedWorkspaces}
      activeOrgName={activeContext?.orgName ?? firstAuthOrg?.org.name}
      activeOrgScope={activeOrgScope}
      activePartnerName={
        activeContext?.workspaceType === 'recruitment'
          ? activeContext.orgName
          : firstAuthPartner?.name
      }
      activePartnerScope={activePartnerScope}
      workspaceNav={nav}
      activeNavId={activeNavId}
      onSelectNav={chooseNav}
      route={currentAppRoute}
      canGoBack={
        workspaceMode !== 'operator' &&
        (workspaceMode !== 'personal' || routeStack.length > 1)
      }
      onBack={goBack}
      onNavigate={navigate}
      activePersona={state.activePersona}
      activePerson={activePerson}
      language={state.language}
      fontPreset={state.fontPreset}
      isOnline={isOnline}
      samuelCedarAuthority={samuelCedarAuthority}
      demoExtra={(state.repNominations ?? []).filter((n) => n.status === 'pending').map((n) => (
        <span key={n.id} className="flex flex-wrap items-center gap-1.5 rounded border border-[#FEDF89] bg-[#FFFAEB] px-2 py-1" data-testid="sim-authority">
          <span>{state.language === 'fr' ? 'Contrôle d’autorité simulé' : 'Simulated authority check'}: {state.people[n.personId]?.fullName}</span>
          {([true, false] as const).map((approve) => (
            <button key={String(approve)} type="button" data-testid={approve ? 'sim-approve' : 'sim-decline'} className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs font-medium text-[#176480]" onClick={() => setState((prev) => simulateAuthorityCheck(prev, n.id, approve).nextState)}>
              {approve ? (state.language === 'fr' ? 'Approuver' : 'Approve') : state.language === 'fr' ? 'Refuser' : 'Decline'}
            </button>
          ))}
        </span>
      ))}
      pendingRequestCount={pendingRequestCount}
      orgPendingCount={orgPendingCount}
      partnerAlertCount={partnerAlertCount}
      onChangePersona={handlePersonaChange}
      onChangeLanguage={(language: Language) => setState((prev) => ({ ...prev, language }))}
      onChangeFont={(fontPreset: FontPreset) => setState((prev) => ({ ...prev, fontPreset }))}
      onSimulateSamuelAuthority={(status) =>
        setState((prev) => toggleRepAuthority(prev, 'org-cedar', 'samuel', status))
      }
      onSelectDemoClaimToken={(token) => {
        setDemoClaimToken(token);
        setWorkspaceMode('personal');
        setActiveWorkspaceKey('personal');
        setRouteStack((prev) =>
          prev[prev.length - 1] === 'claim-invite' ? prev : [...prev, 'claim-invite']
        );
      }}
      onResetDemo={handleResetDemo}
      onResetCache={() => {
        void resetApplicationCachesAndReload();
      }}
      t={t}
    >
      {statusToast && (
        <div
          role="status"
          className="mb-4 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2 text-xs font-medium text-[#35642B]"
        >
          {statusToast}
        </div>
      )}

      {showOnboardingBanner && (
        <OnboardingBanner
          lang={state.language}
          stage={onboardingPassport?.status === 'active' ? 'live' : 'draft'}
          onContinue={() => {
            setOnboarding(false);
            setOnboardingJustActivated(true);
            navigate('for-you');
          }}
        />
      )}

      {workspaceMode === 'operator' && canOperatePlatform(state, state.activePersona) && (
        <OperatorConsoleView
          key={state.activePersona}
          state={state}
          lang={state.language}
          onCommand={(command: OperatorCommand) => {
            const result = applyOperatorCommand(state, state.activePersona, command);
            if (result.error) return result.error;
            setState(result.nextState);
            return null;
          }}
        />
      )}

      {/* A named representative works from an organisation workspace: their scoped academic requests sit on top of it. */}
      {workspaceMode === 'organisation' && (!hubPage || hubPage === 'overview') && (
        <LightweightAcademicResponses state={state} lang={state.language} actor={state.activePersona} update={setState} notify={showToast} />
      )}
      {activeContext && hubPage === 'overview' && workspaceMode === 'academic' ? (
        <AcademicOverview
          key={activeWorkspaceKey}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          orgId={activeContext.orgId}
          update={setState}
          notify={showToast}
          onOpen={(page: AcademicPage, intent) => {
            if (page === 'overview') return;
            chooseNav(page);
            setAcademicIntent(intent);
          }}
        />
      ) : activeContext && hubPage === 'overview' && workspaceMode === 'procurement' ? (
        <BuyerOverview
          key={activeWorkspaceKey}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          orgId={activeContext.orgId}
          update={setState}
          notify={showToast}
          onOpen={openBuyer}
          onPage={(page) => chooseNav(page)}
        />
      ) : activeContext && hubPage === 'overview' && !hubOrgId ? (
        <>
          {workspaceMode === 'organisation' && (
            <div className="mb-4 empty:hidden">
              <CertificateReviewQueue state={state} lang={state.language} apply={(fn) => setState(fn)} />
            </div>
          )}
          <WorkspaceOverview
            key={activeWorkspaceKey}
            state={state}
            lang={state.language}
            actor={state.activePersona}
            context={activeContext}
            nav={nav}
            onSelectNav={selectNav}
          />
        </>
      ) : activeContext && hubPage && hubPage !== 'overview' ? (
        <>
        <OrganisationSettingsView
          key={`${activeWorkspaceKey}-${hubPage}`}
          part={hubPage}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          orgId={activeContext.orgId}
          onUpdateState={setState}
          onNotify={showToast}
          onChangeLanguage={(language) => setState((prev) => ({ ...prev, language }))}
          onChangeFont={(fontPreset) => setState((prev) => ({ ...prev, fontPreset }))}
        />
        {activeContext.workspaceType === 'academic' && hubPage === 'organization' && (
          <EmployerOrganisation key={`rep-${activeWorkspaceKey}-${state.activePersona}`} state={state} lang={state.language} actor={state.activePersona} orgId={activeContext.orgId} update={setState} notify={showToast} />
        )}
        {employerOrgId && hubPage === 'organization' && (
          <>
            <EmployerOrganisation key={`${activeWorkspaceKey}-${state.activePersona}`} state={state} lang={state.language} actor={state.activePersona} orgId={employerOrgId} update={setState} notify={showToast} />
            <button type="button" data-testid="earlier-partnerships" className="mt-3 min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]" onClick={() => { setHubPage(null); setOrgTab('partnerships'); }}>{state.language === 'fr' ? 'Partenariats' : 'Partnerships'}</button>
          </>
        )}
        </>
      ) : employerOrgId && !activeContext && hubPage === 'organization' ? (
        <EmployerOrganisation state={state} lang={state.language} actor={state.activePersona} orgId={employerOrgId} update={setState} notify={showToast} />
      ) : (
      <>
      {/* Certificate reviews explicitly shared with an organisation this person may review for */}
      {workspaceMode === 'organisation' && (
        <div className="mb-4 empty:hidden">
          <CertificateReviewQueue state={state} lang={state.language} apply={(fn) => setState(fn)} />
        </div>
      )}

      {legacyOpen && legacy && (
        <>
        <div className="mb-3 flex flex-wrap gap-2" data-testid="earlier-tabs">
          {([['assignments', 'Assignments', 'Missions'], ['onboarding', 'Onboarding drafts', 'Brouillons d’intégration'], ['invitations', 'Invitations', 'Invitations'], ['reports', 'Reports', 'Rapports'], ['partnerships', 'Partnerships', 'Partenariats']] as const).filter(([id]) => legacyIntake || (id !== 'onboarding' && id !== 'invitations')).map(([id, en, fr]) => (
            <button key={id} type="button" data-testid={`earlier-${id}`} aria-pressed={legacy.tab === id} onClick={() => setLegacy({ ...legacy, tab: id })} className={`min-h-[40px] rounded border px-3 text-xs font-semibold ${legacy.tab === id ? 'border-[#176480] bg-[#176480] text-white' : 'border-[#D9E0E3] bg-white text-[#176480]'}`}>{state.language === 'fr' ? fr : en}</button>
          ))}
          <button type="button" data-testid="earlier-back" onClick={() => setLegacy(null)} className="min-h-[40px] px-2 text-xs font-semibold text-[#176480]">{state.language === 'fr' ? 'Retour' : 'Back'}</button>
        </div>
        <PartnerWorkspaceView
          state={state}
          lang={state.language}
          t={t}
          activeTab={!legacyIntake && (legacy.tab === 'onboarding' || legacy.tab === 'invitations') ? 'assignments' : legacy.tab}
          onChangeTab={(tab) => setLegacy({ ...legacy, tab })}
          onUpdateState={setState}
          onNotify={showToast}
          onStageBatch={(
            partnerOrgId,
            title,
            consentConfirmed,
            basisNote,
            extractedRecords,
            initialDuplicateStatus
          ) => {
            if (state.activePersona === 'visitor' || !agencyCan(state, state.activePersona, partnerOrgId, 'passports.intake')) return 'partner.denied';
            const res = stageSyntheticPartnerBatch(
              state,
              partnerOrgId,
              state.activePersona,
              title,
              consentConfirmed,
              basisNote,
              extractedRecords,
              initialDuplicateStatus
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onUpdateDraftRecord={(draftId, tempId, patch) =>
            setState((prev) => (mayEditPartnerDraft(prev, prev.activePersona, draftId) ? updatePartnerDraftRecord(prev, draftId, tempId, patch) : prev))
          }
          onResolveDuplicate={(draftId, resolution) =>
            setState((prev) => (mayEditPartnerDraft(prev, prev.activePersona, draftId) ? resolvePartnerDuplicate(prev, draftId, resolution) : prev))
          }
          onSendInvitation={(draftId) => {
            if (!mayEditPartnerDraft(state, state.activePersona, draftId)) return 'partner.denied';
            const res = sendPartnerInvitation(state, draftId, state.activePersona);
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onDeleteDraft={(draftId) => setState((prev) => (mayEditPartnerDraft(prev, prev.activePersona, draftId) ? deletePartnerDraft(prev, draftId) : prev))}
          onAddShortlist={(partnerOrgId, passportId, assignmentLabel, note) => {
            const res = addToPartnerShortlist(
              state,
              partnerOrgId,
              state.activePersona,
              passportId,
              assignmentLabel,
              note
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onRemoveShortlist={(partnerOrgId, shortlistId) => {
            const res = removeFromPartnerShortlist(
              state,
              partnerOrgId,
              state.activePersona,
              shortlistId
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onSendPartnerEnquiry={(partnerOrgId, toPersonId, purpose, message) => {
            const res = sendPartnerEnquiry(
              state,
              partnerOrgId,
              state.activePersona,
              toPersonId,
              purpose,
              message
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onBackToPersonal={() => {
            setWorkspaceMode('personal');
            setActiveWorkspaceKey('personal');
          }}
        />
        </>
      )}

      {hubOrgId && !legacyOpen && !employerEarlier && (
        <BidderHub
          key={`${activeWorkspaceKey}-${state.activePersona}`}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          orgId={hubOrgId}
          page={hubPage === 'overview' ? 'overview' : bidderPage}
          onEarlier={(tab) => { setHubPage(null); setOrgTab(tab); }}
          visit={navVisit}
          onPage={(page) => selectNav(page === 'overview' ? 'page:overview' : page)}
          onLegacy={() => { setHubPage(null); setLegacy({ owner: `${activeWorkspaceKey}-${state.activePersona}`, tab: 'assignments' }); }}
          update={setState}
          notify={showToast}
        />
      )}

      {employerEarlier && (
        <button type="button" data-testid="earlier-back" className="mb-3 min-h-[40px] px-2 text-xs font-semibold text-[#176480]" onClick={() => selectNav('assignments')}>← {state.language === 'fr' ? 'Recrutement' : 'Recruitment'}</button>
      )}

      {workspaceMode === 'organisation' &&
        !bidderOrgId && (!employerOrgId || employerEarlier) &&
        activeContext?.workspaceType === 'organisation' && (
          <>
            {orgTab === 'evaluations' && (
              <InstitutionalEvaluationWorkspace
                state={state}
                lang={state.language}
                actor={state.activePersona}
                orgId={activeContext.orgId}
                workspaceType="organisation"
                onUpdateState={setState}
                onNotify={showToast}
              />
            )}
            {orgTab === 'bidprep' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-[#F2D3A8] bg-[#FDF4E7] px-4 py-3 text-xs text-[#8A4B00]">
                  <p className="font-semibold">
                    {state.language === 'fr'
                      ? 'Vue privée de préparation — jamais partagée avec l’acheteur ou le client.'
                      : 'Private preparation view — never shared with the buyer or client.'}
                  </p>
                </div>
                {orgAssignments.length > 0 ? (
                  <BidReadinessPanel
                    state={state}
                    lang={state.language}
                    actor={state.activePersona}
                    assignmentId={orgAssignments[0].id}
                    onUpdateState={setState}
                    onNotify={showToast}
                  />
                ) : (
                  <p className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
                    {state.language === 'fr'
                      ? 'Aucune mission de préparation. Créez une mission dans Évaluations RH pour utiliser la vue de préparation privée.'
                      : 'No preparation assignment yet. Create an assignment under HR evaluations to use private bid readiness.'}
                  </p>
                )}
              </div>
            )}
            {orgTab === 'reports' && (
              <InstitutionalReportsPanel
                state={state}
                lang={state.language}
                actor={state.activePersona}
                assignmentId=""
                orgId={activeContext.orgId}
                workspaceType="organisation"
                onUpdateState={setState}
                onNotify={showToast}
              />
            )}
            {orgTab === 'partnerships' && (
              <InstitutionalPartnershipsPanel
                state={state}
                lang={state.language}
                actor={state.activePersona}
                assignmentId=""
                orgId={activeContext.orgId}
                workspaceType="organisation"
                onUpdateState={setState}
                onNotify={showToast}
              />
            )}
            {orgTab === 'directory' && (
              <OrganisationDirectoryView
                state={state}
                lang={state.language}
                t={t}
                onSubmitOrgClaim={(orgId, evidenceNote) => {
                  if (state.activePersona === 'visitor') return;
                  const subId = state.activePersona;
                  setState((prev) => submitOrgClaim(prev, orgId, subId, evidenceNote));
                  showToast(t('org.claimSubmittedNotice'));
                }}
              />
            )}
            {!['evaluations', 'bidprep', 'reports', 'partnerships', 'directory'].includes(orgTab) && (
              <div className="rounded-lg border border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
                {state.language === 'fr'
                  ? 'Cette section est réservée aux représentants de l’organisation. Utilisez la navigation de l’espace pour les évaluations RH, la préparation privée, les rapports et les partenariats.'
                  : 'This section is reserved for organisation representatives. Use the workspace navigation for HR evaluations, private bid readiness, reports and partnerships.'}
              </div>
            )}
          </>
        )}

      {workspaceMode === 'organisation' && !activeContext && !employerOrgId && (
        <OrganisationWorkspaceView
          state={state}
          lang={state.language}
          t={t}
          activeTab={orgTab}
          onChangeTab={setOrgTab}
          onRespondVerification={(orgId, recordId, decision, note, allowReReview) => {
            if (state.activePersona === 'visitor') return 'error.orgUnauthorized';
            const res = orgRespondToSharedRecord(
              state,
              orgId,
              state.activePersona,
              recordId,
              decision,
              note,
              Boolean(allowReReview)
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onIssueOrgOffer={(params) => {
            if (state.activePersona === 'visitor') return 'error.orgUnauthorized';
            const res = issueOrgRecordOffer(state, {
              ...params,
              issuedByPersonId: state.activePersona,
            });
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onSubmitOrgClaim={(orgId, evidenceNote) => {
            if (state.activePersona === 'visitor') return;
            const subId = state.activePersona;
            setState((prev) => submitOrgClaim(prev, orgId, subId, evidenceNote));
            showToast(t('org.claimSubmittedNotice'));
          }}
        />
      )}

      {workspaceMode === 'procurement' && activeContext && buyerPage === 'register' && (
        <SubmittedRegister key={`${state.activePersona}-${navVisit}`} state={state} lang={state.language} actor={state.activePersona} orgId={activeContext.orgId} update={setState} notify={showToast} onOpen={openBuyer} />
      )}
      {workspaceMode === 'procurement' && activeContext && buyerPage === 'enquiries' && (
        <BuyerEnquiries key={state.activePersona} state={state} lang={state.language} actor={state.activePersona} orgId={activeContext.orgId} update={setState} notify={showToast} onOpen={openBuyer} onPage={(page) => chooseNav(page)} />
      )}
      {workspaceMode === 'procurement' && (buyerPage === 'assignment' || !activeContext) && (
        <ProcurementWorkspaceView
          key={`buyer-${navVisit}`}
          target={buyerTarget}
          state={state}
          lang={state.language}
          onUpdateState={setState}
          onNotify={showToast}
          step={procurementStep}
          onChangeStep={setProcurementStep}
        />
      )}


      {workspaceMode === 'academic' && activeContext?.workspaceType === 'academic' && (
        <AcademicWorkspace
          key={`${state.activePersona}-${navVisit}-${academicIntent ?? ''}`}
          page={academicTab}
          intent={academicIntent}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          orgId={activeContext.orgId}
          update={setState}
          notify={showToast}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'discover' && (
        <DiscoverView
          state={state}
          lang={state.language}
          t={t}
          onOpenPassport={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onStartCreatePassport={() => navigate('my-passport')}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'public-passport' && (
        <PublicPassportView
          state={state}
          passportId={selectedPassportId}
          lang={state.language}
          t={t}
          onBack={goBack}
          onSignInAsPersona={handlePersonaChange}
          onRequestAccess={(passportId, purpose) => {
            const res = requestAccess(state, state.activePersona, passportId, purpose);
            if (!res.errorKey) setState(res.nextState);
            return res.errorKey;
          }}
          onCancelAccess={(id) => {
            const me = state.activePersona;
            if (me !== 'visitor') setState((prev) => cancelAccessRequest(prev, me, id));
          }}
          onSendEnquiry={(toId, purpose, message) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => sendCollaborationEnquiry(prev, fromId, toId, purpose, message));
          }}
          onRequestRelationship={(toId, type, sharedContext) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => requestRelationship(prev, fromId, toId, type, sharedContext));
          }}
          onRespondRelationship={(relId, accept) =>
            setState((prev) => respondToRelationship(prev, relId, accept))
          }
          onEndorseOrRecommend={(kind, params) => {
            if (state.activePersona === 'visitor') return;
            const authorId = state.activePersona;
            setState((prev) => addEndorsementOrRecommendation(prev, kind, { ...params, authorId }));
          }}
        />
      )}

      {workspaceMode === 'personal' &&
        needsPassportStart &&
        (currentPersonalRoute === 'for-you' ||
          currentPersonalRoute === 'my-passport' ||
          currentPersonalRoute === 'cv-import') && (
          <WelcomeView
            lang={state.language}
            name={activePerson?.fullName ?? ''}
            onStart={handleStartPassport}
          />
        )}

      {workspaceMode === 'personal' && isCreatingPassport && currentPersonalRoute === 'for-you' && (
        <ResumeCreationCard
          lang={state.language}
          step={state.passportDraft?.currentStep ?? 'profile'}
          onResume={() => navigate('my-passport')}
        />
      )}

      {workspaceMode === 'personal' &&
        isCreatingPassport &&
        (currentPersonalRoute === 'my-passport' || currentPersonalRoute === 'cv-import') && (
          <PassportCreationView
            state={state}
            lang={state.language}
            t={t}
            apply={(fn) => setState(fn)}
            notify={showToast}
            onExit={() => navigate('for-you')}
            onClaim={() => navigate('claim-invite', true)}
            onActivated={(mode) => {
              setOnboarding(false);
              setOnboardingJustActivated(true);
              navigate('for-you');
              showToast(
                state.language === 'fr'
                  ? mode === 'public'
                    ? 'Passeport activé en public avec les informations choisies.'
                    : 'Passeport activé en privé.'
                  : mode === 'public'
                    ? 'Passport activated publicly with the information you chose.'
                    : 'Passport activated privately.'
              );
            }}
          />
        )}

      {workspaceMode === 'personal' && !needsPassportStart && currentPersonalRoute === 'for-you' && (
        <ForYouView
          state={state}
          lang={state.language}
          t={t}
          onOpenPassport={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onNavigate={(target) => navigate(target)}
          onOpenOpportunity={(id) => { setOpportunityId(id); navigate('opportunities'); }}
          isNewlyActivated={state.activePersona === 'jeanne' && onboardingJustActivated}
        />
      )}

      {workspaceMode === 'personal' && !needsPassportStart && currentPersonalRoute === 'opportunities' && (
        <PersonalOpportunities
          key={`${state.activePersona}-${navVisit}-${opportunityId ?? ''}`}
          state={state}
          lang={state.language}
          actor={state.activePersona}
          update={setState}
          notify={showToast}
          initialId={opportunityId}
        />
      )}

      {workspaceMode === 'personal' && !needsPassportStart && !isCreatingPassport && currentPersonalRoute === 'my-passport' && (
        <MyPassportView
          state={state}
          lang={state.language}
          t={t}
          onSelectPersona={handlePersonaChange}
          apply={(fn) => setState(fn)}
          onAddRecord={(input) => {
            if (state.activePersona === 'visitor') return;
            const ownerId = state.activePersona;
            setState((prev) => addWorkRecord(prev, ownerId, input, 'manual'));
          }}
          onEditRecord={(recordId, input) =>
            setState((prev) => editWorkRecord(prev, recordId, input).nextState)
          }
          onRemoveRecord={(recordId) => {
            const res =
              state.passportDraft?.ownerId === state.activePersona
                ? removeDraftWorkRecord(state, recordId)
                : removeWorkRecord(state, recordId);
            if (res.error) {
              showToast(
                state.language === 'fr'
                  ? 'Cet élément a une activité de vérification et ne peut pas être supprimé.'
                  : 'This record has verification activity and cannot be deleted.'
              );
              return;
            }
            setState(res.nextState);
          }}
          onToggleRecordVisibility={(recordId, visibility) =>
            setState((prev) => setRecordVisibility(prev, recordId, visibility))
          }
          onActivatePassport={(visibility) => {
            if (state.activePersona === 'visitor') return;
            const ownerId = state.activePersona;
            setState((prev) => setPassportVisibilityAndActivate(prev, ownerId, visibility, true));
          }}
          onInviteVerifier={(params) => {
            if (state.activePersona === 'visitor') return;
            const invitedById = state.activePersona;
            setState((prev) => inviteVerifier(prev, { ...params, invitedById }));
            showToast(t('term.verificationRequest'));
          }}
          onRespondOffer={(offerId, accept) => {
            if (state.activePersona === 'visitor') return;
            const pid = state.activePersona;
            setState((prev) => respondToOrgOffer(prev, offerId, pid, accept));
          }}
          onNavigateCvImport={() => navigate('cv-import')}
          onNavigatePartnerClaim={() => navigate('claim-invite', true)}
          onPreview={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onShare={() => navigate('settings')}
          qualifications={<AcademicPassport key={state.activePersona} state={state} lang={state.language} actor={state.activePersona} update={setState} notify={showToast} />}
        />
      )}

      {workspaceMode === 'personal' && !needsPassportStart && !isCreatingPassport && currentPersonalRoute === 'cv-import' && (
        <CvImportView
          lang={state.language}
          organisations={state.organisations}
          t={t}
          onSaveDraftRecords={(records, headline) => {
            const ownerId =
              state.activePersona === 'visitor' ? 'jeanne' : state.activePersona;
            setState((prev) => {
              let next =
                prev.activePersona === 'visitor'
                  ? { ...prev, activePersona: 'jeanne' as const }
                  : prev;
              for (const rec of records) {
                next = addWorkRecord(next, ownerId, rec, 'cv_import', false);
              }
              if (headline && onboarding && ownerId === 'jeanne') {
                next = setPersonHeadline(next, ownerId, headline);
              }
              return next;
            });
            // Import leads straight to the draft passport review. Everything saved is private.
            navigate('my-passport');
            showToast(
              state.language === 'fr'
                ? `${records.length} brouillon(s) privé(s) enregistré(s). Relisez votre passeport brouillon.`
                : `${records.length} private draft record(s) saved. Review your draft passport.`
            );
          }}
          onBackToPassport={() => navigate('my-passport')}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'claim-invite' && (
        <ClaimPartnerInviteView
          state={state}
          lang={state.language}
          prefillToken={demoClaimToken}
          t={t}
          onSelectPersona={handlePersonaChange}
          onCompleteClaim={(token, reviewedRecords, visibility) => {
            const res = completePartnerCandidateClaim(
              state,
              token,
              state.activePersona,
              reviewedRecords,
              visibility
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onOpenMyPassport={() => navigate('my-passport')}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'requests' && state.activePersona !== 'visitor' && (
        <RequestsHub key={state.activePersona} state={state} lang={state.language} apply={(fn) => setState(fn)} onClaimInvitation={() => navigate('claim-invite', true)}>
          {(tab, shows) => (
            <>
              {tab === 'received' && shows('qualification_confirmation') && (
                <LightweightAcademicResponses state={state} lang={state.language} actor={state.activePersona} update={setState} notify={showToast} />
              )}
            <RequestsView
              state={state}
              lang={state.language}
              t={t}
              apply={(fn) => setState(fn)}
              onRespondInvitation={(invitationId, decision, note, selection) => {
                const res = respondToVerificationInvitation(state, invitationId, state.activePersona, decision, note, selection);
                if (!res.errorKey) setState(res.nextState);
                return res.errorKey;
              }}
              onExpireOrRevokeAttestation={(attestationId, action, reason) =>
                setState((prev) => expireOrRevokeAttestation(prev, attestationId, action, reason))
              }
              onRespondEnquiry={(enquiryId, status) =>
                setState((prev) => respondToEnquiry(prev, prev.activePersona, enquiryId, status))
              }
              onRespondEvidenceRequest={(requestId, decision, responseText) => {
                const res = respondToEvidenceRequest(
                  state,
                  state.activePersona,
                  requestId,
                  decision,
                  responseText
                );
                if (!res.error) setState(res.nextState);
              }}
              onRespondCandidateShare={(shareId, decision, selection) => {
                const res = respondToTeamShare(state, state.activePersona, shareId, decision, selection);
                if (!res.error) setState(res.nextState);
              }}
                  visible={{
                    certificates: tab === 'received' && shows('qualification_confirmation'),
                    incoming: tab === 'received' && shows('work_verification'),
                    outgoing: tab === 'sent' && shows('work_verification'),
                    enquiries: tab !== 'history' && shows('enquiry', 'participation') ? tab : false,
                    evidence: tab === 'received' && shows('candidate_evidence'),
                  }}
                />
              {tab === 'received' && shows('representation', 'opportunity', 'presentation') && (
                <RecruitmentAgencies state={state} lang={state.language} update={setState} notify={showToast} />
              )}
              {tab === 'received' && shows('institution_record', 'correction') && (
                <AcademicPassport key={state.activePersona} part="requests" state={state} lang={state.language} actor={state.activePersona} update={setState} notify={showToast} />
              )}
            </>
          )}
        </RequestsHub>
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'profile' && state.activePersona !== 'visitor' && (
        <ProfileView key={`${state.activePersona}-${state.language}`} state={state} lang={state.language} t={t} update={setState} notify={showToast} onOpenSettings={() => navigate('settings')} />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'connections' && (
        <ConnectionsView
          state={state}
          lang={state.language}
          t={t}
          onOpenPassport={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onRespondRelationship={(relId, accept) =>
            setState((prev) => respondToRelationship(prev, relId, accept))
          }
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'settings' && (
        <SettingsView
          state={state}
          update={setState}
          notify={showToast}
          onOpenPassport={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onOpenMyPassport={() => navigate('my-passport')}
          sharing={state.activePersona !== 'visitor' && (
        <SharePrivacyView
          state={state}
          lang={state.language}
          t={t}
          onCreateShareGrant={(label, recordIds, includeRecs, expiresAt, includeContribution, credentialIds) => {
            if (state.activePersona === 'visitor') return;
            const ownerId = state.activePersona;
            setState(
              (prev) =>
                createShareGrant(prev, ownerId, label, recordIds, includeRecs, expiresAt, includeContribution, credentialIds).nextState
            );
          }}
          onRevokeShareGrant={(grantId) =>
            setState((prev) => revokeShareGrant(prev, grantId))
          }
        />
          )}
          language={state.language}
          offlineCachingEnabled={state.offlineCachingEnabled}
          isOnline={isOnline}
          onChangeLanguage={(language) => setState((prev) => ({ ...prev, language }))}
          onToggleOfflineCaching={(offlineCachingEnabled) =>
            setState((prev) => ({ ...prev, offlineCachingEnabled }))
          }
          t={t}
        />
      )}
      </>
      )}
    </AppShell>
  );
}

type PersonalRouteStack = PersonalRoute[];
