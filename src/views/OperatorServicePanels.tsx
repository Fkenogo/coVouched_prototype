import { useState } from 'react';
import {
  CasePriority,
  CaseStatus,
  CatalogueOffer,
  IncidentStatus,
  OperatorAuditEntry,
  SupportCase,
  canOperate,
  getExtendedOperations,
  getOperatorOperations,
} from '../domain';
import {
  ADMIN_AUDIT_CATEGORY_LABELS,
  projectAdminAuditEntries,
  type AdminAuditEntryDTO,
} from '../domain/operatorAdmin';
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

const STATUS_LABEL: Record<string, [string, string]> = {
  open: ['Open', 'Ouvert'],
  investigating: ['Investigating', 'En cours'],
  escalated: ['Escalated', 'Escaladé'],
  resolved: ['Resolved', 'Résolu'],
};

const STATUS_TONE: Record<string, 'ok' | 'warn' | 'danger' | 'neutral'> = {
  open: 'warn',
  investigating: 'warn',
  escalated: 'danger',
  resolved: 'ok',
};

const PRIORITY_LABEL: Record<CasePriority, [string, string]> = {
  low: ['Low', 'Basse'],
  normal: ['Normal', 'Normale'],
  high: ['High', 'Haute'],
};

const CATEGORY_LABEL: Record<string, [string, string]> = {
  account: ['Account', 'Compte'],
  verification: ['Verification', 'Vérification'],
  organisation: ['Organisation', 'Organisation'],
  partner: ['Partner', 'Partenaire'],
  onboarding: ['Onboarding', 'Intégration'],
  commercial: ['Commercial', 'Commercial'],
};

function CaseActions({ supportCase, state, lang, actor, execute }: PanelProps & { supportCase: SupportCase }) {
  const canManage = canOperate(state, actor, 'support.manage');
  const ext = getExtendedOperations(state);
  const [assignee, setAssignee] = useState<string>(supportCase.assignedTo ?? '');
  const [assignReason, setAssignReason] = useState('');
  const [note, setNote] = useState('');
  const [noteReason, setNoteReason] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [escalateConfirm, setEscalateConfirm] = useState(false);
  const [resolution, setResolution] = useState('');
  const [resolveReason, setResolveReason] = useState('');
  const [resolveConfirm, setResolveConfirm] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenConfirm, setReopenConfirm] = useState(false);

  if (!canManage) {
    return (
      <Notice tone="neutral">
        {L(lang, 'Read-only support case. Assignment, notes, escalation and resolution require the support action permission.', 'Dossier d’assistance en lecture seule. Assignation, notes, escalade et résolution exigent l’autorisation d’action.')}
      </Notice>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#D9E0E3] p-3">
        <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Assignment', 'Assignation')}</h4>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            {L(lang, 'Assigned operator', 'Opérateur assigné')}
            <select className={`${inputCls} mt-1 block w-full`} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">{L(lang, 'Unassigned', 'Non assigné')}</option>
              {ext.staff.filter((s) => s.enabled).map((s) => (
                <option key={s.id} value={s.id}>{state.people[s.id]?.fullName ?? s.id}</option>
              ))}
            </select>
          </label>
          <label className="min-w-[180px] flex-1 text-sm">
            {L(lang, 'Assignment reason', 'Motif d’assignation')}
            <input className={`${inputCls} mt-1 block w-full`} value={assignReason} onChange={(e) => setAssignReason(e.target.value)} />
          </label>
          <button
            type="button"
            className={btnSecondaryCls}
            disabled={!assignReason.trim()}
            onClick={() => {
              const ok = execute({ kind: 'caseAssign', id: supportCase.id, assignee: (assignee || null) as ReturnType<typeof getExtendedOperations>['staff'][number]['id'] | null, reason: assignReason });
              if (ok) setAssignReason('');
            }}
          >
            {L(lang, 'Update assignment', 'Mettre à jour l’assignation')}
          </button>
        </div>
      </div>

      <div className="rounded border border-[#D9E0E3] p-3">
        <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Add case note', 'Ajouter une note')}</h4>
        <label className="mt-2 block text-sm">
          {L(lang, 'Note', 'Note')}
          <textarea className={`${inputCls} mt-1 block min-h-[72px] w-full`} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <label className="mt-2 block text-sm">
          {L(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
          <input className={`${inputCls} mt-1 block w-full`} value={noteReason} onChange={(e) => setNoteReason(e.target.value)} />
        </label>
        <button
          type="button"
          className={`${btnSecondaryCls} mt-2`}
          disabled={!note.trim() || !noteReason.trim()}
          onClick={() => {
            const ok = execute({ kind: 'caseNote', id: supportCase.id, note, reason: noteReason });
            if (ok) {
              setNote('');
              setNoteReason('');
            }
          }}
        >
          {L(lang, 'Add note', 'Ajouter la note')}
        </button>
      </div>

      {supportCase.status !== 'resolved' && (
        <>
          {supportCase.status !== 'escalated' && (
            <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
              <h4 className="text-sm font-semibold text-[#8A4B00]">{L(lang, 'Escalate case', 'Escalader le dossier')}</h4>
              <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Sets status to escalated and priority to high. It does not change account access or verification evidence.', 'Définit l’état sur escaladé et la priorité sur haute. Ne modifie ni les accès ni les preuves.')}</p>
              <label className="mt-2 block text-sm">
                {L(lang, 'Escalation reason (required)', 'Motif d’escalade (requis)')}
                <input className={`${inputCls} mt-1 block w-full`} value={escalateReason} onChange={(e) => setEscalateReason(e.target.value)} />
              </label>
              <div className="mt-2">
                <ConfirmCheckbox checked={escalateConfirm} onChange={setEscalateConfirm} label={L(lang, 'I confirm this escalation.', 'Je confirme cette escalade.')} />
              </div>
              <button
                type="button"
                className={`${btnDangerCls} mt-2`}
                disabled={!escalateReason.trim() || !escalateConfirm}
                onClick={() => {
                  const ok = execute({ kind: 'caseEscalate', id: supportCase.id, reason: escalateReason });
                  if (ok) {
                    setEscalateReason('');
                    setEscalateConfirm(false);
                  }
                }}
              >
                {L(lang, 'Confirm escalation', 'Confirmer l’escalade')}
              </button>
            </div>
          )}

          <div className="rounded border border-[#D9E0E3] p-3">
            <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Resolve case', 'Résoudre le dossier')}</h4>
            <p className={`mt-1 ${tinyCls}`}>
              {L(lang, 'Support resolution does not change verification evidence, account access, organisation claims or representative authority. Use the specific management view for those actions.', 'La résolution par l’assistance ne modifie ni les preuves de vérification, ni les accès, ni les demandes d’organisation, ni l’autorité des représentants. Utilisez la vue de gestion concernée.')}
            </p>
            <label className="mt-2 block text-sm">
              {L(lang, 'Resolution note (required)', 'Note de résolution (requise)')}
              <textarea className={`${inputCls} mt-1 block min-h-[72px] w-full`} value={resolution} onChange={(e) => setResolution(e.target.value)} />
            </label>
            <label className="mt-2 block text-sm">
              {L(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
              <input className={`${inputCls} mt-1 block w-full`} value={resolveReason} onChange={(e) => setResolveReason(e.target.value)} />
            </label>
            <div className="mt-2">
              <ConfirmCheckbox checked={resolveConfirm} onChange={setResolveConfirm} label={L(lang, 'I confirm this resolution. It does not change account access or evidence.', 'Je confirme cette résolution. Elle ne modifie ni les accès ni les preuves.')} />
            </div>
            <button
              type="button"
              className={`${btnCls} mt-2`}
              disabled={!resolution.trim() || !resolveReason.trim() || !resolveConfirm}
              onClick={() => {
                const ok = execute({ kind: 'caseResolve', id: supportCase.id, resolution, reason: resolveReason });
                if (ok) {
                  setResolution('');
                  setResolveReason('');
                  setResolveConfirm(false);
                }
              }}
            >
              {L(lang, 'Confirm resolution', 'Confirmer la résolution')}
            </button>
          </div>
        </>
      )}

      {supportCase.status === 'resolved' && (
        <div className="rounded border border-[#D9E0E3] p-3">
          <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Reopen case', 'Rouvrir le dossier')}</h4>
          <label className="mt-2 block text-sm">
            {L(lang, 'Reopen reason (required)', 'Motif de réouverture (requis)')}
            <input className={`${inputCls} mt-1 block w-full`} value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} />
          </label>
          <div className="mt-2">
            <ConfirmCheckbox checked={reopenConfirm} onChange={setReopenConfirm} label={L(lang, 'I confirm reopening this case.', 'Je confirme la réouverture de ce dossier.')} />
          </div>
          <button
            type="button"
            className={`${btnSecondaryCls} mt-2`}
            disabled={!reopenReason.trim() || !reopenConfirm}
            onClick={() => {
              const ok = execute({ kind: 'case', id: supportCase.id, status: 'open', reason: reopenReason });
              if (ok) {
                setReopenReason('');
                setReopenConfirm(false);
              }
            }}
          >
            {L(lang, 'Confirm reopen', 'Confirmer la réouverture')}
          </button>
        </div>
      )}
    </div>
  );
}

export function OperatorSupportPanel({
  state,
  lang,
  actor,
  execute,
  initialCaseId,
  initialStatusFilter = 'all',
}: PanelProps & { initialCaseId?: string; initialStatusFilter?: 'all' | 'unresolved' | CaseStatus }) {
  const ext = getExtendedOperations(state);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unresolved' | CaseStatus>(initialStatusFilter);
  const [selectedId, setSelectedId] = useState(initialCaseId ?? 'SUP-001');
  const q = query.trim().toLowerCase();
  const filtered = ext.cases
    .filter((c) => !q || [c.id, c.titleEn, c.titleFr, c.descriptionEn, c.descriptionFr, c.category].join(' ').toLowerCase().includes(q))
    .filter((c) =>
      statusFilter === 'all'
        ? true
        : statusFilter === 'unresolved'
          ? c.status !== 'resolved'
          : c.status === statusFilter
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const selected = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? (statusFilter === 'all' ? ext.cases.find((c) => c.id === selectedId) : undefined);
  const personName = selected?.personId ? state.people[selected.personId]?.fullName : undefined;
  const orgName = selected?.organisationId ? state.organisations.find((o) => o.id === selected.organisationId)?.name : undefined;
  const partnerName = selected?.partnerOrgId ? state.organisations.find((o) => o.id === selected.partnerOrgId)?.name : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Support cases', 'Dossiers d’assistance')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Case detail, assignment, notes, escalation and resolution. Support resolution cannot change verification evidence or account access implicitly.', 'Détail, assignation, notes, escalade et résolution. La résolution ne modifie jamais implicitement les preuves ni les accès.')}
        </p>
        <div className="mt-3 space-y-2">
          <input
            className={`${inputCls} block w-full`}
            aria-label={L(lang, 'Search support cases', 'Rechercher des dossiers d’assistance')}
            placeholder={L(lang, 'Search case id, title, category…', 'Rechercher identifiant, titre, catégorie…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className={`${inputCls} w-full`} aria-label={L(lang, 'Case status filter', 'Filtre d’état du dossier')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unresolved' | CaseStatus)}>
            <option value="all">{L(lang, 'All statuses', 'Tous les états')}</option>
            <option value="unresolved">{L(lang, 'Unresolved', 'Non résolus')}</option>
            {(Object.keys(STATUS_LABEL) as CaseStatus[]).map((s) => (
              <option key={s} value={s}>{L(lang, ...STATUS_LABEL[s])}</option>
            ))}
          </select>
        </div>
        <p className={`mt-2 ${tinyCls}`}>{filtered.length} {L(lang, 'cases', 'dossiers')}</p>
        <div className="mt-1 divide-y divide-[#D9E0E3] border-y border-[#D9E0E3]">
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={`flex w-full flex-wrap items-center justify-between gap-2 px-2 py-3 text-left ${selected?.id === c.id ? 'bg-[#EEF6FA]' : 'hover:bg-[#F8F8F8]'}`}
            >
              <span className="min-w-0">
                <strong className="block text-sm text-[#101820]">{L(lang, c.titleEn, c.titleFr)}</strong>
                <span className="block text-xs text-[#52616B]">
                  {c.id} · {L(lang, ...CATEGORY_LABEL[c.category])} · {c.createdAt}
                </span>
              </span>
              <span className="flex flex-wrap gap-1">
                <StatusBadge tone={STATUS_TONE[c.status]}>{L(lang, ...STATUS_LABEL[c.status])}</StatusBadge>
                {c.priority === 'high' && <StatusBadge tone="danger">{L(lang, ...PRIORITY_LABEL.high)}</StatusBadge>}
              </span>
            </button>
          ))}
          {!filtered.length && <p className="py-4 text-sm text-[#52616B]">{L(lang, 'No support cases match these filters.', 'Aucun dossier ne correspond à ces filtres.')}</p>}
        </div>
      </section>

      {selected && (
        <div className="space-y-4">
          <section className={panelCls}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#176480]">{L(lang, 'Support case detail', 'Détail du dossier d’assistance')}</p>
                <h3 className="mt-1 text-xl font-semibold text-[#101820]">{L(lang, selected.titleEn, selected.titleFr)}</h3>
                <p className="text-sm text-[#52616B]">{selected.id} · {L(lang, ...CATEGORY_LABEL[selected.category])}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge tone={STATUS_TONE[selected.status]}>{L(lang, ...STATUS_LABEL[selected.status])}</StatusBadge>
                <StatusBadge tone={selected.priority === 'high' ? 'danger' : selected.priority === 'normal' ? 'neutral' : 'ok'}>
                  {L(lang, ...PRIORITY_LABEL[selected.priority])}
                </StatusBadge>
              </div>
            </div>
            <p className="mt-2 text-sm text-[#101820]">{L(lang, selected.descriptionEn, selected.descriptionFr)}</p>
            <dl className="mt-3 grid gap-1 text-xs text-[#52616B] sm:grid-cols-2">
              <div><dt className="inline">{L(lang, 'Created', 'Créé')}: </dt><dd className="inline">{selected.createdAt}</dd></div>
              <div><dt className="inline">{L(lang, 'Updated', 'Mis à jour')}: </dt><dd className="inline">{selected.updatedAt ?? selected.createdAt}</dd></div>
              <div><dt className="inline">{L(lang, 'Assigned to', 'Assigné à')}: </dt><dd className="inline">{selected.assignedTo ? state.people[selected.assignedTo]?.fullName ?? selected.assignedTo : L(lang, 'Unassigned', 'Non assigné')}</dd></div>
              <div><dt className="inline">{L(lang, 'Linked account', 'Compte lié')}: </dt><dd className="inline">{personName ?? '—'}</dd></div>
              <div><dt className="inline">{L(lang, 'Linked organisation', 'Organisation liée')}: </dt><dd className="inline">{orgName ?? '—'}</dd></div>
              <div><dt className="inline">{L(lang, 'Linked partner', 'Partenaire lié')}: </dt><dd className="inline">{partnerName ?? '—'}</dd></div>
            </dl>
            {selected.resolutionNote && (
              <div className="mt-3 rounded border border-[#C5DEC0] bg-[#EEF5EC] p-2.5 text-sm text-[#35642B]">
                <strong>{L(lang, 'Resolution', 'Résolution')}:</strong> {selected.resolutionNote}
              </div>
            )}
            <div className="mt-4">
              <h4 className="text-sm font-semibold text-[#101820]">{L(lang, 'Case history and notes', 'Historique et notes')}</h4>
              {!selected.notes.length && <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No notes recorded yet.', 'Aucune note enregistrée.')}</p>}
              <ol className="mt-2 space-y-2">
                {selected.notes.map((n) => (
                  <li key={n.id} className="rounded border border-[#D9E0E3] p-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#176480]">
                        {n.kind === 'note'
                          ? L(lang, 'Note', 'Note')
                          : n.kind === 'assignment'
                            ? L(lang, 'Assignment', 'Assignation')
                            : n.kind === 'escalation'
                              ? L(lang, 'Escalation', 'Escalade')
                              : n.kind === 'resolution'
                                ? L(lang, 'Resolution', 'Résolution')
                                : L(lang, 'Status change', 'Changement d’état')}
                      </span>
                      <span className="text-xs text-[#52616B]">{n.at} · {n.actorName}</span>
                    </div>
                    <p className="mt-1 text-[#101820]">{n.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className={panelCls}>
            <h3 className="font-semibold text-[#101820]">{L(lang, 'Support actions', 'Actions d’assistance')}</h3>
            <div className="mt-2">
              <CaseActions
                key={`${selected.id}-${selected.status}-${selected.priority}-${selected.assignedTo ?? 'none'}-${selected.notes.length}`}
                supportCase={selected}
                state={state}
                lang={lang}
                actor={actor}
                execute={execute}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function OfferRow({ offer, state, lang, actor, execute }: PanelProps & { offer: CatalogueOffer }) {
  const canPropose = canOperate(state, actor, 'commercial.propose');
  const [price, setPrice] = useState(offer.price !== undefined ? String(offer.price) : '');
  const [currency, setCurrency] = useState<NonNullable<CatalogueOffer['currency']>>(offer.currency ?? 'USD');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="space-y-2 border-t border-[#D9E0E3] py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{L(lang, offer.titleEn, offer.titleFr)}</strong>
        {offer.core ? (
          <StatusBadge tone="ok">{L(lang, 'Free core service · Protected', 'Service de base gratuit · Protégé')}</StatusBadge>
        ) : (
          <StatusBadge tone={offer.listed ? 'warn' : 'neutral'}>
            {offer.listed ? L(lang, 'Listed as proposal', 'Proposé') : L(lang, 'Unlisted proposal', 'Proposition non publiée')}
          </StatusBadge>
        )}
      </div>
      <p className={`${tinyCls}`}>{L(lang, offer.descriptionEn ?? '', offer.descriptionFr ?? '')}</p>
      {offer.core ? (
        <p className={`${tinyCls}`}>{L(lang, 'Core access stays free and cannot be priced or unlisted.', 'L’accès de base reste gratuit et ne peut être tarifé ni retiré.')}</p>
      ) : (
        <>
          <p className="text-sm text-[#52616B]">
            {offer.price ? `${offer.price} ${offer.currency}` : L(lang, 'No price set', 'Sans prix')}
          </p>
          {canPropose && (
            <form
              className="space-y-2 rounded border border-[#D9E0E3] p-3"
              onSubmit={(e) => {
                e.preventDefault();
                const ok = execute({
                  kind: 'offer',
                  id: offer.id,
                  listed: !offer.listed,
                  price: price.trim() ? Number(price) : offer.price,
                  currency: price.trim() ? currency : offer.currency,
                  reason,
                });
                if (ok) {
                  setReason('');
                  setConfirmed(false);
                }
              }}
            >
              <div className="flex flex-wrap gap-2">
                <input
                  className={`${inputCls} w-28`}
                  type="number"
                  min="0.01"
                  step="any"
                  placeholder={L(lang, 'Price', 'Prix')}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  aria-label={L(lang, 'Proposed price', 'Prix proposé')}
                />
                <select
                  className={inputCls}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as typeof currency)}
                  aria-label={L(lang, 'Currency', 'Devise')}
                >
                  {(['USD', 'BIF', 'UGX', 'RWF', 'KES'] as const).map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <label className="block text-sm">
                {L(lang, 'Proposal reason (required)', 'Motif de la proposition (requis)')}
                <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <ConfirmCheckbox
                checked={confirmed}
                onChange={setConfirmed}
                label={L(lang, 'I confirm this proposal change. It creates no payment, approved price or entitlement.', 'Je confirme ce changement de proposition. Aucun paiement, prix approuvé ou droit n’est créé.')}
              />
              <button type="submit" className={btnCls} disabled={!reason.trim() || !confirmed}>
                {offer.listed ? L(lang, 'Update / unlist proposal', 'Mettre à jour / retirer') : L(lang, 'Update / list proposal', 'Mettre à jour / publier')}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}

function CommercialRequestRow({ request, state, lang, actor, execute }: PanelProps & { request: ReturnType<typeof getExtendedOperations>['commercialRequests'][number] }) {
  const canDecide = canOperate(state, actor, 'commercial.decide');
  const ops = getOperatorOperations(state);
  const offer = ops.catalogue.find((o) => o.id === request.offerId);
  const org = state.organisations.find((o) => o.id === request.organisationId);
  const [decision, setDecision] = useState<'approved' | 'declined' | null>(null);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="space-y-2 border-t border-[#D9E0E3] py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{org?.name ?? request.organisationId} · {offer ? L(lang, offer.titleEn, offer.titleFr) : request.offerId}</strong>
        <StatusBadge tone={request.status === 'pending' ? 'warn' : request.status === 'approved' ? 'ok' : 'danger'}>
          {request.status === 'pending' ? L(lang, 'Pending', 'En attente') : request.status === 'approved' ? L(lang, 'Approved (demo)', 'Approuvée (démo)') : L(lang, 'Declined', 'Refusée')}
        </StatusBadge>
      </div>
      <p className="text-sm text-[#52616B]">
        {request.id} · {L(lang, 'Requested', 'Demandée')}: {request.requestedAt}
      </p>
      {request.noteEn && <p className="text-sm">{L(lang, request.noteEn, request.noteFr ?? request.noteEn)}</p>}
      {request.decisionReason && (
        <p className={`${tinyCls}`}>
          {L(lang, 'Decision', 'Décision')}: {request.decidedAt} · {state.people[request.decidedBy as keyof typeof state.people]?.fullName ?? request.decidedBy} · {request.decisionReason}
        </p>
      )}
      {request.status === 'pending' && canDecide && (
        <div className="space-y-2">
          {!decision && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => { setDecision('approved'); setConfirmed(false); }}>
                {L(lang, 'Approve proposal request…', 'Approuver la demande…')}
              </button>
              <button type="button" className={btnDangerCls} onClick={() => { setDecision('declined'); setConfirmed(false); }}>
                {L(lang, 'Decline request…', 'Refuser la demande…')}
              </button>
            </div>
          )}
          {decision && (
            <div className="space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
              <p className="text-sm font-medium text-[#8A4B00]">
                {decision === 'approved'
                  ? L(lang, 'Confirm demo approval of this commercial request.', 'Confirmer l’approbation de démonstration de cette demande.')
                  : L(lang, 'Confirm decline of this commercial request.', 'Confirmer le refus de cette demande commerciale.')}
              </p>
              <p className={tinyCls}>
                {L(lang, 'Impact: records a demo decision only. No payment, invoice, approved price or entitlement is created. Core access stays free.', 'Effet : enregistre uniquement une décision de démonstration. Aucun paiement, prix approuvé ou droit n’est créé. L’accès de base reste gratuit.')}
              </p>
              <label className="block text-sm">
                {L(lang, 'Decision reason (required)', 'Motif de la décision (requis)')}
                <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this commercial request decision.', 'Je confirme cette décision commerciale.')} />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={decision === 'approved' ? btnCls : btnDangerCls}
                  disabled={!reason.trim() || !confirmed}
                  onClick={() => {
                    const ok = execute({ kind: 'commercial', id: request.id, status: decision, reason });
                    if (ok) {
                      setDecision(null);
                      setReason('');
                      setConfirmed(false);
                    }
                  }}
                >
                  {L(lang, 'Confirm decision', 'Confirmer la décision')}
                </button>
                <button type="button" className={btnSecondaryCls} onClick={() => { setDecision(null); setReason(''); setConfirmed(false); }}>
                  {L(lang, 'Cancel', 'Annuler')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {request.status === 'pending' && !canDecide && (
        <p className={tinyCls}>{L(lang, 'Read-only: deciding commercial requests requires the commercial decision action.', 'Lecture seule : décider des demandes commerciales exige l’autorisation correspondante.')}</p>
      )}
    </div>
  );
}

export function OperatorCommercialPanel({ state, lang, actor, execute }: PanelProps) {
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Commercial service proposals', 'Propositions de services commerciaux')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Core access stays free. Optional service listings and prices are proposals only: no payment, approved price or entitlement is implemented. Listing never affects discovery or evidence.', 'L’accès de base reste gratuit. Les publications et prix sont uniquement des propositions : aucun paiement, prix approuvé ou droit n’est mis en œuvre. La publication n’affecte jamais la découverte ni les preuves.')}
        </p>
        {ops.catalogue.map((offer) => (
          <OfferRow
            key={`${offer.id}-${offer.listed}-${offer.price ?? 'none'}-${offer.currency ?? 'none'}`}
            offer={offer}
            state={state}
            lang={lang}
            actor={actor}
            execute={execute}
          />
        ))}
      </section>

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">{L(lang, 'Commercial requests', 'Demandes commerciales')}</h2>
        <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Synthetic requests linked to organisations or partners. Decision records a demo outcome only, with reason and audit.', 'Demandes synthétiques liées aux organisations ou partenaires. La décision enregistre uniquement un résultat de démonstration, avec motif et audit.')}</p>
        {ext.commercialRequests.map((req) => (
          <CommercialRequestRow
            key={`${req.id}-${req.status}`}
            request={req}
            state={state}
            lang={lang}
            actor={actor}
            execute={execute}
          />
        ))}
        {!ext.commercialRequests.length && <p className={mutedCls}>{L(lang, 'No commercial requests recorded.', 'Aucune demande commerciale enregistrée.')}</p>}
      </section>
    </div>
  );
}

export function OperatorHealthPanel({ state, lang, actor, execute }: PanelProps) {
  const ops = getOperatorOperations(state);
  const canManage = canOperate(state, actor, 'health.manage');
  const [reason, setReason] = useState('');
  const [releaseConfirmed, setReleaseConfirmed] = useState(false);

  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Simulated incident register', 'Registre d’incidents simulés')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Retained simulated incident management. This register is not connected to monitoring or live telemetry.', 'Gestion simulée des incidents conservée. Ce registre n’est connecté ni à la supervision ni à une télémétrie réelle.')}
        </p>
        {!canManage && (
          <div className="mt-2">
            <Notice tone="neutral">{L(lang, 'Read-only health view. Updating incidents or simulating a release requires the health action permission.', 'Vue santé en lecture seule. Mettre à jour les incidents ou simuler une version exige l’autorisation d’action.')}</Notice>
          </div>
        )}
        <label className="mt-3 block text-sm">
          {L(lang, 'Reason for incident or release update', 'Motif de mise à jour d’incident ou de version')}
          <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} disabled={!canManage} />
        </label>
        <div className="mt-3 space-y-2">
          {ops.incidents.map((incident) => (
            <div key={incident.id} className="rounded border border-[#D9E0E3] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <strong className="text-sm text-[#101820]">{L(lang, incident.titleEn, incident.titleFr)}</strong>
                  <p className="text-xs text-[#52616B]">{incident.id} · {incident.service} · {L(lang, 'opened', 'ouvert')} {incident.openedAt ?? '—'}{incident.updatedAt ? ` · ${L(lang, 'updated', 'mis à jour')} ${incident.updatedAt}` : ''}</p>
                </div>
                <select
                  className={inputCls}
                  aria-label={L(lang, 'Incident status', 'État de l’incident')}
                  value={incident.status}
                  disabled={!canManage || !reason.trim()}
                  onChange={(e) => {
                    const ok = execute({ kind: 'incident', id: incident.id, status: e.target.value as IncidentStatus, reason });
                    if (ok) setReason('');
                  }}
                >
                  <option value="open">{L(lang, 'Open', 'Ouvert')}</option>
                  <option value="investigating">{L(lang, 'Investigating', 'En cours')}</option>
                  <option value="resolved">{L(lang, 'Resolved', 'Résolu')}</option>
                </select>
              </div>
              {(incident.summaryEn || incident.summaryFr) && (
                <p className={`mt-2 ${tinyCls}`}>{L(lang, incident.summaryEn ?? '', incident.summaryFr ?? '')}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">{L(lang, 'Release readiness', 'Préparation de version')}</h2>
        <p className="mt-1 text-sm">
          <strong>{ops.release.version}</strong> · {ops.release.status === 'staged' ? L(lang, 'Staged', 'Préparée') : L(lang, 'Simulated release complete', 'Publication simulée terminée')}
        </p>
        {(ops.release.notesEn || ops.release.notesFr) && (
          <p className={`mt-1 ${tinyCls}`}>{L(lang, ops.release.notesEn ?? '', ops.release.notesFr ?? '')}</p>
        )}
        <p className={`mt-2 ${tinyCls}`}>
          {L(lang, 'Release readiness is simulated in local state. No software is deployed or published by this action.', 'La préparation de version est simulée localement. Aucun logiciel n’est déployé ni publié par cette action.')}
        </p>
        {canManage && ops.release.status === 'staged' && (
          <div className="mt-3 space-y-2 rounded border border-[#D9E0E3] p-3">
            <ConfirmCheckbox
              checked={releaseConfirmed}
              onChange={setReleaseConfirmed}
              label={L(lang, 'I confirm this simulated release action. It does not deploy software.', 'Je confirme cette action de publication simulée. Elle ne déploie aucun logiciel.')}
            />
            <button
              type="button"
              className={btnCls}
              disabled={!reason.trim() || !releaseConfirmed}
              onClick={() => {
                const ok = execute({ kind: 'release', reason });
                if (ok) {
                  setReason('');
                  setReleaseConfirmed(false);
                }
              }}
            >
              {L(lang, 'Mark simulated release complete', 'Marquer la publication simulée terminée')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function OnboardingPauseConfig({ state, lang, actor, execute }: PanelProps) {
  const ext = getExtendedOperations(state);
  const canManage = canOperate(state, actor, 'configuration.manage');
  const current = ext.partnerOnboardingPaused;
  const [proposed, setProposed] = useState(current);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const changed = proposed !== current;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded border border-[#D9E0E3] p-2.5">
          <span className="block text-xs text-[#52616B]">{L(lang, 'Current value', 'Valeur actuelle')}</span>
          <strong className="text-sm">{current ? L(lang, 'New partner batch staging paused', 'Préparation de nouveaux lots suspendue') : L(lang, 'New partner batch staging enabled', 'Préparation de nouveaux lots activée')}</strong>
        </div>
        <div className="rounded border border-[#D9E0E3] p-2.5">
          <span className="block text-xs text-[#52616B]">{L(lang, 'Proposed value', 'Valeur proposée')}</span>
          <div className="mt-1 flex flex-wrap gap-3">
            <label className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="pause-proposed" checked={!proposed} disabled={!canManage} onChange={() => setProposed(false)} />
              {L(lang, 'Enabled', 'Activée')}
            </label>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="pause-proposed" checked={proposed} disabled={!canManage} onChange={() => setProposed(true)} />
              {L(lang, 'Paused', 'Suspendue')}
            </label>
          </div>
        </div>
      </div>
      <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-xs text-[#8A4B00]">
        <strong>{L(lang, 'Impact', 'Effet')}:</strong>{' '}
        {L(
          lang,
          'Pausing blocks new partner batch staging for all partners. Existing batches, drafts, invitations, accounts, claims and verification evidence are preserved. Directory claims and representative authority are not changed.',
          'La suspension bloque la préparation de nouveaux lots partenaires pour tous les partenaires. Les lots, brouillons, invitations, comptes, demandes et preuves existants sont conservés. Les demandes d’annuaire et l’autorité des représentants ne changent pas.'
        )}
      </div>
      {canManage ? (
        <div className="space-y-2">
          <label className="block text-sm">
            {L(lang, 'Change reason (required)', 'Motif du changement (requis)')}
            <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <ConfirmCheckbox
            checked={confirmed}
            onChange={setConfirmed}
            label={L(lang, 'I confirm this configuration change and have reviewed the impact.', 'Je confirme cette modification de configuration et j’ai examiné son effet.')}
          />
          <button
            type="button"
            className={btnCls}
            disabled={!changed || !reason.trim() || !confirmed}
            onClick={() => {
              const ok = execute({ kind: 'configuration', paused: proposed, reason, confirmed: true });
              if (ok) {
                setReason('');
                setConfirmed(false);
              }
            }}
          >
            {L(lang, 'Apply configuration change', 'Appliquer la modification')}
          </button>
          {!changed && <p className={tinyCls}>{L(lang, 'Choose a proposed value that differs from the current value.', 'Choisissez une valeur proposée différente de la valeur actuelle.')}</p>}
        </div>
      ) : (
        <Notice tone="neutral">{L(lang, 'Read-only configuration. Changing configuration requires the configuration action permission.', 'Configuration en lecture seule. Modifier la configuration exige l’autorisation d’action correspondante.')}</Notice>
      )}
    </div>
  );
}

export function NoticeConfig({ state, lang, actor, execute }: PanelProps) {
  const ops = getOperatorOperations(state);
  const canManage = canOperate(state, actor, 'configuration.manage');
  const current = ops.maintenanceNotice;
  const [proposed, setProposed] = useState(current);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const changed = proposed !== current;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded border border-[#D9E0E3] p-2.5">
          <span className="block text-xs text-[#52616B]">{L(lang, 'Current value', 'Valeur actuelle')}</span>
          <strong className="text-sm">{current ? L(lang, 'Maintenance notice visible', 'Avis de maintenance visible') : L(lang, 'No maintenance notice', 'Aucun avis de maintenance')}</strong>
        </div>
        <div className="rounded border border-[#D9E0E3] p-2.5">
          <span className="block text-xs text-[#52616B]">{L(lang, 'Proposed value', 'Valeur proposée')}</span>
          <div className="mt-1 flex flex-wrap gap-3">
            <label className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="notice-proposed" checked={!proposed} disabled={!canManage} onChange={() => setProposed(false)} />
              {L(lang, 'Hidden', 'Masqué')}
            </label>
            <label className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="notice-proposed" checked={proposed} disabled={!canManage} onChange={() => setProposed(true)} />
              {L(lang, 'Visible', 'Visible')}
            </label>
          </div>
        </div>
      </div>
      <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-xs text-[#8A4B00]">
        <strong>{L(lang, 'Impact', 'Effet')}:</strong>{' '}
        {L(lang, 'Shows or hides a simulated platform maintenance notice across workspaces. No account, claim, verification or evidence data changes.', 'Affiche ou masque un avis de maintenance simulé dans les espaces. Aucune donnée de compte, de demande, de vérification ou de preuve ne change.')}
      </div>
      {canManage ? (
        <div className="space-y-2">
          <label className="block text-sm">
            {L(lang, 'Change reason (required)', 'Motif du changement (requis)')}
            <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <ConfirmCheckbox checked={confirmed} onChange={setConfirmed} label={L(lang, 'I confirm this configuration change and have reviewed the impact.', 'Je confirme cette modification de configuration et j’ai examiné son effet.')} />
          <button
            type="button"
            className={btnCls}
            disabled={!changed || !reason.trim() || !confirmed}
            onClick={() => {
              const ok = execute({ kind: 'notice', enabled: proposed, reason });
              if (ok) {
                setReason('');
                setConfirmed(false);
              }
            }}
          >
            {L(lang, 'Apply configuration change', 'Appliquer la modification')}
          </button>
          {!changed && <p className={tinyCls}>{L(lang, 'Choose a proposed value that differs from the current value.', 'Choisissez une valeur proposée différente de la valeur actuelle.')}</p>}
        </div>
      ) : (
        <Notice tone="neutral">{L(lang, 'Read-only configuration. Changing configuration requires the configuration action permission.', 'Configuration en lecture seule. Modifier la configuration exige l’autorisation d’action correspondante.')}</Notice>
      )}
    </div>
  );
}

export function OperatorConfigurationPanel(props: PanelProps) {
  const { state, lang } = props;
  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Platform configuration', 'Configuration de la plateforme')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Each change shows the current value, proposed value, impact and a confirmation step. Applied changes are recorded with reason and outcome in the audit trail. Existing records are preserved when pausing new onboarding.', 'Chaque changement montre la valeur actuelle, la valeur proposée, l’effet et une confirmation. Les changements appliqués sont enregistrés avec motif et résultat dans l’audit. Les données existantes sont conservées lors de la suspension.')}
        </p>
      </section>
      <section className={panelCls}>
        <h3 className="font-semibold text-[#101820]">{L(lang, 'Partner batch onboarding', 'Intégration des lots partenaires')}</h3>
        <div className="mt-2">
          <OnboardingPauseConfig key={`onboarding-${getExtendedOperations(state).partnerOnboardingPaused}`} {...props} />
        </div>
      </section>
      <section className={panelCls}>
        <h3 className="font-semibold text-[#101820]">{L(lang, 'Platform maintenance notice', 'Avis de maintenance de la plateforme')}</h3>
        <div className="mt-2">
          <NoticeConfig key={`notice-${getOperatorOperations(state).maintenanceNotice}`} {...props} />
        </div>
      </section>
    </div>
  );
}

function AuditEntryCard({ entry, lang }: { entry: AdminAuditEntryDTO; lang: PanelProps['lang'] }) {
  return (
    <li className="rounded border border-[#D9E0E3] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-[#101820]">{entry.action}</strong>
        <div className="flex items-center gap-1.5">
          {entry.redacted && (
            <StatusBadge tone="warn">{L(lang, 'Restricted details', 'Détails restreints')}</StatusBadge>
          )}
          <StatusBadge tone="ok">{L(lang, 'Completed', 'Terminé')}</StatusBadge>
        </div>
      </div>
      <dl className="mt-1 grid gap-1 text-xs text-[#52616B] sm:grid-cols-2">
        <div><dt className="inline">{L(lang, 'Actor', 'Acteur')}: </dt><dd className="inline">{entry.actorName}</dd></div>
        <div><dt className="inline">{L(lang, 'Target', 'Cible')}: </dt><dd className="inline">{entry.redacted ? L(lang, 'Restricted record', 'Enregistrement restreint') : entry.targetDisplay}</dd></div>
        <div><dt className="inline">{L(lang, 'Area', 'Domaine')}: </dt><dd className="inline">{L(lang, ADMIN_AUDIT_CATEGORY_LABELS[entry.category].en, ADMIN_AUDIT_CATEGORY_LABELS[entry.category].fr)}</dd></div>
        <div><dt className="inline">{L(lang, 'Scope', 'Portée')}: </dt><dd className="inline">{entry.scope}</dd></div>
        <div><dt className="inline">{L(lang, 'Time', 'Heure')}: </dt><dd className="inline">{entry.date} {entry.time}</dd></div>
      </dl>
      <p className="mt-1 text-xs text-[#101820]">
        <strong>{L(lang, 'Reason', 'Motif')}:</strong>{' '}
        {entry.redacted
          ? L(
              lang,
              `Details require ${entry.requiredReadPermission} permission.`,
              `Les détails requièrent l’autorisation ${entry.requiredReadPermission}.`
            )
          : entry.reason}
      </p>
      {!entry.redacted && entry.detail && <p className="mt-1 text-xs text-[#52616B]">{entry.detail}</p>}
      <p className="mt-1 text-[11px] text-[#52616B]">{L(lang, 'Outcome', 'Résultat')}: {L(lang, 'completed', 'terminé')} · {L(lang, 'Audit record', 'Entrée d’audit')} {entry.id}</p>
    </li>
  );
}

export function OperatorAuditPanel({ state, lang, actor }: PanelProps) {
  const projected = projectAdminAuditEntries(state, actor);
  const [query, setQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const scopes = Array.from(new Set(projected.map((a) => a.scope))).sort();
  const q = query.trim().toLowerCase();
  const filtered = projected
    .filter((a) => scopeFilter === 'all' || a.scope === scopeFilter)
    .filter((a) => {
      if (!q) return true;
      // Search operates strictly on projected (already redacted) fields so restricted content cannot be probed.
      return [a.id, a.action, a.target, a.targetDisplay, a.scope, a.reason, a.detail ?? '', a.outcome, a.actorName]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Operator audit history', 'Journal d’audit opérateur')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(lang, 'Searchable record of sensitive operator actions with actor, target, scope, time, reason and outcome. Denied actions are rejected before a state change and are not comprehensively logged in this prototype.', 'Historique recherchable des actions opérateur sensibles avec acteur, cible, portée, heure, motif et résultat. Les actions refusées sont rejetées avant tout changement et ne sont pas journalisées de manière exhaustive dans ce prototype.')}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
          <input
            className={`${inputCls} w-full`}
            aria-label={L(lang, 'Search audit history', 'Rechercher dans l’audit')}
            placeholder={L(lang, 'Search action, actor, target, reason…', 'Rechercher action, acteur, cible, motif…')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <select
            className={`${inputCls} w-full`}
            aria-label={L(lang, 'Audit scope filter', 'Filtre de portée d’audit')}
            value={scopeFilter}
            onChange={(e) => {
              setScopeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">{L(lang, 'All scopes', 'Toutes les portées')}</option>
            {scopes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <p className={`mt-2 ${tinyCls}`}>{filtered.length} {L(lang, 'entries', 'entrées')}</p>
      </section>

      {!filtered.length ? (
        <section className={panelCls}>
          <p className={mutedCls}>{projected.length ? L(lang, 'No audit entries match this search.', 'Aucune entrée d’audit ne correspond à cette recherche.') : L(lang, 'No operator actions recorded yet.', 'Aucune action opérateur enregistrée.')}</p>
        </section>
      ) : (
        <ul className="space-y-2">
          {pageItems.map((entry) => (
            <AuditEntryCard key={entry.id} entry={entry} lang={lang} />
          ))}
        </ul>
      )}

      {filtered.length > pageSize && (
        <div className={panelCls}>
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={btnSecondaryCls} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
              {L(lang, 'Previous', 'Précédent')}
            </button>
            <span className={tinyCls}>{L(lang, 'Page', 'Page')} {safePage} / {totalPages}</span>
            <button type="button" className={btnSecondaryCls} disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
              {L(lang, 'Next', 'Suivant')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
