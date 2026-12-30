import React, { useState } from 'react';
import { ExperienceTotal } from '../components/ExperienceTotal';
import { presentLabel, experienceText } from '../i18n/passportRefine';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Plus,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  DemoState,
  Language,
  PersonaId,
  VisibilityLevel,
  WorkRecord,
  WorkRecordInput,
  getActiveVersion,
  ownerSkillSuggestions,
  hasPersonalPassport,
  projectOwnerPassport,
  isEmployer,
  requestOrganisationVerification,
  uniqueSkills,
} from '../domain';
import { EvidenceBlock } from '../components/EvidenceBlock';
import { PassportManagePanel } from './creation/PassportManagePanel';
import { AttestationBreakdown, EvidenceBadge } from '../components/EvidenceBadge';
import { WorkRecordFormModal } from '../components/WorkRecordFormModal';
import { ContributionSummary, FieldScopeList } from '../components/Contribution';
import { ScopeField, VerifierRelationship, SCOPE_FIELDS, confirmableFields, fieldLabel, fieldStatuses, sourceLabel } from '../domain';
import { formatMonthYear } from '../i18n/dictionary';
import {
  ActivationPreviewModal,
  BuildPassportCard,
  InvitationStatusList,
  TrustExplainer,
} from '../components/PassportOnboarding';

interface MyPassportViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onSelectPersona: (id: Exclude<PersonaId, 'visitor'>) => void;
  apply: (fn: (s: DemoState) => DemoState) => void;
  onAddRecord: (input: WorkRecordInput) => void;
  onEditRecord: (recordId: string, input: WorkRecordInput) => void;
  onRemoveRecord: (recordId: string) => void;
  onToggleRecordVisibility: (recordId: string, visibility: VisibilityLevel) => void;
  onActivatePassport: (visibility: VisibilityLevel) => void;
  onInviteVerifier: (params: {
    recordId: string;
    intendedVerifierId: Exclude<PersonaId, 'visitor'>;
    sourceType: 'organisation' | 'supervisor_client' | 'peer';
    relationshipLabel: string;
    scopeFields: ScopeField[];
    relationship?: VerifierRelationship;
    expiresAt: string;
  }) => void;
  onRespondOffer: (offerId: string, accept: boolean) => void;
  onNavigateCvImport: () => void;
  onNavigatePartnerClaim: () => void;
  onPreview: (passportId: string) => void;
  onShare: () => void;
  /** The one qualifications and credentials list. */
  qualifications?: React.ReactNode;
}

export const MyPassportView: React.FC<MyPassportViewProps> = ({
  state,
  lang,
  t,
  onSelectPersona,
  apply,
  onAddRecord,
  onEditRecord,
  onRemoveRecord,
  onToggleRecordVisibility,
  onActivatePassport,
  onInviteVerifier,
  onRespondOffer,
  onNavigateCvImport,
  onNavigatePartnerClaim,
  onPreview,
  onShare,
  qualifications,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<WorkRecord | null>(null);
  const [inviteRecord, setInviteRecord] = useState<WorkRecord | null>(null);
  const [showActivationPreview, setShowActivationPreview] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [editVersionNotice, setEditVersionNotice] = useState(false);

  // Verifier invite form state
  const [verifierId, setVerifierId] = useState<Exclude<PersonaId, 'visitor'>>('mariam');
  const [sourceType, setSourceType] = useState<'organisation' | 'supervisor_client' | 'peer'>(
    'supervisor_client'
  );
  const [relLabel, setRelLabel] = useState('Former programme supervisor');
  const [scopeFields, setScopeFields] = useState<ScopeField[]>(['roleTitle', 'organisationName', 'dates']);
  const [supervisorOrClient, setSupervisorOrClient] = useState<'supervisor' | 'client' | ''>('supervisor');

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 space-y-4">
        <h1 className="text-xl font-semibold text-[#101820]">{t('term.createPassport')}</h1>
        <p className="text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Choisissez un profil de démonstration pour créer ou gérer un passeport professionnel (essayez Jeanne Habimana pour démarrer sans passeport actif).'
            : 'Choose a demo persona to create or manage a Work Passport (try Jeanne Habimana to start from zero without an active passport).'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectPersona('jeanne')}
            className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]"
          >
            Jeanne Habimana ({lang === 'fr' ? 'Nouvelle inscrite' : 'New registrant'})
          </button>
          <button
            type="button"
            onClick={() => onSelectPersona('aline')}
            className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820]"
          >
            Aline Ndayizeye (Burundi)
          </button>
        </div>
      </div>
    );
  }

  if (!hasPersonalPassport(state, state.activePersona)) {
    return (
 <div className="space-y-4">
      <div data-testid="no-personal-passport" className="rounded-lg border border-[#D9E0E3] bg-white p-5 md:p-6 space-y-2">
        <h1 className="text-lg font-semibold text-[#101820]">
          {lang === 'fr' ? 'Aucun passeport professionnel personnel' : 'No personal Work Passport'}
        </h1>
        <p className="text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Aucun passeport personnel n’a été créé pour ce profil. Vos autres espaces de travail restent accessibles depuis le menu du compte.'
            : 'No personal passport has been created for this profile. Your other workspaces are still available from the account menu.'}
        </p>
      </div>
      {qualifications}
      </div>
    );
  }

  const projection = projectOwnerPassport(state, state.activePersona);
  const pendingOffers = state.orgIssuedOffers.filter(
    (o) => o.recipientPersonId === state.activePersona && o.status === 'pending_acceptance'
  );

  // Details collected in the guided creation journey can be managed only by their owner.
  const ownsDraft = state.passportDraft?.ownerId === state.activePersona;
  const skillSuggestions = ownerSkillSuggestions(state, state.activePersona, lang);
  const skills = uniqueSkills([...projection.person.skills, ...projection.records.flatMap((r) => r.activeVersion.skills ?? [])]);
  const action = 'inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3.5 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]';

  const toggleScopeField = (field: ScopeField) => {
    setScopeFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Passport status */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-[#101820]">{projection.person.fullName}</h1>
            <p className="text-sm text-[#52616B]">
              {lang === 'fr' ? projection.person.headlineFr : projection.person.headlineEn}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
              <span>
                {t('myPassport.statusLabel')}:{' '}
                <strong className="text-[#101820]">
                  {projection.passport.status === 'active'
                    ? t('myPassport.status.active')
                    : lang === 'fr' ? 'Brouillon (pas encore public)' : 'Draft (not public yet)'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('myPassport.visibilityLabel')}:{' '}
                <strong className="text-[#101820]">
                  {projection.passport.status !== 'active'
                    ? lang === 'fr' ? 'Privé (brouillon)' : 'Private (draft)'
                    : projection.passport.visibility === 'public' ? t('term.public') : t('term.private')}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                <ExperienceTotal months={projection.uniqueMonths} incomplete={projection.monthsIncomplete} lang={lang} />
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[#176480] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#125066]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('myPassport.addRecord')}</span>
            </button>
            <button
              type="button"
              onClick={onNavigateCvImport}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3.5 py-2 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#176480]" aria-hidden="true" />
              <span>{t('nav.cvImport')}</span>
            </button>
            {projection.passport.status === 'active' && (
              <>
                <button type="button" data-testid="preview-passport" onClick={() => onPreview(projection.passport.id)} className={action}>{lang === 'fr' ? 'Aperçu du passeport' : 'Preview passport'}</button>
                <button type="button" data-testid="share-passport" onClick={onShare} className={action}>{lang === 'fr' ? 'Partager le passeport' : 'Share passport'}</button>
              </>
            )}
          </div>
        </div>

        {/* Pre-activation: build, preview, then explicitly choose visibility */}
        {projection.passport.status !== 'active' && (
          <BuildPassportCard
            lang={lang}
            recordCount={projection.records.length}
            onAdd={() => setShowAddModal(true)}
            onImport={onNavigateCvImport}
            onPreview={() => setShowActivationPreview(true)}
            onClaim={onNavigatePartnerClaim}
          />
        )}
      </section>

      <nav aria-label={lang === 'fr' ? 'Catégories du passeport' : 'Passport categories'} className="flex flex-wrap gap-2" data-testid="passport-categories">
        {([
          ['work', 'Work experience', 'Expérience professionnelle'],
          ['qualifications', 'Qualifications', 'Qualifications'],
          ['qualifications', 'Professional credentials', 'Titres professionnels'],
          ['skills', 'Skills', 'Compétences'],
          ['recommendations', 'Recommendations', 'Recommandations'],
        ] as const).map(([id, en, fr]) => (
          <button key={en} type="button" onClick={() => document.getElementById(`passport-${id}`)?.scrollIntoView({ behavior: 'smooth' })} className="min-h-[40px] rounded-full border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820]">
            {lang === 'fr' ? fr : en}
          </button>
        ))}
      </nav>

      {editVersionNotice && (
        <div
          role="status"
          className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-4 py-2.5 text-xs font-medium text-[#8A4B00]"
        >
          {t('evidence.needsReconfirm')} — {t('evidence.reason.historicalVersion')}
        </div>
      )}

      {/* Pending Organisation-issued Offers */}
      {pendingOffers.length > 0 && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#101820]">{t('myPassport.pendingOffers')}</h2>
          {pendingOffers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-[#101820]">
                  {offer.roleTitle} — {offer.orgName}
                </p>
                <p className="text-xs text-[#52616B]">
                  {formatMonthYear(offer.startDate, lang)} — {offer.isOngoing ? presentLabel(lang) : formatMonthYear(offer.endDate, lang)} ·{' '}
                  {offer.location}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onRespondOffer(offer.id, true)}
                  className="min-h-[40px] rounded bg-[#35642B] px-3 py-1.5 text-xs font-medium text-white"
                >
                  {t('myPassport.acceptOffer')}
                </button>
                <button
                  type="button"
                  onClick={() => onRespondOffer(offer.id, false)}
                  className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52616B]"
                >
                  {t('myPassport.declineOffer')}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {ownsDraft && projection.passport.status === 'active' && (
        <PassportManagePanel state={state} lang={lang} t={t} apply={apply} />
      )}

      <TrustExplainer lang={lang} />

      {/* Work Records List */}
      <section id="passport-work" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#101820]">{t('passport.workHistory')}</h2>
          <span className="text-xs text-[#52616B]">{t('discover.overlapNote')}</span>
        </div>

        {projection.records.length === 0 ? (
          <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-center space-y-3">
            <p className="text-sm text-[#52616B]">{t('myPassport.emptyBody')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white"
              >
                {t('myPassport.startManual')}
              </button>
              <button
                type="button"
                onClick={onNavigateCvImport}
                className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820]"
              >
                {t('myPassport.startCv')}
              </button>
            </div>
          </div>
        ) : (
          projection.records.map(({ record, activeVersion, evidence }) => (
            <article key={record.id} className="rounded-lg border border-[#D9E0E3] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#101820]">
                    {activeVersion.roleTitle}
                  </h3>
                  <p className="text-sm font-medium text-[#176480]">
                    {activeVersion.organisationName}
                  </p>
                </div>
                <EvidenceBadge
                  category={evidence.primaryCategory}
                  needsReconfirm={evidence.needsRenewedConfirmation}
                  t={t}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52616B]">
                <span>{t(`engagement.${activeVersion.engagementType}`)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {formatMonthYear(activeVersion.startDate, lang)} —{' '}
                  {activeVersion.isOngoing
                    ? presentLabel(lang)
                    : formatMonthYear(activeVersion.endDate, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeVersion.location}, {activeVersion.country}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">v{activeVersion.versionNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#101820]">
                  {record.visibility === 'public' ? t('term.public') : t('term.private')}
                </span>
              </div>

              <details className="mt-2" data-testid="record-details">
              <summary className="min-h-[36px] cursor-pointer text-xs font-semibold text-[#176480]">{lang === 'fr' ? 'Détails et confirmation' : 'Details and confirmation'}</summary>
              <p className="mt-2 text-sm leading-relaxed text-[#101820]">
                {activeVersion.description}
              </p>
              <ContributionSummary lang={lang} value={activeVersion} />
              <FieldScopeList
                lang={lang}
                statuses={fieldStatuses(state, record)}
                documentSupplied={state.passportDraft?.evidence.some((e) => e.linkedType === 'work_record' && e.linkedId === record.id)}
              />

              <AttestationBreakdown evidence={evidence} lang={lang} t={t} />
              {ownsDraft && (
                <EvidenceBlock state={state} lang={lang} apply={apply} linkedType="work_record" linkedId={record.id} />
              )}
              <InvitationStatusList
                lang={lang}
                invitations={state.invitations.filter((i) => i.recordId === record.id)}
              />
              </details>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#D9E0E3] pt-3">
                <button
                  type="button"
                  onClick={() => setEditingRecord(record)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                  <span>{t('myPassport.editRecord')}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onToggleRecordVisibility(
                      record.id,
                      record.visibility === 'public' ? 'private' : 'public'
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
                >
                  {record.visibility === 'public' ? (
                    <EyeOff className="h-3.5 w-3.5 text-[#52616B]" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                  )}
                  <span>
                    {record.visibility === 'public'
                      ? `${t('term.private')}`
                      : `${t('term.public')}`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={projection.passport.status !== 'active'}
                  onClick={() => setInviteRecord(record)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('myPassport.inviteVerifier')}</span>
                </button>

                {confirmRemoveId === record.id ? (
                  <span className="inline-flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[#B42318]">
                      {lang === 'fr' ? 'Supprimer cet élément ?' : 'Delete this record?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveRecord(record.id);
                        setConfirmRemoveId(null);
                      }}
                      className="min-h-[40px] rounded bg-[#B42318] px-3 py-1.5 font-medium text-white"
                    >
                      {lang === 'fr' ? 'Supprimer' : 'Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveId(null)}
                      className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 font-medium text-[#101820]"
                    >
                      {t('form.cancel')}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveId(record.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52616B] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'fr' ? 'Supprimer' : 'Delete'}</span>
                  </button>
                )}
              </div>
              {projection.passport.status !== 'active' && (
                <p className="mt-2 text-xs text-[#52616B]">
                  {lang === 'fr'
                    ? 'Vous pourrez demander une confirmation de cet élément après l’activation de votre passeport.'
                    : 'You can ask someone to confirm this record once your passport is active.'}
                </p>
              )}
            </article>
          ))
        )}
      </section>

      <div id="passport-qualifications">{qualifications}</div>

      <section id="passport-skills" data-testid="passport-skills" className="space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-4">
        <h2 className="text-base font-semibold text-[#101820]">{lang === 'fr' ? 'Compétences' : 'Skills'}</h2>
        {skills.length === 0 ? (
          <p className="text-xs text-[#52616B]">{lang === 'fr' ? 'Aucune compétence ajoutée.' : 'No skills added.'}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">{skills.map((x) => <li key={x} className="rounded-full bg-[#EEF6FA] px-2.5 py-1 text-xs font-medium text-[#125066]">{x}</li>)}</ul>
        )}
      </section>

      <section id="passport-recommendations" data-testid="passport-recommendations" className="space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-4">
        <h2 className="text-base font-semibold text-[#101820]">{lang === 'fr' ? 'Recommandations' : 'Recommendations'}</h2>
        {projection.recommendations.length === 0 && <p className="text-xs text-[#52616B]">{lang === 'fr' ? 'Aucune recommandation pour le moment.' : 'No recommendations yet.'}</p>}
        {projection.recommendations.map((r) => (
          <div key={r.id} className="border-t border-[#D9E0E3] pt-2 text-xs">
            <p className="font-semibold text-[#101820]">{r.authorName} · {r.authorRole}</p>
            <p className="text-[#3A4953]">{r.body}</p>
            <p className="text-[#52616B]">{r.context} · {r.visibility === 'public' ? t('term.public') : t('term.private')}</p>
          </div>
        ))}
      </section>

      {/* Add / Edit Record Modals */}
      {showAddModal && (
        <WorkRecordFormModal
          lang={lang}
          title={t('myPassport.addRecord')}
          organisations={state.organisations}
          skillSuggestions={skillSuggestions}
          initialValue={{ country: projection.person.country, sector: projection.person.sectorEn }}
          onSubmit={(input) => {
            onAddRecord(input);
            setShowAddModal(false);
          }}
          onClose={() => setShowAddModal(false)}
          t={t}
        />
      )}

      {editingRecord && (
        <WorkRecordFormModal
          lang={lang}
          title={t('myPassport.editRecord')}
          isEditing
          organisations={state.organisations}
          skillSuggestions={skillSuggestions}
          initialValue={{
            ...getActiveVersion(editingRecord),
            visibility: editingRecord.visibility,
          }}
          onSubmit={(input) => {
            onEditRecord(editingRecord.id, input);
            setEditingRecord(null);
            setEditVersionNotice(true);
          }}
          onClose={() => setEditingRecord(null)}
          t={t}
        />
      )}

      {/* Preview & Activation Modal */}
      {showActivationPreview && (
        <ActivationPreviewModal
          lang={lang}
          person={projection.person}
          records={projection.records.map(({ record, activeVersion }) => ({
            record,
            version: activeVersion,
          }))}
          engagementLabel={(type) => t(`engagement.${type}`)}
          onToggleRecord={onToggleRecordVisibility}
          onConfirm={(visibility) => {
            onActivatePassport(visibility);
            setShowActivationPreview(false);
          }}
          onClose={() => setShowActivationPreview(false)}
        />
      )}

      {/* Invite Verifier Modal */}
      {inviteRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onInviteVerifier({
                recordId: inviteRecord.id,
                intendedVerifierId: verifierId,
                sourceType,
                relationshipLabel: relLabel,
                scopeFields: confirmableFields(getActiveVersion(inviteRecord), scopeFields),
                relationship: sourceType === 'supervisor_client' ? supervisorOrClient || undefined : sourceType === 'peer' ? 'peer' : 'organisation',
                expiresAt: '2027-02-01',
              });
              setInviteRecord(null);
            }}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-[#D9E0E3] bg-white p-5 md:rounded-xl space-y-4"
          >
            <h2 className="text-base font-semibold text-[#101820]">
              {t('myPassport.inviteVerifier')} — {getActiveVersion(inviteRecord).roleTitle}
            </h2>
            <p className="rounded border border-[#BCD8E5] bg-[#EEF6FA] px-3 py-2 text-xs text-[#125066]">
              {lang === 'fr'
                ? 'Cette demande concerne uniquement cet élément. La personne ne confirme que ce qu’elle connaît, et peut refuser ou demander des précisions. Une simple relation professionnelle ne vérifie rien.'
                : 'This request is only about this one record. The person confirms only what they personally know, and can decline or ask for clarification. A professional connection alone verifies nothing.'}
            </p>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{lang === 'fr' ? 'Personne vérificatrice' : 'Verifier persona'}</span>
              <select
                value={verifierId}
                onChange={(e) =>
                  setVerifierId(e.target.value as Exclude<PersonaId, 'visitor'>)
                }
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
              >
                {(['mariam', 'grace', 'samuel', 'kevin', 'bank-evaluator'] as const)
                  .filter((id) => id !== state.activePersona)
                  .map((id) => (
                    <option key={id} value={id}>
                      {state.people[id].fullName}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{lang === 'fr' ? 'Source de la confirmation' : 'Evidence source'}</span>
              <select
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as 'organisation' | 'supervisor_client' | 'peer')
                }
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
              >
                <option value="supervisor_client">{lang === 'fr' ? 'Superviseur ou client' : 'Supervisor or client'}</option>
                <option value="peer">{sourceLabel('peer_vouched', lang)}</option>
                <option value="organisation">{sourceLabel('organisation_vouched', lang)}</option>
              </select>
            </label>
            {sourceType === 'organisation' && (
              <div className="space-y-2 rounded border border-[#D9E0E3] p-3 text-xs" data-testid="send-to-organisation">
                <p className="text-[#52616B]">{lang === 'fr' ? 'Ou envoyez cet élément à l’organisation elle-même : seul un représentant autorisé pourra donner une confirmation officielle. L’organisation ne voit que cet élément.' : 'Or send this record to the organisation itself: only an authorised representative can give an official confirmation. The organisation sees only this record.'}</p>
                {state.organisations.filter((o) => isEmployer(state, o.id) && o.claimStatus === 'approved' && o.id === getActiveVersion(inviteRecord).organisationId && (inviteRecord.sharedWithOrgIds.includes(o.id) || !requestOrganisationVerification(state, state.activePersona, inviteRecord.id, o.id).error)).map((o) => (
                  <button key={o.id} type="button" data-testid={`send-to-${o.id}`} className="min-h-[40px] rounded border border-[#176480] px-3 font-medium text-[#176480] disabled:opacity-40"
                    disabled={state.activePersona === 'visitor' || inviteRecord.sharedWithOrgIds?.includes(o.id)}
                    onClick={() => { apply((s) => requestOrganisationVerification(s, s.activePersona, inviteRecord.id, o.id).nextState); setInviteRecord(null); }}>
                    {inviteRecord.sharedWithOrgIds?.includes(o.id) ? (lang === 'fr' ? `Déjà envoyé à ${o.name}` : `Already sent to ${o.name}`) : lang === 'fr' ? `Envoyer à ${o.name}` : `Send to ${o.name}`}
                  </button>
                ))}
              </div>
            )}
            {sourceType === 'supervisor_client' && (
              <label className="block text-sm">
                <span className="font-medium text-[#101820]">{lang === 'fr' ? 'Sa relation avec ce travail' : 'Their relationship to this work'}</span>
                <select
                  data-testid="verifier-relationship"
                  value={supervisorOrClient}
                  onChange={(e) => setSupervisorOrClient(e.target.value as 'supervisor' | 'client' | '')}
                  className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
                >
                  <option value="supervisor">{lang === 'fr' ? 'Superviseur' : 'Supervisor'}</option>
                  <option value="client">{lang === 'fr' ? 'Client' : 'Client'}</option>
                  <option value="">{lang === 'fr' ? 'Non précisé' : 'Not stated'}</option>
                </select>
              </label>
            )}
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{lang === 'fr' ? 'Contexte de la relation' : 'Relationship context'}</span>
              <input
                type="text"
                value={relLabel}
                onChange={(e) => setRelLabel(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm"
              />
            </label>
            <div className="space-y-1.5 text-xs">
              <p className="font-medium text-[#101820]">{lang === 'fr' ? 'Champs à confirmer :' : 'Fields to confirm:'}</p>
              <div className="flex flex-wrap gap-2">
                {confirmableFields(getActiveVersion(inviteRecord), SCOPE_FIELDS).map((f) => (
                  <label key={f} className="inline-flex min-h-[32px] items-center gap-1.5">
                    <input type="checkbox" checked={scopeFields.includes(f)} onChange={() => toggleScopeField(f)} />
                    <span>{fieldLabel(f, lang)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInviteRecord(null)}
                className="min-h-[44px] rounded border border-[#D9E0E3] px-4 py-2 text-sm"
              >
                {t('form.cancel')}
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t('myPassport.inviteVerifier')}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
