import { Language } from '../domain';

export type TranslationDict = Record<string, string>;

export const DICTIONARY: Record<Language, TranslationDict> = {
  en: {
    'app.brand': 'coVouched',
    'app.tagline': 'Verified Work Passport',
    'app.demoIndicator': 'Demo Workspace · Fictional Data Only',
    'app.demoExpand': 'Demo tools',
    'app.demoCollapse': 'Hide tools',
    'app.personaLabel': 'Persona',
    'app.visitorLabel': 'Visitor (Signed out)',
    'app.fontLabel': 'Typeface',
    'app.resetDemo': 'Reset demo data',
    'app.resetCache': 'Reset app cache',
    'app.resetDemoDone': 'Demo data restored to initial fictional seed.',
    'app.offlineBanner': 'Offline mode · Using local browser state.',
    'app.onlineLabel': 'Online',
    'app.offlineLabel': 'Offline',
    'app.installApp': 'Install app',
    'app.installIos': 'Install on iPhone',
    'app.installIosTitle': 'Install coVouched on iPhone or iPad',
    'app.installIosSteps': '1. Tap Share in Safari. 2. Choose Add to Home Screen.',
    'app.close': 'Close',

    // Navigation
    'nav.home': 'For You',
    'nav.passport': 'My Passport',
    'nav.discover': 'Discover',
    'nav.requests': 'Requests',
    'nav.relationships': 'Connections',
    'nav.share': 'Share & Privacy',
    'nav.cvImport': 'CV Import',
    'nav.orgWorkspace': 'Organisation Workspace',
    'nav.partnerWorkspace': 'Partner Workspace',
    'nav.settings': 'Settings & PWA',
    'nav.accountMenu': 'Account & Workspaces',
    'nav.signIn': 'Sign in (Demo)',
    'nav.signOut': 'Switch to Visitor',
    'nav.back': 'Back',

    // Core mandatory glossary terms
    'term.workPassport': 'Work Passport',
    'term.createPassport': 'Create your Work Passport',
    'term.explorePassports': 'Explore Work Passports',
    'term.myPassport': 'My Passport',
    'term.workRecord': 'Work record',
    'term.verificationRequest': 'Verification request',
    'term.selfDeclared': 'Self-declared',
    'term.orgConfirmed': 'Organisation-confirmed',
    'term.supervisorConfirmed': 'Supervisor / client-confirmed',
    'term.peerConfirmed': 'Peer-confirmed',
    'term.documentSupported': 'Document-supported',
    'term.requestClarification': 'Request clarification',
    'term.private': 'Private',
    'term.public': 'Public',
    'term.shareSelected': 'Share selected records',
    'term.forYou': 'For You',
    'term.collaborationEnquiry': 'Collaboration enquiry',

    // Landing & Discovery (Journey A)
    'discover.heroTitle': 'A portable Work Passport with attributable evidence.',
    'discover.heroSubtitle':
      'Keep formal, contract, consultancy, project, and volunteer records in one place. Confirm individual records transparently—without popularity scores or rankings.',
    'discover.searchPlaceholder': 'Search name, role, skill, organisation, or city...',
    'discover.searchButton': 'Search',
    'discover.filtersTitle': 'Filters',
    'discover.clearFilters': 'Clear filters',
    'discover.filterCountry': 'Country',
    'discover.filterSector': 'Sector',
    'discover.filterSkill': 'Skill',
    'discover.filterAvailability': 'Availability',
    'discover.filterEvidence': 'Evidence source',
    'discover.all': 'All',
    'discover.resultsCount': 'public passports shown',
    'discover.emptyTitle': 'No public Work Passports match these filters',
    'discover.emptyBody':
      'Private passports, unclaimed partner drafts, and private records never appear in public discovery. Try clearing one or more filters.',
    'discover.whyMatched': 'Matched on',
    'discover.viewPassport': 'Open Work Passport',
    'discover.recordsUnit': 'public records',
    'discover.elapsedUnit': 'unique months',
    'discover.overlapNote': 'Overlapping dates are not double-counted.',

    // Availability
    'availability.open_to_consultancy': 'Open to consultancy',
    'availability.open_to_collaboration': 'Open to collaboration',
    'availability.open_to_roles': 'Open to roles',
    'availability.not_currently_seeking': 'Not currently seeking',

    // Engagement types
    'engagement.employment': 'Employment',
    'engagement.contract': 'Contract',
    'engagement.consultancy': 'Consultancy',
    'engagement.freelance': 'Freelance',
    'engagement.project': 'Project',
    'engagement.internship': 'Internship',
    'engagement.volunteer': 'Volunteer',
    'engagement.learning': 'Learning',

    // Evidence lifecycle
    'evidence.lifecycle.current': 'Current evidence',
    'evidence.lifecycle.historical_version': 'Historical (prior version)',
    'evidence.lifecycle.expired': 'Expired',
    'evidence.lifecycle.revoked': 'Revoked',
    'evidence.lifecycle.authority_invalidated': 'Authority changed / invalid',
    'evidence.lifecycle.declined': 'Declined',
    'evidence.lifecycle.clarification_requested': 'Clarification requested',
    'evidence.needsReconfirm': 'Material details changed — renewed confirmation needed',
    'evidence.reason.current': 'Active confirmation attached to the current record version.',
    'evidence.reason.historicalVersion':
      'Preserved on an earlier record version; does not confirm newer material edits.',
    'evidence.reason.expired': 'Attestation validity period has expired.',
    'evidence.reason.revoked': 'Attestation was revoked and is no longer active evidence.',
    'evidence.reason.authorityInvalidated':
      'Issuing representative authority or organisation approval is no longer active.',
    'evidence.reason.declined': 'Verifier declined; a decline never implies dishonesty.',
    'evidence.reason.clarification': 'Verifier requested further clarification on specific facts.',
    'evidence.notEveryClaimVerified':
      'A Work Passport can hold self-declared and confirmed records side by side.',

    // Public passport detail
    'passport.overview': 'Overview',
    'passport.workHistory': 'Work history & evidence',
    'passport.skills': 'Skills & observed endorsements',
    'passport.recommendations': 'Voluntary recommendations',
    'passport.privateBoundaryNotice':
      'Private credentials, contact details, and verification correspondence are withheld from public views.',
    'passport.deniedTitle': 'This Work Passport is not publicly accessible',
    'passport.deniedBody':
      'Private passports and unclaimed partner drafts stay invisible unless explicitly shared by the owner.',
    'passport.signInToEnquireTitle': 'Sign in to send a private Collaboration enquiry',
    'passport.signInToEnquireBody':
      'Choose a simulated signed-in persona to send a purpose-specific enquiry and return straight to this passport.',
    'passport.sendEnquiry': 'Send enquiry',
    'passport.enquiryPurpose': 'Collaboration purpose',
    'passport.enquiryMessage': 'Message',
    'passport.enquirySent': 'Private collaboration enquiry sent.',

    // Individual My Passport & Builder (Journey B)
    'myPassport.emptyTitle': 'No active Work Passport yet',
    'myPassport.emptyBody':
      'Start with manual entry, import a synthetic English or French CV, or claim a partner invitation.',
    'myPassport.startManual': 'Add first work record',
    'myPassport.startCv': 'Try synthetic CV import',
    'myPassport.claimInvite': 'Claim partner invitation',
    'myPassport.statusLabel': 'Passport status',
    'myPassport.status.unclaimed_draft': 'Unclaimed draft',
    'myPassport.status.inactive': 'Inactive (Private)',
    'myPassport.status.active': 'Active',
    'myPassport.visibilityLabel': 'Passport visibility',
    'myPassport.publicDefaultNotice':
      'Public passports can appear in Discover. You may keep your entire passport or individual records Private before activation.',
    'myPassport.previewActivate': 'Preview & activate passport',
    'myPassport.activatePublic': 'Activate as Public',
    'myPassport.activatePrivate': 'Activate as Private',
    'myPassport.addRecord': 'Add work record',
    'myPassport.editRecord': 'Edit record',
    'myPassport.inviteVerifier': 'Invite verifier',
    'myPassport.privateCredentials': 'Private credentials (never public)',
    'myPassport.credentialValidity': 'Validity',
    'myPassport.credentialAuth': 'Source',
    'myPassport.versionHistory': 'Version & attestation history',
    'myPassport.pendingOffers': 'Organisation-issued record offers',
    'myPassport.acceptOffer': 'Accept into passport',
    'myPassport.declineOffer': 'Decline',

    // Form fields & validation
    'form.engagementType': 'Engagement type',
    'form.organisation': 'Organisation or context',
    'form.orgSuggestions': 'Matching directory entries (select or keep as new unclaimed entry)',
    'form.roleTitle': 'Role or project title',
    'form.startDate': 'Start month (YYYY-MM)',
    'form.endDate': 'End month (YYYY-MM)',
    'form.ongoing': 'Ongoing engagement',
    'form.location': 'City / location',
    'form.country': 'Country',
    'form.sector': 'Sector',
    'form.description': 'Description of work',
    'form.skills': 'Skills (comma-separated)',
    'form.visibility': 'Record visibility',
    'form.materialNote': 'Reason for change (shown on new version)',
    'form.saveRecord': 'Save work record',
    'form.cancel': 'Cancel',
    'validation.roleRequired': 'Please enter a role or project title.',
    'validation.orgRequired': 'Please enter an organisation or project context.',
    'validation.startDateRequired': 'Enter a valid start month (YYYY-MM).',
    'validation.endDateRequired': 'Enter a valid end month (YYYY-MM) or mark ongoing.',
    'validation.dateOrderInvalid': 'End month cannot be earlier than start month.',
    'validation.descriptionRequired': 'Please include a short description of your work.',

    // CV Import (Journey C)
    'cv.title': 'Synthetic CV Import Review',
    'cv.disclaimer':
      'Demo simulation only: no files are uploaded or sent to external services. Choose a bundled synthetic sample below.',
    'cv.chooseFrench': 'Load synthetic French CV (Jeanne)',
    'cv.chooseEnglish': 'Load synthetic English CV',
    'cv.simulateError': 'Simulate extraction error',
    'cv.errorSimulated': 'Simulated extraction could not parse the document layout. Retry or enter records manually.',
    'cv.retry': 'Retry extraction',
    'cv.sourcePanel': 'Source document excerpt',
    'cv.draftPanel': 'Editable private draft fields',
    'cv.uncertainBadge': 'Uncertain / verify',
    'cv.savePrivateDrafts': 'Save as private Self-declared drafts',
    'cv.savedNotice': 'Saved as private Self-declared drafts. Review visibility before activating.',

    // Verification & Requests (Journey D & G)
    'requests.title': 'Requests, Invitations & Enquiries',
    'requests.incomingInvites': 'Scoped verification requests for you',
    'requests.outgoingInvites': 'Verification requests you sent',
    'requests.enquiriesTitle': 'Private collaboration enquiries',
    'requests.scopeWarning':
      'Only the scoped facts authorised by the passport owner are visible below.',
    'requests.confirm': 'Confirm facts',
    'requests.decline': 'Decline',
    'requests.clarify': 'Request clarification',
    'requests.notePlaceholder': 'Optional context or clarification note...',
    'requests.expiredNotice': 'This invitation has expired and cannot be used.',
    'requests.lifecycleTools': 'Demo lifecycle controls (Check K)',
    'requests.expireAttestation': 'Simulate expiry',
    'requests.revokeAttestation': 'Revoke attestation',
    'requests.accept': 'Accept',
    'requests.ignore': 'Ignore',

    // Organisation Workspace (Journey E & Check L)
    'org.title': 'Organisation Workspace & Directory',
    'org.selectOrg': 'Inspect organisation',
    'org.deniedBanner':
      'Access denied: your active persona does not hold active delegated authority for this organisation.',
    'org.claimButton': 'Submit organisation claim',
    'org.appealButton': 'Submit appeal / evidence',
    'org.claimExplanation':
      'A directory entry or business email alone grants no administrative rights until verified.',
    'org.queueTitle': 'Scoped verification queue',
    'org.confirmRecord': 'Confirm as organisation',
    'org.issueOfferTitle': 'Issue synthetic work record to an individual',
    'org.issueButton': 'Issue record offer',
    'org.authorityTitle': 'Delegated representative authority (Check L)',
    'org.suspendRep': 'Suspend authority',
    'org.revokeRep': 'Revoke authority',
    'org.restoreRep': 'Restore active authority',
    'org.authorityEffectNotice':
      'Suspending or revoking authority immediately prevents records confirmed by this representative from appearing as currently organisation-confirmed.',

    // Relationships, Endorsements & Recommendations (Journey F)
    'rel.title': 'Connections, Endorsements & Recommendations',
    'rel.suggestions': 'Suggested connections (unverified until accepted)',
    'rel.pending': 'Pending connection requests',
    'rel.accepted': 'Accepted connections',
    'rel.sendRequest': 'Send connection request',
    'rel.endorseTitle': 'Endorse an observed skill',
    'rel.recommendTitle': 'Write a voluntary recommendation',
    'rel.noPublicScores': 'No public counts, scores, or rankings are displayed.',

    // For You (Journey G)
    'forYou.title': 'For You',
    'forYou.subtitle': 'Explainable suggestions grounded strictly in public passport context.',
    'forYou.toggleLabel': 'Personalised suggestions',
    'forYou.disabledNotice': 'Personalisation is disabled. Enable it in Settings or below to view public suggestions.',
    'forYou.enquire': 'Collaboration enquiry',

    // Sharing & Privacy (Journey H)
    'share.title': 'Sharing & Privacy Controls',
    'share.selectRecords': 'Select records for scoped share',
    'share.labelInput': 'Share link label',
    'share.expiryInput': 'Optional expiry date',
    'share.includeRecs': 'Include public recommendations',
    'share.previewRecipient': 'Preview recipient view',
    'share.createLink': 'Create share link & QR',
    'share.activeGrants': 'Existing share grants',
    'share.revoke': 'Revoke access',
    'share.revoked': 'Revoked',
    'share.openSimulatedLink': 'Test recipient link view',
    'share.staticSnapshotNote':
      'Static exports are dated snapshots; previously downloaded copies cannot be recalled.',
    'share.downloadSnapshot': 'Export dated snapshot (JSON)',
    'share.accessDeniedTitle': 'Shared link unavailable',
    'share.accessDeniedRevoked': 'This share grant was revoked by the passport owner.',
    'share.accessDeniedExpired': 'This share grant has expired.',

    // Partner Workspace (Journey I & Check N)
    'partner.title': 'Recruitment Partner Staging Workspace',
    'partner.denied': 'Partner workspace access is restricted to authorised partner operators.',
    'partner.consentTitle': 'Processing authority & candidate notice confirmation',
    'partner.consentCheckbox':
      'Confirm simulated candidate consent / processing authority before staging new drafts',
    'partner.stageBatch': 'Stage synthetic CV batch',
    'partner.draftsTitle': 'Staged private drafts (invisible to public search)',
    'partner.duplicateFlag': 'Unresolved duplicate — resolve before sending invitation',
    'partner.mergeDuplicate': 'Merge duplicates',
    'partner.keepSeparate': 'Keep separate',
    'partner.sendInvite': 'Send single-use invitation',
    'partner.deleteDraft': 'Delete draft (retention)',
    'partner.retentionLabel': 'Retention expiry',
    'partner.claimSectionTitle': 'Claim a partner invitation token',
    'partner.tokenPlaceholder': 'e.g. invite-jeanne-single-use-2026',
    'partner.claimButton': 'Verify & claim draft',

    // Settings & PWA (Check P)
    'settings.title': 'Settings, Language & PWA Controls',
    'settings.offlineCaching': 'Optional offline asset caching (Service Worker)',
    'settings.offlineCachingHelp':
      'Enable to cache app shell assets for low-bandwidth review. Turn off if reviewing frequent updates.',
    'settings.cacheResetTitle': 'Application cache & version recovery',
    'settings.cacheResetHelp':
      'Clears Service Worker and browser Cache Storage to load fresh assets without erasing your demo workspace data.',
    'settings.demoResetHelp':
      'Restores all personas, records, attestations, and partner drafts to the deterministic starting seed.',

    // Errors
    'error.partnerConsentRequired': 'Confirm processing consent before staging or inviting.',
    'error.resolveDuplicatesFirst': 'Resolve duplicate flags before issuing an invitation.',
    'error.wrongPersonInvite':
      'Access denied: this single-use invitation belongs to a different named individual.',
    'error.invitationAlreadyUsed': 'This single-use invitation has already been claimed.',
    'error.invitationExpired': 'This invitation has expired and cannot be used.',
    'error.invitationDeclined': 'This invitation was previously declined.',
    'error.invitationNotFound': 'Invitation token not found or draft deleted.',
    'error.wrongVerifier': 'Only the intended named verifier may respond to this request.',
    'error.orgUnauthorized': 'Action blocked: representative authority or org approval is not active.',
  },
  fr: {
    'app.brand': 'coVouched',
    'app.tagline': 'Passeport professionnel vérifié',
    'app.demoIndicator': 'Espace démo · Données fictives uniquement',
    'app.demoExpand': 'Outils démo',
    'app.demoCollapse': 'Masquer',
    'app.personaLabel': 'Profil',
    'app.visitorLabel': 'Visiteur (déconnecté)',
    'app.fontLabel': 'Police',
    'app.resetDemo': 'Réinitialiser la démo',
    'app.resetCache': 'Vider le cache app',
    'app.resetDemoDone': 'Données de démonstration réinitialisées.',
    'app.offlineBanner': 'Mode hors ligne · Utilisation du stockage local.',
    'app.onlineLabel': 'En ligne',
    'app.offlineLabel': 'Hors ligne',
    'app.installApp': 'Installer l’app',
    'app.installIos': 'Installer sur iPhone',
    'app.installIosTitle': 'Installer coVouched sur iPhone ou iPad',
    'app.installIosSteps': '1. Touchez Partager dans Safari. 2. Choisissez Sur l’écran d’accueil.',
    'app.close': 'Fermer',

    // Navigation
    'nav.home': 'Pour vous',
    'nav.passport': 'Mon passeport',
    'nav.discover': 'Explorer',
    'nav.requests': 'Demandes',
    'nav.relationships': 'Relations',
    'nav.share': 'Partage et confidentialité',
    'nav.cvImport': 'Import CV',
    'nav.orgWorkspace': 'Espace organisation',
    'nav.partnerWorkspace': 'Espace partenaire',
    'nav.settings': 'Paramètres et PWA',
    'nav.accountMenu': 'Compte et espaces',
    'nav.signIn': 'Connexion (Démo)',
    'nav.signOut': 'Passer en visiteur',
    'nav.back': 'Retour',

    // Mandatory glossary
    'term.workPassport': 'Passeport professionnel',
    'term.createPassport': 'Créer votre passeport professionnel',
    'term.explorePassports': 'Explorer les passeports professionnels',
    'term.myPassport': 'Mon passeport',
    'term.workRecord': 'Expérience professionnelle',
    'term.verificationRequest': 'Demande de vérification',
    'term.selfDeclared': 'Déclaré par la personne',
    'term.orgConfirmed': 'Confirmé par l’organisation',
    'term.supervisorConfirmed': 'Confirmé par un superviseur / client',
    'term.peerConfirmed': 'Confirmé par un collègue',
    'term.documentSupported': 'Appuyé par un document',
    'term.requestClarification': 'Demander des précisions',
    'term.private': 'Privé',
    'term.public': 'Public',
    'term.shareSelected': 'Partager les éléments sélectionnés',
    'term.forYou': 'Pour vous',
    'term.collaborationEnquiry': 'Demande de collaboration',

    // Landing & Discovery
    'discover.heroTitle': 'Un passeport professionnel portable aux preuves attribuées.',
    'discover.heroSubtitle':
      'Rassemblez emplois, contrats, missions de conseil, projets et bénévolat. Faites confirmer chaque élément séparément — sans score de popularité ni classement.',
    'discover.searchPlaceholder': 'Rechercher nom, rôle, compétence, organisation ou ville...',
    'discover.searchButton': 'Rechercher',
    'discover.filtersTitle': 'Filtres',
    'discover.clearFilters': 'Effacer les filtres',
    'discover.filterCountry': 'Pays',
    'discover.filterSector': 'Secteur',
    'discover.filterSkill': 'Compétence',
    'discover.filterAvailability': 'Disponibilité',
    'discover.filterEvidence': 'Source de preuve',
    'discover.all': 'Tous',
    'discover.resultsCount': 'passeports publics affichés',
    'discover.emptyTitle': 'Aucun passeport public ne correspond à ces critères',
    'discover.emptyBody':
      'Les passeports privés, brouillons partenaires et éléments privés n’apparaissent jamais ici. Effacez un filtre pour élargir.',
    'discover.whyMatched': 'Correspondance',
    'discover.viewPassport': 'Ouvrir le passeport',
    'discover.recordsUnit': 'expériences publiques',
    'discover.elapsedUnit': 'mois uniques',
    'discover.overlapNote': 'Les périodes simultanées ne sont pas comptées deux fois.',

    // Availability
    'availability.open_to_consultancy': 'Disponible pour missions de conseil',
    'availability.open_to_collaboration': 'Ouvert aux collaborations',
    'availability.open_to_roles': 'À l’écoute d’opportunités',
    'availability.not_currently_seeking': 'Pas en recherche active',

    // Engagement types
    'engagement.employment': 'Emploi salarié',
    'engagement.contract': 'Contrat',
    'engagement.consultancy': 'Mission de conseil',
    'engagement.freelance': 'Indépendant',
    'engagement.project': 'Projet',
    'engagement.internship': 'Stage',
    'engagement.volunteer': 'Bénévolat',
    'engagement.learning': 'Formation',

    // Evidence lifecycle
    'evidence.lifecycle.current': 'Preuve active',
    'evidence.lifecycle.historical_version': 'Historique (version antérieure)',
    'evidence.lifecycle.expired': 'Expirée',
    'evidence.lifecycle.revoked': 'Révoquée',
    'evidence.lifecycle.authority_invalidated': 'Autorité modifiée / invalide',
    'evidence.lifecycle.declined': 'Refusée',
    'evidence.lifecycle.clarification_requested': 'Précisions demandées',
    'evidence.needsReconfirm': 'Modification substantielle — nouvelle confirmation requise',
    'evidence.reason.current': 'Confirmation active liée à la version actuelle.',
    'evidence.reason.historicalVersion':
      'Conservée sur une version précédente ; ne confirme pas les modifications récentes.',
    'evidence.reason.expired': 'La durée de validité de cette attestation a expiré.',
    'evidence.reason.revoked': 'L’attestation a été révoquée et n’est plus active.',
    'evidence.reason.authorityInvalidated':
      'L’autorité du représentant ou l’approbation de l’organisation n’est plus active.',
    'evidence.reason.declined': 'Le vérificateur a décliné ; un refus n’implique jamais une fraude.',
    'evidence.reason.clarification': 'Le vérificateur demande des précisions sur certains faits.',
    'evidence.notEveryClaimVerified':
      'Un passeport peut contenir simultanément des éléments déclarés et confirmés.',

    // Public passport detail
    'passport.overview': 'Aperçu',
    'passport.workHistory': 'Parcours et preuves attribuées',
    'passport.skills': 'Compétences et validations observées',
    'passport.recommendations': 'Recommandations volontaires',
    'passport.privateBoundaryNotice':
      'Les diplômes privés, coordonnées et échanges de vérification restent exclus des vues publiques.',
    'passport.deniedTitle': 'Ce passeport professionnel n’est pas public',
    'passport.deniedBody':
      'Les passeports privés et brouillons partenaires restent invisibles sans partage explicite.',
    'passport.signInToEnquireTitle': 'Connectez-vous pour envoyer une demande de collaboration',
    'passport.signInToEnquireBody':
      'Choisissez un profil de démonstration pour envoyer une demande ciblée et revenir à ce passeport.',
    'passport.sendEnquiry': 'Envoyer la demande',
    'passport.enquiryPurpose': 'Objet de la collaboration',
    'passport.enquiryMessage': 'Message',
    'passport.enquirySent': 'Demande de collaboration privée envoyée.',

    // Individual My Passport & Builder
    'myPassport.emptyTitle': 'Aucun passeport professionnel actif',
    'myPassport.emptyBody':
      'Commencez par une saisie manuelle, importez un CV synthétique ou réclamez une invitation partenaire.',
    'myPassport.startManual': 'Ajouter une première expérience',
    'myPassport.startCv': 'Importer un CV synthétique',
    'myPassport.claimInvite': 'Réclamer une invitation partenaire',
    'myPassport.statusLabel': 'Statut du passeport',
    'myPassport.status.unclaimed_draft': 'Brouillon non réclamé',
    'myPassport.status.inactive': 'Inactif (Privé)',
    'myPassport.status.active': 'Actif',
    'myPassport.visibilityLabel': 'Visibilité du passeport',
    'myPassport.publicDefaultNotice':
      'Les passeports publics apparaissent dans Explorer. Vous pouvez choisir Privé avant l’activation et par élément.',
    'myPassport.previewActivate': 'Prévisualiser et activer',
    'myPassport.activatePublic': 'Activer en Public',
    'myPassport.activatePrivate': 'Activer en Privé',
    'myPassport.addRecord': 'Ajouter une expérience',
    'myPassport.editRecord': 'Modifier',
    'myPassport.inviteVerifier': 'Inviter un vérificateur',
    'myPassport.privateCredentials': 'Diplômes privés (jamais publics)',
    'myPassport.credentialValidity': 'Validité',
    'myPassport.credentialAuth': 'Source',
    'myPassport.versionHistory': 'Historique des versions et attestations',
    'myPassport.pendingOffers': 'Expériences émises par une organisation',
    'myPassport.acceptOffer': 'Accepter dans mon passeport',
    'myPassport.declineOffer': 'Refuser',

    // Form fields & validation
    'form.engagementType': 'Type d’engagement',
    'form.organisation': 'Organisation ou contexte',
    'form.orgSuggestions': 'Suggestions de l’annuaire (sélectionner ou créer une entrée non revendiquée)',
    'form.roleTitle': 'Intitulé du poste ou projet',
    'form.startDate': 'Mois de début (AAAA-MM)',
    'form.endDate': 'Mois de fin (AAAA-MM)',
    'form.ongoing': 'Engagement en cours',
    'form.location': 'Ville / lieu',
    'form.country': 'Pays',
    'form.sector': 'Secteur',
    'form.description': 'Description des missions',
    'form.skills': 'Compétences (séparées par des virgules)',
    'form.visibility': 'Visibilité de l’élément',
    'form.materialNote': 'Motif de modification (sur la nouvelle version)',
    'form.saveRecord': 'Enregistrer l’expérience',
    'form.cancel': 'Annuler',
    'validation.roleRequired': 'Veuillez saisir un intitulé de poste ou projet.',
    'validation.orgRequired': 'Veuillez saisir une organisation ou un contexte.',
    'validation.startDateRequired': 'Saisissez un mois de début valide (AAAA-MM).',
    'validation.endDateRequired': 'Saisissez un mois de fin valide (AAAA-MM) ou cochez en cours.',
    'validation.dateOrderInvalid': 'Le mois de fin ne peut pas précéder le mois de début.',
    'validation.descriptionRequired': 'Veuillez décrire brièvement votre mission.',

    // CV Import
    'cv.title': 'Revue d’import de CV synthétique',
    'cv.disclaimer':
      'Simulation démo uniquement : aucun fichier n’est envoyé vers un service externe. Sélectionnez un exemple fictif.',
    'cv.chooseFrench': 'Charger le CV français (Jeanne)',
    'cv.chooseEnglish': 'Charger le CV anglais',
    'cv.simulateError': 'Simuler une erreur d’extraction',
    'cv.errorSimulated': 'L’extraction simulée a échoué sur cette mise en page. Réessayez ou saisissez manuellement.',
    'cv.retry': 'Réessayer l’extraction',
    'cv.sourcePanel': 'Extrait du document source',
    'cv.draftPanel': 'Champs modifiables du brouillon privé',
    'cv.uncertainBadge': 'Incertain / à vérifier',
    'cv.savePrivateDrafts': 'Enregistrer en brouillons privés (Déclaré par la personne)',
    'cv.savedNotice': 'Enregistré en brouillons privés. Choisissez la visibilité avant activation.',

    // Verification & Requests
    'requests.title': 'Demandes, invitations et collaborations',
    'requests.incomingInvites': 'Demandes de vérification reçues',
    'requests.outgoingInvites': 'Demandes de vérification envoyées',
    'requests.enquiriesTitle': 'Demandes de collaboration privées',
    'requests.scopeWarning':
      'Seuls les faits autorisés par le titulaire du passeport sont visibles ci-dessous.',
    'requests.confirm': 'Confirmer les faits',
    'requests.decline': 'Décliner',
    'requests.clarify': 'Demander des précisions',
    'requests.notePlaceholder': 'Commentaire ou précision facultative...',
    'requests.expiredNotice': 'Cette invitation a expiré et ne peut plus être utilisée.',
    'requests.lifecycleTools': 'Contrôles du cycle de vie (Check K)',
    'requests.expireAttestation': 'Simuler l’expiration',
    'requests.revokeAttestation': 'Révoquer l’attestation',
    'requests.accept': 'Accepter',
    'requests.ignore': 'Ignorer',

    // Organisation Workspace
    'org.title': 'Espace et annuaire des organisations',
    'org.selectOrg': 'Consulter l’organisation',
    'org.deniedBanner':
      'Accès refusé : votre profil actif ne dispose pas d’une autorité déléguée active pour cette organisation.',
    'org.claimButton': 'Soumettre une revendication',
    'org.appealButton': 'Soumettre un recours / justificatif',
    'org.claimExplanation':
      'Une fiche d’annuaire ou un e-mail professionnel ne confère aucun droit administratif sans vérification.',
    'org.queueTitle': 'File de vérification ciblée',
    'org.confirmRecord': 'Confirmer au nom de l’organisation',
    'org.issueOfferTitle': 'Émettre une expérience fictive pour une personne',
    'org.issueButton': 'Émettre l’offre d’expérience',
    'org.authorityTitle': 'Autorité des représentants délégués (Check L)',
    'org.suspendRep': 'Suspendre l’autorité',
    'org.revokeRep': 'Révoquer l’autorité',
    'org.restoreRep': 'Rétablir l’autorité active',
    'org.authorityEffectNotice':
      'La suspension ou révocation retire immédiatement le statut actif « Confirmé par l’organisation » aux expériences liées.',

    // Relationships
    'rel.title': 'Relations, validations et recommandations',
    'rel.suggestions': 'Suggestions de relations (non vérifiées avant acceptation)',
    'rel.pending': 'Demandes de relation en attente',
    'rel.accepted': 'Relations acceptées',
    'rel.sendRequest': 'Envoyer une demande de relation',
    'rel.endorseTitle': 'Valider une compétence observée',
    'rel.recommendTitle': 'Rédiger une recommandation volontaire',
    'rel.noPublicScores': 'Aucun compteur public, score ou classement n’est affiché.',

    // For You
    'forYou.title': 'Pour vous',
    'forYou.subtitle': 'Suggestions explicables fondées uniquement sur les éléments publics.',
    'forYou.toggleLabel': 'Suggestions personnalisées',
    'forYou.disabledNotice': 'La personnalisation est désactivée. Réactivez-la ici ou dans Paramètres.',
    'forYou.enquire': 'Demande de collaboration',

    // Sharing & Privacy
    'share.title': 'Partage et confidentialité',
    'share.selectRecords': 'Sélectionner les éléments à partager',
    'share.labelInput': 'Libellé du partage',
    'share.expiryInput': 'Date d’expiration facultative',
    'share.includeRecs': 'Inclure les recommandations publiques',
    'share.previewRecipient': 'Aperçu destinataire',
    'share.createLink': 'Créer le lien et QR',
    'share.activeGrants': 'Liens de partage existants',
    'share.revoke': 'Révoquer l’accès',
    'share.revoked': 'Révoqué',
    'share.openSimulatedLink': 'Tester la vue du lien',
    'share.staticSnapshotNote':
      'Les exports statiques sont des instantanés datés ; les copies déjà téléchargées ne peuvent être rappelées.',
    'share.downloadSnapshot': 'Exporter un instantané daté (JSON)',
    'share.accessDeniedTitle': 'Lien de partage indisponible',
    'share.accessDeniedRevoked': 'Ce partage a été révoqué par le titulaire du passeport.',
    'share.accessDeniedExpired': 'Ce lien de partage a expiré.',

    // Partner Workspace
    'partner.title': 'Espace partenaire de recrutement',
    'partner.denied': 'Accès réservé aux opérateurs partenaires autorisés.',
    'partner.consentTitle': 'Confirmation du consentement et de l’autorité de traitement',
    'partner.consentCheckbox':
      'Confirmer le consentement simulé des candidats avant de préparer un nouveau lot',
    'partner.stageBatch': 'Préparer un lot CV synthétique',
    'partner.draftsTitle': 'Brouillons privés en attente (invisibles dans Explorer)',
    'partner.duplicateFlag': 'Doublon non résolu — à traiter avant l’invitation',
    'partner.mergeDuplicate': 'Fusionner les doublons',
    'partner.keepSeparate': 'Conserver séparés',
    'partner.sendInvite': 'Envoyer une invitation à usage unique',
    'partner.deleteDraft': 'Supprimer (rétention)',
    'partner.retentionLabel': 'Expiration de rétention',
    'partner.claimSectionTitle': 'Réclamer un jeton d’invitation partenaire',
    'partner.tokenPlaceholder': 'ex. invite-jeanne-single-use-2026',
    'partner.claimButton': 'Vérifier et réclamer le brouillon',

    // Settings & PWA
    'settings.title': 'Paramètres, langue et PWA',
    'settings.offlineCaching': 'Mise en cache hors ligne facultative (Service Worker)',
    'settings.offlineCachingHelp':
      'Active la mise en cache des ressources pour une consultation à faible débit. Désactivez si vous testez des mises à jour.',
    'settings.cacheResetTitle': 'Cache applicatif et récupération de version',
    'settings.cacheResetHelp':
      'Vide le cache du Service Worker pour charger les derniers fichiers sans effacer vos données de démonstration.',
    'settings.demoResetHelp':
      'Restaure tous les profils, expériences, attestations et brouillons partenaires à l’état initial.',

    // Errors
    'error.partnerConsentRequired': 'Confirmez le consentement de traitement avant de continuer.',
    'error.resolveDuplicatesFirst': 'Résolvez les doublons avant d’envoyer une invitation.',
    'error.wrongPersonInvite':
      'Accès refusé : cette invitation à usage unique est liée à une autre personne.',
    'error.invitationAlreadyUsed': 'Cette invitation à usage unique a déjà été utilisée.',
    'error.invitationExpired': 'Cette invitation a expiré et ne peut plus être utilisée.',
    'error.invitationDeclined': 'Cette invitation a déjà été refusée.',
    'error.invitationNotFound': 'Jeton d’invitation introuvable ou brouillon supprimé.',
    'error.wrongVerifier': 'Seul le vérificateur désigné peut répondre à cette demande.',
    'error.orgUnauthorized': 'Action bloquée : autorité du représentant ou approbation inactive.',
  },
};

export function createTranslator(lang: Language) {
  return (key: string): string => DICTIONARY[lang][key] ?? DICTIONARY.en[key] ?? key;
}

export function formatMonthYear(ym: string | undefined, lang: Language): string {
  if (!ym) return '';
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatFullDate(isoDate: string | undefined, lang: Language): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate + (isoDate.length === 10 ? 'T00:00:00Z' : ''));
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}
