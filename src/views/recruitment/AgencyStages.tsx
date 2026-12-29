/** Due diligence, recommended candidates and client reports: the agency's last three assignment stages. */
import React, { useState } from 'react';
import {
  clientShownToCandidate,
  agencyCan,
  askedToParticipate,
  createClientReport,
  findAssignment,
  getAgencyState,
  hasOwnAccount,
  isRepresented,
  listClientReports,
  presentationFor,
  recommendationFor,
  releaseClientReport,
  requestPresentation,
  searchWorkPassports,
  sendCandidateRequest,
  setRecommended,
  type BidderAssignment,
  type RankedCandidate,
  type RequestKind,
  type RolePlan,
} from '../../domain';
import { Badge, L, availabilityLabel, card, download, eligibilityLabel, input, muted, primary, responseLabel, secondary, useRun, type ScreenProps } from '../bidder/ui';
import { OfferForm } from './shared';

type Props = ScreenProps & { meta: BidderAssignment; plan: RolePlan[] };

/** Each shortlisted person once, with the role they were first shortlisted for. */
const people = (plan: RolePlan[]) => {
  const seen = new Map<string, { c: RankedCandidate; r: RolePlan }>();
  for (const r of plan) for (const c of r.candidates) if (!seen.has(c.personId)) seen.set(c.personId, { c, r });
  return [...seen.values()];
};

const empty = (lang: ScreenProps['lang']) => <p className={`${card} ${muted}`}>{L(lang, 'Shortlist candidates first.', 'Présélectionnez d’abord des candidats.')}</p>;

export const DueDiligence: React.FC<Props> = ({ state, lang, actor, orgId, meta, plan, update, notify }) => {
  const { run, alert } = useRun(lang, update, notify);
  const [open, setOpen] = useState('');
  const matches = new Map(searchWorkPassports(state, actor, orgId, {}).map((m) => [m.personId, m]));
  const live = meta.stage === 'preparing' || meta.stage === 'submitted';
  const mayAsk = agencyCan(state, actor, orgId, 'clarification.request') && live;
  const list = people(plan);
  if (!list.length) return empty(lang);
  return (
    <div className="space-y-3" data-testid="due-diligence">
      <p className={`${card} ${muted}`}>{L(lang, 'Your agency coordinates: it asks the candidate. Verification itself is done through the Work Passport by the organisation or person who can confirm it. Representation gives no verification authority. All requests are simulated.', 'Votre agence coordonne : elle sollicite le candidat. La vérification se fait dans le Passeport par l’organisation ou la personne habilitée. La représentation ne confère aucun pouvoir de vérification. Toutes les demandes sont simulées.')}</p>
      {alert}
      {list.map(({ c, r }) => {
        const m = matches.get(c.personId);
        const verified = m?.records.filter((x) => x.confirmed) ?? [];
        const declared = m?.records.filter((x) => !x.confirmed) ?? [];
        const confirmedQuals = m?.confirmedCredentials ?? [];
        const otherQuals = (m?.credentials ?? []).filter((q) => !confirmedQuals.includes(q));
        const missing = [
          ...c.missing,
          ...(m && !m.records.length ? [L(lang, 'No work record', 'Aucune expérience')] : []),
          ...(m && !m.availability ? [L(lang, 'Availability', 'Disponibilité')] : []),
        ];
        const ask = (kind: RequestKind, message: string) =>
          run(sendCandidateRequest(state, actor, meta.id, r.role.id, c.personId, { kinds: [kind], message }), L(lang, 'Request sent (simulated).', 'Demande envoyée (simulation).'));
        const rows: [string, string, string[], string, (() => void) | null][] = [
          ['verified', L(lang, 'Verified work experience', 'Expérience vérifiée'), verified.map((x) => `${x.title} — ${x.organisation} · ${x.period}`), L(lang, 'Review existing verification', 'Consulter la vérification'), () => setOpen(open === c.personId ? '' : c.personId)],
          ['declared', L(lang, 'Self-declared experience', 'Expérience déclarée'), declared.map((x) => `${x.title} — ${x.organisation} · ${x.period}`), L(lang, 'Request verification', 'Demander une vérification'), mayAsk ? () => ask('evidence', `${L(lang, 'Please arrange verification of', 'Merci de faire vérifier')}: ${declared.map((x) => `${x.title}, ${x.organisation}`).join('; ')}`) : null],
          ['qualified', L(lang, 'Confirmed qualifications', 'Diplômes confirmés'), confirmedQuals, L(lang, 'Review existing confirmation', 'Consulter la confirmation'), () => setOpen(open === c.personId ? '' : c.personId)],
          ['unconfirmed', L(lang, 'Unconfirmed qualifications', 'Diplômes non confirmés'), otherQuals, L(lang, 'Request additional evidence or verification', 'Demander des justificatifs'), mayAsk ? () => ask('evidence', `${L(lang, 'Please add evidence or request confirmation for', 'Merci d’ajouter un justificatif ou de demander confirmation pour')}: ${otherQuals.join('; ')}`) : null],
          ['missing', L(lang, 'Missing information', 'Informations manquantes'), missing, L(lang, 'Request clarification from candidate', 'Demander une précision'), mayAsk ? () => ask('clarification', `${L(lang, 'Please clarify', 'Merci de préciser')}: ${missing.join('; ')}`) : null],
        ];
        const asked = r.engagements.find((e) => e.personId === c.personId);
        return (
          <section key={c.personId} className={`${card} space-y-2`} data-testid="diligence-candidate" data-person={c.personId}>
            <h2 className="text-sm font-semibold">{c.name} <span className={muted}>· {r.role.titleEn}</span></h2>
            {!m && <p className={muted}>{L(lang, 'You may not read this Work Passport.', 'Vous ne pouvez pas lire ce Passeport.')}</p>}
            {asked && <p><Badge tone={responseLabel(lang, asked.status)[0]}>{responseLabel(lang, asked.status)[1]}</Badge> <span className={muted}>{asked.history.length} {L(lang, 'request(s) or replies recorded', 'demande(s) ou réponses consignées')}</span></p>}
            <ul className="divide-y divide-[#D9E0E3] text-xs">
              {rows.map(([id, label, items, action, go]) => (
                <li key={id} className="flex flex-wrap items-start justify-between gap-2 py-2" data-row={id}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{label} ({items.length})</p>
                    {(items.length > 0 && (id === 'missing' || id === 'unconfirmed' || id === 'declared' || open === c.personId)) && <ul className={muted}>{items.map((x, i) => <li key={i} className="break-words">{x}</li>)}</ul>}
                  </div>
                  {items.length > 0 && go && <button type="button" className={secondary} data-testid={`diligence-${id}`} onClick={go}>{action}</button>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export const Recommended: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId, meta, plan, update, notify } = props;
  const { run, alert } = useRun(lang, update, notify);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [offering, setOffering] = useState('');
  const matches = new Map(searchWorkPassports(state, actor, orgId, {}).map((m) => [m.personId, m]));
  const list = people(plan);
  const live = meta.stage === 'preparing' || meta.stage === 'submitted';
  if (!list.length) return empty(lang);
  const recommended = list.filter(({ c }) => recommendationFor(state, meta.id, c.personId));
  const recipient = clientShownToCandidate(state, meta.id, meta.clientName) || L(lang, 'the confidential hiring client (name withheld)', 'le client recruteur confidentiel (nom non communiqué)');
  const assignment = findAssignment(state, meta.id);
  const opportunity = (lang === 'fr' ? assignment?.titleFr : assignment?.titleEn) || assignment?.titleEn || '';
  const publisherName = state.organisations.find((o) => o.id === orgId)?.name ?? orgId;
  return (
    <div className="space-y-3" data-testid="recommended">
      <p className={`${card} ${muted}`}>{L(lang, 'A recommendation is not a hiring decision. Each person decides whether you may present them; that is separate from representation, and opens no private evidence.', 'Une recommandation n’est pas une décision d’embauche. Chaque personne décide si vous pouvez la présenter ; c’est distinct de la représentation et n’ouvre aucun justificatif privé.')}</p>
      {alert}
      {list.map(({ c }) => {
        const [tone, text] = eligibilityLabel(lang, c.eligibility);
        const permission = presentationFor(state, meta.id, c.personId);
        const rec = recommendationFor(state, meta.id, c.personId);
        const represented = isRepresented(state, orgId, c.personId);
        const offer = getAgencyState(state).opportunities.filter((o) => o.orgId === orgId && o.personId === c.personId && o.assignmentId === meta.id).at(-1);
        const engagement = plan.flatMap((r) => r.engagements).find((e) => e.personId === c.personId);
        // An evidence or clarification request says nothing about interest.
        const asked = engagement && askedToParticipate(engagement) ? engagement : undefined;
        const roleId = plan.find((r) => r.candidates.some((x) => x.personId === c.personId))!.role.id;
        const account = hasOwnAccount(state, c.personId);
        return (
          <section key={c.personId} className={`${card} space-y-2 text-xs`} data-testid="recommend-candidate" data-person={c.personId}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold">{c.name}</h2>
              <Badge tone={tone}>{text}</Badge>
              <Badge>{availabilityLabel(lang, matches.get(c.personId)?.availability ?? null)}</Badge>
              {represented && <Badge tone="good">{L(lang, 'Represented', 'Représenté')}</Badge>}
              {rec && <Badge tone="good">{L(lang, 'Recommended', 'Recommandé')}</Badge>}
            </div>
            <p>{L(lang, 'Interest', 'Intérêt')}: {offer ? { awaiting: L(lang, 'Offer awaiting reply', 'Offre en attente'), interested: L(lang, 'Interested', 'Intéressé'), declined: L(lang, 'Declined', 'Refusé') }[offer.status] : asked ? responseLabel(lang, asked.status)[1] : L(lang, 'Not asked', 'Non demandé')}
              {' · '}{L(lang, 'Outstanding verification', 'Vérifications en attente')}: {c.unverified.length + c.missing.length}
              {' · '}{L(lang, 'Permission to present', 'Autorisation de présentation')}: {!account ? L(lang, 'Needs a claimed Work Passport', 'Passeport à revendiquer') : permission ? { awaiting: L(lang, 'Awaiting their decision', 'En attente'), granted: L(lang, 'Granted', 'Accordée'), declined: L(lang, 'Declined', 'Refusée'), withdrawn: L(lang, 'Withdrawn', 'Retirée') }[permission.status] : L(lang, 'Not requested', 'Non demandée')}
            </p>
            {live && (
              <div className="flex flex-wrap items-end gap-2">
                {account && permission?.status !== 'awaiting' && permission?.status !== 'granted' && agencyCan(state, actor, orgId, 'clarification.request', 'share.client') && (
                  <button type="button" className={secondary} data-testid="ask-permission" onClick={() => run(requestPresentation(state, actor, meta.id, c.personId), L(lang, 'Permission requested.', 'Autorisation demandée.'))}>{L(lang, 'Ask permission to present to this recipient', 'Demander l’autorisation de présenter à ce destinataire')}</button>
                )}
                {agencyCan(state, actor, orgId, 'clarification.request') && !['awaiting', 'interested', 'confirmed'].includes(asked?.status ?? '') && (
                  <button type="button" className={secondary} data-testid="ask-interest" onClick={() => run(sendCandidateRequest(state, actor, meta.id, roleId, c.personId, { kinds: ['participation', 'availability'], message: L(lang, 'Are you interested in this role, and when could you start?', 'Ce poste vous intéresse-t-il, et quand seriez-vous disponible ?') }), L(lang, 'Request sent (simulated).', 'Demande envoyée (simulation).'))}>{L(lang, 'Ask interest and availability', 'Demander intérêt et disponibilité')}</button>
                )}
                {represented && <button type="button" className={secondary} onClick={() => setOffering(offering === c.personId ? '' : c.personId)}>{L(lang, 'Offer this opportunity', 'Proposer cette opportunité')}</button>}
                {account && permission?.status !== 'awaiting' && permission?.status !== 'granted' && (
                  <p className={`${muted} w-full text-[11px]`} data-testid="ask-permission-context">
                    {L(lang, `The request names ${publisherName}, the recipient (${recipient}) and the opportunity (${opportunity}). It asks specifically whether they allow their name, headline and public records to be presented to that recipient for this assignment. It is separate from applying or representation and includes no private evidence.`, `La demande nomme ${publisherName}, le destinataire (${recipient}) et l’opportunité (${opportunity}). Elle demande spécifiquement s’ils autorisent la présentation de leur nom, de leur titre et de leurs éléments publics à ce destinataire pour cette mission. Elle est distincte d’une candidature ou de la représentation et n’inclut aucun justificatif privé.`)}
                  </p>
                )}
                {agencyCan(state, actor, orgId, 'shortlist.manage') && (rec ? (
                  <button type="button" className={secondary} onClick={() => run(setRecommended(state, actor, meta.id, c.personId, null))}>{L(lang, 'Remove recommendation', 'Retirer la recommandation')}</button>
                ) : (
                  <>
                    <input className={`${input} sm:!w-72`} aria-label={L(lang, 'Why suitable (shown to the client)', 'Pourquoi adapté (visible du client)')} placeholder={L(lang, 'Why suitable (shown to the client)', 'Pourquoi adapté (visible du client)')} value={notes[c.personId] ?? ''} onChange={(e) => setNotes({ ...notes, [c.personId]: e.target.value })} />
                    <button type="button" className={primary} data-testid="recommend" onClick={() => run(setRecommended(state, actor, meta.id, c.personId, notes[c.personId] ?? ''), L(lang, 'Added to the recommended shortlist.', 'Ajouté à la liste recommandée.'))}>{L(lang, 'Recommend', 'Recommander')}</button>
                  </>
                ))}
              </div>
            )}
            {offering === c.personId && <OfferForm {...props} personIds={[c.personId]} title={findAssignment(state, meta.id)?.titleEn} clientName={clientShownToCandidate(state, meta.id, meta.clientName)} assignmentId={meta.id} onDone={() => setOffering('')} />}
          </section>
        );
      })}
      <section className={`${card} space-y-1`} data-testid="final-list">
        <h2 className="text-base font-semibold">{L(lang, 'Final recommended shortlist', 'Liste finale recommandée')} ({recommended.length})</h2>
        <ul className="text-sm">{recommended.map(({ c }) => <li key={c.personId}>{c.name}</li>)}</ul>
      </section>
    </div>
  );
};

export const ClientReports: React.FC<Props> = ({ state, lang, actor, orgId, meta, update, notify }) => {
  const live = meta.stage === 'preparing' || meta.stage === 'submitted';
  const { run, alert } = useRun(lang, update, notify);
  const [openId, setOpenId] = useState('');
  const reports = listClientReports(state, actor, meta.id);
  const open = reports.find((r) => r.id === openId);
  return (
    <section className={`${card} space-y-2`} data-testid="client-reports">
      <h2 className="text-base font-semibold">{L(lang, 'Client recommendation report', 'Rapport de recommandation client')}</h2>
      <p className={muted}>{L(lang, 'Includes only recommended candidates who have permitted it, with their public records. Sharing is recorded here; nothing is emailed.', 'Ne contient que les candidats recommandés ayant donné leur accord, avec leurs éléments publics. Le partage est consigné ici ; aucun courriel.')}</p>
      {live && agencyCan(state, actor, orgId, 'report.create') && <button type="button" className={primary} data-testid="make-client-report" onClick={() => run(createClientReport(state, actor, meta.id), L(lang, 'Client report prepared.', 'Rapport client préparé.'))}>{L(lang, 'Prepare client report', 'Préparer le rapport client')}</button>}
      {alert}
      <ul className="divide-y divide-[#D9E0E3] text-xs">
        {reports.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>v{r.version} · {r.createdAt} · {r.people.length} {L(lang, 'candidate(s)', 'candidat(s)')} {r.sharedAt && <Badge tone="good">{L(lang, 'Shared with client', 'Partagé')} {r.sharedAt}</Badge>}</span>
            <span className="flex gap-2">
              <button type="button" className={secondary} onClick={() => setOpenId(openId === r.id ? '' : r.id)}>{L(lang, 'Open', 'Ouvrir')}</button>
              {live && agencyCan(state, actor, orgId, 'share.client') && <button type="button" className={secondary} data-testid="share-client" onClick={() => run(releaseClientReport(state, actor, r.id, 'share'), L(lang, `Sharing with ${meta.clientName} recorded (simulated).`, `Partage avec ${meta.clientName} consigné (simulation).`))}>{L(lang, 'Share with client', 'Partager')}</button>}
              {agencyCan(state, actor, orgId, 'report.export') && agencyCan(state, actor, orgId, 'reports.view') && <button type="button" className={secondary} onClick={() => { const res = releaseClientReport(state, actor, r.id, 'export'); if (run(res)) { const out = res.data as { filename: string; content: string }; download(out.filename, out.content); } }}>{L(lang, 'Export', 'Exporter')}</button>}
            </span>
          </li>
        ))}
      </ul>
      {open && !open.content && <p role="status" className="text-xs text-[#93370D]">{L(lang, 'A permission or a public record changed since this was prepared. Its contents are withheld; prepare a new report.', 'Une autorisation ou un élément public a changé. Le contenu est masqué ; préparez un nouveau rapport.')}</p>}
      {open?.content && <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded bg-[#F8F8F8] p-3 text-[11px]" data-testid="client-report-content">{open.content}</pre>}
    </section>
  );
};
