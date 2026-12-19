import { OperatorExtendedPanel, OperatorStaffPanel } from './OperatorExtendedPanel';
import { useState } from 'react';
import { DemoState, Language, OperatorCommand, OperatorTab, IncidentStatus, CatalogueOffer,
  getOperatorOperations, isOperatorPersona, operatorRole, getExtendedOperations, StaffRole } from '../domain';

const panel = 'rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6';
const input = 'min-h-[42px] rounded border border-[#BFCBD0] bg-white px-3 py-2 text-sm';
const button = 'min-h-[42px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
const tabs: { id: OperatorTab; en: string; fr: string }[] = [
  { id: 'overview', en: 'Overview', fr: 'Vue générale' },
  { id: 'accounts', en: 'Users & Access', fr: 'Utilisateurs et accès' },
  { id: 'organisations', en: 'Organisations', fr: 'Organisations' },
  { id: 'partners', en: 'Partners', fr: 'Partenaires' },
  { id: 'onboarding', en: 'Onboarding', fr: 'Intégration' },
  { id: 'usage', en: 'Usage & Analytics', fr: 'Usage et analyses' },
  { id: 'health', en: 'Platform health', fr: 'Santé de la plateforme' },
  { id: 'catalogue', en: 'Commercial', fr: 'Commercial' },
  { id: 'support', en: 'Support', fr: 'Assistance' },
  { id: 'audit', en: 'Audit', fr: 'Audit' },
  { id: 'configuration', en: 'Configuration', fr: 'Configuration' },
];

export function OperatorConsoleView({ state, lang, onCommand }: {
  state: DemoState; lang: Language; onCommand: (command: OperatorCommand) => string | null;
}) {
  const [tab, setTab] = useState<OperatorTab>('overview');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<NonNullable<CatalogueOffer['currency']>>('USD');
  const L = (en: string, fr: string) => lang === 'fr' ? fr : en;
  const ops = getOperatorOperations(state);
  const role = operatorRole(state, state.activePersona);
  const allowed = (id: OperatorTab) => role === 'admin' || id === 'overview' ||
    (role === 'support' && id === 'support') || (role === 'commercial' && id === 'catalogue');
  const people = Object.values(state.people).filter(p => !isOperatorPersona(p.id));
  const ext = getExtendedOperations(state);
  const open = ops.incidents.filter(i => i.status !== 'resolved').length;
  function execute(command: OperatorCommand) {
    const error = onCommand(command);
    if (error) {
      const errors: Record<string, string> = {
        reason: L('Enter a reason for the audit trail.', 'Saisissez un motif pour le journal.'),
        price: L('Enter a positive price and currency, or leave the price blank.', 'Saisissez un prix positif et une devise, ou laissez le prix vide.'),
        denied: L('Operator access denied.', 'Accès opérateur refusé.'),
      };
      setMessage(errors[error] ?? L('This action is unavailable.', 'Cette action est indisponible.'));
      return;
    }
    setReason('');
    setMessage(L('Change recorded in the demo audit trail.', 'Modification enregistrée dans le journal de démonstration.'));
  }
  function go(next: OperatorTab) { setTab(next); setMessage(''); setReason(''); setPrice(''); }
  return <div className="space-y-4">
    <section className={panel}>
      <p className="text-xs font-semibold text-[#176480]">{L('Platform operations · Global scope', 'Opérations · Portée globale')}</p>
      <h1 className="mt-1 text-2xl font-semibold">{L('Operator Console', 'Console opérateur')}</h1>
      <p className="mt-2 text-sm text-[#52616B]">{L('Manage platform operations, access and commercial services. Private passport content remains outside this console.', 'Gérez les opérations, les accès et les services commerciaux. Le contenu privé des passeports reste hors de cette console.')}</p>
      <p className="mt-2 text-xs text-[#8A4B00]">{L('Synthetic operations only. No live monitoring, payments or production administration.', 'Opérations synthétiques. Aucun suivi réel, paiement ou administration de production.')}</p>
    </section>
    <nav aria-label={L('Operator console navigation', 'Navigation opérateur')} className="flex flex-wrap gap-2">
      {tabs.filter(t => allowed(t.id)).map(t => <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined}
        onClick={() => go(t.id)} className={tab === t.id ? button : input}>{L(t.en, t.fr)}</button>)}
    </nav>
    {message && <p role="status" className="rounded bg-[#EEF6FA] p-3 text-sm text-[#176480]">{message}</p>}
    {tab === 'overview' && <>
      {role === 'admin' && <OperatorExtendedPanel state={state} lang={lang} tab="overview" onCommand={onCommand} />}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { tab: 'accounts' as const, label: L('Suspended accounts', 'Comptes suspendus'), value: ops.suspended.length },
          { tab: 'health' as const, label: L('Unresolved incidents', 'Incidents non résolus'), value: open },
          { tab: 'catalogue' as const, label: L('Proposed paid services', 'Services payants proposés'), value: ops.catalogue.filter(o => !o.core).length },
        ].filter(card => allowed(card.tab)).map(card => <button key={card.tab} onClick={() => go(card.tab)} className={panel + ' text-left'}>
          <span className="text-sm text-[#52616B]">{card.label}</span>
          <strong className="mt-2 block text-2xl">{card.value}</strong>
        </button>)}
      </div>
      {role === 'admin' && <section className={panel}>
        <h2 className="text-lg font-semibold">{L('Platform notice', 'Avis de plateforme')}</h2>
        <p className="my-2 text-sm">{ops.maintenanceNotice ? L('Notice is visible across the demo.', 'Avis visible dans la démonstration.') : L('No maintenance notice is active.', 'Aucun avis de maintenance actif.')}</p>
        <label className="mb-3 block text-sm">{L('Reason', 'Motif')}<input className={input + ' mt-1 block w-full'} value={reason} onChange={e => setReason(e.target.value)} /></label>
        <button className={button} disabled={!reason.trim()} onClick={() => execute({ kind: 'notice', enabled: !ops.maintenanceNotice, reason })}>
          {ops.maintenanceNotice ? L('Remove notice', 'Retirer l’avis') : L('Publish simulated notice', 'Publier un avis simulé')}
        </button>
      </section>}
    </>}
    {tab === 'accounts' && allowed('accounts') && <section className={panel}>
      <h2 className="text-lg font-semibold">{L('Global account access', 'Accès global aux comptes')}</h2>
      <p className="my-2 text-sm text-[#52616B]">{L('Suspension removes public discovery and workspace access in this demo. The operator account cannot be changed here.', 'La suspension retire la découverte publique et les accès aux espaces. Le compte opérateur ne peut pas être modifié ici.')}</p>
      <label className="mb-3 block text-sm">{L('Reason for account action', 'Motif de l’action')}<input className={input + ' mt-1 block w-full'} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <h3 className="mb-2 font-semibold">{L('Platform users', 'Utilisateurs de la plateforme')}</h3>
      {people.map(p => {
        const suspended = ops.suspended.includes(p.id);
        return <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-3">
          <span><strong>{p.fullName}</strong><span className="ml-2 text-xs text-[#52616B]">{suspended ? L('Suspended', 'Suspendu') : L('Active', 'Actif')}</span></span>
          <button className={input} disabled={!reason.trim()} onClick={() => execute({ kind: 'account', personId: p.id, suspended: !suspended, reason })}>
            {suspended ? L('Restore access', 'Rétablir l’accès') : L('Suspend access', 'Suspendre l’accès')}
          </button>
        </div>;
      })}
      <OperatorStaffPanel state={state} lang={lang} onCommand={onCommand} />
    </section>}
    {tab === 'health' && allowed('health') && <section className={panel}>
      <h2 className="text-lg font-semibold">{L('Incident register','Registre des incidents')}</h2>
      <div className="my-3 rounded border border-[#D9E0E3] p-3">
        <h3 className="font-semibold">{L('Release readiness', 'Préparation de version')}</h3>
        <p className="my-2 text-sm">{ops.release.version} · {ops.release.status === 'staged' ? L('Staged', 'Préparée') : L('Simulated release complete', 'Publication simulée terminée')}</p>
        <button className={button} disabled={!reason.trim() || ops.release.status !== 'staged'} onClick={() => execute({ kind: 'release', reason })}>
          {L('Simulate release with reason below', 'Simuler la publication avec le motif ci-dessous')}
        </button>
      </div>
      <p className="my-2 text-sm text-[#52616B]">{L('Review simulated service incidents and record a reason when changing status.', 'Consultez les incidents simulés et indiquez un motif pour chaque changement.')}</p>
      <label className="mb-3 block text-sm">{L('Reason for release or incident update', 'Motif de publication ou de mise à jour')}<input className={input + ' mt-1 block w-full'} value={reason} onChange={e => setReason(e.target.value)} /></label>
      {ops.incidents.map(i => <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-3">
        <span><strong>{lang === 'fr' ? i.titleFr : i.titleEn}</strong><small className="block text-[#52616B]">{i.id}</small></span>
        <select aria-label={L('Incident status', 'État de l’incident')} className={input} disabled={!reason.trim()} value={i.status}
          onChange={e => execute({ kind: 'incident', id: i.id, status: e.target.value as IncidentStatus, reason })}>
          <option value="open">{L('Open', 'Ouvert')}</option><option value="investigating">{L('Investigating', 'En cours')}</option><option value="resolved">{L('Resolved', 'Résolu')}</option>
        </select>
      </div>)}
    </section>}
    {tab === 'catalogue' && allowed('catalogue') && <section className={panel}>
      <h2 className="text-lg font-semibold">{L('Commercial service proposals', 'Propositions de services commerciaux')}</h2>
      <p className="my-2 text-sm text-[#52616B]">{L('Core access stays free. Optional service prices and listings are demo proposals and do not charge users or affect discovery.', 'L’accès de base reste gratuit. Les prix et publications sont des propositions de démonstration sans paiement ni effet sur la découverte.')}</p>
      <label className="mb-3 block text-sm">{L('Change reason', 'Motif du changement')}<input className={input + ' mt-1 block w-full'} value={reason} onChange={e => setReason(e.target.value)} /></label>
      {ops.catalogue.map(o => <div key={o.id} className="space-y-2 border-t border-[#D9E0E3] py-4">
        <strong>{lang === 'fr' ? o.titleFr : o.titleEn}</strong>
        {o.core ? <p className="text-sm text-[#35642B]">{L('Free core service · Protected', 'Service de base gratuit · Protégé')}</p> : <>
          <p className="text-sm text-[#52616B]">{o.listed ? L('Listed in demo', 'Publié en démonstration') : L('Unlisted proposal', 'Proposition non publiée')} · {o.price ? o.price + ' ' + o.currency : L('No price set', 'Sans prix')}</p>
          <form className="flex flex-wrap gap-2" onSubmit={e => {
            e.preventDefault();
            execute({ kind: 'offer', id: o.id, listed: !o.listed, price: price.trim() ? Number(price) : o.price, currency: price.trim() ? currency : o.currency, reason });
          }}>
            <input className={input + ' w-28'} type="number" min="0.01" step="any" placeholder={L('Price', 'Prix')} value={price} onChange={e => setPrice(e.target.value)} aria-label={L('Proposed price', 'Prix proposé')} />
            <select className={input} value={currency} onChange={e => setCurrency(e.target.value as typeof currency)} aria-label={L('Currency', 'Devise')}>
              {(['USD','BIF','UGX','RWF','KES'] as const).map(c => <option key={c}>{c}</option>)}
            </select>
            <button className={button} disabled={!reason.trim()}>{o.listed ? L('Unlist proposal', 'Retirer la proposition') : L('List in demo', 'Publier en démo')}</button>
          </form>
        </>}
      </div>)}
      <OperatorExtendedPanel state={state} lang={lang} tab="catalogue" onCommand={onCommand} />
    </section>}
    {(['organisations','partners','onboarding','usage','support','configuration'] as OperatorTab[]).includes(tab) && allowed(tab) &&
      <OperatorExtendedPanel state={state} lang={lang} tab={tab} onCommand={onCommand} />}
    {tab === 'audit' && allowed('audit') && <section className={panel}>
      <h2 className="text-lg font-semibold">{L('Operator audit trail', 'Journal opérateur')}</h2>
      {!ops.audit.length && <p className="mt-2 text-sm text-[#52616B]">{L('No operator actions recorded yet.', 'Aucune action opérateur enregistrée.')}</p>}
      {ops.audit.map(a => <div key={a.id} className="border-t border-[#D9E0E3] py-3 text-sm">
        <strong>{a.action} · {a.target}</strong><p className="text-[#52616B]">{a.date} · {a.actor && a.actor !== 'visitor' ? state.people[a.actor]?.fullName : L('Unknown operator', 'Opérateur inconnu')} · {a.reason}</p>
      </div>)}
    </section>}
  </div>;
}
