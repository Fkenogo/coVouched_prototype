import { useEffect, useMemo, useState } from 'react';
import {
  DemoState,
  FontPreset,
  Language,
  PersonaId,
  addEndorsementOrRecommendation,
  addWorkRecord,
  claimPartnerDraftByToken,
  createShareGrant,
  deletePartnerDraft,
  editWorkRecord,
  expireOrRevokeAttestation,
  inviteVerifier,
  issueOrgRecordOffer,
  orgConfirmSharedRecord,
  requestRelationship,
  respondToEnquiry,
  respondToOrgOffer,
  respondToRelationship,
  respondToVerificationInvitation,
  revokeShareGrant,
  sendCollaborationEnquiry,
  setPassportVisibilityAndActivate,
  setRecordVisibility,
  stageSyntheticPartnerBatch,
  submitOrgClaim,
  toggleRepAuthority,
  updatePersonalisationSettings,
  resolvePartnerDuplicate,
  sendPartnerInvitation,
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
import { AppRoute, AppShell } from './components/AppShell';
import { DiscoverView } from './views/DiscoverView';
import { PublicPassportView } from './views/PublicPassportView';
import { MyPassportView } from './views/MyPassportView';
import { CvImportView } from './views/CvImportView';
import { ForYouView } from './views/ForYouView';
import { RequestsView } from './views/RequestsView';
import { ConnectionsView } from './views/ConnectionsView';
import { SharePrivacyView } from './views/SharePrivacyView';
import { OrganisationWorkspaceView } from './views/OrganisationWorkspaceView';
import { PartnerWorkspaceView } from './views/PartnerWorkspaceView';
import { SettingsView } from './views/SettingsView';

export default function App() {
  const [state, setState] = useState<DemoState>(() => ({
    ...loadDemoState(),
    offlineCachingEnabled: loadOfflineCachePref(),
  }));
  const [routeStack, setRouteStack] = useState<AppRoute[]>(['discover']);
  const [selectedPassportId, setSelectedPassportId] = useState<string>('pp-aline');
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const currentRoute = routeStack[routeStack.length - 1];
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
    setRouteStack((prev) => (prev[prev.length - 1] === next ? prev : [...prev, next]));
  };

  const goBack = () => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handlePersonaChange = (persona: PersonaId) => {
    setState((prev) => ({ ...prev, activePersona: persona }));
    if (persona === 'samuel' && currentRoute === 'discover') {
      navigate('org-workspace');
    } else if (persona === 'daniel' && currentRoute === 'discover') {
      navigate('partner-workspace');
    } else if (persona === 'mariam' && currentRoute === 'discover') {
      navigate('requests');
    } else if (persona === 'visitor' && currentRoute !== 'discover' && currentRoute !== 'public-passport') {
      setRouteStack(['discover']);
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
    setRouteStack(['discover']);
    showToast(t('app.resetDemoDone'));
  };

  const pendingRequestCount = useMemo(() => {
    if (state.activePersona === 'visitor') return 0;
    const invCount = state.invitations.filter(
      (i) => i.intendedVerifierId === state.activePersona && i.status === 'pending'
    ).length;
    const enqCount = state.enquiries.filter(
      (e) => e.toPersonId === state.activePersona && e.status === 'pending'
    ).length;
    return invCount + enqCount;
  }, [state.activePersona, state.invitations, state.enquiries]);

  const activePerson =
    state.activePersona === 'visitor' ? undefined : state.people[state.activePersona];

  return (
    <AppShell
      route={currentRoute}
      canGoBack={routeStack.length > 1}
      onBack={goBack}
      onNavigate={navigate}
      activePersona={state.activePersona}
      activePerson={activePerson}
      language={state.language}
      fontPreset={state.fontPreset}
      isOnline={isOnline}
      pendingRequestCount={pendingRequestCount}
      onChangePersona={handlePersonaChange}
      onChangeLanguage={(language: Language) => setState((prev) => ({ ...prev, language }))}
      onChangeFont={(fontPreset: FontPreset) => setState((prev) => ({ ...prev, fontPreset }))}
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

      {currentRoute === 'discover' && (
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

      {currentRoute === 'public-passport' && (
        <PublicPassportView
          state={state}
          passportId={selectedPassportId}
          lang={state.language}
          t={t}
          onBack={goBack}
          onSignInAsPersona={(id) => setState((prev) => ({ ...prev, activePersona: id }))}
          onSendEnquiry={(toId, purpose, message) => {
            if (state.activePersona === 'visitor') return;
            const fromId = state.activePersona;
            setState((prev) => sendCollaborationEnquiry(prev, fromId, toId, purpose, message));
          }}
        />
      )}

      {currentRoute === 'for-you' && (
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

      {currentRoute === 'my-passport' && (
        <MyPassportView
          state={state}
          lang={state.language}
          t={t}
          onSelectPersona={(id) => setState((prev) => ({ ...prev, activePersona: id }))}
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
          onNavigatePartnerClaim={() => navigate('partner-workspace')}
        />
      )}

      {currentRoute === 'cv-import' && (
        <CvImportView
          lang={state.language}
          organisations={state.organisations}
          t={t}
          onSaveDraftRecords={(records) => {
            const ownerId =
              state.activePersona === 'visitor' ? 'jeanne' : state.activePersona;
            setState((prev) => {
              let next = prev.activePersona === 'visitor'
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

      {currentRoute === 'requests' && (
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
        />
      )}

      {currentRoute === 'connections' && (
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

      {currentRoute === 'share' && (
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

      {currentRoute === 'org-workspace' && (
        <OrganisationWorkspaceView
          state={state}
          lang={state.language}
          t={t}
          onConfirmOrgRecord={(orgId, recordId) => {
            if (state.activePersona === 'visitor') return;
            const repId = state.activePersona;
            setState((prev) => orgConfirmSharedRecord(prev, orgId, repId, recordId).nextState);
          }}
          onToggleRepAuthority={(orgId, repId, status) =>
            setState((prev) => toggleRepAuthority(prev, orgId, repId, status))
          }
          onSubmitOrgClaim={(orgId, note) => {
            if (state.activePersona === 'visitor') return;
            const subId = state.activePersona;
            setState((prev) => submitOrgClaim(prev, orgId, subId, note));
          }}
          onIssueOrgOffer={(params) => {
            if (state.activePersona === 'visitor') return;
            const issuedByPersonId = state.activePersona;
            setState((prev) =>
              issueOrgRecordOffer(prev, { ...params, issuedByPersonId }).nextState
            );
          }}
        />
      )}

      {currentRoute === 'partner-workspace' && (
        <PartnerWorkspaceView
          state={state}
          lang={state.language}
          t={t}
          onStageBatch={(title, consentConfirmed, basisNote) => {
            if (state.activePersona === 'visitor') return 'partner.denied';
            const res = stageSyntheticPartnerBatch(
              state,
              'org-northfield',
              state.activePersona,
              title,
              consentConfirmed,
              basisNote
            );
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onResolveDuplicate={(draftId, resolution) =>
            setState((prev) => resolvePartnerDuplicate(prev, draftId, resolution))
          }
          onSendInvitation={(draftId) => {
            const res = sendPartnerInvitation(state, draftId);
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
          onDeleteDraft={(draftId) => setState((prev) => deletePartnerDraft(prev, draftId))}
          onClaimToken={(token, visibility) => {
            const res = claimPartnerDraftByToken(state, token, state.activePersona, visibility);
            if (res.errorKey) return res.errorKey;
            setState(res.nextState);
            return null;
          }}
        />
      )}

      {currentRoute === 'settings' && (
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
