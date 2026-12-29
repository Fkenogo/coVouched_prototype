/** The individual's side: agencies that represent them, requests, offers and permissions to present. */
import React, { useState } from 'react';
import {
  claimWithAccount,
  readClaim,
  respondToClaim,
  type CvProfile,
  endRepresentation,
  clientShownToCandidate,
  findAssignment,
  getBidderState,
  myAgencyOpportunities,
  myPresentations,
  myRepresentations,
  respondToOpportunity,
  respondToPresentation,
  respondToRepresentation,
  type DemoState,
  type Language,
} from '../domain';
import { Badge, Heading, L, card, input, muted, primary, secondary, useRun } from './bidder/ui';

export const RecruitmentAgencies: React.FC<{ state: DemoState; lang: Language; update: (s: DemoState) => void; notify: (m: string) => void; part?: 'requests' | 'representing' }> = ({ state, lang, update, notify, part = 'requests' }) => {
  const me = state.activePersona;
  const { run, alert } = useRun(lang, update, notify);
  const [reference, setReference] = useState('');
  const [preview, setPreview] = useState<{ firmName: string; profile: CvProfile } | null>(null);
  const email = state.people[me as keyof typeof state.people]?.privateEmail ?? '';
  const all = myRepresentations(state, me);
  const pending = all.filter((r) => r.status === 'pending');
  const active = all.filter((r) => r.status === 'active');
  const past = all.filter((r) => r.status === 'declined' || r.status === 'ended');
  const offers = myAgencyOpportunities(state, me);
  const permissions = myPresentations(state, me);
  const org = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;
  return (
    <div className="space-y-3" data-testid="my-agencies">
      <Heading title={part === 'representing' ? L(lang, 'Recruitment representation', 'Représentation en recrutement') : L(lang, 'Recruitment agencies', 'Agences de recrutement')} note={L(lang, 'You own your Work Passport. Representation is not exclusive, gives no right to edit, verify or share your records, and you can end it at any time.', 'Votre Passeport vous appartient. La représentation n’est pas exclusive, ne permet ni de modifier, ni de vérifier, ni de partager vos éléments, et vous pouvez y mettre fin à tout moment.')} />
      {alert}
      {part === 'representing' ? (
        <>
      <section className={`${card} space-y-2`} data-testid="agency-active">
        <h2 className="text-base font-semibold">{L(lang, 'Representing you', 'Vous représentent')}</h2>
        {active.length === 0 && <p className={muted}>{L(lang, 'No agency represents you.', 'Aucune agence ne vous représente.')}</p>}
        {active.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] pt-2 text-xs" data-testid="my-agency">
            <p><strong className="text-sm">{org(r.orgId)}</strong> <Badge tone="good">{L(lang, 'Representation active', 'Représentation active')}</Badge> <span className={muted}>{L(lang, 'Linked since', 'Depuis le')} {r.respondedAt}</span></p>
            <button type="button" className={secondary} data-testid="end-my-representation" onClick={() => run(endRepresentation(state, me, r.id), L(lang, 'Representation ended.', 'Représentation terminée.'))}>{L(lang, 'End representation', 'Mettre fin')}</button>
          </div>
        ))}
        {past.length > 0 && <ul className={muted}>{past.map((r) => <li key={r.id}>{org(r.orgId)} · {r.status === 'declined' ? L(lang, 'declined', 'refusée') : L(lang, 'ended', 'terminée')} {r.endedAt ?? r.respondedAt}</li>)}</ul>}
      </section>
        </>
      ) : (
        <>
      <section className={`${card} space-y-2`} data-testid="agency-requests">
        <h2 className="text-base font-semibold">{L(lang, 'Requests', 'Demandes')}</h2>
        {pending.length === 0 && <p className={muted}>{L(lang, 'No representation request.', 'Aucune demande de représentation.')}</p>}
        {pending.map((r) => (
          <div key={r.id} className="space-y-1 border-t border-[#D9E0E3] pt-2 text-xs" data-testid="my-request">
            <p><strong className="text-sm">{org(r.orgId)}</strong> <Badge tone="warn">{L(lang, 'Representation request', 'Demande de représentation')}</Badge></p>
            {r.message && <p className={muted}>{r.message}</p>}
            <div className="flex gap-2">
              <button type="button" className={secondary} data-testid="decline-representation" onClick={() => run(respondToRepresentation(state, me, r.id, false), L(lang, 'Declined.', 'Refusée.'))}>{L(lang, 'Decline', 'Refuser')}</button>
              <button type="button" className={primary} data-testid="accept-representation" onClick={() => run(respondToRepresentation(state, me, r.id, true), L(lang, 'Representation accepted.', 'Représentation acceptée.'))}>{L(lang, 'Accept', 'Accepter')}</button>
            </div>
          </div>
        ))}
      </section>
      <section className={`${card} space-y-2`} data-testid="agency-opportunities">
        <h2 className="text-base font-semibold">{L(lang, 'Opportunities from your agencies', 'Opportunités de vos agences')}</h2>
        {offers.length === 0 && <p className={muted}>{L(lang, 'No opportunity.', 'Aucune opportunité.')}</p>}
        {offers.map((o) => (
          <div key={o.id} className="space-y-1 border-t border-[#D9E0E3] pt-2 text-xs" data-testid="my-offer">
            <p><strong className="text-sm">{o.title}</strong> · {org(o.orgId)} · {o.clientName || L(lang, 'Confidential client', 'Client confidentiel')}</p>
            <p className={muted}>{o.message}</p>
            {o.status === 'awaiting' ? (
              <div className="flex gap-2">
                <button type="button" className={primary} data-testid="offer-interested" onClick={() => run(respondToOpportunity(state, me, o.id, true), L(lang, 'Interest sent. It shares no private evidence.', 'Intérêt transmis. Aucun justificatif privé n’est partagé.'))}>{L(lang, 'Express interest', 'Manifester mon intérêt')}</button>
                <button type="button" className={secondary} data-testid="offer-decline" onClick={() => run(respondToOpportunity(state, me, o.id, false), L(lang, 'Declined.', 'Refusé.'))}>{L(lang, 'Decline', 'Refuser')}</button>
              </div>
            ) : <Badge tone={o.status === 'interested' ? 'good' : 'plain'}>{o.status === 'interested' ? L(lang, 'You are interested', 'Vous êtes intéressé') : L(lang, 'You declined', 'Vous avez refusé')}</Badge>}
          </div>
        ))}
      </section>
      <section className={`${card} space-y-2`} data-testid="agency-permissions">
        <h2 className="text-base font-semibold">{L(lang, 'Permission to present you to a client', 'Autorisation de vous présenter à un client')}</h2>
        {permissions.length === 0 && <p className={muted}>{L(lang, 'No request.', 'Aucune demande.')}</p>}
        {permissions.map((p) => {
          const meta = getBidderState(state).assignments.find((a) => a.id === p.assignmentId);
          const assignment = findAssignment(state, p.assignmentId);
          const shownClient = p.recipientName ?? (meta ? clientShownToCandidate(state, meta.id, meta.clientName) : '');
          const confidential = p.recipientConfidential ?? !shownClient;
          const recipient = confidential
            ? L(lang, 'Confidential hiring client (name withheld)', 'Client recruteur confidentiel (nom non communiqué)')
            : shownClient || L(lang, 'Hiring client', 'Client recruteur');
          const opportunity = p.opportunityTitle || (lang === 'fr' ? assignment?.titleFr : assignment?.titleEn) || assignment?.titleEn || '';
          return (
            <div key={p.id} className="flex flex-wrap items-start justify-between gap-2 border-t border-[#D9E0E3] pt-2 text-xs" data-testid="my-permission" data-confidential={confidential ? 'true' : 'false'}>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="break-words"><strong>{org(p.orgId)}</strong> → <span data-testid="permission-recipient">{recipient}</span>{opportunity && <> · {opportunity}</>}</p>
                <p className={`${muted} break-words`} data-testid="permission-scope">
                  {L(lang, `This specific permission lets ${org(p.orgId)} present your name, headline and public records to this recipient for this opportunity or assignment only. It is separate from applying and from representation and never includes private evidence.`, `Cette autorisation spécifique permet à ${org(p.orgId)} de présenter votre nom, votre titre et vos éléments publics à ce destinataire pour cette opportunité ou mission uniquement. Elle est distincte d’une candidature et de la représentation et n’inclut jamais de justificatifs privés.`)}
                </p>
              </div>
              {p.status === 'awaiting' ? (
                <span className="flex gap-2">
                  <button type="button" className={primary} data-testid="grant-presentation" onClick={() => run(respondToPresentation(state, me, p.id, 'granted'), L(lang, 'Permission given.', 'Autorisation accordée.'))}>{L(lang, 'Allow this presentation', 'Autoriser cette présentation')}</button>
                  <button type="button" className={secondary} onClick={() => run(respondToPresentation(state, me, p.id, 'declined'), L(lang, 'Declined.', 'Refusé.'))}>{L(lang, 'Decline', 'Refuser')}</button>
                </span>
              ) : p.status === 'granted' ? (
                <button type="button" className={secondary} onClick={() => run(respondToPresentation(state, me, p.id, 'withdrawn'), L(lang, 'Permission withdrawn.', 'Autorisation retirée.'))}>{L(lang, 'Withdraw permission', 'Retirer l’autorisation')}</button>
              ) : <Badge>{p.status === 'declined' ? L(lang, 'Declined', 'Refusée') : L(lang, 'Withdrawn', 'Retirée')}</Badge>}
            </div>
          );
        })}
      </section>
      <section className={`${card} space-y-2`} data-testid="agency-claim">
        <h2 className="text-base font-semibold">{L(lang, 'Have an invitation reference?', 'Vous avez une référence d’invitation ?')}</h2>
        <p className={muted}>{L(lang, 'If an agency prepared a draft for your email address, claim it here. Its entries are added as private, self-declared records.', 'Si une agence a préparé un brouillon pour votre adresse, revendiquez-le ici. Son contenu est ajouté comme éléments privés et déclarés.')}</p>
        <div className="flex flex-wrap gap-2">
          <input className={`${input} sm:!w-64`} name="claimReference" aria-label={L(lang, 'Invitation reference', 'Référence')} value={reference} onChange={(e) => { setReference(e.target.value); setPreview(null); }} />
          <button type="button" className={primary} data-testid="review-claim" disabled={!reference.trim()} onClick={() => { const read = readClaim(state, reference, email); if ('error' in read || !state.organisations.some((o) => o.name === read.firmName && o.workspaceType === 'recruitment')) run({ nextState: state, error: 'error' in read ? read.error : 'claim_not_found' }); else setPreview(read); }}>{L(lang, 'Review', 'Examiner')}</button>
        </div>
        {preview && (
          <div className="space-y-2 text-xs" data-testid="claim-preview">
            <p><strong>{preview.firmName}</strong> · {preview.profile.fullName} · {preview.profile.headline}</p>
            <ul className={muted}>
              {preview.profile.records.map((r) => <li key={r.tempId}>{r.roleTitle} — {r.organisationName}</li>)}
              {preview.profile.qualifications.map((q) => <li key={q.tempId}>{q.title}</li>)}
            </ul>
            <div className="flex gap-2">
              <button type="button" className={primary} data-testid="claim-with-account" onClick={() => { if (run(claimWithAccount(state, me, reference), L(lang, 'Claimed. Decide about representation above.', 'Revendiqué. Décidez de la représentation ci-dessus.'))) { setReference(''); setPreview(null); } }}>{L(lang, 'Claim', 'Revendiquer')}</button>
              <button type="button" className={secondary} data-testid="decline-claim" onClick={() => { if (run(respondToClaim(state, reference, { email, password: '', accept: false }), L(lang, 'Declined. The draft’s details have been removed.', 'Refusé. Les informations du brouillon sont supprimées.'))) { setReference(''); setPreview(null); } }}>{L(lang, 'Decline and delete', 'Refuser et supprimer')}</button>
            </div>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
};
