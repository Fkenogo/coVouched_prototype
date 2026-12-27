/** Direct entry to the four Work Passport tools. Each one opens an existing screen; none adds authority. */
import React from 'react';
import { ToolCards, type ToolCard } from './ToolCards';
import { ClipboardList, FileText, Scale, Search } from 'lucide-react';
import { canSeeAssessments, findAssignment, firmCan, isRecruitmentAgency, isEmployer, firmView, getActiveRubric, isOpen, listBidderAssignments, teamMembers, type BidderAssignment } from '../../domain';
import type { AssignmentTab } from './AssignmentView';
import { L, primary, secondary, type ScreenProps } from './ui';

type Props = ScreenProps & {
  onPage: (p: 'discover') => void;
  openAssignment: (o: { id: string; tab: AssignmentTab }) => void;
  onUploadCvs: () => void;
  onNewAssignment: () => void;
};
type ToolId = 'requirements' | 'passports' | 'match' | 'evaluate';

export const WorkPassportTools: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId, onPage, openAssignment, onUploadCvs, onNewAssignment } = props;
  const can = (...p: Parameters<typeof firmCan>[3][]) => firmCan(state, actor, orgId, ...p);
  const assignments = listBidderAssignments(state, actor, orgId);
  const name = (a: BidderAssignment) => { const r = findAssignment(state, a.id)!; return lang === 'fr' ? r.titleFr : r.titleEn; };
  const awaitingRequirements = assignments.filter((a) => a.entry === 'independent' && isOpen(a) && getActiveRubric(findAssignment(state, a.id)!)?.status !== 'approved');
  const view = firmView(state, orgId);
  const evaluable = canSeeAssessments(state, actor, orgId)
    ? assignments.filter((a) => getActiveRubric(findAssignment(state, a.id)!)?.status === 'approved' && teamMembers(view, findAssignment(view, a.id)!).length > 0)
    : [];

  const tools: (Omit<ToolCard, 'panel'> & { id: ToolId })[] = [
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
  const openList = (list: BidderAssignment[], tab: AssignmentTab) => (
    <ul className="space-y-1">
      {list.map((a) => (
        <li key={a.id}><button type="button" className={`${secondary} text-left`} data-testid={`tool-open-${a.id}`} onClick={() => openAssignment({ id: a.id, tab })}>{name(a)}</button></li>
      ))}
    </ul>
  );

  const panel = (tool: (typeof tools)[number]) =>
    tool.id === 'requirements' ? (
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
    );

  return <ToolCards lang={lang} heading={L(lang, 'Work Passport tools', 'Outils Passeport de travail')} tools={tools.map((t) => ({ ...t, panel: () => panel(t) }))} />;
};
