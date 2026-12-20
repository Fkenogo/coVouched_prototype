import type { Language } from '../domain';

const pick = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

function mapLabel(
  lang: Language,
  table: Record<string, [string, string]>,
  value: string | undefined | null
): string {
  if (!value) return '—';
  const entry = table[value];
  return entry ? pick(lang, entry[0], entry[1]) : value;
}

const ASSIGNMENT_STATUS: Record<string, [string, string]> = {
  draft: ['Draft', 'Brouillon'],
  approved: ['Approved', 'Approuvée'],
  receiving_submissions: ['Receiving submissions', 'Réception des offres'],
  evaluation: ['Under evaluation', 'En cours d’évaluation'],
  approval: ['Pending approval', 'En attente d’approbation'],
  completed: ['Completed', 'Terminée'],
};

const RUBRIC_STATUS: Record<string, [string, string]> = {
  draft: ['Draft', 'Brouillon'],
  approved: ['Approved & locked', 'Approuvée et verrouillée'],
  superseded: ['Superseded', 'Remplacée'],
};

const BID_PREP_STATUS: Record<string, [string, string]> = {
  preparing: ['Preparing', 'En préparation'],
  ready: ['Ready to submit', 'Prêt à soumettre'],
  submitted: ['Submitted', 'Soumis'],
};

const ASSESSMENT_STATUS: Record<string, [string, string]> = {
  met: ['Met', 'Satisfait'],
  partly_met: ['Partly met', 'Partiellement satisfait'],
  not_met: ['Not met', 'Non satisfait'],
  not_evidenced: ['Not evidenced (gap)', 'Non prouvé (lacune)'],
  pending_verification: ['Pending verification', 'En attente de vérification'],
  not_applicable: ['Not applicable', 'Non applicable'],
  not_assessed: ['Not assessed', 'Non évalué'],
};

const MANDATORY_STATUS: Record<string, [string, string]> = {
  eligible: ['Eligible', 'Admissible'],
  missing_evidence: ['Missing evidence', 'Preuve manquante'],
  pending_verification: ['Pending verification', 'En attente de vérification'],
  mandatory_not_met: ['Mandatory not met', 'Critère obligatoire non satisfait'],
  not_assessed: ['Not assessed', 'Non évalué'],
};

const EVIDENCE_CONFIDENCE: Record<string, [string, string]> = {
  self_declared: ['Self-declared', 'Autodéclaré'],
  document_supplied: ['Document supplied', 'Document fourni'],
  independently_confirmed: ['Independently confirmed', 'Confirmé indépendamment'],
  unverified_registration: ['Unverified registration', 'Inscription non vérifiée'],
  none: ['No evidence', 'Aucune preuve'],
};

const REVIEWER_ROLE: Record<string, [string, string]> = {
  owner: ['Owner', 'Propriétaire'],
  chair: ['Chair', 'Président(e)'],
  evaluator: ['Evaluator', 'Évaluateur'],
  approver: ['Approver', 'Approbateur'],
  participant: ['Participant', 'Participant'],
  consensus: ['Panel consensus', 'Consensus du panel'],
};

const PANEL_MEMBER_STATUS: Record<string, [string, string]> = {
  assigned: ['Assigned', 'Affecté'],
  recused: ['Recused', 'Récusé'],
  replaced: ['Replaced', 'Remplacé'],
};

const CLARIFICATION_STATUS: Record<string, [string, string]> = {
  requested: ['Requested', 'Demandée'],
  responded: ['Responded', 'Répondue'],
  closed: ['Closed', 'Clôturée'],
  draft: ['Draft', 'Brouillon'],
  sent: ['Sent', 'Envoyée'],
  answered: ['Answered', 'Répondue'],
};

const CLARIFICATION_SCOPE: Record<string, [string, string]> = {
  evidence: ['Evidence', 'Preuve'],
  nominee: ['Nominee', 'Candidat'],
  document: ['Document', 'Document'],
  eligibility: ['Eligibility', 'Admissibilité'],
};

const REASSESSMENT_STATUS: Record<string, [string, string]> = {
  available: ['Available', 'Disponible'],
  opened: ['Open', 'Ouverte'],
  completed: ['Completed', 'Terminée'],
  dismissed: ['Dismissed', 'Écartée'],
};

const REPORT_STATUS: Record<string, [string, string]> = {
  none: ['No report', 'Aucun rapport'],
  draft: ['Draft', 'Brouillon'],
  approved: ['Approved', 'Approuvé'],
  superseded: ['Superseded', 'Remplacé'],
};

const DEADLINE_STATUS: Record<string, [string, string]> = {
  on_time: ['On time', 'Dans les délais'],
  late: ['Late', 'En retard'],
};

const EVALUATION_METHOD: Record<string, [string, string]> = {
  mandatory_then_weighted: ['Mandatory then weighted', 'Obligatoire puis pondéré'],
  staged_technical_financial: ['Staged technical & financial', 'Technique puis financier'],
  quality_cost: ['Quality and cost', 'Qualité et coût'],
};

const DECISION_TYPE: Record<string, [string, string]> = {
  shortlist_recommendation: ['Shortlist recommendation', 'Recommandation de présélection'],
  recommend_award: ['Recommend award', 'Recommandation d’attribution'],
  request_clarification: ['Request clarification', 'Demander une précision'],
  defer_decision: ['Defer decision', 'Reporter la décision'],
  reject: ['Reject', 'Rejeter'],
};

const REQUEST_STATUS: Record<string, [string, string]> = {
  pending: ['Pending', 'En attente'],
  responded: ['Responded', 'Répondu'],
  declined: ['Declined', 'Refusé'],
  requested: ['Requested', 'Demandé'],
  granted: ['Granted', 'Autorisé'],
};

const DOC_TYPE: Record<string, [string, string]> = {
  cv: ['CV', 'CV'],
  certificate: ['Certificate', 'Certificat'],
  registration: ['Registration', 'Inscription'],
  methodology: ['Methodology', 'Méthodologie'],
  work_plan: ['Work plan', 'Plan de travail'],
  deliverables: ['Deliverables', 'Livrables'],
  firm_profile: ['Firm profile', 'Profil du cabinet'],
  financial: ['Financial', 'Financier'],
  reference: ['Reference', 'Référence'],
  other: ['Other', 'Autre'],
};

export const labelAssignmentStatus = (lang: Language, v?: string) => mapLabel(lang, ASSIGNMENT_STATUS, v);
export const labelRubricStatus = (lang: Language, v?: string) => mapLabel(lang, RUBRIC_STATUS, v);
export const labelBidPrepStatus = (lang: Language, v?: string) => mapLabel(lang, BID_PREP_STATUS, v);
export const labelAssessmentStatus = (lang: Language, v?: string) => mapLabel(lang, ASSESSMENT_STATUS, v);
export const labelMandatoryStatus = (lang: Language, v?: string) => mapLabel(lang, MANDATORY_STATUS, v);
export const labelEvidenceConfidence = (lang: Language, v?: string) => mapLabel(lang, EVIDENCE_CONFIDENCE, v);
export const labelReviewerRole = (lang: Language, v?: string) => mapLabel(lang, REVIEWER_ROLE, v);
export const labelPanelMemberStatus = (lang: Language, v?: string) => mapLabel(lang, PANEL_MEMBER_STATUS, v);
export const labelClarificationStatus = (lang: Language, v?: string) => mapLabel(lang, CLARIFICATION_STATUS, v);
export const labelClarificationScope = (lang: Language, v?: string) => mapLabel(lang, CLARIFICATION_SCOPE, v);
export const labelReassessmentStatus = (lang: Language, v?: string) => mapLabel(lang, REASSESSMENT_STATUS, v);
export const labelReportStatus = (lang: Language, v?: string) => mapLabel(lang, REPORT_STATUS, v);
export const labelDeadlineStatus = (lang: Language, v?: string) => mapLabel(lang, DEADLINE_STATUS, v);
export const labelEvaluationMethod = (lang: Language, v?: string) => mapLabel(lang, EVALUATION_METHOD, v);
export const labelDecisionType = (lang: Language, v?: string) => mapLabel(lang, DECISION_TYPE, v);
export const labelRequestStatus = (lang: Language, v?: string) => mapLabel(lang, REQUEST_STATUS, v);
export const labelDocType = (lang: Language, v?: string) => mapLabel(lang, DOC_TYPE, v);
