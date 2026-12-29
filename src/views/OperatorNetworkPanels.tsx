import { useState } from 'react';
import {
  ClaimHistoryEntry,
  OrgClaimStatus,
  OrgRepresentative,
  RepAuthorityStatus,
  canOperate,
  getExtendedOperations,
  getOperatorOperations,
  getOrganisationClassification,
  getOrganisationClassificationLabel,
  hasPartnerRelationship,
  isPartnerOperationalAccessBlocked,
} from '../domain';
import {
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  ConfirmCheckbox,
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

const CLAIM_LABEL: Record<OrgClaimStatus, [string, string]> = {
  unclaimed: ['Unclaimed', 'Non réclamée'],
  requested: ['Requested', 'Demandée'],
  under_review: ['Under review', 'En examen'],
  approved: ['Approved', 'Approuvée'],
  declined: ['Declined', 'Refusée'],
};

const CLAIM_TONE: Record<OrgClaimStatus, 'ok' | 'warn' | 'danger' | 'neutral'> = {
  unclaimed: 'neutral',
  requested: 'warn',
  under_review: 'warn',
  approved: 'ok',
  declined: 'danger',
};

const HISTORY_ACTION: Record<ClaimHistoryEntry['action'], [string, string]> = {
  directory_created: ['Directory entry created', 'Entrée d’annuaire créée'],
  submitted: ['Claim submitted', 'Demande soumise'],
  evidence_added: ['Evidence added', 'Preuve ajoutée'],
  approved: ['Claim approved', 'Demande approuvée'],
  declined: ['Claim declined', 'Demande refusée'],
  appealed: ['Appeal or new evidence', 'Appel ou nouvelle preuve'],
};

const REP_STATUS: Record<RepAuthorityStatus, [string, string]> = {
  active: ['Active', 'Active'],
  suspended: ['Suspended', 'Suspendue'],
  revoked: ['Revoked', 'Révoquée'],
};

function RepresentativeRow({
  orgId,
  rep,
  state,
  lang,
  actor,
  execute,
}: PanelProps & { orgId: string; rep: OrgRepresentative }) {
  const canManage = canOperate(state, actor, 'organisations.authority');
  const [reason, setReason] = useState('');
  const [confirmStatus, setConfirmStatus] = useState<RepAuthorityStatus | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="rounded border border-[#D9E0E3] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="text-sm text-[#101820]">{rep.personName}</strong>
          <p className="text-xs text-[#52616B]">{rep.roleTitle} · {rep.scopeNote}</p>
        </div>
        <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
          {L(lang, ...REP_STATUS[rep.authorityStatus])}
        </StatusBadge>
      </div>
      <p className="mt-1 text-xs text-[#52616B]">
        {L(lang, 'Scope', 'Portée')}: {rep.canVerifyRecords ? L(lang, 'verify records', 'vérifier les expériences') : '—'} · {rep.canIssueOffers ? L(lang, 'issue record offers', 'émettre des offres') : '—'} · {rep.canManageRepresentatives ? L(lang, 'manage representatives', 'gérer les représentants') : L(lang, 'cannot manage representatives', 'ne gère pas les représentants')}
      </p>
      <p className="mt-1 text-[11px] text-[#52616B]">{L(lang, 'Updated', 'Mis à jour')}: {rep.updatedAt}</p>
      {canManage && (
        <div className="mt-2">
          {!confirmStatus && (
            <div className="flex flex-wrap gap-2">
              {(['active', 'suspended', 'revoked'] as RepAuthorityStatus[])
                .filter((s) => s !== rep.authorityStatus)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={s === 'active' ? btnSecondaryCls : btnDangerCls}
                    onClick={() => {
                      setConfirmStatus(s);
                      setConfirmed(false);
                    }}
                  >
                    {s === 'active'
                      ? L(lang, 'Activate authority', 'Activer l’autorité')
                      : s === 'suspended'
                        ? L(lang, 'Suspend authority', 'Suspendre l’autorité')
                        : L(lang, 'Revoke authority', 'Révoquer l’autorité')}
                  </button>
                ))}
            </div>
          )}
          {confirmStatus && (
            <div className="space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
              <p className="text-sm font-medium text-[#8A4B00]">
                {L(lang, `Change representative authority for ${rep.personName} to ${confirmStatus}.`, `Changer l’autorité de ${rep.personName} vers ${confirmStatus}.`)}
              </p>
              <p className={tinyCls}>
                {L(lang, 'Effect: organisation workspace access and active attestation validity change immediately for this representative. Directory approval does not change.', 'Effet : l’accès à l’espace organisation et la validité des attestations actives changent immédiatement pour ce représentant. L’approbation d’annuaire ne change pas.')}
              </p>
              <label className="block text-sm">
                {L(lang, 'Reason (required)', 'Motif (requis)')}
                <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this representative authority change.', 'Je confirme cette modification d’autorité du représentant.')} />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={confirmStatus === 'active' ? btnCls : btnDangerCls}
                  disabled={!reason.trim() || !confirmed}
                  onClick={() => {
                    const ok = execute({ kind: 'representativeStatus', id: orgId, personId: rep.personId, status: confirmStatus, reason });
                    if (ok) {
                      setConfirmStatus(null);
                      setReason('');
                      setConfirmed(false);
                    }
                  }}
                >
                  {L(lang, 'Confirm authority change', 'Confirmer le changement')}
                </button>
                <button type="button" className={btnSecondaryCls} onClick={() => { setConfirmStatus(null); setReason(''); setConfirmed(false); }}>
                  {L(lang, 'Cancel', 'Annuler')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function GrantAuthorityForm({ org, state, lang, actor, execute }: PanelProps & { org: { id: string; claimEvidenceNote?: string; representatives: OrgRepresentative[] } }) {
  const canManage = canOperate(state, actor, 'organisations.authority');
  const [verify, setVerify] = useState(true);
  const [issue, setIssue] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  if (!canManage) return null;
  const canSubmit = Boolean(org.claimEvidenceNote?.trim()) && (verify || issue) && reason.trim().length > 0 && confirmed;
  return (
    <div className="rounded border border-[#D9E0E3] p-3">
      <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Delegate authority to the claimant', 'Déléguer l’autorité au demandeur')}</h4>
      <p className={`mt-1 ${tinyCls}`}>
        {L(lang, 'Directory approval alone grants no workspace authority. Choose the permitted scope separately.', 'L’approbation d’annuaire seule n’accorde aucun accès à l’espace. Choisissez la portée séparément.')}
      </p>
      <div className="mt-2 flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={verify} onChange={(e) => setVerify(e.target.checked)} />
          {L(lang, 'Verify shared records', 'Vérifier les expériences partagées')}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={issue} onChange={(e) => setIssue(e.target.checked)} />
          {L(lang, 'Issue record offers', 'Émettre des offres d’expérience')}
        </label>
      </div>
      <label className="mt-2 block text-sm">
        {L(lang, 'Reason (required)', 'Motif (requis)')}
        <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <div className="mt-2">
        <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this delegated representative authority.', 'Je confirme cette autorité déléguée.')} />
      </div>
      <button
        type="button"
        className={`${btnCls} mt-2`}
        disabled={!canSubmit}
        onClick={() => {
          const ok = execute({ kind: 'representative', id: org.id, verify, issue, reason });
          if (ok) {
            setReason('');
            setConfirmed(false);
          }
        }}
      >
        {L(lang, 'Grant scoped authority', 'Accorder l’autorité ciblée')}
      </button>
      {!org.claimEvidenceNote?.trim() && (
        <p className={`mt-2 ${tinyCls}`}>{L(lang, 'Blocked: supporting claim information is required first.', 'Bloqué : des informations justificatives sont d’abord requises.')}</p>
      )}
    </div>
  );
}

function ClaimReviewForm({ org, state, lang, actor, execute }: PanelProps & { org: { id: string; claimEvidenceNote?: string } }) {
  const canReview = canOperate(state, actor, 'organisations.review');
  const [decision, setDecision] = useState<'approved' | 'declined' | null>(null);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  if (!canReview) return null;
  if (!org.claimEvidenceNote?.trim()) {
    return (
      <Notice tone="warn">
        {L(lang, 'Claim review is blocked: supporting information is missing.', 'L’examen de la demande est bloqué : les informations justificatives manquent.')}
      </Notice>
    );
  }
  return (
    <div className="space-y-2 rounded border border-[#D9E0E3] p-3">
      {!decision && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnCls} onClick={() => { setDecision('approved'); setConfirmed(false); }}>
            {L(lang, 'Approve claim…', 'Approuver la demande…')}
          </button>
          <button type="button" className={btnDangerCls} onClick={() => { setDecision('declined'); setConfirmed(false); }}>
            {L(lang, 'Decline claim…', 'Refuser la demande…')}
          </button>
        </div>
      )}
      {decision && (
        <div className="space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
          <p className="text-sm font-medium text-[#8A4B00]">
            {decision === 'approved'
              ? L(lang, 'Confirm directory claim approval.', 'Confirmer l’approbation de la demande d’annuaire.')
              : L(lang, 'Confirm directory claim decline.', 'Confirmer le refus de la demande d’annuaire.')}
          </p>
          <p className={tinyCls}>
            {decision === 'approved'
              ? L(lang, 'Impact: the organisation becomes an approved directory entry. No workspace authority is granted. Representative authority must be delegated separately.', 'Effet : l’organisation devient une entrée d’annuaire approuvée. Aucun accès à l’espace n’est accordé. L’autorité du représentant doit être déléguée séparément.')
              : L(lang, 'Impact: the claim is declined and the appeal path stays open. No workspace authority is granted.', 'Effet : la demande est refusée et la voie d’appel reste ouverte. Aucun accès à l’espace n’est accordé.')}
          </p>
          <label className="block text-sm">
            {L(lang, 'Decision reason (required)', 'Motif de la décision (requis)')}
            <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this claim review decision.', 'Je confirme cette décision d’examen.')} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={decision === 'approved' ? btnCls : btnDangerCls}
              disabled={!reason.trim() || !confirmed}
              onClick={() => {
                const ok = execute({ kind: 'organisation', id: org.id, decision, reason });
                if (ok) {
                  setDecision(null);
                  setReason('');
                  setConfirmed(false);
                }
              }}
            >
              {decision === 'approved' ? L(lang, 'Confirm approval', 'Confirmer l’approbation') : L(lang, 'Confirm decline', 'Confirmer le refus')}
            </button>
            <button type="button" className={btnSecondaryCls} onClick={() => { setDecision(null); setReason(''); setConfirmed(false); }}>
              {L(lang, 'Cancel', 'Annuler')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function OperatorOrganisationsPanel({ state, lang, actor, execute }: PanelProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('org-cedar');
  const orgs = state.organisations;
  const countries = Array.from(new Set(orgs.map((o) => o.country))).sort();
  const q = query.trim().toLowerCase();
  const filtered = orgs
    .filter((o) => !q || [o.name, o.typeEn, o.typeFr, o.city, o.country].join(' ').toLowerCase().includes(q))
    .filter((o) => statusFilter === 'all' || o.claimStatus === statusFilter)
    .filter((o) => countryFilter === 'all' || o.country === countryFilter)
    .sort((a, b) => a.name.localeCompare(b.name));
  const org = orgs.find((o) => o.id === selectedId) ?? orgs[0];
  const ext = getExtendedOperations(state);
  const ops = getOperatorOperations(state);
  const cases = org ? ext.cases.filter((c) => c.organisationId === org.id) : [];
  const audit = org ? ops.audit.filter((a) => a.target === org.id) : [];
  const reps = org?.representatives ?? [];
  const activeRep = reps.some((r) => r.authorityStatus === 'active');
  const claimant = org?.claimSubmittedBy ? state.people[org.claimSubmittedBy] : undefined;
  const claimantHasRep = Boolean(org?.claimSubmittedBy && reps.some((r) => r.personId === org.claimSubmittedBy));
  const canReview = canOperate(state, actor, 'organisations.review');
  const canAuthority = canOperate(state, actor, 'organisations.authority');

  const blockers: { label: string; responsible: string }[] = [];
  const isPartner = org ? hasPartnerRelationship(org) : false;
  if (org) {
    if (org.claimStatus !== 'approved') {
      blockers.push({
        label:
          org.claimStatus === 'under_review'
            ? L(lang, 'Claim is waiting for operator review', 'La demande attend l’examen opérateur')
            : org.claimStatus === 'declined'
              ? L(lang, 'Claim was declined; appeal path is open', 'La demande a été refusée ; la voie d’appel est ouverte')
              : L(lang, 'Claim has not been submitted', 'La demande n’a pas été soumise'),
        responsible:
          org.claimStatus === 'under_review'
            ? isPartner
              ? L(lang, 'Read-only here (partner organisation)', 'Lecture seule ici (organisation partenaire)')
              : L(lang, 'Platform operator (claim review)', 'Opérateur plateforme (examen)')
            : L(lang, 'Claimant', 'Demandeur'),
      });
    }
    if (!org.claimEvidenceNote?.trim()) {
      blockers.push({ label: L(lang, 'Supporting claim information is missing', 'Les informations justificatives manquent'), responsible: L(lang, 'Claimant', 'Demandeur') });
    }
    if (org.claimStatus === 'approved' && !activeRep) {
      blockers.push({
        label: L(lang, 'No active representative authority', 'Aucune autorité de représentant active'),
        responsible: isPartner
          ? L(lang, 'Read-only here (partner organisation)', 'Lecture seule ici (organisation partenaire)')
          : L(lang, 'Platform operator (delegation)', 'Opérateur plateforme (délégation)'),
      });
    }
    if (reps.some((r) => r.authorityStatus !== 'active')) {
      blockers.push({
        label: L(lang, 'One or more representative authorities are suspended or revoked', 'Une ou plusieurs autorités de représentant sont suspendues ou révoquées'),
        responsible: isPartner
          ? L(lang, 'Read-only here (partner organisation)', 'Lecture seule ici (organisation partenaire)')
          : L(lang, 'Platform operator (authority)', 'Opérateur plateforme (autorité)'),
      });
    }
  }
  const stage = !org
    ? ''
    : org.claimStatus !== 'approved'
      ? L(lang, 'Claim stage', 'Étape de demande')
      : activeRep
        ? L(lang, 'Workspace ready', 'Espace prêt')
        : isPartner
          ? L(lang, 'Approved — no active representative (read-only here)', 'Approuvée — aucun représentant actif (lecture seule ici)')
          : L(lang, 'Approved — delegation pending', 'Approuvée — délégation en attente');

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Organisation management', 'Gestion des organisations')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Searchable organisation directory with claim review, representative authority and readiness detail. Directory approval, representative authority and operational access stay separate.', 'Annuaire d’organisations avec examen des demandes, autorité des représentants et état de préparation. Approbation d’annuaire, autorité des représentants et accès opérationnel restent distincts.')}
        </p>
        <div className="mt-3 space-y-2">
          <input
            className={`${inputCls} block w-full`}
            aria-label={L(lang, 'Search organisations', 'Rechercher des organisations')}
            placeholder={L(lang, 'Search name, type, city…', 'Rechercher nom, type, ville…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="grid gap-2">
            <select className={`${inputCls} w-full`} aria-label={L(lang, 'Claim status filter', 'Filtre d’état de demande')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">{L(lang, 'All claim states', 'Tous les états de demande')}</option>
              {Object.keys(CLAIM_LABEL).map((key) => (
                <option key={key} value={key}>{L(lang, ...CLAIM_LABEL[key as OrgClaimStatus])}</option>
              ))}
            </select>
            <select className={`${inputCls} w-full`} aria-label={L(lang, 'Country filter', 'Filtre pays')} value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
              <option value="all">{L(lang, 'All countries', 'Tous les pays')}</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <p className={`mt-2 ${tinyCls}`}>{filtered.length} {L(lang, 'organisations', 'organisations')}</p>
        <div className="mt-1 divide-y divide-[#D9E0E3] border-y border-[#D9E0E3]">
          {filtered.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setSelectedId(o.id)}
              className={`flex w-full flex-wrap items-center justify-between gap-2 px-2 py-3 text-left ${org?.id === o.id ? 'bg-[#EEF6FA]' : 'hover:bg-[#F8F8F8]'}`}
            >
              <span>
                <strong className="block text-sm text-[#101820]">{o.name}</strong>
                <span className="block text-xs text-[#52616B]">
                  {getOrganisationClassificationLabel(getOrganisationClassification(o), lang)}
                  {hasPartnerRelationship(o) ? ` · ${L(lang, 'Partner relationship', 'Relation partenaire')}` : ''}
                </span>
                <span className="text-xs text-[#52616B]">{o.city}, {o.country} · {L(lang, 'Representatives', 'Représentants')} {o.representatives.length}</span>
              </span>
              <StatusBadge tone={CLAIM_TONE[o.claimStatus]}>{L(lang, ...CLAIM_LABEL[o.claimStatus])}</StatusBadge>
            </button>
          ))}
          {!filtered.length && <p className="py-4 text-sm text-[#52616B]">{L(lang, 'No organisations match these filters.', 'Aucune organisation ne correspond à ces filtres.')}</p>}
        </div>
      </section>

      {org && (
        <div className="space-y-4">
          <section className={panelCls}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#176480]">{L(lang, 'Organisation detail', 'Détail de l’organisation')}</p>
                <h2 className="mt-1 text-xl font-semibold text-[#101820]">{org.name}</h2>
                <p className="text-sm text-[#52616B]">{L(lang, org.typeEn, org.typeFr)} · {org.city}, {org.country}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge tone="neutral">{getOrganisationClassificationLabel(getOrganisationClassification(org), lang)}</StatusBadge>
                {hasPartnerRelationship(org) && (
                  <StatusBadge tone={isPartnerOperationalAccessBlocked(state, org.id) ? 'danger' : 'ok'}>
                    {isPartnerOperationalAccessBlocked(state, org.id)
                      ? L(lang, 'Partner access suspended', 'Accès partenaire suspendu')
                      : L(lang, 'Partner relationship active', 'Relation partenaire active')}
                  </StatusBadge>
                )}
                <StatusBadge tone={CLAIM_TONE[org.claimStatus]}>{L(lang, ...CLAIM_LABEL[org.claimStatus])}</StatusBadge>
              </div>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Identity and claim status', 'Identité et état de la demande')}</h3>
                <dl className="mt-1 space-y-1 text-sm">
                  <div><dt className="inline text-[#52616B]">{L(lang, 'Claim submitted by', 'Demande soumise par')}: </dt><dd className="inline">{claimant?.fullName ?? '—'}</dd></div>
                  <div><dt className="inline text-[#52616B]">{L(lang, 'Onboarding stage', 'Étape d’intégration')}: </dt><dd className="inline font-medium">{stage}</dd></div>
                </dl>
                <h4 className="mt-2 text-xs font-semibold text-[#52616B]">{L(lang, 'Supporting claim information', 'Informations justificatives')}</h4>
                <p className="mt-1 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2 text-sm">
                  {org.claimEvidenceNote || L(lang, 'No supporting information recorded.', 'Aucune information justificative enregistrée.')}
                </p>
                {org.claimDeclineReason && (
                  <p className="mt-2 rounded border border-[#F3C6C2] bg-[#FDF1F0] p-2 text-sm text-[#B42318]">
                    {L(lang, 'Decline reason', 'Motif du refus')}: {org.claimDeclineReason}
                  </p>
                )}
                {org.appealNote && <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Appeal note', 'Note d’appel')}: {org.appealNote}</p>}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Claim review history', 'Historique d’examen de la demande')}</h3>
                <ol className="mt-1 space-y-2">
                  {[...(org.claimHistory ?? [])].reverse().map((h) => (
                    <li key={h.id} className="border-l-2 border-[#D9E0E3] pl-3 text-sm">
                      <span className="block font-medium text-[#101820]">{L(lang, ...HISTORY_ACTION[h.action])}</span>
                      <span className="block text-xs text-[#52616B]">{h.date}{h.actorName ? ` · ${h.actorName}` : ''}</span>
                      <span className="block text-xs text-[#52616B]">{h.note}</span>
                    </li>
                  ))}
                  {!(org.claimHistory ?? []).length && <p className={mutedCls}>{L(lang, 'No claim history recorded.', 'Aucun historique de demande.')}</p>}
                </ol>
              </div>
            </div>
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Representative authority and scope', 'Autorité et portée des représentants')}</h3>
            <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Representative authority is separate from directory approval. Operators cannot verify records on behalf of an organisation.', 'L’autorité des représentants est distincte de l’approbation d’annuaire. Les opérateurs ne peuvent pas vérifier des expériences au nom d’une organisation.')}</p>
            <div className="mt-2 space-y-2">
              {reps.map((rep) =>
                hasPartnerRelationship(org) ? (
                  <div key={`${org.id}-${rep.personId}-${rep.authorityStatus}-${rep.updatedAt}`} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5 text-sm">
                    <div>
                      <strong>{rep.personName}</strong>
                      <p className="text-xs text-[#52616B]">{rep.roleTitle} · {rep.scopeNote}</p>
                    </div>
                    <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
                      {L(lang, ...REP_STATUS[rep.authorityStatus])}
                    </StatusBadge>
                  </div>
                ) : (
                  <RepresentativeRow key={`${org.id}-${rep.personId}-${rep.authorityStatus}-${rep.updatedAt}`} orgId={org.id} rep={rep} state={state} lang={lang} actor={actor} execute={execute} />
                )
              )}
              {!reps.length && <p className={mutedCls}>{L(lang, 'No representative authority recorded.', 'Aucune autorité de représentant enregistrée.')}</p>}
            </div>
            {hasPartnerRelationship(org) && (
              <p className={`mt-2 ${tinyCls}`}>
                {L(
                  lang,
                  'Partner relationship operational access is managed from the Partners view. Representative authority changes are read-only here for partner organisations.',
                  'L’accès opérationnel lié à la relation partenaire se gère dans la vue Partenaires. Les changements d’autorité des représentants sont en lecture seule ici pour les organisations partenaires.'
                )}
              </p>
            )}
            {!hasPartnerRelationship(org) && org.claimStatus === 'approved' && claimant && !claimantHasRep && !agent_is_operator(claimant) && (
              <div className="mt-3">
                <GrantAuthorityForm org={org} state={state} lang={lang} actor={actor} execute={execute} />
              </div>
            )}
            {!canAuthority && (
              <p className={`mt-2 ${tinyCls}`}>{L(lang, 'Read-only authority view. Managing representative authority requires the related action permission.', 'Vue d’autorité en lecture seule. Gérer l’autorité des représentants exige l’autorisation d’action correspondante.')}</p>
            )}
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Onboarding readiness and blockers', 'Préparation et blocages de l’intégration')}</h3>
            <p className="mt-1 text-sm">{L(lang, 'Current stage', 'Étape actuelle')}: <strong>{stage}</strong></p>
            {blockers.length ? (
              <ul className="mt-2 space-y-1.5 text-sm">
                {blockers.map((b) => (
                  <li key={b.label} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2.5 py-2">
                    <span className="text-[#8A4B00]">{b.label}</span>
                    <span className="text-xs text-[#52616B]">{L(lang, 'Responsible', 'Responsable')}: {b.responsible}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Notice tone="ok">{L(lang, 'No onboarding blockers for this organisation in the synthetic dataset.', 'Aucun blocage d’intégration pour cette organisation dans les données synthétiques.')}</Notice>
            )}
            {!hasPartnerRelationship(org) && org.claimStatus === 'under_review' && (
              <div className="mt-3">
                <h4 className="mb-2 text-sm font-semibold text-[#101820]">{L(lang, 'Permitted claim review action', 'Action d’examen autorisée')}</h4>
                {canReview ? (
                  <ClaimReviewForm key={`${org.id}-${org.claimStatus}-${org.claimHistory?.length ?? 0}`} org={org} state={state} lang={lang} actor={actor} execute={execute} />
                ) : (
                  <Notice tone="neutral">{L(lang, 'Your operator permissions allow read-only claim review. Approving or declining requires the claim review action.', 'Vos autorisations offrent un examen en lecture seule. Approuver ou refuser exige l’autorisation d’action.')}</Notice>
                )}
              </div>
            )}
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Related support cases', 'Dossiers d’assistance liés')}</h3>
            {!cases.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No related support cases.', 'Aucun dossier d’assistance lié.')}</p>}
            <ul className="mt-1 space-y-1 text-sm">
              {cases.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-2">
                  <span><strong>{c.id}</strong> · {L(lang, c.titleEn, c.titleFr)}</span>
                  <StatusBadge tone={c.status === 'resolved' ? 'ok' : c.status === 'escalated' ? 'danger' : 'warn'}>
                    {c.status === 'resolved' ? L(lang, 'Resolved', 'Résolu') : c.status === 'escalated' ? L(lang, 'Escalated', 'Escaladé') : c.status === 'investigating' ? L(lang, 'Investigating', 'En cours') : L(lang, 'Open', 'Ouvert')}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Audit history for this organisation', 'Journal d’audit de cette organisation')}</h3>
            {!audit.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No operator audit entries for this organisation yet.', 'Aucune entrée d’audit opérateur pour cette organisation.')}</p>}
            <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
              {audit.map((a) => (
                <li key={a.id} className="border-t border-[#D9E0E3] py-2">
                  <strong className="text-[#101820]">{a.action}</strong> · {a.date} {a.time} · {state.people[a.actor as keyof typeof state.people]?.fullName ?? a.actor} · {a.reason} · {a.outcome}
                  {a.detail && <span className="block">{a.detail}</span>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

function agent_is_operator(person: { id: string }) {
  return person.id === 'operator' || person.id === 'operator-support' || person.id === 'operator-commercial';
}

export function OperatorPartnersPanel({ state, lang, actor, execute }: PanelProps) {
  const [query, setQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('org-northfield');
  const partners = state.organisations.filter((o) => hasPartnerRelationship(o));
  const ext = getExtendedOperations(state);
  const ops = getOperatorOperations(state);
  const q = query.trim().toLowerCase();
  const filtered = partners
    .filter((o) => !q || [o.name, o.typeEn, o.typeFr, o.city, o.country].join(' ').toLowerCase().includes(q))
    .filter((o) => {
      if (accessFilter === 'all') return true;
      const suspended = isPartnerOperationalAccessBlocked(state, o.id);
      return accessFilter === 'suspended' ? suspended : !suspended;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const org = partners.find((o) => o.id === selectedId) ?? partners[0];
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const canManageAccess = canOperate(state, actor, 'partners.access');

  if (!org) {
    return <section className={panelCls}><p className={mutedCls}>{L(lang, 'No partner relationships exist.', 'Aucune relation partenaire n’existe.')}</p></section>;
  }
  const suspended = isPartnerOperationalAccessBlocked(state, org.id);
  const batches = state.partnerBatches.filter((b) => b.partnerOrgId === org.id);
  const drafts = state.partnerDrafts.filter((d) => d.partnerOrgId === org.id && !d.deletedAt);
  const duplicateCount = drafts.filter((d) => d.duplicateStatus === 'unresolved_duplicate').length;
  const consentMissing = batches.filter((b) => !b.consentConfirmed).length;
  const activeRep = org.representatives.some((r) => r.authorityStatus === 'active');
  const invitationCounts = {
    not_sent: drafts.filter((d) => d.invitationStatus === 'not_sent').length,
    sent: drafts.filter((d) => d.invitationStatus === 'sent').length,
    claimed: drafts.filter((d) => d.invitationStatus === 'claimed').length,
    declined: drafts.filter((d) => d.invitationStatus === 'declined').length,
    expired: drafts.filter((d) => d.invitationStatus === 'expired').length,
  };
  const shortlistCount = (state.partnerShortlists ?? []).filter((s) => s.partnerOrgId === org.id).length;
  const enquiryCount = state.enquiries.filter((e) => e.partnerOrgId === org.id).length;
  const cases = ext.cases.filter((c) => c.partnerOrgId === org.id || c.organisationId === org.id);
  const commercial = ext.commercialRequests.filter((c) => c.organisationId === org.id || c.partnerOrgId === org.id);
  const audit = ops.audit.filter((a) => a.target === org.id);

  const progress: { key: string; label: string; status: 'done' | 'blocked' | 'pending'; detail: string; responsible: string }[] = [
    {
      key: 'claim',
      label: L(lang, 'Directory claim approved', 'Demande d’annuaire approuvée'),
      status: org.claimStatus === 'approved' ? 'done' : 'blocked',
      detail: L(lang, ...CLAIM_LABEL[org.claimStatus]),
      responsible: L(lang, 'Platform operator / claimant', 'Opérateur plateforme / demandeur'),
    },
    {
      key: 'rep',
      label: L(lang, 'Authorised representative active', 'Représentant autorisé actif'),
      status: activeRep ? 'done' : 'blocked',
      detail: `${org.representatives.filter((r) => r.authorityStatus === 'active').length} ${L(lang, 'active', 'actifs')} / ${org.representatives.length}`,
      responsible: L(lang, 'Partner representative / platform operator', 'Représentant partenaire / opérateur plateforme'),
    },
    {
      key: 'consent',
      label: L(lang, 'Batch processing consent recorded', 'Consentement de traitement du lot enregistré'),
      status: consentMissing > 0 ? 'blocked' : batches.length ? 'done' : 'pending',
      detail: `${batches.length} ${L(lang, 'batches', 'lots')} · ${consentMissing} ${L(lang, 'missing consent', 'sans consentement')}`,
      responsible: L(lang, 'Partner representative', 'Représentant partenaire'),
    },
    {
      key: 'duplicates',
      label: L(lang, 'Duplicate identity review complete', 'Revue des doublons terminée'),
      status: duplicateCount > 0 ? 'blocked' : 'done',
      detail: `${duplicateCount} ${L(lang, 'unresolved', 'non résolus')}`,
      responsible: L(lang, 'Partner representative', 'Représentant partenaire'),
    },
    {
      key: 'staging',
      label: L(lang, 'New batch staging available', 'Préparation de nouveaux lots disponible'),
      status: ext.partnerOnboardingPaused ? 'blocked' : 'done',
      detail: ext.partnerOnboardingPaused ? L(lang, 'Paused by platform configuration', 'Suspendue par la configuration plateforme') : L(lang, 'Enabled', 'Activée'),
      responsible: L(lang, 'Platform operator', 'Opérateur plateforme'),
    },
    {
      key: 'access',
      label: L(lang, 'Operational workspace access active', 'Accès opérationnel à l’espace actif'),
      status: suspended ? 'blocked' : 'done',
      detail: suspended ? L(lang, 'Suspended by operator', 'Suspendu par un opérateur') : L(lang, 'Active', 'Actif'),
      responsible: L(lang, 'Platform operator', 'Opérateur plateforme'),
    },
  ];
  const blockers = progress.filter((p) => p.status === 'blocked');

  const selectPartner = (id: string) => {
    setSelectedId(id);
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.45fr)]">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Partner management', 'Gestion des partenaires')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Searchable partner management views. Aggregate activity only: private candidate drafts, contact details and passport contents are not shown here.', 'Vues de gestion des partenaires. Activité agrégée uniquement : les brouillons de candidats, coordonnées et contenus de passeports privés ne sont pas affichés ici.')}
        </p>
        <div className="mt-3 space-y-2">
          <input
            className={`${inputCls} block w-full`}
            aria-label={L(lang, 'Search partners', 'Rechercher des partenaires')}
            placeholder={L(lang, 'Search partner name, city…', 'Rechercher nom, ville…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className={`${inputCls} w-full`} aria-label={L(lang, 'Partner access filter', 'Filtre d’accès partenaire')} value={accessFilter} onChange={(e) => setAccessFilter(e.target.value)}>
            <option value="all">{L(lang, 'All access states', 'Tous les états d’accès')}</option>
            <option value="active">{L(lang, 'Access active', 'Accès actif')}</option>
            <option value="suspended">{L(lang, 'Access suspended', 'Accès suspendu')}</option>
          </select>
        </div>
        <p className={`mt-2 ${tinyCls}`}>{filtered.length} {L(lang, 'partners', 'partenaires')}</p>
        <div className="mt-1 divide-y divide-[#D9E0E3] border-y border-[#D9E0E3]">
          {filtered.map((p) => {
            const isSuspended = isPartnerOperationalAccessBlocked(state, p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPartner(p.id)}
                className={`flex w-full flex-wrap items-center justify-between gap-2 px-2 py-3 text-left ${org.id === p.id ? 'bg-[#EEF6FA]' : 'hover:bg-[#F8F8F8]'}`}
              >
                <span>
                  <strong className="block text-sm text-[#101820]">{p.name}</strong>
                  <span className="text-xs text-[#52616B]">{p.city}, {p.country} · {L(lang, 'Representatives', 'Représentants')} {p.representatives.length}</span>
                </span>
                <StatusBadge tone={isSuspended ? 'danger' : 'ok'}>
                  {isSuspended ? L(lang, 'Access suspended', 'Accès suspendu') : L(lang, 'Access active', 'Accès actif')}
                </StatusBadge>
              </button>
            );
          })}
          {!filtered.length && <p className="py-4 text-sm text-[#52616B]">{L(lang, 'No partners match these filters.', 'Aucun partenaire ne correspond à ces filtres.')}</p>}
        </div>
      </section>

      <div className="space-y-4">
        <section className={panelCls}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#176480]">{L(lang, 'Partner detail', 'Détail du partenaire')}</p>
              <h2 className="mt-1 text-xl font-semibold text-[#101820]">{org.name}</h2>
              <p className="text-sm text-[#52616B]">{L(lang, org.typeEn, org.typeFr)} · {org.city}, {org.country}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge tone="neutral">{getOrganisationClassificationLabel(getOrganisationClassification(org), lang)}</StatusBadge>
              <StatusBadge tone={suspended ? 'danger' : 'ok'}>
                {suspended ? L(lang, 'Workspace access suspended', 'Accès à l’espace suspendu') : L(lang, 'Workspace access active', 'Accès à l’espace actif')}
              </StatusBadge>
              <StatusBadge tone={CLAIM_TONE[org.claimStatus]}>{L(lang, ...CLAIM_LABEL[org.claimStatus])}</StatusBadge>
            </div>
          </div>
          <p className={`mt-2 ${tinyCls}`}>
            {L(lang, 'Directory claim status, representative authority and operational workspace access are separate controls. Operators cannot impersonate representatives, publish private passports or alter verification evidence.', 'L’état de la demande d’annuaire, l’autorité des représentants et l’accès opérationnel à l’espace sont des contrôles distincts. Les opérateurs ne peuvent pas usurper l’identité de représentants, publier des passeports privés ni modifier les preuves.')}
          </p>
        </section>

        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Authorised representatives', 'Représentants autorisés')}</h3>
          <div className="mt-2 space-y-2">
            {org.representatives.map((rep) => (
              <div key={rep.personId} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5 text-sm">
                <div>
                  <strong>{rep.personName}</strong>
                  <p className="text-xs text-[#52616B]">{rep.roleTitle} · {rep.scopeNote}</p>
                </div>
                <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
                  {L(lang, ...REP_STATUS[rep.authorityStatus])}
                </StatusBadge>
              </div>
            ))}
            {!org.representatives.length && <p className={mutedCls}>{L(lang, 'No authorised representative recorded.', 'Aucun représentant autorisé enregistré.')}</p>}
          </div>
        </section>

        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Onboarding progress and blockers', 'Progression et blocages de l’intégration')}</h3>
          <ol className="mt-2 space-y-2">
            {progress.map((step, index) => (
              <li key={step.key} className="flex flex-wrap items-start justify-between gap-2 rounded border border-[#D9E0E3] p-2.5">
                <span className="min-w-0">
                  <strong className="block text-sm text-[#101820]">{index + 1}. {step.label}</strong>
                  <span className="block text-xs text-[#52616B]">{step.detail}</span>
                  <span className="block text-[11px] text-[#52616B]">{L(lang, 'Responsible', 'Responsable')}: {step.responsible}</span>
                </span>
                <StatusBadge tone={step.status === 'done' ? 'ok' : step.status === 'blocked' ? 'danger' : 'warn'}>
                  {step.status === 'done' ? L(lang, 'Ready', 'Prêt') : step.status === 'blocked' ? L(lang, 'Blocked', 'Bloqué') : L(lang, 'Pending', 'En attente')}
                </StatusBadge>
              </li>
            ))}
          </ol>
          {!!blockers.length && (
            <p className={`mt-2 ${tinyCls}`}>
              {L(lang, 'Open blockers', 'Blocages ouverts')}: {blockers.map((b) => b.label).join(' · ')}
            </p>
          )}
        </section>

        <section className={panelCls}>
          <h3 className="font-semibold text-[#101820]">{L(lang, 'Aggregate batch and invitation activity', 'Activité agrégée des lots et invitations')}</h3>
          <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Aggregate counts only. No draft contents, candidate names, private emails or passport data are shown.', 'Comptages agrégés uniquement. Aucun contenu de brouillon, nom de candidat, e-mail privé ou donnée de passeport n’est affiché.')}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              [L(lang, 'Batches', 'Lots'), batches.length],
              [L(lang, 'Active drafts', 'Brouillons actifs'), drafts.length],
              [L(lang, 'Unresolved duplicates', 'Doublons non résolus'), duplicateCount],
              [L(lang, 'Shortlist items', 'Éléments de liste'), shortlistCount],
              [L(lang, 'Private enquiries', 'Demandes privées'), enquiryCount],
              [L(lang, 'Invites not sent', 'Invitations non envoyées'), invitationCounts.not_sent],
              [L(lang, 'Invites sent', 'Invitations envoyées'), invitationCounts.sent],
              [L(lang, 'Invites claimed', 'Invitations réclamées'), invitationCounts.claimed],
              [L(lang, 'Invites declined', 'Invitations refusées'), invitationCounts.declined],
              [L(lang, 'Invites expired', 'Invitations expirées'), invitationCounts.expired],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded border border-[#D9E0E3] p-2.5">
                <span className="block text-xs text-[#52616B]">{label}</span>
                <strong className="block text-lg tabular-nums text-[#101820]">{value}</strong>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Support cases', 'Dossiers d’assistance')}</h3>
            {!cases.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No related support cases.', 'Aucun dossier d’assistance lié.')}</p>}
            <ul className="mt-1 space-y-1 text-sm">
              {cases.map((c) => (
                <li key={c.id} className="border-t border-[#D9E0E3] py-2">
                  <strong>{c.id}</strong> · {L(lang, c.titleEn, c.titleFr)}
                  <span className="block text-xs text-[#52616B]">{c.status} · {c.priority}{c.assignedTo ? ` · ${state.people[c.assignedTo]?.fullName ?? c.assignedTo}` : ''}</span>
                </li>
              ))}
            </ul>
            <h3 className="mt-4 font-semibold text-[#101820]">{L(lang, 'Commercial requests', 'Demandes commerciales')}</h3>
            {!commercial.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No commercial requests for this partner.', 'Aucune demande commerciale pour ce partenaire.')}</p>}
            <ul className="mt-1 space-y-1 text-sm">
              {commercial.map((c) => (
                <li key={c.id} className="border-t border-[#D9E0E3] py-2">
                  <strong>{c.id}</strong> · {c.offerId} · {c.status}
                  <span className="block text-xs text-[#52616B]">
                    {L(lang, 'Requested', 'Demandée')}: {c.requestedAt}
                    {c.decisionReason ? ` · ${c.decisionReason}` : ''}
                  </span>
                </li>
              ))}
            </ul>
            <p className={`mt-2 ${tinyCls}`}>{L(lang, 'Commercial requests remain proposals. Core access stays free; no payment or entitlement is created.', 'Les demandes commerciales restent des propositions. L’accès de base reste gratuit ; aucun paiement ni droit n’est créé.')}</p>
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Operational access management', 'Gestion de l’accès opérationnel')}</h3>
            <p className={`mt-1 ${tinyCls}`}>
              {L(lang, 'Suspending operational access blocks the partner workspace and its operational actions for all representatives. Directory claim approval, representative authority, existing batches, drafts and invitations are unchanged.', 'Suspendre l’accès opérationnel bloque l’espace partenaire et ses actions pour tous les représentants. L’approbation d’annuaire, l’autorité des représentants, les lots, brouillons et invitations existants ne changent pas.')}
            </p>
            {!canManageAccess && (
              <div className="mt-2">
                <Notice tone="neutral">{L(lang, 'Read-only view. Changing partner operational access requires the partner access action permission.', 'Vue en lecture seule. Modifier l’accès opérationnel partenaire exige l’autorisation d’action correspondante.')}</Notice>
              </div>
            )}
            {canManageAccess && !confirmOpen && (
              <button
                type="button"
                className={`${suspended ? btnCls : btnDangerCls} mt-3`}
                onClick={() => setConfirmOpen(true)}
              >
                {suspended ? L(lang, 'Restore partner access…', 'Rétablir l’accès partenaire…') : L(lang, 'Suspend partner access…', 'Suspendre l’accès partenaire…')}
              </button>
            )}
            {canManageAccess && confirmOpen && (
              <div className="mt-3 space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
                <p className="text-sm font-medium text-[#8A4B00]">
                  {suspended
                    ? L(lang, `Confirm restoration of operational access for ${org.name}.`, `Confirmer le rétablissement de l’accès opérationnel pour ${org.name}.`)
                    : L(lang, `Confirm suspension of operational access for ${org.name}.`, `Confirmer la suspension de l’accès opérationnel pour ${org.name}.`)}
                </p>
                <label className="block text-sm">
                  {L(lang, 'Reason (required)', 'Motif (requis)')}
                  <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
                <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this partner operational access change.', 'Je confirme cette modification d’accès opérationnel partenaire.')} />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={suspended ? btnCls : btnDangerCls}
                    disabled={!reason.trim() || !confirmed}
                    onClick={() => {
                      const ok = execute({ kind: 'partnerAccess', id: org.id, suspended: !suspended, reason });
                      if (ok) {
                        setConfirmOpen(false);
                        setReason('');
                        setConfirmed(false);
                      }
                    }}
                  >
                    {suspended ? L(lang, 'Confirm restoration', 'Confirmer le rétablissement') : L(lang, 'Confirm suspension', 'Confirmer la suspension')}
                  </button>
                  <button type="button" className={btnSecondaryCls} onClick={() => { setConfirmOpen(false); setReason(''); setConfirmed(false); }}>
                    {L(lang, 'Cancel', 'Annuler')}
                  </button>
                </div>
              </div>
            )}
            <h3 className="mt-4 font-semibold text-[#101820]">{L(lang, 'Partner audit history', 'Journal d’audit partenaire')}</h3>
            {!audit.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No operator audit entries for this partner yet.', 'Aucune entrée d’audit opérateur pour ce partenaire.')}</p>}
            <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
              {audit.map((a) => (
                <li key={a.id} className="border-t border-[#D9E0E3] py-2">
                  <strong className="text-[#101820]">{a.action}</strong> · {a.date} {a.time} · {a.reason} · {a.outcome}
                  {a.detail && <span className="block">{a.detail}</span>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
