/** A person's one place for opportunities from employers and agencies alike. */
import React, { useState } from 'react';
import {
  APPLICATION_STATUSES, OPPORTUNITY_TYPES,
  applyToPosting, browsePostings, findPosting, getOpportunityState, isListedPublicly, minimumSummary, myAgencyOpportunities, myApplications,
  myInvitations, openTo, publicPosting, recommendationsEnabled, recommendedPostings, relevanceFor, respondToOpportunity, setOpportunityRecommendations,
  shareableEvidence, standingApplication, toggleSaved, withdrawApplication,
  type DemoState, type Language, type PersonaId, type PublicPosting, type Relevance,
} from '../../domain';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun } from '../bidder/ui';
import { Requirements, pick, placeLine, publisherLine, requirementText, standingBadge } from './shared';

type Tab = 'recommended' | 'browse' | 'saved' | 'applications' | 'invitations';
interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
  initialId?: string;
}

const reasons = (lang: Language, r: Relevance) => r.matches.filter((m) => m.status === 'met' || m.status === 'not_met').slice(0, 3).map((m) => requirementText(lang, m.requirement)).join(' · ');

export const OpportunityCard: React.FC<{ state: DemoState; lang: Language; actor: PersonaId; posting: PublicPosting; relevance?: Relevance; onView: () => void; onSave?: () => void; onApply?: () => void }> = ({ state, lang, actor, posting, relevance, onView, onSave, onApply }) => {
  const saved = getOpportunityState(state).saved.some((s) => s.personId === actor && s.postingId === posting.id);
  const applied = actor !== 'visitor' && standingApplication(state, actor, posting.id);
  return (
    <li className={`${card} space-y-2`} data-testid="opportunity-card" data-posting={posting.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-sm font-semibold">{posting.title}</h2>
        {applied ? <Badge tone="good">{L(lang, 'Applied', 'Candidature envoyée')}</Badge> : posting.standing !== 'open' && standingBadge(lang, posting.standing)}
      </div>
      {publisherLine(lang, posting)}
      <p className={muted}>{placeLine(lang, posting)} · {L(lang, 'closes', 'clôture')} {posting.closingDate}</p>
      {relevance && (
        <p className="break-words text-xs" data-testid="relevance">
          <strong>{relevance.allMandatoryShown ? L(lang, 'Your public passport shows every mandatory requirement', 'Votre passeport public indique toutes les exigences obligatoires') : L(lang, 'Partly relevant: some mandatory information is not shown', 'Partiellement pertinent : des informations obligatoires ne sont pas indiquées')}</strong>
          {' — '}{reasons(lang, relevance)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} data-testid="view-opportunity" onClick={onView}>{L(lang, 'View opportunity', 'Voir l’opportunité')}</button>
        {onSave && <button type="button" className={secondary} data-testid="save-opportunity" aria-pressed={saved} onClick={onSave}>{saved ? L(lang, 'Saved ✓', 'Enregistrée ✓') : L(lang, 'Save', 'Enregistrer')}</button>}
        {onApply && !applied && posting.standing === 'open' && <button type="button" className={primary} data-testid="apply" onClick={onApply}>{L(lang, 'Apply with Work Passport', 'Postuler avec mon Passeport')}</button>}
      </div>
    </li>
  );
};

/** The "Opportunities for you" block on For You. */
export const ForYouOpportunities: React.FC<{ state: DemoState; lang: Language; onOpen: (id?: string) => void }> = ({ state, lang, onOpen }) => {
  const actor = state.activePersona;
  if (actor === 'visitor' || !state.passports.some((p) => p.ownerId === actor)) return null;
  const items = recommendedPostings(state, actor).slice(0, 2);
  const waiting = myInvitations(state, actor).length;
  return (
    <section className="space-y-2" data-testid="for-you-matched">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{L(lang, 'Opportunities for you', 'Opportunités pour vous')}</h2>
        <button type="button" className={secondary} data-testid="all-opportunities" onClick={() => onOpen()}>{L(lang, 'All opportunities', 'Toutes les opportunités')}</button>
      </div>
      {waiting > 0 && <p className="text-xs">{L(lang, `${waiting} invitation(s) to an opportunity to look at.`, `${waiting} invitation(s) à une opportunité à consulter.`)}</p>}
      {items.length === 0 ? <p className={muted}>{L(lang, 'No recommendation now. You can browse all open opportunities.', 'Aucune recommandation pour le moment. Vous pouvez parcourir toutes les opportunités ouvertes.')}</p> : (
        <ul className="space-y-2">{items.map((i) => <OpportunityCard key={i.posting.id} state={state} lang={lang} actor={actor} posting={i.posting} relevance={i.relevance} onView={() => onOpen(i.posting.id)} />)}</ul>
      )}
    </section>
  );
};

/** Review what will be shared, then confirm. */
const Apply: React.FC<Props & { posting: PublicPosting; onDone: () => void }> = ({ state, lang, actor, update, notify, posting, onDone }) => {
  const me = actor as Exclude<PersonaId, 'visitor'>;
  const own = shareableEvidence(state, me);
  const who = minimumSummary(state, me);
  // Public items start ticked, private ones never do.
  const [records, setRecords] = useState<string[]>(own.records.filter((r) => r.visibility === 'public').map((r) => r.id));
  const [credentials, setCredentials] = useState<string[]>(own.credentials.filter((c) => c.visibility === 'public').map((c) => c.id));
  const [contact, setContact] = useState(false);
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const item = (id: string, list: string[], set: (v: string[]) => void, text: string, isPublic: boolean) => (
    <label key={id} className="flex items-start gap-2 text-xs">
      <input type="checkbox" value={id} checked={list.includes(id)} onChange={(e) => set(e.target.checked ? [...list, id] : list.filter((x) => x !== id))} />
      <span className="break-words">{text} <Badge>{isPublic ? L(lang, 'Public', 'Public') : L(lang, 'Private', 'Privé')}</Badge></span>
    </label>
  );
  return (
    <section className={`${card} space-y-3`} data-testid="apply-review">
      <h2 className="text-base font-semibold">{L(lang, 'Review what you will share', 'Vérifiez ce que vous allez partager')}</h2>
      <p className="text-xs" data-testid="apply-recipient">
        {L(lang, `${posting.publisherName} receives this application.`, `${posting.publisherName} reçoit cette candidature.`)}{' '}
        {posting.publisherType === 'agency' && L(lang, `The hiring client does not receive it${posting.confidential ? ' (this client is confidential)' : ''}. Applying never gives permission to present you to the client: the agency must ask a separate, specific permission naming the recipient and this opportunity. Applying does not make the agency your representative.`, `Le client recruteur ne la reçoit pas${posting.confidential ? ' (ce client est confidentiel)' : ''}. Postuler ne donne jamais l’autorisation de vous présenter au client : l’agence doit demander une autorisation distincte et spécifique nommant le destinataire et cette opportunité. Postuler ne fait pas de l’agence votre représentante.`)}
      </p>
      <p className="text-xs"><strong>{L(lang, 'Always included', 'Toujours inclus')}:</strong> {[who.fullName, lang === 'fr' ? who.headlineFr : who.headlineEn, who.city, who.country].filter(Boolean).join(' · ')}</p>
      <div className="space-y-1" data-testid="apply-evidence">
        {own.records.map((r) => { const v = r.versions.find((x) => x.versionId === r.activeVersionId)!; return item(r.id, records, setRecords, `${v.roleTitle}, ${v.organisationName}`, r.visibility === 'public'); })}
        {own.credentials.map((c) => item(c.id, credentials, setCredentials, `${c.title}, ${c.issuerName}`, c.visibility === 'public'))}
        {!own.records.length && !own.credentials.length && <p className={muted}>{L(lang, 'You have no record to add. The summary alone is sent.', 'Vous n’avez aucun élément à ajouter. Seul le résumé est envoyé.')}</p>}
      </div>
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="contact" checked={contact} onChange={(e) => setContact(e.target.checked)} />{L(lang, 'Include my email address', 'Inclure mon adresse électronique')}</label>
      <Field label={L(lang, 'Message (optional)', 'Message (facultatif)')}><textarea name="applicationMessage" className={`${input} min-h-[56px] py-2`} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
      <label className="flex items-start gap-2 text-xs font-medium"><input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{L(lang, `I am interested and I agree to share the items above with ${posting.publisherName} for this opportunity.`, `Je suis intéressé(e) et j’accepte de partager les éléments ci-dessus avec ${posting.publisherName} pour cette opportunité.`)}</label>
      {alert}
      <div className="flex gap-2">
        <button type="button" className={primary} data-testid="send-application" disabled={!consent} onClick={() => run(applyToPosting(state, me, posting.id, { message, recordIds: records, credentialIds: credentials, contact, consent }), L(lang, 'Application sent (simulated). It is free.', 'Candidature envoyée (simulation). C’est gratuit.')) && onDone()}>{L(lang, 'Send application', 'Envoyer la candidature')}</button>
        <button type="button" className={secondary} onClick={onDone}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </section>
  );
};

export const PersonalOpportunities: React.FC<Props> = (props) => {
  const { state, lang, actor, update, notify, initialId } = props;
  const [tab, setTab] = useState<Tab>('recommended');
  const [open, setOpen] = useState<string | null>(initialId ?? null);
  const [applying, setApplying] = useState(false);
  const [publisher, setPublisher] = useState('all');
  const [type, setType] = useState('all');
  const [country, setCountry] = useState('all');
  const [query, setQuery] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  if (actor === 'visitor') return null;

  const passport = state.passports.find((p) => p.ownerId === actor && p.status === 'active');
  const recommended = recommendedPostings(state, actor);
  const browse = browsePostings(state, actor);
  const savedIds = getOpportunityState(state).saved.filter((s) => s.personId === actor).map((s) => s.postingId);
  const saved = savedIds.flatMap((id) => { const p = findPosting(state, id); return p ? [publicPosting(state, p)] : []; });
  const applications = myApplications(state, actor);
  const offers = myAgencyOpportunities(state, actor);
  const invitations = myInvitations(state, actor);
  const save = (id: string) => run(toggleSaved(state, actor, id));
  const view = (id: string, apply = false) => { setOpen(id); setApplying(apply); };

  const passes = (p: PublicPosting) =>
    (publisher === 'all' || p.publisherType === publisher) && (type === 'all' || p.type === type) && (country === 'all' || p.country === country) &&
    (!query.trim() || [p.title, p.description, p.publisherName, p.hiringClient ?? '', ...p.requirements.map((r) => r.value)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  const posting = open ? findPosting(state, open) : undefined;
  if (posting && posting.status !== 'draft' && (openTo(state, posting, actor) || savedIds.includes(posting.id) || applications.some((a) => a.postingId === posting.id))) {
    const shown = publicPosting(state, posting);
    const relevance = relevanceFor(state, actor, posting.id);
    const canApply = openTo(state, posting, actor) && !standingApplication(state, actor, posting.id);
    return (
      <div className="space-y-3" data-testid="opportunity-detail">
        <button type="button" className={secondary} data-testid="back-to-list" onClick={() => { setOpen(null); setApplying(false); }}>← {L(lang, 'Opportunities', 'Opportunités')}</button>
        <Heading title={shown.title} note={placeLine(lang, shown)}>{standingBadge(lang, shown.standing)}</Heading>
        <section className={`${card} space-y-2`}>
          {publisherLine(lang, shown)}
          <p className="break-words text-xs">{shown.description}</p>
          <p className={muted}>{L(lang, 'Applications close', 'Clôture')}: {shown.closingDate}{shown.startDate && ` · ${L(lang, 'Start', 'Début')}: ${shown.startDate}`}{shown.duration && ` · ${shown.duration}`}{shown.remuneration && ` · ${shown.remuneration}`}</p>
          <Requirements lang={lang} requirements={shown.requirements} matches={relevance?.matches} />
          {relevance && (
            <div className={`${muted} space-y-1 text-xs`} data-testid="matching-legend">
              <p>{L(lang, 'Met means your public Work Passport shows it. Not met means it shows something different. Not established means your public passport does not show it — not that you lack it. Unavailable due to visibility means the information is private or not part of a public Work Passport. This is not a judgement of suitability.', '« Remplie » signifie que votre Passeport public l’indique. « Non remplie » signifie qu’il indique autre chose. « Non établi » signifie que votre Passeport public ne l’indique pas — pas que vous ne l’avez pas. « Indisponible (visibilité) » signifie que l’information est privée ou absente d’un Passeport public. Ce n’est pas un jugement d’aptitude.')}</p>
            </div>
          )}
          {alert}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} data-testid="save-opportunity" onClick={() => save(posting.id)}>{savedIds.includes(posting.id) ? L(lang, 'Saved ✓', 'Enregistrée ✓') : L(lang, 'Save', 'Enregistrer')}</button>
            {canApply && !applying && passport && <button type="button" className={primary} data-testid="apply" onClick={() => setApplying(true)}>{L(lang, 'Apply with Work Passport', 'Postuler avec mon Passeport')}</button>}
          </div>
          {canApply && !passport && <p className={muted}>{L(lang, 'Create and publish your Work Passport to apply.', 'Créez et activez votre Passeport de travail pour postuler.')}</p>}
          {standingApplication(state, actor, posting.id) && <p className="text-xs" data-testid="applied-status">{L(lang, 'Your application', 'Votre candidature')}: <Badge>{L(lang, ...APPLICATION_STATUSES[standingApplication(state, actor, posting.id)!.status])}</Badge></p>}
        </section>
        {canApply && applying && passport && <Apply {...props} posting={shown} onDone={() => setApplying(false)} />}
      </div>
    );
  }

  const tabs: [Tab, string, string, number][] = [
    ['recommended', 'Recommended', 'Recommandées', recommended.length], ['browse', 'Browse', 'Parcourir', browse.length],
    ['saved', 'Saved', 'Enregistrées', saved.length], ['applications', 'My applications', 'Mes candidatures', applications.length],
    ['invitations', 'Invitations', 'Invitations', offers.filter((o) => o.status === 'awaiting').length + invitations.length],
  ];
  const list = (items: { posting: PublicPosting; relevance?: Relevance }[], empty: string) => {
    const shown = items.filter((i) => passes(i.posting));
    return shown.length === 0 ? <p className={`${card} ${muted}`}>{empty}</p> : (
      <ul className="space-y-2">{shown.map((i) => <OpportunityCard key={i.posting.id} {...props} posting={i.posting} relevance={i.relevance} onView={() => view(i.posting.id)} onSave={() => save(i.posting.id)} onApply={passport ? () => view(i.posting.id, true) : undefined} />)}</ul>
    );
  };
  const filterable = tab === 'recommended' || tab === 'browse' || tab === 'saved';

  return (
    <div className="space-y-3" data-testid="personal-opportunities">
      <Heading title={L(lang, 'Opportunities', 'Opportunités')} note={L(lang, 'From employers and recruitment agencies. Recommendations and applications are free.', 'D’employeurs et d’agences de recrutement. Recommandations et candidatures sont gratuites.')} />
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, en, fr, n]) => <button key={id} type="button" data-testid={`tab-${id}`} aria-pressed={tab === id} className={tab === id ? primary : secondary} onClick={() => setTab(id)}>{L(lang, en, fr)} ({n})</button>)}
      </div>
      {filterable && (
        <div className={`${card} grid gap-2 sm:grid-cols-4`} data-testid="filters">
          <Field label={L(lang, 'Publisher', 'Publieur')}><select name="publisher" className={input} value={publisher} onChange={(e) => setPublisher(e.target.value)}><option value="all">{L(lang, 'All opportunities', 'Toutes')}</option><option value="employer">{L(lang, 'Direct employers', 'Employeurs directs')}</option><option value="agency">{L(lang, 'Recruitment agencies', 'Agences de recrutement')}</option></select></Field>
          <Field label={L(lang, 'Type', 'Type')}><select name="type" className={input} value={type} onChange={(e) => setType(e.target.value)}><option value="all">{L(lang, 'All types', 'Tous les types')}</option>{OPPORTUNITY_TYPES.map(([id]) => <option key={id} value={id}>{pick(lang, OPPORTUNITY_TYPES, id)}</option>)}</select></Field>
          <Field label={L(lang, 'Country', 'Pays')}><select name="country" className={input} value={country} onChange={(e) => setCountry(e.target.value)}><option value="all">{L(lang, 'All countries', 'Tous les pays')}</option>{['Burundi', 'Rwanda', 'Uganda', 'Kenya'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label={L(lang, 'Role, skill or sector', 'Poste, compétence ou secteur')}><input name="query" className={input} value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
        </div>
      )}
      {alert}

      {tab === 'recommended' && (
        <>
          <section className={`${card} space-y-2`} data-testid="matching-explained">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" name="opportunityRecommendations" checked={!getOpportunityState(state).recommendationsOff.includes(actor)} onChange={(e) => update(setOpportunityRecommendations(state, actor, e.target.checked))} />
              {L(lang, 'Recommend opportunities to me', 'Me recommander des opportunités')}
            </label>
            <p className={muted}>{L(lang, 'Only public Work Passports receive automatic recommendations, from public information. Private passports are never matched. You control visibility in Settings; you can still browse and apply.', 'Seuls les passeports publics reçoivent des recommandations, à partir d’informations publiques. Les passeports privés ne sont jamais comparés. Vous réglez la visibilité dans Paramètres ; vous pouvez toujours parcourir et postuler.')}</p>
            {!recommendationsEnabled(state, actor) && <p className="text-xs" role="status">{L(lang, 'Recommendations are off (here or under personalisation in Settings). Invitations and applications are unaffected.', 'Les recommandations sont désactivées (ici ou via la personnalisation). Invitations et candidatures ne changent pas.')}</p>}
            {!isListedPublicly(state, actor) && <p className="text-xs" role="status">{L(lang, 'Your Work Passport is not public, so it is not matched.', 'Votre passeport n’est pas public : il n’est pas comparé.')}</p>}
          </section>
          {list(recommended, L(lang, 'No recommendation to show.', 'Aucune recommandation à afficher.'))}
        </>
      )}
      {tab === 'browse' && list(browse.map((posting) => ({ posting })), L(lang, 'No open opportunity matches these filters.', 'Aucune opportunité ouverte ne correspond.'))}
      {tab === 'saved' && list(saved.map((posting) => ({ posting })), L(lang, 'Nothing saved.', 'Rien d’enregistré.'))}
      {tab === 'applications' && (
        <ul className="space-y-2">
          {!applications.length && <li className={`${card} ${muted}`}>{L(lang, 'No application yet.', 'Aucune candidature.')}</li>}
          {applications.map((a) => {
            const p = findPosting(state, a.postingId)!;
            const shown = publicPosting(state, p);
            return (
              <li key={a.id} className={`${card} space-y-1`} data-testid="my-application" data-posting={p.id}>
                <p className="text-sm font-semibold">{shown.title} <Badge tone={a.status === 'shortlisted' ? 'good' : 'plain'}>{L(lang, ...APPLICATION_STATUSES[a.status])}</Badge></p>
                {publisherLine(lang, shown)}
                <p className={muted}>{L(lang, `Sent ${a.consentAt} · ${a.shared.recordIds.length + a.shared.credentialIds.length} item(s) shared`, `Envoyée le ${a.consentAt} · ${a.shared.recordIds.length + a.shared.credentialIds.length} élément(s) partagé(s)`)}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={secondary} onClick={() => view(p.id)}>{L(lang, 'View opportunity', 'Voir l’opportunité')}</button>
                  {a.status !== 'withdrawn' && <button type="button" className={secondary} data-testid="withdraw-application" onClick={() => window.confirm(L(lang, 'Withdraw this application? The publisher will no longer see what you shared.', 'Retirer cette candidature ? Le publieur ne verra plus ce que vous avez partagé.')) && run(withdrawApplication(state, actor, a.id), L(lang, 'Withdrawn.', 'Retirée.'))}>{L(lang, 'Withdraw', 'Retirer')}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {tab === 'invitations' && (
        <ul className="space-y-2" data-testid="invitations">
          {!offers.length && !invitations.length && <li className={`${card} ${muted}`}>{L(lang, 'No invitation.', 'Aucune invitation.')}</li>}
          {offers.map((o) => (
            <li key={o.id} className={`${card} space-y-1`} data-testid="targeted-offer">
              <p className="text-sm font-semibold">{o.title}</p>
              <p className="text-xs">{state.organisations.find((x) => x.id === o.orgId)?.name} · {o.clientName || L(lang, 'Confidential client', 'Client confidentiel')}</p>
              <p className={muted}>{o.message}</p>
              <div className="flex flex-wrap gap-2">
                {o.postingId && <button type="button" className={primary} data-testid="view-offered" onClick={() => view(o.postingId!)}>{L(lang, 'View opportunity', 'Voir l’opportunité')}</button>}
                {o.status === 'awaiting' ? (
                  <>
                    <button type="button" className={secondary} onClick={() => run(respondToOpportunity(state, actor, o.id, true), L(lang, 'Interest sent. It shares no private evidence.', 'Intérêt transmis. Aucun justificatif privé n’est partagé.'))}>{L(lang, 'Express interest', 'Manifester mon intérêt')}</button>
                    <button type="button" className={secondary} onClick={() => run(respondToOpportunity(state, actor, o.id, false), L(lang, 'Declined.', 'Refusé.'))}>{L(lang, 'Decline', 'Refuser')}</button>
                  </>
                ) : <Badge>{o.status === 'interested' ? L(lang, 'You are interested', 'Vous êtes intéressé(e)') : L(lang, 'You declined', 'Vous avez refusé')}</Badge>}
              </div>
            </li>
          ))}
          {invitations.map((i) => {
            const p = findPosting(state, i.postingId);
            return p ? (
              <li key={i.postingId} className={`${card} space-y-1`} data-testid="invitation">
                <p className="text-sm font-semibold">{p.title}</p>
                <p className="text-xs">{publicPosting(state, p).publisherName}</p>
                <p className={muted}>{i.message}</p>
                <button type="button" className={primary} data-testid="view-invited" onClick={() => view(p.id)}>{L(lang, 'View opportunity', 'Voir l’opportunité')}</button>
              </li>
            ) : null;
          })}
        </ul>
      )}
    </div>
  );
};
