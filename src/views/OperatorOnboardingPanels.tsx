import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  OperatorTab,
  ReportingPeriod,
  canOperate,
  getExtendedOperations,
  getOperatorAnalytics,
  getOrganisationClassification,
  getOrganisationClassificationLabel,
  hasPartnerRelationship,
  isOperatorPersona,
  isPartnerOperationalAccessBlocked,
} from '../domain';
import {
  btnCls,
  btnSecondaryCls,
  ConfirmCheckbox,
  formatRate,
  inputCls,
  L,
  mutedCls,
  Notice,
  panelCls,
  PanelProps,
  StatusBadge,
  tinyCls,
  titleCls,
} from './OperatorShared';

function AssistAction({
  targetType,
  targetId,
  state,
  lang,
  actor,
  execute,
}: PanelProps & { targetType: 'person' | 'organisation' | 'partner'; targetId: string }) {
  const canAssist = canOperate(state, actor, 'onboarding.assist');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  if (!canAssist) {
    return <span className={tinyCls}>{L(lang, 'Read-only: no onboarding action permission.', 'Lecture seule : aucune autorisation d’action d’intégration.')}</span>;
  }
  if (!open) {
    return (
      <button type="button" className={btnSecondaryCls} onClick={() => setOpen(true)}>
        {L(lang, 'Create assisted onboarding case…', 'Créer un dossier d’aide à l’intégration…')}
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3">
      <p className={tinyCls}>
        {L(lang, 'Creates a synthetic support case for assisted onboarding. It does not change consent, claim state, visibility, representative authority or verification evidence.', 'Crée un dossier d’assistance synthétique pour l’aide à l’intégration. Il ne modifie ni le consentement, ni la demande, ni la visibilité, ni l’autorité, ni les preuves.')}
      </p>
      <label className="block text-sm">
        {L(lang, 'Assistance reason (required)', 'Motif d’assistance (requis)')}
        <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this assisted onboarding case.', 'Je confirme ce dossier d’aide à l’intégration.')} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnCls}
          disabled={!reason.trim() || !confirmed}
          onClick={() => {
            const ok = execute({ kind: 'assist', targetType, targetId, reason });
            if (ok) {
              setOpen(false);
              setReason('');
              setConfirmed(false);
            }
          }}
        >
          {L(lang, 'Create case', 'Créer le dossier')}
        </button>
        <button type="button" className={btnSecondaryCls} onClick={() => { setOpen(false); setReason(''); setConfirmed(false); }}>
          {L(lang, 'Cancel', 'Annuler')}
        </button>
      </div>
    </div>
  );
}

function caseSummary(cases: ReturnType<typeof getExtendedOperations>['cases'], lang: Parameters<typeof L>[0]) {
  if (!cases.length) return L(lang, 'No support case', 'Aucun dossier d’assistance');
  return cases
    .map((c) => `${c.id} (${c.status === 'resolved' ? L(lang, 'resolved', 'résolu') : c.status === 'escalated' ? L(lang, 'escalated', 'escaladé') : c.status === 'investigating' ? L(lang, 'investigating', 'en cours') : L(lang, 'open', 'ouvert')})`)
    .join(', ');
}

function OnboardingRow({
  lang,
  name,
  meta,
  stage,
  blockers,
  responsible,
  cases,
  children,
}: {
  lang: Parameters<typeof L>[0];
  name: string;
  meta: string;
  stage: string;
  blockers: string[];
  responsible: string;
  cases: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded border border-[#D9E0E3] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <strong className="block text-sm text-[#101820]">{name}</strong>
          <span className="block text-xs text-[#52616B]">{meta}</span>
        </div>
        <StatusBadge tone={blockers.length ? 'warn' : 'ok'}>{stage}</StatusBadge>
      </div>
      <dl className="mt-2 space-y-1 text-xs">
        <div>
          <dt className="inline font-semibold text-[#52616B]">{L(lang, 'Blockers', 'Blocages')}: </dt>
          <dd className="inline text-[#101820]">{blockers.length ? blockers.join(' · ') : '—'}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-[#52616B]">{L(lang, 'Responsible party', 'Partie responsable')}: </dt>
          <dd className="inline text-[#101820]">{responsible}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-[#52616B]">{L(lang, 'Related support case', 'Dossier d’assistance lié')}: </dt>
          <dd className="inline text-[#101820]">{cases}</dd>
        </div>
      </dl>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function OperatorOnboardingPanel({ state, lang, actor, execute, onOpenTab }: PanelProps & { onOpenTab: (tab: OperatorTab) => void }) {
  const [view, setView] = useState<'individuals' | 'organisations' | 'partners'>('individuals');
  const ext = getExtendedOperations(state);
  const accounts = Object.values(state.people)
    .filter((p) => !isOperatorPersona(p.id))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const orgs = state.organisations;
  const partners = state.organisations.filter((o) => hasPartnerRelationship(o));
  const canReview = canOperate(state, actor, 'organisations.review');
  const canAuthority = canOperate(state, actor, 'organisations.authority');
  const canPartnerAccess = canOperate(state, actor, 'partners.access');

  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Onboarding', 'Intégration')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Separate onboarding views for individuals, organisations and partners. Each view shows current stage, blockers, responsible party and the next permitted action.', 'Vues séparées de l’intégration pour les personnes, les organisations et les partenaires. Chaque vue montre l’étape actuelle, les blocages, la partie responsable et la prochaine action autorisée.')}
        </p>
        <Notice tone="warn">
          {L(lang, 'Operator assistance preserves candidate consent, claim review and visibility choices. Operators cannot publish a passport, choose visibility, approve a claim on behalf of the person, impersonate a representative or alter verification evidence.', 'L’aide opérateur préserve le consentement du candidat, l’examen de la demande et les choix de visibilité. Les opérateurs ne peuvent pas publier un passeport, choisir la visibilité, approuver une demande au nom de la personne, usurper un représentant ni modifier les preuves.')}
        </Notice>
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={L(lang, 'Onboarding views', 'Vues d’intégration')}>
          {([
            ['individuals', L(lang, 'Individuals', 'Personnes'), accounts.length],
            ['organisations', L(lang, 'Organisations', 'Organisations'), orgs.length],
            ['partners', L(lang, 'Partners', 'Partenaires'), partners.length],
          ] as const).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              className={view === id ? btnCls : btnSecondaryCls}
              onClick={() => setView(id)}
            >
              {label} ({count})
            </button>
          ))}
        </div>
      </section>

      {view === 'individuals' && (
        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Individual onboarding', 'Intégration des personnes')}</h3>
          <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Passport state and partner draft readiness. Private passport contents, records and contact details are not shown.', 'État du passeport et préparation du brouillon partenaire. Le contenu privé, les expériences et coordonnées ne sont pas affichés.')}</p>
          <div className="mt-3 space-y-2">
            {accounts.map((person) => {
              const passport = state.passports.find((p) => p.ownerId === person.id);
              const drafts = state.partnerDrafts.filter((d) => d.partnerOrgId && d.intendedPersonId === person.id && !d.deletedAt);
              const draft = drafts[0];
              const batch = draft ? state.partnerBatches.find((b) => b.id === draft.batchId) : undefined;
              const personCases = ext.cases.filter((c) => c.personId === person.id);
              const blockers: string[] = [];
              if (draft) {
                if (batch && !batch.consentConfirmed) blockers.push(L(lang, 'Batch consent not recorded (partner representative)', 'Consentement du lot non enregistré (représentant partenaire)'));
                if (draft.duplicateStatus === 'unresolved_duplicate') blockers.push(L(lang, 'Unresolved duplicate identity (partner representative)', 'Doublon d’identité non résolu (représentant partenaire)'));
                if (draft.invitationStatus === 'not_sent') blockers.push(L(lang, 'Invitation not sent (partner representative)', 'Invitation non envoyée (représentant partenaire)'));
                if (draft.invitationStatus === 'expired') blockers.push(L(lang, 'Invitation expired — requires a new invitation (partner representative)', 'Invitation expirée — nouvelle invitation requise (représentant partenaire)'));
                if (draft.invitationStatus === 'declined') blockers.push(L(lang, 'Invitation declined by the individual', 'Invitation refusée par la personne'));
              }
              if (!passport) blockers.push(L(lang, 'No passport record (individual)', 'Aucun passeport (personne)'));
              else if (passport.status === 'unclaimed_draft' && !draft) blockers.push(L(lang, 'Passport draft not activated (individual)', 'Brouillon de passeport non activé (personne)'));
              else if (passport.status === 'inactive') blockers.push(L(lang, 'Passport inactive — owner activation needed', 'Passeport inactif — activation par le titulaire requise'));
              let stage = L(lang, 'Registered', 'Inscrit');
              if (passport?.status === 'active' && passport.visibility === 'public') stage = L(lang, 'Activated · Public', 'Activé · Public');
              else if (passport?.status === 'active' && passport.visibility === 'private') stage = L(lang, 'Activated · Private', 'Activé · Privé');
              else if (draft?.invitationStatus === 'sent') stage = L(lang, 'Invitation sent — awaiting claim', 'Invitation envoyée — en attente');
              else if (draft) stage = L(lang, 'Partner draft staged', 'Brouillon partenaire préparé');
              else if (passport?.status === 'unclaimed_draft') stage = L(lang, 'Unclaimed draft', 'Brouillon non réclamé');
              const responsible = blockers.length
                ? Array.from(
                    new Set(
                      blockers.map((b) =>
                        b.includes('partner') || b.includes('partenaire')
                          ? L(lang, 'Partner representative', 'Représentant partenaire')
                          : L(lang, 'Individual (passport owner)', 'Personne (titulaire du passeport)')
                      )
                    )
                  ).join(' / ')
                : L(lang, 'No action needed', 'Aucune action requise');
              const nextPermitted = blockers.length
                ? L(lang, 'Operator may open an assisted onboarding support case only. The responsible party controls consent, claim review and visibility.', 'L’opérateur peut seulement ouvrir un dossier d’aide à l’intégration. La partie responsable contrôle le consentement, l’examen et la visibilité.')
                : L(lang, 'No operator action required.', 'Aucune action opérateur requise.');
              return (
                <OnboardingRow
                  key={person.id}
                  lang={lang}
                  name={person.fullName}
                  meta={`${person.country} · ${person.city} · ${L(lang, person.headlineEn, person.headlineFr)}`}
                  stage={stage}
                  blockers={blockers}
                  responsible={responsible}
                  cases={caseSummary(personCases, lang)}
                >
                  <p className={`mb-2 ${tinyCls}`}>{L(lang, 'Next permitted action', 'Prochaine action autorisée')}: {nextPermitted}</p>
                  {blockers.length > 0 && (
                    <AssistAction targetType="person" targetId={person.id} state={state} lang={lang} actor={actor} execute={execute} />
                  )}
                </OnboardingRow>
              );
            })}
          </div>
        </section>
      )}

      {view === 'organisations' && (
        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Organisation onboarding', 'Intégration des organisations')}</h3>
          <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Claim review and representative authority remain separate. Operators cannot verify records on behalf of an organisation.', 'L’examen de la demande et l’autorité des représentants restent distincts. Les opérateurs ne peuvent pas vérifier des expériences au nom d’une organisation.')}</p>
          <div className="mt-3 space-y-2">
            {orgs.map((org) => {
              const isPartner = hasPartnerRelationship(org);
              const classificationLabel = getOrganisationClassificationLabel(getOrganisationClassification(org), lang);
              const reps = org.representatives;
              const activeRep = reps.some((r) => r.authorityStatus === 'active');
              const orgCases = ext.cases.filter((c) => c.organisationId === org.id);
              const blockers: string[] = [];
              if (org.claimStatus !== 'approved') {
                blockers.push(
                  org.claimStatus === 'under_review'
                    ? isPartner
                      ? L(lang, 'Claim under review (read-only for partner organisations here)', 'Demande en examen (lecture seule ici pour les organisations partenaires)')
                      : L(lang, 'Claim under review (platform operator)', 'Demande en examen (opérateur plateforme)')
                    : org.claimStatus === 'declined'
                      ? L(lang, 'Claim declined — appeal path open (claimant)', 'Demande refusée — appel ouvert (demandeur)')
                      : L(lang, 'Claim not submitted (prospective representative)', 'Demande non soumise (représentant potentiel)')
                );
              }
              if (!org.claimEvidenceNote?.trim()) blockers.push(L(lang, 'Supporting information missing (claimant)', 'Informations justificatives manquantes (demandeur)'));
              if (org.claimStatus === 'approved' && !activeRep) {
                blockers.push(
                  isPartner
                    ? L(lang, 'No active representative authority (managed outside Organisations claim/authority actions)', 'Aucune autorité de représentant active (gérée hors des actions de demande/autorité Organisations)')
                    : L(lang, 'Representative authority not delegated or inactive (platform operator)', 'Autorité de représentant non déléguée ou inactive (opérateur plateforme)')
                );
              }
              const stage =
                org.claimStatus === 'approved'
                  ? activeRep
                    ? L(lang, 'Workspace ready', 'Espace prêt')
                    : isPartner
                      ? L(lang, 'Approved — no active representative (read-only here)', 'Approuvée — aucun représentant actif (lecture seule ici)')
                      : L(lang, 'Approved — delegation pending', 'Approuvée — délégation en attente')
                  : org.claimStatus === 'under_review'
                    ? L(lang, 'Claim under review', 'Demande en examen')
                    : org.claimStatus === 'declined'
                      ? L(lang, 'Declined — appeal open', 'Refusée — appel ouvert')
                      : L(lang, 'Unclaimed directory entry', 'Entrée d’annuaire non réclamée');
              const responsible = blockers.length
                ? Array.from(
                    new Set(
                      blockers.map((b) =>
                        b.includes('claimant') || b.includes('demandeur') || b.includes('prospective') || b.includes('potentiel')
                          ? L(lang, 'Claimant / prospective representative', 'Demandeur / représentant potentiel')
                          : isPartner
                            ? L(lang, 'Partner relationship (read-only here)', 'Relation partenaire (lecture seule ici)')
                            : L(lang, 'Platform operator', 'Opérateur plateforme')
                      )
                    )
                  ).join(' / ')
                : L(lang, 'No action needed', 'Aucune action requise');
              const canOpenClaimReview = !isPartner && org.claimStatus === 'under_review' && canReview;
              const canOpenAuthority = !isPartner && org.claimStatus === 'approved' && !activeRep && canAuthority;
              const canAssist = canOperate(state, actor, 'onboarding.assist');
              return (
                <OnboardingRow
                  key={org.id}
                  lang={lang}
                  name={org.name}
                  meta={`${org.city}, ${org.country} · ${classificationLabel}${isPartner ? ` · ${L(lang, 'Partner relationship', 'Relation partenaire')}` : ''}`}
                  stage={stage}
                  blockers={blockers}
                  responsible={responsible}
                  cases={caseSummary(orgCases, lang)}
                >
                  <div className="mb-2 flex flex-wrap gap-2">
                    {canOpenClaimReview && (
                      <button type="button" className={btnSecondaryCls} onClick={() => onOpenTab('organisations')}>
                        {L(lang, 'Open claim review', 'Ouvrir l’examen de la demande')}
                      </button>
                    )}
                    {canOpenAuthority && (
                      <button type="button" className={btnSecondaryCls} onClick={() => onOpenTab('organisations')}>
                        {L(lang, 'Open representative authority', 'Ouvrir l’autorité des représentants')}
                      </button>
                    )}
                    {isPartner && (
                      <button type="button" className={btnSecondaryCls} onClick={() => onOpenTab('partners')}>
                        {L(lang, 'Open partner view', 'Ouvrir la vue partenaire')}
                      </button>
                    )}
                  </div>
                  <p className={`mb-2 ${tinyCls}`}>
                    {L(lang, 'Next permitted action', 'Prochaine action autorisée')}:{' '}
                    {canOpenClaimReview
                      ? L(lang, 'Review the claim in Organisations.', 'Examiner la demande dans Organisations.')
                      : canOpenAuthority
                        ? L(lang, 'Delegate scoped representative authority in Organisations.', 'Déléguer une autorité ciblée dans Organisations.')
                        : isPartner
                          ? canAssist
                            ? L(lang, 'Manage operational access in Partners, or create an assisted onboarding support case here. Claim review and representative authority are unavailable for partner organisations in Organisations.', 'Gérer l’accès opérationnel dans Partenaires, ou créer un dossier d’assistance ici. L’examen de demande et l’autorité des représentants ne sont pas disponibles ici pour les organisations partenaires.')
                            : L(lang, 'Read-only — claim review and representative authority are unavailable here for partner organisations.', 'Lecture seule — l’examen de demande et l’autorité des représentants ne sont pas disponibles ici pour les organisations partenaires.')
                          : canAssist
                            ? L(lang, 'Create an assisted onboarding support case.', 'Créer un dossier d’assistance à l’intégration.')
                            : L(lang, 'Read-only — no permitted operator action.', 'Lecture seule — aucune action opérateur autorisée.')}
                  </p>
                  {blockers.length > 0 && (
                    <AssistAction targetType="organisation" targetId={org.id} state={state} lang={lang} actor={actor} execute={execute} />
                  )}
                </OnboardingRow>
              );
            })}
          </div>
        </section>
      )}

      {view === 'partners' && (
        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Partner onboarding', 'Intégration des partenaires')}</h3>
          <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Aggregate progress only. Candidate drafts, contact details and passport contents remain private. Operators cannot publish passports for candidates or resolve duplicates on behalf of the partner.', 'Progression agrégée uniquement. Les brouillons, coordonnées et contenus de passeports restent privés. Les opérateurs ne peuvent pas publier de passeports pour les candidats ni résoudre les doublons à la place du partenaire.')}</p>
          <div className="mt-3 space-y-2">
            {partners.map((org) => {
              const accessSuspended = isPartnerOperationalAccessBlocked(state, org.id);
              const batches = state.partnerBatches.filter((b) => b.partnerOrgId === org.id);
              const drafts = state.partnerDrafts.filter((d) => d.partnerOrgId === org.id && !d.deletedAt);
              const duplicates = drafts.filter((d) => d.duplicateStatus === 'unresolved_duplicate').length;
              const consentMissing = batches.filter((b) => !b.consentConfirmed).length;
              const activeRep = org.representatives.some((r) => r.authorityStatus === 'active');
              const claimed = drafts.filter((d) => d.invitationStatus === 'claimed').length;
              const sent = drafts.filter((d) => d.invitationStatus === 'sent').length;
              const partnerCases = ext.cases.filter((c) => c.partnerOrgId === org.id);
              const blockers: string[] = [];
              if (accessSuspended) blockers.push(L(lang, 'Operational access suspended (platform operator)', 'Accès opérationnel suspendu (opérateur plateforme)'));
              if (ext.partnerOnboardingPaused) blockers.push(L(lang, 'New batch staging paused (platform operator)', 'Préparation de nouveaux lots suspendue (opérateur plateforme)'));
              if (!activeRep) blockers.push(L(lang, 'No active authorised representative (partner representative / operator)', 'Aucun représentant autorisé actif (représentant partenaire / opérateur)'));
              if (consentMissing > 0) blockers.push(L(lang, 'Batch processing consent missing (partner representative)', 'Consentement de traitement du lot manquant (représentant partenaire)'));
              if (duplicates > 0) blockers.push(L(lang, 'Unresolved duplicate identities (partner representative)', 'Identités en doublon non résolues (représentant partenaire)'));
              const stage = accessSuspended
                ? L(lang, 'Access suspended', 'Accès suspendu')
                : ext.partnerOnboardingPaused
                  ? L(lang, 'Staging paused', 'Préparation suspendue')
                  : duplicates > 0
                    ? L(lang, 'Duplicate review required', 'Revue des doublons requise')
                    : !activeRep
                      ? L(lang, 'Representative authority required', 'Autorité de représentant requise')
                      : drafts.some((d) => d.invitationStatus === 'not_sent')
                        ? L(lang, 'Invitation preparation', 'Préparation des invitations')
                        : L(lang, 'Workspace active', 'Espace actif');
              const responsible = blockers.length
                ? Array.from(
                    new Set(
                      blockers.map((b) =>
                        b.includes('partner representative') || b.includes('représentant partenaire')
                          ? L(lang, 'Partner representative', 'Représentant partenaire')
                          : L(lang, 'Platform operator', 'Opérateur plateforme')
                      )
                    )
                  ).join(' / ')
                : L(lang, 'No action needed', 'Aucune action requise');
              return (
                <OnboardingRow
                  key={org.id}
                  lang={lang}
                  name={org.name}
                  meta={`${org.city}, ${org.country} · ${batches.length} ${L(lang, 'batches', 'lots')} · ${drafts.length} ${L(lang, 'active drafts', 'brouillons actifs')} · ${sent} ${L(lang, 'sent invitations', 'invitations envoyées')} · ${claimed} ${L(lang, 'claimed', 'réclamées')}`}
                  stage={stage}
                  blockers={blockers}
                  responsible={responsible}
                  cases={caseSummary(partnerCases, lang)}
                >
                  <div className="mb-2 flex flex-wrap gap-2">
                    {(canPartnerAccess || canOperate(state, actor, 'partners.view')) && (
                      <button type="button" className={btnSecondaryCls} onClick={() => onOpenTab('partners')}>
                        {L(lang, 'Open partner management', 'Ouvrir la gestion des partenaires')}
                      </button>
                    )}
                  </div>
                  <p className={`mb-2 ${tinyCls}`}>
                    {L(lang, 'Next permitted action', 'Prochaine action autorisée')}:{' '}
                    {accessSuspended && canPartnerAccess
                      ? L(lang, 'Review operational access in Partners; existing records stay preserved.', 'Examiner l’accès opérationnel dans Partenaires ; les données existantes restent conservées.')
                      : canOperate(state, actor, 'onboarding.assist')
                        ? L(lang, 'Create an assisted onboarding support case. Consent, duplicate review and visibility stay with the responsible parties.', 'Créer un dossier d’assistance. Consentement, revue des doublons et visibilité restent aux parties responsables.')
                        : L(lang, 'Read-only — no permitted operator action.', 'Lecture seule — aucune action opérateur autorisée.')}
                  </p>
                  {blockers.length > 0 && (
                    <AssistAction targetType="partner" targetId={org.id} state={state} lang={lang} actor={actor} execute={execute} />
                  )}
                </OnboardingRow>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

const UNAVAILABLE_LABEL: Record<string, [string, string]> = {
  search_to_enquiry_conversion: ['Search-to-enquiry conversion', 'Conversion recherche → demande'],
  live_traffic: ['Live platform traffic', 'Trafic réel de la plateforme'],
  production_uptime: ['Production uptime', 'Disponibilité de production'],
  revenue_and_billing: ['Revenue, billing and payment data', 'Revenus, facturation et paiements'],
  verification_turnaround_by_source: ['Verification turnaround by evidence source', 'Délai de vérification par source de preuve'],
  partner_import_error_rate: ['Partner CV import error rate', 'Taux d’erreur d’import CV partenaire'],
};

function RateCard({
  title,
  definition,
  numerator,
  denominator,
  rate,
  available,
  window,
  lang,
  numLabel,
  denLabel,
}: {
  title: string;
  definition: string;
  numerator: number;
  denominator: number;
  rate: number | null;
  available: boolean;
  window: 'period' | 'snapshot';
  lang: Parameters<typeof L>[0];
  numLabel: string;
  denLabel: string;
}) {
  return (
    <div className="rounded border border-[#D9E0E3] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#101820]">{title}</h3>
        <StatusBadge tone={window === 'snapshot' ? 'neutral' : 'ok'}>
          {window === 'snapshot' ? L(lang, 'Snapshot', 'Instantané') : L(lang, 'Period window', 'Fenêtre de période')}
        </StatusBadge>
      </div>
      <p className="mt-2 flex flex-wrap items-baseline gap-2">
        <strong className="text-2xl tabular-nums text-[#101820]">{formatRate(available ? rate : null)}</strong>
        <span className="text-sm text-[#52616B]">
          {numerator} {numLabel} ÷ {denominator} {denLabel}
        </span>
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded bg-[#E7ECEF]" aria-hidden="true">
        <div className="h-full rounded bg-[#176480]" style={{ width: `${available && rate !== null ? Math.min(100, Math.round(rate * 100)) : 0}%` }} />
      </div>
      {!available && <p className={`mt-2 ${tinyCls}`}>{L(lang, 'No denominator in this reporting period. Rate unavailable.', 'Aucun dénominateur sur cette période. Taux indisponible.')}</p>}
      <p className={`mt-2 ${tinyCls}`}>{definition}</p>
    </div>
  );
}

export function OperatorAnalyticsPanel({ state, lang }: PanelProps) {
  const [period, setPeriod] = useState<ReportingPeriod>('90d');
  const a = getOperatorAnalytics(state, period);
  const periodLabel =
    period === 'all'
      ? L(lang, `All synthetic records up to ${a.endDate}`, `Toutes les données synthétiques jusqu’au ${a.endDate}`)
      : L(lang, `${a.startDate} → ${a.endDate} (synthetic window)`, `${a.startDate} → ${a.endDate} (fenêtre synthétique)`);

  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Analytics and reporting', 'Analyses et rapports')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Synthetic reporting periods and measures from local fixture records only. Each rate shows its numerator and denominator. Unavailable data is labelled and never estimated.', 'Périodes et mesures synthétiques à partir des seules données locales. Chaque taux montre son numérateur et son dénominateur. Les données indisponibles sont signalées et jamais estimées.')}
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={L(lang, 'Reporting period', 'Période de rapport')}>
          {([
            ['90d', L(lang, 'Last 90 days', '90 derniers jours')],
            ['30d', L(lang, 'Last 30 days', '30 derniers jours')],
            ['all', L(lang, 'All records', 'Toutes les données')],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" className={period === id ? btnCls : btnSecondaryCls} aria-pressed={period === id} onClick={() => setPeriod(id)}>
              {label}
            </button>
          ))}
        </div>
        <p className={`mt-2 text-xs text-[#52616B]`}>
          {L(lang, 'Reporting period', 'Période de rapport')}: <strong>{periodLabel}</strong> · {L(lang, 'Reference date', 'Date de référence')}: {a.endDate}
        </p>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <RateCard
          title={L(lang, 'Passport activation', 'Activation des passeports')}
          definition={L(lang, 'Active passports ÷ accounts with a passport record. Snapshot: inactive records carry no creation date, so the period filter does not change this measure.', 'Passeports actifs ÷ comptes avec un passeport. Instantané : les passeports inactifs n’ont pas de date de création, la période ne modifie donc pas cette mesure.')}
          numerator={a.passportActivation.numerator}
          denominator={a.passportActivation.denominator}
          rate={a.passportActivation.rate}
          available={a.passportActivation.available}
          window={a.passportActivation.window}
          lang={lang}
          numLabel={L(lang, 'active', 'actifs')}
          denLabel={L(lang, 'accounts with a passport record', 'comptes avec passeport')}
        />
        <RateCard
          title={L(lang, 'Verification request completion', 'Complétion des demandes de vérification')}
          definition={L(lang, 'Completed (confirmed, declined or clarification requested) ÷ verification invitations created in the reporting period. Pending and expired requests are not counted as completed.', 'Terminées (confirmées, refusées ou précisions demandées) ÷ invitations de vérification créées sur la période. En attente et expirées ne sont pas comptées.')}
          numerator={a.verificationCompletion.numerator}
          denominator={a.verificationCompletion.denominator}
          rate={a.verificationCompletion.rate}
          available={a.verificationCompletion.available}
          window={a.verificationCompletion.window}
          lang={lang}
          numLabel={L(lang, 'completed', 'terminées')}
          denLabel={L(lang, 'invitations created in period', 'invitations créées sur la période')}
        />
        <RateCard
          title={L(lang, 'Organisation claim processing', 'Traitement des demandes d’organisation')}
          definition={L(lang, 'Decided claims (approved or declined) ÷ non-partner organisation claims submitted in the reporting period.', 'Demandes décidées (approuvées ou refusées) ÷ demandes d’organisations non partenaires soumises sur la période.')}
          numerator={a.organisationClaimProcessing.numerator}
          denominator={a.organisationClaimProcessing.denominator}
          rate={a.organisationClaimProcessing.rate}
          available={a.organisationClaimProcessing.available}
          window={a.organisationClaimProcessing.window}
          lang={lang}
          numLabel={L(lang, 'decided', 'décidées')}
          denLabel={L(lang, 'claims submitted in period', 'demandes soumises sur la période')}
        />
        <RateCard
          title={L(lang, 'Partner invitation acceptance', 'Acceptation des invitations partenaires')}
          definition={L(lang, 'Claimed invitations ÷ issued invitations (sent, claimed, declined or expired) for partner batches created in the reporting period.', 'Invitations réclamées ÷ invitations émises (envoyées, réclamées, refusées ou expirées) pour les lots partenaires créés sur la période.')}
          numerator={a.partnerInvitationAcceptance.numerator}
          denominator={a.partnerInvitationAcceptance.denominator}
          rate={a.partnerInvitationAcceptance.rate}
          available={a.partnerInvitationAcceptance.available}
          window={a.partnerInvitationAcceptance.window}
          lang={lang}
          numLabel={L(lang, 'claimed', 'réclamées')}
          denLabel={L(lang, 'issued invitations in period', 'invitations émises sur la période')}
        />
        <RateCard
          title={L(lang, 'Private enquiry responses', 'Réponses aux demandes privées')}
          definition={L(lang, 'Answered enquiries (accepted, declined or ignored) ÷ private enquiries created in the reporting period.', 'Demandes traitées (acceptées, refusées ou ignorées) ÷ demandes privées créées sur la période.')}
          numerator={a.privateEnquiryResponses.numerator}
          denominator={a.privateEnquiryResponses.denominator}
          rate={a.privateEnquiryResponses.rate}
          available={a.privateEnquiryResponses.available}
          window={a.privateEnquiryResponses.window}
          lang={lang}
          numLabel={L(lang, 'answered', 'traitées')}
          denLabel={L(lang, 'enquiries created in period', 'demandes créées sur la période')}
        />
        <div className="rounded border border-[#D9E0E3] p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Support backlog and age', 'File d’assistance et ancienneté')}</h3>
            <StatusBadge tone="neutral">{L(lang, 'Snapshot', 'Instantané')}</StatusBadge>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded border border-[#D9E0E3] p-2">
              <span className="block text-xs text-[#52616B]">{L(lang, 'Unresolved cases', 'Dossiers non résolus')}</span>
              <strong className="text-xl tabular-nums">{a.supportBacklog.open}</strong>
              <span className="block text-xs text-[#52616B]">
                {a.supportBacklog.open} {L(lang, 'open ÷ backlog snapshot; no period rate', 'ouverts ÷ instantané ; pas de taux de période')}
              </span>
            </div>
            <div className="rounded border border-[#D9E0E3] p-2">
              <span className="block text-xs text-[#52616B]">{L(lang, 'Escalated', 'Escaladés')}</span>
              <strong className="text-xl tabular-nums">{a.supportBacklog.escalated}</strong>
              <span className="block text-xs text-[#52616B]">{L(lang, 'high-priority escalations', 'escalades prioritaires')}</span>
            </div>
            <div className="rounded border border-[#D9E0E3] p-2">
              <span className="block text-xs text-[#52616B]">{L(lang, 'Average age (days)', 'Ancienneté moyenne (jours)')}</span>
              <strong className="text-xl tabular-nums">{a.supportBacklog.averageAgeDays ?? '—'}</strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-2">
              <span className="block text-xs text-[#52616B]">{L(lang, 'Oldest open case (days)', 'Dossier le plus ancien (jours)')}</span>
              <strong className="text-xl tabular-nums">{a.supportBacklog.oldestAgeDays ?? '—'}</strong>
              {a.supportBacklog.oldestCaseId && <span className="block text-xs text-[#52616B]">{a.supportBacklog.oldestCaseId}</span>}
            </div>
          </div>
          <p className={`mt-2 ${tinyCls}`}>
            {L(lang, 'Definition: unresolved cases (open, investigating or escalated) at the synthetic reference date. Age is measured from case creation date. Snapshot is not filtered by the reporting period.', 'Définition : dossiers non résolus (ouverts, en cours ou escaladés) à la date de référence synthétique. L’ancienneté part de la date de création. L’instantané n’est pas filtré par la période.')}
          </p>
        </div>
      </section>

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">{L(lang, 'Unavailable data', 'Données indisponibles')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'No production telemetry is connected. These measures are unavailable in the synthetic prototype and are not estimated or invented.', 'Aucune télémétrie de production n’est connectée. Ces mesures sont indisponibles dans le prototype synthétique et ne sont ni estimées ni inventées.')}
        </p>
        <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
          {a.unavailable.map((id) => (
            <li key={id} className="flex items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2.5 py-2">
              <span>{L(lang, ...(UNAVAILABLE_LABEL[id] ?? [id, id]))}</span>
              <StatusBadge tone="neutral">{L(lang, 'Unavailable', 'Indisponible')}</StatusBadge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
