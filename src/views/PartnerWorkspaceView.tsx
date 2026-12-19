import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  FolderKanban,
  Info,
  Layers,
  Lock,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  DemoState,
  EngagementType,
  Language,
  PartnerDraftItem,
  projectPartnerWorkspace,
} from '../domain';
import { PartnerTab } from '../components/AppShell';
import { formatFullDate, formatMonthYear } from '../i18n/dictionary';

interface PartnerWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  activeTab: PartnerTab;
  onChangeTab: (tab: PartnerTab) => void;
  onStageBatch: (
    partnerOrgId: string,
    title: string,
    consentConfirmed: boolean,
    basisNote: string,
    extractedRecords: PartnerDraftItem['extractedRecords'],
    initialDuplicateStatus: PartnerDraftItem['duplicateStatus']
  ) => string | null;
  onUpdateDraftRecord: (
    draftId: string,
    tempId: string,
    patch: Partial<PartnerDraftItem['extractedRecords'][number]>
  ) => void;
  onResolveDuplicate: (draftId: string, resolution: 'resolved_merged' | 'resolved_separate') => void;
  onSendInvitation: (draftId: string) => string | null;
  onDeleteDraft: (draftId: string) => void;
  onBackToPersonal: () => void;
}

const SYNTHETIC_COHORTS: Record<
  'burundi' | 'uganda',
  {
    defaultTitle: string;
    extracted: PartnerDraftItem['extractedRecords'][number];
  }
> = {
  burundi: {
    defaultTitle: 'Q1 Burundi Community Health Cohort (Synthetic)',
    extracted: {
      tempId: 'tmp-wizard-burundi',
      engagementType: 'contract',
      organisationName: 'Programme Santé Gitega',
      roleTitle: 'Superviseure de campagne vaccinale',
      startDate: '2025-09',
      endDate: '2026-06',
      isOngoing: false,
      location: 'Gitega',
      description: 'Coordination logistique de 8 équipes mobiles de vaccination et suivi terrain.',
      skills: ['Community Training', 'Field Data Collection'],
      uncertainFields: ['endDate'],
    },
  },
  uganda: {
    defaultTitle: 'Kampala Regional Programme Support Cohort (Synthetic)',
    extracted: {
      tempId: 'tmp-wizard-uganda',
      engagementType: 'consultancy',
      organisationName: 'Nile Civic Logistics Unit',
      roleTitle: 'Field Operations Support Coordinator',
      startDate: '2025-03',
      endDate: '2025-11',
      isOngoing: false,
      location: 'Kampala',
      description: 'Supported regional supply coordination and community clinic reporting templates.',
      skills: ['Field Operations', 'Procurement Design'],
      uncertainFields: ['organisationName'],
    },
  },
};

export const PartnerWorkspaceView: React.FC<PartnerWorkspaceViewProps> = ({
  state,
  lang,
  t,
  activeTab,
  onChangeTab,
  onStageBatch,
  onUpdateDraftRecord,
  onResolveDuplicate,
  onSendInvitation,
  onDeleteDraft,
  onBackToPersonal,
}) => {
  const partnerOrgs = state.organisations.filter((o) => o.isPartnerWorkspace);
  const authorizedPartner = partnerOrgs.find(
    (o) => projectPartnerWorkspace(state, o.id, state.activePersona).authorized
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    authorizedPartner?.id ?? partnerOrgs[0]?.id ?? 'org-northfield'
  );

  // Multi-step batch staging wizard state (5 steps)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [batchTitle, setBatchTitle] = useState(SYNTHETIC_COHORTS.burundi.defaultTitle);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentBasis, setConsentBasis] = useState(
    'Simulated candidate notice & processing authority recorded'
  );
  const [sourceCohort, setSourceCohort] = useState<'burundi' | 'uganda'>('burundi');
  const [simulatedReadError, setSimulatedReadError] = useState(false);
  const [wizardRecord, setWizardRecord] = useState<PartnerDraftItem['extractedRecords'][number]>({
    ...SYNTHETIC_COHORTS.burundi.extracted,
  });
  const [wizardDuplicateFlag, setWizardDuplicateFlag] = useState<
    'unresolved_duplicate' | 'none'
  >('unresolved_duplicate');
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  // Draft review, invitation & retention state
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>('draft-jeanne-primary');
  const [draftEditNotice, setDraftEditNotice] = useState<string | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [retentionFeedback, setRetentionFeedback] = useState<string | null>(null);

  const selectedPartner =
    partnerOrgs.find((o) => o.id === selectedPartnerId) ?? partnerOrgs[0];
  const partnerProjection = projectPartnerWorkspace(
    state,
    selectedPartner.id,
    state.activePersona
  );

  const dupStatusLabel = (status: PartnerDraftItem['duplicateStatus']) =>
    t(`partner.dupStatus.${status}`);
  const inviteStatusLabel = (status: PartnerDraftItem['invitationStatus']) =>
    t(`partner.inviteStatus.${status}`);

  const inviteBadgeClasses = (status: PartnerDraftItem['invitationStatus']) => {
    switch (status) {
      case 'claimed':
        return 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]';
      case 'sent':
        return 'border-[#B9DCEB] bg-[#EEF6FA] text-[#176480]';
      case 'declined':
        return 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]';
      case 'expired':
        return 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]';
      default:
        return 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]';
    }
  };

  // Access denied / isolation state without leaking any drafts or batches
  if (!partnerProjection.authorized) {
    return (
      <div className="space-y-4">
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
          <label className="block text-xs">
            <span className="font-medium text-[#52616B]">
              {t('org.isolationTestLabel')} — {t('partner.selectOrg')}
            </span>
            <select
              value={selectedPartner.id}
              onChange={(e) => setSelectedPartnerId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] sm:w-80"
            >
              {partnerOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({lang === 'fr' ? o.typeFr : o.typeEn})
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-5 space-y-3">
          <div className="flex items-start gap-2.5 text-sm text-[#B42318]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="font-semibold">{t('partner.denied')}</h1>
              <p className="text-xs leading-relaxed">
                {lang === 'fr'
                  ? 'Aucun lot ni brouillon privé n’est exposé pour cette agence partenaire. Utilisez Daniel Okello pour Northfield Talent Partners.'
                  : 'No partner batches, private drafts, or candidate records are exposed. Switch to Daniel Okello for Northfield Talent Partners, or return to Personal.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToPersonal}
            className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#101820]"
          >
            {t('ws.personal')}
          </button>
        </section>
      </div>
    );
  }

  const activeDrafts = partnerProjection.drafts.filter((d) => !d.deletedAt);
  const deletedDrafts = partnerProjection.drafts.filter((d) => Boolean(d.deletedAt));
  const draftsNeedingReview = activeDrafts.filter(
    (d) =>
      d.duplicateStatus === 'unresolved_duplicate' ||
      d.extractedRecords.some((rec) => rec.uncertainFields.length > 0)
  );
  const sentOrPendingInvites = activeDrafts.filter(
    (d) => d.invitationStatus === 'sent' || d.invitationStatus === 'not_sent'
  );

  const activeDraft =
    activeDrafts.find((d) => d.id === selectedDraftId) ?? activeDrafts[0] ?? null;
  const duplicateCounterpart = activeDraft?.duplicateCandidateId
    ? partnerProjection.drafts.find((d) => d.id === activeDraft.duplicateCandidateId) ?? null
    : null;

  const batchById = new Map(partnerProjection.batches.map((b) => [b.id, b]));

  const selectCohort = (cohort: 'burundi' | 'uganda') => {
    setSourceCohort(cohort);
    setBatchTitle(SYNTHETIC_COHORTS[cohort].defaultTitle);
    setWizardRecord({
      ...SYNTHETIC_COHORTS[cohort].extracted,
      tempId: `tmp-wiz-${Date.now().toString(36)}`,
    });
    setSimulatedReadError(false);
    setWizardError(null);
  };

  const handleWizardNext = () => {
    setWizardError(null);
    if (wizardStep === 1) {
      if (!consentChecked) {
        setWizardError(t('error.partnerConsentRequired'));
        return;
      }
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2) {
      if (simulatedReadError) {
        setWizardError(t('cv.errorSimulated'));
        return;
      }
      setWizardStep(3);
      return;
    }
    if (wizardStep === 3) {
      setWizardStep(4);
      return;
    }
    if (wizardStep === 4) {
      setWizardStep(5);
    }
  };

  const handleCommitBatch = () => {
    const err = onStageBatch(
      partnerProjection.partnerOrg.id,
      batchTitle,
      consentChecked,
      consentBasis,
      [wizardRecord],
      wizardDuplicateFlag
    );
    if (err) {
      setWizardError(t(err));
      return;
    }
    setBatchFeedback(
      lang === 'fr'
        ? 'Lot synthétique enregistré en brouillons privés inactifs.'
        : 'Synthetic batch staged as private inactive drafts.'
    );
    setWizardStep(1);
    setConsentChecked(false);
    setWizardError(null);
  };

  const handleSendInvite = (draftId: string) => {
    const err = onSendInvitation(draftId);
    if (err) {
      setInviteFeedback({ ok: false, msg: t(err) });
      return;
    }
    setInviteFeedback({
      ok: true,
      msg: t('partner.inviteDeliverySent'),
    });
  };

  return (
    <div className="space-y-5">
      {/* Partner Scope & Access Boundary Check Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white px-4 py-2.5">
        <label className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#52616B]">
            {t('org.isolationTestLabel')} — {t('partner.selectOrg')}:
          </span>
          <select
            value={selectedPartner.id}
            onChange={(e) => {
              setSelectedPartnerId(e.target.value);
              setSelectedDraftId(null);
              setInviteFeedback(null);
            }}
            className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#101820]"
          >
            {partnerOrgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <span className="text-[11px] font-medium text-[#52616B]">
          {partnerProjection.partnerOrg.name} ·{' '}
          {lang === 'fr'
            ? partnerProjection.partnerOrg.typeFr
            : partnerProjection.partnerOrg.typeEn}{' '}
          · {partnerProjection.partnerOrg.city}, {partnerProjection.partnerOrg.country}
        </span>
      </div>

      {/* TAB: OVERVIEW (Clear Partner Role, Boundaries, Daniel+Jeanne Example & 5-step Path) */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-block rounded border border-[#D9E0E3] bg-white px-2 py-0.5 text-[11px] font-medium text-[#52616B]">
                {partnerProjection.partnerOrg.name} · {t('partner.agencyBadge')}
              </span>
              <h1 className="mt-1 text-lg font-semibold text-[#101820]">{t('partner.title')}</h1>
            </div>
          </div>

          {/* Explicit Partner Role & Trust Boundary Explanation */}
          <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
                <Info className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                <h2>{t('partner.roleSummaryTitle')}</h2>
              </div>
              <p className="text-xs leading-relaxed text-[#52616B]">
                {t('partner.roleSummaryBody')}
              </p>
              <p className="border-t border-[#D9E0E3] pt-2 text-[11px] text-[#52616B]">
                {t('partner.candidateJourneyNote')}
              </p>
            </div>

            <div className="rounded-lg border border-[#D9E0E3] bg-[#EEF6FA] p-4 space-y-2">
              <h2 className="text-sm font-semibold text-[#176480]">
                {t('partner.exampleTitle')}
              </h2>
              <p className="text-xs leading-relaxed text-[#101820]">
                {t('partner.exampleBody')}
              </p>
            </div>
          </section>

          {/* Understandable 5-step Partner-to-Candidate Onboarding Flow */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-[#52616B]">
              {t('partner.flowHeading')}
            </h2>
            <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              {[
                { num: '1', label: t('partner.flowStep1'), tab: 'batches' as PartnerTab },
                { num: '2', label: t('partner.flowStep2'), tab: 'drafts' as PartnerTab },
                { num: '3', label: t('partner.flowStep3'), tab: 'drafts' as PartnerTab },
                { num: '4', label: t('partner.flowStep4'), tab: 'invitations' as PartnerTab },
                { num: '5', label: t('partner.flowStep5'), tab: null },
              ].map((step) => (
                <li
                  key={step.num}
                  className="flex flex-col justify-between rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold tabular-nums text-[#176480]">
                      {step.num}.
                    </span>{' '}
                    <span className="font-medium text-[#101820]">{step.label}</span>
                  </div>
                  {step.tab ? (
                    <button
                      type="button"
                      onClick={() => onChangeTab(step.tab!)}
                      className="mt-1.5 text-left text-[11px] font-medium text-[#176480] hover:underline"
                    >
                      {t(`partnerNav.${step.tab}`)} →
                    </button>
                  ) : (
                    <span className="mt-1.5 text-[11px] text-[#52616B]">
                      {t('nav.claimInvite')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>

          {/* Operational Counters */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => onChangeTab('batches')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('partner.batchesCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                {partnerProjection.batches.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('drafts')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('partner.draftsReviewCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#8A4B00]">
                {draftsNeedingReview.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('invitations')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('partner.invitationsSentCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                {sentOrPendingInvites.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('retention')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('partner.retentionCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                {activeDrafts.length}
              </p>
            </button>
          </div>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101820]">
                {t('partner.draftsTitle')}
              </h2>
              <button
                type="button"
                onClick={() => onChangeTab('batches')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 py-1.5 text-xs font-medium text-white"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('partner.wizardTitle')}</span>
              </button>
            </div>

            {activeDrafts.length === 0 ? (
              <p className="text-xs text-[#52616B]">{t('partner.emptyDrafts')}</p>
            ) : (
              activeDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2.5 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-[#101820]">
                      {draft.intendedName} ({draft.intendedEmail})
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#52616B]">
                      <span>{draft.sourceLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`rounded border px-2 py-0.5 font-medium ${
                          draft.duplicateStatus === 'unresolved_duplicate'
                            ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
                            : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                        }`}
                      >
                        {dupStatusLabel(draft.duplicateStatus)}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 font-medium ${inviteBadgeClasses(
                          draft.invitationStatus
                        )}`}
                      >
                        {inviteStatusLabel(draft.invitationStatus)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDraftId(draft.id);
                      onChangeTab('drafts');
                    }}
                    className="min-h-[38px] rounded border border-[#176480] px-3 py-1 font-medium text-[#176480]"
                  >
                    {t('partner.reviewDraftBtn')}
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB: BATCHES (5-step guided staging workflow + cohort list) */}
      {activeTab === 'batches' && (
        <div className="space-y-4">
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <h1 className="text-base font-semibold text-[#101820]">{t('partner.wizardTitle')}</h1>

            {/* 5-step progress strip */}
            <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {(
                [
                  [1, t('partner.step1')],
                  [2, t('partner.step2')],
                  [3, t('partner.step3')],
                  [4, t('partner.step4')],
                  [5, t('partner.step5')],
                ] as const
              ).map(([num, label]) => (
                <li
                  key={num}
                  className={`rounded border px-2.5 py-2 text-[11px] font-medium ${
                    wizardStep === num
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : wizardStep > num
                        ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                        : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                  }`}
                >
                  {label}
                </li>
              ))}
            </ol>

            {batchFeedback && (
              <div
                role="status"
                className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]"
              >
                {batchFeedback}
              </div>
            )}

            {wizardError && (
              <div
                role="alert"
                className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B42318]"
              >
                {wizardError}
              </div>
            )}

            {/* Step 1: Authority & notice */}
            {wizardStep === 1 && (
              <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                <h2 className="text-sm font-semibold text-[#101820]">{t('partner.consentTitle')}</h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">
                      {lang === 'fr' ? 'Nom du lot' : 'Batch label'}
                    </span>
                    <input
                      type="text"
                      value={batchTitle}
                      onChange={(e) => setBatchTitle(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">
                      {lang === 'fr'
                        ? 'Base de consentement / traitement'
                        : 'Consent / processing basis'}
                    </span>
                    <input
                      type="text"
                      value={consentBasis}
                      onChange={(e) => setConsentBasis(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs"
                    />
                  </label>
                </div>
                <label className="flex min-h-[40px] items-center gap-2 text-xs text-[#101820]">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="h-4 w-4 accent-[#176480]"
                  />
                  <span>{t('partner.consentCheckbox')}</span>
                </label>
              </div>
            )}

            {/* Step 2: Source selection + separated demo read error */}
            {wizardStep === 2 && (
              <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                <h2 className="text-sm font-semibold text-[#101820]">{t('partner.selectSource')}</h2>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => selectCohort('burundi')}
                    className={`min-h-[44px] rounded border p-3 text-left text-xs font-medium ${
                      sourceCohort === 'burundi' && !simulatedReadError
                        ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                        : 'border-[#D9E0E3] bg-white text-[#101820]'
                    }`}
                  >
                    {t('partner.sourceCohorts.burundi')}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectCohort('uganda')}
                    className={`min-h-[44px] rounded border p-3 text-left text-xs font-medium ${
                      sourceCohort === 'uganda' && !simulatedReadError
                        ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                        : 'border-[#D9E0E3] bg-white text-[#101820]'
                    }`}
                  >
                    {t('partner.sourceCohorts.uganda')}
                  </button>
                </div>

                {/* Clearly separated Demo Simulation Control */}
                <div className="border-t border-[#D9E0E3] pt-3 space-y-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#52616B]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#8A4B00]" aria-hidden="true" />
                    <span>{t('ws.demoSimSection')}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSimulatedReadError(true);
                        setWizardError(t('cv.errorSimulated'));
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-white px-3 py-1.5 text-xs font-medium text-[#B42318]"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('partner.sourceErrorSim')}</span>
                    </button>
                    {simulatedReadError && (
                      <button
                        type="button"
                        onClick={() => {
                          setSimulatedReadError(false);
                          setWizardError(null);
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('cv.retry')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Extraction review */}
            {wizardStep === 3 && (
              <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#101820]">{t('cv.draftPanel')}</h2>
                  {wizardRecord.uncertainFields.length > 0 && (
                    <span className="text-xs font-medium text-[#8A4B00]">
                      {t('cv.uncertainBadge')}: {wizardRecord.uncertainFields.join(', ')}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
                    <input
                      type="text"
                      value={wizardRecord.roleTitle}
                      onChange={(e) =>
                        setWizardRecord((r) => ({ ...r, roleTitle: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">{t('form.organisation')}</span>
                    <input
                      type="text"
                      value={wizardRecord.organisationName}
                      onChange={(e) =>
                        setWizardRecord((r) => ({ ...r, organisationName: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">{t('form.startDate')}</span>
                    <input
                      type="text"
                      value={wizardRecord.startDate}
                      onChange={(e) =>
                        setWizardRecord((r) => ({ ...r, startDate: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-[#101820]">{t('form.endDate')}</span>
                    <input
                      type="text"
                      value={wizardRecord.endDate ?? ''}
                      onChange={(e) =>
                        setWizardRecord((r) => ({ ...r, endDate: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                    />
                  </label>
                </div>
                <label className="block text-xs">
                  <span className="font-medium text-[#101820]">{t('form.description')}</span>
                  <textarea
                    rows={2}
                    value={wizardRecord.description}
                    onChange={(e) =>
                      setWizardRecord((r) => ({ ...r, description: e.target.value }))
                    }
                    className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-2 text-xs"
                  />
                </label>
              </div>
            )}

            {/* Step 4: Duplicate check */}
            {wizardStep === 4 && (
              <div className="space-y-2.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4 text-xs">
                <h2 className="text-sm font-semibold text-[#101820]">{t('partner.step4')}</h2>
                <label className="flex min-h-[40px] items-center gap-2">
                  <input
                    type="radio"
                    name="dupFlag"
                    checked={wizardDuplicateFlag === 'unresolved_duplicate'}
                    onChange={() => setWizardDuplicateFlag('unresolved_duplicate')}
                  />
                  <span>
                    {lang === 'fr'
                      ? 'Marquer comme doublon potentiel à résoudre avant l’invitation'
                      : 'Flag potential duplicate match (blocks invitation until resolved in Draft review)'}
                  </span>
                </label>
                <label className="flex min-h-[40px] items-center gap-2">
                  <input
                    type="radio"
                    name="dupFlag"
                    checked={wizardDuplicateFlag === 'none'}
                    onChange={() => setWizardDuplicateFlag('none')}
                  />
                  <span>
                    {lang === 'fr'
                      ? 'Aucun doublon détecté (prêt après revue)'
                      : 'No duplicate conflict detected (ready after draft review)'}
                  </span>
                </label>
              </div>
            )}

            {/* Step 5: Confirm staging */}
            {wizardStep === 5 && (
              <div className="space-y-2 rounded border border-[#176480] bg-[#EEF6FA] p-4 text-xs">
                <p className="font-semibold text-[#176480]">{t('partner.step5')}</p>
                <p>
                  <strong>{lang === 'fr' ? 'Lot :' : 'Cohort:'}</strong> {batchTitle}
                </p>
                <p>
                  <strong>{lang === 'fr' ? 'Consentement :' : 'Consent:'}</strong> {consentBasis}
                </p>
                <p>
                  <strong>{lang === 'fr' ? 'Rôle extrait :' : 'Extracted role:'}</strong>{' '}
                  {wizardRecord.roleTitle} — {wizardRecord.organisationName} (
                  {wizardRecord.startDate}–{wizardRecord.endDate ?? 'Ongoing'})
                </p>
                <p>
                  <strong>{lang === 'fr' ? 'Doublon :' : 'Duplicate check:'}</strong>{' '}
                  {dupStatusLabel(wizardDuplicateFlag)}
                </p>
                <p className="text-[#52616B]">
                  {lang === 'fr'
                    ? 'Les brouillons restent strictement privés et invisibles dans Explorer.'
                    : 'Staged drafts remain strictly private, inactive, and invisible to public discovery.'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : s))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#101820] disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('partner.prevStep')}</span>
              </button>

              {wizardStep < 5 ? (
                <button
                  type="button"
                  onClick={handleWizardNext}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                >
                  <span>{t('partner.nextStep')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCommitBatch}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#35642B] px-4 py-1.5 text-xs font-medium text-white"
                >
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  <span>{t('partner.stageBatch')}</span>
                </button>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-semibold text-[#101820]">{t('partner.existingBatches')}</h2>
            {partnerProjection.batches.map((b) => (
              <div key={b.id} className="border-t border-[#D9E0E3] pt-2.5 text-xs">
                <p className="font-semibold text-[#101820]">{b.title}</p>
                <p className="text-[#52616B]">
                  {b.consentBasisNote} ·{' '}
                  <span className="tabular-nums">{formatFullDate(b.createdAt, lang)}</span>
                </p>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB: DRAFT REVIEW (inline correction + side-by-side duplicate comparison) */}
      {activeTab === 'drafts' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="space-y-2 lg:col-span-5">
            <h1 className="text-base font-semibold text-[#101820]">{t('partnerNav.drafts')}</h1>
            {activeDrafts.length === 0 ? (
              <p className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs text-[#52616B]">
                {t('partner.emptyDrafts')}
              </p>
            ) : (
              activeDrafts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setSelectedDraftId(d.id);
                    setDraftEditNotice(null);
                  }}
                  className={`w-full rounded-lg border p-3.5 text-left text-xs ${
                    activeDraft?.id === d.id
                      ? 'border-[#176480] bg-[#EEF6FA]'
                      : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#101820]">{d.intendedName}</p>
                  <p className="text-[#52616B]">{d.sourceLabel}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                        d.duplicateStatus === 'unresolved_duplicate'
                          ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
                          : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                      }`}
                    >
                      {dupStatusLabel(d.duplicateStatus)}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${inviteBadgeClasses(
                        d.invitationStatus
                      )}`}
                    >
                      {inviteStatusLabel(d.invitationStatus)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4 lg:col-span-7">
            {!activeDraft ? (
              <p className="text-xs text-[#52616B]">{t('partner.emptyDrafts')}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#D9E0E3] pb-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
                      <FolderKanban className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      <span>
                        {activeDraft.intendedName} ({activeDraft.intendedEmail})
                      </span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#52616B]">
                      {activeDraft.sourceLabel} ·{' '}
                      {Boolean(batchById.get(activeDraft.batchId)?.consentConfirmed)
                        ? t('partner.consentStatusConfirmed')
                        : t('partner.consentStatusMissing')}
                    </p>
                  </div>
                </div>

                {draftEditNotice && (
                  <div
                    role="status"
                    className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]"
                  >
                    {draftEditNotice}
                  </div>
                )}

                {/* Side-by-side duplicate comparison when unresolved */}
                {activeDraft.duplicateStatus === 'unresolved_duplicate' && (
                  <div className="space-y-3 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3.5 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-[#8A4B00]">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('partner.compareDuplicate')}</span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                        <p className="font-semibold text-[#101820]">{activeDraft.intendedName}</p>
                        <p className="text-[#52616B]">{activeDraft.sourceLabel}</p>
                        {activeDraft.extractedRecords[0] && (
                          <p className="text-[#101820]">
                            {activeDraft.extractedRecords[0].roleTitle} ·{' '}
                            {activeDraft.extractedRecords[0].startDate}–
                            {activeDraft.extractedRecords[0].endDate ?? 'Ongoing'}
                          </p>
                        )}
                      </div>

                      {duplicateCounterpart && (
                        <div className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                          <p className="font-semibold text-[#101820]">
                            {duplicateCounterpart.intendedName}
                          </p>
                          <p className="text-[#52616B]">{duplicateCounterpart.sourceLabel}</p>
                          {duplicateCounterpart.extractedRecords[0] && (
                            <p className="text-[#101820]">
                              {duplicateCounterpart.extractedRecords[0].roleTitle} ·{' '}
                              {duplicateCounterpart.extractedRecords[0].startDate}–
                              {duplicateCounterpart.extractedRecords[0].endDate ?? 'Ongoing'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveDuplicate(activeDraft.id, 'resolved_merged')}
                        className="min-h-[38px] rounded bg-[#8A4B00] px-3 py-1.5 font-medium text-white"
                      >
                        {t('partner.mergeDuplicate')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveDuplicate(activeDraft.id, 'resolved_separate')}
                        className="min-h-[38px] rounded border border-[#8A4B00] bg-white px-3 py-1.5 font-medium text-[#8A4B00]"
                      >
                        {t('partner.keepSeparate')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline editable extracted records */}
                <div className="space-y-3">
                  {activeDraft.extractedRecords.map((rec) => (
                    <div
                      key={rec.tempId}
                      className="space-y-2.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#101820]">
                          {t(`engagement.${rec.engagementType}`)}
                        </span>
                        {rec.uncertainFields.length > 0 && (
                          <span className="font-medium text-[#8A4B00]">
                            {t('cv.uncertainBadge')}: {rec.uncertainFields.join(', ')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label>
                          <span className="font-medium text-[#52616B]">{t('form.roleTitle')}</span>
                          <input
                            type="text"
                            value={rec.roleTitle}
                            onChange={(e) =>
                              onUpdateDraftRecord(activeDraft.id, rec.tempId, {
                                roleTitle: e.target.value,
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                          />
                        </label>
                        <label>
                          <span className="font-medium text-[#52616B]">{t('form.organisation')}</span>
                          <input
                            type="text"
                            value={rec.organisationName}
                            onChange={(e) =>
                              onUpdateDraftRecord(activeDraft.id, rec.tempId, {
                                organisationName: e.target.value,
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                          />
                        </label>
                        <label>
                          <span className="font-medium text-[#52616B]">{t('form.engagementType')}</span>
                          <select
                            value={rec.engagementType}
                            onChange={(e) =>
                              onUpdateDraftRecord(activeDraft.id, rec.tempId, {
                                engagementType: e.target.value as EngagementType,
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                          >
                            <option value="employment">{t('engagement.employment')}</option>
                            <option value="contract">{t('engagement.contract')}</option>
                            <option value="consultancy">{t('engagement.consultancy')}</option>
                            <option value="volunteer">{t('engagement.volunteer')}</option>
                            <option value="project">{t('engagement.project')}</option>
                          </select>
                        </label>
                        <label>
                          <span className="font-medium text-[#52616B]">{t('form.endDate')}</span>
                          <input
                            type="text"
                            value={rec.endDate ?? ''}
                            onChange={(e) =>
                              onUpdateDraftRecord(activeDraft.id, rec.tempId, {
                                endDate: e.target.value,
                              })
                            }
                            className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs tabular-nums"
                          />
                        </label>
                      </div>

                      <label className="block">
                        <span className="font-medium text-[#52616B]">{t('form.description')}</span>
                        <textarea
                          rows={2}
                          value={rec.description}
                          onChange={(e) =>
                            onUpdateDraftRecord(activeDraft.id, rec.tempId, {
                              description: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-xs"
                        />
                      </label>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-3">
                  <button
                    type="button"
                    onClick={() => setDraftEditNotice(t('partner.draftSaved'))}
                    className="min-h-[40px] rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                  >
                    {t('partner.saveEdits')}
                  </button>

                  {activeDraft.duplicateStatus === 'unresolved_duplicate' && (
                    <span className="text-xs font-medium text-[#8A4B00]">
                      {t('partner.blockingNotice')}
                    </span>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB: INVITATIONS (Plain-language statuses, zero exposed tokens, blocked actions explained) */}
      {activeTab === 'invitations' && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-3">
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-[#101820]">
              {t('partnerNav.invitations')}
            </h1>
            <p className="text-xs text-[#52616B]">{t('partner.candidateJourneyNote')}</p>
          </div>

          {inviteFeedback && (
            <div
              role="status"
              className={`rounded border px-3 py-2 text-xs font-medium ${
                inviteFeedback.ok
                  ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                  : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
              }`}
            >
              {inviteFeedback.msg}
            </div>
          )}

          {activeDrafts.length === 0 ? (
            <p className="text-xs text-[#52616B]">{t('partner.emptyDrafts')}</p>
          ) : (
            activeDrafts.map((draft) => {
              const hasConsent = Boolean(batchById.get(draft.batchId)?.consentConfirmed);
              const isDupBlocked = draft.duplicateStatus === 'unresolved_duplicate';
              const isBlocked = !hasConsent || isDupBlocked;
              const blockReason = !hasConsent
                ? t('partner.blockedConsent')
                : isDupBlocked
                  ? t('partner.blockedDuplicate')
                  : null;

              return (
                <div
                  key={draft.id}
                  className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#101820]">
                      {draft.intendedName} ({draft.intendedEmail})
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[#52616B]">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${inviteBadgeClasses(
                          draft.invitationStatus
                        )}`}
                      >
                        {draft.invitationStatus === 'claimed' && (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {draft.invitationStatus === 'declined' && (
                          <Ban className="h-3 w-3" aria-hidden="true" />
                        )}
                        {draft.invitationStatus === 'expired' && (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        {draft.invitationStatus === 'sent' && (
                          <Send className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{inviteStatusLabel(draft.invitationStatus)}</span>
                      </span>
                      <span className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2 py-0.5 text-[11px] font-medium text-[#52616B]">
                        {dupStatusLabel(draft.duplicateStatus)}
                      </span>
                      {draft.invitationExpiresAt && (
                        <span>
                          · {lang === 'fr' ? 'Expire le' : 'Expires'}{' '}
                          <span className="tabular-nums">
                            {formatFullDate(draft.invitationExpiresAt, lang)}
                          </span>
                        </span>
                      )}
                    </div>
                    {draft.invitationStatus === 'not_sent' && !isBlocked && (
                      <p className="text-[#52616B]">{t('partner.inviteDeliveryReady')}</p>
                    )}
                    {draft.invitationStatus === 'sent' && (
                      <p className="text-[#52616B]">{t('partner.inviteDeliverySent')}</p>
                    )}
                    {draft.invitationStatus === 'not_sent' && blockReason && (
                      <p className="font-medium text-[#8A4B00]">{blockReason}</p>
                    )}
                  </div>

                  {draft.invitationStatus === 'not_sent' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isDupBlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDraftId(draft.id);
                            onChangeTab('drafts');
                          }}
                          className="min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 font-medium text-[#176480]"
                        >
                          {t('partner.reviewDraftBtn')}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBlocked}
                        onClick={() => handleSendInvite(draft.id)}
                        title={blockReason ?? undefined}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-3.5 py-1.5 font-medium text-white disabled:cursor-not-allowed disabled:bg-[#9AA8B1] disabled:opacity-75"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('partner.sendInvite')}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      {/* TAB: RETENTION & CONFIRMED DELETION */}
      {activeTab === 'retention' && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
          <h1 className="text-base font-semibold text-[#101820]">{t('partnerNav.retention')}</h1>

          {retentionFeedback && (
            <div
              role="status"
              className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]"
            >
              {retentionFeedback}
            </div>
          )}

          {partnerProjection.drafts.length === 0 ? (
            <p className="text-xs text-[#52616B]">{t('partner.retentionEmpty')}</p>
          ) : (
            <div className="space-y-3">
              {activeDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#101820]">{draft.intendedName}</p>
                    <p className="text-[#52616B]">
                      {draft.sourceLabel} · {t('partner.retentionLabel')}:{' '}
                      <span className="tabular-nums font-medium text-[#101820]">
                        {formatFullDate(draft.retentionExpiresAt, lang)}
                      </span>{' '}
                      · {formatMonthYear(draft.extractedRecords[0]?.startDate, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteDraft(draft.id);
                      setRetentionFeedback(t('partner.deletedToast'));
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-white px-3 py-1 font-medium text-[#B42318]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('partner.deleteDraft')}</span>
                  </button>
                </div>
              ))}

              {deletedDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs text-[#52616B] space-y-0.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#101820]">
                      {draft.intendedName} · {draft.sourceLabel}
                    </span>
                    <span className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2 py-0.5 font-medium text-[#B42318]">
                      {t('partner.deletedStatus')} ({formatFullDate(draft.deletedAt, lang)})
                    </span>
                  </div>
                  <p>{t('partner.deletedConfirmMsg')}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
