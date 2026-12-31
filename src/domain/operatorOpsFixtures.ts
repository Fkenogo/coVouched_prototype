// COU-OP-OPS-001: Synthetic Operations fixtures for prototype demonstration.
// All records are illustrative synthetic data; no live monitoring, delivery or notifications.
import type {
  DeliveryExceptionFixture,
  OnboardingBlockerFixture,
  ServiceHealthDef,
  ServiceNoticeFixture,
  IncidentMeta,
} from './operatorOps';

const t = (en: string, fr: string) => ({ en, fr });
const ev = (date: string, en: string, fr: string) => ({ date, text: t(en, fr) });

/** Six core coVouched services matching the actual catalogue and prototype capabilities. */
export const OPS_SERVICES: ServiceHealthDef[] = [
  {
    id: 'work-passport',
    name: t('Work Passport', 'Passeport professionnel'),
    description: t(
      'Core Work Passport creation, updates and private sharing controls.',
      'Création du passeport professionnel, mises à jour et contrôles de partage privé.'
    ),
    baseStatus: 'operational',
    lastObserved: '2026-12-19',
    incidentServices: [],
    note: t(
      'Simulated operational indicator. No live telemetry is connected.',
      'Indicateur opérationnel simulé. Aucune télémétrie réelle n’est connectée.'
    ),
  },
  {
    id: 'verification-requests',
    name: t('Verification requests', 'Demandes de vérification'),
    description: t(
      'Scoped verification invitations and notifier delivery.',
      'Invitations de vérification ciblées et envoi de notifications.'
    ),
    baseStatus: 'operational',
    lastObserved: '2026-12-19',
    incidentServices: ['notifications'],
    note: t(
      'Reflects simulated notification incident state only.',
      'Reflète uniquement l’état simulé des incidents de notification.'
    ),
  },
  {
    id: 'opportunities',
    name: t('Opportunities', 'Opportunités'),
    description: t(
      'Opportunity publishing and structured discovery matching.',
      'Publication d’offres et rapprochement structuré.'
    ),
    baseStatus: 'operational',
    lastObserved: '2026-12-19',
    incidentServices: ['discovery'],
    note: t(
      'Reflects simulated discovery incident state only.',
      'Reflète uniquement l’état simulé des incidents de découverte.'
    ),
  },
  {
    id: 'evaluations',
    name: t('Evaluations', 'Évaluations'),
    description: t(
      'Institutional and team evaluation handover workflows.',
      'Flux de remise des évaluations institutionnelles et d’équipe.'
    ),
    baseStatus: 'degraded',
    lastObserved: '2026-12-19',
    incidentServices: ['extraction'],
    note: t(
      'Illustrative degraded state linked to synthetic handover exceptions.',
      'État dégradé illustratif lié aux exceptions de remise synthétiques.'
    ),
  },
  {
    id: 'partner-services',
    name: t('Partner services', 'Services partenaires'),
    description: t(
      'Partner batch imports, workspace provisioning and invitation flows.',
      'Imports par lots partenaires, mise à disposition d’espaces et invitations.'
    ),
    baseStatus: 'operational',
    lastObserved: '2026-12-19',
    incidentServices: [],
    note: t(
      'Simulated operational state. Partner access restrictions stay in Partner 360.',
      'État opérationnel simulé. Les restrictions d’accès restent dans Partenaire 360.'
    ),
  },
  {
    id: 'account-services',
    name: t('Account services', 'Services de compte'),
    description: t(
      'Sign-in, organisation claims and account lifecycle routing.',
      'Connexion, demandes d’organisation et cycle de vie des comptes.'
    ),
    baseStatus: 'unknown',
    lastObserved: null,
    incidentServices: [],
    note: t(
      'Monitoring source unavailable in this prototype; no live uptime is reported.',
      'Source de surveillance indisponible dans ce prototype ; aucune disponibilité réelle n’est affichée.'
    ),
  },
];

/** Illustrative metadata enriching canonical incidents (INC-001..INC-003) without replacing them. */
export const OPS_INCIDENT_META: Record<string, IncidentMeta> = {
  'INC-001': {
    severity: 'high',
    affectedServiceIds: ['verification-requests'],
    impact: t(
      'Verification invitations may arrive later than expected in the synthetic queue. Records and attestations remain intact.',
      'Les invitations de vérification peuvent arriver avec du retard dans la file synthétique. Les dossiers et attestations restent intacts.'
    ),
    relatedDeliveryRefs: ['DLV-014'],
    relatedNoticeRefs: ['NTC-001'],
    history: [
      ev('2026-12-18', 'Delayed synthetic notification queue observed.', 'Retard observé dans la file synthétique de notifications.'),
      ev('2026-12-19', 'Investigation opened; service notice drafted for affected users.', 'Enquête ouverte ; avis de service préparé pour les utilisateurs concernés.'),
    ],
  },
  'INC-002': {
    severity: 'normal',
    affectedServiceIds: ['evaluations'],
    impact: t(
      'Bundled synthetic CV extraction sample was briefly unavailable and has been restored.',
      'L’exemple synthétique d’extraction CV a été brièvement indisponible puis rétabli.'
    ),
    relatedDeliveryRefs: ['DLV-012'],
    relatedNoticeRefs: [],
    history: [
      ev('2026-12-11', 'Sample extraction delay reported.', 'Retard signalé sur l’exemple d’extraction.'),
      ev('2026-12-12', 'Sample restored and verified in prototype.', 'Exemple rétabli et vérifié dans le prototype.'),
    ],
  },
  'INC-003': {
    severity: 'normal',
    affectedServiceIds: ['opportunities'],
    impact: t(
      'Public discovery search responds more slowly in the synthetic demonstration register.',
      'La recherche de découverte publique répond plus lentement dans le registre synthétique.'
    ),
    relatedDeliveryRefs: ['DLV-019'],
    relatedNoticeRefs: [],
    history: [
      ev('2026-12-17', 'Slow synthetic discovery query noted.', 'Lenteur notée sur une requête synthétique de découverte.'),
      ev('2026-12-18', 'Under review; no live traffic affected.', 'En cours d’examen ; aucun trafic réel affecté.'),
    ],
  },
};

/** Exception-focused service delivery records. Normal activity stays in customer workspaces. */
export const OPS_DELIVERY_EXCEPTIONS: DeliveryExceptionFixture[] = [
  {
    ref: 'DLV-012',
    processType: 'evaluation_handover',
    serviceId: 'evaluations',
    category: t('Evaluation handover failure', 'Échec de remise d’évaluation'),
    subject: t('Evaluation handover', 'Remise d’évaluation'),
    status: 'failed',
    priority: 'high',
    raisedAt: '2026-12-16',
    orgId: 'org-horizon',
    relatedIncidentId: 'INC-002',
    summary: t(
      'Synthetic handover package failed status confirmation. Evaluation content is not visible to operators.',
      'Le lot synthétique de remise n’a pas confirmé son statut. Le contenu d’évaluation n’est pas visible aux opérateurs.'
    ),
    history: [
      ev('2026-12-16', 'Handover status confirmation timed out (simulated).', 'Confirmation du statut de remise expirée (simulé).'),
    ],
  },
  {
    ref: 'DLV-014',
    processType: 'verification_notification',
    serviceId: 'verification-requests',
    category: t('Verification notification delay', 'Retard de notification de vérification'),
    subject: t('Verification notification', 'Notification de vérification'),
    status: 'delayed',
    priority: 'normal',
    raisedAt: '2026-12-18',
    orgId: 'org-cedar',
    relatedIncidentId: 'INC-001',
    summary: t(
      'Synthetic notification queued longer than expected. No private message content or contact details are exposed.',
      'Notification synthétique en attente plus longtemps que prévu. Aucun contenu privé ni coordonnée n’est exposé.'
    ),
    history: [
      ev('2026-12-18', 'Delivery queue delay flagged (simulated).', 'Retard de file signalé (simulé).'),
    ],
  },
  {
    ref: 'DLV-016',
    processType: 'partner_import',
    serviceId: 'partner-services',
    category: t('Partner import incomplete', 'Import partenaire incomplet'),
    subject: t('Partner import', 'Import partenaire'),
    status: 'incomplete',
    priority: 'normal',
    raisedAt: '2026-12-15',
    orgId: 'org-northfield',
    partnerOrgId: 'org-northfield',
    relatedCaseId: 'SUP-004',
    summary: t(
      'Batch import paused with duplicate draft entries awaiting partner guidance.',
      'Import par lot en pause suite à des brouillons en doublon nécessitant un accompagnement partenaire.'
    ),
    history: [
      ev('2026-12-15', 'Duplicate draft check halted simulated batch completion.', 'La détection de doublons a interrompu le lot simulé.'),
    ],
  },
  {
    ref: 'DLV-019',
    processType: 'opportunity_publication',
    serviceId: 'opportunities',
    category: t('Opportunity publication failure', 'Échec de publication d’offre'),
    subject: t('Opportunity publication', 'Publication d’offre'),
    status: 'failed',
    priority: 'high',
    raisedAt: '2026-12-17',
    orgId: 'org-riftvalley',
    partnerOrgId: 'org-riftvalley',
    relatedIncidentId: 'INC-003',
    summary: t(
      'Structured posting could not complete simulated listing indexing. Applicants and submissions are not browsable here.',
      'L’offre structurée n’a pas terminé son indexation simulée. Les candidatures ne sont pas consultables ici.'
    ),
    history: [
      ev('2026-12-17', 'Publication indexing failed (simulated).', 'Échec d’indexation de la publication (simulé).'),
    ],
  },
  {
    ref: 'DLV-021',
    processType: 'service_request',
    serviceId: 'account-services',
    category: t('Incomplete service request', 'Demande de service incomplète'),
    subject: t('Organisation service setup', 'Configuration de service organisation'),
    status: 'incomplete',
    priority: 'low',
    raisedAt: '2026-12-14',
    orgId: 'org-lakeview',
    relatedCaseId: 'SUP-003',
    summary: t(
      'Missing organisation confirmation metadata prevents simulated service activation.',
      'Des métadonnées de confirmation d’organisation manquent pour l’activation simulée.'
    ),
    history: [
      ev('2026-12-14', 'Request logged as incomplete (simulated).', 'Demande enregistrée comme incomplète (simulé).'),
    ],
  },
];

/** Onboarding blockers across organisations, employers, agencies, partners, and individuals asking for help. */
export const OPS_ONBOARDING_BLOCKERS: OnboardingBlockerFixture[] = [
  {
    ref: 'ONB-008',
    segment: 'organisation',
    subject: t('Organisation activation', 'Activation d’organisation'),
    status: 'blocked',
    priority: 'high',
    raisedAt: '2026-12-13',
    orgId: 'org-lakeview',
    summary: t(
      'Waiting for directory confirmation and initial representative designation before activation.',
      'En attente de confirmation d’annuaire et de désignation du représentant initial.'
    ),
    nextAction: t(
      'Review claim metadata in Organisation 360; do not bypass representative authority.',
      'Examiner les métadonnées dans Organisation 360 ; ne pas contourner l’autorité de représentation.'
    ),
    history: [
      ev('2026-12-13', 'Activation marked blocked pending confirmation.', 'Activation marquée bloquée en attente de confirmation.'),
    ],
  },
  {
    ref: 'ONB-009',
    segment: 'partner',
    subject: t('Partner setup', 'Configuration partenaire'),
    status: 'pending',
    priority: 'normal',
    raisedAt: '2026-12-15',
    orgId: 'org-northfield',
    partnerOrgId: 'org-northfield',
    relatedCaseId: 'SUP-004',
    summary: t(
      'Initial dataset template review pending before batch invitations resume.',
      'Revue du modèle initial de jeu de données en attente avant reprise des invitations.'
    ),
    nextAction: t(
      'Coordinate template guidance in Partner 360.',
      'Coordonner l’accompagnement du modèle dans Partenaire 360.'
    ),
    history: [
      ev('2026-12-15', 'Setup review queued.', 'Revue de configuration mise en file.'),
    ],
  },
  {
    ref: 'ONB-011',
    segment: 'employer',
    subject: t('Employer workspace setup', 'Configuration espace employeur'),
    status: 'pending',
    priority: 'normal',
    raisedAt: '2026-12-16',
    orgId: 'org-cedar',
    summary: t(
      'Employer requested guidance completing team role assignment for opportunity publishing.',
      'L’employeur a demandé de l’aide pour attribuer les rôles de publication d’offres.'
    ),
    nextAction: t(
      'Direct representative to Organisation workspace access settings.',
      'Orienter le représentant vers les paramètres d’accès de l’espace Organisation.'
    ),
    history: [
      ev('2026-12-16', 'Assistance requested via synthetic onboarding checklist.', 'Aide demandée via la liste d’intégration synthétique.'),
    ],
  },
  {
    ref: 'ONB-014',
    segment: 'agency',
    subject: t('Recruitment agency setup', 'Configuration agence de recrutement'),
    status: 'pending',
    priority: 'normal',
    raisedAt: '2026-12-14',
    orgId: 'org-riftvalley',
    partnerOrgId: 'org-riftvalley',
    summary: t(
      'Agency awaiting confirmation of scoping rules for candidate collaboration enquiries.',
      'L’agence attend confirmation des règles de portée pour les demandes de collaboration.'
    ),
    nextAction: t(
      'Review partner workspace standing in Partner 360.',
      'Consulter la situation de l’espace dans Partenaire 360.'
    ),
    history: [
      ev('2026-12-14', 'Scoping question logged.', 'Question de portée enregistrée.'),
    ],
  },
];

/** Synthetic service notices. Prototype state only; no external email/SMS/push delivery. */
export const OPS_SERVICE_NOTICES: ServiceNoticeFixture[] = [
  {
    ref: 'NTC-001',
    type: 'disruption',
    title: t('Verification notification delay', 'Retard de notification de vérification'),
    audience: t('All organisations and verifiers', 'Toutes les organisations et vérificateurs'),
    affectedServiceId: 'verification-requests',
    status: 'published',
    relatedIncidentId: 'INC-001',
    message: t(
      'Synthetic notice: verification invitation notifications may be delayed while we investigate INC-001. No records are lost. No real email or SMS is sent by this prototype.',
      'Avis synthétique : les notifications d’invitation peuvent être retardées pendant l’enquête INC-001. Aucun dossier n’est perdu. Aucun e-mail ni SMS réel n’est envoyé par ce prototype.'
    ),
    updatedAt: '2026-12-19',
  },
  {
    ref: 'NTC-002',
    type: 'maintenance',
    title: t('Scheduled maintenance', 'Maintenance planifiée'),
    audience: t('Partners and evaluators', 'Partenaires et évaluateurs'),
    affectedServiceId: 'evaluations',
    status: 'scheduled',
    message: t(
      'Synthetic notice: planned maintenance window for evaluation handover services. Prototype simulation only — no external communications are dispatched.',
      'Avis synthétique : fenêtre de maintenance planifiée pour la remise d’évaluations. Simulation prototype uniquement — aucune communication externe n’est envoyée.'
    ),
    updatedAt: '2026-12-18',
  },
  {
    ref: 'NTC-003',
    type: 'restoration',
    title: t('CV extraction sample restored', 'Exemple d’extraction CV rétabli'),
    audience: t('Operators and demo users', 'Opérateurs et utilisateurs de démo'),
    affectedServiceId: 'evaluations',
    status: 'draft',
    relatedIncidentId: 'INC-002',
    message: t(
      'Draft synthetic notice confirming restoration of the bundled CV extraction sample.',
      'Brouillon d’avis synthétique confirmant le rétablissement de l’exemple d’extraction CV.'
    ),
    updatedAt: '2026-12-12',
  },
];
