/** Direct entry to the four Work Passport tools. Each one opens an existing screen; none adds authority. */
import React, { useState } from 'react';
import { ArrowRight, ClipboardList, FileText, Scale, Search } from 'lucide-react';
import { canSeeAssessments, findAssignment, firmCan, isRecruitmentAgency, isEmployer, firmView, getActiveRubric, isOpen, listBidderAssignments, teamMembers, type BidderAssignment } from '../../domain';
import type { AssignmentTab } from './AssignmentView';
import { L, card, muted, primary, secondary, type ScreenProps } from './ui';

type Props = ScreenProps & {
  onPage: (p: 'discover') => void;
  openAssignment: (o: { id: string; tab: AssignmentTab }) => void;
  onUploadCvs: () => void;
  onNewAssignment: () => void;
};
type ToolId = 'requirements' | 'passports' | 'match' | 'evaluate';

export const WorkPassportTools: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId, onPage, openAssignment, onUploadCvs, onNewAssignment } = props;
  const [chosen, setChosen] = useState<ToolId | null>(null);
  const can = (...p: Parameters<typeof firmCan>[3][]) => firmCan(state, actor, orgId, ...p);
  const assignments = listBidderAssignments(state, actor, orgId);
  const name = (a: BidderAssignment) => { const r = findAssignment(state, a.id)!; return lang === 'fr' ? r.titleFr : r.titleEn; };
  const awaitingRequirements = assignments.filter((a) => a.entry === 'independent' && isOpen(a) && getActiveRubric(findAssignment(state, a.id)!)?.status !== 'approved');
  const view = firmView(state, orgId);
  const evaluable = canSeeAssessments(state, actor, orgId)
    ? assignments.filter((a) => getActiveRubric(findAssignment(state, a.id)!)?.status === 'approved' && teamMembers(view, findAssignment(view, a.id)!).length > 0)
    : [];

  const tools: { id: ToolId; icon: typeof FileText; title: [string, string]; text: [string, string]; action: [string, string]; allowed: boolean; steps: [string, string][] }[] = [
    { id: 'requirements', icon: ClipboardList, title: ['Extract team requirements', 'Extraire les exigences d’équipe'], text: ['Upload a TOR or job requirements and identify roles, qualifications and experience criteria.', 'Téléversez un TDR ou des exigences de poste et identifiez rôles, diplômes et critères d’expérience.'], action: ['Upload requirements', 'Téléverser des exigences'], allowed: can('tor.manage') && can('rubric.edit'),
      steps: [['Upload TOR or requirements', 'Téléverser le TDR'], ['Review extracted roles and criteria', 'Vérifier les rôles et critères'], ['Save to a new or existing assignment', 'Enregistrer dans une mission']] },
    { id: 'passports', icon: FileText, title: ['Extract Work Passports', 'Extraire des Passeports'], text: ['Convert existing CVs into structured, private Work Passport drafts.', 'Convertissez des CV en brouillons de Passeport privés et structurés.'], action: ['Upload CVs', 'Téléverser des CV'], allowed: can('passports.intake'),
      steps: [['Upload one or more CVs', 'Téléverser des CV'], ['Review extracted qualifications and work records', 'Vérifier diplômes et expériences'], ['Save private drafts or invite individuals to claim', 'Enregistrer ou inviter à revendiquer']] },
    { id: 'match', icon: Search, title: ['Match Work Passports', 'Trouver des Passeports'], text: ['Find suitable candidates using assignment requirements and Work Passport evidence.', 'Trouvez des candidats à partir des exigences de la mission et des preuves des Passeports.'], action: ['Find candidates', 'Trouver des candidats'], allowed: can('discovery.search', 'shortlist.manage', 'passports.intake'),
      steps: [['Select an assignment or enter requirements', 'Choisir une mission ou saisir des exigences'], ['Run requirements-based matching', 'Lancer la correspondance'], ['Review results and shortlist candidates', 'Examiner et présélectionner']] },
    { id: 'evaluate', icon: Scale, title: ['Evaluate candidates', 'Évaluer les candidats'], text: ['Compare shortlisted candidates against requirements and prepare a suitable team.', 'Comparez les candidats présélectionnés aux exigences et préparez une équipe.'], action: ['Open evaluation', 'Ouvrir l’évaluation'], allowed: canSeeAssessments(state, actor, orgId),
      steps: [['Select an assignment', 'Choisir une mission'], ['Open the candidate evaluation matrix', 'Ouvrir la matrice d’évaluation'], ['Compare, select and prepare reports', 'Comparer, choisir et rédiger']] },
  ];
  if (isRecruitmentAgency(state, orgId) || isEmployer(state, orgId)) {
    // The same four tools, worded for recruitment.
    tools[0].title = ['Extract job requirements', 'Extraire les exigences du poste'];
    tools[0].text = ['Upload a job description and identify the role, qualifications and experience criteria.', 'Téléversez une description de poste et identifiez le rôle, les diplômes et les critères d’expérience.'];
    tools[3].text = ['Compare shortlisted candidates against the job requirements.', 'Comparez les candidats présélectionnés aux exigences du poste.'];
  }
  if (isEmployer(state, orgId)) {
    tools[3].title = ['Evaluate applicants', 'Évaluer les candidatures'];
    tools[0].steps[0] = ['Upload a job description or requirements', 'Téléverser une description de poste'];
    tools[1].steps[2] = ['Save private applicant records', 'Enregistrer des dossiers privés'];
  }
  const tool = tools.find((t) => t.id === chosen);

  const openList = (list: BidderAssignment[], tab: AssignmentTab) => (
    <ul className="space-y-1">
      {list.map((a) => (
        <li key={a.id}><button type="button" className={`${secondary} text-left`} data-testid={`tool-open-${a.id}`} onClick={() => openAssignment({ id: a.id, tab })}>{name(a)}</button></li>
      ))}
    </ul>
  );

  return (
    <section className="space-y-2" data-testid="work-passport-tools">
      <h2 className="text-base font-semibold">{L(lang, 'Work Passport tools', 'Outils Passeport de travail')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tools.map((t) => (
          <button key={t.id} type="button" data-testid={`tool-${t.id}`} aria-expanded={chosen === t.id} onClick={() => setChosen(chosen === t.id ? null : t.id)}
            className={`${card} space-y-1 text-left hover:bg-[#EEF6FA] ${chosen === t.id ? 'ring-2 ring-[#176480]' : ''}`}>
            <span className="flex items-center gap-2 text-sm font-semibold"><t.icon className="h-4 w-4 shrink-0 text-[#176480]" aria-hidden="true" />{L(lang, ...t.title)}</span>
            <span className={`${muted} block`}>{L(lang, ...t.text)}</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#176480]">{L(lang, ...t.action)} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
          </button>
        ))}
      </div>
      {tool && (
        <div className="space-y-2 rounded-lg bg-[#F1F3F4] p-3 text-xs" data-testid="tool-panel">
          <ol className="grid gap-1 sm:grid-cols-3">{tool.steps.map((s, i) => <li key={i}><strong>{i + 1}.</strong> {L(lang, ...s)}</li>)}</ol>
          {!tool.allowed ? (
            <p role="status">{L(lang, 'Your access does not include this. Ask a workspace administrator.', 'Vos accès ne le comprennent pas. Contactez un administrateur.')}</p>
          ) : tool.id === 'requirements' ? (
            <>
              {awaitingRequirements.length > 0 && <><p>{L(lang, 'Add to an existing assignment:', 'Ajouter à une mission existante :')}</p>{openList(awaitingRequirements, 'requirements')}</>}
              {can('assignments.manage')
                ? <button type="button" className={primary} data-testid="tool-start" onClick={onNewAssignment}>{L(lang, 'Create a new assignment', 'Créer une mission')}</button>
                : awaitingRequirements.length === 0 && <p role="status">{L(lang, 'Creating an assignment needs Manage assignments.', 'Créer une mission exige Gérer les missions.')}</p>}
            </>
          ) : tool.id === 'passports' ? (
            <button type="button" className={primary} data-testid="tool-start" onClick={onUploadCvs}>{L(lang, ...tool.action)}</button>
          ) : tool.id === 'match' ? (
            <button type="button" className={primary} data-testid="tool-start" onClick={() => onPage('discover')}>{L(lang, ...tool.action)}</button>
          ) : evaluable.length ? (
            <><p>{L(lang, 'Open the evaluation matrix for:', 'Ouvrir la matrice pour :')}</p>{openList(evaluable, 'evaluation')}</>
          ) : (
            <p role="status">{L(lang, 'No assignment has approved requirements and shortlisted candidates yet.', 'Aucune mission n’a encore d’exigences approuvées et de candidats présélectionnés.')}</p>
          )}
        </div>
      )}
    </section>
  );
};
