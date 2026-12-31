// COU-OP-TRUST-001: one matter, its permitted context and the actions that already exist for it.
import { useState, type ReactNode } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import { getExtendedOperations } from '../../domain/operatorExtended';
import { resolveOperatorRoute, type OperatorRoute } from '../../domain/operatorNavigation';
import type { TrustRecord } from '../../domain/operatorTrust';
import {
  ConfirmCheckbox,
  L as tr,
  StatusBadge,
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  inputCls,
  panelCls,
  tinyCls,
} from '../OperatorShared';
import { PRIORITY_LABEL, TrustStatusBadge } from './OperatorTrustWorkspace';

const SOURCE_LABEL: Record<TrustRecord['source'], [string, string]> = {
  verification_request: ['Existing verification request', 'Demande de vérification existante'],
  organisation_record: ['Existing organisation record', 'Fiche d’organisation existante'],
  support_case: ['Existing support case', 'Dossier d’assistance existant'],
  prototype: ['Prototype-only demonstration record', 'Dossier de démonstration propre au prototype'],
};

const REP_STATUS: Record<string, [string, string]> = {
  active: ['Active', 'Active'],
  suspended: ['Suspended', 'Suspendue'],
  revoked: ['Revoked', 'Révoquée'],
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className={tinyCls}>{label}</dt>
      <dd className="text-sm text-[#101820]">{children}</dd>
    </div>
  );
}

export function TrustRecordDetail({
  state,
  actor,
  lang,
  record,
  records,
  canRecord,
  onClose,
  onOpenRecord,
  onNavigate,
  onCommand,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  record: TrustRecord;
  records: TrustRecord[];
  canRecord: boolean;
  onClose: () => void;
  onOpenRecord: (record: TrustRecord) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const [reason, setReason] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const org = record.orgName ? state.organisations.find((o) => o.id === record.orgId) : undefined;
  const isClaim = record.source === 'organisation_record';
  const isClosed = record.waitingDays === null;
  const relatedCases =
    isClaim && canOperate(state, actor, 'support.view')
      ? getExtendedOperations(state).cases.filter((c) => c.organisationId === record.orgId)
      : [];
  const related = records.filter(
    (r) => r.ref !== record.ref && (record.relatedRefs?.includes(r.ref) || (isClaim && r.orgId === record.orgId && r.tabs.includes('claims')))
  );

  // A link is offered only when the existing route guard allows the destination.
  const links: { id: string; label: string; route: OperatorRoute }[] = [];
  const offer = (id: string, label: string, route: OperatorRoute) => {
    if (resolveOperatorRoute(state, actor, route).allowed) links.push({ id, label, route });
  };
  if (org && record.partnerOrgId !== org.id) {
    offer('org360', tr(lang, 'Organisation 360', 'Organisation 360'), { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'summary' });
    if (isClaim) {
      offer('org-people', tr(lang, 'Representative authority', 'Autorité des représentants'), { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'people' });
      offer('org-history', tr(lang, 'Claim history', 'Historique de la demande'), { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'history' });
      offer('claim-controls', tr(lang, 'Claim and authority controls', 'Contrôles de demande et d’autorité'), { area: 'existing', legacyTab: 'organisations' });
    }
  }
  if (record.partnerOrgId) {
    offer('partner360', tr(lang, 'Partner 360 (restriction controls)', 'Partenaire 360 (contrôles de restriction)'), { area: 'directory', segment: 'partners', partnerOrgId: record.partnerOrgId, partnerTab: 'summary' });
  }
  if (record.personId && record.source !== 'organisation_record') {
    offer('account', tr(lang, 'Account summary', 'Résumé du compte'), { area: 'directory', segment: 'individuals', individualAccountRef: record.personId });
  }
  const caseIds = record.supportCaseId ? [record.supportCaseId] : relatedCases.map((c) => c.id);
  for (const caseId of caseIds) {
    offer(`case-${caseId}`, tr(lang, `Support case ${caseId}`, `Dossier d’assistance ${caseId}`), { area: 'existing', legacyTab: 'support', legacyCaseId: caseId });
  }

  const run = (command: OperatorCommand) => {
    if (onCommand(command)) {
      if (command.kind === 'caseEscalate') {
        // UX-06: Preserve any unsaved internal note draft when a separate escalation succeeds.
        setEscalationReason('');
      } else if (command.kind === 'caseNote' || command.kind === 'caseResolve') {
        setReason('');
      } else {
        setReason('');
        setEscalationReason('');
        setConfirmed(false);
      }
    }
  };

  const claimDecision =
    record.category.en === 'Organisation claim' &&
    record.status === 'pending_review' &&
    !record.partnerOrgId &&
    org?.claimStatus === 'under_review' &&
    Boolean(org.claimEvidenceNote?.trim()) &&
    canOperate(state, actor, 'organisations.review');
  const caseActions = record.source === 'support_case' && !isClosed && canRecord;
  // Verification records are oversight only: operators never certify or change them.
  const isVerification = record.tabs.includes('verification');
  const prototypeActions = record.source === 'prototype' && !isVerification && !isClosed && canRecord;
  const needsReason = claimDecision || caseActions || prototypeActions;

  return (
    <section className={`${panelCls} border-[#176480]`} data-testid="trust-detail" aria-label={tr(lang, 'Selected record', 'Dossier sélectionné')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-all text-xs font-semibold text-[#176480]">{record.ref}</p>
          <h3 className="text-lg font-semibold text-[#101820]">{record.subject[lang]}</h3>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>{tr(lang, 'Close', 'Fermer')}</button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <TrustStatusBadge status={record.status} lang={lang} />
        <StatusBadge tone={record.priority === 'high' ? 'danger' : 'neutral'}>
          {tr(lang, 'Priority', 'Priorité')}: {tr(lang, ...PRIORITY_LABEL[record.priority])}
        </StatusBadge>
        <StatusBadge tone={record.source === 'prototype' ? 'warn' : 'neutral'}>{tr(lang, ...SOURCE_LABEL[record.source])}</StatusBadge>
      </div>
      <p className="mt-3 text-sm text-[#101820]">{record.reason[lang]}</p>

      <dl className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label={tr(lang, 'Category', 'Catégorie')}>{record.category[lang]}</Field>
        <Field label={tr(lang, 'Raised', 'Ouvert le')}>{record.raisedAt}</Field>
        <Field label={tr(lang, 'Waiting', 'En attente')}>
          {isClosed ? '—' : tr(lang, `${record.waitingDays} days`, `${record.waitingDays} jours`)}
        </Field>
        {record.personLabel && <Field label={tr(lang, 'Individual', 'Personne')}>{record.personLabel}</Field>}
        {record.orgName && <Field label={tr(lang, 'Organisation', 'Organisation')}>{record.orgName}</Field>}
        {record.issuerName && <Field label={tr(lang, 'Issuer', 'Émetteur')}>{record.issuerName}</Field>}
        {record.supportCaseId && <Field label={tr(lang, 'Owner', 'Responsable')}>{record.ownerName ?? tr(lang, 'Unassigned', 'Non attribué')}</Field>}
      </dl>

      {record.posting && (
        <div className="mt-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3" data-testid="trust-posting">
          <p className={tinyCls}>{tr(lang, 'Reported posting — public fields only (synthetic snapshot)', 'Offre signalée — champs publics uniquement (instantané synthétique)')}</p>
          <p className="mt-1 text-sm font-semibold text-[#101820]">{record.posting.title[lang]}</p>
          <p className="text-sm text-[#52616B]">{record.posting.summary[lang]}</p>
          <p className={`mt-1 ${tinyCls}`}>{tr(lang, 'Publication and lifecycle stay with Services, a later workspace.', 'La publication et le cycle de vie relèvent de Services, un espace ultérieur.')}</p>
        </div>
      )}

      {isClaim && org && org.representatives.length > 0 && (
        <div className="mt-3" data-testid="trust-representatives">
          <p className={tinyCls}>{tr(lang, 'Representative authority', 'Autorité des représentants')}</p>
          <ul className="mt-1 space-y-1">
            {org.representatives.map((rep) => (
              <li key={rep.personId} className="text-sm text-[#101820]">
                {rep.personName} · {rep.roleTitle} · {tr(lang, ...REP_STATUS[rep.authorityStatus])}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(related.length > 0 || links.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2" data-testid="trust-links">
          {related.map((r) => (
            <button key={r.ref} type="button" className={btnSecondaryCls} onClick={() => onOpenRecord(r)}>
              {tr(lang, 'Related', 'Lié')}: {r.ref}
            </button>
          ))}
          {links.map((link) => (
            <button key={link.id} type="button" data-testid={`trust-link-${link.id}`} className={btnSecondaryCls} onClick={() => onNavigate(link.route)}>
              {link.label} →
            </button>
          ))}
        </div>
      )}

      {record.history.length > 0 && (
        <div className="mt-3" data-testid="trust-history">
          <p className={tinyCls}>
            {record.source === 'support_case' || record.source === 'prototype'
              ? tr(lang, 'Internal operational history — not sent to customers', 'Historique opérationnel interne — non envoyé aux clients')
              : tr(lang, 'History', 'Historique')}
          </p>
          <ol className="mt-1 space-y-1">
            {record.history.map((entry, i) => (
              <li key={i} className="text-sm text-[#101820]">
                <span className="text-[#52616B]">{entry.date}</span> — {entry.text[lang]}
              </li>
            ))}
          </ol>
        </div>
      )}

      {needsReason && (
        <div className="mt-4 border-t border-[#E6ECEF] pt-3" data-testid="trust-actions">
          <label className="block text-sm font-medium text-[#101820]">
            {claimDecision
              ? tr(lang, 'Reason (recorded in the audit trail)', 'Motif (inscrit au journal d’audit)')
              : caseActions
                ? tr(lang, 'Internal note or resolution (kept in this case only — not copied to the audit trail)', 'Note interne ou résolution (conservée dans ce dossier — non copiée au journal d’audit)')
                : tr(lang, 'Outcome note (kept in this matter’s history)', 'Note de résultat (conservée dans l’historique du dossier)')}
            <textarea
              data-testid={caseActions ? 'trust-case-note' : 'trust-reason'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`${inputCls} mt-1 w-full`}
              rows={2}
            />
          </label>

          {claimDecision && (
            <div className="mt-2 space-y-2">
              <ConfirmCheckbox
                checked={confirmed}
                onChange={setConfirmed}
                label={tr(lang, 'I confirm this decides directory status only and grants no representative authority.', 'Je confirme que ceci décide seulement du statut d’annuaire, sans accorder d’autorité de représentation.')}
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnCls} disabled={!confirmed || !reason.trim()} onClick={() => run({ kind: 'organisation', id: record.orgId!, decision: 'approved', reason })}>
                  {tr(lang, 'Approve claim', 'Approuver la demande')}
                </button>
                <button type="button" className={btnDangerCls} disabled={!confirmed || !reason.trim()} onClick={() => run({ kind: 'organisation', id: record.orgId!, decision: 'declined', reason })}>
                  {tr(lang, 'Decline claim', 'Refuser la demande')}
                </button>
              </div>
            </div>
          )}

          {caseActions && (
            <div className="mt-2 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnSecondaryCls} disabled={!reason.trim()} onClick={() => run({ kind: 'caseNote', id: record.ref, note: reason, reason: 'Internal note added from Trust & Safety.' })}>
                  {tr(lang, 'Add internal note', 'Ajouter une note interne')}
                </button>
                <button type="button" className={btnCls} disabled={!reason.trim()} onClick={() => run({ kind: 'caseResolve', id: record.ref, resolution: reason, reason: 'Resolution recorded from Trust & Safety.' })}>
                  {tr(lang, 'Record resolution', 'Enregistrer la résolution')}
                </button>
              </div>
              {record.status !== 'escalated' && (
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-2.5">
                  <label className="block text-xs font-medium text-[#101820]">
                    {tr(
                      lang,
                      'Escalation reason (recorded in the audit trail — do not paste private case notes)',
                      'Motif d’escalade (inscrit au journal d’audit — ne pas coller de notes internes)'
                    )}
                    <input
                      type="text"
                      data-testid="trust-escalation-reason"
                      value={escalationReason}
                      onChange={(e) => setEscalationReason(e.target.value)}
                      placeholder={tr(lang, 'e.g. Escalated for senior review', 'ex. Escaladé pour examen senior')}
                      className={`${inputCls} mt-1 w-full`}
                    />
                  </label>
                  <div className="mt-2">
                    <button
                      type="button"
                      className={btnSecondaryCls}
                      disabled={!escalationReason.trim()}
                      onClick={() => run({ kind: 'caseEscalate', id: record.ref, reason: escalationReason })}
                    >
                      {tr(lang, 'Escalate', 'Escalader')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {prototypeActions && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {record.status !== 'investigating' && (
                <button type="button" className={btnSecondaryCls} disabled={!reason.trim()} onClick={() => run({ kind: 'trustOutcome', ref: record.ref, status: 'investigating', reason })}>
                  {tr(lang, 'Start review', 'Commencer l’examen')}
                </button>
              )}
              {record.status !== 'referred' && (
                <button type="button" className={btnSecondaryCls} disabled={!reason.trim()} onClick={() => run({ kind: 'trustOutcome', ref: record.ref, status: 'referred', reason })}>
                  {record.tabs.includes('credentials')
                    ? tr(lang, 'Refer to issuing institution', 'Transmettre à l’établissement')
                    : tr(lang, 'Record referral', 'Enregistrer la transmission')}
                </button>
              )}
              <button type="button" className={btnCls} disabled={!reason.trim()} onClick={() => run({ kind: 'trustOutcome', ref: record.ref, status: 'resolved', reason })}>
                {tr(lang, 'Record resolution', 'Enregistrer la résolution')}
              </button>
              <span className={tinyCls}>{tr(lang, 'Prototype only: nothing is sent and no account, claim or credential changes.', 'Prototype : rien n’est envoyé ; aucun compte, demande ou titre ne change.')}</span>
            </div>
          )}
        </div>
      )}

      {!needsReason && (
        <p className={`mt-3 ${tinyCls}`}>
          {isClosed
            ? tr(lang, 'This record is closed. No action is available.', 'Ce dossier est clos. Aucune action disponible.')
            : record.source === 'verification_request' || isVerification
              ? tr(lang, 'Oversight only: operators cannot certify or change a verification.', 'Supervision uniquement : les opérateurs ne peuvent ni certifier ni modifier une vérification.')
              : tr(lang, 'Your permissions allow viewing only, or the action sits with an existing control linked above.', 'Vos autorisations permettent la consultation, ou l’action relève d’un contrôle existant lié ci-dessus.')}
        </p>
      )}
    </section>
  );
}
