/** The bidder workspace's own pages. Organisation, settings and billing stay the shared screens. */
import React, { useState } from 'react';
import {
  addOpportunity,
  agencyCan,
  isRecruitmentAgency,
  isEmployer,
  listAgencyOpportunities,
  listBatches,
  listRepresentations,
  loadRecruitmentExample,
  createIndependentAssignment,
  createLinkedAssignment,
  loadConsultingExample,
  EXAMPLE_TITLE,
  firmCan,
  findAssignment,
  getActiveRubric,
  getBidderExercisesForViewer,
  getBidderState,
  getEvaluationState,
  listBidderAssignments,
  listDrafts,
  listEngagements,
  listGeneralEnquiries,
  listOpportunities,
  listReports,
  listSaved,
  openBuyerAssignments,
  submissionWindow,
  progressOpportunity,
  teamCounts,
  teamPlan,
  type BidderAssignment,
} from '../../domain';
import { OrganisationPicker } from '../../components/OrganisationPicker';
import { BidderWorkspaceView } from '../BidderWorkspaceView';
import { AssignmentView, EngagementPanel, STAGE_TEXT, type AssignmentTab } from './AssignmentView';
import { Discovery } from './Discovery';
import { TalentDatabase } from '../recruitment/TalentDatabase';
import { Clients } from '../recruitment/Clients';
import { SavedPassports } from './SavedPassports';
import { WorkPassportTools } from './Tools';
import { EmployerOverview, VerificationRequests } from '../employer/Employer';
import { OpportunityActivity, PublisherOpportunities } from '../opportunities/PublisherOpportunities';
import { Badge, Field, Heading, L, card, input, muted, primary, responseLabel, secondary, useRun, windowLabel, type ScreenProps } from './ui';

export type BidderPage = 'overview' | 'verification' | 'talent' | 'opportunities' | 'assignments' | 'discover' | 'saved' | 'enquiries' | 'clients';

type Open = { id: string; tab: AssignmentTab } | null;
type HubProps = ScreenProps & { page: BidderPage; onPage: (p: BidderPage) => void; visit: number; onLegacy?: () => void; onEarlier?: (tab: 'evaluations' | 'reports' | 'bidprep') => void };

const title = (state: ScreenProps['state'], lang: ScreenProps['lang'], id: string) => {
  const a = findAssignment(state, id);
  return a ? (lang === 'fr' ? a.titleFr : a.titleEn) : id;
};

/** Existing bid exercises that have no team preparation yet. They count as bids in progress too. */
const unprepared = ({ state, actor, orgId }: ScreenProps) => {
  const taken = new Set(getBidderState(state).assignments.filter((a) => a.orgId === orgId).map((a) => a.exerciseId));
  return getBidderExercisesForViewer(state, actor).filter((e) => e.bidderOrgId === orgId && !taken.has(e.id));
};

type OverviewProps = HubProps & { openAssignment: (o: Open) => void; onUploadCvs: () => void; onNewAssignment: () => void; extra?: React.ReactNode; onBulk: () => void };

const Overview: React.FC<OverviewProps> = (props) => {
  const { state, lang, actor, orgId, onPage, openAssignment, update, notify } = props;
  const { run, alert } = useRun(lang, update, notify);
  const assignments = listBidderAssignments(state, actor, orgId);
  const hasExample = assignments.some((a) => findAssignment(state, a.id)?.titleEn === EXAMPLE_TITLE);
  const exercises = unprepared(props);
  const active = assignments.filter((a) => a.stage === 'preparing');
  const activeExercises = exercises.filter((e) => e.status !== 'submitted');
  const plans = active.map((a) => ({ a, plan: teamPlan(state, actor, a.id) }));
  const counts = plans.map((p) => teamCounts(p.plan));
  const sum = (key: keyof ReturnType<typeof teamCounts>) => counts.reduce((n, c) => n + c[key], 0);
  const opportunities = listOpportunities(state, actor, orgId).filter((o) => o.status === 'open').length + openBuyerAssignments(state, actor, orgId).length;
  const deadlines = [
    ...active.filter((a) => a.deadline).map((a) => ({ key: a.id, name: title(state, lang, a.id), date: a.deadline })),
    ...activeExercises.map((e) => ({ key: e.id, name: lang === 'fr' ? e.titleFr : e.titleEn, date: findAssignment(state, e.assignmentId)?.submissionsDeadline ?? '' })),
  ].filter((d) => d.date >= state.currentReferenceDate).sort((a, b) => a.date.localeCompare(b.date));
  const agency = isRecruitmentAgency(state, orgId);
  const representations = agency ? listRepresentations(state, actor, orgId) : [];
  const awaitingReplies = listEngagements(state, actor, orgId).filter((e) => e.status === 'awaiting').length;
  const agencyFigures: [string, string, number, () => void][] = [
    ['represented', L(lang, 'Represented talent', 'Talents représentés'), representations.filter((r) => r.status === 'active').length, () => onPage('talent')],
    ['requests', L(lang, 'Pending representation requests', 'Demandes de représentation en attente'), representations.filter((r) => r.status === 'pending').length, () => onPage('talent')],
    ['claims', L(lang, 'Imported candidates awaiting claim', 'Candidats importés à revendiquer'), listDrafts(state, actor, orgId).filter((d) => d.status === 'claim_sent').length, () => onPage('talent')],
    ['active', L(lang, 'Active recruitment assignments', 'Missions de recrutement actives'), active.length, () => onPage('assignments')],
    ['responses', L(lang, 'Candidate responses awaited', 'Réponses de candidats attendues'), awaitingReplies + (agency ? listAgencyOpportunities(state, actor, orgId).filter((o) => o.status === 'awaiting').length : 0), () => onPage('enquiries')],
  ];
  const figures: [string, string, number, () => void][] = agency ? agencyFigures : [
    ['active', L(lang, 'Active assignments and bids', 'Missions et offres actives'), active.length + activeExercises.length, () => onPage('assignments')],
    ['opportunities', L(lang, 'Opportunities to consider', 'Opportunités à étudier'), opportunities, () => onPage('enquiries')],
    ['saved', L(lang, 'Saved Work Passports', 'Passeports enregistrés'), listSaved(state, actor, orgId).length, () => onPage('saved')],
    ['responses', L(lang, 'Candidate replies awaited', 'Réponses de candidats attendues'), listEngagements(state, actor, orgId).filter((e) => e.status === 'awaiting').length, () => onPage('enquiries')],
  ];
  const completed = assignments.filter((a) => a.stage !== 'preparing').length + exercises.filter((e) => e.status === 'submitted').length;
  return (
    <div className="space-y-4" data-testid="bidder-overview">
      <Heading title={L(lang, 'Overview', 'Vue d’ensemble')} note={`${state.organisations.find((o) => o.id === orgId)?.name} · ${L(lang, 'synthetic data only', 'données synthétiques uniquement')}`} />
      <div className={`grid grid-cols-2 gap-3 ${agency ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
        {figures.map(([id, label, value, go]) => (
          <button key={id} type="button" className={`${card} text-left hover:bg-[#EEF6FA]`} onClick={go} data-testid={`figure-${id}`}>
            <span className={`${muted} block`}>{label}</span>
            <span className="text-2xl font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      {props.extra}
      <WorkPassportTools {...props} />
      {agency && (
        <button type="button" className={primary} data-testid="bulk-onboarding" onClick={props.onBulk}>{L(lang, 'Bulk candidate onboarding', 'Intégration de candidats en lot')}</button>
      )}
      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{agency ? L(lang, 'Continue recruitment assignments', 'Poursuivre les missions') : L(lang, 'Continue team preparation', 'Poursuivre la préparation des équipes')}</h2>
        {active.length > 0 && (
          <p className={muted} data-testid="overview-team">
            {L(lang, `${sum('ready')} of ${sum('roles')} roles ready · ${sum('vacant')} vacant · ${sum('withGaps')} with candidates but not ready`, `${sum('ready')} rôles prêts sur ${sum('roles')} · ${sum('vacant')} vacants · ${sum('withGaps')} avec candidats mais non prêts`)}
          </p>
        )}
        {active.length === 0 && <p className={muted}>{L(lang, 'No assignment in preparation.', 'Aucune mission en préparation.')}</p>}
        <ul className="divide-y divide-[#D9E0E3]">
          {plans.slice(-4).reverse().map(({ a, plan }) => {
            const c = teamCounts(plan);
            const tab: AssignmentTab = !plan.length ? 'requirements' : c.vacant ? 'discovery' : agency ? 'diligence' : c.ready < c.roles ? 'team' : 'reports';
            const next = { requirements: L(lang, 'Set the team requirements', 'Définir les exigences'), discovery: L(lang, 'Fill vacant roles', 'Pourvoir les rôles vacants'), team: L(lang, 'Progress the proposed team', 'Faire avancer l’équipe'), reports: L(lang, 'Prepare the report', 'Préparer le rapport'), diligence: L(lang, 'Progress due diligence', 'Poursuivre les vérifications') }[tab as 'requirements'];
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 break-words">{title(state, lang, a.id)} <span className={muted}>· {a.clientName} · {plan.length ? L(lang, `${c.roles} required role(s) · ${plan.reduce((n, r) => n + r.candidates.length, 0)} shortlisted · ${c.ready}/${c.roles} ready`, `${c.roles} rôle(s) · ${plan.reduce((n, r) => n + r.candidates.length, 0)} présélectionné(s) · ${c.ready}/${c.roles} prêts`) : L(lang, 'no approved requirements', 'exigences non approuvées')}</span>
                  {plan.length > 0 && <progress className="mt-1 block h-1.5 w-full" max={c.roles} value={c.ready} aria-label={L(lang, `${c.ready} of ${c.roles} roles ready`, `${c.ready} rôles prêts sur ${c.roles}`)} />}
                </span>
                <button type="button" className={secondary} onClick={() => openAssignment({ id: a.id, tab })}>{next}</button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Upcoming deadlines', 'Prochaines échéances')}</h2>
        {deadlines.length === 0 ? <p className={muted}>{L(lang, 'No upcoming deadline.', 'Aucune échéance à venir.')}</p> : (
          <ul className="text-sm">{deadlines.slice(0, 5).map((d) => <li key={d.key} className="break-words"><span className="tabular-nums">{d.date}</span> · {d.name}</li>)}</ul>
        )}
      </section>
      {agency && !listBatches(state, actor, orgId).length && agencyCan(state, actor, orgId, 'passports.intake') && (
        <section className={`${card} space-y-2`}>
          <p className={muted}>{L(lang, 'Walkthrough aid: imports synthetic CVs, invites two and prepares one client assignment with a shortlist.', 'Aide à la démonstration : importe des CV fictifs, en invite deux et prépare une mission cliente avec présélection.')}</p>
          {alert}
          <button type="button" className={secondary} data-testid="load-recruitment-example" onClick={() => run(loadRecruitmentExample(state, actor, orgId), L(lang, 'Synthetic example added.', 'Exemple fictif ajouté.'))}>{L(lang, 'Load the synthetic example', 'Charger l’exemple fictif')}</button>
        </section>
      )}
      {!agency && !hasExample && firmCan(state, actor, orgId, 'assignments.manage') && (
        <section className={`${card} space-y-2`}>
          <p className={muted}>{L(lang, 'Walkthrough aid: under your name, adds one synthetic consulting assignment with four CV drafts, assessments, reviewer decisions, one member’s recorded confirmation and a report.', 'Aide à la démonstration : ajoute sous votre nom une mission de conseil fictive avec quatre brouillons de CV, des évaluations, des décisions, la confirmation d’un membre et un rapport.')}</p>
          {alert}
          <button type="button" className={secondary} data-testid="load-example" onClick={() => run(loadConsultingExample(state, actor, orgId), L(lang, 'Synthetic example added.', 'Exemple fictif ajouté.'))}>{L(lang, 'Load the synthetic example', 'Charger l’exemple fictif')}</button>
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => onPage('assignments')}>{L(lang, 'Open assignments and history', 'Ouvrir les missions et l’historique')} ({completed} {L(lang, 'past', 'passées')})</button>
        <button type="button" className={secondary} onClick={() => onPage('discover')}>{L(lang, 'Discover Work Passports', 'Découvrir des Passeports')}</button>
      </div>
    </div>
  );
};

const NewAssignment: React.FC<ScreenProps & { onCreated: (id: string) => void }> = ({ state, lang, actor, orgId, update, notify, onCreated }) => {
  const employer = isEmployer(state, orgId);
  const orgName = state.organisations.find((o) => o.id === orgId)?.name ?? '';
  const [form, setForm] = useState<{ title: string; clientName: string; clientOrgId?: string; deadline: string }>(() => (isEmployer(state, orgId) ? { title: '', clientName: state.organisations.find((o) => o.id === orgId)!.name, clientOrgId: orgId, deadline: '' } : { title: '', clientName: '', deadline: '' }));
  const { run, alert } = useRun(lang, update, notify);
  const linkable = openBuyerAssignments(state, actor, orgId);
  const agency = isRecruitmentAgency(state, orgId);
  const start = (res: ReturnType<typeof createIndependentAssignment>) => {
    if (run(res, L(lang, 'Assignment created.', 'Mission créée.'))) onCreated((res.data as { assignmentId: string }).assignmentId);
  };
  return (
    <div className="space-y-3">
      <section className={`${card} space-y-2`} data-testid="new-assignment">
        <h2 className="text-base font-semibold">{agency || employer ? L(lang, 'New recruitment assignment', 'Nouvelle mission de recrutement') : L(lang, 'New assignment from your own TOR', 'Nouvelle mission à partir de votre TDR')}</h2>
        <p className={muted}>{employer ? L(lang, `Recruiting for ${orgName}. Then upload or paste the job description.`, `Recrutement pour ${orgName}. Téléversez ensuite la description de poste.`) : L(lang, 'The client does not need to use coVouched.', 'Le client n’a pas besoin d’utiliser coVouched.')}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Field label={agency || employer ? L(lang, 'Vacancy or assignment title', 'Poste ou intitulé') : L(lang, 'Assignment title', 'Intitulé de la mission')}><input name="title" className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          {!employer && <OrganisationPicker lang={lang} organisations={state.organisations} label={L(lang, 'Client organisation', 'Organisation cliente')} value={form.clientName} selectedId={form.clientOrgId} inputClassName={input} onChange={(clientName, clientOrgId) => setForm({ ...form, clientName, clientOrgId })} />}
          <Field label={agency || employer ? L(lang, 'Deadline', 'Échéance') : L(lang, 'Submission deadline', 'Date limite')}><input name="deadline" type="date" className={input} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field>
        </div>
        {alert}
        <button type="button" className={primary} onClick={() => start(createIndependentAssignment(state, actor, { orgId, ...form }))}>{L(lang, 'Create assignment', 'Créer la mission')}</button>
      </section>
      {!agency && !employer && <section className={`${card} space-y-2`} data-testid="linkable">
        <h2 className="text-base font-semibold">{L(lang, 'Buyer assignments on coVouched', 'Missions d’acheteurs sur coVouched')}</h2>
        {linkable.length === 0 && <p className={muted}>{L(lang, 'No open buyer assignment to add.', 'Aucune mission d’acheteur ouverte à ajouter.')}</p>}
        <ul className="divide-y divide-[#D9E0E3] text-sm">
          {linkable.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="min-w-0 break-words">{lang === 'fr' ? a.titleFr : a.titleEn} <span className={muted}>· {a.reference} · {a.submissionsDeadline} · v{getActiveRubric(a)?.version} · {windowLabel(lang, submissionWindow(state, a))}</span></span>
              <button type="button" className={secondary} data-testid={`link-${a.id}`} onClick={() => start(createLinkedAssignment(state, actor, orgId, a.id))}>{L(lang, 'Prepare a team', 'Préparer une équipe')}</button>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  );
};

const Assignments: React.FC<HubProps & { openAssignment: (o: Open) => void; initial: 'active' | 'new'; onStarted: () => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, openAssignment } = props;
  const [filter, setFilter] = useState<'active' | 'past' | 'new'>(props.initial);
  const [exerciseId, setExerciseId] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const all = listBidderAssignments(state, actor, orgId);
  const exercises = unprepared(props);
  const past = (a: BidderAssignment) => a.stage !== 'preparing';
  const shown = all.filter((a) => (filter === 'past' ? past(a) : !past(a)));
  const shownExercises = exercises.filter((e) => (filter === 'past' ? e.status === 'submitted' : e.status !== 'submitted'));
  const mayCreate = firmCan(state, actor, orgId, 'assignments.manage');
  return (
    <div className="space-y-3">
      <Heading title={isEmployer(state, orgId) ? L(lang, 'Recruitment', 'Recrutement') : isRecruitmentAgency(state, orgId) ? L(lang, 'Recruitment assignments', 'Missions de recrutement') : L(lang, 'Assignments & bids', 'Missions et offres')} />
      {isRecruitmentAgency(state, orgId) && props.onLegacy && (
        <button type="button" className={secondary} data-testid="earlier-records" onClick={props.onLegacy}>{L(lang, 'Earlier partner records (previous screens)', 'Anciens dossiers partenaires (écrans précédents)')}</button>
      )}
      <div className="flex gap-2 overflow-x-auto">
        {([['active', 'In preparation', 'En préparation'], ['past', isRecruitmentAgency(state, orgId) || isEmployer(state, orgId) ? 'Completed and archived' : 'Submitted and past', isRecruitmentAgency(state, orgId) || isEmployer(state, orgId) ? 'Terminées et archivées' : 'Soumises et passées'], ['new', 'New assignment', 'Nouvelle mission']] as const).map(([id, en, fr]) => (
          (id !== 'new' || mayCreate) && <button key={id} type="button" data-testid={`filter-${id}`} aria-pressed={filter === id} className={`${filter === id ? primary : secondary} whitespace-nowrap`} onClick={() => { setFilter(id); setExerciseId(''); }}>{L(lang, en, fr)}</button>
        ))}
      </div>
      {alert}
      {filter === 'new' ? (
        <NewAssignment {...props} onCreated={(id) => { props.onStarted(); openAssignment({ id, tab: 'requirements' }); }} />
      ) : (
        <ul className="space-y-2">
          {shown.length === 0 && shownExercises.length === 0 && <li className={`${card} ${muted}`}>{L(lang, 'Nothing here yet.', 'Rien pour le moment.')}</li>}
          {shown.map((a) => {
            const plan = teamPlan(state, actor, a.id);
            const c = teamCounts(plan);
            return (
              <li key={a.id} className={`${card} flex flex-wrap items-center justify-between gap-2`} data-testid="assignment-row">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{title(state, lang, a.id)}</p>
                  <p className={muted}>{a.clientName} · {a.deadline || L(lang, 'no deadline', 'sans échéance')} · {plan.length ? isEmployer(state, orgId) ? L(lang, `${c.ready}/${c.roles} positions ready`, `${c.ready}/${c.roles} postes prêts`) : L(lang, `${c.ready}/${c.roles} roles ready`, `${c.ready}/${c.roles} rôles prêts`) : L(lang, 'requirements not approved', 'exigences non approuvées')}{listReports(state, actor, orgId, a.id).length > 0 && ` · ${listReports(state, actor, orgId, a.id).length} ${L(lang, 'report(s)', 'rapport(s)')}`}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{L(lang, ...STAGE_TEXT[a.stage])}</Badge>
                  {a.entry === 'linked' && <Badge tone="warn">{L(lang, 'Linked buyer', 'Acheteur lié')}</Badge>}
                  <button type="button" className={secondary} onClick={() => openAssignment({ id: a.id, tab: 'details' })}>{L(lang, 'Open assignment', 'Ouvrir la mission')}</button>
                </div>
              </li>
            );
          })}
          {shownExercises.map((e) => {
            const buyer = getEvaluationState(state).assignments.find((a) => a.id === e.assignmentId);
            return (
              <li key={e.id} className={`${card} space-y-2`} data-testid="exercise-row">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{lang === 'fr' ? e.titleFr : e.titleEn}</p>
                    <p className={muted}>{buyer?.reference} · {e.status === 'submitted' ? L(lang, 'Submitted', 'Soumise') : L(lang, 'In preparation', 'En préparation')} · {buyer?.submissionsDeadline}</p>
                  </div>
                  {mayCreate && e.status !== 'submitted' ? (
                    <button type="button" className={primary} onClick={() => { const res = createLinkedAssignment(state, actor, orgId, e.assignmentId); if (run(res)) openAssignment({ id: (res.data as { assignmentId: string }).assignmentId, tab: 'discovery' }); else setExerciseId(e.id); }}>
                      {L(lang, 'Continue team preparation', 'Poursuivre la préparation')}
                    </button>
                  ) : (
                    <button type="button" className={primary} aria-expanded={exerciseId === e.id} onClick={() => setExerciseId(exerciseId === e.id ? '' : e.id)}>{L(lang, 'Open assignment', 'Ouvrir la mission')}</button>
                  )}
                </div>
                {exerciseId === e.id && <BidderWorkspaceView state={state} lang={lang} exerciseId={e.id} onUpdateState={update} onNotify={notify} />}
              </li>
            );
          })}
        </ul>
      )}
      {/* Older records stay reachable from recruitment history without competing with current work. */}
      {isEmployer(state, orgId) && filter === 'past' && props.onEarlier && (
        <details className={card} data-testid="earlier-employer">
          <summary className="cursor-pointer text-sm font-semibold">{L(lang, 'Historical records', 'Archives')}</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {([['evaluations', 'Earlier HR evaluations', 'Anciennes évaluations RH'], ['reports', 'Earlier reports and analytics', 'Anciens rapports'], ['bidprep', 'Private bid readiness', 'Préparation privée de l’offre']] as const).filter(([id]) => id !== 'bidprep' || orgId === 'org-cedar' /* only Cedar has earlier bid records */).map(([id, en, fr]) => (
              <button key={id} type="button" className={secondary} data-testid={`earlier-${id}`} onClick={() => props.onEarlier!(id)}>{L(lang, en, fr)}</button>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};

const Enquiries: React.FC<HubProps & { openAssignment: (o: Open) => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, openAssignment, onPage } = props;
  const agency = isRecruitmentAgency(state, orgId);
  const employer = isEmployer(state, orgId);
  const [tab, setTab] = useState<'opportunities' | 'candidates'>(agency || employer ? 'candidates' : 'opportunities');
  const [form, setForm] = useState({ title: '', clientName: '', deadline: '', note: '' });
  const { run, alert } = useRun(lang, update, notify);
  const manage = firmCan(state, actor, orgId, 'assignments.manage');
  const opportunities = listOpportunities(state, actor, orgId);
  const engagements = listEngagements(state, actor, orgId);
  const drafts = listDrafts(state, actor, orgId).filter((d) => d.claimReference);
  const general = listGeneralEnquiries(state, actor, orgId);
  return (
    <div className="space-y-3">
      <Heading title={L(lang, 'Enquiries', 'Demandes')} />
      <div className="flex gap-2">
        {([['opportunities', agency ? 'Opportunities offered' : 'Opportunities', agency ? 'Opportunités proposées' : 'Opportunités'], ['candidates', 'Candidate communications', 'Échanges avec les candidats']] as const).filter(([id]) => !employer || id !== 'opportunities').map(([id, en, fr]) => (
          <button key={id} type="button" data-testid={`enquiry-${id}`} aria-pressed={tab === id} className={tab === id ? primary : secondary} onClick={() => setTab(id)}>{L(lang, en, fr)}</button>
        ))}
      </div>
      {alert}
      {tab === 'opportunities' && agency ? (
        <section className={`${card} space-y-2`} data-testid="agency-offers">
          {listAgencyOpportunities(state, actor, orgId).length === 0 && <p className={muted}>{L(lang, 'No opportunity offered. Offer one from the Talent database or an assignment.', 'Aucune opportunité proposée. Proposez-en depuis la base de talents ou une mission.')}</p>}
          <ul className="divide-y divide-[#D9E0E3] text-xs">
            {listAgencyOpportunities(state, actor, orgId).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="agency-offer">
                <span className="min-w-0 break-words">{state.people[o.personId]?.fullName} · {o.title} · {o.clientName} · {o.sentAt}</span>
                <Badge tone={o.status === 'interested' ? 'good' : o.status === 'declined' ? 'bad' : 'warn'}>{responseLabel(lang, o.status)[1]}</Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : tab === 'opportunities' ? (
        <>
          <section className={`${card} space-y-2`}>
            <h2 className="text-base font-semibold">{L(lang, 'Under consideration', 'À l’étude')}</h2>
            {opportunities.length === 0 && <p className={muted}>{L(lang, 'No opportunity recorded. This is your own list, not a tender marketplace.', 'Aucune opportunité enregistrée. C’est votre propre liste, pas une place de marché.')}</p>}
            <ul className="divide-y divide-[#D9E0E3] text-sm">
              {opportunities.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="opportunity">
                  <span className="min-w-0 break-words">{o.title} <span className={muted}>· {o.clientName} · {o.deadline || '—'}{o.note && ` · ${o.note}`}</span></span>
                  {o.status === 'open' && manage ? (
                    <span className="flex gap-2">
                      <button type="button" className={primary} onClick={() => { const res = progressOpportunity(state, actor, o.id, 'progress'); if (run(res)) openAssignment({ id: (res.data as { assignmentId: string }).assignmentId, tab: 'requirements' }); }}>{L(lang, 'Progress to assignment', 'Transformer en mission')}</button>
                      <button type="button" className={secondary} onClick={() => run(progressOpportunity(state, actor, o.id, 'dismiss'))}>{L(lang, 'Dismiss', 'Écarter')}</button>
                    </span>
                  ) : <Badge>{o.status === 'progressed' ? L(lang, 'Progressed', 'Transformée') : o.status === 'dismissed' ? L(lang, 'Dismissed', 'Écartée') : L(lang, 'Open', 'Ouverte')}</Badge>}
                </li>
              ))}
            </ul>
            {openBuyerAssignments(state, actor, orgId).length > 0 && (
              <button type="button" className={secondary} onClick={() => onPage('assignments')}>
                {L(lang, `${openBuyerAssignments(state, actor, orgId).length} buyer assignment(s) on coVouched open to prepare`, `${openBuyerAssignments(state, actor, orgId).length} mission(s) d’acheteur ouvertes sur coVouched`)}
              </button>
            )}
          </section>
          {manage && (
            <section className={`${card} space-y-2`} data-testid="new-opportunity">
              <h2 className="text-base font-semibold">{L(lang, 'Record an opportunity', 'Consigner une opportunité')}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label={L(lang, 'Title', 'Intitulé')}><input name="oppTitle" className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label={L(lang, 'Client', 'Client')}><input name="oppClient" className={input} value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} /></Field>
                <Field label={L(lang, 'Deadline', 'Échéance')}><input type="date" name="oppDeadline" className={input} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field>
                <Field label={L(lang, 'Note', 'Note')}><input name="oppNote" className={input} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
              </div>
              <button type="button" className={primary} onClick={() => run(addOpportunity(state, actor, { orgId, ...form }), L(lang, 'Opportunity recorded.', 'Opportunité consignée.')) && setForm({ title: '', clientName: '', deadline: '', note: '' })}>{L(lang, 'Add opportunity', 'Ajouter')}</button>
            </section>
          )}
        </>
      ) : (
        <>
          <p className={muted}>{employer ? L(lang, 'Your organisation’s requests to candidates and applicants: interest, availability, evidence and clarification.', 'Les demandes de votre organisation aux candidats : intérêt, disponibilité, justificatifs et précisions.') : agency ? L(lang, 'Your agency’s requests to candidates: interest, availability, evidence and clarification.', 'Les demandes de votre agence aux candidats : intérêt, disponibilité, justificatifs et précisions.') : L(lang, 'These are your firm’s own approaches to candidates. Buyer clarification requests on submitted bids appear inside the linked assignment, under Reports and submission.', 'Ce sont les démarches de votre cabinet auprès des candidats. Les demandes de précision de l’acheteur sur une offre soumise figurent dans la mission liée, sous Rapports et soumission.')}</p>
          <section className={`${card} space-y-3`}>
            <h2 className="text-base font-semibold">{L(lang, 'Participation, availability and evidence requests', 'Demandes de participation, disponibilité et justificatifs')}</h2>
            {engagements.length === 0 && <p className={muted}>{L(lang, 'No request sent yet.', 'Aucune demande envoyée.')}</p>}
            {[...engagements].sort((a, b) => Number(b.status === 'awaiting' || b.status === 'interested') - Number(a.status === 'awaiting' || a.status === 'interested')).map((e) => {
              const role = teamPlan(state, actor, e.assignmentId).find((r) => r.role.id === e.roleId);
              const c = role?.candidates.find((x) => x.personId === e.personId);
              return (
                <div key={e.id} className="space-y-1 border-t border-[#D9E0E3] pt-2 text-xs">
                  <p className="break-words"><strong>{c?.name ?? state.people[e.personId]?.fullName ?? '—'}</strong> · {role?.role.titleEn} · {title(state, lang, e.assignmentId)}</p>
                  <EngagementPanel {...props} engagement={e} eligible={!role?.confirmed && (c?.eligibility === 'eligible' || c?.eligibility === 'provisional')} />
                  <button type="button" className={secondary} onClick={() => openAssignment({ id: e.assignmentId, tab: agency ? 'diligence' : employer ? 'applicants' : 'team' })}>{employer ? L(lang, 'Open shortlist', 'Ouvrir la présélection') : agency ? L(lang, 'Open due diligence', 'Ouvrir les vérifications') : L(lang, 'Open proposed team', 'Ouvrir l’équipe proposée')}</button>
                </div>
              );
            })}
          </section>
          <section className={`${card} space-y-2`}>
            <h2 className="text-base font-semibold">{L(lang, 'Claim invitations', 'Invitations à revendiquer')}</h2>
            {drafts.length === 0 && <p className={muted}>{L(lang, 'No claim invitation.', 'Aucune invitation.')}</p>}
            <ul className="text-xs">{drafts.map((d) => <li key={d.id} className="break-all">{d.fullName} · {d.claimReference} · {{ draft: L(lang, 'Not sent', 'Non envoyée'), claim_sent: responseLabel(lang, 'awaiting')[1], claimed: L(lang, 'Claimed', 'Revendiqué'), declined: responseLabel(lang, 'declined')[1] }[d.status]}</li>)}</ul>
          </section>
          {general.length > 0 && (
            <section className={`${card} space-y-2`}>
              <h2 className="text-base font-semibold">{L(lang, 'General enquiries', 'Demandes générales')}</h2>
              <ul className="text-xs">{general.map((e) => <li key={e.id} className="break-words">{e.toName} · {e.purpose} · {{ pending: responseLabel(lang, 'awaiting')[1], accepted: L(lang, 'Accepted', 'Acceptée'), declined: responseLabel(lang, 'declined')[1], ignored: L(lang, 'No reply', 'Sans réponse') }[e.status]}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export const BidderHub: React.FC<HubProps> = (props) => {
  const { state, actor, page, onPage } = props;
  const [open, setOpen] = useState<Open>(null);
  const [seen, setSeen] = useState(props.visit);
  // Where an Overview tool asked to start; forgotten as soon as the navigation is used.
  const [start, setStart] = useState<{ cv?: boolean; create?: boolean; bulk?: boolean; opportunity?: boolean }>({});
  // Choosing a destination in the navigation leaves any open assignment.
  if (seen !== props.visit) {
    setSeen(props.visit);
    setOpen(null);
    setStart({});
  }
  const openAssignment = (o: Open) => {
    setOpen(o);
    onPage('assignments');
  };
  const meta = open ? listBidderAssignments(state, actor, props.orgId).find((a) => a.id === open.id) : undefined;
  if (page === 'assignments' && meta) {
    return <AssignmentView {...props} onImport={() => { setOpen(null); setStart({ cv: true }); onPage('saved'); }} meta={meta} tab={open!.tab} onTab={(tab) => setOpen({ id: meta.id, tab })} onBack={() => setOpen(null)} />;
  }
  const agency = isRecruitmentAgency(state, props.orgId);
  const employer = isEmployer(state, props.orgId);
  const activity = (agency || employer) && (
    <OpportunityActivity {...props} onOpen={() => onPage('opportunities')} onCreate={() => { setStart({ opportunity: true }); onPage('opportunities'); }} />
  );
  if ((agency || employer) && page === 'opportunities') {
    return <PublisherOpportunities key={props.visit} {...props} startNew={start.opportunity} onPage={onPage} openAssignment={openAssignment} />;
  }
  if (employer && page === 'verification') return <VerificationRequests {...props} />;
  if (employer && page === 'overview') {
    return (
      <EmployerOverview {...props} openAssignment={openAssignment}
        tools={<>{activity}<WorkPassportTools {...props} openAssignment={openAssignment} onUploadCvs={() => { setStart({ cv: true }); onPage('saved'); }} onNewAssignment={() => { setStart({ create: true }); onPage('assignments'); }} /></>} />
    );
  }
  if (page === 'talent') return <TalentDatabase key={props.visit} {...props} initialPanel={start.bulk ? 'bulk' : start.cv ? 'cv' : ''} />;
  if (page === 'clients') return <Clients {...props} openAssignment={openAssignment} />;
  if (page === 'overview') return <Overview {...props} extra={activity} openAssignment={openAssignment} onBulk={() => { setStart({ bulk: true }); onPage('talent'); }} onUploadCvs={() => { setStart({ cv: true }); onPage(agency ? 'talent' : 'saved'); }} onNewAssignment={() => { setStart({ create: true }); onPage('assignments'); }} />;
  if (page === 'discover') return <Discovery {...props} />;
  if (page === 'saved') return <SavedPassports {...props} initialTab={start.cv ? 'cv' : 'saved'} />;
  if (page === 'enquiries') return <Enquiries {...props} openAssignment={openAssignment} />;
  return <Assignments key={props.visit} {...props} openAssignment={openAssignment} initial={start.create ? 'new' : 'active'} onStarted={() => setStart({})} />;
};
