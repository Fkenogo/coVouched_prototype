/** Opportunity management shared by the Employer and Recruitment Agency workspaces. */
import React, { useState } from 'react';
import {
  APPLICATION_STATUSES, CHARGEABLE_SERVICES, UNIT_REFERENCE,
  activateEvaluation, assignmentFitsClient, canSeeOpportunities, sharedUnchanged, closePosting, findAssignment, findPosting, getAgencyState, getOpportunityState, inviteToPosting, invitable,
  isRecruitmentAgency, isRepresented, listApplications, listBidderAssignments, listClients, listPostings, minimumSummary, offerPosting,
  postingStanding, potentialMatches, previewEvaluationHandover, publicPosting, publishPosting, publisherCan, recordTrust, setApplicationStatus,
  type Application, type PersonaId, type Posting,
} from '../../domain';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun, type ScreenProps, type Tone } from '../bidder/ui';
import type { AssignmentTab } from '../bidder/AssignmentView';
import { TrustChip } from '../../components/TrustChip';
import { PostingForm } from './PostingForm';
import { Requirements, placeLine, publisherLine, standingBadge } from './shared';

type Person = Exclude<PersonaId, 'visitor'>;
export interface PublisherProps extends ScreenProps {
  onPage: (p: 'clients') => void;
  openAssignment: (o: { id: string; tab: AssignmentTab }) => void;
  /** Set by the overview's quick action. */
  startNew?: boolean;
}

const statusTone: Record<Application['status'], Tone> = { received: 'plain', under_consideration: 'warn', shortlisted: 'good', closed: 'bad', withdrawn: 'bad' };
const clientName = (state: ScreenProps['state'], p: Posting) => getAgencyState(state).clients.find((c) => c.id === p.clientId)?.name;

/** Activity figures, also shown on each workspace overview. */
export const OpportunityActivity: React.FC<ScreenProps & { onOpen: () => void; onCreate: () => void }> = ({ state, lang, actor, orgId, onOpen, onCreate }) => {
  if (!canSeeOpportunities(state, actor, orgId)) return null;
  const mine = listPostings(state, actor, orgId);
  const applications = mine.flatMap((p) => listApplications(state, actor, p.id)).filter((a) => a.status !== 'withdrawn');
  const tiles: [string, number][] = [
    [L(lang, 'Open opportunities', 'Opportunités ouvertes'), mine.filter((p) => postingStanding(state, p) === 'open').length],
    [L(lang, 'Drafts', 'Brouillons'), mine.filter((p) => p.status === 'draft').length],
    ...(publisherCan(state, actor, orgId, 'applications.review')
      ? ([[L(lang, 'Applications to review', 'Candidatures à examiner'), applications.filter((a) => a.status === 'received').length]] as [string, number][])
      : []),
  ];
  return (
    <section className={`${card} space-y-2`} data-testid="opportunity-activity">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{L(lang, 'Opportunities', 'Opportunités')}</h2>
        {publisherCan(state, actor, orgId, 'opportunities.manage') && <button type="button" className={primary} data-testid="quick-opportunity" onClick={onCreate}>{L(lang, 'Create an opportunity', 'Créer une opportunité')}</button>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map(([label, n]) => (
          <button key={label} type="button" className="rounded border border-[#D9E0E3] bg-white p-2 text-left" onClick={onOpen}>
            <span className="block text-xl font-semibold tabular-nums">{n}</span><span className={muted}>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
};

/** Who to send it to: a tick list with one message. */
const Send: React.FC<ScreenProps & { testId: string; title: string; note: string; people: Person[]; action: string; onSend: (ids: Person[], message: string) => boolean }> = ({ state, lang, testId, title, note, people, action, onSend }) => {
  const [ids, setIds] = useState<Person[]>([]);
  const [message, setMessage] = useState('');
  return (
    <details className={card} data-testid={testId}>
      <summary className="cursor-pointer text-sm font-semibold">{title} ({people.length})</summary>
      <div className="mt-2 space-y-2">
        <p className={muted}>{note}</p>
        {people.map((id) => (
          <label key={id} className="flex min-h-[32px] items-center gap-2 text-xs"><input type="checkbox" value={id} checked={ids.includes(id)} onChange={(e) => setIds(e.target.checked ? [...ids, id] : ids.filter((x) => x !== id))} />{state.people[id]?.fullName}</label>
        ))}
        {people.length > 0 && (
          <>
            <Field label={L(lang, 'Message', 'Message')}><textarea name="message" className={`${input} min-h-[56px] py-2`} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
            <button type="button" className={secondary} data-testid={`${testId}-send`} onClick={() => { if (onSend(ids, message)) { setIds([]); setMessage(''); } }}>{action}</button>
          </>
        )}
      </div>
    </details>
  );
};

const Applicant: React.FC<ScreenProps & { a: Application; act: (status: 'under_consideration' | 'shortlisted' | 'closed') => void; openAssignment: PublisherProps['openAssignment'] }> = ({ state, lang, actor, orgId, a, act, openAssignment }) => {
  const who = minimumSummary(state, a.personId);
  const records = state.workRecords.filter((r) => a.shared.recordIds.includes(r.id));
  const credentials = state.credentials.filter((c) => a.shared.credentialIds.includes(c.id));
  const person = state.people[a.personId];
  const represented = isRecruitmentAgency(state, orgId) && isRepresented(state, orgId, a.personId);
  return (
    <li className={`${card} space-y-2`} data-testid="applicant" data-person={a.personId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{who.fullName}</h3>
          <p className={muted}>{[lang === 'fr' ? who.headlineFr : who.headlineEn, who.city, who.country].filter(Boolean).join(' · ')}</p>
        </div>
        <span className="flex flex-wrap gap-1">
          {represented && <Badge>{L(lang, 'Represented talent', 'Talent représenté')}</Badge>}
          <Badge tone={statusTone[a.status]}>{L(lang, ...APPLICATION_STATUSES[a.status])}</Badge>
        </span>
      </div>
      {a.status === 'withdrawn' ? (
        <p className={muted}>{L(lang, 'The applicant withdrew. What they shared is no longer shown.', 'La personne s’est retirée. Ce qu’elle a partagé n’est plus affiché.')}</p>
      ) : (
        <>
          {a.message && <p className="break-words text-xs">“{a.message}”</p>}
          <div className="text-xs" data-testid="shared-evidence">
            <p className="font-semibold">{L(lang, `Shared by the applicant on ${a.consentAt}`, `Partagé par la personne le ${a.consentAt}`)}</p>
            {!records.length && !credentials.length && <p className={muted}>{L(lang, 'Summary only. No record was shared.', 'Résumé seul. Aucun élément partagé.')}</p>}
            <ul className="space-y-1">
              {records.map((r) => {
                // Only the text consented to may be shown. After an edit, none of it is.
                if (!sharedUnchanged(state, a, r.id)) return <li key={r.id}><Badge tone="warn">{L(lang, 'A record was edited after applying and is not shown', 'Une expérience modifiée depuis la candidature n’est pas affichée')}</Badge></li>;
                const v = r.versions.find((x) => x.versionId === r.activeVersionId)!;
                return <li key={r.id} className="break-words">{v.roleTitle}, {v.organisationName} ({v.startDate} – {v.isOngoing ? '…' : v.endDate}) <TrustChip lang={lang} status={recordTrust(state, r.id)} /></li>;
              })}
              {credentials.map((c) => <li key={c.id} className="break-words">{c.title}, {c.issuerName} <Badge>{c.authenticity === 'self_uploaded' ? L(lang, 'Self-uploaded', 'Téléversé par la personne') : c.authenticity === 'issuer_signed' ? L(lang, 'Issuer record', 'Dossier de l’émetteur') : L(lang, 'Copy on file', 'Copie au dossier')}</Badge></li>)}
            </ul>
            {a.shared.contact && <p>{L(lang, 'Contact', 'Contact')}: {person.privateEmail}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {a.status !== 'under_consideration' && <button type="button" className={secondary} data-testid="consider" onClick={() => act('under_consideration')}>{L(lang, 'Under consideration', 'Mettre à l’étude')}</button>}
            {a.status !== 'shortlisted' && publisherCan(state, actor, orgId, 'shortlist.manage') && <button type="button" className={primary} data-testid="shortlist" onClick={() => act('shortlisted')}>{L(lang, 'Shortlist (free)', 'Présélectionner (gratuit)')}</button>}
            {a.status !== 'closed' && <button type="button" className={secondary} data-testid="close-application" onClick={() => act('closed')}>{L(lang, 'Close', 'Clore')}</button>}
          </div>
        </>
      )}
      {a.assignmentId && (
        <p className="text-xs">
          {L(lang, 'In a recruitment assignment.', 'Dans une mission de recrutement.')}{' '}
          <button type="button" className={secondary} data-testid="open-assignment" onClick={() => openAssignment({ id: a.assignmentId!, tab: 'applicants' })}>{L(lang, 'Open assignment', 'Ouvrir la mission')}</button>
        </p>
      )}
    </li>
  );
};

const Activation: React.FC<PublisherProps & { posting: Posting }> = (props) => {
  const { state, lang, actor, orgId, posting, update, notify } = props;
  const { run, alert } = useRun(lang, update, notify);
  const [assignmentId, setAssignmentId] = useState(posting.assignmentId ?? '');
  const [reviewed, setReviewed] = useState(false);
  const [mode, setMode] = useState<'new' | 'existing'>(posting.assignmentId ? 'existing' : 'new');
  const waiting = getOpportunityState(state).applications.filter((a) => a.postingId === posting.id && a.status === 'shortlisted' && !a.assignmentId);
  const assignments = listBidderAssignments(state, actor, orgId).filter((a) => a.stage === 'preparing' && assignmentFitsClient(state, orgId, posting.clientId, a.id));
  const may = publisherCan(state, actor, orgId, 'services.authorise');
  const chosenAssignment = mode === 'existing' ? assignmentId || undefined : undefined;
  const preview = previewEvaluationHandover(state, actor, posting.id, { assignmentId: chosenAssignment, createNew: mode === 'new' });
  const previous = (getOpportunityState(state).handovers ?? []).filter((h) => h.postingId === posting.id);
  return (
    <section className={`${card} space-y-3`} data-testid="services">
      <h2 className="text-base font-semibold">{L(lang, 'Evaluation and paid services', 'Évaluation et services payants')}</h2>
      <p className={muted}>{L(lang, 'Publication, automatic matching, invitations, applications, review and manual shortlisting are free.', 'Publication, mise en correspondance automatique, invitations, candidatures, examen et présélection manuelle sont gratuits.')}</p>
      <ul className="space-y-1 text-xs">
        {CHARGEABLE_SERVICES.map((s) => (
          <li key={s.id} className="flex flex-wrap justify-between gap-2 border-t border-[#D9E0E3] pt-1" data-testid="chargeable-service">
            <span>{L(lang, s.en, s.fr)}</span>
            <span className={muted}>{s.units ? `${s.units} ${L(lang, 'units', 'unités')}` : L(lang, 'Estimate pending commercial configuration', 'Estimation en attente de configuration commerciale')}</span>
          </li>
        ))}
      </ul>
      <p className={muted}>{L(lang, `Reference: USD ${UNIT_REFERENCE.usdPerUnit.toFixed(2)} per unit, at least ${UNIT_REFERENCE.minimumUnits} units (USD 5), top-ups in USD ${UNIT_REFERENCE.topUpUsd} steps. Charged to this workspace. No payment or deduction happens here.`, `Référence : 0,20 USD par unité, minimum ${UNIT_REFERENCE.minimumUnits} unités (5 USD), recharges par tranches de ${UNIT_REFERENCE.topUpUsd} USD. Imputé à cet espace. Aucun paiement ni débit ici.`)}</p>
      <div className="space-y-2 border-t border-[#D9E0E3] pt-2" data-testid="activate">
        <p className="text-sm font-semibold">{L(lang, `Structured evaluation: ${waiting.length} shortlisted applicant(s) waiting`, `Évaluation structurée : ${waiting.length} candidature(s) présélectionnée(s) en attente`)}</p>
        <Field label={L(lang, 'Recruitment assignment', 'Mission de recrutement')}>
          <select name="evaluationAssignment" className={input} value={chosenAssignment ?? ''} onChange={(e) => { setAssignmentId(e.target.value); setMode(e.target.value ? 'existing' : 'new'); setReviewed(false); }}>
            <option value="">{L(lang, 'Create a new assignment from these requirements (reviews them as its rubric)', 'Créer une nouvelle mission à partir de ces exigences (les examine comme grille)')}</option>
            {assignments.map((a) => <option key={a.id} value={a.id}>{lang === 'fr' ? findAssignment(state, a.id)?.titleFr : findAssignment(state, a.id)?.titleEn}</option>)}
          </select>
        </Field>
        {preview && (
          <div className="space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2 text-xs" data-testid="handover-preview">
            <p className="font-semibold">{L(lang, 'Review before approval', 'Vérifier avant approbation')}</p>
            <p data-testid="handover-versions">{L(lang, `Opportunity version ${preview.postingVersion} · requirements version ${preview.requirementVersion}`, `Version de l’opportunité ${preview.postingVersion} · version des exigences ${preview.requirementVersion}`)}</p>
            <p data-testid="handover-publisher">{L(lang, `Publisher: ${preview.publisherName}`, `Publieur : ${preview.publisherName}`)}{preview.clientName ? ` · ${L(lang, `Hiring client: ${preview.confidential ? `${preview.clientName} (confidential to applicants)` : preview.clientName}`, `Client recruteur : ${preview.confidential ? `${preview.clientName} (confidentiel pour les candidats)` : preview.clientName}`)}` : ''}</p>
            <p data-testid="handover-recipient">{L(lang, `The evaluation is for: ${preview.recipientLabel}. The applicants are moved with only what they consented to share.`, `L’évaluation est destinée à : ${preview.recipientLabel}. Les candidatures sont déplacées avec uniquement ce que les personnes ont accepté de partager.`)}</p>
            <p data-testid="handover-applicants">{L(lang, `Applicants (${preview.applicationIds.length}): ${preview.personIds.map((id) => state.people[id]?.fullName ?? id).join(', ') || '—'}`, `Candidatures (${preview.applicationIds.length}) : ${preview.personIds.map((id) => state.people[id]?.fullName ?? id).join(', ') || '—'}`)}</p>
            {preview.existingRubric && <p>{L(lang, `Existing assignment rubric: version ${preview.existingRubric.version} (unchanged by later opportunity edits).`, `Grille de mission existante : version ${preview.existingRubric.version} (inchangée par les modifications ultérieures de l’opportunité).`)}</p>}
            {preview.requirementsChanged && <p className="text-[#B42318]" role="alert" data-testid="handover-changed">{L(lang, 'These requirements changed after an earlier handover. This assignment will not be silently rewritten: choose “Create a new assignment” to hand over the new version.', 'Ces exigences ont changé après une remise antérieure. Cette mission ne sera pas réécrite silencieusement : choisissez « Créer une nouvelle mission » pour remettre la nouvelle version.')}</p>}
            <div data-testid="handover-requirements">
              <p className="font-semibold">{L(lang, 'Structured requirements handed over', 'Exigences structurées remises')}</p>
              <Requirements lang={lang} requirements={preview.requirements} />
            </div>
            <label className="flex items-start gap-2 font-medium">
              <input type="checkbox" name="handoverReviewed" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
              {L(lang, 'I reviewed these structured requirements, versions, publisher, client and applicants, and approve reusing them for this evaluation.', 'J’ai vérifié ces exigences structurées, versions, publieur, client et candidatures, et j’approuve leur réutilisation pour cette évaluation.')}
            </label>
          </div>
        )}
        {previous.length > 0 && (
          <div className="space-y-1 text-xs" data-testid="handover-records">
            <p className="font-semibold">{L(lang, 'Approved handover records for this opportunity', 'Remises approuvées pour cette opportunité')}</p>
            {previous.map((h) => (
              <p key={h.id} data-testid="handover-record">{L(lang, `${h.approvedAt} · opportunity v${h.postingVersion} · requirements v${h.requirementVersion} · ${h.applicationIds.length} applicant(s) · rubric v${h.rubricVersion}`, `${h.approvedAt} · opportunité v${h.postingVersion} · exigences v${h.requirementVersion} · ${h.applicationIds.length} candidature(s) · grille v${h.rubricVersion}`)}</p>
            ))}
          </div>
        )}
        {!may && <p className={muted}>{L(lang, 'Your access does not include authorising chargeable services.', 'Vos accès ne permettent pas d’autoriser des services payants.')}</p>}
        {alert}
        <button type="button" className={primary} data-testid="activate-evaluation" disabled={!may || !waiting.length || !reviewed}
          onClick={() => { if (run(activateEvaluation(state, actor, posting.id, { assignmentId: chosenAssignment, createNew: mode === 'new', reviewed: true }), L(lang, 'Evaluation activated (simulated). No units were deducted.', 'Évaluation activée (simulation). Aucune unité débitée.'))) setReviewed(false); }}>
          {L(lang, 'Approve handover and activate evaluation (chargeable)', 'Approuver la remise et activer l’évaluation (payant)')}
        </button>
      </div>
    </section>
  );
};

const Detail: React.FC<PublisherProps & { posting: Posting; onEdit: () => void; onBack: () => void }> = (props) => {
  const { state, lang, actor, orgId, posting, update, notify, onEdit, onBack } = props;
  const { run, alert } = useRun(lang, update, notify);
  const agency = isRecruitmentAgency(state, orgId);
  const standing = postingStanding(state, posting);
  const shown = publicPosting(state, posting);
  const matches = potentialMatches(state, actor, posting.id);
  const applications = listApplications(state, actor, posting.id);
  const mayReview = publisherCan(state, actor, orgId, 'applications.review');
  const mayPublish = publisherCan(state, actor, orgId, 'opportunities.publish');
  const mayWrite = publisherCan(state, actor, orgId, 'clarification.request');
  const represented = getAgencyState(state).representations.filter((r) => r.orgId === orgId && r.status === 'active').map((r) => r.personId);
  return (
    <div className="space-y-3" data-testid="posting-detail">
      <button type="button" className={secondary} data-testid="back-to-opportunities" onClick={onBack}>← {L(lang, 'All opportunities', 'Toutes les opportunités')}</button>
      <Heading title={posting.title} note={placeLine(lang, posting)}>{standingBadge(lang, standing)}</Heading>
      <section className={`${card} space-y-2`}>
        {publisherLine(lang, shown)}
        {agency && clientName(state, posting) && <p className="text-xs" data-testid="client-private">{L(lang, 'Client on file', 'Client au dossier')}: <strong>{clientName(state, posting)}</strong>{posting.confidential && ` · ${L(lang, 'not shown to applicants', 'non montré aux candidats')}`}</p>}
        <p className="break-words text-xs">{posting.description}</p>
        <p className={muted}>{L(lang, 'Applications close', 'Clôture des candidatures')}: {posting.closingDate || '—'} · {posting.network ? L(lang, 'On the coVouched network', 'Sur le réseau coVouched') : L(lang, 'Sent only to chosen people', 'Envoyée uniquement aux personnes choisies')}{posting.duration && ` · ${posting.duration}`}{posting.remuneration && ` · ${posting.remuneration}`}</p>
        <p className={muted} data-testid="posting-versions">{L(lang, `Opportunity version ${posting.version ?? 1} · requirements version ${posting.requirementVersion ?? 1}`, `Version de l’opportunité ${posting.version ?? 1} · version des exigences ${posting.requirementVersion ?? 1}`)}</p>
        <Requirements lang={lang} requirements={posting.requirements} all />
        {alert}
        <div className="flex flex-wrap gap-2">
          {posting.status === 'draft' && mayPublish && <button type="button" className={primary} data-testid="publish" onClick={() => run(publishPosting(state, actor, posting.id), L(lang, 'Published. Publication is free.', 'Publiée. La publication est gratuite.'))}>{L(lang, 'Publish (free)', 'Publier (gratuit)')}</button>}
          {posting.status !== 'closed' && publisherCan(state, actor, orgId, 'opportunities.manage') && <button type="button" className={secondary} data-testid="edit-posting" onClick={onEdit}>{L(lang, 'Edit', 'Modifier')}</button>}
          {posting.status === 'published' && mayPublish && <button type="button" className={secondary} data-testid="close-posting" onClick={() => window.confirm(L(lang, 'Close this opportunity? No new application will be accepted and undecided ones will close.', 'Clore cette opportunité ? Plus aucune candidature ne sera acceptée et les candidatures en attente seront closes.')) && run(closePosting(state, actor, posting.id), L(lang, 'Closed.', 'Close.'))}>{L(lang, 'Close opportunity', 'Clore l’opportunité')}</button>}
        </div>
        {posting.status === 'draft' && !mayPublish && <p className={muted}>{L(lang, 'Your access lets you draft, not publish.', 'Vos accès permettent de rédiger, pas de publier.')}</p>}
      </section>

      {matches && (
        <section className={card} data-testid="potential-matches">
          <h2 className="text-base font-semibold">{L(lang, 'Potential matches', 'Correspondances possibles')}</h2>
          <p className="text-sm">{L(lang, `${matches.all} public Work Passport(s) show every mandatory requirement; ${matches.some} show some relevant information.`, `${matches.all} Passeport(s) public(s) indiquent toutes les exigences obligatoires ; ${matches.some} indiquent des informations pertinentes.`)}</p>
          <p className={muted}>{L(lang, 'Some information being not established or unavailable due to visibility is never counted as met. Counts only, from public information. Private passports are never read. This is not a ranking or a judgement of suitability.', 'Une information non établie ou indisponible pour raison de visibilité n’est jamais comptée comme remplie. Nombres seulement, à partir d’informations publiques. Les passeports privés ne sont jamais lus. Ce n’est ni un classement ni un jugement d’aptitude.')}</p>
        </section>
      )}

      {standing === 'open' && mayWrite && agency && (
        <Send {...props} testId="offer-represented" title={L(lang, 'Offer to represented talent', 'Proposer aux talents représentés')} note={L(lang, 'Uses the existing targeted offer. It does not publish anything further.', 'Utilise l’offre ciblée existante. Rien d’autre n’est publié.')} people={represented.filter((id) => isRepresented(state, orgId, id))} action={L(lang, 'Offer', 'Proposer')}
          onSend={(ids, message) => run(offerPosting(state, actor, posting.id, ids, message), L(lang, 'Offered (simulated).', 'Proposée (simulation).'))} />
      )}
      {standing === 'open' && mayWrite && (
        <Send {...props} testId="invite-selected" title={L(lang, 'Invite selected Work Passport holders', 'Inviter des titulaires choisis')} note={L(lang, 'Saved Work Passports with a public passport only. The invitation goes through the existing enquiry channel.', 'Passeports enregistrés et publics uniquement. L’invitation passe par le canal de demandes existant.')} people={invitable(state, actor, orgId)} action={L(lang, 'Invite', 'Inviter')}
          onSend={(ids, message) => run(inviteToPosting(state, actor, posting.id, ids, message), L(lang, 'Invitation sent (simulated).', 'Invitation envoyée (simulation).'))} />
      )}

      <section className="space-y-2" data-testid="applications">
        <h2 className="text-base font-semibold">{L(lang, 'Applications received', 'Candidatures reçues')}{mayReview && ` (${applications.length})`}</h2>
        {!mayReview ? <p className={muted}>{L(lang, 'Your access does not include reviewing applications.', 'Vos accès ne permettent pas d’examiner les candidatures.')}</p>
          : applications.length === 0 ? <p className={`${card} ${muted}`}>{L(lang, 'None yet.', 'Aucune pour le moment.')}</p>
          : (
            <>
              {agency && <p className={muted}>{L(lang, 'Applications are to your agency. The client sees nothing; presenting a candidate needs their permission in the assignment.', 'Les candidatures sont adressées à votre agence. Le client ne voit rien ; présenter une personne exige son autorisation dans la mission.')}</p>}
              <ul className="space-y-2">{applications.map((a) => <Applicant key={a.id} {...props} a={a} act={(status) => run(setApplicationStatus(state, actor, a.id, status), L(lang, 'Updated. No units used.', 'Mis à jour. Aucune unité utilisée.'))} openAssignment={props.openAssignment} />)}</ul>
            </>
          )}
      </section>
      {mayReview && <Activation {...props} />}
    </div>
  );
};

export const PublisherOpportunities: React.FC<PublisherProps> = (props) => {
  const { state, lang, actor, orgId, onPage, startNew } = props;
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<boolean>(Boolean(startNew));
  const [filter, setFilter] = useState('all');
  const [client, setClient] = useState('');
  const agency = isRecruitmentAgency(state, orgId);
  if (!canSeeOpportunities(state, actor, orgId)) return <p role="status" className={`${card} ${muted}`}>{L(lang, 'Your access does not include opportunities.', 'Vos accès ne comprennent pas les opportunités.')}</p>;
  const mine = listPostings(state, actor, orgId);
  const posting = open ? findPosting(state, open) : undefined;

  if (editing) {
    return <PostingForm {...props} posting={posting} onCancel={() => setEditing(false)} onSaved={(id) => { setOpen(id); setEditing(false); }} onAddClient={() => onPage('clients')} />;
  }
  if (posting && posting.orgId === orgId) return <Detail {...props} posting={posting} onEdit={() => setEditing(true)} onBack={() => setOpen(null)} />;

  const shown = mine.filter((p) => (filter === 'all' || (filter === 'active' ? postingStanding(state, p) === 'open' : filter === 'draft' ? p.status === 'draft' : p.status !== 'draft' && postingStanding(state, p) !== 'open')) && (!client || p.clientId === client));
  return (
    <div className="space-y-3" data-testid="publisher-opportunities">
      <Heading title={L(lang, 'Opportunities', 'Opportunités')} note={L(lang, 'Creating, publishing and receiving applications are free.', 'Créer, publier et recevoir des candidatures est gratuit.')}>
        {publisherCan(state, actor, orgId, 'opportunities.manage') && <button type="button" className={primary} data-testid="new-posting" onClick={() => { setOpen(null); setEditing(true); }}>{L(lang, 'New opportunity', 'Nouvelle opportunité')}</button>}
      </Heading>
      <div className="flex flex-wrap gap-2">
        {([['all', 'All', 'Toutes'], ['active', 'Active', 'Actives'], ['draft', 'Drafts', 'Brouillons'], ['closed', 'Closed', 'Closes']] as const).map(([id, en, fr]) => (
          <button key={id} type="button" data-testid={`filter-${id}`} aria-pressed={filter === id} className={filter === id ? primary : secondary} onClick={() => setFilter(id)}>{L(lang, en, fr)}</button>
        ))}
        {agency && (
          <select name="clientFilter" aria-label={L(lang, 'Filter by client', 'Filtrer par client')} className={`${input} sm:!w-64`} value={client} onChange={(e) => setClient(e.target.value)}>
            <option value="">{L(lang, 'All clients', 'Tous les clients')}</option>
            {listClients(state, actor, orgId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
      </div>
      {shown.length === 0 && <p className={`${card} ${muted}`}>{L(lang, 'No opportunity here.', 'Aucune opportunité ici.')}</p>}
      <ul className="space-y-2">
        {shown.map((p) => (
          <li key={p.id} className={`${card} flex flex-wrap items-start justify-between gap-2`} data-testid="posting" data-posting={p.id}>
            <div className="min-w-0 space-y-1">
              <h2 className="break-words text-sm font-semibold">{p.title || L(lang, 'Untitled', 'Sans titre')}</h2>
              <p className={muted}>{placeLine(lang, p)} · {L(lang, 'closes', 'clôture')} {p.closingDate || '—'}</p>
              {agency && <p className={muted}>{L(lang, 'Published by your agency for', 'Publiée par votre agence pour')} {clientName(state, p) ?? '—'}{p.confidential && ` · ${L(lang, 'confidential', 'confidentiel')}`}</p>}
              <span className="flex flex-wrap gap-1">
                {standingBadge(lang, postingStanding(state, p))}
                {publisherCan(state, actor, orgId, 'applications.review') && <Badge>{listApplications(state, actor, p.id).length} {L(lang, 'application(s)', 'candidature(s)')}</Badge>}
              </span>
            </div>
            <button type="button" className={secondary} data-testid="open-posting" onClick={() => setOpen(p.id)}>{L(lang, 'Open', 'Ouvrir')}</button>
          </li>
        ))}
      </ul>
    </div>
  );
};
