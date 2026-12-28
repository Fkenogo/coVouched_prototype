import { REFINE_COPY, presentLabel, experienceText } from '../i18n/passportRefine';
import { ExperienceTotal } from '../components/ExperienceTotal';
import { MonthYearPicker, EndDateField } from '../components/DatePickers';
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Compass,
  Filter,
  FolderKanban,
  Info,
  Layers,
  Lock,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  AvailabilityStatus,
  Country,
  DemoState,
  EffectiveEvidenceCategory,
  EngagementType,
  Language,
  PartnerDraftItem,
  PersonaId,
  PublicSearchFilters,
  projectPartnerWorkspace,
  projectPublicPassport,
  projectPublicSearch,
  publicSkills,
  publicPerson,
} from '../domain';
import { PartnerTab } from '../components/AppShell';
import { PrivateSummaries } from '../components/PrivateSummaries';
import { AttestationBreakdown, EvidenceBadge } from '../components/EvidenceBadge';
import {
  BidReadinessPanel,
  InstitutionalEvaluationWorkspace,
  InstitutionalPartnershipsPanel,
  InstitutionalReportsPanel,
} from './InstitutionalEvaluationWorkspace';
import { formatFullDate, formatMonthYear } from '../i18n/dictionary';

import { formatLocation, formatMatchReason, TrustSummaryLine } from '../components/PublicSummary';
import { ReviewLine, TrustChip } from '../components/TrustChip';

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
  onAddShortlist: (
    partnerOrgId: string,
    passportId: string,
    assignmentLabel: string,
    note?: string
  ) => string | null;
  onRemoveShortlist: (partnerOrgId: string, shortlistId: string) => string | null;
  onSendPartnerEnquiry: (
    partnerOrgId: string,
    toPersonId: Exclude<PersonaId, 'visitor'>,
    purpose: string,
    message: string
  ) => string | null;
  onBackToPersonal: () => void;
  onUpdateState?: (next: DemoState) => void;
  onNotify?: (msg: string) => void;
}

const DEFAULT_FILTERS: PublicSearchFilters = {
  country: 'all',
  sector: 'all',
  skill: 'all',
  availability: 'all',
  evidenceSource: 'all',
};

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
  onAddShortlist,
  onRemoveShortlist,
  onSendPartnerEnquiry,
  onBackToPersonal,
  onUpdateState,
  onNotify,
}) => {
  const partnerOrgs = state.organisations.filter((o) => o.isPartnerWorkspace);
  const authorizedPartner = partnerOrgs.find(
    (o) => projectPartnerWorkspace(state, o.id, state.activePersona).authorized
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    authorizedPartner?.id ?? partnerOrgs[0]?.id ?? 'org-northfield'
  );

  // Discover & Passport detail state inside Partner workspace
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<PublicSearchFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [openedPassportId, setOpenedPassportId] = useState<string | null>(null);
  const [shortlistNoteInput, setShortlistNoteInput] = useState('');
  const [discoverFeedback, setDiscoverFeedback] = useState<string | null>(null);

  // Private Partner Enquiry modal / quick-send state
  const [enquiryTargetPersonId, setEnquiryTargetPersonId] = useState<
    Exclude<PersonaId, 'visitor'> | null
  >(null);
  const [enquiryPurpose, setEnquiryPurpose] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [enquiryFormError, setEnquiryFormError] = useState<string | null>(null);
  const [enquirySuccessMsg, setEnquirySuccessMsg] = useState<string | null>(null);
  const [quickRecipientId, setQuickRecipientId] = useState<Exclude<PersonaId, 'visitor'> | ''>('');

  // Data onboarding sub-view ('drafts' | 'batches')
  const [onboardingView, setOnboardingView] = useState<'drafts' | 'batches'>('drafts');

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

  // Public-only search options & results (reused domain projections)
  const availableOptions = useMemo(() => {
    const sectors = new Set<string>();
    const skills = new Set<string>();
    for (const p of state.passports) {
      if (p.status !== 'active' || p.visibility !== 'public') continue;
      const person = publicPerson(state, state.people[p.ownerId]);
      const sector = lang === 'fr' ? person.sectorFr : person.sectorEn;
      if (sector) sectors.add(sector);
      for (const s of publicSkills(state, person)) skills.add(s);
    }
    return {
      sectors: Array.from(sectors),
      skills: Array.from(skills),
    };
  }, [state.passports, state.people, lang]);

  // Private summaries are listed separately: they are never matched, shortlisted or counted.
  const allPublicPassports = useMemo(
    () => projectPublicSearch(state, '', DEFAULT_FILTERS).filter((x) => x.visibility === 'public'),
    [state]
  );

  // Private summaries are listed separately: they are never matched, shortlisted or counted.
  const filteredPublicResults = useMemo(
    () => projectPublicSearch(state, searchQuery, filters).filter((x) => x.visibility === 'public'),
    [state, searchQuery, filters]
  );

  const openedPassportDetail = useMemo(() => {
    if (!openedPassportId) return null;
    return projectPublicPassport(state, openedPassportId, 'visitor');
  }, [state, openedPassportId]);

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

  const enquiryBadgeClasses = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]';
      case 'declined':
        return 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]';
      case 'ignored':
        return 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]';
      default:
        return 'border-[#B9DCEB] bg-[#EEF6FA] text-[#176480]';
    }
  };

  // Access denied / isolation state without leaking any drafts, shortlists, or enquiries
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
                  ? 'Aucun lot, sélection, demande ni brouillon privé n’est exposé pour cette agence partenaire. Utilisez Daniel Okello pour Northfield Talent Partners.'
                  : 'No partner shortlists, enquiries, batches, or private drafts are exposed. Switch to Daniel Okello for Northfield Talent Partners, or return to Personal.'}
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
  const shortlistByPassportId = new Map(
    partnerProjection.shortlist.map((s) => [s.item.passportId, s.item])
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filters.country !== 'all' ||
    filters.sector !== 'all' ||
    filters.skill !== 'all' ||
    filters.availability !== 'all' ||
    filters.evidenceSource !== 'all';

  const clearDiscoverFilters = () => {
    setSearchQuery('');
    setFilters(DEFAULT_FILTERS);
  };

  const handleToggleShortlist = (passportId: string) => {
    const existing = shortlistByPassportId.get(passportId);
    if (existing) {
      const err = onRemoveShortlist(partnerProjection.partnerOrg.id, existing.id);
      if (!err) {
        setDiscoverFeedback(t('partner.shortlistRemovedToast'));
      }
      return;
    }
    const err = onAddShortlist(
      partnerProjection.partnerOrg.id,
      passportId,
      t('partner.assignmentName'),
      shortlistNoteInput
    );
    if (!err) {
      setShortlistNoteInput('');
      setDiscoverFeedback(t('partner.shortlistAddedToast'));
    }
  };

  const handleOpenEnquiryModal = (personId: Exclude<PersonaId, 'visitor'>) => {
    setEnquiryTargetPersonId(personId);
    setEnquiryPurpose('');
    setEnquiryMessage('');
    setEnquiryFormError(null);
  };

  const handleSubmitEnquiryModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryTargetPersonId) return;
    const err = onSendPartnerEnquiry(
      partnerProjection.partnerOrg.id,
      enquiryTargetPersonId,
      enquiryPurpose,
      enquiryMessage
    );
    if (err) {
      setEnquiryFormError(t(err));
      return;
    }
    setEnquiryTargetPersonId(null);
    setEnquiryPurpose('');
    setEnquiryMessage('');
    setEnquiryFormError(null);
    setEnquirySuccessMsg(t('partner.enquirySentToast'));
  };

  const handleQuickEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRecipientId) return;
    const err = onSendPartnerEnquiry(
      partnerProjection.partnerOrg.id,
      quickRecipientId,
      enquiryPurpose,
      enquiryMessage
    );
    if (err) {
      setEnquiryFormError(t(err));
      return;
    }
    setQuickRecipientId('');
    setEnquiryPurpose('');
    setEnquiryMessage('');
    setEnquiryFormError(null);
    setEnquirySuccessMsg(t('partner.enquirySentToast'));
  };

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
    setOnboardingView('drafts');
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
              setOpenedPassportId(null);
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

      {/* TAB 1: OVERVIEW (Leads with Discover, routes to Saved profiles & Enquiries; Onboarding secondary) */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="inline-block rounded border border-[#D9E0E3] bg-white px-2 py-0.5 text-[11px] font-medium text-[#52616B]">
                {partnerProjection.partnerOrg.name} · {t('partner.agencyBadge')}
              </span>
              <h1 className="mt-1 text-xl font-semibold text-[#101820]">{lang === 'fr' ? 'Vue d’ensemble' : 'Overview'}</h1>
            </div>
          </div>

          {/* Primary Recruitment Value: Lead with Discover + Saved profiles & Enquiries */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl space-y-1.5">
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('partner.overviewLeadTitle')}
                </h2>
                <p className="text-xs leading-relaxed text-[#52616B]">
                  {t('partner.overviewLeadBody')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpenedPassportId(null);
                  onChangeTab('discover');
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white hover:bg-[#125066]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{t('partner.overviewDiscoverCta')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setOpenedPassportId(null);
                  onChangeTab('discover');
                }}
                className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-left hover:border-[#176480]"
              >
                <p className="text-xs text-[#52616B]">{t('partner.overviewPublicCount')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176480]">
                  {allPublicPassports.length}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#176480]">
                  {t('partnerNav.discover')} →
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('saved')}
                className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-left hover:border-[#176480]"
              >
                <p className="text-xs text-[#52616B]">{t('partner.overviewSavedCount')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                  {partnerProjection.shortlist.length}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#176480]">
                  {t('partnerNav.saved')} →
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('enquiries')}
                className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-left hover:border-[#176480]"
              >
                <p className="text-xs text-[#52616B]">{t('partner.overviewEnquiriesCount')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">
                  {partnerProjection.enquiries.length}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#176480]">
                  {t('partnerNav.enquiries')} →
                </p>
              </button>
            </div>

            <div className="flex items-start gap-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#487838]" aria-hidden="true" />
              <span>{t('partner.nonVerifierBoundary')}</span>
            </div>
          </section>

          {/* Secondary Capability: Data Onboarding & Invitations */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="max-w-2xl space-y-1">
                <h2 className="text-sm font-semibold text-[#101820]">
                  {t('partner.overviewSecondaryTitle')}
                </h2>
                <p className="text-xs leading-relaxed text-[#52616B]">
                  {t('partner.overviewSecondaryBody')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onChangeTab('onboarding')}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#F8F8F8]"
                >
                  {t('partnerNav.onboarding')}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTab('invitations')}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#F8F8F8]"
                >
                  {t('partnerNav.invitations')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  setOnboardingView('batches');
                  onChangeTab('onboarding');
                }}
                className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-left hover:border-[#176480]"
              >
                <p className="text-[11px] text-[#52616B]">{t('partner.batchesCount')}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#101820]">
                  {partnerProjection.batches.length}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOnboardingView('drafts');
                  onChangeTab('onboarding');
                }}
                className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-left hover:border-[#176480]"
              >
                <p className="text-[11px] text-[#52616B]">{t('partner.draftsReviewCount')}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#8A4B00]">
                  {draftsNeedingReview.length}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('invitations')}
                className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-left hover:border-[#176480]"
              >
                <p className="text-[11px] text-[#52616B]">{t('partner.invitationsSentCount')}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#101820]">
                  {sentOrPendingInvites.length}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('invitations')}
                className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-left hover:border-[#176480]"
              >
                <p className="text-[11px] text-[#52616B]">{t('partner.retentionCount')}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-[#101820]">
                  {activeDrafts.length}
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#101820]">
                  <Info className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                  <span>{t('partner.roleSummaryTitle')}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#52616B]">
                  {t('partner.roleSummaryBody')}
                </p>
              </div>
              <div className="rounded border border-[#B9DCEB] bg-[#EEF6FA] p-3.5 space-y-1.5">
                <p className="text-xs font-semibold text-[#176480]">{t('partner.exampleTitle')}</p>
                <p className="text-xs leading-relaxed text-[#101820]">{t('partner.exampleBody')}</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: DISCOVER (Reuses public-only search & passport detail + save/enquire actions) */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          {discoverFeedback && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2 text-xs font-medium text-[#35642B]"
            >
              <span>{discoverFeedback}</span>
              <button
                type="button"
                onClick={() => onChangeTab('saved')}
                className="font-semibold underline"
              >
                {t('partnerNav.saved')} →
              </button>
            </div>
          )}

          {enquirySuccessMsg && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2 text-xs font-medium text-[#35642B]"
            >
              <span>{enquirySuccessMsg}</span>
              <button
                type="button"
                onClick={() => onChangeTab('enquiries')}
                className="font-semibold underline"
              >
                {t('partnerNav.enquiries')} →
              </button>
            </div>
          )}

          {openedPassportId && openedPassportDetail ? (
            openedPassportDetail.authorized ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setOpenedPassportId(null)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#176480] hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t('nav.back')}</span>
                </button>

                <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <h1 className="text-xl font-semibold text-[#101820]">
                        {openedPassportDetail.fullName}
                      </h1>
                      <p className="text-sm font-medium text-[#52616B]">
                        {lang === 'fr'
                          ? openedPassportDetail.headlineFr
                          : openedPassportDetail.headlineEn}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatLocation(openedPassportDetail.city, openedPassportDetail.country)}
                        </span>
                        <span aria-hidden="true">·</span>
                        {openedPassportDetail.sectorEn && (
                          <>
                            <span>{lang === 'fr' ? openedPassportDetail.sectorFr : openedPassportDetail.sectorEn}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="font-medium text-[#176480]">
                          {t(`availability.${openedPassportDetail.availability}`)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleShortlist(openedPassportDetail.passportId)}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-medium ${
                          shortlistByPassportId.has(openedPassportDetail.passportId)
                            ? 'border-[#35642B] bg-[#EEF5EC] text-[#35642B]'
                            : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                        }`}
                      >
                        {shortlistByPassportId.has(openedPassportDetail.passportId) ? (
                          <>
                            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{t('partner.removeFromShortlist')}</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-4 w-4" aria-hidden="true" />
                            <span>{t('partner.saveToShortlist')}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEnquiryModal(openedPassportDetail.ownerId)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-[#176480] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#125066]"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>{t('partner.sendPrivateEnquiry')}</span>
                      </button>
                    </div>
                  </div>

                  {!shortlistByPassportId.has(openedPassportDetail.passportId) && (
                    <label className="block text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('partner.shortlistNoteLabel')} ({t('partner.assignmentName')})
                      </span>
                      <input
                        type="text"
                        value={shortlistNoteInput}
                        onChange={(e) => setShortlistNoteInput(e.target.value)}
                        placeholder={
                          lang === 'fr'
                            ? 'Note facultative pour cette mission fictive...'
                            : 'Optional workspace note for this fictional assignment...'
                        }
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 text-xs"
                      />
                    </label>
                  )}

                  <p className="text-sm leading-relaxed text-[#101820]">
                    {lang === 'fr' ? openedPassportDetail.bioFr : openedPassportDetail.bioEn}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#D9E0E3] pt-3 text-xs text-[#52616B]">
                    <ShieldCheck className="h-4 w-4 text-[#487838]" aria-hidden="true" />
                    <span className="tabular-nums font-medium text-[#101820]">
                      <ExperienceTotal months={openedPassportDetail.uniqueMonths} incomplete={openedPassportDetail.monthsIncomplete} lang={lang} />
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t('discover.overlapNote')}</span>
                  </div>

                  <p className="text-xs text-[#52616B]">{t('passport.privateBoundaryNotice')}</p>
                </section>

                {/* Record-level evidence, source, scope & dates */}
                <section className="space-y-3">
                  <h2 className="text-base font-semibold text-[#101820]">
                    {t('passport.workHistory')}
                  </h2>
                  {openedPassportDetail.records.map((item) => {
                    const v = item.activeVersion;
                    return (
                      <article
                        key={item.recordId}
                        className="rounded-lg border border-[#D9E0E3] bg-white p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-[#101820]">{v.roleTitle}</h3>
                            <p className="text-sm font-medium text-[#176480]">{v.organisationName}</p>
                          </div>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <TrustChip lang={lang} status={item.trust} />
                            {item.evidence.needsRenewedConfirmation && (
                              <EvidenceBadge category={item.evidence.primaryCategory} needsReconfirm t={t} />
                            )}
                          </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
                          <span>{t(`engagement.${v.engagementType}`)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatMonthYear(v.startDate, lang)} —{' '}
                            {v.isOngoing
                              ? presentLabel(lang)
                              : formatMonthYear(v.endDate, lang)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatLocation(v.location, v.country)}
                          </span>
                          {item.versionCount > 1 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">v{v.versionNumber}</span>
                            </>
                          )}
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-[#101820]">
                          {v.description}
                        </p>
                        <p className="mt-2 text-xs text-[#52616B]">{v.skills.join(' · ')}</p>

                        <AttestationBreakdown evidence={item.evidence} lang={lang} t={t} />
                      </article>
                    );
                  })}
                </section>

                {openedPassportDetail.qualifications.length > 0 && (
                  <section className="rounded-lg border border-[#D9E0E3] bg-white p-4" data-testid="partner-qualifications">
                    <h2 className="text-base font-semibold text-[#101820]">
                      {lang === 'fr' ? 'Formation et qualifications' : 'Education and qualifications'}
                    </h2>
                    <ul className="mt-2 space-y-2">
                      {openedPassportDetail.qualifications.map((q) => (
                        <li key={q.id} className="text-sm text-[#101820]">
                          <span className="font-semibold">{q.title}</span>
                          <span className="text-[#52616B]"> · {q.institutionName}</span>
                          <span className="mt-1 block">
                            <TrustChip lang={lang} status={q.trust} />
                          </span>
                          <ReviewLine lang={lang} review={q.review} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
                  <h2 className="text-base font-semibold text-[#101820]">{t('passport.skills')}</h2>
                  <p className="mt-2 text-sm text-[#101820]">
                    {openedPassportDetail.skills.join(' · ')}
                  </p>
                  {openedPassportDetail.endorsements.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-[#D9E0E3] pt-3">
                      {openedPassportDetail.endorsements.map((end) => (
                        <div key={end.id} className="text-xs text-[#52616B]">
                          <span className="font-semibold text-[#101820]">{end.skill}</span> ·{' '}
                          <span>{end.endorserName}</span> ·{' '}
                          <span className="tabular-nums">{formatFullDate(end.issuedAt, lang)}</span>
                          <p className="mt-0.5">{end.observedContext}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {openedPassportDetail.recommendations.length > 0 && (
                  <section className="rounded-lg border border-[#D9E0E3] bg-white p-4">
                    <h2 className="text-base font-semibold text-[#101820]">
                      {t('passport.recommendations')}
                    </h2>
                    <div className="mt-3 space-y-3">
                      {openedPassportDetail.recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="border-t border-[#D9E0E3] pt-3 first:border-t-0 first:pt-0"
                        >
                          <p className="text-sm leading-relaxed text-[#101820]">“{rec.body}”</p>
                          <p className="mt-1 text-xs text-[#52616B]">
                            <span className="font-medium text-[#101820]">{rec.authorName}</span> ·{' '}
                            {rec.authorRole} · {rec.context} ·{' '}
                            <span className="tabular-nums">
                              {formatFullDate(rec.issuedAt, lang)}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setOpenedPassportId(null)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#176480]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t('nav.back')}</span>
                </button>
                <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
                  <div className="flex items-start gap-3">
                    <Lock className="mt-0.5 h-5 w-5 text-[#52616B]" aria-hidden="true" />
                    <div>
                      <h1 className="text-base font-semibold text-[#101820]">
                        {t('passport.deniedTitle')}
                      </h1>
                      <p className="mt-1 text-xs text-[#52616B]">{t('passport.deniedBody')}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          ) : (
            <>
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-3">
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold text-[#101820]">
                    {t('partner.discoverTitle')}
                  </h1>
                  <p className="text-xs text-[#52616B]">{t('partner.discoverPrivacyNotice')}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Compass
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52616B]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('discover.searchPlaceholder')}
                      aria-label={t('discover.searchPlaceholder')}
                      className="min-h-[42px] w-full rounded border border-[#D9E0E3] bg-[#F8F8F8] pl-9 pr-3 text-xs text-[#101820] placeholder:text-[#52616B]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    aria-expanded={showFilters}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded border border-[#D9E0E3] bg-white px-4 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
                  >
                    <Filter className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                    <span>{t('discover.filtersTitle')}</span>
                  </button>
                </div>

                {showFilters && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[#D9E0E3] pt-3 sm:grid-cols-2 lg:grid-cols-5">
                    <label className="text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('discover.filterCountry')}
                      </span>
                      <select
                        value={filters.country}
                        onChange={(e) =>
                          setFilters((f) => ({ ...f, country: e.target.value as Country | 'all' }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
                      >
                        <option value="all">{t('discover.all')}</option>
                        <option value="Uganda">Uganda</option>
                        <option value="Kenya">Kenya</option>
                        <option value="Rwanda">Rwanda</option>
                        <option value="Burundi">Burundi</option>
                      </select>
                    </label>

                    <label className="text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('discover.filterSector')}
                      </span>
                      <select
                        value={filters.sector}
                        onChange={(e) => setFilters((f) => ({ ...f, sector: e.target.value }))}
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
                      >
                        <option value="all">{t('discover.all')}</option>
                        {availableOptions.sectors.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('discover.filterSkill')}
                      </span>
                      <select
                        value={filters.skill}
                        onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
                      >
                        <option value="all">{t('discover.all')}</option>
                        {availableOptions.skills.map((sk) => (
                          <option key={sk} value={sk}>
                            {sk}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('discover.filterAvailability')}
                      </span>
                      <select
                        value={filters.availability}
                        onChange={(e) =>
                          setFilters((f) => ({
                            ...f,
                            availability: e.target.value as AvailabilityStatus | 'all',
                          }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
                      >
                        <option value="all">{t('discover.all')}</option>
                        <option value="open_to_consultancy">
                          {t('availability.open_to_consultancy')}
                        </option>
                        <option value="open_to_collaboration">
                          {t('availability.open_to_collaboration')}
                        </option>
                        <option value="open_to_roles">{t('availability.open_to_roles')}</option>
                      </select>
                    </label>

                    <label className="text-xs">
                      <span className="font-medium text-[#52616B]">
                        {t('discover.filterEvidence')}
                      </span>
                      <select
                        value={filters.evidenceSource}
                        onChange={(e) =>
                          setFilters((f) => ({
                            ...f,
                            evidenceSource: e.target.value as EffectiveEvidenceCategory | 'all',
                          }))
                        }
                        className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
                      >
                        <option value="all">{t('discover.all')}</option>
                        <option value="organisation_confirmed">{t('term.orgConfirmed')}</option>
                        <option value="supervisor_confirmed">
                          {t('term.supervisorConfirmed')}
                        </option>
                        <option value="peer_confirmed">{t('term.peerConfirmed')}</option>
                        <option value="self_declared">{t('term.selfDeclared')}</option>
                      </select>
                    </label>
                  </div>
                )}
              </section>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#487838]" aria-hidden="true" />
                  <span>
                    <strong className="tabular-nums text-[#101820]">
                      {filteredPublicResults.length}
                    </strong>{' '}
                    {t('discover.resultsCount')}
                  </span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearDiscoverFilters}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[#D9E0E3] bg-white px-3 py-1 text-xs font-medium text-[#176480]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('discover.clearFilters')}</span>
                  </button>
                )}
              </div>

              {filteredPublicResults.length === 0 ? (
                <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-center">
                  <h2 className="text-base font-semibold text-[#101820]">
                    {t('discover.emptyTitle')}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#52616B]">
                    {t('discover.emptyBody')}
                  </p>
                  <button
                    type="button"
                    onClick={clearDiscoverFilters}
                    className="mt-4 min-h-[40px] rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                  >
                    {t('discover.clearFilters')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {filteredPublicResults.map((item) => {
                    const isSaved = shortlistByPassportId.has(item.passportId);
                    return (
                      <article
                        key={item.passportId}
                        className="flex flex-col justify-between rounded-lg border border-[#D9E0E3] bg-white p-4"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h2 className="text-base font-semibold text-[#101820]">
                                {item.fullName}
                              </h2>
                              <p className="text-xs text-[#52616B]">
                                {lang === 'fr' ? item.headlineFr : item.headlineEn}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-[#176480]">
                              {t(`availability.${item.availability}`)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
                            <span>
                              {[
                                formatLocation(item.city, item.country),
                                lang === 'fr' ? item.sectorFr : item.sectorEn,
                                item.publicRecordCount ? REFINE_COPY[lang].card.records(item.publicRecordCount) : '',
                                item.uniqueMonths || item.monthsIncomplete ? experienceText(item.uniqueMonths, item.monthsIncomplete, lang).total : '',
                              ].filter(Boolean).join(' · ')}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <TrustSummaryLine lang={lang} trust={item.trust} hasPublicClaims={item.hasPublicClaims} />
                          </div>

                          <p className="text-xs text-[#52616B]">
                            <span className="font-medium text-[#101820]">
                              {t('discover.whyMatched')}:
                            </span>{' '}
                            {item.matchReasons.map((m) => formatMatchReason(m, lang)).join(' · ')}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-3">
                          <button
                            type="button"
                            onClick={() => handleToggleShortlist(item.passportId)}
                            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                              isSaved
                                ? 'border-[#35642B] bg-[#EEF5EC] text-[#35642B]'
                                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('partner.savedInShortlist')}</span>
                              </>
                            ) : (
                              <>
                                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('partner.saveToShortlist')}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenedPassportId(item.passportId);
                              setDiscoverFeedback(null);
                            }}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#125066]"
                          >
                            <span>{t('discover.viewPassport')}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              {onUpdateState && <PrivateSummaries state={state} lang={lang} t={t} update={onUpdateState} />}
            </>
          )}
        </div>
      )}

      {/* TAB 3: SAVED PROFILES (Private workspace-scoped shortlist — Proposed for Founder review) */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#F2D3A8] bg-[#FDF4E7] p-4 space-y-1">
            <p className="text-xs font-semibold text-[#8A4B00]">
              {t('partner.proposedBannerTitle')}
            </p>
            <p className="text-xs leading-relaxed text-[#52616B]">
              {t('partner.proposedBannerBody')}
            </p>
          </div>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#D9E0E3] pb-3">
              <div>
                <p className="text-[11px] font-medium text-[#52616B]">
                  {t('partner.assignmentLabel')}
                </p>
                <h1 className="text-base font-semibold text-[#101820]">
                  {t('partner.assignmentName')}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpenedPassportId(null);
                  onChangeTab('discover');
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('partner.overviewDiscoverCta')}</span>
              </button>
            </div>

            {partnerProjection.shortlist.length === 0 ? (
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-6 text-center space-y-2">
                <h2 className="text-sm font-semibold text-[#101820]">
                  {t('partner.shortlistEmptyTitle')}
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#52616B]">
                  {t('partner.shortlistEmptyBody')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpenedPassportId(null);
                    onChangeTab('discover');
                  }}
                  className="mt-2 min-h-[40px] rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                >
                  {t('partner.overviewDiscoverCta')}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {partnerProjection.shortlist.map((entry) => {
                  const detail = entry.publicDetail;
                  return (
                    <article
                      key={entry.item.id}
                      className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-semibold text-[#101820]">
                            {entry.ownerFullName}
                          </h2>
                          {detail ? (
                            <p className="text-xs text-[#52616B]">
                              {[lang === 'fr' ? detail.headlineFr : detail.headlineEn, formatLocation(detail.city, detail.country)]
                                .filter(Boolean)
                                .join(' · ')}{' '}
                              ·{' '}
                              <span className="tabular-nums">
                                <ExperienceTotal months={detail.uniqueMonths} incomplete={detail.monthsIncomplete} lang={lang} />
                              </span>
                            </p>
                          ) : (
                            <p className="text-xs text-[#8A4B00]">
                              {t('partner.savedNotPublicAnymore')}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] tabular-nums text-[#52616B]">
                          {formatFullDate(entry.item.addedAt, lang)}
                        </span>
                      </div>

                      {detail && (
                        <div className="flex flex-wrap gap-1.5">
                          {Array.from(
                            new Set(detail.records.map((r) => r.evidence.primaryCategory))
                          ).map((cat) => (
                            <EvidenceBadge key={cat} category={cat} t={t} />
                          ))}
                        </div>
                      )}

                      {entry.item.note && (
                        <p className="text-xs text-[#101820]">
                          <strong className="text-[#52616B]">
                            {t('partner.shortlistNoteLabel')}:
                          </strong>{' '}
                          {entry.item.note}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2.5">
                        <div className="flex flex-wrap gap-2">
                          {detail && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenedPassportId(detail.passportId);
                                  onChangeTab('discover');
                                }}
                                className="min-h-[38px] rounded border border-[#176480] bg-white px-3 py-1 text-xs font-medium text-[#176480]"
                              >
                                {t('discover.viewPassport')}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEnquiryModal(detail.ownerId)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 py-1 text-xs font-medium text-white"
                              >
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('partner.sendPrivateEnquiry')}</span>
                              </button>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onRemoveShortlist(partnerProjection.partnerOrg.id, entry.item.id)
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#F5C2C0] bg-white px-3 py-1 text-xs font-medium text-[#B42318]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('partner.removeFromShortlist')}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: ENQUIRIES (Purpose-specific private enquiries + candidate response tracking) */}
      {activeTab === 'enquiries' && (
        <div className="space-y-4">
          {enquirySuccessMsg && (
            <div
              role="status"
              className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2 text-xs font-medium text-[#35642B]"
            >
              {enquirySuccessMsg}
            </div>
          )}

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-[#101820]">
                {t('partner.enquiriesTitle')}
              </h1>
              <p className="text-xs text-[#52616B]">{t('partner.enquiriesSubtitle')}</p>
            </div>

            <div className="rounded border border-[#B9DCEB] bg-[#EEF6FA] p-3 text-xs text-[#101820]">
              {t('partner.candidateWalkthroughHint')}
            </div>

            {partnerProjection.enquiries.length === 0 ? (
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-5 text-center space-y-2">
                <h2 className="text-sm font-semibold text-[#101820]">
                  {t('partner.enquiriesEmptyTitle')}
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#52616B]">
                  {t('partner.enquiriesEmptyBody')}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {partnerProjection.enquiries.map((enq) => (
                  <article
                    key={enq.id}
                    className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[#101820]">
                          {enq.toName} · {enq.purpose}
                        </h2>
                        <p className="text-[11px] text-[#52616B]">
                          {t('partner.sentOn')}{' '}
                          <span className="tabular-nums">
                            {formatFullDate(enq.createdAt, lang)}
                          </span>
                          {enq.respondedAt && (
                            <>
                              {' '}
                              · {t('partner.respondedOn')}{' '}
                              <span className="tabular-nums">
                                {formatFullDate(enq.respondedAt, lang)}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${enquiryBadgeClasses(
                          enq.status
                        )}`}
                      >
                        {t(`req.status.${enq.status}`)}
                      </span>
                    </div>
                    <p className="leading-relaxed text-[#101820]">{enq.message}</p>
                    <p className="text-[11px] text-[#52616B]">{t('partner.enquiryPrivacyNotice')}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Quick purpose-specific enquiry composer */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#101820]">
              {t('partner.enquiriesNewQuick')}
            </h2>
            {enquiryFormError && (
              <div
                role="alert"
                className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B42318]"
              >
                {enquiryFormError}
              </div>
            )}
            <form onSubmit={handleQuickEnquirySubmit} className="space-y-3 text-xs">
              <label className="block">
                <span className="font-medium text-[#101820]">{t('partner.selectRecipient')}</span>
                <select
                  value={quickRecipientId}
                  onChange={(e) =>
                    setQuickRecipientId(e.target.value as Exclude<PersonaId, 'visitor'> | '')
                  }
                  required
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                >
                  <option value="">—</option>
                  {allPublicPassports.map((p) => (
                    <option key={p.passportId} value={p.ownerId}>
                      {[p.fullName, lang === 'fr' ? p.headlineFr : p.headlineEn, formatLocation(p.city, p.country)]
                        .filter(Boolean)
                        .join(' — ')}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-medium text-[#101820]">
                  {t('partner.enquiryPurposeLabel')}
                </span>
                <input
                  type="text"
                  required
                  value={enquiryPurpose}
                  onChange={(e) => setEnquiryPurpose(e.target.value)}
                  placeholder={
                    lang === 'fr'
                      ? 'ex. Mission de terrain santé communautaire Q1'
                      : 'e.g. Q1 Regional Community Health Logistics Brief'
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                />
              </label>

              <label className="block">
                <span className="font-medium text-[#101820]">
                  {t('partner.enquiryMessageLabel')}
                </span>
                <textarea
                  required
                  rows={3}
                  value={enquiryMessage}
                  onChange={(e) => setEnquiryMessage(e.target.value)}
                  className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-2 text-xs"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#52616B]">
                  {t('partner.enquiryPrivacyNotice')}
                </span>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('partner.sendPrivateEnquiry')}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 5: DATA ONBOARDING (Authorised batch staging + Draft review & duplicate resolution) */}
      {activeTab === 'onboarding' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold text-[#101820]">
                {t('partner.onboardingTabTitle')}
              </h1>
              <p className="text-xs text-[#52616B]">{t('partner.candidateJourneyNote')}</p>
            </div>

            <div className="inline-flex rounded border border-[#D9E0E3] bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setOnboardingView('drafts')}
                className={`min-h-[36px] rounded px-3 py-1 font-medium ${
                  onboardingView === 'drafts'
                    ? 'bg-[#176480] text-white'
                    : 'text-[#52616B] hover:text-[#101820]'
                }`}
              >
                {t('partner.onboardingSubDrafts')}
              </button>
              <button
                type="button"
                onClick={() => setOnboardingView('batches')}
                className={`min-h-[36px] rounded px-3 py-1 font-medium ${
                  onboardingView === 'batches'
                    ? 'bg-[#176480] text-white'
                    : 'text-[#52616B] hover:text-[#101820]'
                }`}
              >
                {t('partner.onboardingSubBatches')}
              </button>
            </div>
          </div>

          {onboardingView === 'batches' ? (
            <div className="space-y-4">
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('partner.wizardTitle')}
                </h2>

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

                {wizardStep === 1 && (
                  <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                    <h3 className="text-sm font-semibold text-[#101820]">
                      {t('partner.consentTitle')}
                    </h3>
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

                {wizardStep === 2 && (
                  <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                    <h3 className="text-sm font-semibold text-[#101820]">
                      {t('partner.selectSource')}
                    </h3>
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

                {wizardStep === 3 && (
                  <div className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#101820]">{t('cv.draftPanel')}</h3>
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
                      <MonthYearPicker
                        id="partner-startDate"
                        lang={lang}
                        label={t('form.startDate')}
                        value={wizardRecord.startDate}
                        maxYear={new Date().getFullYear()}
                        onChange={(v) =>
                            setWizardRecord((r) => ({ ...r, startDate: v }))}
                      />
                      <EndDateField
                        id="partner-endDate"
                        lang={lang}
                        label={t('form.endDate')}
                        endDate={wizardRecord.endDate ?? ''}
                        isOngoing={wizardRecord.isOngoing}
                        maxYear={new Date().getFullYear()}
                        onChange={(next) => setWizardRecord((r) => ({ ...r, ...next }))}
                      />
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

                {wizardStep === 4 && (
                  <div className="space-y-2.5 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-4 text-xs">
                    <h3 className="text-sm font-semibold text-[#101820]">{t('partner.step4')}</h3>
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

                {wizardStep === 5 && (
                  <div className="space-y-2 rounded border border-[#176480] bg-[#EEF6FA] p-4 text-xs">
                    <p className="font-semibold text-[#176480]">{t('partner.step5')}</p>
                    <p>
                      <strong>{lang === 'fr' ? 'Lot :' : 'Cohort:'}</strong> {batchTitle}
                    </p>
                    <p>
                      <strong>{lang === 'fr' ? 'Consentement :' : 'Consent:'}</strong>{' '}
                      {consentBasis}
                    </p>
                    <p>
                      <strong>{lang === 'fr' ? 'Rôle extrait :' : 'Extracted role:'}</strong>{' '}
                      {wizardRecord.roleTitle} — {wizardRecord.organisationName} (
                      {wizardRecord.startDate}–{wizardRecord.endDate ?? presentLabel(lang)})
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
                    onClick={() =>
                      setWizardStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : s))
                    }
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
                <h2 className="text-sm font-semibold text-[#101820]">
                  {t('partner.existingBatches')}
                </h2>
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
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section className="space-y-2 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#101820]">
                    {t('partner.draftsTitle')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOnboardingView('batches')}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#176480] bg-white px-2.5 py-1 text-[11px] font-medium text-[#176480]"
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('partner.wizardTitle')}</span>
                  </button>
                </div>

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
                        <h3 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
                          <FolderKanban className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                          <span>
                            {activeDraft.intendedName} ({activeDraft.intendedEmail})
                          </span>
                        </h3>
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

                    {activeDraft.duplicateStatus === 'unresolved_duplicate' && (
                      <div className="space-y-3 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3.5 text-xs">
                        <div className="flex items-center gap-2 font-semibold text-[#8A4B00]">
                          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{t('partner.compareDuplicate')}</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded border border-[#D9E0E3] bg-white p-3 space-y-1">
                            <p className="font-semibold text-[#101820]">
                              {activeDraft.intendedName}
                            </p>
                            <p className="text-[#52616B]">{activeDraft.sourceLabel}</p>
                            {activeDraft.extractedRecords[0] && (
                              <p className="text-[#101820]">
                                {activeDraft.extractedRecords[0].roleTitle} ·{' '}
                                {activeDraft.extractedRecords[0].startDate}–
                                {activeDraft.extractedRecords[0].endDate ?? presentLabel(lang)}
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
                                  {duplicateCounterpart.extractedRecords[0].endDate ?? presentLabel(lang)}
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
                              <span className="font-medium text-[#52616B]">
                                {t('form.roleTitle')}
                              </span>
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
                              <span className="font-medium text-[#52616B]">
                                {t('form.organisation')}
                              </span>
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
                              <span className="font-medium text-[#52616B]">
                                {t('form.engagementType')}
                              </span>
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
                            <EndDateField
                              id={`partner-endDate-${rec.tempId}`}
                              lang={lang}
                              label={t('form.endDate')}
                              endDate={rec.endDate ?? ''}
                              isOngoing={rec.isOngoing}
                              maxYear={new Date().getFullYear()}
                              onChange={(next) => onUpdateDraftRecord(activeDraft.id, rec.tempId, next)}
                            />
                          </div>

                          <label className="block">
                            <span className="font-medium text-[#52616B]">
                              {t('form.description')}
                            </span>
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
        </div>
      )}

      {/* TAB 6: INVITATIONS & RETENTION (Zero exposed tokens in operator UI, blocked actions explained, confirmed deletion) */}
      {activeTab === 'invitations' && (
        <div className="space-y-5">
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-3">
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-[#101820]">
                {t('partner.invitationsSectionTitle')}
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
                              setOnboardingView('drafts');
                              onChangeTab('onboarding');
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

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#101820]">
              {t('partner.retentionSectionTitle')}
            </h2>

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
        </div>
      )}

      {/* Recruitment Agency: client assignments and shared five-step evaluation workflow */}
      {activeTab === 'assignments' && (
        <InstitutionalEvaluationWorkspace
          state={state}
          lang={lang}
          actor={state.activePersona}
          orgId={partnerProjection.partnerOrg.id}
          workspaceType="recruitment"
          onUpdateState={onUpdateState ?? (() => undefined)}
          onNotify={onNotify ?? (() => undefined)}
        />
      )}

      {activeTab === 'reports' && (
        <div className="space-y-4">
          <InstitutionalReportsPanel
            state={state}
            lang={lang}
            actor={state.activePersona}
            assignmentId=""
            orgId={partnerProjection.partnerOrg.id}
            workspaceType="recruitment"
            onUpdateState={onUpdateState}
            onNotify={onNotify ?? (() => undefined)}
          />
        </div>
      )}

      {activeTab === 'partnerships' && (
        <InstitutionalPartnershipsPanel
          state={state}
          lang={lang}
          actor={state.activePersona}
          assignmentId=""
          orgId={partnerProjection.partnerOrg.id}
          workspaceType="recruitment"
          onUpdateState={onUpdateState}
          onNotify={onNotify ?? (() => undefined)}
        />
      )}

      {/* Purpose-specific Private Enquiry Modal (from Discover or Saved profiles) */}
      {enquiryTargetPersonId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('partner.enquiryModalTitle')}
        >
          <div className="w-full max-w-md rounded-t-2xl border border-[#D9E0E3] bg-white p-5 md:rounded-xl">
            <form onSubmit={handleSubmitEnquiryModal} className="space-y-4">
              <div>
                <p className="text-[11px] font-medium text-[#52616B]">
                  {partnerProjection.partnerOrg.name} · {t('partner.agencyBadge')}
                </p>
                <h2 className="text-base font-semibold text-[#101820]">
                  {t('partner.enquiryModalTitle')} — {state.people[enquiryTargetPersonId].fullName}
                </h2>
              </div>

              {enquiryFormError && (
                <div
                  role="alert"
                  className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B42318]"
                >
                  {enquiryFormError}
                </div>
              )}

              <p className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs text-[#52616B]">
                {t('partner.enquiryPrivacyNotice')}
              </p>

              <label className="block text-xs">
                <span className="font-medium text-[#101820]">
                  {t('partner.enquiryPurposeLabel')}
                </span>
                <input
                  type="text"
                  required
                  value={enquiryPurpose}
                  onChange={(e) => setEnquiryPurpose(e.target.value)}
                  placeholder={
                    lang === 'fr'
                      ? 'ex. Mission de coordination terrain 3 mois'
                      : 'e.g. Q1 Great Lakes Community Health Field Brief'
                  }
                  className="mt-1 min-h-[42px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-xs"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#101820]">
                  {t('partner.enquiryMessageLabel')}
                </span>
                <textarea
                  required
                  rows={3}
                  value={enquiryMessage}
                  onChange={(e) => setEnquiryMessage(e.target.value)}
                  className="mt-1 w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-xs"
                />
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEnquiryTargetPersonId(null)}
                  className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-4 py-1.5 text-xs font-medium"
                >
                  {t('form.cancel')}
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('partner.sendPrivateEnquiry')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
