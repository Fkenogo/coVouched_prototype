/** The individual's side: receiving, claiming and verifying academic qualifications. */
import React, { useState } from 'react';
import {
  academicAccess, answerVerificationRequest, claimAcademicRecord, declareQualification, enquiriesOfPerson, getAcademicState, getInstitutionalState, listEnquiries, qualificationStanding,
  raiseCorrection, recordsOfferedTo, replyEnquiry, requestQualificationVerification, respondToRecord, withinAwardAuthority,
  type DemoState, type Language, type PersonaId,
} from '../../domain';
import { Badge, Field, L, card, input, muted, primary, secondary } from '../bidder/ui';
import { KIND, STANDING, TOPIC, declared, errorText, notOurAward, pick } from './labels';

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
}

export const AcademicPassport: React.FC<Props & { part?: 'requests' }> = ({ state, lang, actor, update, notify, part }) => {
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ title: '', institutionName: '', awardedDate: '' });
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [text, setText] = useState<Record<string, string>>({});
  if (actor === 'visitor') return null;
  const act = (res: { nextState: DemoState; error?: string }, done: string) => {
    if (res.error) { setError(errorText(lang, res.error)); return false; }
    setError(''); update(res.nextState); notify(done); return true;
  };
  const institutions = state.organisations.filter((o) => o.workspaceType === 'academic' && o.claimStatus === 'approved');
  const credentials = state.credentials.filter((c) => c.ownerId === actor);
  const offered = recordsOfferedTo(state, actor);
  const linked = new Set(getAcademicState(state).records.map((r) => r.credentialId));
  const requests = getInstitutionalState(state).credentialRequests;
  const enquiries = enquiriesOfPerson(state, actor);
  const requestStatus: Record<string, [string, string]> = { pending: ['Verification requested', 'Vérification demandée'], clarification_requested: ['The institution asks for clarification', 'L’établissement demande une précision'], verified: ['Confirmed', 'Confirmée'], rejected: ['Declined by the institution', 'Refusée par l’établissement'], not_awarding_institution: ['Returned: that institution did not award it', 'Renvoyée : cet établissement ne l’a pas délivrée'] };
  return (
    <section className={`${card} mt-4 space-y-3 text-sm`} data-testid="academic-passport">
      <h2 className="text-base font-semibold">{part === 'requests' ? L(lang, 'Institution records and enquiries', 'Dossiers et questions des établissements') : L(lang, 'Qualifications and professional credentials', 'Qualifications et titres professionnels')}</h2>
      {error && <p role="alert" className="text-xs font-medium text-[#B42318]">{error}</p>}

      {offered.map((r) => {
        const org = state.organisations.find((o) => o.id === r.orgId)?.name;
        return (
          <article key={r.id} className="space-y-2 rounded border border-[#FEDF89] bg-[#FFFAEB] p-3" data-testid="offered-record">
            <p className="font-semibold">{org}: {r.title}</p>
            <p className={muted}>{pick(lang, KIND[r.kind])} · {r.awardedDate} · {L(lang, 'Invitation', 'Invitation')} {r.claimReference}. {r.purpose === 'confirm' ? L(lang, 'The institution offers to confirm this award.', 'L’établissement propose de confirmer cette qualification.') : L(lang, 'The institution issued this record to you.', 'L’établissement vous a délivré ce dossier.')} {L(lang, 'It stays private until you share it.', 'Il reste privé jusqu’à ce que vous le partagiez.')}</p>
            {r.purpose === 'confirm' && (
              <Field label={L(lang, 'Which qualification on your Work Passport is this?', 'À quelle qualification de votre Passeport correspond-il ?')}>
                <select className={input} data-testid="link-credential" value={chosen[r.id] ?? ''} onChange={(e) => setChosen({ ...chosen, [r.id]: e.target.value })}>
                  <option value="">{L(lang, 'None: add it as a new entry', 'Aucune : l’ajouter')}</option>
                  {credentials.filter((c) => !linked.has(c.id) && withinAwardAuthority(state, r.orgId, c.issuerOrgId)).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </Field>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} data-testid="accept-record" onClick={() => act(respondToRecord(state, actor, r.id, true, chosen[r.id] || undefined), L(lang, 'Added to your Work Passport, private.', 'Ajouté à votre Passeport, en privé.'))}>{L(lang, 'Yes, this is mine', 'Oui, c’est le mien')}</button>
              <button type="button" className={secondary} data-testid="decline-record" onClick={() => act(respondToRecord(state, actor, r.id, false), L(lang, 'Declined.', 'Refusé.'))}>{L(lang, 'Not mine / decline', 'Pas le mien / refuser')}</button>
            </div>
          </article>
        );
      })}

      {part !== 'requests' && credentials.map((c) => {
        const standing = STANDING[qualificationStanding(state, c)];
        const record = getAcademicState(state).records.find((r) => r.credentialId === c.id);
        const request = [...requests].reverse().find((r) => r.credentialId === c.id && !r.issuedCredentialId);
        const confirmer = c.authenticity === 'issuer_signed' ? state.organisations.find((o) => o.id === c.issuerOrgId)?.name : undefined;
        // Only the awarding institution can be asked.
        const awarding = institutions.find((o) => o.id === c.issuerOrgId);
        return (
          <article key={c.id} className="space-y-1 border-t border-[#D9E0E3] pt-2" data-testid="qualification" data-credential={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-2"><p className="break-words font-semibold">{c.title}</p><Badge tone={standing[1]}>{pick(lang, standing[0])}</Badge></div>
            <p className={muted}>{L(lang, 'Source', 'Source')}: {c.issuerName}{confirmer && confirmer !== c.issuerName ? ` · ${L(lang, 'confirmed by', 'confirmé par')} ${confirmer}` : ''} · {c.issuedDate}{c.expiryDate ? ` → ${c.expiryDate}` : ''} · {c.validity === 'revoked' ? L(lang, 'Revoked by the issuer', 'Révoqué par l’émetteur') : c.validity === 'expired' ? L(lang, 'Expired', 'Expiré') : c.validity === 'unknown' ? L(lang, 'Validity not established', 'Validité non établie') : L(lang, 'Current', 'En cours')} · {c.visibility === 'private' ? L(lang, 'Private', 'Privé') : L(lang, 'Shared by you', 'Partagé')}</p>
            {request && <p className={muted} data-testid="request-status">{state.organisations.find((o) => o.id === request.institutionOrgId)?.name}: {pick(lang, requestStatus[request.status])}{request.reviewNote ? ` — ${request.reviewNote}` : ''}</p>}
            {!record && (!request || request.status === 'rejected' || request.status === 'not_awarding_institution') && qualificationStanding(state, c) !== 'institution_confirmed' && (
              awarding ? (
                <div className="flex flex-wrap items-end gap-2">
                  <button type="button" className={secondary} data-testid="request-verification" onClick={() => act(requestQualificationVerification(state, actor, c.id, awarding.id, ''), L(lang, 'Request sent. Only this qualification is shared.', 'Demande envoyée. Seule cette qualification est partagée.'))}>{L(lang, `Ask ${awarding.name} to verify`, `Demander la vérification à ${awarding.name}`)}</button>
                </div>
              ) : (
                <p className={muted} data-testid="no-verification-route">{L(lang, 'Only the institution that awarded this can confirm it, and it does not do so on coVouched yet.', 'Seul l’établissement qui l’a délivrée peut la confirmer, et il ne le fait pas encore sur coVouched.')}</p>
              )
            )}
            {record && (
              <div className="flex flex-wrap items-end gap-2">
                <Field label={L(lang, 'Something wrong? Ask for a correction', 'Une erreur ? Demandez une correction')}><input className={input} data-testid="correction-text" value={text[c.id] ?? ''} onChange={(e) => setText({ ...text, [c.id]: e.target.value })} /></Field>
                <button type="button" className={secondary} data-testid="send-correction" disabled={!text[c.id]?.trim()} onClick={() => { if (act(raiseCorrection(state, actor, record.id, text[c.id]), L(lang, 'Correction enquiry sent.', 'Demande de correction envoyée.'))) setText({ ...text, [c.id]: '' }); }}>{L(lang, 'Send', 'Envoyer')}</button>
              </div>
            )}
          </article>
        );
      })}

      {enquiries.map((e) => (
        <article key={e.id} className="space-y-1 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3" data-testid="my-enquiry">
          <p className="font-semibold">{pick(lang, TOPIC[e.topic])} · {state.organisations.find((o) => o.id === e.orgId)?.name}</p>
          {e.messages.map((m, i) => <p key={i} className="break-words text-xs"><strong>{m.authorName}</strong>: {m.text}</p>)}
          <Field label={L(lang, 'Reply', 'Réponse')}><input className={input} data-testid="my-reply" value={text[e.id] ?? ''} onChange={(ev) => setText({ ...text, [e.id]: ev.target.value })} /></Field>
          <button type="button" className={secondary} data-testid="my-reply-send" disabled={!text[e.id]?.trim()} onClick={() => { if (act(replyEnquiry(state, actor, e.id, text[e.id]), L(lang, 'Reply sent.', 'Réponse envoyée.'))) setText({ ...text, [e.id]: '' }); }}>{L(lang, 'Send reply', 'Envoyer')}</button>
        </article>
      ))}

      {part !== 'requests' && <details data-testid="add-qualification">
        <summary className="cursor-pointer font-semibold">{L(lang, 'Add a qualification', 'Ajouter une qualification')}</summary>
        <form noValidate className="mt-2 grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (act(declareQualification(state, actor, draft), L(lang, 'Added as declared by you.', 'Ajoutée comme déclarée.'))) setDraft({ title: '', institutionName: '', awardedDate: '' }); }}>
          <Field label={L(lang, 'Qualification', 'Qualification')}><input className={input} name="qualification" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></Field>
          <Field label={L(lang, 'Institution', 'Établissement')}><input className={input} name="institution" value={draft.institutionName} onChange={(e) => setDraft({ ...draft, institutionName: e.target.value })} /></Field>
          <Field label={L(lang, 'Award date', 'Date d’obtention')}><input className={input} name="awarded" type="date" value={draft.awardedDate} onChange={(e) => setDraft({ ...draft, awardedDate: e.target.value })} /></Field>
          <button type="submit" className={`${secondary} sm:w-fit sm:self-end`} data-testid="declare">{L(lang, 'Add', 'Ajouter')}</button>
        </form>
      </details>}
    </section>
  );
};

/** For a named representative with no institution workspace: the scoped requests, nothing else. */
export const LightweightAcademicResponses: React.FC<Props> = ({ state, lang, actor, update, notify }) => {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const orgs = state.organisations.filter((o) => o.workspaceType === 'academic' && (() => { const a = academicAccess(state, actor, o.id); return !a.member && a.confirm; })());
  if (!orgs.length) return null;
  return (
    <section className={`${card} mb-4 space-y-2 text-sm`} data-testid="lightweight-academic">
      <h2 className="text-base font-semibold">{L(lang, 'Qualification requests you can answer', 'Demandes de qualification à traiter')}</h2>
      <p className={muted}>{L(lang, 'As an authorised representative (simulated) you can answer these without setting up a workspace. You see only the qualification sent to you.', 'En tant que représentant autorisé (simulation), vous répondez sans configurer d’espace. Vous ne voyez que la qualification transmise.')}</p>
      {error && <p role="alert" className="text-xs font-medium text-[#B42318]">{error}</p>}
      {orgs.flatMap((o) => getInstitutionalState(state).credentialRequests.filter((r) => r.institutionOrgId === o.id && r.status === 'pending').map((r) => {
        const ours = withinAwardAuthority(state, o.id, state.credentials.find((c) => c.id === r.credentialId)?.issuerOrgId);
        const answer = (d: 'verified' | 'rejected' | 'clarification_requested' | 'not_awarding_institution') => {
          const res = answerVerificationRequest(state, actor, r.id, d, notes[r.id] ?? '');
          if (res.error) return setError(errorText(lang, res.error));
          setError(''); update(res.nextState); notify(L(lang, 'Response recorded.', 'Réponse enregistrée.'));
        };
        return (
          <article key={r.id} className="space-y-2 border-t border-[#D9E0E3] pt-2" data-testid="light-request">
            <p className="font-semibold">{state.credentials.find((c) => c.id === r.credentialId)?.title}</p>
            <p className={muted}>{declared(lang, state.credentials.find((c) => c.id === r.credentialId))}</p>
            {listEnquiries(state, actor, o.id).filter((e) => e.requestId === r.id).flatMap((e) => e.messages).map((m, i) => <p key={i} className="break-words text-xs" data-testid="light-message"><strong>{m.authorName}</strong>: {m.text}</p>)}
            <p className={muted}>{o.name} · {state.people[r.ownerPersonId]?.fullName} · {lang === 'fr' ? r.requestNoteFr : r.requestNoteEn}</p>
            {!ours ? (
              <div className="space-y-2" data-testid="light-not-our-award">
                <p className={muted}>{notOurAward(lang, o.name)}</p>
                <button type="button" className={secondary} data-testid="light-return" onClick={() => answer('not_awarding_institution')}>{L(lang, 'Return to the individual', 'Renvoyer à la personne')}</button>
              </div>
            ) : (<>
            <Field label={L(lang, 'Note (needed to decline or ask)', 'Note (requise pour refuser ou demander)')}><input className={input} value={notes[r.id] ?? ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} data-testid="light-confirm" onClick={() => answer('verified')}>{L(lang, 'Confirm', 'Confirmer')}</button>
              <button type="button" className={secondary} data-testid="light-decline" onClick={() => answer('rejected')}>{L(lang, 'Decline', 'Refuser')}</button>
              <button type="button" className={secondary} data-testid="light-clarify" onClick={() => answer('clarification_requested')}>{L(lang, 'Ask for clarification', 'Demander une précision')}</button>
            </div>
            </>)}
          </article>
        );
      }))}
    </section>
  );
};

/** Signed-out route for a graduate without an account. */
export const AcademicClaim: React.FC<{ state: DemoState; lang: Language; onClaimed: (next: DemoState, personId: Exclude<PersonaId, 'visitor'>) => void }> = ({ state, lang, onClaimed }) => {
  const [v, setV] = useState({ reference: '', email: '', password: '' });
  const [error, setError] = useState('');
  return (
    <form noValidate className="mt-6 space-y-2 rounded-2xl border border-[#D9E0E3] bg-white p-5 text-sm" data-testid="academic-claim" onSubmit={(e) => {
      e.preventDefault();
      const res = claimAcademicRecord(state, v);
      if (res.error) return setError(errorText(lang, res.error));
      onClaimed(res.nextState, res.data!.personId!);
    }}>
      <h2 className="text-base font-semibold">{L(lang, 'Claim an academic record', 'Revendiquer un dossier académique')}</h2>
      <p className={muted}>{L(lang, 'Your institution sent a reference to your email. Creating your account and accepting is what adds the record to your private Work Passport.', 'Votre établissement vous a envoyé une référence. La création du compte et l’acceptation ajoutent le dossier à votre Passeport privé.')}</p>
      <Field label={L(lang, 'Reference', 'Référence')}><input className={input} name="academicReference" value={v.reference} onChange={(e) => setV({ ...v, reference: e.target.value })} /></Field>
      <Field label={L(lang, 'Email', 'Adresse électronique')}><input className={input} name="academicEmail" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
      <Field label={L(lang, 'Choose a password', 'Choisissez un mot de passe')}><input className={input} name="academicPassword" type="password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></Field>
      {error && <p role="alert" className="text-xs font-medium text-[#B42318]">{error}</p>}
      <button type="submit" className={primary} data-testid="claim-record">{L(lang, 'Create account and claim', 'Créer le compte et revendiquer')}</button>
    </form>
  );
};
