import { useState } from 'react';
import { DemoState, Language, OperatorCommand, OperatorTab, StaffRole, CaseStatus,
  getExtendedOperations, getOperatorOperations, operatorRole } from '../domain';

type Props = { state: DemoState; lang: Language; onCommand: (command: OperatorCommand) => string | null };
const box = 'rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5';
const field = 'min-h-[42px] rounded border border-[#BFCBD0] bg-white px-3 py-2 text-sm';
const action = 'min-h-[42px] rounded bg-[#176480] px-3 py-2 text-sm font-medium text-white disabled:opacity-50';

export function OperatorStaffPanel({ state, lang, onCommand }: Props) {
  const L = (en: string, fr: string) => lang === 'fr' ? fr : en;
  const [message, setMessage] = useState('');
  if (operatorRole(state, state.activePersona) !== 'admin') return null;
  return <div className="mt-5 space-y-3 border-t border-[#D9E0E3] pt-4">
    <h3 className="font-semibold">{L('Operator permissions', 'Autorisations opérateur')}</h3>
    <p className="text-sm text-[#52616B]">{L('Support handles cases. Commercial manages service proposals. Administrators manage platform operations.', 'L’assistance traite les dossiers. Le commercial gère les propositions. Les administrateurs gèrent la plateforme.')}</p>
    {getExtendedOperations(state).staff.map(s => <form key={s.id + s.role + s.enabled} className="flex flex-wrap items-center gap-2 rounded border border-[#D9E0E3] p-3" onSubmit={e => {
      e.preventDefault();
      const d = new FormData(e.currentTarget);
      const error = onCommand({ kind: 'staff', id: s.id, role: d.get('role') as StaffRole, enabled: d.get('enabled') === 'on', reason: String(d.get('reason') ?? '') });
      setMessage(error ? L('Change denied.', 'Modification refusée.') : L('Permissions recorded.', 'Autorisations enregistrées.'));
    }}>
      <strong className="w-full">{state.people[s.id].fullName}</strong>
      <select className={field} name="role" defaultValue={s.role} aria-label={L('Operator role', 'Rôle opérateur')}>
        <option value="admin">{L('Administrator','Administrateur')}</option>
        <option value="support">{L('Support','Assistance')}</option>
        <option value="commercial">{L('Commercial','Commercial')}</option>
      </select>
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="enabled" defaultChecked={s.enabled} />{L('Enabled','Actif')}</label>
      <input className={field} name="reason" required placeholder={L('Reason','Motif')} aria-label={L('Permission change reason','Motif du changement')} />
      <button className={action}>{L('Save permissions','Enregistrer')}</button>
    </form>)}
    {message && <p role="status" className="text-sm">{message}</p>}
  </div>;
}

export function OperatorExtendedPanel({ state, lang, tab, onCommand }: Props & { tab: OperatorTab }) {
  const L = (en: string, fr: string) => lang === 'fr' ? fr : en;
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const ext = getExtendedOperations(state);
  const ops = getOperatorOperations(state);
  const role = operatorRole(state, state.activePersona);
  const admin = role === 'admin';
  const organisations = state.organisations.filter(o => !o.isPartnerWorkspace);
  const partners = state.organisations.filter(o => o.isPartnerWorkspace);
  const execute = (command: OperatorCommand) => {
    const error = onCommand(command);
    setMessage(error ? L('Action blocked. Check permissions and the current state.', 'Action bloquée. Vérifiez les autorisations et l’état.') : L('Change recorded in audit.', 'Modification enregistrée dans l’audit.'));
    if (!error) setReason('');
  };
  const reasonField = <label className="my-3 block text-sm">{L('Reason for change','Motif du changement')}
    <input className={field + ' mt-1 block w-full'} value={reason} onChange={e => setReason(e.target.value)} /></label>;
  const disabled = !reason.trim();
  const status = message && <p role="status" className="my-2 text-sm text-[#176480]">{message}</p>;
  if (tab === 'overview' || tab === 'usage') {
    const metrics = [
      [L('Active passports','Passeports actifs'), state.passports.filter(p => p.status === 'active').length],
      [L('Verification requests','Demandes de vérification'), state.invitations.length],
      [L('Organisations','Organisations'), organisations.length],
      [L('Partners','Partenaires'), partners.length],
      [L('Private enquiries','Demandes privées'), state.enquiries.length],
      [L('Partner batches','Lots partenaires'), state.partnerBatches.length],
    ];
    return <section className={box}>
      <h2 className="mb-2 text-lg font-semibold">{tab === 'overview' ? L('Platform snapshot','Vue de la plateforme') : L('Usage snapshot','Vue de l’utilisation')}</h2>
      <p className="mb-3 text-sm text-[#52616B]">{L('Counts from current synthetic records. Traffic, conversion and revenue telemetry are not connected.', 'Comptages des données synthétiques actuelles. Le trafic, la conversion et les revenus ne sont pas connectés.')}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(([label, value]) => <div key={label} className="rounded border border-[#D9E0E3] p-3"><span className="text-sm">{label}</span><strong className="block text-xl">{value}</strong></div>)}</div>
    </section>;
  }
  if (tab === 'organisations' || tab === 'partners') return <section className={box}>
    <h2 className="text-lg font-semibold">{tab === 'organisations' ? L('Organisation directory and claims','Annuaire et demandes des organisations') : L('Partner directory','Annuaire des partenaires')}</h2>
    <p className="my-2 text-sm text-[#52616B]">{L('Directory approval and representative authority are separate. Partner access remains scoped to its workspace.', 'L’approbation de l’annuaire et les droits des représentants sont distincts. Les accès partenaires restent limités à leur espace.')}</p>
    {tab === 'organisations' && reasonField}{status}
    {(tab === 'organisations' ? organisations : partners).map(o => <div key={o.id} className="space-y-2 border-t border-[#D9E0E3] py-3">
      <strong>{o.name}</strong><p className="text-sm">{o.city} · {L('Representatives','Représentants')} {o.representatives.length}</p>
      <p className="text-sm text-[#52616B]">{({ unclaimed: L('Unclaimed','Non réclamée'), requested: L('Requested','Demandée'), under_review: L('Under review','En examen'), approved: L('Approved','Approuvée'), declined: L('Declined','Refusée') })[o.claimStatus]}</p>
      {tab === 'organisations' && o.claimStatus === 'under_review' && <>
        <p className="text-sm">{o.claimEvidenceNote || L('No evidence recorded','Aucune preuve enregistrée')}</p>
        <button className={action} disabled={disabled || !o.claimEvidenceNote?.trim()} onClick={() => execute({ kind: 'organisation', id: o.id, decision: 'approved', reason })}>{L('Approve claim','Approuver la demande')}</button>{' '}
        <button className={field} disabled={disabled || !o.claimEvidenceNote?.trim()} onClick={() => execute({ kind: 'organisation', id: o.id, decision: 'declined', reason })}>{L('Decline','Refuser')}</button>
      </>}
      {tab === 'organisations' && o.claimStatus === 'approved' && o.claimSubmittedBy && !o.representatives.some(r => r.personId === o.claimSubmittedBy) &&
        <button className={action} disabled={disabled} onClick={() => execute({ kind: 'representative', id: o.id, verify: true, issue: false, reason })}>{L('Grant claimant verification scope','Accorder la vérification au demandeur')}</button>}
    </div>)}
  </section>;
  if (tab === 'onboarding') return <section className={box}>
    <h2 className="text-lg font-semibold">{L('Onboarding readiness','État de l’intégration')}</h2>
    <p className="my-2 text-sm">{L('Read-only view of current synthetic journeys.', 'Vue en lecture seule des parcours synthétiques.')}</p>
    <p className="border-t py-3">{L('Active passports','Passeports actifs')} · {state.passports.filter(p => p.status === 'active').length}</p>
    <p className="border-t py-3">{L('Organisation claims under review','Demandes d’organisation en examen')} · {organisations.filter(o => o.claimStatus === 'under_review').length}</p>
    {partners.map(p => <div key={p.id} className="border-t border-[#D9E0E3] py-3"><strong>{p.name}</strong><p className="text-sm">{L('Batches','Lots')} {state.partnerBatches.filter(b => b.partnerOrgId === p.id).length} · {L('Drafts','Brouillons')} {state.partnerDrafts.filter(d => d.partnerOrgId === p.id && !d.deletedAt).length}</p></div>)}
  </section>;
  if (tab === 'support') return <section className={box}>
    <h2 className="text-lg font-semibold">{L('Support cases','Dossiers d’assistance')}</h2>
    <p className="my-2 text-sm text-[#52616B]">{L('Synthetic case triage. Resolving a case does not change verification evidence or account access.', 'Tri de dossiers synthétiques. La résolution ne modifie ni les preuves ni les accès.')}</p>
    {reasonField}{status}
    {ext.cases.map(c => <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-3">
      <span><strong>{lang === 'fr' ? c.titleFr : c.titleEn}</strong><small className="block">{c.id} · {state.people[c.personId].fullName}</small></span>
      <select className={field} value={c.status} disabled={disabled} aria-label={L('Case status','État du dossier')} onChange={e => execute({ kind: 'case', id: c.id, status: e.target.value as CaseStatus, reason })}>
        <option value="open">{L('Open','Ouvert')}</option><option value="investigating">{L('Investigating','En cours')}</option><option value="resolved">{L('Resolved','Résolu')}</option>
      </select>
    </div>)}
  </section>;
  if (tab === 'catalogue') return <div className="mt-5 border-t border-[#D9E0E3] pt-4">
    <h3 className="font-semibold">{L('Commercial requests','Demandes commerciales')}</h3>
    {reasonField}{status}
    {ext.commercialRequests.map(c => <div key={c.id} className="space-y-2 border-t border-[#D9E0E3] py-3">
      <strong>{state.organisations.find(o => o.id === c.organisationId)?.name ?? c.organisationId}</strong>
      <p className="text-sm">{lang === 'fr' ? ops.catalogue.find(o => o.id === c.offerId)?.titleFr : ops.catalogue.find(o => o.id === c.offerId)?.titleEn} · {c.status === 'pending' ? L('Pending','En attente') : c.status === 'approved' ? L('Approved','Approuvée') : L('Declined','Refusée')}</p>
      {c.status === 'pending' && <><button className={action} disabled={disabled} onClick={() => execute({ kind: 'commercial', id: c.id, status: 'approved', reason })}>{L('Approve proposal','Approuver')}</button>{' '}
        <button className={field} disabled={disabled} onClick={() => execute({ kind: 'commercial', id: c.id, status: 'declined', reason })}>{L('Decline','Refuser')}</button></>}
    </div>)}
    <p className="text-xs text-[#52616B]">{L('Approval records a demo decision only. No charge or entitlement is created.','L’approbation enregistre une décision de démonstration sans paiement ni droit d’accès.')}</p>
  </div>;
  if (tab === 'configuration' && admin) return <section className={box}>
    <h2 className="text-lg font-semibold">{L('Platform configuration','Configuration de la plateforme')}</h2>
    <p className="my-2 text-sm">{L('Partner batch onboarding','Intégration des lots partenaires')} · {ext.partnerOnboardingPaused ? L('Paused','Suspendue') : L('Enabled','Activée')}</p>
    {reasonField}{status}
    <button className={action} disabled={disabled} onClick={() => execute({ kind: 'configuration', paused: !ext.partnerOnboardingPaused, reason })}>
      {ext.partnerOnboardingPaused ? L('Resume staging','Reprendre la préparation') : L('Pause staging','Suspendre la préparation')}
    </button>
    <p className="mt-2 text-xs text-[#52616B]">{L('Applies to new partner batches in this demo. Existing records are preserved.','Concerne les nouveaux lots partenaires en démonstration. Les données existantes sont conservées.')}</p>
  </section>;
  return null;
}
