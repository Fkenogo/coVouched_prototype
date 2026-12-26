import type { DemoState, PersonaId } from './types';
import type {
  AssignmentRecord,
  AssignmentShortlistEntry,
  BidExercise,
  BidSubmission,
  CriterionAssessment,
  EvidenceDocument,
  EvidenceReference,
  EvidenceSnapshot,
  EvidenceSnapshotItem,
  EvaluationState,
  Nominee,
  RubricCriterion,
  RubricRole,
  RubricVersion,
  SampleTorDocument,
} from './evaluationTypes';
import { captureInstitutionalSnapshot, createReportDraft } from './evaluation';

const Y = '2026-12-19';

function roles(): RubricRole[] {
  return [
    {
      id: 'role-tl',
      titleEn: 'Team Leader',
      titleFr: 'Chef d’équipe',
      keyExpertRef: 'Key Expert 1',
      kind: 'expert',
      weightPoints: 4,
      maxScore: 100,
      vacantTreatment: 'zero_contribution',
    },
    {
      id: 'role-log',
      titleEn: 'Cold-Chain Logistics Expert',
      titleFr: 'Expert logistique chaîne du froid',
      keyExpertRef: 'Key Expert 2',
      kind: 'expert',
      weightPoints: 3,
      maxScore: 100,
      vacantTreatment: 'zero_contribution',
    },
    {
      id: 'role-com',
      titleEn: 'Community Engagement & Safeguarding Specialist',
      titleFr: 'Spécialiste engagement communautaire et sauvegarde',
      keyExpertRef: 'Key Expert 3',
      kind: 'expert',
      weightPoints: 2,
      maxScore: 100,
      vacantTreatment: 'not_scored_requires_decision',
    },
    {
      id: 'role-firm',
      titleEn: 'Firm & Proposal',
      titleFr: 'Cabinet et proposition',
      keyExpertRef: 'Firm & proposal criteria',
      kind: 'firm',
      weightPoints: 3,
      maxScore: 100,
      vacantTreatment: 'zero_contribution',
    },
  ];
}

function criteria(): RubricCriterion[] {
  return [
    {
      id: 'c-tl-qual', roleId: 'role-tl', category: 'qualification', mandatory: true,
      titleEn: 'Team Leader qualification', titleFr: 'Qualification du chef d’équipe',
      descriptionEn: 'Master’s degree or equivalent in engineering, logistics, public health or a related field.',
      descriptionFr: 'Master ou équivalent en ingénierie, logistique, santé publique ou domaine connexe.',
      thresholdTextEn: 'Master’s or recognised equivalent', thresholdTextFr: 'Master ou équivalent reconnu',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Certified diploma and CV; credential confirmation where available.',
      acceptableEvidenceFr: 'Diplôme certifié et CV ; confirmation du titre le cas échéant.',
      sourceRef: { page: 'p. 4', section: '§3.1' },
      relevanceKeywords: ['master', 'engineering', 'logistics', 'public health'],
    },
    {
      id: 'c-tl-reg', roleId: 'role-tl', category: 'registration', mandatory: true,
      titleEn: 'Professional registration', titleFr: 'Inscription professionnelle',
      descriptionEn: 'Valid professional registration with the relevant national or regional body.',
      descriptionFr: 'Inscription professionnelle valide auprès de l’organisme national ou régional compétent.',
      thresholdTextEn: 'Current registration and verified scope', thresholdTextFr: 'Inscription en cours et portée vérifiée',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Registration certificate from the issuing body or verified register extract.',
      acceptableEvidenceFr: 'Certificat d’inscription de l’organisme émetteur ou extrait de registre vérifié.',
      sourceRef: { page: 'p. 4', section: '§3.2' },
      relevanceKeywords: ['registration', 'certificate', 'professional body'],
    },
    {
      id: 'c-tl-gen', roleId: 'role-tl', category: 'general_experience', mandatory: false,
      titleEn: 'General professional experience', titleFr: 'Expérience professionnelle générale',
      descriptionEn: 'Relevant professional experience calculated from qualifying date ranges.',
      descriptionFr: 'Expérience professionnelle pertinente calculée à partir des périodes admissibles.',
      minimumThresholdMonths: 24, thresholdTextEn: 'Minimum 24 months', thresholdTextFr: 'Minimum 24 mois',
      maxPoints: 40, weightPercent: 40, scoringRule: 'threshold_months',
      acceptableEvidenceEn: 'Work Passport records with qualifying dates; overlapping months count once.',
      acceptableEvidenceFr: 'Expériences du passeport avec dates admissibles ; les mois qui se chevauchent ne comptent qu’une fois.',
      sourceRef: { page: 'p. 5', section: '§3.3', quote: 'At least two years of relevant experience.' },
      relevanceKeywords: ['operations', 'logistics', 'programme', 'communications', 'engineering'],
    },
    {
      id: 'c-tl-spec', roleId: 'role-tl', category: 'specific_experience', mandatory: false,
      titleEn: 'Specific project leadership experience', titleFr: 'Expérience spécifique en direction de projet',
      descriptionEn: 'Demonstrated leadership of a comparable cold-chain, health logistics or feasibility assignment.',
      descriptionFr: 'Direction démontrée d’une mission comparable en chaîne du froid, logistique sanitaire ou faisabilité.',
      maxPoints: 40, weightPercent: 40, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Confirmed scope of leadership in a comparable assignment, not only a job title.',
      acceptableEvidenceFr: 'Portée confirmée de la direction sur une mission comparable, pas seulement un titre.',
      sourceRef: { page: 'p. 5', section: '§3.4' },
      relevanceKeywords: ['leadership', 'project lead', 'programme lead', 'cold-chain', 'supply chain', 'feasibility', 'logistics'],
    },
    {
      id: 'c-tl-sector', roleId: 'role-tl', category: 'sector_project', mandatory: false,
      titleEn: 'Relevant sector and regional experience', titleFr: 'Expérience sectorielle et régionale pertinente',
      descriptionEn: 'Health, logistics or public programme experience in the East African region.',
      descriptionFr: 'Expérience en santé, logistique ou programmes publics en Afrique de l’Est.',
      maxPoints: 20, weightPercent: 20, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Qualifying work records or proposal evidence in the relevant sector and region.',
      acceptableEvidenceFr: 'Expériences admissibles ou preuves de proposition dans le secteur et la région.',
      sourceRef: { page: 'p. 6', section: '§3.5' },
      relevanceKeywords: ['health', 'logistics', 'rwanda', 'burundi', 'uganda', 'kenya', 'east africa', 'humanitarian'],
    },
    {
      id: 'c-log-qual', roleId: 'role-log', category: 'qualification', mandatory: true,
      titleEn: 'Logistics Expert qualification', titleFr: 'Qualification de l’expert logistique',
      descriptionEn: 'Degree or equivalent in supply chain, engineering, pharmacy or public health logistics.',
      descriptionFr: 'Diplôme ou équivalent en chaîne d’approvisionnement, ingénierie, pharmacie ou logistique sanitaire.',
      thresholdTextEn: 'Degree or recognised equivalent', thresholdTextFr: 'Diplôme ou équivalent reconnu',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Certificate and CV.', acceptableEvidenceFr: 'Certificat et CV.',
      sourceRef: { page: 'p. 6', section: '§4.1' },
      relevanceKeywords: ['supply chain', 'logistics', 'pharmacy', 'degree'],
    },
    {
      id: 'c-log-reg', roleId: 'role-log', category: 'registration', mandatory: true,
      titleEn: 'Cold-chain competence registration', titleFr: 'Inscription en compétence chaîne du froid',
      descriptionEn: 'Current professional certification for cold-chain or health supply-chain practice.',
      descriptionFr: 'Certification professionnelle en cours pour la chaîne du froid ou l’approvisionnement sanitaire.',
      thresholdTextEn: 'Current certificate', thresholdTextFr: 'Certificat en cours de validité',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Certificate or verified registration record.', acceptableEvidenceFr: 'Certificat ou registre vérifié.',
      sourceRef: { page: 'p. 6', section: '§4.2' },
      relevanceKeywords: ['cold-chain', 'certification', 'registration'],
    },
    {
      id: 'c-log-gen', roleId: 'role-log', category: 'general_experience', mandatory: false,
      titleEn: 'General logistics experience', titleFr: 'Expérience logistique générale',
      descriptionEn: 'Relevant logistics and supply-chain experience from qualifying date ranges.',
      descriptionFr: 'Expérience pertinente en logistique et chaîne d’approvisionnement.',
      minimumThresholdMonths: 24, thresholdTextEn: 'Minimum 24 months', thresholdTextFr: 'Minimum 24 mois',
      maxPoints: 50, weightPercent: 50, scoringRule: 'threshold_months',
      acceptableEvidenceEn: 'Qualifying work records or verified alternative evidence.', acceptableEvidenceFr: 'Expériences admissibles ou preuves alternatives vérifiées.',
      sourceRef: { page: 'p. 7', section: '§4.3' },
      relevanceKeywords: ['logistics', 'supply chain', 'procurement', 'operations'],
    },
    {
      id: 'c-log-spec', roleId: 'role-log', category: 'specific_experience', mandatory: false,
      titleEn: 'Cold-chain or medical supply-chain experience', titleFr: 'Expérience chaîne du froid ou approvisionnement médical',
      descriptionEn: 'Specific experience in cold-chain, health commodity or medical supply-chain operations.',
      descriptionFr: 'Expérience spécifique en chaîne du froid, produits de santé ou approvisionnement médical.',
      maxPoints: 50, weightPercent: 50, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Confirmed scope in a comparable assignment.', acceptableEvidenceFr: 'Portée confirmée dans une mission comparable.',
      sourceRef: { page: 'p. 7', section: '§4.4' },
      relevanceKeywords: ['cold-chain', 'medical', 'health commodity', 'supply', 'logistics', 'pharmacy'],
    },
    {
      id: 'c-com-qual', roleId: 'role-com', category: 'qualification', mandatory: true,
      titleEn: 'Community specialist qualification', titleFr: 'Qualification du spécialiste communautaire',
      descriptionEn: 'Degree or equivalent in social sciences, communications, public health or related field.',
      descriptionFr: 'Diplôme ou équivalent en sciences sociales, communication, santé publique ou domaine connexe.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Certificate and CV.', acceptableEvidenceFr: 'Certificat et CV.',
      sourceRef: { page: 'p. 7', section: '§5.1' },
      relevanceKeywords: ['communications', 'social sciences', 'public health', 'degree'],
    },
    {
      id: 'c-com-spec', roleId: 'role-com', category: 'specific_experience', mandatory: false,
      titleEn: 'Community engagement and safeguarding experience', titleFr: 'Expérience engagement communautaire et sauvegarde',
      descriptionEn: 'Evidence of community engagement, inclusive consultation or safeguarding practice.',
      descriptionFr: 'Preuve d’engagement communautaire, de consultation inclusive ou de sauvegarde.',
      maxPoints: 60, weightPercent: 60, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Confirmed records or documents showing direct scope.', acceptableEvidenceFr: 'Expériences ou documents confirmés montrant la portée directe.',
      sourceRef: { page: 'p. 8', section: '§5.2' },
      relevanceKeywords: ['community', 'safeguarding', 'communication', 'outreach', 'stakeholder', 'engagement'],
    },
    {
      id: 'c-com-sector', roleId: 'role-com', category: 'sector_project', mandatory: false,
      titleEn: 'Regional community programme experience', titleFr: 'Expérience régionale en programme communautaire',
      descriptionEn: 'Community programme delivery in the Great Lakes region.',
      descriptionFr: 'Livraison de programmes communautaires dans la région des Grands Lacs.',
      maxPoints: 40, weightPercent: 40, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Work records or proposal evidence.', acceptableEvidenceFr: 'Expériences ou preuves de proposition.',
      sourceRef: { page: 'p. 8', section: '§5.3' },
      relevanceKeywords: ['health', 'community', 'rwanda', 'burundi', 'uganda', 'kenya', 'education'],
    },
    {
      id: 'c-firm-compliance', roleId: 'role-firm', category: 'deliverables', mandatory: true,
      titleEn: 'Complete submission and signed declaration', titleFr: 'Soumission complète et déclaration signée',
      descriptionEn: 'Administrative completeness, signed declaration and required annexes.',
      descriptionFr: 'Complétude administrative, déclaration signée et annexes requises.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Complete submitted package.', acceptableEvidenceFr: 'Dossier soumis complet.',
      sourceRef: { page: 'p. 2', section: '§1.6' },
      relevanceKeywords: ['declaration', 'compliance'],
    },
    {
      id: 'c-firm-exp', roleId: 'role-firm', category: 'firm_experience', mandatory: false,
      titleEn: 'Comparable firm experience', titleFr: 'Expérience comparable du cabinet',
      descriptionEn: 'Firm experience on comparable assignments. Passport evidence does not prove firm capability.',
      descriptionFr: 'Expérience du cabinet sur des missions comparables. Le passeport ne prouve pas la capacité du cabinet.',
      maxPoints: 30, weightPercent: 30, scoringRule: 'weighted_score',
      acceptableEvidenceEn: 'Firm profile, contracts or references.', acceptableEvidenceFr: 'Profil du cabinet, contrats ou références.',
      sourceRef: { page: 'p. 8', section: '§6.1' },
      relevanceKeywords: ['firm', 'reference', 'contract'],
    },
    {
      id: 'c-firm-meth', roleId: 'role-firm', category: 'methodology', mandatory: false,
      titleEn: 'Technical methodology', titleFr: 'Méthodologie technique',
      descriptionEn: 'Clarity, soundness and feasibility of the proposed methodology.',
      descriptionFr: 'Clarté, solidité et faisabilité de la méthodologie proposée.',
      maxPoints: 30, weightPercent: 30, scoringRule: 'weighted_score',
      acceptableEvidenceEn: 'Methodology narrative.', acceptableEvidenceFr: 'Note méthodologique.',
      sourceRef: { page: 'p. 9', section: '§6.2' },
      relevanceKeywords: ['methodology'],
    },
    {
      id: 'c-firm-plan', roleId: 'role-firm', category: 'work_plan', mandatory: false,
      titleEn: 'Work plan and schedule', titleFr: 'Plan de travail et calendrier',
      descriptionEn: 'Realistic work plan, milestones and level of effort.',
      descriptionFr: 'Plan de travail réaliste, jalons et charge de travail.',
      maxPoints: 20, weightPercent: 20, scoringRule: 'weighted_score',
      acceptableEvidenceEn: 'Work plan and schedule.', acceptableEvidenceFr: 'Plan de travail et calendrier.',
      sourceRef: { page: 'p. 9', section: '§6.3' },
      relevanceKeywords: ['work plan', 'schedule'],
    },
    {
      id: 'c-firm-deliv', roleId: 'role-firm', category: 'deliverables', mandatory: false,
      titleEn: 'Deliverables and quality assurance', titleFr: 'Livrables et assurance qualité',
      descriptionEn: 'Clear deliverables and quality assurance arrangements.',
      descriptionFr: 'Livrables clairs et dispositif d’assurance qualité.',
      maxPoints: 20, weightPercent: 20, scoringRule: 'weighted_score',
      acceptableEvidenceEn: 'Deliverables schedule and QA arrangements.', acceptableEvidenceFr: 'Calendrier des livrables et dispositions d’assurance qualité.',
      sourceRef: { page: 'p. 10', section: '§6.4' },
      relevanceKeywords: ['deliverables', 'quality'],
    },
  ];
}

function roleCriteriaForNtp(): RubricCriterion[] {
  return [
    {
      id: 'c-role-qual', roleId: 'role-ops', category: 'qualification', mandatory: true,
      titleEn: 'Degree or equivalent field qualification', titleFr: 'Diplôme ou qualification de terrain équivalente',
      descriptionEn: 'Degree or recognised equivalent in operations, logistics, health or social sciences.',
      descriptionFr: 'Diplôme ou équivalent reconnu en opérations, logistique, santé ou sciences sociales.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Certificate or verified credential.', acceptableEvidenceFr: 'Certificat ou titre vérifié.',
      sourceRef: { section: 'Role profile §2', page: 'p. 1' },
      relevanceKeywords: ['degree', 'operations', 'logistics'],
    },
    {
      id: 'c-role-reg', roleId: 'role-ops', category: 'registration', mandatory: true,
      titleEn: 'Professional registration or field certification', titleFr: 'Inscription professionnelle ou certification de terrain',
      descriptionEn: 'Current relevant registration or recognised field certification.',
      descriptionFr: 'Inscription pertinente en cours ou certification de terrain reconnue.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Registration or certificate from the issuing body.', acceptableEvidenceFr: 'Inscription ou certificat de l’organisme émetteur.',
      sourceRef: { section: 'Role profile §3', page: 'p. 1' },
      relevanceKeywords: ['registration', 'certification'],
    },
    {
      id: 'c-role-gen', roleId: 'role-ops', category: 'general_experience', mandatory: false,
      titleEn: 'Relevant operations experience', titleFr: 'Expérience pertinente en opérations',
      descriptionEn: 'Operations or programme experience calculated from qualifying date ranges.',
      descriptionFr: 'Expérience en opérations ou programmes calculée à partir des périodes admissibles.',
      minimumThresholdMonths: 24, thresholdTextEn: 'Minimum 24 months', thresholdTextFr: 'Minimum 24 mois',
      maxPoints: 40, weightPercent: 40, scoringRule: 'threshold_months',
      acceptableEvidenceEn: 'Work Passport records or alternative evidence.', acceptableEvidenceFr: 'Expériences du passeport ou preuves alternatives.',
      sourceRef: { section: 'Role profile §4', page: 'p. 2' },
      relevanceKeywords: ['operations', 'programme', 'logistics', 'community', 'field', 'communications'],
    },
    {
      id: 'c-role-spec', roleId: 'role-ops', category: 'specific_experience', mandatory: false,
      titleEn: 'Specific field operations and stakeholder coordination', titleFr: 'Opérations de terrain et coordination des parties prenantes',
      descriptionEn: 'Direct experience coordinating field operations, logistics or community stakeholders.',
      descriptionFr: 'Expérience directe de coordination des opérations de terrain, de la logistique ou des parties prenantes.',
      maxPoints: 40, weightPercent: 40, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Confirmed scope or supporting documents; a title alone is not enough.', acceptableEvidenceFr: 'Portée confirmée ou documents ; un titre seul ne suffit pas.',
      sourceRef: { section: 'Role profile §5', page: 'p. 2' },
      relevanceKeywords: ['operations', 'logistics', 'community', 'field', 'stakeholder', 'programme', 'outreach'],
    },
    {
      id: 'c-role-sector', roleId: 'role-ops', category: 'sector_project', mandatory: false,
      titleEn: 'Regional health or community programme exposure', titleFr: 'Exposition régionale santé ou programme communautaire',
      descriptionEn: 'Relevant regional programme or community health experience.',
      descriptionFr: 'Expérience régionale pertinente en programme ou santé communautaire.',
      maxPoints: 20, weightPercent: 20, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Work records or documents.', acceptableEvidenceFr: 'Expériences ou documents.',
      sourceRef: { section: 'Role profile §6', page: 'p. 2' },
      relevanceKeywords: ['health', 'community', 'rwanda', 'burundi', 'uganda', 'kenya', 'education'],
    },
  ];
}

function ntpRoles(): RubricRole[] {
  return [
    {
      id: 'role-ops',
      titleEn: 'Regional Programme Operations Officer',
      titleFr: 'Chargé régional des opérations de programme',
      keyExpertRef: 'Employer role',
      kind: 'expert',
      weightPoints: 4,
      maxScore: 100,
      vacantTreatment: 'not_scored_requires_decision',
    },
  ];
}

function hrRoles(): RubricRole[] {
  return [
    {
      id: 'role-hr-comms',
      titleEn: 'Communications & Outreach Officer',
      titleFr: 'Chargé de communication et sensibilisation',
      keyExpertRef: 'Vacancy 1',
      kind: 'expert',
      weightPoints: 5,
      maxScore: 100,
      vacantTreatment: 'not_scored_requires_decision',
    },
  ];
}

function roleCriteriaForHr(): RubricCriterion[] {
  return [
    {
      id: 'c-hr-qual', roleId: 'role-hr-comms', category: 'qualification', mandatory: true,
      titleEn: 'Degree in communications, public health or related field',
      titleFr: 'Diplôme en communication, santé publique ou domaine connexe',
      descriptionEn: 'Recognised degree or equivalent qualification relevant to communications and outreach.',
      descriptionFr: 'Diplôme reconnu ou qualification équivalente pertinente pour la communication et la sensibilisation.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Degree certificate or verified qualification credential.',
      acceptableEvidenceFr: 'Diplôme ou titre de qualification vérifié.',
      sourceRef: { section: 'Role profile §2', page: 'p. 1' },
      relevanceKeywords: ['degree', 'communications', 'public health', 'communication', 'santé publique'],
    },
    {
      id: 'c-hr-gen', roleId: 'role-hr-comms', category: 'general_experience', mandatory: false,
      titleEn: 'Relevant communications or programme experience',
      titleFr: 'Expérience pertinente en communication ou programmes',
      descriptionEn: 'Relevant elapsed professional experience calculated from qualifying date ranges; overlapping periods count once.',
      descriptionFr: 'Expérience professionnelle écoulée calculée à partir des périodes admissibles ; les chevauchements comptent une fois.',
      minimumThresholdMonths: 24, thresholdTextEn: 'Minimum 24 months', thresholdTextFr: 'Minimum 24 mois',
      maxPoints: 35, weightPercent: 35, scoringRule: 'threshold_months',
      acceptableEvidenceEn: 'Work Passport records or alternative evidence.', acceptableEvidenceFr: 'Expériences du passeport ou preuves alternatives.',
      sourceRef: { section: 'Role profile §3', page: 'p. 1' },
      relevanceKeywords: ['communications', 'programme', 'outreach', 'community', 'field'],
    },
    {
      id: 'c-hr-spec', roleId: 'role-hr-comms', category: 'specific_experience', mandatory: false,
      titleEn: 'Stakeholder engagement and campaign delivery',
      titleFr: 'Engagement des parties prenantes et livraison de campagnes',
      descriptionEn: 'Direct experience delivering stakeholder engagement, editorial content or outreach campaigns.',
      descriptionFr: 'Expérience directe de l’engagement des parties prenantes, de contenus éditoriaux ou de campagnes de sensibilisation.',
      maxPoints: 40, weightPercent: 40, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Confirmed scope or supporting documents; a title alone is not enough.', acceptableEvidenceFr: 'Portée confirmée ou documents ; un titre seul ne suffit pas.',
      sourceRef: { section: 'Role profile §4', page: 'p. 2' },
      relevanceKeywords: ['stakeholder', 'communications', 'outreach', 'campaign', 'editorial', 'community', 'bilingual'],
    },
    {
      id: 'c-hr-sector', roleId: 'role-hr-comms', category: 'sector_project', mandatory: false,
      titleEn: 'Great Lakes health or development communications exposure',
      titleFr: 'Exposition communication santé ou développement dans les Grands Lacs',
      descriptionEn: 'Regional public health, development or community programme exposure.',
      descriptionFr: 'Exposition régionale en santé publique, développement ou programmes communautaires.',
      maxPoints: 25, weightPercent: 25, scoringRule: 'points_scale',
      acceptableEvidenceEn: 'Work records or supporting documents.', acceptableEvidenceFr: 'Expériences ou documents justificatifs.',
      sourceRef: { section: 'Role profile §5', page: 'p. 2' },
      relevanceKeywords: ['health', 'community', 'rwanda', 'burundi', 'uganda', 'kenya', 'development'],
    },
  ];
}

/** EV-001 walkthrough: the Cedar communications rubric plus a mandatory registration and a longer threshold. */
function roleCriteriaForEvDemo(): RubricCriterion[] {
  const [qual, general, specific, sector] = roleCriteriaForHr();
  return [
    { ...qual, id: 'c-ev-qual' },
    {
      id: 'c-ev-reg', roleId: 'role-hr-comms', category: 'registration', mandatory: true,
      titleEn: 'Current professional practitioner registration',
      titleFr: 'Inscription professionnelle de praticien en cours',
      descriptionEn: 'Synthetic requirement. Scope and validity must be confirmed with the issuing body.',
      descriptionFr: 'Exigence synthétique. La portée et la validité doivent être confirmées auprès de l’émetteur.',
      maxPoints: 100, weightPercent: 0, scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Confirmed registration.', acceptableEvidenceFr: 'Inscription confirmée.',
      sourceRef: { section: 'Role profile §2', page: 'p. 1' },
      relevanceKeywords: ['practitioner', 'registration'],
    },
    { ...general, id: 'c-ev-gen', minimumThresholdMonths: 48, thresholdTextEn: 'Minimum 48 months', thresholdTextFr: 'Minimum 48 mois' },
    { ...specific, id: 'c-ev-spec' },
    { ...sector, id: 'c-ev-sector' },
  ];
}

function ntpClientRoles(): RubricRole[] {
  return [
    {
      id: 'role-ops',
      titleEn: 'Regional Programme Operations Officer',
      titleFr: 'Chargé régional des opérations de programme',
      keyExpertRef: 'Client vacancy',
      kind: 'expert',
      weightPoints: 4,
      maxScore: 100,
      vacantTreatment: 'not_scored_requires_decision',
    },
  ];
}

/** Positions for the communications campaign. Ids are kept so earlier nominations still resolve. */
function campaignRoles(): RubricRole[] {
  const role = (id: string, titleEn: string, titleFr: string, keyExpertRef: string, weightPoints: number): RubricRole =>
    ({ id, titleEn, titleFr, keyExpertRef, kind: 'expert', weightPoints, maxScore: 100, vacantTreatment: 'not_scored_requires_decision' });
  return [
    role('role-tl', 'Communications Team Lead', 'Chef d’équipe communication', 'Key Expert 1', 40),
    role('role-log', 'Supply Chain Communications Specialist', 'Spécialiste communication logistique', 'Key Expert 2', 35),
    role('role-com', 'Community Engagement Specialist', 'Spécialiste engagement communautaire', 'Key Expert 3', 25),
  ];
}

function campaignCriteria(): RubricCriterion[] {
  const c = (id: string, roleId: string, category: RubricCriterion['category'], mandatory: boolean, titleEn: string, titleFr: string, weightPercent: number, keywords: string[], months?: number): RubricCriterion => ({
    id, roleId, category, mandatory, titleEn, titleFr, descriptionEn: titleEn, descriptionFr: titleFr,
    maxPoints: 100, weightPercent, scoringRule: months ? 'threshold_months' : 'weighted_score', minimumThresholdMonths: months,
    acceptableEvidenceEn: 'Dated Work Passport records or qualification copies.', acceptableEvidenceFr: 'Expériences datées ou copies de diplômes.',
    sourceRef: { section: '§3 Team', quote: titleEn }, relevanceKeywords: keywords, keywordMinimum: 1,
    minimumDegreeLevel: category === 'qualification' ? 1 : undefined,
  });
  return [
    c('c-tl-qual', 'role-tl', 'qualification', true, 'Bachelor degree in communications or public health', 'Licence en communication ou santé publique', 30, ['communications', 'public health']),
    c('c-tl-spec', 'role-tl', 'specific_experience', true, 'At least 5 years of experience in communications', 'Au moins 5 ans d’expérience en communication', 50, ['communications', 'communication'], 60),
    c('c-tl-gen', 'role-tl', 'general_experience', false, 'At least 8 years of professional experience', 'Au moins 8 ans d’expérience professionnelle', 20, [], 96),
    c('c019-log-exp', 'role-log', 'specific_experience', true, 'At least 3 years of experience in logistics or supply communications', 'Au moins 3 ans d’expérience en logistique ou communication logistique', 100, ['logistics', 'supply'], 36),
    c('c019-com-exp', 'role-com', 'specific_experience', true, 'At least 2 years of experience in community outreach', 'Au moins 2 ans d’expérience en sensibilisation communautaire', 100, ['community', 'outreach'], 24),
  ];
}

function rubric(
  id: string,
  assignmentId: string,
  roleList: RubricRole[],
  criterionList: RubricCriterion[],
  status: RubricVersion['status'],
  version = 1
): RubricVersion {
  return {
    id,
    assignmentId,
    version,
    status,
    createdAt: '2026-12-01',
    createdBy: 'buyer',
    approvedAt: status === 'approved' ? '2026-12-01' : undefined,
    approvedBy: status === 'approved' ? 'buyer' : undefined,
    lockedAt: status === 'approved' ? '2026-12-01' : undefined,
    roundingDecimals: 2,
    roles: roleList,
    criteria: criterionList,
    amendments: [],
  };
}

function assignment(partial: Partial<AssignmentRecord> & Pick<AssignmentRecord, 'id' | 'reference' | 'titleEn' | 'titleFr' | 'buyerOrgId' | 'ownerPersonId'>): AssignmentRecord {
  return {
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    authorisedParticipantIds: [partial.ownerPersonId],
    createdAt: '2026-12-01',
    updatedAt: Y,
    submissionsDeadline: '2026-12-12',
    clarificationDeadline: '2026-12-24',
    torTitle: 'Terms of Reference (synthetic)',
    torText: 'Synthetic terms of reference. No real procurement document is used.',
    torSourceDoc: 'Synthetic TOR — Evaluation Engine sample',
    submissionInstructions: 'Submit one authorised snapshot per bidder through the private bid workspace.',
    stageDescriptionEn: 'Synthetic procurement evaluation stage.',
    stageDescriptionFr: 'Étape synthétique d’évaluation des offres.',
    status: 'draft',
    rubricVersions: [],
    panel: [],
    clarifications: [],
    financialGate: {
      restricted: false,
      openingStage: 'not_applicable',
      conditionsEn: 'Financial evaluation does not apply to this assignment.',
      conditionsFr: 'L’évaluation financière ne s’applique pas à cette mission.',
    },
    rules: {
      lateSubmissionsAllowed: false,
      clarificationsAllowed: true,
      nomineeReplacementBeforeDeadlineOnly: true,
      postDeadlineDocumentReplacement: false,
    },
    decisions: [],
    statusHistory: [{ status: 'draft', at: '2026-12-01', by: partial.ownerPersonId }],
    ...partial,
  };
}

export function createInitialEvaluationState(): EvaluationState {
  const glpaRoleList = roles();
  const glpaCriteria = criteria();
  const rubricFeasibility = rubric(
    'rubric-asg-glpa-feasibility-v1',
    'asg-glpa-feasibility',
    glpaRoleList,
    glpaCriteria,
    'approved'
  );
  const rubric019 = rubric(
    'rubric-asg-glpa-2026-019-v1',
    'asg-glpa-2026-019',
    campaignRoles(),
    campaignCriteria(),
    'approved'
  );
  const rubric007 = rubric(
    'rubric-asg-glpa-2026-007-v1',
    'asg-glpa-2026-007',
    roles(),
    criteria(),
    'approved'
  );
  const rubric021 = rubric(
    'rubric-asg-glpa-2026-021-v1',
    'asg-glpa-2026-021',
    [],
    [],
    'draft'
  );
  const rubricNtp = rubric(
    'rubric-asg-northfield-role-v1',
    'asg-northfield-role',
    ntpRoles(),
    roleCriteriaForNtp(),
    'approved'
  );
  const rubricHr = rubric(
    'rubric-asg-cedar-hr-001-v1',
    'asg-cedar-hr-001',
    hrRoles(),
    roleCriteriaForHr(),
    'approved'
  );
  const rubricEvDemo = rubric(
    'rubric-asg-cedar-ev-demo-v1',
    'asg-cedar-ev-demo',
    hrRoles(),
    roleCriteriaForEvDemo(),
    'approved'
  );
  const rubricNtpClient = rubric(
    'rubric-asg-northfield-client-001-v1',
    'asg-northfield-client-001',
    ntpClientRoles(),
    roleCriteriaForNtp(),
    'approved'
  );

  const sampleTorDocuments: SampleTorDocument[] = [
    {
      id: 'tor-feasibility',
      titleEn: 'TOR — Regional Cold-Chain Feasibility Study',
      titleFr: 'TDR — Étude de faisabilité chaîne du froid régionale',
      summaryEn: 'Synthetic six-page TOR with three expert roles, firm/proposal criteria and a restricted financial stage.',
      summaryFr: 'TDR synthétique de six pages avec trois rôles d’experts, des critères cabinet/proposition et une étape financière restreinte.',
      sourceLabel: 'Synthetic_TOR_GLPA-2026-014_EN.pdf',
      proposedRoles: roles(),
      sections: [
        { reference: '§1.6 p. 2', textEn: 'Bidders submit a complete package with signed declaration and required annexes.', textFr: 'Les soumissionnaires soumettent un dossier complet avec déclaration signée et annexes requises.' },
        { reference: '§3.1 p. 4', textEn: 'Team Leader requires a Master’s degree or recognised equivalent.', textFr: 'Le chef d’équipe exige un Master ou équivalent reconnu.' },
        { reference: '§3.3 p. 5', textEn: 'At least two years of relevant professional experience.', textFr: 'Au moins deux ans d’expérience professionnelle pertinente.' },
        { reference: '§4.2 p. 6', textEn: 'Cold-chain expert registration must be current.', textFr: 'L’inscription de l’expert chaîne du froid doit être en cours de validité.' },
        { reference: '§6 p. 8–10', textEn: 'Firm and proposal criteria cover comparable experience, methodology, work plan and deliverables.', textFr: 'Les critères cabinet et proposition couvrent l’expérience comparable, la méthodologie, le plan de travail et les livrables.' },
        { reference: '§8 p. 12', textEn: 'Financial envelopes remain sealed until the technical evaluation is approved.', textFr: 'Les enveloppes financières restent scellées jusqu’à l’approbation de l’évaluation technique.' },
      ],
      proposedRequirements: criteria(),
    },
    {
      id: 'tor-recruitment-role',
      titleEn: 'Role profile — Regional Programme Operations Officer',
      titleFr: 'Profil de poste — Chargé régional des opérations de programme',
      summaryEn: 'Synthetic employer role profile with mandatory qualification, registration and scored experience criteria.',
      summaryFr: 'Profil d’employeur synthétique avec qualification et inscription obligatoires et critères d’expérience notés.',
      sourceLabel: 'Synthetic_Role_NTP-EMP-2026-04.pdf',
      proposedRoles: ntpRoles(),
      sections: [
        { reference: 'Role profile §2 p. 1', textEn: 'Degree or recognised equivalent field qualification.', textFr: 'Diplôme ou qualification de terrain équivalente reconnue.' },
        { reference: 'Role profile §3 p. 1', textEn: 'Current professional registration or recognised field certification.', textFr: 'Inscription professionnelle en cours ou certification de terrain reconnue.' },
        { reference: 'Role profile §4 p. 2', textEn: 'At least 24 months of relevant operations experience.', textFr: 'Au moins 24 mois d’expérience pertinente en opérations.' },
      ],
      proposedRequirements: roleCriteriaForNtp(),
    },
  ];

  const assignments: AssignmentRecord[] = [
    assignment({
      id: 'asg-glpa-feasibility',
      reference: 'GLPA-2026-014',
      titleEn: 'Great Lakes Regional Cold-Chain Feasibility Study',
      titleFr: 'Étude de faisabilité régionale de la chaîne du froid',
      buyerOrgId: 'org-glpa',
      ownerPersonId: 'buyer',
      procurementType: 'technical_consultancy',
      evaluationMethod: 'staged_technical_financial',
      authorisedParticipantIds: ['buyer', 'buyer-evaluator', 'buyer-approver'],
      submissionsDeadline: '2026-12-12',
      clarificationDeadline: '2026-12-24',
      torTitle: 'TOR — Regional Cold-Chain Feasibility Study (v1)',
      torText: 'Synthetic TOR: evaluate three expert roles and firm/proposal criteria for a regional cold-chain feasibility study. Financial envelopes remain sealed until technical approval.',
      torSourceDoc: 'Synthetic_TOR_GLPA-2026-014_EN.pdf',
      sourceDocuments: [
        {
          id: 'srcdoc-glpa-014-sample',
          assignmentId: 'asg-glpa-feasibility',
          name: 'Synthetic_TOR_GLPA-2026-014_EN.pdf',
          category: 'tor',
          format: 'pdf',
          version: 1,
          sizeBytes: 4280,
          uploadedAt: '2026-12-01',
          uploadedByPersonId: 'buyer',
          extractionStatus: 'extracted',
          extractionNoteEn: 'Seeded synthetic sample TOR document for interactive citation previews.',
          extractionNoteFr: 'TDR synthétique d’exemple pour l’aperçu interactif des citations.',
          extractedText:
            '--- Page 4 ---\n§3.1 Team Leader qualification: Master’s degree or recognised equivalent.\n§3.2 Professional registration: Current registration with relevant national or regional body.\n--- Page 5 ---\n§3.3 General professional experience: Minimum 24 months of relevant experience.\n§3.4 Specific project leadership experience on comparable cold-chain or feasibility assignments.\n--- Page 6 ---\n§4.2 Cold-chain competence registration: Current certificate required.\n--- Page 8 ---\n§6 Firm & Proposal: Comparable firm experience, methodology, work plan and deliverables.\n--- Page 12 ---\n§8 Financial envelopes remain sealed until technical evaluation is approved.',
          sections: [
            { pageNumber: 4, section: '§3.1–3.2', text: 'Team Leader qualification and professional registration.' },
            { pageNumber: 5, section: '§3.3–3.4', text: 'General experience (minimum 24 months) and specific project leadership.' },
            { pageNumber: 6, section: '§4.2', text: 'Cold-chain competence registration.' },
            { pageNumber: 8, section: '§6', text: 'Firm and proposal criteria.' },
            { pageNumber: 12, section: '§8', text: 'Sealed financial envelopes.' },
          ],
          isSample: true,
        },
      ],
      status: 'evaluation',
      rubricVersions: [rubricFeasibility],
      activeRubricVersionId: rubricFeasibility.id,
      panel: [
        { id: 'panel-glpa-buyer', assignmentId: 'asg-glpa-feasibility', personId: 'buyer', panelRole: 'chair', status: 'assigned', assignedAt: '2026-12-01' },
        { id: 'panel-glpa-evaluator', assignmentId: 'asg-glpa-feasibility', personId: 'buyer-evaluator', panelRole: 'evaluator', status: 'assigned', assignedAt: '2026-12-02' },
        { id: 'panel-glpa-approver', assignmentId: 'asg-glpa-feasibility', personId: 'buyer-approver', panelRole: 'approver', status: 'assigned', assignedAt: '2026-12-02' },
      ],
      clarifications: [
        {
          id: 'clar-glpa-014-1',
          assignmentId: 'asg-glpa-feasibility',
          submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
          nominationId: 'nom-kigali-tl',
          scope: 'evidence',
          question: 'Please confirm the issuing body and registration number for Grace Mutesi’s professional registration. The submitted certificate is self-declared.',
          requestedByPersonId: 'buyer',
          requestedAt: '2026-12-16',
          allowed: true,
          ruleReasonEn: 'Permitted clarification of evidence; original submission and snapshot preserved.',
          ruleReasonFr: 'Précision autorisée sur les preuves ; soumission et instantané originaux conservés.',
          status: 'requested',
          preservesOriginal: true,
        },
        {
          id: 'clar-glpa-014-2',
          assignmentId: 'asg-glpa-feasibility',
          submissionId: 'sub-org-nyanza-asg-glpa-feasibility-v1',
          scope: 'nominee',
          question: 'Confirm whether a cold-chain registration certificate exists for Emmanuel Habimana.',
          requestedByPersonId: 'buyer',
          requestedAt: '2026-12-15',
          allowed: true,
          ruleReasonEn: 'Permitted clarification; no new mandatory document accepted after deadline unless rules allow.',
          ruleReasonFr: 'Précision autorisée ; aucun nouveau document obligatoire accepté après la date limite sauf règle contraire.',
          status: 'responded',
          responseText: 'No registration certificate is available at this time; nominee withdrew that claim.',
          respondedByPersonId: 'buyer',
          respondedAt: '2026-12-16',
          preservesOriginal: true,
        },
      ],
      financialGate: {
        restricted: true,
        openingStage: 'restricted',
        conditionsEn: 'Financial envelopes stay sealed until the technical evaluation and consensus are approved by the chair.',
        conditionsFr: 'Les enveloppes financières restent scellées jusqu’à l’approbation technique et au consensus par la présidence.',
      },
      stageDescriptionEn: 'Evaluation stage: independent assessments and consensus are in progress; financial envelopes remain sealed.',
      stageDescriptionFr: 'Étape d’évaluation : évaluations indépendantes et consensus en cours ; les enveloppes financières restent scellées.',
      statusHistory: [
        { status: 'draft', at: '2026-12-01', by: 'buyer' },
        { status: 'approved', at: '2026-12-01', by: 'buyer', reason: 'Approved rubric v1' },
        { status: 'receiving_submissions', at: '2026-12-02', by: 'buyer' },
        { status: 'evaluation', at: '2026-12-13', by: 'buyer', reason: 'Two on-time submissions received' },
      ],
    }),
    assignment({
      id: 'asg-glpa-2026-019',
      reference: 'GLPA-2026-019',
      titleEn: 'Regional Health Supply Chain Communications Campaign',
      titleFr: 'Campagne régionale de communication sur la chaîne d’approvisionnement sanitaire',
      buyerOrgId: 'org-glpa',
      ownerPersonId: 'buyer',
      authorisedParticipantIds: ['buyer'],
      procurementType: 'technical_consultancy',
      evaluationMethod: 'staged_technical_financial',
      submissionsDeadline: '2027-01-15',
      clarificationDeadline: '2027-02-01',
      status: 'receiving_submissions',
      rubricVersions: [rubric019],
      activeRubricVersionId: rubric019.id,
      panel: [{ id: 'panel-glpa-019-buyer', assignmentId: 'asg-glpa-2026-019', personId: 'buyer', panelRole: 'chair', status: 'assigned', assignedAt: '2026-12-05' }],
      financialGate: {
        restricted: true,
        openingStage: 'restricted',
        conditionsEn: 'Financial envelopes remain sealed until technical evaluation is approved.',
        conditionsFr: 'Les enveloppes financières restent scellées jusqu’à l’approbation de l’évaluation technique.',
      },
      stageDescriptionEn: 'Receiving submissions: invited bidders prepare authorised snapshots.',
      stageDescriptionFr: 'Réception des offres : les soumissionnaires invités préparent leurs instantanés autorisés.',
      statusHistory: [
        { status: 'draft', at: '2026-12-05', by: 'buyer' },
        { status: 'approved', at: '2026-12-05', by: 'buyer' },
        { status: 'receiving_submissions', at: '2026-12-06', by: 'buyer' },
      ],
    }),
    assignment({
      id: 'asg-glpa-2026-007',
      reference: 'GLPA-2026-007',
      titleEn: 'Kivu Basin Water Utility Business Model Review',
      titleFr: 'Revue du modèle économique du service des eaux du bassin du Kivu',
      buyerOrgId: 'org-glpa',
      ownerPersonId: 'buyer',
      authorisedParticipantIds: ['buyer', 'buyer-approver'],
      procurementType: 'staged_utility_review',
      evaluationMethod: 'quality_cost',
      submissionsDeadline: '2027-02-10',
      clarificationDeadline: '2027-03-01',
      status: 'approved',
      torTitle: 'TOR — Water Utility Business Model Review (v1)',
      torText: 'Synthetic TOR for a staged quality-and-cost review of consulting firms and proposals.',
      torSourceDoc: 'Synthetic_TOR_GLPA-2026-007_EN.pdf',
      rubricVersions: [rubric007],
      activeRubricVersionId: rubric007.id,
      financialGate: {
        restricted: true,
        openingStage: 'restricted',
        conditionsEn: 'Financial evaluation opens only after the technical stage is approved.',
        conditionsFr: 'L’évaluation financière ne s’ouvre qu’après l’approbation de l’étape technique.',
      },
      stageDescriptionEn: 'Approved: rubric locked; ready to open submissions.',
      stageDescriptionFr: 'Approuvée : grille verrouillée ; prête à ouvrir les soumissions.',
      statusHistory: [
        { status: 'draft', at: '2026-11-28', by: 'buyer' },
        { status: 'approved', at: '2026-12-04', by: 'buyer' },
      ],
    }),
    assignment({
      id: 'asg-glpa-2026-021',
      reference: 'GLPA-2026-021',
      titleEn: 'National Communications Procurement — Draft TOR Review',
      titleFr: 'Marché national de communication — Revue du TDR brouillon',
      buyerOrgId: 'org-glpa',
      ownerPersonId: 'buyer',
      authorisedParticipantIds: ['buyer'],
      procurementType: 'institutional_services',
      evaluationMethod: 'quality_cost',
      submissionsDeadline: '2027-03-01',
      clarificationDeadline: '2027-03-15',
      status: 'draft',
      torTitle: 'Draft TOR — National Communications Procurement',
      torText: 'Draft TOR awaiting requirement extraction and human review. No publication or submissions are allowed.',
      torSourceDoc: 'Draft entry (synthetic)',
      rubricVersions: [rubric021],
      activeRubricVersionId: undefined,
      stageDescriptionEn: 'Draft: select a sample TOR, extract proposed requirements and validate the scoring structure.',
      stageDescriptionFr: 'Brouillon : sélectionnez un TDR exemple, extrayez les exigences proposées et validez la structure de notation.',
      statusHistory: [{ status: 'draft', at: '2026-12-18', by: 'buyer' }],
    }),
    assignment({
      id: 'asg-northfield-role',
      reference: 'NTP-EMP-2026-04',
      titleEn: 'Employer role — Regional Programme Operations Officer',
      titleFr: 'Poste employeur — Chargé régional des opérations de programme',
      buyerOrgId: 'org-northfield',
      ownerPersonId: 'daniel',
      authorisedParticipantIds: ['daniel'],
      procurementType: 'recruitment_role',
      evaluationMethod: 'mandatory_then_weighted',
      submissionsDeadline: '2026-12-15',
      clarificationDeadline: '2026-12-20',
      torTitle: 'Role profile — Regional Programme Operations Officer',
      torText: 'Synthetic employer role evaluation using public Work Passport fields and alternative evidence for a nominee without a Work Passport.',
      torSourceDoc: 'Synthetic_Role_NTP-EMP-2026-04.pdf',
      status: 'approval',
      rubricVersions: [rubricNtp],
      activeRubricVersionId: rubricNtp.id,
      panel: [{ id: 'panel-ntp-daniel', assignmentId: 'asg-northfield-role', personId: 'daniel', panelRole: 'approver', status: 'assigned', assignedAt: '2026-12-10' }],
      financialGate: {
        restricted: false,
        openingStage: 'not_applicable',
        conditionsEn: 'This employer role evaluation has no financial stage.',
        conditionsFr: 'Cette évaluation de poste n’a pas d’étape financière.',
      },
      stageDescriptionEn: 'Approval: panel assessments and a reasoned human recommendation are recorded for report approval.',
      stageDescriptionFr: 'Approbation : les évaluations du panel et une recommandation humaine motivée sont consignées pour approbation du rapport.',
      statusHistory: [
        { status: 'draft', at: '2026-12-10', by: 'daniel' },
        { status: 'approved', at: '2026-12-10', by: 'daniel' },
        { status: 'receiving_submissions', at: '2026-12-11', by: 'daniel' },
        { status: 'evaluation', at: '2026-12-15', by: 'daniel' },
        { status: 'approval', at: '2026-12-18', by: 'daniel', reason: 'Consensus recorded by recruitment partner' },
      ],
      decisions: [
        {
          id: 'decision-ntp-1',
          assignmentId: 'asg-northfield-role',
          decision: 'shortlist_recommendation',
          reason:
            'Grace Mutesi is recommended for interview with a documented 21-month shortfall against the 24-month threshold and an unverified registration flagged for check. Kevin Mwangi meets minimum experience on self-declared evidence. Nadia Keza has missing mandatory registration evidence and is not progressed at this stage. No automatic rejection is applied.',
          decidedByPersonId: 'daniel',
          decidedByName: 'Daniel Okello',
          decidedAt: '2026-12-18',
          authorityNote: 'Recruitment partner delegated by the employer for NTP-EMP-2026-04 only.',
          isHumanAction: true,
        },
      ],
    }),
    assignment({
      id: 'asg-cedar-hr-001',
      reference: 'CBC-HR-2026-03',
      titleEn: 'Communications & Outreach Officer (Cedar Bridge HR)',
      titleFr: 'Chargé de communication et sensibilisation (RH Cedar Bridge)',
      buyerOrgId: 'org-cedar',
      workspaceType: 'organisation',
      ownerPersonId: 'hr',
      authorisedParticipantIds: ['hr'],
      procurementType: 'recruitment_role',
      evaluationMethod: 'mandatory_then_weighted',
      submissionsDeadline: '2027-01-10',
      clarificationDeadline: '2027-01-20',
      torTitle: 'Role profile — Communications & Outreach Officer',
      torText: 'Synthetic employer vacancy: degree in communications or related field; 24 months relevant experience; stakeholder engagement and regional health/development exposure scored against an approved rubric.',
      torSourceDoc: 'Synthetic_Role_CBC-HR-2026-03.pdf',
      submissionInstructions: 'Authorised HR discovery and shortlist. Candidates come only from public Work Passport fields and public credentials.',
      stageDescriptionEn: 'Evaluation: shortlisted candidates are assessed against the approved HR rubric.',
      stageDescriptionFr: 'Évaluation : les candidats présélectionnés sont évalués selon la grille RH approuvée.',
      status: 'evaluation',
      rubricVersions: [rubricHr],
      activeRubricVersionId: rubricHr.id,
      panel: [{ id: 'panel-cedar-hr', assignmentId: 'asg-cedar-hr-001', personId: 'hr', panelRole: 'chair', status: 'assigned', assignedAt: '2026-12-12' }],
      financialGate: {
        restricted: false,
        openingStage: 'not_applicable',
        conditionsEn: 'No financial stage applies to this HR recruitment assignment.',
        conditionsFr: 'Aucune étape financière ne s’applique à cette mission de recrutement RH.',
      },
      statusHistory: [
        { status: 'draft', at: '2026-12-12', by: 'hr' },
        { status: 'approved', at: '2026-12-13', by: 'hr' },
        { status: 'receiving_submissions', at: '2026-12-14', by: 'hr' },
        { status: 'evaluation', at: '2026-12-16', by: 'hr', reason: 'Shortlist evaluation opened against the approved rubric.' },
      ],
      decisions: [],
      shortlist: [],
      shortlistShares: [],
    }),
    assignment({
      id: 'asg-cedar-ev-demo',
      reference: 'CBC-EV-DEMO',
      titleEn: 'EV-001 demonstration: Communications Officer (synthetic)',
      titleFr: 'Démonstration EV-001 : chargé de communication (synthétique)',
      buyerOrgId: 'org-cedar',
      workspaceType: 'organisation',
      ownerPersonId: 'hr',
      authorisedParticipantIds: ['hr'],
      procurementType: 'recruitment_role',
      evaluationMethod: 'mandatory_then_weighted',
      submissionsDeadline: '2027-01-10',
      clarificationDeadline: '2027-01-20',
      torTitle: 'Role profile — Communications & Outreach Officer',
      torText: 'Synthetic employer vacancy: degree in communications or related field; a current practitioner registration; 48 months relevant experience; stakeholder engagement and regional health/development exposure scored against an approved rubric.',
      torSourceDoc: 'Synthetic_Role_CBC-EV-DEMO.pdf',
      submissionInstructions: 'Authorised HR discovery and shortlist. Candidates come only from public Work Passport fields and public credentials.',
      stageDescriptionEn: 'Evaluation: shortlisted candidates are assessed against the approved HR rubric.',
      stageDescriptionFr: 'Évaluation : les candidats présélectionnés sont évalués selon la grille RH approuvée.',
      status: 'evaluation',
      rubricVersions: [rubricEvDemo],
      activeRubricVersionId: rubricEvDemo.id,
      panel: [{ id: 'panel-cedar-ev', assignmentId: 'asg-cedar-ev-demo', personId: 'hr', panelRole: 'chair', status: 'assigned', assignedAt: '2026-12-12' }],
      financialGate: {
        restricted: false,
        openingStage: 'not_applicable',
        conditionsEn: 'No financial stage applies to this HR recruitment assignment.',
        conditionsFr: 'Aucune étape financière ne s’applique à cette mission de recrutement RH.',
      },
      statusHistory: [
        { status: 'draft', at: '2026-12-12', by: 'hr' },
        { status: 'approved', at: '2026-12-13', by: 'hr' },
        { status: 'receiving_submissions', at: '2026-12-14', by: 'hr' },
        { status: 'evaluation', at: '2026-12-16', by: 'hr', reason: 'Shortlist evaluation opened against the approved rubric.' },
      ],
      decisions: [],
      shortlist: [],
      shortlistShares: [],
    }),
    assignment({
      id: 'asg-northfield-client-001',
      reference: 'NTP-CLT-2026-05',
      titleEn: 'Client assignment — Regional Programme Operations Officer (Cedar Bridge)',
      titleFr: 'Mission client — Chargé régional des opérations de programme (Cedar Bridge)',
      buyerOrgId: 'org-northfield',
      workspaceType: 'recruitment',
      clientOrgId: 'org-cedar',
      ownerPersonId: 'daniel',
      authorisedParticipantIds: ['daniel'],
      procurementType: 'recruitment_role',
      evaluationMethod: 'mandatory_then_weighted',
      submissionsDeadline: '2027-01-15',
      clarificationDeadline: '2027-01-25',
      torTitle: 'Client role profile — Regional Programme Operations Officer',
      torText: 'Synthetic recruitment agency client assignment. Northfield evaluates shortlisted candidates for Cedar Bridge under the agreed scope; the client receives an authorised shortlist summary without private notes or estimates.',
      torSourceDoc: 'Synthetic_Role_NTP-CLT-2026-05.pdf',
      submissionInstructions: 'Agency discovery and shortlist under the client assignment scope.',
      stageDescriptionEn: 'Evaluation: agency shortlist for the client assignment, including evidence gaps and pending verification.',
      stageDescriptionFr: 'Évaluation : liste restreinte de l’agence pour la mission client, avec lacunes de preuve et vérifications en attente.',
      status: 'evaluation',
      rubricVersions: [rubricNtpClient],
      activeRubricVersionId: rubricNtpClient.id,
      panel: [{ id: 'panel-northfield-client-daniel', assignmentId: 'asg-northfield-client-001', personId: 'daniel', panelRole: 'chair', status: 'assigned', assignedAt: '2026-12-14' }],
      financialGate: {
        restricted: false,
        openingStage: 'not_applicable',
        conditionsEn: 'No financial stage applies to this recruitment assignment.',
        conditionsFr: 'Aucune étape financière ne s’applique à cette mission de recrutement.',
      },
      statusHistory: [
        { status: 'draft', at: '2026-12-14', by: 'daniel' },
        { status: 'approved', at: '2026-12-15', by: 'daniel' },
        { status: 'receiving_submissions', at: '2026-12-16', by: 'daniel' },
        { status: 'evaluation', at: '2026-12-17', by: 'daniel', reason: 'Shortlist evaluation opened against the approved rubric.' },
      ],
      decisions: [],
      shortlist: [],
      shortlistShares: [],
    }),
  ];

  return {
    assignments,
    submissions: [],
    assessments: [],
    reports: [],
    reassessments: [],
    evidenceRequests: [],
    candidateShares: [],
    bidExercises: [],
    commercialProposals: commercialProposals(),
    operatorFlags: [],
    sampleTorDocuments,
  };
}

function commercialProposals(): EvaluationState['commercialProposals'] {
  return [
    { id: 'eval-workspaces', titleEn: 'Institutional evaluation workspaces', titleFr: 'Espaces d’évaluation institutionnels', descriptionEn: 'Proposed optional workspace for buyer organisations. Core passport ownership, standard verification and basic participation remain free.', descriptionFr: 'Espace facultatif proposé pour les organismes acheteurs. La propriété du passeport, la vérification standard et la participation de base restent gratuites.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
    { id: 'bid-workspaces', titleEn: 'Bid preparation workspaces', titleFr: 'Espaces de préparation des offres', descriptionEn: 'Proposed private bid preparation for consulting firms and recruitment partners. No price approved.', descriptionFr: 'Préparation privée des offres proposée pour les cabinets et partenaires de recrutement. Aucun prix approuvé.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
    { id: 'multi-reviewer', titleEn: 'Multi-reviewer collaboration', titleFr: 'Collaboration multi-évaluateurs', descriptionEn: 'Proposed panel review, conflict declaration, recusal and consensus features. No entitlement or payment created.', descriptionFr: 'Fonctions proposées de panel, déclaration de conflit, récusation et consensus. Aucun droit ni paiement créé.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
    { id: 'assisted-mapping', titleEn: 'Assisted evidence mapping', titleFr: 'Cartographie assistée des preuves', descriptionEn: 'Proposed extraction and mapping assistance with citations and human review. Never decides who is hired or awarded.', descriptionFr: 'Aide proposée à l’extraction et à la cartographie avec citations et revue humaine. Ne décide jamais d’un recrutement ou d’une attribution.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
    { id: 'versioned-reporting', titleEn: 'Versioned reporting', titleFr: 'Rapports versionnés', descriptionEn: 'Proposed draft, approved and superseded report versions with controlled downloads. No price approved.', descriptionFr: 'Versions proposées de rapports brouillon, approuvés et remplacés avec téléchargements contrôlés. Aucun prix approuvé.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
    { id: 'enterprise-integration', titleEn: 'Enterprise integration', titleFr: 'Intégration entreprise', descriptionEn: 'Proposed future integration service. Not available; no provider or price selected.', descriptionFr: 'Service d’intégration futur proposé. Non disponible ; aucun fournisseur ni prix sélectionné.', status: 'proposal_under_review', coreRemainsFree: true, priceApproved: false },
  ];
}

function doc(
  id: string,
  title: string,
  docType: EvidenceDocument['docType'],
  noteEn: string,
  noteFr: string,
  fileName: string,
  issuedAt = '2026-12-10',
  verificationStatus: EvidenceDocument['verificationStatus'] = 'document_supplied'
): EvidenceDocument {
  return {
    id,
    title,
    docType,
    fileName,
    issuedAt,
    verificationStatus,
    noteEn,
    noteFr,
  };
}

function captureSnapshot(
  state: DemoState,
  assignmentId: string,
  rubricVersionId: string,
  nominees: Nominee[],
  capturedAt: string
): EvidenceSnapshot {
  const items: EvidenceSnapshotItem[] = [];
  for (const nominee of nominees) {
    if (!nominee.personId || nominee.status !== 'nominated') continue;
    for (const record of state.workRecords.filter((r) => r.ownerId === nominee.personId && r.visibility === 'public')) {
      const version = record.versions.find((v) => v.versionId === record.activeVersionId) ?? record.versions[record.versions.length - 1];
      const attestations = state.attestations.filter((a) => a.recordId === record.id && a.versionId === version.versionId);
      const confirmed = attestations.find((a) => a.status === 'confirmed');
      items.push({
        key: `${nominee.id}:work_record:${record.id}`,
        evidenceType: 'work_passport_record',
        refId: record.id,
        ownerPersonId: record.ownerId,
        versionId: version.versionId,
        label: `${nominee.displayName} — ${version.roleTitle} @ ${version.organisationName}`,
        capturedAt,
        verificationSource: confirmed ? 'independently_confirmed' : 'self_declared',
        scope: 'Public Work Passport field (permitted purpose)',
        fields: {
          roleTitle: version.roleTitle,
          organisationName: version.organisationName,
          startDate: version.startDate,
          endDate: version.endDate,
          isOngoing: version.isOngoing,
          sector: version.sector,
          description: version.description,
        },
      });
    }
    for (const cred of state.credentials.filter((c) => c.ownerId === nominee.personId && c.visibility === 'public')) {
      items.push({
        key: `${nominee.id}:credential:${cred.id}`,
        evidenceType: 'credential',
        refId: cred.id,
        ownerPersonId: cred.ownerId,
        label: `${nominee.displayName} — ${cred.title} (${cred.validity})`,
        capturedAt,
        // The standing the current record supports, so an unchanged certificate is never reported as changed.
        verificationSource: cred.validity !== 'current' ? 'self_declared' : cred.authenticity === 'issuer_signed' ? 'independently_confirmed' : 'document_supplied',
        scope: 'Public credential record',
        fields: {
          title: cred.title,
          issuerName: cred.issuerName,
          validity: cred.validity,
          issuedDate: cred.issuedDate,
          expiryDate: cred.expiryDate,
        },
      });
    }
    for (const d of nominee.submittedDocs) {
      items.push({
        key: `${nominee.id}:document:${d.id}`,
        evidenceType: 'submission_document',
        refId: d.id,
        ownerPersonId: nominee.personId,
        label: `${nominee.displayName} — ${d.title}`,
        capturedAt,
        verificationSource: d.verificationStatus,
        scope: `Authorised submission for ${assignmentId}`,
        fields: { description: d.noteEn },
      });
    }
  }
  return { capturedAt, rubricVersionId, items };
}

function refFromRecord(
  id: string,
  refId: string,
  label: string,
  ownerPersonId: Exclude<PersonaId, 'visitor'>,
  versionId: string,
  dates: string,
  verificationSource: EvidenceReference['verificationSource'],
  scope: string,
  snapshotSummary: string
): EvidenceReference {
  return {
    id,
    type: 'work_passport_record',
    refId,
    label,
    ownerPersonId,
    versionId,
    dates,
    verificationSource,
    scope,
    snapshotSummary,
  };
}

export function withSeededEvaluationWorkflows(baseState: DemoState): DemoState {
  const evaluation = baseState.evaluation ?? createInitialEvaluationState();

  // --- GLPA-2026-014 Submission 1 (v2): Kigali Engineering Advisory ---
  const kigaliNominees: Nominee[] = [
    {
      id: 'nom-kigali-tl',
      roleId: 'role-tl',
      displayName: 'Grace Mutesi',
      personId: 'grace',
      hasWorkPassport: true,
      status: 'nominated',
      evidenceScopeNote: 'Public Work Passport records only. Private audit record remains hidden.',
      submittedDocs: [
        doc(
          'doc-kigali-tl-reg',
          'Supply-Chain Registration Extract (Synthetic, expired)',
          'registration',
          'Supplied certificate expired in 2025. Renewal is pending verification.',
          'Certificat fourni expiré en 2025. Renouvellement en attente de vérification.',
          'KigaliAdvisory_TL_Reg_2025.pdf'
        ),
        doc(
          'doc-kigali-tl-dip',
          'MSc Logistics & Supply Systems (Synthetic)',
          'certificate',
          'Synthetic certified diploma extract supplied in authorised snapshot.',
          'Extrait synthétique de diplôme certifié fourni dans l’instantané autorisé.',
          'KigaliAdvisory_TL_MSc.pdf'
        ),
      ],
    },
    {
      id: 'nom-kigali-log',
      roleId: 'role-log',
      displayName: 'Aline Ndayizeye',
      personId: 'aline',
      hasWorkPassport: true,
      status: 'nominated',
      evidenceScopeNote: 'Public Work Passport records; Cedar Bridge role confirmed by authorised organisation representative.',
      submittedDocs: [
        doc(
          'doc-kigali-log-dip',
          'BSc Public Health & Communications (Synthetic)',
          'certificate',
          'Degree summary attached for mandatory qualification check.',
          'Résumé du diplôme joint pour le contrôle obligatoire de qualification.',
          'KigaliAdvisory_Log_Degree.pdf'
        ),
      ],
    },
    {
      id: 'nom-kigali-com',
      roleId: 'role-com',
      displayName: 'Nadia Keza',
      hasWorkPassport: false,
      status: 'nominated',
      alternativeEvidence: 'Alternative non-passport CV supplied directly by bidder; degree summary attached, community safeguarding reference pending.',
      evidenceScopeNote: 'Non-passport applicant using permitted alternative evidence path.',
      submittedDocs: [
        doc(
          'doc-kigali-com-cv',
          'Nadia Keza — Alternative CV (Synthetic)',
          'cv',
          'Non-passport applicant CV documenting community outreach workshops in Kigali.',
          'CV de candidate sans passeport documentant des ateliers communautaires à Kigali.',
          'KigaliAdvisory_Com_CV.pdf'
        ),
      ],
    },
  ];

  const kigaliFirmDocs: EvidenceDocument[] = [
    doc(
      'doc-kigali-firm-profile',
      'Kigali Engineering Advisory — Firm Profile (Synthetic)',
      'firm_profile',
      'Three comparable public-health logistics assignments completed in East Africa (2021–2025).',
      'Trois missions comparables en logistique sanitaire réalisées en Afrique de l’Est (2021–2025).',
      'KigaliAdvisory_FirmProfile.pdf'
    ),
    doc(
      'doc-kigali-meth',
      'Technical Methodology — Cold-Chain Assessment',
      'methodology',
      'Phased district hub audit, temperature-logger sampling, and participatory validation workshops.',
      'Audit progressif des centres de district, échantillonnage de capteurs et ateliers participatifs.',
      'KigaliAdvisory_Methodology.pdf'
    ),
    doc(
      'doc-kigali-plan',
      'Work Plan & Schedule (16 weeks)',
      'work_plan',
      'Four work packages with field verification gates and bi-weekly steering briefings.',
      'Quatre lots de travaux avec jalons de vérification terrain et revues bimensuelles.',
      'KigaliAdvisory_WorkPlan.pdf'
    ),
    doc(
      'doc-kigali-deliv',
      'Deliverables & Quality Assurance Plan',
      'deliverables',
      'Inception report, cold-chain inventory matrix, feasibility model, and bilingual final report.',
      'Rapport de démarrage, matrice d’inventaire, modèle de faisabilité et rapport final bilingue.',
      'KigaliAdvisory_Deliverables.pdf'
    ),
  ];

  // --- GLPA-2026-014 Submission 2 (v1): Nyanza Field Engineering (competitor) ---
  const nyanzaNominees: Nominee[] = [
    {
      id: 'nom-nyanza-tl',
      roleId: 'role-tl',
      displayName: 'Kevin Mwangi',
      personId: 'kevin',
      hasWorkPassport: true,
      status: 'nominated',
      evidenceScopeNote: 'Public Work Passport record is self-declared; no independent confirmation.',
      submittedDocs: [
        doc(
          'doc-nyanza-tl-dip',
          'MSc Systems Design (Synthetic)',
          'certificate',
          'Synthetic diploma copy submitted.',
          'Copie synthétique du diplôme soumise.',
          'Nyanza_TL_Diploma.pdf'
        ),
      ],
    },
    {
      id: 'nom-nyanza-log',
      roleId: 'role-log',
      displayName: 'Emmanuel Habimana',
      hasWorkPassport: false,
      status: 'nominated',
      alternativeEvidence: 'Alternative paper CV supplied; no cold-chain registration certificate included.',
      evidenceScopeNote: 'Missing mandatory registration document recorded as evidence gap.',
      submittedDocs: [
        doc(
          'doc-nyanza-log-cv',
          'Emmanuel Habimana — CV (Synthetic)',
          'cv',
          'Self-declared logistics support background without cold-chain registration certificate.',
          'Parcours logistique autodéclaré sans certificat d’inscription chaîne du froid.',
          'Nyanza_Log_CV.pdf'
        ),
      ],
    },
  ];

  const nyanzaFirmDocs: EvidenceDocument[] = [
    doc(
      'doc-nyanza-firm-profile',
      'Nyanza Infrastructure Partners — Firm Profile (Synthetic)',
      'firm_profile',
      'Two regional infrastructure studies; cold-chain references pending confirmation.',
      'Deux études d’infrastructure régionales ; références chaîne du froid en attente.',
      'Nyanza_FirmProfile.pdf'
    ),
    doc(
      'doc-nyanza-meth',
      'Methodology Note (Synthetic)',
      'methodology',
      'Desktop review followed by rapid site visits in three provinces.',
      'Revue documentaire suivie de visites rapides dans trois provinces.',
      'Nyanza_Methodology.pdf'
    ),
  ];

  // --- NTP-EMP-2026-04 (Employer role) Submissions ---
  const ntpGraceNominee: Nominee = {
    id: 'nom-ntp-grace',
    roleId: 'role-ops',
    displayName: 'Grace Mutesi',
    personId: 'grace',
    hasWorkPassport: true,
    status: 'nominated',
    evidenceScopeNote: 'Public records show 21 non-overlapping elapsed months (shortfall vs 24-month threshold).',
    submittedDocs: [
      doc(
        'doc-ntp-grace-dip',
        'BSc Operations Management (Synthetic)',
        'certificate',
        'Certified degree extract supplied.',
        'Extrait de diplôme certifié fourni.',
        'NTP_Grace_Degree.pdf'
      ),
    ],
  };

  const submissions: BidSubmission[] = [
    {
      id: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
      assignmentId: 'asg-glpa-feasibility',
      bidderOrgId: 'org-kigali-advisory',
      bidderNameEn: 'Kigali Engineering Advisory',
      bidderNameFr: 'Kigali Engineering Advisory',
      submissionRef: 'SUB-GLPA-014-KEA-v2',
      versionNumber: 2,
      previousSubmissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v1',
      status: 'eligible',
      receivedAt: '2026-12-11',
      deadlineStatus: 'on_time',
      submittedByPersonId: 'bidder',
      nominees: kigaliNominees,
      firmEvidence: kigaliFirmDocs,
      proposal: {
        methodologySummary: kigaliFirmDocs[1].noteEn ?? '',
        workPlanSummary: kigaliFirmDocs[2].noteEn ?? '',
        deliverablesSummary: kigaliFirmDocs[3].noteEn ?? '',
        documents: kigaliFirmDocs,
      },
      completenessChecks: [
        { id: 'chk-decl', labelEn: 'Signed bidder declaration', labelFr: 'Déclaration signée du soumissionnaire', complete: true, mandatory: true },
        { id: 'chk-experts', labelEn: 'Key Expert nominations (3 roles)', labelFr: 'Nominations des experts clés (3 rôles)', complete: true, mandatory: true },
        { id: 'chk-proposal', labelEn: 'Methodology, work plan and deliverables', labelFr: 'Méthodologie, plan de travail et livrables', complete: true, mandatory: true },
        { id: 'chk-fin', labelEn: 'Sealed financial envelope', labelFr: 'Enveloppe financière scellée', complete: true, mandatory: true, noteEn: 'Restricted until technical evaluation is approved.', noteFr: 'Restreinte jusqu’à l’approbation de l’évaluation technique.' },
      ],
      eligibilityStatus: 'missing_evidence',
      eligibilityReasonsEn: ['Grace Mutesi registration certificate is expired; clarification requested.', 'Grace Mutesi has 21 elapsed months vs 24-month threshold (documented shortfall).'],
      eligibilityReasonsFr: ['Le certificat d’inscription de Grace Mutesi est expiré ; précision demandée.', 'Grace Mutesi cumule 21 mois écoulés contre un seuil de 24 mois (écart documenté).'],
      financial: { sealed: true, amountLabel: 'Synthetic USD 148,500 (sealed)', summary: 'Sealed technical-first financial envelope — unopened.' },
      snapshot: captureSnapshot(baseState, 'asg-glpa-feasibility', 'rubric-asg-glpa-feasibility-v1', kigaliNominees, '2026-12-11'),
      sourceExerciseId: 'bidex-kigali-014',
      isAuthorisedSnapshot: true,
      clarificationIds: ['clar-glpa-014-1'],
    },
    {
      id: 'sub-org-nyanza-asg-glpa-feasibility-v1',
      assignmentId: 'asg-glpa-feasibility',
      bidderOrgId: 'org-nyanza',
      bidderNameEn: 'Nyanza Infrastructure Partners',
      bidderNameFr: 'Nyanza Infrastructure Partners',
      submissionRef: 'SUB-GLPA-014-NFE-v1',
      versionNumber: 1,
      status: 'eligible',
      receivedAt: '2026-12-12',
      deadlineStatus: 'on_time',
      submittedByPersonId: 'claire',
      nominees: nyanzaNominees,
      firmEvidence: nyanzaFirmDocs,
      proposal: {
        methodologySummary: nyanzaFirmDocs[1].noteEn ?? '',
        workPlanSummary: 'No detailed work plan schedule supplied in this submission.',
        deliverablesSummary: 'Standard final report referenced without QA plan.',
        documents: nyanzaFirmDocs,
      },
      completenessChecks: [
        { id: 'chk-decl', labelEn: 'Signed bidder declaration', labelFr: 'Déclaration signée du soumissionnaire', complete: true, mandatory: true },
        { id: 'chk-experts', labelEn: 'Key Expert nominations (2 of 3 roles)', labelFr: 'Nominations des experts clés (2 rôles sur 3)', complete: false, mandatory: false, noteEn: 'Key Expert 3 vacant — requires documented decision.', noteFr: 'Expert clé 3 vacant — décision documentée requise.' },
        { id: 'chk-reg', labelEn: 'Cold-chain registration certificate', labelFr: 'Certificat d’inscription chaîne du froid', complete: false, mandatory: true, noteEn: 'Missing mandatory document recorded as evidence gap.', noteFr: 'Document obligatoire manquant consigné comme lacune.' },
      ],
      eligibilityStatus: 'missing_evidence',
      eligibilityReasonsEn: ['Missing mandatory cold-chain registration for Emmanuel Habimana.', 'Key Expert 3 (Community Engagement) left vacant.'],
      eligibilityReasonsFr: ['Inscription obligatoire chaîne du froid manquante pour Emmanuel Habimana.', 'Expert clé 3 (Engagement communautaire) vacant.'],
      financial: { sealed: true, amountLabel: 'Synthetic USD 136,000 (sealed)', summary: 'Sealed technical-first financial envelope — unopened.' },
      snapshot: captureSnapshot(baseState, 'asg-glpa-feasibility', 'rubric-asg-glpa-feasibility-v1', nyanzaNominees, '2026-12-12'),
      isAuthorisedSnapshot: true,
      clarificationIds: ['clar-glpa-014-2'],
    },
    {
      id: 'sub-ntp-grace-v1',
      assignmentId: 'asg-northfield-role',
      bidderOrgId: 'org-northfield',
      bidderNameEn: 'Northfield Candidate Shortlist',
      bidderNameFr: 'Présélection Northfield',
      submissionRef: 'SUB-NTP-04-G-v1',
      versionNumber: 1,
      status: 'eligible',
      receivedAt: '2026-12-14',
      deadlineStatus: 'on_time',
      submittedByPersonId: 'daniel',
      nominees: [ntpGraceNominee],
      firmEvidence: [],
      proposal: {
        methodologySummary: 'Employer role evaluation (no firm proposal stage).',
        workPlanSummary: 'Not applicable.',
        deliverablesSummary: 'Not applicable.',
        documents: [],
      },
      completenessChecks: [
        { id: 'chk-role-pack', labelEn: 'Candidate passport snapshot', labelFr: 'Instantané passeport candidat', complete: true, mandatory: true },
      ],
      eligibilityStatus: 'missing_evidence',
      eligibilityReasonsEn: ['21 non-overlapping elapsed months vs 24-month threshold.', 'Expired supply-chain credential flagged for review.'],
      eligibilityReasonsFr: ['21 mois écoulés sans chevauchement contre un seuil de 24 mois.', 'Titre chaîne du froid expiré signalé pour revue.'],
      financial: { sealed: false },
      snapshot: captureSnapshot(baseState, 'asg-northfield-role', 'rubric-asg-northfield-role-v1', [ntpGraceNominee], '2026-12-14'),
      isAuthorisedSnapshot: true,
      clarificationIds: [],
    },
  ];

  // --- Panel assessments (including EV-001 illustrative arithmetic: 4 x 64 / 100 = 2.56) ---
  const assessments: CriterionAssessment[] = [
    // Kigali Team Leader (Grace Mutesi) — Consensus score = 24 + 26 + 14 = 64/100 => weighted contribution 2.56
    {
      id: 'assess-kigali-tl-qual-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-qual', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'MSc diploma extract supplied; meets Master’s requirement subject to original check at contract stage.', score: null, updatedAt: '2026-12-16',
    },
    {
      id: 'assess-kigali-tl-reg-eval', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-reg', reviewerId: 'buyer-evaluator', reviewerName: 'Hassan Ndayishimiye', reviewerRole: 'evaluator',
      status: 'pending_verification', evidenceRefs: [], rationale: 'Supplied registration credential is expired. Clarification sent to bidder; no assumption of falsity.', score: null, updatedAt: '2026-12-16',
    },
    {
      id: 'assess-kigali-tl-reg-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-reg', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'pending_verification', evidenceRefs: [], rationale: 'Unverified/expired registration pending renewal evidence. Reported separately from weighted score.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-tl-gen-eval', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-gen', reviewerId: 'buyer-evaluator', reviewerName: 'Hassan Ndayishimiye', reviewerRole: 'evaluator',
      status: 'partly_met',
      evidenceRefs: [refFromRecord('evref-g-1', 'wr-grace-lakeview', 'Operations & Logistics Consultant @ Lakeview Project Studio', 'grace', 'wrv-grace-lakeview-v1', '2024-01..2025-09', 'independently_confirmed', 'Public Work Passport', '21 elapsed months (overlap with Cedar Bridge 2024-06..2024-08 counted once).')],
      rationale: '21 non-overlapping elapsed months vs 24-month threshold (3-month shortfall). Overlapping advisory brief counted once.', score: 24, updatedAt: '2026-12-16',
    },
    {
      id: 'assess-kigali-tl-gen-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-gen', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'partly_met',
      evidenceRefs: [refFromRecord('evref-g-2', 'wr-grace-lakeview', 'Operations & Logistics Consultant @ Lakeview Project Studio', 'grace', 'wrv-grace-lakeview-v1', '2024-01..2025-09', 'independently_confirmed', 'Public Work Passport', '21 elapsed months (3-month shortfall vs 24-month threshold).')],
      rationale: 'Confirmed 21 elapsed months against 24-month threshold. Partial score reflects documented shortfall.', score: 24, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-tl-spec-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-spec', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'partly_met',
      evidenceRefs: [refFromRecord('evref-g-3', 'wr-grace-cedar-pending', 'Field Logistics Advisory Brief @ Cedar Bridge', 'grace', 'wrv-grace-cedar-v1', '2024-06..2024-08', 'self_declared', 'Public Work Passport', 'Advisory scope noted; project leadership confirmation still pending.')],
      rationale: 'Cold-chain checklist restructuring evidenced at peer level; formal project leadership scope not yet independently confirmed.', score: 26, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-tl-sector-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-tl', criterionId: 'c-tl-sector', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Strong Rwanda/Burundi regional logistics context documented across two engagements.', score: 14, updatedAt: '2026-12-17',
    },
    // Kigali Logistics Expert (Aline Ndayizeye) — Confirmed qualifying org record
    {
      id: 'assess-kigali-log-qual-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-log', criterionId: 'c-log-qual', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Public health degree summary matches qualification criterion.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-log-reg-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-log', criterionId: 'c-log-reg', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Current Horizon Institute credential referenced in snapshot.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-log-gen-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-log', criterionId: 'c-log-gen', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met',
      evidenceRefs: [refFromRecord('evref-a-1', 'wr-aline-cedar', 'Regional Project Communications Specialist @ Cedar Bridge', 'aline', 'wrv-aline-cedar-v1', '2022-02..2024-11', 'independently_confirmed', 'Public Work Passport', '34 elapsed months confirmed by authorised org representative.')],
      rationale: 'Meets 24-month threshold using organisation-confirmed Cedar Bridge tenure (34 months; overlapping outreach counted once).', score: 44, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-log-spec-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-kigali-log', criterionId: 'c-log-spec', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'partly_met', evidenceRefs: [], rationale: 'Strong regional health programme delivery, indirect cold-chain equipment exposure.', score: 34, updatedAt: '2026-12-17',
    },
    // Kigali Firm & Proposal
    {
      id: 'assess-kigali-firm-comp-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'firm', criterionId: 'c-firm-compliance', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Complete administrative submission and signed declaration received before deadline.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-firm-exp-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'firm', criterionId: 'c-firm-exp', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Assessed from firm profile documents separately from individual Work Passports.', score: 25, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-firm-meth-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'firm', criterionId: 'c-firm-meth', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Clear phased methodology with realistic sampling plan.', score: 24, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-firm-plan-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'firm', criterionId: 'c-firm-plan', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: '16-week schedule matches field constraints and steering gates.', score: 16, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-kigali-firm-deliv-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'firm', criterionId: 'c-firm-deliv', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Bilingual deliverables and QA review process clearly articulated.', score: 17, updatedAt: '2026-12-17',
    },
    // Nyanza — Emmanuel Habimana missing mandatory registration evidence gap
    {
      id: 'assess-nyanza-log-reg-cons', assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-nyanza-asg-glpa-feasibility-v1', rubricVersionId: 'rubric-asg-glpa-feasibility-v1',
      subjectId: 'nom-nyanza-log', criterionId: 'c-log-reg', reviewerId: 'consensus', reviewerName: 'Panel consensus (chair)', reviewerRole: 'consensus',
      status: 'not_evidenced', evidenceRefs: [], rationale: 'Missing mandatory cold-chain registration document. Recorded as an evidence gap; no assumption of falsity.', score: null, updatedAt: '2026-12-17',
    },
    // NTP Employer Role — Grace Mutesi
    {
      id: 'assess-ntp-grace-qual', assignmentId: 'asg-northfield-role',
      submissionId: 'sub-ntp-grace-v1', rubricVersionId: 'rubric-asg-northfield-role-v1',
      subjectId: 'nom-ntp-grace', criterionId: 'c-role-qual', reviewerId: 'consensus', reviewerName: 'Daniel Okello', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Degree extract satisfies mandatory qualification.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-ntp-grace-reg', assignmentId: 'asg-northfield-role',
      submissionId: 'sub-ntp-grace-v1', rubricVersionId: 'rubric-asg-northfield-role-v1',
      subjectId: 'nom-ntp-grace', criterionId: 'c-role-reg', reviewerId: 'consensus', reviewerName: 'Daniel Okello', reviewerRole: 'consensus',
      status: 'pending_verification', evidenceRefs: [], rationale: 'Expired credential noted; renewal requested prior to final appointment.', score: null, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-ntp-grace-gen', assignmentId: 'asg-northfield-role',
      submissionId: 'sub-ntp-grace-v1', rubricVersionId: 'rubric-asg-northfield-role-v1',
      subjectId: 'nom-ntp-grace', criterionId: 'c-role-gen', reviewerId: 'consensus', reviewerName: 'Daniel Okello', reviewerRole: 'consensus',
      status: 'partly_met', evidenceRefs: [], rationale: '21 elapsed months vs 24-month threshold (overlap counted once).', score: 30, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-ntp-grace-spec', assignmentId: 'asg-northfield-role',
      submissionId: 'sub-ntp-grace-v1', rubricVersionId: 'rubric-asg-northfield-role-v1',
      subjectId: 'nom-ntp-grace', criterionId: 'c-role-spec', reviewerId: 'consensus', reviewerName: 'Daniel Okello', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Direct logistics and stakeholder coordination documented in Lakeview engagement.', score: 32, updatedAt: '2026-12-17',
    },
    {
      id: 'assess-ntp-grace-sector', assignmentId: 'asg-northfield-role',
      submissionId: 'sub-ntp-grace-v1', rubricVersionId: 'rubric-asg-northfield-role-v1',
      subjectId: 'nom-ntp-grace', criterionId: 'c-role-sector', reviewerId: 'consensus', reviewerName: 'Daniel Okello', reviewerRole: 'consensus',
      status: 'met', evidenceRefs: [], rationale: 'Strong Great Lakes regional context.', score: 16, updatedAt: '2026-12-17',
    },
  ];

  // --- Bidder private exercises (Kigali Engineering Advisory only) ---
  const bidExercises: BidExercise[] = [
    {
      id: 'bidex-kigali-014',
      assignmentId: 'asg-glpa-feasibility',
      bidderOrgId: 'org-kigali-advisory',
      bidderNameEn: 'Kigali Engineering Advisory',
      bidderNameFr: 'Kigali Engineering Advisory',
      ownerPersonId: 'bidder',
      titleEn: 'GLPA-2026-014 — Feasibility Study Bid Pack',
      titleFr: 'GLPA-2026-014 — Dossier d’offre étude de faisabilité',
      status: 'submitted',
      createdAt: '2026-12-03',
      updatedAt: '2026-12-11',
      internalNotes: 'Private internal note (never visible to buyer or competitors): follow up on Grace Mutesi registration renewal before contract signing.',
      nominees: [
        {
          id: 'bnom-kea-tl', roleId: 'role-tl', displayName: 'Grace Mutesi', personId: 'grace',
          hasWorkPassport: true, status: 'selected',
          internalNote: '21 elapsed months vs 24-month target — flag as known risk in bid review.',
          submittedDocs: kigaliNominees[0].submittedDocs,
        },
        {
          id: 'bnom-kea-log', roleId: 'role-log', displayName: 'Aline Ndayizeye', personId: 'aline',
          hasWorkPassport: true, status: 'selected',
          submittedDocs: kigaliNominees[1].submittedDocs,
        },
        {
          id: 'bnom-kea-com', roleId: 'role-com', displayName: 'Nadia Keza',
          hasWorkPassport: false, status: 'selected',
          alternativeEvidenceNote: 'Alternative CV attached (non-passport applicant).',
          submittedDocs: kigaliNominees[2].submittedDocs,
        },
      ],
      alternatives: [
        {
          id: 'bnom-kea-alt', roleId: 'role-tl', displayName: 'Kevin Mwangi', personId: 'kevin',
          hasWorkPassport: true, status: 'alternative',
          internalNote: 'Reserve alternative if registration clarification is unresolved.',
          submittedDocs: [],
        },
      ],
      firmDocuments: kigaliFirmDocs,
      clarifications: [
        {
          id: 'nclar-kea-1',
          exerciseId: 'bidex-kigali-014',
          nomineeId: 'bnom-kea-tl',
          question: 'Can you share your renewed supply-chain registration certificate number?',
          sentAt: '2026-12-16',
          status: 'sent',
        },
      ],
      submittedSubmissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
      authorisedByPersonId: 'bidder',
      authorisedAt: '2026-12-11',
    },
    {
      id: 'bidex-kigali-019',
      assignmentId: 'asg-glpa-2026-019',
      bidderOrgId: 'org-kigali-advisory',
      bidderNameEn: 'Kigali Engineering Advisory',
      bidderNameFr: 'Kigali Engineering Advisory',
      ownerPersonId: 'bidder',
      titleEn: 'GLPA-2026-019 — Communications Campaign Bid Preparation',
      titleFr: 'GLPA-2026-019 — Préparation d’offre campagne de communication',
      status: 'preparing',
      createdAt: '2026-12-14',
      updatedAt: '2026-12-18',
      internalNotes: 'Private draft preparation: confirm Aline’s participation share before submitting snapshot.',
      nominees: [
        {
          id: 'bnom-kea-019-tl', roleId: 'role-tl', displayName: 'Aline Ndayizeye', personId: 'aline',
          hasWorkPassport: true, status: 'selected',
          submittedDocs: [],
        },
      ],
      alternatives: [],
      firmDocuments: [
        doc(
          'doc-kigali-019-meth',
          'Draft Communications Methodology (Synthetic)',
          'methodology',
          'Bilingual public-health outreach draft pending internal QA.',
          'Brouillon bilingue de sensibilisation santé publique en attente de revue interne.',
          'KEA_019_Meth_Draft.pdf'
        ),
      ],
      clarifications: [],
    },
  ];

  // --- Candidate requests & shares (visible in Personal RequestsView) ---
  const evidenceRequests: EvaluationState['evidenceRequests'] = [
    {
      id: 'evreq-grace-014',
      assignmentId: 'asg-glpa-feasibility',
      submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
      nominationId: 'nom-kigali-tl',
      targetPersonId: 'grace',
      requestedByPersonId: 'buyer',
      requestedByName: 'Diane Uwase',
      requestedByOrg: 'Great Lakes Procurement Authority',
      criterionLabel: 'Professional registration (§3.2)',
      question: 'Please confirm whether you hold a renewed professional supply-chain registration certificate. You will not see confidential panel notes or competitor bids.',
      createdAt: '2026-12-16',
      status: 'pending',
    },
  ];

  const candidateShares: EvaluationState['candidateShares'] = [
    {
      id: 'cshare-aline-019',
      assignmentId: 'asg-glpa-2026-019',
      personId: 'aline',
      recordIds: ['wr-aline-cedar', 'wr-aline-outreach-2023'],
      credentialIds: ['cred-aline-horizon'],
      status: 'requested',
      requestedAt: '2026-12-17',
      purposeEn: 'Scoped evidence share for GLPA-2026-019 communications campaign evaluation.',
      purposeFr: 'Partage ciblé de preuves pour l’évaluation de la campagne GLPA-2026-019.',
    },
  ];

  // --- Initial versioned reports (draft for GLPA-014, approved for NTP-EMP-04) ---
  let seeded: DemoState = {
    ...baseState,
    evaluation: {
      ...evaluation,
      submissions,
      assessments,
      bidExercises,
      evidenceRequests,
      candidateShares,
      operatorFlags: [
        {
          id: 'evflag-1',
          assignmentId: 'asg-glpa-feasibility',
          reason: 'Synthetic oversight check: deadline and rubric approval metadata verified without accessing confidential bids.',
          actor: 'operator',
          date: '2026-12-18',
          time: '09:15 UTC',
        },
      ],
    },
  };

  // --- Institutional shortlists (HR + recruitment client assignment) ---
  const alineHrSnapshot = captureInstitutionalSnapshot(
    baseState,
    'asg-cedar-hr-001',
    'aline',
    'rubric-asg-cedar-hr-001-v1'
  );
  const northGraceSnapshot = captureInstitutionalSnapshot(
    baseState,
    'asg-northfield-client-001',
    'grace',
    'rubric-asg-northfield-client-001-v1'
  );
  const northKevinSnapshot = captureInstitutionalSnapshot(
    baseState,
    'asg-northfield-client-001',
    'kevin',
    'rubric-asg-northfield-client-001-v1'
  );
  const seededShortlists: Record<string, AssignmentShortlistEntry[]> = {
    'asg-cedar-hr-001': [
      {
        id: 'sl-asg-cedar-hr-001-role-hr-comms-aline-1',
        assignmentId: 'asg-cedar-hr-001',
        roleId: 'role-hr-comms',
        personId: 'aline',
        addedByPersonId: 'hr',
        addedAt: '2026-12-16',
        note: 'Selected candidate for HR shortlist.',
        status: 'selected',
        snapshot: alineHrSnapshot,
        snapshotHistory: [],
        evidenceDecisions: [],
      },
    ],
    'asg-northfield-client-001': [
      {
        id: 'sl-asg-northfield-client-001-role-ops-grace-1',
        assignmentId: 'asg-northfield-client-001',
        roleId: 'role-ops',
        personId: 'grace',
        addedByPersonId: 'daniel',
        addedAt: '2026-12-17',
        note: 'Agency selected candidate for client shortlist.',
        status: 'selected',
        snapshot: northGraceSnapshot,
        snapshotHistory: [],
        evidenceDecisions: [],
      },
      {
        id: 'sl-asg-northfield-client-001-role-ops-kevin-2',
        assignmentId: 'asg-northfield-client-001',
        roleId: 'role-ops',
        personId: 'kevin',
        addedByPersonId: 'daniel',
        addedAt: '2026-12-17',
        note: 'Alternative candidate held for readiness review.',
        status: 'shortlisted',
        snapshot: northKevinSnapshot,
        snapshotHistory: [],
        evidenceDecisions: [],
      },
    ],
  };
  if (seeded.evaluation) {
    seeded = {
      ...seeded,
      evaluation: {
        ...seeded.evaluation,
        assignments: seeded.evaluation.assignments.map((assignment) => {
          const shortlist = seededShortlists[assignment.id];
          return shortlist ? { ...assignment, shortlist } : assignment;
        }),
      },
    };
  }

  return seeded;
}

/** Run once memberships exist: creating a report needs the author's permission. */
export function withSeededReports(baseState: DemoState): DemoState {
  let seeded = baseState;
  const draft014 = createReportDraft(
    seeded,
    'buyer',
    'asg-glpa-feasibility',
    'GLPA-2026-014 — Interim technical evaluation report (synthetic)'
  );
  if (!draft014.error) seeded = draft014.nextState;

  const draftNtp = createReportDraft(
    seeded,
    'daniel',
    'asg-northfield-role',
    'NTP-EMP-2026-04 — Shortlist recommendation report (synthetic)'
  );
  if (!draftNtp.error) {
    seeded = draftNtp.nextState;
    const reportId = (draftNtp.data as { reportId: string } | undefined)?.reportId;
    if (reportId && seeded.evaluation) {
      seeded = {
        ...seeded,
        evaluation: {
          ...seeded.evaluation,
          reports: seeded.evaluation.reports.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  status: 'approved',
                  approvedAt: '2026-12-18',
                  approvedByPersonId: 'daniel',
                  approvals: [
                    {
                      role: 'approver',
                      personId: 'daniel',
                      personName: 'Daniel Okello',
                      approvedAt: '2026-12-18',
                      note: 'Approved synthetic shortlist report for NTP-EMP-2026-04.',
                    },
                  ],
                }
              : r
          ),
        },
      };
    }
  }
  return seeded;
}
