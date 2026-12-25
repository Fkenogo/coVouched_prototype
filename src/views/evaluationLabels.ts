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
  revoked: ['Withdrawn', 'Retiré'],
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

const SOURCE_DOC_CATEGORY: Record<string, [string, string]> = {
  tor: ['Terms of Reference (TOR)', 'Termes de référence (TDR)'],
  procurement_instructions: ['Procurement instructions', 'Instructions de marché'],
  evaluation_schedule: ['Evaluation schedule', 'Grille d’évaluation'],
  amendment: ['Amendment / addendum', 'Amendement / addendum'],
  other: ['Supporting document', 'Document justificatif'],
};

const EXTRACTION_STATUS: Record<string, [string, string]> = {
  extracted: ['Extracted locally', 'Extrait localement'],
  partial: ['Partial extraction — verify', 'Extraction partielle — vérifier'],
  scanned_or_unreadable: ['Scanned / unreadable — enter manually', 'Numérisé / illisible — saisie manuelle'],
  empty: ['Empty file', 'Fichier vide'],
  unsupported: ['Unsupported format', 'Format non pris en charge'],
  failed: ['Extraction failed', 'Échec d’extraction'],
  manual: ['Manual entry', 'Saisie manuelle'],
};

const AMBIGUITY_FLAG: Record<string, [string, string]> = {
  missing_role_weight: ['Missing role weight', 'Poids du rôle manquant'],
  conflicting_role_weight: ['Conflicting role weights', 'Poids du rôle contradictoires'],
  missing_criterion_weight: ['Missing weight %', 'Pondération % manquante'],
  missing_max_points: ['Missing max points', 'Points max manquants'],
  missing_threshold: ['Missing threshold', 'Seuil manquant'],
  ambiguous_mandatory: ['Mandatory/scored unclear', 'Obligatoire/noté incertain'],
  missing_evidence_rule: ['Evidence rule missing', 'Preuve attendue manquante'],
  invalid_numeric_value: ['Invalid numeric value', 'Valeur numérique invalide'],
};

const REQUIREMENT_REVIEW_STATUS: Record<string, [string, string]> = {
  pending: ['Pending review', 'En attente de revue'],
  accepted: ['Accepted', 'Acceptée'],
  rejected: ['Rejected', 'Rejetée'],
  edited: ['Edited', 'Modifiée'],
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
export const labelSourceDocCategory = (lang: Language, v?: string) => mapLabel(lang, SOURCE_DOC_CATEGORY, v);
export const labelExtractionStatus = (lang: Language, v?: string) => mapLabel(lang, EXTRACTION_STATUS, v);
export const labelAmbiguityFlag = (lang: Language, v?: string) => mapLabel(lang, AMBIGUITY_FLAG, v);
const CRITERION_CATEGORY: Record<string, [string, string]> = {
  qualification: ['Qualification', 'Qualification'],
  registration: ['Registration', 'Inscription'],
  general_experience: ['General experience', 'Expérience générale'],
  specific_experience: ['Specific experience', 'Expérience spécifique'],
  sector_project: ['Sector / project', 'Secteur / projet'],
  firm_experience: ['Firm experience', 'Expérience du cabinet'],
  methodology: ['Methodology', 'Méthodologie'],
  work_plan: ['Work plan', 'Plan de travail'],
  deliverables: ['Deliverables', 'Livrables'],
};

const SCORING_RULE: Record<string, [string, string]> = {
  pass_fail: ['Pass / fail', 'Réussi / échec'],
  threshold_months: ['Minimum months threshold', 'Seuil minimum en mois'],
  points_scale: ['Points scale', 'Échelle de points'],
  weighted_score: ['Weighted score', 'Score pondéré'],
};

export const labelRequirementReviewStatus = (lang: Language, v?: string) => mapLabel(lang, REQUIREMENT_REVIEW_STATUS, v);
export const labelCriterionCategory = (lang: Language, v?: string) => mapLabel(lang, CRITERION_CATEGORY, v);
export const labelScoringRule = (lang: Language, v?: string) => mapLabel(lang, SCORING_RULE, v);
