/** The employer's own pages. Talent tools, assignments and evaluation are the shared hub screens. */
import React, { useState } from 'react';
import {
  EMPLOYER_EXAMPLE_TITLE, confirmationKind, employerAccess, findAssignment, firmCan, getActiveRubric, getBidderState, getOutcome, getOrganisationSettings,
  issueOrgRecordOffer, listBidderAssignments, listDrafts, listNominations, listOrgConfirmations, listSaved, listVerificationRequests, loadEmployerExample,
  nominateRepresentative, orgRespondToSharedRecord, recordOutcome, revokeRepresentative, shortlistCandidate, submitOrgClaim, teamPlan,
  type BidderAssignment, type DemoState, type Language, type PersonaId, type RecruitmentOutcome,
} from '../../domain';
import { createTranslator } from '../../i18n/dictionary';
import { OrganisationDirectoryView } from '../OrganisationDirectoryView';
import { OrganisationWorkspaceView } from '../OrganisationWorkspaceView';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';
import type { AssignmentTab } from '../bidder/AssignmentView';

const STATUS: Record<string, [string, string]> = {
  confirmed: ['confirmed', 'confirmée'], declined: ['declined', 'refusée'], clarification_requested: ['clarification requested', 'précisions demandées'],
  revoked: ['revoked', 'retirée'], expired: ['expired', 'expirée'], active: ['active', 'active'], suspended: ['suspended', 'suspendue'],
};
const status = (lang: Language, value: string) => (STATUS[value] ? L(lang, ...STATUS[value]) : value.replace(/_/g, ' '));

const personName = (state: DemoState, id: PersonaId) => (id === 'visitor' ? '' : state.people[id]?.fullName) ?? getBidderState(state).drafts.find((d) => d.id === id)?.fullName ?? id;

export const confirmationLabel = (lang: Language, kind: ReturnType<typeof confirmationKind>) =>
  ({
    official: L(lang, 'Official organisation confirmation', 'Confirmation officielle de l’organisation'),
    professional: L(lang, 'Professional confirmation (personal capacity)', 'Confirmation professionnelle (à titre personnel)'),
    personal: L(lang, 'Personal confirmation (personal capacity)', 'Confirmation personnelle (à titre personnel)'),
  })[kind];

/** What this person's standing is, in words. Permission and authority are different things. */
const AuthorityNote: React.FC<ScreenProps> = ({ state, lang, actor, orgId }) => {
  const a = employerAccess(state, actor, orgId);
  return (
    <p className={`${card} text-xs`} data-testid="authority-status">
      {a.respond
        ? L(lang, 'You are an authorised representative (simulated check). Your answers are recorded as official organisation confirmations.', 'Vous êtes un représentant autorisé (contrôle simulé). Vos réponses sont enregistrées comme confirmations officielles de l’organisation.')
        : a.representative
          ? L(lang, 'You are recorded as a representative, but your workspace access does not include answering verification requests.', 'Vous êtes enregistré comme représentant, mais vos accès ne comprennent pas la réponse aux demandes de vérification.')
          : L(lang, 'Organisation authority not established for you: you cannot give an official confirmation or issue records. A permission alone does not create that authority.', 'Aucune autorité établie pour vous : vous ne pouvez ni confirmer officiellement ni émettre de dossiers. Une autorisation d’accès ne crée pas cette autorité.')}
    </p>
  );
};

type View = 'pending' | 'clarification_requested' | 'confirmed' | 'declined' | 'history' | 'issue';

export const VerificationRequests: React.FC<ScreenProps> = (props) => {
  const { state, lang, actor, orgId, update, notify } = props;
  const [view, setView] = useState<View>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { run, alert } = useRun(lang, update, notify);
  const t = createTranslator(lang);
  const [error, setError] = useState('');
  const access = employerAccess(state, actor, orgId);
  const items = listVerificationRequests(state, actor, orgId);
  const inView = (v: View) => items.filter((i) => (v === 'pending' ? i.decisionState === 'pending' || i.decisionState === 'needs_new_decision' : i.decisionState === v));
  if (!access.view) {
    return (
      <div className="space-y-3">
        <Heading title={L(lang, 'Verification requests', 'Demandes de vérification')} />
        <p role="status" data-testid="verification-denied" className={`${card} ${muted}`}>{L(lang, 'Your access does not include verification requests.', 'Vos accès ne comprennent pas les demandes de vérification.')}</p>
      </div>
    );
  }
  const decide = (recordId: string, decision: 'confirmed' | 'declined' | 'clarification_requested') => {
    if (actor === 'visitor') return;
    const item = items.find((i) => i.record.id === recordId)!;
    const res = orgRespondToSharedRecord(state, orgId, actor, recordId, decision, notes[recordId], item.decisionState !== 'pending');
    if (res.errorKey) return setError(res.errorKey);
    setError('');
    update(res.nextState);
    notify(L(lang, 'Answer recorded. The individual can see it.', 'Réponse enregistrée. La personne peut la consulter.'));
  };
  const views: [View, string][] = [
    ['pending', L(lang, 'Pending', 'En attente')], ['clarification_requested', L(lang, 'Clarification', 'Précisions')], ['confirmed', L(lang, 'Confirmed', 'Confirmées')],
    ['declined', L(lang, 'Declined', 'Refusées')], ['history', L(lang, 'History', 'Historique')],
    ...(access.issue ? ([['issue', L(lang, 'Issue records', 'Émettre des dossiers')]] as [View, string][]) : []),
  ];
  const history = listOrgConfirmations(state, actor, orgId);
  return (
    <div className="space-y-3" data-testid="verification-requests">
      <Heading title={L(lang, 'Verification requests', 'Demandes de vérification')} note={L(lang, 'Employment and work records people asked your organisation to confirm. Answering is free.', 'Expériences que des personnes demandent à votre organisation de confirmer. Répondre est gratuit.')} />
      <AuthorityNote {...props} />
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {views.map(([id, label]) => (
          <button key={id} type="button" data-testid={`vr-${id}`} aria-pressed={view === id} className={`${view === id ? primary : secondary} whitespace-nowrap`} onClick={() => setView(id)}>
            {label}{id !== 'history' && id !== 'issue' ? ` (${inView(id).length})` : ''}
          </button>
        ))}
      </div>
      {alert}
      {error && <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">{t(error)}</p>}
      {view === 'issue' && access.issue ? (
        <OrganisationWorkspaceView
          state={state} lang={lang} t={t} activeTab="offers" onChangeTab={() => {}} lockedOrgId={orgId}
          onRespondVerification={() => null}
          onIssueOrgOffer={(params) => {
            if (actor === 'visitor') return 'error.orgUnauthorized';
            const res = issueOrgRecordOffer(state, { ...params, issuedByPersonId: actor });
            if (res.errorKey) return res.errorKey;
            update(res.nextState);
            return null;
          }}
          onSubmitOrgClaim={() => {}}
        />
      ) : view === 'history' ? (
        <ul className="space-y-2">
          {history.length === 0 && <li className={`${card} ${muted}`}>{L(lang, 'No answer recorded yet.', 'Aucune réponse enregistrée.')}</li>}
          {history.map((a) => (
            <li key={a.id} className={`${card} text-xs`} data-testid="history-row">
              <strong>{a.issuerName}</strong> · {status(lang, a.status)} · {a.issuedAt}
              <p className={muted}>{confirmationLabel(lang, confirmationKind(a))} · {a.scopeSummary}</p>
              {a.authorityLostAt && <Badge tone="warn">{L(lang, 'Issuer’s authority has since ended', 'L’autorité de l’émetteur a pris fin depuis')}</Badge>}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-2">
          {inView(view).length === 0 && <li className={`${card} ${muted}`}>{L(lang, 'Nothing here.', 'Rien ici.')}</li>}
          {inView(view).map((i) => (
            <li key={i.record.id} className={`${card} space-y-2 text-xs`} data-testid="verification-item" data-record={i.record.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{i.ownerName} · {i.activeVersion.roleTitle}</p>
                <Badge>{i.activeVersion.isOngoing ? L(lang, 'Current employee', 'Employé en poste') : L(lang, 'Former employee', 'Ancien employé')}</Badge>
              </div>
              <p className={muted}>{i.activeVersion.organisationName} · {i.activeVersion.startDate} – {i.activeVersion.isOngoing ? L(lang, 'present', 'en cours') : i.activeVersion.endDate} · {L(lang, 'You see only this record, not the rest of the Work Passport.', 'Vous ne voyez que cette expérience, pas le reste du Passeport.')}</p>
              {i.latestOrgAttestation && <p>{L(lang, 'Last answer', 'Dernière réponse')}: {status(lang, i.latestOrgAttestation.status)} · {i.latestOrgAttestation.comment ?? ''}</p>}
              {access.respond && !i.isAlreadyProcessed && (
                <>
                  <Field label={L(lang, 'Comment (optional)', 'Commentaire (facultatif)')}><input className={input} value={notes[i.record.id] ?? ''} onChange={(e) => setNotes({ ...notes, [i.record.id]: e.target.value })} /></Field>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={primary} data-testid="vr-confirm" onClick={() => decide(i.record.id, 'confirmed')}>{L(lang, 'Confirm officially', 'Confirmer officiellement')}</button>
                    <button type="button" className={secondary} data-testid="vr-decline" onClick={() => decide(i.record.id, 'declined')}>{L(lang, 'Decline', 'Refuser')}</button>
                    <button type="button" className={secondary} data-testid="vr-clarify" onClick={() => decide(i.record.id, 'clarification_requested')}>{L(lang, 'Request clarification', 'Demander des précisions')}</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** Representatives and the public directory, under Organisation. */
export const EmployerOrganisation: React.FC<ScreenProps> = (props) => {
  const { state, lang, actor, orgId, update, notify } = props;
  const { run, alert } = useRun(lang, update, notify);
  const [personId, setPersonId] = useState('');
  const [directory, setDirectory] = useState(false);
  const t = createTranslator(lang);
  const org = state.organisations.find((o) => o.id === orgId)!;
  const settings = getOrganisationSettings(state, actor, orgId);
  const admin = Boolean(settings?.admin);
  const nominations = listNominations(state, orgId);
  const candidates = (settings?.members ?? []).filter((m) => m.authorityStatus === 'active' && m.personId !== actor && !org.representatives.some((r) => r.personId === m.personId && r.authorityStatus === 'active'));
  return (
    <div className="mt-3 space-y-3">
      <section className={`${card} space-y-2 text-xs`} data-testid="representatives">
        <h2 className="text-base font-semibold">{L(lang, 'Authorised representatives', 'Représentants autorisés')}</h2>
        <p className={muted}>{L(lang, 'Claim status', 'Statut de la revendication')}: {t(`org.claimStatus.${org.claimStatus}`)}. {L(lang, 'An approved claim does not by itself make anyone a representative.', 'Une revendication approuvée ne fait de personne un représentant.')}</p>
        <AuthorityNote {...props} />
        <ul className="divide-y divide-[#D9E0E3]">
          {org.representatives.length === 0 && <li className={muted}>{L(lang, 'No representative yet.', 'Aucun représentant.')}</li>}
          {org.representatives.map((r) => (
            <li key={r.personId} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="representative" data-person={r.personId}>
              <span>{r.personName} · {r.roleTitle} · {[r.canVerifyRecords && L(lang, 'verify', 'vérifier'), r.canIssueOffers && L(lang, 'issue', 'émettre')].filter(Boolean).join(', ')}</span>
              <span className="flex items-center gap-2">
                <Badge tone={r.authorityStatus === 'active' ? 'good' : 'warn'}>{status(lang, r.authorityStatus)}</Badge>
                {admin && r.personId !== actor && r.authorityStatus === 'active' && (
                  <button type="button" className={secondary} data-testid="revoke-rep" onClick={() => run(revokeRepresentative(state, actor, orgId, r.personId), L(lang, 'Authority removed.', 'Autorité retirée.'))}>{L(lang, 'Remove authority', 'Retirer l’autorité')}</button>
                )}
              </span>
            </li>
          ))}
        </ul>
        {nominations.map((n) => (
          <p key={n.id} data-testid="nomination">{personName(state, n.personId)} · {n.status === 'pending' ? L(lang, 'awaiting coVouched authority check (simulated; use Prototype controls)', 'en attente du contrôle d’autorité coVouched (simulé ; voir les contrôles du prototype)') : n.status === 'approved' ? L(lang, 'approved', 'approuvée') : L(lang, 'declined', 'refusée')}</p>
        ))}
        {alert}
        {admin && (
          <div className="flex flex-wrap items-end gap-2">
            <Field label={L(lang, 'Nominate a member as representative', 'Proposer un membre comme représentant')}>
              <select name="nominee" className={input} value={personId} onChange={(e) => setPersonId(e.target.value)}>
                <option value="">{L(lang, 'Choose a member', 'Choisir un membre')}</option>
                {candidates.map((m) => <option key={m.id} value={m.personId}>{personName(state, m.personId)}</option>)}
              </select>
            </Field>
            <button type="button" className={secondary} data-testid="nominate" disabled={!personId} onClick={() => run(nominateRepresentative(state, actor, orgId, { personId: personId as Exclude<PersonaId, 'visitor'>, canVerifyRecords: true, canIssueOffers: false }), L(lang, 'Nomination sent for checking.', 'Proposition envoyée pour contrôle.'))}>
              {L(lang, 'Request authority to verify', 'Demander l’autorité de vérification')}
            </button>
          </div>
        )}
      </section>
      <button type="button" className={secondary} data-testid="open-directory" aria-expanded={directory} onClick={() => setDirectory(!directory)}>{L(lang, 'Organisation directory: find or claim', 'Annuaire : trouver ou revendiquer')}</button>
      {directory && (
        <OrganisationDirectoryView state={state} lang={lang} t={t} onSubmitOrgClaim={(id, note) => {
          if (actor === 'visitor') return;
          update(submitOrgClaim(state, id, actor, note));
          notify(t('org.claimSubmittedNotice'));
        }} />
      )}
    </div>
  );
};

export const EmployerOverview: React.FC<ScreenProps & { tools: React.ReactNode; onPage: (p: 'verification' | 'assignments') => void; openAssignment: (o: { id: string; tab: AssignmentTab }) => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, onPage, openAssignment, tools } = props;
  const { run, alert } = useRun(lang, update, notify);
  const access = employerAccess(state, actor, orgId);
  const requests = listVerificationRequests(state, actor, orgId);
  const pending = requests.filter((r) => r.decisionState === 'pending' || r.decisionState === 'needs_new_decision' || r.decisionState === 'clarification_requested').length;
  const assignments = listBidderAssignments(state, actor, orgId);
  const active = assignments.filter((a) => a.stage === 'preparing');
  const applicants = new Set(active.flatMap((a) => teamPlan(state, actor, a.id).flatMap((r) => r.candidates.map((c) => c.personId)))).size;
  const recent = listOrgConfirmations(state, actor, orgId).slice(0, 3);
  const name = (a: BidderAssignment) => { const r = findAssignment(state, a.id)!; return lang === 'fr' ? r.titleFr : r.titleEn; };
  const loaded = assignments.some((a) => findAssignment(state, a.id)?.titleEn === EMPLOYER_EXAMPLE_TITLE);
  const figures: [string, string, number | string, (() => void) | undefined][] = [
    ['pending', L(lang, 'Pending verification requests', 'Demandes en attente'), access.view ? pending : '—', () => onPage('verification')],
    ['confirmed', L(lang, 'Confirmed records', 'Dossiers confirmés'), access.view ? requests.filter((r) => r.decisionState === 'confirmed').length : '—', () => onPage('verification')],
    ['active', L(lang, 'Active recruitment assignments', 'Recrutements en cours'), active.length, () => onPage('assignments')],
    ['applicants', L(lang, 'Applicants under consideration', 'Candidatures à l’étude'), applicants, () => onPage('assignments')],
  ];
  // A representative without a membership has verification only.
  const shown = access.member ? figures : figures.slice(0, 2);
  return (
    <div className="space-y-4" data-testid="employer-overview">
      <Heading title={L(lang, 'Overview', 'Vue d’ensemble')} note={`${state.organisations.find((o) => o.id === orgId)?.name} · ${L(lang, 'synthetic data only', 'données synthétiques uniquement')}`} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {shown.map(([id, label, value, go]) => (
          <button key={id} type="button" className={`${card} text-left hover:bg-[#EEF6FA]`} onClick={go} data-testid={`figure-${id}`}>
            <span className={`${muted} block`}>{label}</span>
            <span className="text-2xl font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      <section className={`${card} space-y-2 text-sm`} data-testid="attention">
        <h2 className="text-base font-semibold">{L(lang, 'Awaiting your attention', 'À traiter')}</h2>
        {access.view && pending > 0
          ? <p className="flex flex-wrap items-center justify-between gap-2">{L(lang, `${pending} employment verification request(s)`, `${pending} demande(s) de vérification`)}<button type="button" className={primary} onClick={() => onPage('verification')}>{L(lang, 'Review requests', 'Examiner')}</button></p>
          : <p className={muted}>{L(lang, 'Nothing is waiting for you.', 'Rien en attente.')}</p>}
      </section>
      {access.member && tools}
      {access.member && <section className={`${card} space-y-2 text-sm`} data-testid="continue-recruitment">
        <h2 className="text-base font-semibold">{L(lang, 'Continue recruitment', 'Poursuivre le recrutement')}</h2>
        {active.length === 0 && <p className={muted}>{L(lang, 'No assignment in progress.', 'Aucun recrutement en cours.')}</p>}
        {active.slice(-4).map((a) => {
          const plan = teamPlan(state, actor, a.id);
          const n = plan.reduce((s, r) => s + r.candidates.length, 0);
          return (
            <p key={a.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{name(a)} <span className={muted}>· {L(lang, `${n} applicant(s)`, `${n} candidature(s)`)}</span></span>
              <button type="button" className={secondary} onClick={() => openAssignment({ id: a.id, tab: !getActiveRubric(findAssignment(state, a.id)!) || !plan.length ? 'requirements' : 'applicants' })}>{L(lang, 'Continue', 'Continuer')}</button>
            </p>
          );
        })}
      </section>}
      {recent.length > 0 && (
        <section className={`${card} space-y-1 text-xs`}>
          <h2 className="text-base font-semibold">{L(lang, 'Recent verification activity', 'Activité de vérification récente')}</h2>
          {recent.map((a) => <p key={a.id}>{a.issuedAt} · {a.issuerName} · {status(lang, a.status)}</p>)}
        </section>
      )}
      {!loaded && firmCan(state, actor, orgId, 'assignments.manage') && (
        <section className={`${card} space-y-2`}>
          <p className={muted}>{L(lang, 'Walkthrough aid: under your name, adds a completed and an open recruitment with synthetic applicants.', 'Aide à la démonstration : ajoute à votre nom un recrutement terminé et un recrutement ouvert avec des candidatures fictives.')}</p>
          {alert}
          <button type="button" className={secondary} data-testid="load-employer-example" onClick={() => run(loadEmployerExample(state, actor, orgId), L(lang, 'Synthetic example added.', 'Exemple fictif ajouté.'))}>{L(lang, 'Load the synthetic example', 'Charger l’exemple fictif')}</button>
        </section>
      )}
    </div>
  );
};

/** Associates applicants with the vacancy: imported CV drafts and Work Passports saved or shared. */
export const Applicants: React.FC<ScreenProps & { meta: BidderAssignment; onImport: () => void; onFind: () => void }> = ({ state, lang, actor, orgId, meta, update, notify, onImport, onFind }) => {
  const { run, alert } = useRun(lang, update, notify);
  const [chosen, setChosen] = useState('');
  const rubric = getActiveRubric(findAssignment(state, meta.id)!);
  const roles = rubric?.status === 'approved' ? rubric.roles : [];
  const taken = new Set(teamPlan(state, actor, meta.id).flatMap((r) => r.candidates.map((c) => c.personId)));
  const drafts = listDrafts(state, actor, orgId).filter((d) => d.status !== 'declined' && !taken.has(d.id));
  const options = [
    ...drafts.map((d) => ({ id: d.id, label: `${d.fullName} · ${L(lang, 'private CV record, unverified', 'dossier privé issu d’un CV, non vérifié')} · ${d.email}` })),
    ...listSaved(state, actor, orgId).filter((s) => !taken.has(s.personId) && !drafts.some((d) => d.id === s.personId)).map((s) => ({ id: s.personId, label: `${personName(state, s.personId)} · ${L(lang, 'Work Passport', 'Passeport de travail')}` })),
  ];
  if (meta.stage !== 'preparing' || !roles.length) return null;
  return (
    <section className={`${card} space-y-2`} data-testid="add-applicants">
      <h2 className="text-base font-semibold">{L(lang, 'Add applicants', 'Ajouter des candidatures')}</h2>
      <p className={muted}>{L(lang, 'Applicants do not need an account. Your assessment stays private to your organisation and this vacancy; it does not give you the person’s Work Passport.', 'Aucun compte n’est nécessaire. Votre évaluation reste privée à votre organisation et à ce poste ; elle ne vous donne pas le Passeport de la personne.')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} data-testid="import-cvs" onClick={onImport}>{L(lang, 'Import applicant CVs', 'Importer des CV')}</button>
        <button type="button" className={secondary} data-testid="find-candidates" onClick={onFind}>{L(lang, 'Find matching Work Passports', 'Trouver des Passeports')}</button>
      </div>
      {options.length > 0 && (
        <div className="flex flex-wrap items-end gap-2">
          <Field label={L(lang, 'Imported or saved person', 'Personne importée ou enregistrée')}>
            <select name="applicant" className={input} value={chosen} onChange={(e) => setChosen(e.target.value)}>
              <option value="">{L(lang, 'Choose a person', 'Choisir une personne')}</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </Field>
          <button type="button" className={primary} data-testid="add-applicant" disabled={!chosen} onClick={() => { if (run(shortlistCandidate(state, actor, meta.id, roles[0].id, chosen as Exclude<PersonaId, 'visitor'>), L(lang, 'Applicant added.', 'Candidature ajoutée.'))) setChosen(''); }}>
            {L(lang, 'Add to this vacancy', 'Ajouter à ce poste')}
          </button>
        </div>
      )}
      {alert}
    </section>
  );
};

const RESULTS: Record<RecruitmentOutcome['result'], [string, string]> = {
  selected: ['Applicant selected', 'Candidature retenue'],
  no_appointment: ['No appointment', 'Aucun recrutement'],
  cancelled: ['Recruitment cancelled', 'Recrutement annulé'],
};

export const Outcome: React.FC<ScreenProps & { meta: BidderAssignment }> = ({ state, lang, actor, orgId, meta, update, notify }) => {
  const { run, alert } = useRun(lang, update, notify);
  const [result, setResult] = useState<RecruitmentOutcome['result']>('selected');
  const [personId, setPersonId] = useState('');
  const [note, setNote] = useState('');
  const outcome = getOutcome(state, actor, meta.id);
  const applicants = teamPlan(state, actor, meta.id).flatMap((r) => r.candidates);
  return (
    <section className={`${card} space-y-2 text-xs`} data-testid="outcome">
      <h2 className="text-base font-semibold">{L(lang, 'Recruitment outcome', 'Résultat du recrutement')}</h2>
      {outcome ? (
        <p data-testid="outcome-recorded">
          {L(lang, ...RESULTS[outcome.result])}{outcome.personId && `: ${applicants.find((a) => a.personId === outcome.personId)?.name ?? personName(state, outcome.personId)}`} · {outcome.at} · {outcome.note} · {L(lang, 'recorded by', 'consigné par')} {personName(state, outcome.byPersonId)}
        </p>
      ) : meta.stage !== 'preparing' || !firmCan(state, actor, orgId, 'decision.record') ? (
        <p role="status" className={muted}>{meta.stage !== 'preparing' ? L(lang, 'This assignment was closed without a recorded outcome.', 'Cette mission a été close sans résultat consigné.') : L(lang, 'Your access does not include recording decisions.', 'Vos accès ne comprennent pas la consignation des décisions.')}</p>
      ) : (
        <>
          <p className={muted}>{L(lang, 'Your organisation’s own decision. Nothing is sent and no Work Passport changes. Recording it closes the assignment.', 'La décision de votre organisation. Rien n’est envoyé et aucun Passeport ne change. La mission est ensuite close.')}</p>
          <Field label={L(lang, 'Outcome', 'Résultat')}>
            <select name="result" className={input} value={result} onChange={(e) => setResult(e.target.value as RecruitmentOutcome['result'])}>
              {(Object.keys(RESULTS) as RecruitmentOutcome['result'][]).map((k) => <option key={k} value={k}>{L(lang, ...RESULTS[k])}</option>)}
            </select>
          </Field>
          {result === 'selected' && (
            <Field label={L(lang, 'Selected applicant', 'Personne retenue')}>
              <select name="selected" className={input} value={personId} onChange={(e) => setPersonId(e.target.value)}>
                <option value="">{L(lang, 'Choose an applicant', 'Choisir une candidature')}</option>
                {applicants.map((a) => <option key={a.personId} value={a.personId}>{a.name}</option>)}
              </select>
            </Field>
          )}
          <Field label={L(lang, 'Reason (required)', 'Motif (obligatoire)')}><input name="outcomeNote" className={input} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          {alert}
          <button type="button" className={primary} data-testid="record-outcome" onClick={() => run(recordOutcome(state, actor, meta.id, { result, personId: (personId || undefined) as Exclude<PersonaId, 'visitor'> | undefined, note }), L(lang, 'Outcome recorded.', 'Résultat consigné.'))}>
            {L(lang, 'Record outcome', 'Consigner le résultat')}
          </button>
        </>
      )}
    </section>
  );
};
