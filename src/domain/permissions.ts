/**
 * The one list of workspace permissions: what each is called, which workspace types it applies to,
 * and whether any action in this prototype checks it. The editor, invitations and directory read it.
 */
import type { DemoState, InstitutionalPermission, InstitutionWorkspaceType, PersonaId } from './types';

export type PermissionGroup = 'organisation' | 'evaluation' | 'assessment' | 'decision' | 'records';
export type PermissionKind = 'view' | 'act' | 'admin';

export const PERMISSION_GROUPS: Record<PermissionGroup, [string, string]> = {
  organisation: ['Organisation', 'Organisation'],
  evaluation: ['Evaluation setup', 'Préparation des évaluations'],
  assessment: ['Candidates and assessment', 'Candidats et évaluation'],
  decision: ['Decisions and reports', 'Décisions et rapports'],
  records: ['Records', 'Dossiers'],
};

export interface PermissionDefinition {
  id: InstitutionalPermission;
  group: PermissionGroup;
  kind: PermissionKind;
  en: string;
  fr: string;
  /** Workspace types with a function this permission controls. Empty: no function here checks it. */
  types: InstitutionWorkspaceType[];
  /** The action is checked, but no screen a member can open today offers it. */
  noScreen?: boolean;
  /** What an employer organisation calls it, where the shared name is procurement wording. */
  employer?: [string, string];
}

const EVALUATING: InstitutionWorkspaceType[] = ['organisation', 'recruitment', 'procurement'];
const SEARCHING: InstitutionWorkspaceType[] = ['organisation', 'recruitment'];
const EVERY: InstitutionWorkspaceType[] = ['organisation', 'recruitment', 'procurement', 'academic'];

const p = (id: InstitutionalPermission, group: PermissionGroup, kind: PermissionKind, en: string, fr: string, types: InstitutionWorkspaceType[]): PermissionDefinition =>
  ({ id, group, kind, en, fr, types });

export const PERMISSION_CATALOGUE: PermissionDefinition[] = [
  p('manage.representatives', 'organisation', 'admin', 'Manage members and organisation', 'Gérer les membres et l’organisation', EVERY),
  p('members.invite', 'organisation', 'act', 'Invite members', 'Inviter des membres', EVERY),
  p('partnerships.manage', 'organisation', 'act', 'Manage partnerships', 'Gérer les partenariats', ['organisation', 'recruitment', 'academic']),
  p('assignments.manage', 'evaluation', 'act', 'Create and manage evaluations', 'Créer et gérer les évaluations', EVALUATING),
  p('tor.manage', 'evaluation', 'act', 'Manage terms of reference', 'Gérer les termes de référence', EVALUATING),
  p('rubric.edit', 'evaluation', 'act', 'Edit rubrics', 'Modifier les grilles d’évaluation', EVALUATING),
  p('rubric.approve', 'evaluation', 'act', 'Approve rubrics', 'Approuver les grilles d’évaluation', EVALUATING),
  p('panel.manage', 'evaluation', 'act', 'Manage evaluation panels', 'Gérer les panels d’évaluation', EVALUATING),
  p('discovery.search', 'assessment', 'view', 'Search for candidates', 'Rechercher des candidats', SEARCHING),
  p('readiness.view', 'assessment', 'view', 'View bid readiness', 'Consulter l’état de préparation des offres', SEARCHING),
  p('shortlist.manage', 'assessment', 'act', 'Manage shortlists and teams', 'Gérer les présélections et les équipes', EVALUATING),
  p('evidence.review', 'assessment', 'act', 'Review evidence', 'Examiner les justificatifs', SEARCHING),
  p('assessment.record', 'assessment', 'act', 'Record assessments', 'Consigner des évaluations', EVALUATING),
  p('clarification.request', 'assessment', 'act', 'Request clarifications', 'Demander des clarifications', EVALUATING),
  p('clarification.manage', 'assessment', 'act', 'Close clarifications', 'Clôturer les clarifications', EVALUATING),
  p('bid.prepare', 'assessment', 'act', 'Prepare and submit bids (firm staff)', 'Préparer et soumettre des offres (personnel du cabinet)', SEARCHING),
  p('passports.intake', 'assessment', 'act', 'Add candidates from CVs and invite them', 'Ajouter des candidats à partir de CV et les inviter', SEARCHING),
  p('talent.manage', 'assessment', 'act', 'Manage the talent database', 'Gérer la base de talents', ['recruitment']),
  p('representation.manage', 'assessment', 'act', 'Request and end representation', 'Demander et mettre fin à la représentation', ['recruitment']),
  p('clients.manage', 'organisation', 'act', 'Manage clients', 'Gérer les clients', ['recruitment']),
  p('share.client', 'assessment', 'act', 'Share authorised shortlist summaries with clients', 'Partager avec les clients des résumés de présélection autorisés', SEARCHING),
  p('opportunities.manage', 'evaluation', 'act', 'Create and edit opportunities', 'Créer et modifier des opportunités', SEARCHING),
  p('opportunities.publish', 'evaluation', 'act', 'Publish and close opportunities', 'Publier et clore des opportunités', SEARCHING),
  p('applications.review', 'assessment', 'act', 'Review opportunity applications', 'Examiner les candidatures aux opportunités', SEARCHING),
  p('services.authorise', 'decision', 'act', 'Authorise chargeable services', 'Autoriser les services payants', SEARCHING),
  p('reports.view', 'decision', 'view', 'View reports', 'Consulter les rapports', EVALUATING),
  p('report.create', 'decision', 'act', 'Create reports', 'Créer des rapports', EVALUATING),
  p('report.approve', 'decision', 'act', 'Approve reports', 'Approuver des rapports', EVALUATING),
  p('report.export', 'decision', 'act', 'Export reports', 'Exporter des rapports', EVALUATING),
  p('decision.record', 'decision', 'act', 'Record decisions', 'Consigner des décisions', EVALUATING),
  p('reassess.manage', 'decision', 'act', 'Manage reassessments', 'Gérer les réévaluations', EVALUATING),
  p('academic.review', 'records', 'act', 'Review qualification verification requests and shared certificates', 'Examiner les demandes de vérification de qualification et les certificats partagés', ['academic']),
  p('academic.confirm', 'records', 'act', 'Confirm qualifications (needs representative authority)', 'Confirmer des qualifications (autorité de représentation requise)', ['academic']),
  p('academic.issue', 'records', 'act', 'Issue academic records (needs representative authority)', 'Délivrer des titres académiques (autorité de représentation requise)', ['academic']),
  p('academic.cohorts', 'records', 'act', 'Manage graduate cohorts', 'Gérer les promotions de diplômés', ['academic']),
  p('academic.invite', 'records', 'act', 'Send graduate invitations', 'Envoyer les invitations aux diplômés', ['academic']),
  // Official verification and issuance need one of these AND established representative authority.
  p('verification.view', 'records', 'view', 'View verification requests', 'Consulter les demandes de vérification', ['organisation']),
  p('verification.respond', 'records', 'act', 'Respond to verification requests (needs representative authority)', 'Répondre aux demandes de vérification (autorité de représentation requise)', ['organisation']),
  p('records.issue', 'records', 'act', 'Issue records (needs representative authority)', 'Émettre des dossiers (autorité de représentation requise)', ['organisation']),
  // Retired ids: no workspace offers them.
  p('verify.records', 'records', 'act', 'Verify records', 'Vérifier des dossiers', []),
  p('issue.records', 'records', 'act', 'Issue records', 'Émettre des dossiers', []),
];

// ponytail: a hand-kept list; drop an entry when its action gets a member screen.
const NO_MEMBER_SCREEN: InstitutionalPermission[] = ['decision.record', 'reassess.manage', 'clarification.manage', 'evidence.review'];
PERMISSION_CATALOGUE.find((d) => d.id === 'tor.manage')!.employer = ['Manage job descriptions', 'Gérer les descriptions de poste'];
for (const d of PERMISSION_CATALOGUE) if (NO_MEMBER_SCREEN.includes(d.id)) d.noScreen = true;

export const permissionDefinition = (id: InstitutionalPermission) => PERMISSION_CATALOGUE.find((d) => d.id === id);
export const permissionName = (d: PermissionDefinition, employer: boolean): [string, string] => (employer && d.employer) || [d.en, d.fr];
export const permissionsFor = (type: InstitutionWorkspaceType) => PERMISSION_CATALOGUE.filter((d) => d.types.includes(type));

/** A consulting firm with the bidder workspace. Its members are its staff. */
export const isBidderFirm = (state: DemoState, orgId: string) => Boolean(state.organisations.find((o) => o.id === orgId)?.isBidderFirm);

export const isRecruitmentAgency = (state: DemoState, orgId: string) =>
  state.organisations.some((o) => o.id === orgId && o.workspaceType === 'recruitment' && o.isPartnerWorkspace);

/** An ordinary employer organisation: not a consulting firm, agency, academic institution or buying authority. */
export const isEmployer = (state: DemoState, orgId: string) =>
  state.organisations.some((o) => o.id === orgId && !o.isBidderFirm && !o.isPartnerWorkspace && (o.workspaceType ?? (o.id === 'org-glpa' ? 'procurement' : 'organisation')) === 'organisation');

/** Delegable only inside an employer organisation. Holding one never creates representative authority. */
export const EMPLOYER_ONLY: InstitutionalPermission[] = ['verification.view', 'verification.respond', 'records.issue'];

/** Workspaces that keep a private candidate pool and use CV extraction, matching and evaluation on it. */
export const runsTalentTools = (state: DemoState, orgId: string) => isBidderFirm(state, orgId) || isRecruitmentAgency(state, orgId) || isEmployer(state, orgId);

/** Starting points only. The saved permissions are what count. */
export const PERMISSION_PRESETS: { id: 'view' | 'evaluator' | 'approver' | 'coordinator'; en: string; fr: string; permissions: InstitutionalPermission[] }[] = [
  { id: 'view', en: 'View only', fr: 'Consultation seule', permissions: ['reports.view'] },
  { id: 'evaluator', en: 'Evaluator', fr: 'Évaluateur', permissions: ['evidence.review', 'assessment.record', 'reports.view'] },
  { id: 'approver', en: 'Approver', fr: 'Approbateur', permissions: ['evidence.review', 'decision.record', 'report.approve', 'report.export', 'reports.view'] },
  { id: 'coordinator', en: 'Coordinator', fr: 'Coordonnateur', permissions: ['members.invite', 'assignments.manage', 'shortlist.manage', 'panel.manage', 'reports.view'] },
];

/** Someone whose every recorded membership of this organisation is suspended or revoked. */
export const membershipEnded = (state: DemoState, personId: PersonaId, orgId: string) => {
  const held = (state.institutional?.memberships ?? []).filter((m) => m.personId === personId && m.orgId === orgId);
  return held.length > 0 && !held.some((m) => m.authorityStatus === 'active');
};
