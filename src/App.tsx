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
  getAuthorizedWorkspaces,
  inviteVerifier,
  issueOrgRecordOffer,
  orgRespondToSharedRecord,
  projectOrganisationWorkspace,
  projectPartnerWorkspace,
  removeFromPartnerShortlist,
  requestRelationship,
  resolvePartnerDuplicate,
  respondToCandidateShare,
  respondToEnquiry,
  respondToEvidenceRequest,
  respondToOrgOffer,
  respondToRelationship,
  respondToVerificationInvitation,
  revokeShareGrant,
  sendCollaborationEnquiry,
  sendPartnerEnquiry,
  sendPartnerInvitation,
  setPassportVisibilityAndActivate,
  setRecordVisibility,
  stageSyntheticPartnerBatch,
  submitOrgClaim,
  toggleRepAuthority,
  updatePartnerDraftRecord,
  updatePersonalisationSettings,
} from './domain';
import { createTranslator } from './i18n/dictionary';
import {
  loadDemoState,
  loadOfflineCachePref,
  resetDemoStorageOnly,
  saveDemoState,
  saveOfflineCachePref,
} from './services/persistence';
import {
  resetApplicationCachesAndReload,
  syncOfflineCachingMode,
  useOnlineStatus,
} from './services/pwaManager';
import { AppRoute, AppShell, OrgTab, PartnerTab, PersonalRoute } from './components/AppShell';
import { DiscoverView } from './views/DiscoverView';
import { PublicPassportView } from './views/PublicPassportView';
import { MyPassportView } from './views/MyPassportView';
import { CvImportView } from './views/CvImportView';
import { ClaimPartnerInviteView } from './views/ClaimPartnerInviteView';
import { ForYouView } from './views/ForYouView';
import { RequestsView } from './views/RequestsView';
import { ConnectionsView } from './views/ConnectionsView';
import { SharePrivacyView } from './views/SharePrivacyView';
import { OrganisationDirectoryView } from './views/OrganisationDirectoryView';
import { OrganisationWorkspaceView } from './views/OrganisationWorkspaceView';
import { PartnerWorkspaceView } from './views/PartnerWorkspaceView';
import { OperatorConsoleView } from './views/OperatorConsoleView';
import { ProcurementWorkspaceView } from './views/ProcurementWorkspaceView';
import { BidderWorkspaceView } from './views/BidderWorkspaceView';
import { SettingsView } from './views/SettingsView';

export default function App() {
  const [state, setState] = useState<DemoState>(() => ({
    ...loadDemoState(),
    offlineCachingEnabled: loadOfflineCachePref(),
  }));
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() => canOperatePlatform(state, state.activePersona) ? 'operator' : 'personal');
  const [routeStack, setRouteStack] = useState<PersonalRoute[]>(['discover']);
  const [orgTab, setOrgTab] = useState<OrgTab>('overview');
  const [partnerTab, setPartnerTab] = useState<PartnerTab>('overview');
  const [selectedPassportId, setSelectedPassportId] = useState<string>('pp-aline');
  const [demoClaimToken, setDemoClaimToken] = useState<string | undefined>(undefined);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const currentPersonalRoute = routeStack[routeStack.length - 1];
  const currentAppRoute: AppRoute =
    workspaceMode === 'operator' ? 'operator-workspace' :
    workspaceMode === 'organisation'
      ? 'org-workspace'
      : workspaceMode === 'partner'
        ? 'partner-workspace'
        : currentPersonalRoute;

  const t = useMemo(() => createTranslator(state.language), [state.language]);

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

  const navigate = (next: AppRoute) => {
    if (isOperatorPersona(state.activePersona) && next !== 'operator-workspace') return;
    if (next === 'operator-workspace') {
      if (canOperatePlatform(state, state.activePersona)) setWorkspaceMode('operator');
      return;
    }
    if (next === 'org-workspace') {
      setWorkspaceMode('organisation');
      return;
    }
    if (next === 'partner-workspace') {
      setWorkspaceMode('partner');
      return;
    }
    setWorkspaceMode('personal');
    setRouteStack((prev) => (prev[prev.length - 1] === next ? prev : [...prev, next]));
  };

  const goBack = () => {
    if (workspaceMode === 'operator') return;
    if (workspaceMode !== 'personal') {
      setWorkspaceMode('personal');
      return;
    }
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handlePersonaChange = (persona: PersonaId) => {
    setStatusToast(null);
    if (!isPlatformAccountActive(state, persona)) {
      showToast(state.language === 'fr' ? 'Compte suspendu.' : 'Account suspended.');
      return;
    }
    setState((prev) => ({ ...prev, activePersona: persona }));
    if (isOperatorPersona(persona)) {
      setWorkspaceMode('operator');
      return;
    }
    if (workspaceMode === 'operator') {
      setWorkspaceMode('personal');
      setRouteStack(['discover']);
    }
    if (persona === 'samuel' && workspaceMode === 'personal' && currentPersonalRoute === 'discover') {
      setWorkspaceMode('organisation');
      setOrgTab('overview');
    } else if (persona === 'buyer' || persona === 'buyer-evaluator' || persona === 'buyer-approver') {
      setWorkspaceMode('procurement');
    } else if (persona === 'bidder') {
      setWorkspaceMode('partner');
    } else if (persona === 'daniel' && workspaceMode === 'personal' && currentPersonalRoute === 'discover') {
      setWorkspaceMode('partner');
      setPartnerTab('overview');
    } else if (persona === 'mariam' && workspaceMode === 'personal' && currentPersonalRoute === 'discover') {
      navigate('requests');
    } else if (persona === 'visitor') {
      if (workspaceMode !== 'personal' || (currentPersonalRoute !== 'discover' && currentPersonalRoute !== 'public-passport' && currentPersonalRoute !== 'org-directory' && currentPersonalRoute !== 'claim-invite')) {
        setWorkspaceMode('personal');
        setRouteStack(['discover']);
      }
    }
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
    setRouteStack(['discover']);
    setOrgTab('overview');
    setPartnerTab('overview');
    setDemoClaimToken(undefined);
    showToast(t('app.resetDemoDone'));
  };

  const authorizedWorkspaces = useMemo(
    () => getAuthorizedWorkspaces(state, state.activePersona),
    [state]
  );

  const pendingRequestCount = useMemo(() => {
    if (state.activePersona === 'visitor') return 0;
    const invCount = state.invitations.filter(
      (i) => i.intendedVerifierId === state.activePersona && i.status === 'pending'
    ).length;
    const enqCount = state.enquiries.filter(
      (e) => e.toPersonId === state.activePersona && e.status === 'pending'
    ).length;
    const evReqCount = (state.evaluation?.evidenceRequests ?? []).filter(
      (r) => r.targetPersonId === state.activePersona && r.status === 'pending'
    ).length;
    const shareCount = (state.evaluation?.candidateShares ?? []).filter(
      (s) => s.personId === state.activePersona && s.status === 'requested'
    ).length;
    return invCount + enqCount + evReqCount + shareCount;
  }, [state.activePersona, state.invitations, state.enquiries]);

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

  return (
    <AppShell
      maintenanceNotice={getOperatorOperations(state).maintenanceNotice}
      workspaceMode={workspaceMode}
      onSwitchWorkspace={(mode) => {
        if (isOperatorPersona(state.activePersona) && mode !== 'operator') return;
        if (mode === 'operator' && !canOperatePlatform(state, state.activePersona)) return;
        setWorkspaceMode(mode);
        if (mode === 'organisation') setOrgTab('overview');
        if (mode === 'partner') setPartnerTab('overview');
      }}
      authorizedWorkspaces={authorizedWorkspaces}
      activeOrgName={firstAuthOrg?.org.name}
      activeOrgScope={activeOrgScope}
      activePartnerName={firstAuthPartner?.name}
      activePartnerScope={activePartnerScope}
      orgTab={orgTab}
      onChangeOrgTab={setOrgTab}
      partnerTab={partnerTab}
      onChangePartnerTab={setPartnerTab}
      route={currentAppRoute}
      canGoBack={workspaceMode !== 'operator' && (workspaceMode !== 'personal' || routeStack.length > 1)}
      onBack={goBack}
      onNavigate={navigate}
      activePersona={state.activePersona}
      activePerson={activePerson}
      language={state.language}
      fontPreset={state.fontPreset}
      isOnline={isOnline}
      samuelCedarAuthority={samuelCedarAuthority}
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

      {workspaceMode === 'operator' && canOperatePlatform(state, state.activePersona) && (
        <OperatorConsoleView key={state.activePersona} state={state} lang={state.language} onCommand={(command: OperatorCommand) => {
          const result = applyOperatorCommand(state, state.activePersona, command);
          if (result.error) return result.error;
          setState(result.nextState);
          return null;
        }} />
      )}

      {workspaceMode === 'organisation' && (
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

      {workspaceMode === 'procurement' && (
        <ProcurementWorkspaceView
          state={state}
          lang={state.language}
          onUpdateState={setState}
          onNotify={showToast}
        />
      )}

      {workspaceMode === 'partner' && state.activePersona === 'bidder' && (
        <BidderWorkspaceView
          state={state}
          lang={state.language}
          onUpdateState={setState}
          onNotify={showToast}
        />
      )}

      {workspaceMode === 'partner' && state.activePersona !== 'bidder' && (
        <PartnerWorkspaceView
          state={state}
          lang={state.language}
          t={t}
          activeTab={partnerTab}
          onChangeTab={setPartnerTab}
          onStageBatch={(
            partnerOrgId,
            title,
            consentConfirmed,
            basisNote,
            extractedRecords,
            initialDuplicateStatus
          ) => {
            if (state.activePersona === 'visitor') return 'partner.denied';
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
            setState((prev) => updatePartnerDraftRecord(prev, draftId, tempId, patch))
          }
          onResolveDuplicate={(draftId, resolution) =>
            setState((prev) => resolvePartnerDuplicate(prev, draftId, resolution))
          }
          onSendInvitation={(draftId) => {
            const res = sendPartnerInvitation(state, draftId, state.activePersona);
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onDeleteDraft={(draftId) => setState((prev) => deletePartnerDraft(prev, draftId))}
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
          onBackToPersonal={() => setWorkspaceMode('personal')}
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
          onSendEnquiry={(toId, purpose, message) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => sendCollaborationEnquiry(prev, fromId, toId, purpose, message));
          }}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'for-you' && (
        <ForYouView
          state={state}
          lang={state.language}
          t={t}
          onOpenPassport={(passportId) => {
            setSelectedPassportId(passportId);
            navigate('public-passport');
          }}
          onTogglePersonalisation={(enabled, availability) => {
            if (state.activePersona === 'visitor') return;
            const id = state.activePersona;
            setState((prev) => updatePersonalisationSettings(prev, id, enabled, availability));
          }}
          onSendEnquiry={(toId, purpose, message) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => sendCollaborationEnquiry(prev, fromId, toId, purpose, message));
          }}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'my-passport' && (
        <MyPassportView
          state={state}
          lang={state.language}
          t={t}
          onSelectPersona={handlePersonaChange}
          onAddRecord={(input) => {
            if (state.activePersona === 'visitor') return;
            const ownerId = state.activePersona;
            setState((prev) => addWorkRecord(prev, ownerId, input, 'manual'));
          }}
          onEditRecord={(recordId, input) =>
            setState((prev) => editWorkRecord(prev, recordId, input).nextState)
          }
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
          onNavigatePartnerClaim={() => navigate('claim-invite')}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'cv-import' && (
        <CvImportView
          lang={state.language}
          organisations={state.organisations}
          t={t}
          onSaveDraftRecords={(records) => {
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
              return next;
            });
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

      {workspaceMode === 'personal' && currentPersonalRoute === 'requests' && (
        <RequestsView
          state={state}
          lang={state.language}
          t={t}
          onRespondInvitation={(invitationId, decision, note) => {
            setState((prev) => {
              const res = respondToVerificationInvitation(
                prev,
                invitationId,
                prev.activePersona,
                decision,
                note
              );
              return res.nextState;
            });
          }}
          onExpireOrRevokeAttestation={(attestationId, action, reason) =>
            setState((prev) => expireOrRevokeAttestation(prev, attestationId, action, reason))
          }
          onRespondEnquiry={(enquiryId, status) =>
            setState((prev) => respondToEnquiry(prev, enquiryId, status))
          }
          onRespondEvidenceRequest={(requestId, decision, responseText) => {
            const res = respondToEvidenceRequest(state, state.activePersona, requestId, decision, responseText);
            if (!res.error) setState(res.nextState);
          }}
          onRespondCandidateShare={(shareId, decision) => {
            const res = respondToCandidateShare(state, state.activePersona, shareId, decision);
            if (!res.error) setState(res.nextState);
          }}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'connections' && (
        <ConnectionsView
          state={state}
          lang={state.language}
          t={t}
          onRequestRelationship={(toId, type, sharedContext) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => requestRelationship(prev, fromId, toId, type, sharedContext));
          }}
          onRespondRelationship={(relId, accept) =>
            setState((prev) => respondToRelationship(prev, relId, accept))
          }
          onAddEndorsementOrRecommendation={(kind, params) => {
            if (state.activePersona === 'visitor') return;
            const authorId = state.activePersona;
            setState((prev) =>
              addEndorsementOrRecommendation(prev, kind, { ...params, authorId })
            );
          }}
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'share' && (
        <SharePrivacyView
          state={state}
          lang={state.language}
          t={t}
          onCreateShareGrant={(label, recordIds, includeRecs, expiresAt) => {
            if (state.activePersona === 'visitor') return;
            const ownerId = state.activePersona;
            setState((prev) =>
              createShareGrant(prev, ownerId, label, recordIds, includeRecs, expiresAt).nextState
            );
          }}
          onRevokeShareGrant={(grantId) =>
            setState((prev) => revokeShareGrant(prev, grantId))
          }
        />
      )}

      {workspaceMode === 'personal' && currentPersonalRoute === 'org-directory' && (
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

      {workspaceMode === 'personal' && currentPersonalRoute === 'settings' && (
        <SettingsView
          language={state.language}
          fontPreset={state.fontPreset}
          offlineCachingEnabled={state.offlineCachingEnabled}
          isOnline={isOnline}
          onChangeLanguage={(language) => setState((prev) => ({ ...prev, language }))}
          onChangeFont={(fontPreset) => setState((prev) => ({ ...prev, fontPreset }))}
          onToggleOfflineCaching={(offlineCachingEnabled) =>
            setState((prev) => ({ ...prev, offlineCachingEnabled }))
          }
          onResetDemo={handleResetDemo}
          onResetCache={() => {
            void resetApplicationCachesAndReload();
          }}
          t={t}
        />
      )}
    </AppShell>
  );
}
