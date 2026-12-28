import React, { useState } from 'react';
import { FilePlus2, Mail, ShieldCheck, Upload } from 'lucide-react';
import {
  SAMPLE_GRADUATE_CSV, academicAccess, academicOverview, addPartnership, answerVerificationRequest, approveRecord, cohortProgress, cohortStep, correctRecord, createCohort,
  fixDraftRecord, getAcademicState, getInstitutionalState, importGraduates, inviteHolder, issueRecord, issueSingleRecord, listEnquiries, mayExpire, partnerNameOf,
  partnershipsOf, qualificationStanding, recordProblems, replyEnquiry, revokeRecord, withinAwardAuthority,
  type AcademicKind, type AcademicRecord, type DemoState, type Language, type PersonaId,
} from '../../domain';
import { CertificateReviewQueue } from '../../components/CertificateReviewQueue';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary } from '../bidder/ui';
import { KIND, STANDING, TOPIC, declared, errorText, notOurAward, pick, statusOf } from './labels';

export type AcademicPage = 'overview' | 'verification' | 'records' | 'graduates' | 'partnerships' | 'enquiries';
/** A quick action: the page to open and the form to start on. */
export type AcademicIntent = 'issue' | 'import' | 'invite' | undefined;

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
}
type Result = { nextState: DemoState; error?: string };

function useAct({ lang, update, notify }: Props) {
  const [error, setError] = useState<string | null>(null);
  const act = (res: Result, done: string) => {
    if (res.error) { setError(errorText(lang, res.error)); return false; }
    setError(null); update(res.nextState); notify(done); return true;
  };
  const alert = error ? <p role="alert" data-testid="academic-error" className="text-xs font-medium text-[#B42318]">{error}</p> : null;
  return { act, alert };
}

const orgName = (state: DemoState, orgId: string) => state.organisations.find((o) => o.id === orgId)?.name ?? '';

function Denied({ lang }: { lang: Language }) {
  return <p role="status" className={`${card} text-sm`} data-testid="academic-denied">{L(lang, 'You do not have access to this institution’s records.', 'Vous n’avez pas accès aux dossiers de cet établissement.')}</p>;
}

/** Says plainly what this person may do, so a disabled control is never a mystery. */
function AuthorityNote({ state, lang, actor, orgId }: Props) {
  const a = academicAccess(state, actor, orgId);
  return (
    <p className={muted} data-testid="authority-note">
      {a.representative
        ? L(lang, 'You hold established representative authority (simulated). Each action also needs its own permission.', 'Vous détenez une autorité de représentation établie (simulée). Chaque action exige aussi sa permission.')
        : L(lang, 'You are not an authorised representative: you cannot officially confirm or issue. Membership or an academic email address alone never gives that authority.', 'Vous n’êtes pas représentant autorisé : vous ne pouvez ni confirmer ni émettre officiellement. L’adhésion ou une adresse académique ne suffisent jamais.')}
    </p>
  );
}

/* ---------------------------------------------------------------- overview */

export const AcademicOverview: React.FC<Props & { onOpen: (page: AcademicPage, intent?: AcademicIntent) => void }> = (props) => {
  const { state, lang, actor, orgId, onOpen } = props;
  const data = academicOverview(state, actor, orgId);
  if (!data) return <Denied lang={lang} />;
  const figures: [string, string, number, AcademicPage][] = [
    ['pending', L(lang, 'Pending verification requests', 'Demandes de vérification en attente'), data.pending, 'verification'],
    ['confirmed', L(lang, 'Qualifications confirmed', 'Qualifications confirmées'), data.confirmed, 'verification'],
    ['issued', L(lang, 'Academic records issued', 'Dossiers académiques émis'), data.issued, 'records'],
    ['awaiting', L(lang, 'Records awaiting claim', 'Dossiers en attente de revendication'), data.awaitingClaim, 'records'],
    ['programmes', L(lang, 'Active onboarding programmes', 'Programmes d’intégration actifs'), data.activeProgrammes, 'graduates'],
  ];
  const attention = ([
    [data.pending, L(lang, 'verification request(s) awaiting a response', 'demande(s) de vérification sans réponse'), 'verification'],
    [data.clarification, L(lang, 'request(s) awaiting more information', 'demande(s) en attente d’information'), 'verification'],
    [data.drafts, L(lang, 'imported record(s) to review', 'dossier(s) importé(s) à vérifier'), 'graduates'],
    [data.enquiries, L(lang, 'enquiry(ies) to answer', 'demande(s) à traiter'), 'enquiries'],
  ] as [number, string, AcademicPage][]).filter(([n]) => n > 0);
  const actions = [
    ['verify', ShieldCheck, L(lang, 'Verify qualifications', 'Vérifier des qualifications'), () => onOpen('verification')],
    ['issue', FilePlus2, L(lang, 'Issue an academic record', 'Émettre un dossier académique'), () => onOpen('records', 'issue')],
    ['import', Upload, L(lang, 'Import graduate records', 'Importer des diplômés'), () => onOpen('graduates', 'import')],
    ['invite', Mail, L(lang, 'Invite graduates', 'Inviter des diplômés'), () => onOpen('graduates', 'invite')],
  ] as const;
  return (
    <div className="space-y-4" data-testid="academic-overview">
      <Heading title={L(lang, 'Overview', 'Vue d’ensemble')} note={`${orgName(state, orgId)} · ${L(lang, 'synthetic data only', 'données synthétiques uniquement')}`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {figures.map(([id, label, value, page]) => (
          <button key={id} type="button" data-testid={`figure-${id}`} className={`${card} text-left hover:bg-[#EEF6FA]`} onClick={() => onOpen(page)}>
            <span className={`${muted} block`}>{label}</span>
            <span className="text-2xl font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      <section className={`${card} space-y-2 text-sm`} data-testid="attention">
        <h2 className="text-base font-semibold">{L(lang, 'Awaiting your attention', 'À traiter')}</h2>
        {attention.length === 0 && <p className={muted}>{L(lang, 'Nothing is waiting for you.', 'Rien en attente.')}</p>}
        {attention.map(([n, label, page]) => (
          <p key={label} className="flex flex-wrap items-center justify-between gap-2">{n} {label}<button type="button" className={secondary} onClick={() => onOpen(page)}>{L(lang, 'Open', 'Ouvrir')}</button></p>
        ))}
      </section>
      <section className="space-y-2" data-testid="quick-actions">
        <h2 className="text-base font-semibold">{L(lang, 'Quick actions', 'Actions rapides')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {actions.map(([id, Icon, label, go]) => (
            <button key={id} type="button" data-testid={`quick-${id}`} onClick={go} className={`${card} flex items-center gap-2 text-left text-sm font-semibold hover:bg-[#EEF6FA]`}>
              <Icon className="h-5 w-5 shrink-0 text-[#176480]" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </section>
      <section className={`${card} space-y-2 text-sm`} data-testid="programmes">
        <h2 className="text-base font-semibold">{L(lang, 'Graduate onboarding programmes', 'Programmes d’intégration')}</h2>
        {data.programmes.length === 0 && <p className={muted}>{L(lang, 'No programme yet.', 'Aucun programme.')}</p>}
        {data.programmes.map(({ cohort, progress }) => (
          <p key={cohort.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>{cohort.name} <span className={muted}>· {L(lang, `${progress.claimed} of ${progress.total} claimed`, `${progress.claimed} sur ${progress.total} revendiqués`)}</span></span>
            <button type="button" className={secondary} onClick={() => onOpen('graduates')}>{L(lang, 'Continue', 'Continuer')}</button>
          </p>
        ))}
      </section>
      <section className={`${card} space-y-1 text-sm`} data-testid="recent-activity">
        <h2 className="text-base font-semibold">{L(lang, 'Recent activity', 'Activité récente')}</h2>
        {data.activity.map((a) => <p key={a.id} className="break-words border-t border-[#D9E0E3] pt-1">{a.detail} <span className={muted}>· {a.at}</span></p>)}
      </section>
    </div>
  );
};

/* ---------------------------------------------------------------- verification */

const Verification: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId, update, notify } = props;
  const { act, alert } = useAct(props);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const access = academicAccess(state, actor, orgId);
  const requests = getInstitutionalState(state).credentialRequests.filter((r) => r.institutionOrgId === orgId);
  const initiated = getAcademicState(state).records.filter((r) => r.orgId === orgId && r.purpose === 'confirm');
  const statusText: Record<string, [string, string]> = { pending: ['Awaiting response', 'En attente'], clarification_requested: ['Clarification requested', 'Précision demandée'], verified: ['Confirmed', 'Confirmée'], rejected: ['Declined', 'Refusée'], not_awarding_institution: ['Returned: not our award', 'Renvoyée : autre établissement'] };
  const open = access.review || access.confirm;
  return (
    <div className="space-y-4" data-testid="academic-verification">
      <Heading title={L(lang, 'Verification requests', 'Demandes de vérification')} note={L(lang, 'Qualification confirmations, document reviews and confirmations you start are kept distinct.', 'Les confirmations, les examens de pièces et les confirmations à votre initiative restent distincts.')} />
      <AuthorityNote {...props} />
      {alert}
      {!open ? <Denied lang={lang} /> : (
        <section className="space-y-2" data-testid="requests">
          <h2 className="text-base font-semibold">{L(lang, 'Confirmation requests from individuals', 'Demandes de confirmation des personnes')}</h2>
          {requests.length === 0 && <p className={muted}>{L(lang, 'No request yet.', 'Aucune demande.')}</p>}
          {requests.map((r) => {
            const credential = state.credentials.find((c) => c.id === r.credentialId);
            const live = r.status === 'pending' || r.status === 'clarification_requested';
            const ours = withinAwardAuthority(state, orgId, credential?.issuerOrgId);
            const answer = (decision: 'verified' | 'rejected' | 'clarification_requested' | 'not_awarding_institution', done: string) => act(answerVerificationRequest(state, actor, r.id, decision, notes[r.id] ?? ''), done);
            return (
              <article key={r.id} className={`${card} space-y-2 text-sm`} data-testid="request" data-request={r.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{credential?.title}</p>
                    <p className={muted} data-testid="declared-details">{declared(lang, credential)}</p>
                    <p className={muted}>{state.people[r.ownerPersonId]?.fullName} · {r.requestedAt} · {lang === 'fr' ? r.requestNoteFr : r.requestNoteEn}</p>
                    {r.reviewNote && <p className={muted}>{L(lang, 'Note', 'Note')}: {r.reviewNote}</p>}
                  </div>
                  <Badge tone={r.status === 'verified' ? 'good' : live ? 'warn' : 'plain'}>{pick(lang, statusText[r.status])}</Badge>
                </div>
                {live && !ours && (
                  <div className="space-y-2" data-testid="not-our-award">
                    <p className={muted}>{notOurAward(lang, orgName(state, orgId))}</p>
                    <button type="button" className={secondary} data-testid="return-request" disabled={!(access.review || access.confirm)} onClick={() => answer('not_awarding_institution', L(lang, 'Returned to the individual.', 'Renvoyée à la personne.'))}>{L(lang, 'Return to the individual', 'Renvoyer à la personne')}</button>
                  </div>
                )}
                {live && ours && (
                  <>
                    <Field label={L(lang, 'Note to the individual (needed to decline or ask)', 'Note à la personne (requise pour refuser ou demander)')}>
                      <input className={input} data-testid="request-note" value={notes[r.id] ?? ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={primary} data-testid="confirm" disabled={!access.confirm} onClick={() => answer('verified', L(lang, 'Qualification confirmed.', 'Qualification confirmée.'))}>{L(lang, 'Confirm qualification', 'Confirmer la qualification')}</button>
                      <button type="button" className={secondary} data-testid="decline" disabled={!access.confirm} onClick={() => answer('rejected', L(lang, 'Request declined.', 'Demande refusée.'))}>{L(lang, 'Decline', 'Refuser')}</button>
                      <button type="button" className={secondary} data-testid="clarify" onClick={() => answer('clarification_requested', L(lang, 'Clarification requested.', 'Précision demandée.'))}>{L(lang, 'Ask for clarification', 'Demander une précision')}</button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </section>
      )}
      {open && (
        <section className={`${card} space-y-2 text-sm`} data-testid="initiated">
          <h2 className="text-base font-semibold">{L(lang, 'Confirmations started by the institution', 'Confirmations à l’initiative de l’établissement')}</h2>
          <p className={muted}>{L(lang, 'Start from your own academic records. The individual links it to their Work Passport by accepting the invitation; nothing is matched by name, and private Work Passports cannot be searched.', 'Partez de vos propres dossiers. La personne l’associe en acceptant l’invitation ; aucun rapprochement par nom, et les Passeports privés ne sont pas consultables.')}</p>
          {initiated.map((r) => <RecordRow key={r.id} {...props} record={r} />)}
          <IssueForm {...props} purpose="confirm" />
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-base font-semibold">{L(lang, 'Supporting documents shared by individuals', 'Pièces justificatives partagées')}</h2>
        <p className={muted}>{L(lang, 'Reviewing a shared certificate is not an official confirmation of the qualification.', 'Examiner un certificat partagé ne constitue pas une confirmation officielle.')}</p>
        <CertificateReviewQueue state={state} lang={lang} apply={(fn) => { update(fn(state)); notify(L(lang, 'Review recorded.', 'Examen consigné.')); }} />
      </section>
    </div>
  );
};

/* ---------------------------------------------------------------- records */

const IssueForm: React.FC<Props & { purpose: AcademicRecord['purpose']; start?: boolean }> = (props) => {
  const { state, lang, actor, orgId, purpose, start } = props;
  const { act, alert } = useAct(props);
  const [open, setOpen] = useState(Boolean(start));
  const blank = { holderName: '', holderEmail: '', studentRef: '', title: '', kind: 'diploma' as AcademicKind, awardedDate: '', expiryDate: '' };
  const [v, setV] = useState(blank);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const mine = academicAccess(state, actor, orgId);
  if (!mine.issue || (purpose === 'confirm' && !mine.confirm)) return null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let res = issueSingleRecord(state, actor, { ...v, orgId, purpose });
    // Inviting is a separate permission; without it the record waits in the register.
    if (!res.error) { const sent = inviteHolder(res.nextState, actor, res.data!.id!); if (!sent.error) res = sent; }
    if (act(res, purpose === 'confirm' ? L(lang, 'Confirmation invitation sent (simulated).', 'Invitation de confirmation envoyée (simulation).') : L(lang, 'Record issued privately; invitation sent (simulated).', 'Dossier émis en privé ; invitation envoyée (simulation).'))) { setV(blank); setOpen(false); }
  };
  const fields: [keyof typeof blank, string, string][] = [
    ['holderName', L(lang, 'Full name', 'Nom complet'), 'text'], ['holderEmail', L(lang, 'Email on record', 'Adresse au dossier'), 'email'],
    ['studentRef', L(lang, 'Student reference', 'Référence étudiant'), 'text'], ['title', L(lang, 'Qualification', 'Qualification'), 'text'], ['awardedDate', L(lang, 'Award date', 'Date d’obtention'), 'date'],
  ];
  if (!open) return <button type="button" className={primary} data-testid={`open-${purpose}`} onClick={() => setOpen(true)}>{purpose === 'confirm' ? L(lang, 'Start a confirmation', 'Lancer une confirmation') : L(lang, 'Issue an academic record', 'Émettre un dossier académique')}</button>;
  return (
    <form onSubmit={submit} noValidate className={`${card} space-y-2`} data-testid={`${purpose}-form`}>
      <p className={muted}>{L(lang, 'Works for someone with or without a Work Passport: they receive an invitation and accept it.', 'Valable avec ou sans Passeport : la personne reçoit une invitation et l’accepte.')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {fields.map(([k, label, type]) => <Field key={k} label={label}><input className={input} name={k} type={type} value={v[k]} onChange={set(k)} /></Field>)}
        <Field label={L(lang, 'Type', 'Type')}>
          <select className={input} name="kind" value={v.kind} onChange={set('kind')}>{Object.entries(KIND).map(([k, p]) => <option key={k} value={k}>{pick(lang, p)}</option>)}</select>
        </Field>
        {mayExpire(v.kind) && <Field label={L(lang, 'Expiry date (optional)', 'Date d’expiration (facultative)')}><input className={input} name="expiryDate" type="date" value={v.expiryDate} onChange={set('expiryDate')} /></Field>}
      </div>
      {alert}
      <div className="flex gap-2">
        <button type="submit" className={primary} data-testid={`${purpose}-submit`}>{purpose === 'confirm' ? L(lang, 'Send confirmation invitation', 'Envoyer l’invitation') : L(lang, 'Issue and invite', 'Émettre et inviter')}</button>
        <button type="button" className={secondary} onClick={() => setOpen(false)}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </form>
  );
};

const RecordRow: React.FC<Props & { record: AcademicRecord }> = (props) => {
  const { state, lang, actor, orgId, record: r } = props;
  const { act, alert } = useAct(props);
  const access = academicAccess(state, actor, orgId);
  const [form, setForm] = useState<'correct' | 'revoke' | 'history' | null>(null);
  const [title, setTitle] = useState(r.title);
  const [date, setDate] = useState(r.awardedDate);
  const [reason, setReason] = useState('');
  const [label, tone] = statusOf(state, r);
  const events: Record<string, [string, string]> = { imported: ['Imported', 'Importé'], created: ['Created', 'Créé'], approved: ['Approved', 'Approuvé'], issued: ['Issued', 'Émis'], invited: ['Invitation sent', 'Invitation envoyée'], claimed: ['Accepted by the holder', 'Accepté par la personne'], declined: ['Declined or removed', 'Refusé ou retiré'], corrected: ['Corrected; previously', 'Corrigé ; auparavant'], revoked: ['Revoked', 'Révoqué'] };
  const credential = state.credentials.find((c) => c.id === r.credentialId);
  return (
    <article className={`${card} space-y-2 text-sm`} data-testid="record" data-record={r.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold">{r.title}</p>
          <p className={`${muted} break-words`}>{r.holderName} · {r.holderEmail || L(lang, 'no email', 'sans adresse')} · {pick(lang, KIND[r.kind])} · {r.awardedDate}{r.expiryDate ? ` → ${r.expiryDate}` : ''}</p>
          <p className={muted}>{L(lang, 'Issuer', 'Émetteur')}: {orgName(state, r.orgId)}{credential ? ` · ${pick(lang, STANDING[qualificationStanding(state, credential)][0])} · ${credential.visibility === 'private' ? L(lang, 'private to the holder', 'privé') : L(lang, 'shared by the holder', 'partagé par la personne')}` : ''}</p>
          {r.claimReference && r.status === 'issued' && <p className={muted} data-testid="reference">{L(lang, 'Invitation reference (simulated delivery)', 'Référence d’invitation (envoi simulé)')}: <strong>{r.claimReference}</strong></p>}
        </div>
        <Badge tone={tone}>{pick(lang, label)}</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        {access.issue && r.status === 'draft' && <button type="button" className={secondary} data-testid="approve" onClick={() => act(approveRecord(state, actor, r.id), L(lang, 'Approved.', 'Approuvé.'))}>{L(lang, 'Approve', 'Approuver')}</button>}
        {access.issue && r.status === 'approved' && <button type="button" className={secondary} data-testid="issue" onClick={() => act(issueRecord(state, actor, r.id), L(lang, 'Issued privately.', 'Émis en privé.'))}>{L(lang, 'Issue', 'Émettre')}</button>}
        {access.invite && r.status === 'issued' && !r.claimReference && <button type="button" className={secondary} data-testid="invite" onClick={() => act(inviteHolder(state, actor, r.id), L(lang, 'Invitation sent (simulated).', 'Invitation envoyée (simulation).'))}>{L(lang, 'Invite', 'Inviter')}</button>}
        {access.issue && (r.status === 'issued' || r.status === 'claimed') && (
          <>
            <button type="button" className={secondary} data-testid="correct" onClick={() => setForm(form === 'correct' ? null : 'correct')}>{L(lang, 'Correct', 'Corriger')}</button>
            <button type="button" className={secondary} data-testid="revoke" onClick={() => setForm(form === 'revoke' ? null : 'revoke')}>{L(lang, 'Revoke', 'Révoquer')}</button>
          </>
        )}
        <button type="button" className={secondary} data-testid="history" aria-expanded={form === 'history'} onClick={() => setForm(form === 'history' ? null : 'history')}>{L(lang, 'History', 'Historique')}</button>
      </div>
      {form === 'history' && <ul className={muted} data-testid="history-list">{r.history.map((h, i) => <li key={i}>{h.at} · {pick(lang, events[h.event])}{h.note ? `: ${h.note}` : ''} · {state.people[h.byPersonId as keyof typeof state.people]?.fullName}</li>)}</ul>}
      {(form === 'correct' || form === 'revoke') && (
        <div className="grid gap-2 sm:grid-cols-2">
          {form === 'correct' && <><Field label={L(lang, 'Qualification', 'Qualification')}><input className={input} name="newTitle" value={title} onChange={(e) => setTitle(e.target.value)} /></Field><Field label={L(lang, 'Award date', 'Date d’obtention')}><input className={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></>}
          <Field label={L(lang, 'Reason', 'Motif')}><input className={input} name="reason" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <button type="button" className={`${primary} sm:w-fit sm:self-end`} data-testid="apply-change" onClick={() => {
            const res = form === 'correct' ? correctRecord(state, actor, r.id, { title, awardedDate: date, reason }) : revokeRecord(state, actor, r.id, reason);
            if (act(res, form === 'correct' ? L(lang, 'Corrected; earlier wording kept.', 'Corrigé ; ancienne version conservée.') : L(lang, 'Revoked; the record is kept.', 'Révoqué ; le dossier est conservé.'))) { setForm(null); setReason(''); }
          }}>{form === 'correct' ? L(lang, 'Save correction', 'Enregistrer') : L(lang, 'Revoke record', 'Révoquer le dossier')}</button>
        </div>
      )}
      {alert}
    </article>
  );
};

const Records: React.FC<Props & { intent: AcademicIntent }> = (props) => {
  const { state, lang, actor, orgId, intent } = props;
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('all');
  const access = academicAccess(state, actor, orgId);
  if (!access.member || !(access.review || access.confirm || access.issue || access.cohorts || access.invite)) return <Denied lang={lang} />;
  const rows = getAcademicState(state).records.filter((r) => r.orgId === orgId && (kind === 'all' || r.kind === kind) && (status === 'all' || r.status === status)
    && `${r.holderName} ${r.title} ${r.studentRef}`.toLowerCase().includes(query.trim().toLowerCase()));
  // Credentials in this institution's name that predate the register.
  const earlier = state.credentials.filter((c) => c.issuerOrgId === orgId && (c.visibility !== 'private' || c.authenticity === 'issuer_signed') && !getAcademicState(state).records.some((r) => r.credentialId === c.id));
  return (
    <div className="space-y-3" data-testid="academic-records">
      <Heading title={L(lang, 'Academic records', 'Dossiers académiques')} note={L(lang, 'Issued records are private to the individual, who decides any further sharing.', 'Les dossiers émis sont privés ; la personne décide de tout partage.')} />
      <AuthorityNote {...props} />
      <IssueForm {...props} purpose="issue" start={intent === 'issue'} />
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label={L(lang, 'Search', 'Rechercher')}><input className={input} data-testid="record-search" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
        <Field label={L(lang, 'Type', 'Type')}><select className={input} data-testid="record-kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">{L(lang, 'All types', 'Tous les types')}</option>{Object.entries(KIND).map(([k, p]) => <option key={k} value={k}>{pick(lang, p)}</option>)}</select></Field>
        <Field label={L(lang, 'Status', 'Statut')}><select className={input} value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">{L(lang, 'All statuses', 'Tous les statuts')}</option>{(['draft', 'approved', 'issued', 'claimed', 'declined', 'revoked'] as const).map((s) => <option key={s} value={s}>{pick(lang, statusOf(state, { status: s })[0])}</option>)}</select></Field>
      </div>
      {rows.map((r) => <RecordRow key={r.id} {...props} record={r} />)}
      {rows.length === 0 && <p className={muted}>{L(lang, 'No record matches.', 'Aucun dossier.')}</p>}
      {earlier.length > 0 && (
        <section className={`${card} space-y-1 text-sm`} data-testid="earlier-credentials">
          <h2 className="text-base font-semibold">{L(lang, 'Qualifications naming this institution', 'Qualifications citant cet établissement')}</h2>
          {earlier.map((c) => <p key={c.id} className="break-words border-t border-[#D9E0E3] pt-1">{c.title} <span className={muted}>· {state.people[c.ownerId]?.fullName} · {pick(lang, STANDING[qualificationStanding(state, c)][0])}{c.validity === 'expired' || c.validity === 'revoked' ? ` · ${c.validity === 'expired' ? L(lang, 'expired', 'expiré') : L(lang, 'revoked', 'révoqué')}` : ''}</span></p>)}
        </section>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- graduate onboarding */

const Graduates: React.FC<Props & { intent: AcademicIntent }> = (props) => {
  const { state, lang, actor, orgId, intent } = props;
  const { act, alert } = useAct(props);
  const access = academicAccess(state, actor, orgId);
  const cohorts = getAcademicState(state).cohorts.filter((c) => c.orgId === orgId);
  const [selected, setSelected] = useState(cohorts[0]?.id ?? '');
  const [csv, setCsv] = useState(intent === 'import' ? SAMPLE_GRADUATE_CSV : '');
  const [v, setV] = useState({ name: '', programme: '', period: '', partnershipId: '' });
  const [emails, setEmails] = useState<Record<string, string>>({});
  if (!access.member || !(access.cohorts || access.issue || access.invite)) return <Denied lang={lang} />;
  const cohort = cohorts.find((c) => c.id === selected) ?? cohorts[0];
  const rows = cohort ? getAcademicState(state).records.filter((r) => r.cohortId === cohort.id) : [];
  const progress = cohort ? cohortProgress(state, cohort.id) : null;
  const partners = partnershipsOf(state, orgId);
  const steps = [
    ['approve', access.issue, L(lang, 'Approve valid records', 'Approuver les dossiers valides')],
    ['issue', access.issue, L(lang, 'Issue approved records', 'Émettre les dossiers approuvés')],
    ['invite', access.invite, L(lang, 'Invite graduates', 'Inviter les diplômés')],
  ] as const;
  return (
    <div className="space-y-3" data-testid="academic-graduates">
      <Heading title={L(lang, 'Graduate onboarding', 'Intégration des diplômés')} note={L(lang, 'Imported records stay private. No account is created until a graduate accepts, and no recruitment agency representation is created.', 'Les dossiers importés restent privés. Aucun compte sans acceptation, aucune représentation par une agence.')} />
      {alert}
      {cohorts.length > 0 && (
        <Field label={L(lang, 'Programme', 'Programme')}>
          <select className={input} data-testid="cohort-select" value={cohort?.id} onChange={(e) => setSelected(e.target.value)}>{cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
      )}
      {cohort && progress && (
        <section className={`${card} space-y-2 text-sm`} data-testid="cohort">
          <h2 className="text-base font-semibold">{cohort.name}</h2>
          <p className={muted}>{cohort.programme} · {cohort.period} · {orgName(state, orgId)}{cohort.partnershipId ? ` · ${L(lang, 'supported by', 'avec')} ${partnerNameOf(state, orgId, partners.find((p) => p.id === cohort.partnershipId)!)}` : ''}</p>
          <p data-testid="progress">{L(lang, `${progress.total} records · ${progress.draft} draft · ${progress.approved} approved · ${progress.issued} issued · ${progress.invited} invited · ${progress.claimed} claimed · ${progress.problems} to fix`, `${progress.total} dossiers · ${progress.draft} brouillons · ${progress.approved} approuvés · ${progress.issued} émis · ${progress.invited} invités · ${progress.claimed} revendiqués · ${progress.problems} à corriger`)}</p>
          <div className={`flex flex-wrap gap-2 ${intent === 'invite' ? 'rounded ring-2 ring-[#176480] p-1' : ''}`}>
            {steps.map(([step, allowed, label]) => (
              <button key={step} type="button" className={step === 'invite' ? primary : secondary} data-testid={`step-${step}`} disabled={!allowed} onClick={() => {
                const res = cohortStep(state, actor, cohort.id, step);
                act(res, L(lang, `${res.data?.count ?? 0} record(s) updated.`, `${res.data?.count ?? 0} dossier(s) mis à jour.`));
              }}>{label}</button>
            ))}
          </div>
        </section>
      )}
      {access.cohorts && cohort && (
        <details className={card} data-testid="import" open={intent === 'import'}>
          <summary className="cursor-pointer text-sm font-semibold">{L(lang, 'Import graduate records (CSV)', 'Importer des diplômés (CSV)')}</summary>
          <div className="mt-2 space-y-2 text-sm">
            <p className={muted}>name,email,student_ref,qualification,type,awarded</p>
            <input type="file" accept=".csv,text/csv" aria-label={L(lang, 'CSV file', 'Fichier CSV')} onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(setCsv); }} />
            <textarea className={`${input} min-h-[120px] font-mono text-xs`} data-testid="csv" aria-label="CSV" value={csv} onChange={(e) => setCsv(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} data-testid="load-sample" onClick={() => setCsv(SAMPLE_GRADUATE_CSV)}>{L(lang, 'Use fictional sample', 'Utiliser l’exemple fictif')}</button>
              <button type="button" className={primary} data-testid="run-import" onClick={() => { if (act(importGraduates(state, actor, cohort.id, csv), L(lang, 'Imported as private drafts.', 'Importés comme brouillons privés.'))) setCsv(''); }}>{L(lang, 'Import', 'Importer')}</button>
            </div>
          </div>
        </details>
      )}
      {rows.map((r) => {
        const problems = r.status === 'draft' ? recordProblems(state, r) : [];
        return (
          <div key={r.id} className="space-y-1">
            <RecordRow {...props} record={r} />
            {problems.length > 0 && (
              <div className="flex flex-wrap items-end gap-2 rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs" data-testid="problem" data-problem={problems.join(' ')}>
                <strong>{problems.includes('duplicate') ? L(lang, 'Possible duplicate', 'Doublon possible') : L(lang, 'Incomplete', 'Incomplet')}</strong>
                {access.cohorts && !problems.includes('duplicate') && !r.holderEmail && (
                  <>
                    <Field label={L(lang, 'Add email', 'Ajouter l’adresse')}><input className={input} type="email" value={emails[r.id] ?? ''} onChange={(e) => setEmails({ ...emails, [r.id]: e.target.value })} /></Field>
                    <button type="button" className={secondary} data-testid="fix-email" onClick={() => act(fixDraftRecord(state, actor, r.id, { holderEmail: emails[r.id] }), L(lang, 'Updated.', 'Mis à jour.'))}>{L(lang, 'Save', 'Enregistrer')}</button>
                  </>
                )}
                {access.cohorts && <button type="button" className={secondary} data-testid="remove-draft" onClick={() => act(fixDraftRecord(state, actor, r.id, { remove: true }), L(lang, 'Removed from the batch.', 'Retiré du lot.'))}>{L(lang, 'Remove from batch', 'Retirer du lot')}</button>}
              </div>
            )}
          </div>
        );
      })}
      {access.cohorts && (
        <details className={card} data-testid="new-cohort">
          <summary className="cursor-pointer text-sm font-semibold">{L(lang, 'New onboarding programme', 'Nouveau programme')}</summary>
          <form noValidate className="mt-2 grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const res = createCohort(state, actor, { ...v, partnershipId: v.partnershipId || undefined, orgId }); if (act(res, L(lang, 'Programme created.', 'Programme créé.'))) { setSelected(res.data!.id!); setV({ name: '', programme: '', period: '', partnershipId: '' }); } }}>
            <Field label={L(lang, 'Cohort or former-student programme name', 'Nom de la promotion ou du programme')}><input className={input} name="cohortName" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
            <Field label={L(lang, 'Qualification programme', 'Formation')}><input className={input} name="programme" value={v.programme} onChange={(e) => setV({ ...v, programme: e.target.value })} /></Field>
            <Field label={L(lang, 'Academic period', 'Période académique')}><input className={input} name="period" value={v.period} onChange={(e) => setV({ ...v, period: e.target.value })} /></Field>
            <Field label={L(lang, 'Supporting partnership (optional)', 'Partenariat associé (facultatif)')}>
              <select className={input} value={v.partnershipId} onChange={(e) => setV({ ...v, partnershipId: e.target.value })}><option value="">—</option>{partners.map((p) => <option key={p.id} value={p.id}>{partnerNameOf(state, orgId, p)}</option>)}</select>
            </Field>
            <button type="submit" className={`${primary} sm:w-fit`} data-testid="create-cohort">{L(lang, 'Create programme', 'Créer le programme')}</button>
          </form>
        </details>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- partnerships */

const PARTNER_KIND = { agency_introduction: ['Recruitment agency introduction', 'Présentation par une agence'], direct: ['Direct coVouched engagement', 'Partenariat direct coVouched'], professional_body: ['Professional body or network', 'Ordre ou réseau professionnel'] } as const;

const Partnerships: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId } = props;
  const { act, alert } = useAct(props);
  const access = academicAccess(state, actor, orgId);
  const [v, setV] = useState({ partnerName: '', purpose: '', kind: 'professional_body' as keyof typeof PARTNER_KIND });
  if (!access.member) return <Denied lang={lang} />;
  const cohorts = getAcademicState(state).cohorts;
  const statusText = { active: ['Active', 'Actif'], pending: ['Proposed', 'Proposé'], suspended: ['Suspended', 'Suspendu'] } as const;
  return (
    <div className="space-y-3" data-testid="academic-partnerships">
      <Heading title={L(lang, 'Partnerships', 'Partenariats')} note={L(lang, 'A partner gets no access to graduate records, academic records or verification. The institution keeps its own academic authority.', 'Un partenaire n’accède ni aux diplômés, ni aux dossiers, ni à la vérification. L’établissement garde son autorité académique.')} />
      {partnershipsOf(state, orgId).map((p) => {
        const linked = cohorts.filter((c) => c.partnershipId === p.id);
        return (
          <article key={p.id} className={`${card} space-y-1 text-sm`} data-testid="partnership" data-kind={p.kind}>
            <div className="flex flex-wrap items-start justify-between gap-2"><p className="font-semibold">{partnerNameOf(state, orgId, p)}</p><Badge tone={p.status === 'active' ? 'good' : 'warn'}>{pick(lang, [...statusText[p.status]])}</Badge></div>
            <p className={muted}>{p.kind ? pick(lang, [...PARTNER_KIND[p.kind]]) : ''} · {L(lang, 'since', 'depuis')} {p.createdAt}</p>
            <p>{lang === 'fr' ? p.scopeFr : p.scopeEn}</p>
            <p className={muted}>{L(lang, 'Onboarding programmes', 'Programmes associés')}: {linked.length ? linked.map((c) => c.name).join(', ') : '—'}</p>
          </article>
        );
      })}
      <p className={muted}>{L(lang, 'A graduate who chooses to work with a recruitment agency accepts representation separately, from their own account.', 'Un diplômé qui choisit une agence accepte la représentation séparément, depuis son compte.')}</p>
      {access.partnerships && (
        <form noValidate className={`${card} grid gap-2 sm:grid-cols-2`} data-testid="new-partnership" onSubmit={(e) => { e.preventDefault(); if (act(addPartnership(state, actor, { orgId, ...v }), L(lang, 'Partnership recorded.', 'Partenariat enregistré.'))) setV({ ...v, partnerName: '', purpose: '' }); }}>
          <Field label={L(lang, 'Partner', 'Partenaire')}><input className={input} name="partnerName" value={v.partnerName} onChange={(e) => setV({ ...v, partnerName: e.target.value })} /></Field>
          <Field label={L(lang, 'How it arose', 'Origine')}><select className={input} value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value as typeof v.kind })}>{Object.entries(PARTNER_KIND).map(([k, p]) => <option key={k} value={k}>{pick(lang, [...p])}</option>)}</select></Field>
          <Field label={L(lang, 'Purpose', 'Objet')}><input className={input} name="purpose" value={v.purpose} onChange={(e) => setV({ ...v, purpose: e.target.value })} /></Field>
          <button type="submit" className={`${primary} sm:w-fit sm:self-end`} data-testid="add-partnership">{L(lang, 'Record partnership', 'Enregistrer')}</button>
          {alert}
        </form>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- enquiries */

const Enquiries: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId } = props;
  const { act, alert } = useAct(props);
  const [replies, setReplies] = useState<Record<string, string>>({});
  if (!academicAccess(state, actor, orgId).member) return <Denied lang={lang} />;
  const list = listEnquiries(state, actor, orgId);
  const about = (e: (typeof list)[number]) =>
    state.credentials.find((c) => c.id === getInstitutionalState(state).credentialRequests.find((r) => r.id === e.requestId)?.credentialId)?.title
    ?? getAcademicState(state).records.find((r) => r.id === e.recordId)?.title
    ?? getAcademicState(state).cohorts.find((c) => c.id === e.cohortId)?.name ?? '';
  return (
    <div className="space-y-3" data-testid="academic-enquiries">
      <Heading title={L(lang, 'Enquiries', 'Demandes')} note={L(lang, 'You see only the topics your permissions cover.', 'Seuls les sujets couverts par vos permissions sont visibles.')} />
      {alert}
      {list.length === 0 && <p className={muted}>{L(lang, 'No enquiry.', 'Aucune demande.')}</p>}
      {list.map((e) => (
        <article key={e.id} className={`${card} space-y-2 text-sm`} data-testid="enquiry" data-topic={e.topic}>
          <div className="flex flex-wrap items-start justify-between gap-2"><p className="font-semibold">{pick(lang, TOPIC[e.topic])} · {e.counterparty}</p><Badge tone={e.status === 'open' ? 'warn' : 'plain'}>{e.status === 'open' ? L(lang, 'To answer', 'À traiter') : L(lang, 'Answered', 'Répondu')}</Badge></div>
          <p className={muted}>{about(e)}</p>
          {e.messages.map((m, i) => <p key={i} className="break-words border-t border-[#D9E0E3] pt-1"><strong>{m.authorName}</strong> · {m.at}: {m.text}</p>)}
          <Field label={L(lang, 'Reply', 'Réponse')}><input className={input} data-testid="reply-text" value={replies[e.id] ?? ''} onChange={(ev) => setReplies({ ...replies, [e.id]: ev.target.value })} /></Field>
          <button type="button" className={secondary} data-testid="send-reply" disabled={!replies[e.id]?.trim()} onClick={() => { if (act(replyEnquiry(state, actor, e.id, replies[e.id]), L(lang, 'Reply sent.', 'Réponse envoyée.'))) setReplies({ ...replies, [e.id]: '' }); }}>{L(lang, 'Send reply', 'Envoyer')}</button>
        </article>
      ))}
    </div>
  );
};

export const AcademicWorkspace: React.FC<Props & { page: Exclude<AcademicPage, 'overview'>; intent: AcademicIntent }> = ({ page, ...props }) => {
  if (page === 'verification') return <Verification {...props} />;
  if (page === 'records') return <Records {...props} />;
  if (page === 'graduates') return <Graduates {...props} />;
  if (page === 'partnerships') return <Partnerships {...props} />;
  return <Enquiries {...props} />;
};
