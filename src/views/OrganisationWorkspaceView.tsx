import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  HelpCircle,
  Info,
  Lock,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  Country,
  DemoState,
  EngagementType,
  Language,
  PersonaId,
  projectOrganisationWorkspace,
} from '../domain';
import { OrgTab } from '../components/AppShell';
import { EvidenceBadge } from '../components/EvidenceBadge';
import { OrganisationDirectoryView } from './OrganisationDirectoryView';
import { formatFullDate, formatMonthYear } from '../i18n/dictionary';

interface OrganisationWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  activeTab: OrgTab;
  onChangeTab: (tab: OrgTab) => void;
  onRespondVerification: (
    orgId: string,
    recordId: string,
    decision: 'confirmed' | 'declined' | 'clarification_requested',
    note?: string,
    allowReReview?: boolean
  ) => string | null;
  onIssueOrgOffer: (params: {
    orgId: string;
    recipientPersonId: Exclude<PersonaId, 'visitor'>;
    engagementType: EngagementType;
    roleTitle: string;
    startDate: string;
    endDate?: string;
    isOngoing: boolean;
    location: string;
    country: Country;
    sector: string;
    description: string;
    skills: string[];
  }) => string | null;
  onSubmitOrgClaim: (orgId: string, evidenceNote: string) => void;
}

export const OrganisationWorkspaceView: React.FC<OrganisationWorkspaceViewProps> = ({
  state,
  lang,
  t,
  activeTab,
  onChangeTab,
  onRespondVerification,
  onIssueOrgOffer,
  onSubmitOrgClaim,
}) => {
  const nonPartnerOrgs = state.organisations.filter((o) => !o.isPartnerWorkspace);
  const authorizedOrg = nonPartnerOrgs.find((o) =>
    projectOrganisationWorkspace(state, o.id, state.activePersona).authorized
  );
  const [selectedOrgId, setSelectedOrgId] = useState<string>(
    authorizedOrg?.id ?? nonPartnerOrgs[0]?.id ?? 'org-cedar'
  );

  // Verification Request Detail state
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [allowReReview, setAllowReReview] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Record Offer composer & preview state
  const [offerRecipient, setOfferRecipient] = useState<Exclude<PersonaId, 'visitor'>>('grace');
  const [offerType, setOfferType] = useState<EngagementType>('consultancy');
  const [offerRole, setOfferRole] = useState('Communications Advisory Consultant');
  const [offerStart, setOfferStart] = useState('2025-04');
  const [offerEnd, setOfferEnd] = useState('2025-10');
  const [offerOngoing, setOfferOngoing] = useState(false);
  const [offerLocation, setOfferLocation] = useState('Kampala');
  const [offerDescription, setOfferDescription] = useState(
    'Led regional stakeholder briefing series and bilingual campaign evaluation.'
  );
  const [offerSkills, setOfferSkills] = useState(
    'Stakeholder Communications, Bilingual Editorial (FR/EN)'
  );
  const [showOfferPreview, setShowOfferPreview] = useState(false);
  const [offerFeedback, setOfferFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Public Organisation Directory & Claims tab stays directly accessible inside Organisation Workspace
  if (activeTab === 'directory') {
    return (
      <OrganisationDirectoryView
        state={state}
        lang={lang}
        t={t}
        onSubmitOrgClaim={onSubmitOrgClaim}
      />
    );
  }

  const selectedOrg = nonPartnerOrgs.find((o) => o.id === selectedOrgId) ?? nonPartnerOrgs[0];
  const projection = projectOrganisationWorkspace(state, selectedOrg.id, state.activePersona);

  const claimLabel = (status: string) => t(`org.claimStatus.${status}`);
  const decisionLabel = (status: string) => t(`org.decisionState.${status}`);
  const repStatusLabel = (status: string) => t(`org.repStatus.${status}`);
  const offerStatusLabel = (status: string) => t(`org.offerStatus.${status}`);
  const originLabel = (origin: string) => t(`record.origin.${origin}`);

  // Access denied / no-workspace view without exposing any private records or queue details
  if (!projection.authorized) {
    return (
      <div className="space-y-4">
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
          <label className="block text-xs">
            <span className="font-medium text-[#52616B]">
              {t('org.isolationTestLabel')} — {t('org.selectOrg')}
            </span>
            <select
              value={selectedOrg.id}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                setSelectedRecordId(null);
              }}
              className="mt-1 min-h-[42px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] sm:w-96"
            >
              {nonPartnerOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({claimLabel(o.claimStatus)})
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-5 space-y-3">
          <div className="flex items-start gap-2.5 text-sm text-[#B42318]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="font-semibold">{t('org.deniedBanner')}</h1>
              <p className="text-xs leading-relaxed">
                {lang === 'fr'
                  ? 'Aucun dossier privé ni file de vérification n’est affiché. Sélectionnez Samuel Kato pour Cedar Bridge Communications ou consultez l’onglet Annuaire et revendications.'
                  : 'No private records or verification queues are exposed. Switch to Samuel Kato for Cedar Bridge Communications, or review unclaimed entries in Directory & claims.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChangeTab('directory')}
            className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#101820]"
          >
            {t('orgNav.directory')}
          </button>
        </section>
      </div>
    );
  }

  const actionableItems = projection.sharedRecordsForVerification.filter(
    (item) =>
      item.decisionState === 'pending' ||
      item.decisionState === 'clarification_requested' ||
      item.decisionState === 'needs_new_decision'
  );
  const completedItems = projection.sharedRecordsForVerification.filter(
    (item) => item.decisionState === 'confirmed' || item.decisionState === 'declined'
  );
  const pendingOffers = projection.issuedOffers.filter((o) => o.status === 'pending_acceptance');
  const resolvedOffers = projection.issuedOffers.filter((o) => o.status !== 'pending_acceptance');

  const activeRequestDetail = selectedRecordId
    ? projection.sharedRecordsForVerification.find((r) => r.record.id === selectedRecordId) ?? null
    : null;

  const handleRequestAction = (
    recordId: string,
    decision: 'confirmed' | 'declined' | 'clarification_requested'
  ) => {
    const err = onRespondVerification(
      projection.organisation.id,
      recordId,
      decision,
      decisionNote,
      allowReReview
    );
    if (err) {
      setRequestFeedback({ ok: false, msg: t(err) });
      return;
    }
    setRequestFeedback({
      ok: true,
      msg:
        decision === 'confirmed'
          ? t('org.decisionConfirmed')
          : decision === 'declined'
            ? t('org.decisionDeclined')
            : t('org.decisionClarify'),
    });
    setDecisionNote('');
    setAllowReReview(false);
  };

  const handleIssueOffer = () => {
    const err = onIssueOrgOffer({
      orgId: projection.organisation.id,
      recipientPersonId: offerRecipient,
      engagementType: offerType,
      roleTitle: offerRole,
      startDate: offerStart,
      endDate: offerOngoing ? undefined : offerEnd,
      isOngoing: offerOngoing,
      location: offerLocation,
      country: projection.organisation.country,
      sector: 'Communications & Advisory',
      description: offerDescription,
      skills: offerSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (err) {
      setOfferFeedback({ ok: false, msg: t(err) });
      return;
    }
    setShowOfferPreview(false);
    setOfferFeedback({
      ok: true,
      msg:
        lang === 'fr'
          ? `Offre d’expérience émise à ${state.people[offerRecipient].fullName} pour décision individuelle.`
          : `Record offer issued to ${state.people[offerRecipient].fullName} for individual acceptance.`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Cross-org selector inside workspace to test access isolation */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white px-4 py-2.5">
        <label className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#52616B]">
            {t('org.isolationTestLabel')} — {t('org.selectOrg')}:
          </span>
          <select
            value={selectedOrg.id}
            onChange={(e) => {
              setSelectedOrgId(e.target.value);
              setSelectedRecordId(null);
              setRequestFeedback(null);
            }}
            className="min-h-[38px] max-w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#101820]"
          >
            {nonPartnerOrgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({claimLabel(o.claimStatus)})
              </option>
            ))}
          </select>
        </label>
        <span className="text-[11px] font-medium text-[#52616B]">
          {projection.representative.roleTitle} ·{' '}
          {repStatusLabel(projection.representative.authorityStatus)}
        </span>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <h1 className="text-lg font-semibold text-[#101820]">{t('org.overviewTitle')}</h1>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onChangeTab('requests')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('org.pendingQueueCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                {actionableItems.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('offers')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('org.pendingOffersCount')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                {pendingOffers.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('settings')}
              className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480]"
            >
              <p className="text-xs text-[#52616B]">{t('org.claimAuthorityStatus')}</p>
              <p
                className={`mt-1 text-sm font-semibold ${
                  projection.representative.authorityStatus === 'active'
                    ? 'text-[#35642B]'
                    : 'text-[#B42318]'
                }`}
              >
                {claimLabel(projection.organisation.claimStatus)} ·{' '}
                {repStatusLabel(projection.representative.authorityStatus)}
              </p>
            </button>
          </div>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#101820]">
                {t('org.pendingQueueHeading')}
              </h2>
              <button
                type="button"
                onClick={() => onChangeTab('requests')}
                className="text-xs font-medium text-[#176480]"
              >
                {t('orgNav.requests')} →
              </button>
            </div>
            {actionableItems.length === 0 ? (
              <p className="text-xs text-[#52616B]">{t('org.pendingQueueEmpty')}</p>
            ) : (
              actionableItems.map((item) => (
                <div
                  key={item.record.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#101820]">
                      {item.ownerName} — {item.activeVersion.roleTitle}
                    </p>
                    <p className="text-[#52616B]">
                      v{item.activeVersion.versionNumber} · {decisionLabel(item.decisionState)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRecordId(item.record.id);
                      onChangeTab('requests');
                    }}
                    className="min-h-[38px] rounded border border-[#176480] px-3 py-1 font-medium text-[#176480]"
                  >
                    {t('org.requestDetailTitle')}
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB: VERIFICATION REQUESTS (Pending Queue + Completed History + Detail) */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {activeRequestDetail ? (
            <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedRecordId(null);
                  setRequestFeedback(null);
                  setAllowReReview(false);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#176480]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('orgNav.requests')}</span>
              </button>

              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#D9E0E3] pb-3">
                <div>
                  <h1 className="text-lg font-semibold text-[#101820]">
                    {t('org.requestDetailTitle')} — {activeRequestDetail.ownerName}
                  </h1>
                  <p className="text-xs text-[#52616B]">{t('org.sharedFactsOnly')}</p>
                </div>
                <EvidenceBadge
                  category={activeRequestDetail.evidence.primaryCategory}
                  needsReconfirm={activeRequestDetail.evidence.needsRenewedConfirmation}
                  t={t}
                />
              </div>

              {requestFeedback && (
                <div
                  role="status"
                  className={`rounded border px-3 py-2 text-xs font-medium ${
                    requestFeedback.ok
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
                  }`}
                >
                  {requestFeedback.msg}
                </div>
              )}

              {projection.representative.authorityStatus !== 'active' && (
                <div className="flex items-start gap-2 rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B42318]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('org.authorityEffectNotice')}</span>
                </div>
              )}

              {/* Scoped facts only + Source + Version + Rep Authority */}
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4 text-xs space-y-2">
                <p className="font-semibold text-[#101820]">{t('org.factsSharedTitle')}</p>
                <p>
                  <strong>{t('form.roleTitle')}:</strong>{' '}
                  {activeRequestDetail.activeVersion.roleTitle}
                </p>
                <p>
                  <strong>{t('form.organisation')}:</strong>{' '}
                  {activeRequestDetail.activeVersion.organisationName}
                </p>
                <p>
                  <strong>{lang === 'fr' ? 'Période :' : 'Dates:'}</strong>{' '}
                  <span className="tabular-nums">
                    {formatMonthYear(activeRequestDetail.activeVersion.startDate, lang)} —{' '}
                    {activeRequestDetail.activeVersion.isOngoing
                      ? lang === 'fr'
                        ? 'En cours'
                        : 'Ongoing'
                      : formatMonthYear(activeRequestDetail.activeVersion.endDate, lang)}
                  </span>
                </p>
                <p>
                  <strong>{t('org.requestedScope')}:</strong>{' '}
                  {activeRequestDetail.requestedScopeSummary}
                </p>
                <p>
                  <strong>{t('org.recordSourceLabel')}:</strong>{' '}
                  {originLabel(activeRequestDetail.record.sourceOrigin)}
                </p>
                <p>
                  <strong>{t('org.recordVersionLabel')}:</strong>{' '}
                  <span className="tabular-nums font-semibold">
                    v{activeRequestDetail.activeVersion.versionNumber}
                  </span>
                </p>
                <p>
                  <strong>{t('org.repAuthorityLabel')}:</strong>{' '}
                  {projection.representative.personName} ({projection.representative.roleTitle}) —{' '}
                  <span
                    className={
                      projection.representative.authorityStatus === 'active'
                        ? 'font-semibold text-[#35642B]'
                        : 'font-semibold text-[#B42318]'
                    }
                  >
                    {repStatusLabel(projection.representative.authorityStatus)}
                  </span>
                </p>
                <p>
                  <strong>{t('form.location')}:</strong>{' '}
                  {activeRequestDetail.activeVersion.location},{' '}
                  {activeRequestDetail.activeVersion.country}
                </p>
                <p>
                  <strong>{t('form.description')}:</strong>{' '}
                  {activeRequestDetail.activeVersion.description}
                </p>
              </div>

              {/* Material edit / new version renewal explanation */}
              <div className="flex items-start gap-2 rounded border border-[#D9E0E3] bg-white p-3 text-xs text-[#52616B]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />
                <span>{t('org.versionRenewalNote')}</span>
              </div>

              {/* Flagged / Already processed states */}
              {activeRequestDetail.needsReviewFlag && (
                <div className="flex items-start gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs font-medium text-[#8A4B00]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('org.flaggedForReview')}</span>
                </div>
              )}

              {activeRequestDetail.isAlreadyProcessed && (
                <div className="space-y-2 rounded border border-[#D9E0E3] bg-[#F1F4F6] p-3 text-xs">
                  <p className="font-semibold text-[#101820]">{t('org.alreadyProcessedBanner')}</p>
                  {activeRequestDetail.latestOrgAttestation && (
                    <p className="text-[#52616B]">
                      {decisionLabel(activeRequestDetail.decisionState)} ·{' '}
                      {activeRequestDetail.latestOrgAttestation.issuerName} ·{' '}
                      <span className="tabular-nums">
                        {formatFullDate(activeRequestDetail.latestOrgAttestation.issuedAt, lang)}
                      </span>
                      {activeRequestDetail.latestOrgAttestation.comment &&
                        ` · "${activeRequestDetail.latestOrgAttestation.comment}"`}
                    </p>
                  )}
                  <label className="inline-flex min-h-[36px] items-center gap-2 font-medium text-[#176480]">
                    <input
                      type="checkbox"
                      checked={allowReReview}
                      onChange={(e) => setAllowReReview(e.target.checked)}
                      className="h-4 w-4 accent-[#176480]"
                    />
                    <span>{t('org.reopenForReview')}</span>
                  </label>
                </div>
              )}

              {/* Actions */}
              {(!activeRequestDetail.isAlreadyProcessed || allowReReview) && (
                <div className="space-y-3 border-t border-[#D9E0E3] pt-3">
                  <input
                    type="text"
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder={t('requests.notePlaceholder')}
                    className="min-h-[42px] w-full rounded border border-[#D9E0E3] px-3 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleRequestAction(activeRequestDetail.record.id, 'confirmed')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-[#35642B] px-3.5 py-1.5 text-xs font-medium text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('requests.confirm')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestAction(
                          activeRequestDetail.record.id,
                          'clarification_requested'
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3.5 py-1.5 text-xs font-medium text-[#8A4B00]"
                    >
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t('requests.clarify')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestAction(activeRequestDetail.record.id, 'declined')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3.5 py-1.5 text-xs font-medium text-[#B42318]"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t('requests.decline')}</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div className="space-y-4">
              {/* Pending Verification Queue */}
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
                <h1 className="text-base font-semibold text-[#101820]">
                  {t('org.pendingQueueHeading')}
                </h1>
                {actionableItems.length === 0 ? (
                  <p className="text-xs text-[#52616B]">{t('org.pendingQueueEmpty')}</p>
                ) : (
                  actionableItems.map((item) => (
                    <div
                      key={item.record.id}
                      className="flex flex-col gap-2.5 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#101820]">
                          {item.ownerName} — {item.activeVersion.roleTitle}
                        </p>
                        <p className="text-xs text-[#52616B]">
                          <span className="tabular-nums">
                            {formatMonthYear(item.activeVersion.startDate, lang)} —{' '}
                            {item.activeVersion.isOngoing
                              ? lang === 'fr'
                                ? 'En cours'
                                : 'Ongoing'
                              : formatMonthYear(item.activeVersion.endDate, lang)}
                          </span>{' '}
                          · v{item.activeVersion.versionNumber} ·{' '}
                          <strong>{decisionLabel(item.decisionState)}</strong>
                        </p>
                        <EvidenceBadge
                          category={item.evidence.primaryCategory}
                          needsReconfirm={item.evidence.needsRenewedConfirmation}
                          t={t}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRecordId(item.record.id);
                          setRequestFeedback(null);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-[#176480] px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                        <span>{t('org.requestDetailTitle')}</span>
                      </button>
                    </div>
                  ))
                )}
              </section>

              {/* Completed Verification History */}
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('org.historyHeading')}
                </h2>
                {completedItems.length === 0 ? (
                  <p className="text-xs text-[#52616B]">{t('org.historyEmpty')}</p>
                ) : (
                  completedItems.map((item) => (
                    <div
                      key={item.record.id}
                      className="flex flex-col gap-2.5 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#101820]">
                          {item.ownerName} — {item.activeVersion.roleTitle}
                        </p>
                        <p className="text-xs text-[#52616B]">
                          <span className="tabular-nums">
                            {formatMonthYear(item.activeVersion.startDate, lang)} —{' '}
                            {item.activeVersion.isOngoing
                              ? lang === 'fr'
                                ? 'En cours'
                                : 'Ongoing'
                              : formatMonthYear(item.activeVersion.endDate, lang)}
                          </span>{' '}
                          · v{item.activeVersion.versionNumber} ·{' '}
                          <strong>{decisionLabel(item.decisionState)}</strong>
                        </p>
                        <EvidenceBadge
                          category={item.evidence.primaryCategory}
                          needsReconfirm={item.evidence.needsRenewedConfirmation}
                          t={t}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRecordId(item.record.id);
                          setRequestFeedback(null);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#176480] bg-white px-3.5 py-1.5 text-xs font-medium text-[#176480]"
                      >
                        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                        <span>{t('org.requestDetailTitle')}</span>
                      </button>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* TAB: RECORD OFFERS */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-3">
            <h1 className="text-base font-semibold text-[#101820]">{t('org.issueOfferTitle')}</h1>
            <p className="text-xs text-[#52616B]">{t('org.offerAcceptHint')}</p>

            {offerFeedback && (
              <div
                role="status"
                className={`rounded border px-3 py-2 text-xs font-medium ${
                  offerFeedback.ok
                    ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                    : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
                }`}
              >
                {offerFeedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs">
                <span className="font-medium text-[#101820]">
                  {lang === 'fr' ? 'Destinataire' : 'Recipient'}
                </span>
                <select
                  value={offerRecipient}
                  onChange={(e) =>
                    setOfferRecipient(e.target.value as Exclude<PersonaId, 'visitor'>)
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                >
                  <option value="grace">Grace Mutesi (Rwanda)</option>
                  <option value="kevin">Kevin Mwangi (Kenya)</option>
                  <option value="aline">Aline Ndayizeye (Burundi)</option>
                </select>
              </label>

              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.engagementType')}</span>
                <select
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value as EngagementType)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                >
                  <option value="consultancy">{t('engagement.consultancy')}</option>
                  <option value="employment">{t('engagement.employment')}</option>
                  <option value="contract">{t('engagement.contract')}</option>
                  <option value="internship">{t('engagement.internship')}</option>
                </select>
              </label>

              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.roleTitle')}</span>
                <input
                  type="text"
                  value={offerRole}
                  onChange={(e) => setOfferRole(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
                />
              </label>

              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.location')}</span>
                <input
                  type="text"
                  value={offerLocation}
                  onChange={(e) => setOfferLocation(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
                />
              </label>

              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.startDate')}</span>
                <input
                  type="text"
                  value={offerStart}
                  onChange={(e) => setOfferStart(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs tabular-nums"
                />
              </label>

              <label className="text-xs">
                <span className="font-medium text-[#101820]">{t('form.endDate')}</span>
                <input
                  type="text"
                  disabled={offerOngoing}
                  value={offerOngoing ? '' : offerEnd}
                  onChange={(e) => setOfferEnd(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs tabular-nums disabled:bg-[#F1F4F6]"
                />
              </label>
            </div>

            <label className="inline-flex min-h-[36px] items-center gap-2 text-xs text-[#101820]">
              <input
                type="checkbox"
                checked={offerOngoing}
                onChange={(e) => setOfferOngoing(e.target.checked)}
                className="h-4 w-4 accent-[#176480]"
              />
              <span>{t('form.ongoing')}</span>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#101820]">{t('form.description')}</span>
              <textarea
                rows={2}
                value={offerDescription}
                onChange={(e) => setOfferDescription(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9E0E3] px-2.5 py-2 text-xs"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#101820]">{t('form.skills')}</span>
              <input
                type="text"
                value={offerSkills}
                onChange={(e) => setOfferSkills(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowOfferPreview((v) => !v)}
                className="min-h-[42px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-xs font-medium text-[#101820]"
              >
                {t('org.previewOffer')}
              </button>
              <button
                type="button"
                disabled={!projection.representative.canIssueOffers}
                onClick={handleIssueOffer}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t('org.issueButton')}</span>
              </button>
            </div>

            {showOfferPreview && (
              <div className="rounded border border-[#176480] bg-[#EEF6FA] p-3.5 text-xs space-y-1">
                <p className="font-semibold text-[#176480]">
                  {t('org.previewOffer')} · {state.people[offerRecipient].fullName}
                </p>
                <p className="font-semibold text-[#101820]">
                  {offerRole} — {projection.organisation.name}
                </p>
                <p className="text-[#52616B]">
                  {t(`engagement.${offerType}`)} · {offerStart} —{' '}
                  {offerOngoing ? 'Ongoing' : offerEnd} · {offerLocation}
                </p>
                <p className="text-[#101820]">{offerDescription}</p>
              </div>
            )}
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
                <FilePlus2 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                <span>{t('org.pendingOffersList')}</span>
              </h2>
              {pendingOffers.length === 0 ? (
                <p className="text-xs text-[#52616B]">—</p>
              ) : (
                pendingOffers.map((o) => (
                  <div key={o.id} className="border-t border-[#D9E0E3] pt-2 text-xs space-y-1">
                    <p className="font-semibold text-[#101820]">
                      {state.people[o.recipientPersonId].fullName} · {o.roleTitle}
                    </p>
                    <p className="text-[#52616B]">
                      <span className="tabular-nums">
                        {formatMonthYear(o.startDate, lang)} —{' '}
                        {o.isOngoing ? 'Ongoing' : formatMonthYear(o.endDate, lang)}
                      </span>{' '}
                      · <strong>{offerStatusLabel(o.status)}</strong>
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-[#101820]">
                {t('org.resolvedOffersList')}
              </h2>
              {resolvedOffers.length === 0 ? (
                <p className="text-xs text-[#52616B]">—</p>
              ) : (
                resolvedOffers.map((o) => (
                  <div key={o.id} className="border-t border-[#D9E0E3] pt-2 text-xs space-y-1">
                    <p className="font-semibold text-[#101820]">
                      {state.people[o.recipientPersonId].fullName} · {o.roleTitle}
                    </p>
                    <p className="text-[#52616B]">
                      <span className="tabular-nums">
                        {formatMonthYear(o.startDate, lang)} —{' '}
                        {o.isOngoing ? 'Ongoing' : formatMonthYear(o.endDate, lang)}
                      </span>{' '}
                      ·{' '}
                      <span
                        className={`font-semibold ${
                          o.status === 'accepted' ? 'text-[#35642B]' : 'text-[#8A4B00]'
                        }`}
                      >
                        {offerStatusLabel(o.status)}
                      </span>
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB: REPRESENTATIVES & AUTHORITY */}
      {activeTab === 'settings' && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
            <h1 className="text-base font-semibold text-[#101820]">{t('orgNav.settings')}</h1>
          </div>

          <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00] space-y-1">
            <p className="font-medium">{t('org.adminRoleRestricted')}</p>
            <p>{t('org.simSuspensionNote')}</p>
          </div>

          {projection.organisation.representatives.map((rep) => (
            <div key={rep.personId} className="border-t border-[#D9E0E3] pt-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#101820]">
                  {rep.personName} · {rep.roleTitle}
                </p>
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    rep.authorityStatus === 'active'
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
                  }`}
                >
                  {repStatusLabel(rep.authorityStatus)}
                </span>
              </div>
              <p className="text-[#52616B]">{rep.scopeNote}</p>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    rep.canVerifyRecords
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                  }`}
                >
                  {rep.canVerifyRecords
                    ? t('org.perm.verifyAllowed')
                    : t('org.perm.verifyRestricted')}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    rep.canIssueOffers
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                  }`}
                >
                  {rep.canIssueOffers
                    ? t('org.perm.offerAllowed')
                    : t('org.perm.offerRestricted')}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    rep.canManageRepresentatives
                      ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                      : 'border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B]'
                  }`}
                >
                  {rep.canManageRepresentatives
                    ? t('org.perm.manageAllowed')
                    : t('org.perm.manageRestricted')}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
