import type { Language } from '../domain';

export interface ConnectionsCopy {
  title: string;
  intro: string;
  noScores: string;
  connected: string;
  connectedEmpty: string;
  suggested: string;
  suggestedIntro: string;
  suggestedEmpty: string;
  pending: string;
  pendingEmpty: string;
  incoming: string;
  outgoing: string;
  awaiting: string;
  accept: string;
  decline: string;
  viewPassport: string;
  passportNotShared: string;
  since: string;
  reasonOrg: (org: string) => string;
  reasonSector: (sector: string) => string;
  relType: Record<string, string>;
  /** Actions on a viewed Work Passport */
  panel: {
    title: string;
    intro: string;
    connectTitle: string;
    connectHelp: string;
    typeLabel: string;
    contextLabel: string;
    contextRequired: string;
    send: string;
    sent: string;
    alreadyPending: string;
    alreadyConnected: string;
    respondIncoming: string;
    endorseTitle: string;
    endorseHelp: string;
    skillLabel: string;
    observedLabel: string;
    endorseSubmit: string;
    endorseDone: string;
    endorseRequired: string;
    endorseDuplicate: string;
    recommendTitle: string;
    recommendHelp: string;
    bodyLabel: string;
    recContextLabel: string;
    recommendSubmit: string;
    recommendDone: string;
    recommendRequired: string;
    visibilityLabel: string;
    public: string;
    private: string;
    distinct: string;
    signedOut: string;
  };
}

export const CONNECTIONS_COPY: Record<Language, ConnectionsCopy> = {
  en: {
    title: 'Connections',
    intro: 'People you have worked with. Open a Work Passport to connect, endorse a skill or write a recommendation.',
    noScores: 'No public counts, scores or rankings are shown.',
    connected: 'Connected Work Passports',
    connectedEmpty: 'No connections yet. Suggested connections appear below when you share context with other people.',
    suggested: 'Suggested connections',
    suggestedIntro: 'Suggested because of context you share. A suggestion is not a connection and not verification.',
    suggestedEmpty: 'No suggestions right now. They appear when other members’ public passports share an organisation or sector with yours. Adding records helps.',
    pending: 'Pending connection requests',
    pendingEmpty: 'No pending requests.',
    incoming: 'Wants to connect with you',
    outgoing: 'Request sent',
    awaiting: 'Awaiting their response',
    accept: 'Accept',
    decline: 'Decline',
    viewPassport: 'View Work Passport',
    passportNotShared: 'Work Passport not shared with you',
    since: 'Since',
    reasonOrg: (o) => `You both have experience at ${o}`,
    reasonSector: (s) => `You both work in ${s}`,
    relType: {
      supervisor_to_report: 'Supervisor',
      report_to_supervisor: 'Reported to',
      collaborator: 'Collaborator',
      client_to_consultant: 'Client / consultant',
    },
    panel: {
      title: 'Connect and recommend',
      intro: 'Connections, endorsements and recommendations are separate. None of them verifies a record.',
      connectTitle: 'Request a connection',
      connectHelp: 'They must accept before you are connected.',
      typeLabel: 'How you know each other',
      contextLabel: 'Shared context',
      contextRequired: 'Say briefly where you worked together.',
      send: 'Send connection request',
      sent: 'Connection request sent. It stays pending until they respond.',
      alreadyPending: 'Connection request pending',
      alreadyConnected: 'You are connected',
      respondIncoming: 'They have asked to connect with you.',
      endorseTitle: 'Endorse a skill',
      endorseHelp: 'Say which skill you have seen them use, and where. An endorsement is your observation, not verification of a record.',
      skillLabel: 'Skill you observed',
      observedLabel: 'Where you saw it',
      endorseSubmit: 'Add endorsement',
      endorseDone: 'Endorsement added.',
      endorseRequired: 'Choose a skill and say where you observed it.',
      endorseDuplicate: 'You have already endorsed this skill for this person.',
      recommendTitle: 'Write a recommendation',
      recommendHelp: 'A voluntary, personal opinion. It is not verification of a record.',
      bodyLabel: 'Your recommendation',
      recContextLabel: 'Context (for example the project)',
      recommendSubmit: 'Add recommendation',
      recommendDone: 'Recommendation added.',
      recommendRequired: 'Write a recommendation and its context.',
      visibilityLabel: 'Who can see it on their passport',
      public: 'Public',
      private: 'Private',
      distinct: 'Connection, endorsement, recommendation and verification are four different things.',
      signedOut: 'Sign in to connect, endorse or recommend.',
    },
  },
  fr: {
    title: 'Relations',
    intro: 'Les personnes avec qui vous avez travaillé. Ouvrez un passeport professionnel pour vous connecter, valider une compétence ou écrire une recommandation.',
    noScores: 'Aucun compteur, score ou classement public n’est affiché.',
    connected: 'Passeports professionnels connectés',
    connectedEmpty: 'Pas encore de relations. Les suggestions apparaissent ci-dessous lorsque vous partagez un contexte avec d’autres personnes.',
    suggested: 'Relations suggérées',
    suggestedIntro: 'Suggérées en raison d’un contexte commun. Une suggestion n’est ni une relation ni une vérification.',
    suggestedEmpty: 'Aucune suggestion pour le moment. Elles apparaissent lorsque les passeports publics d’autres membres partagent une organisation ou un secteur avec le vôtre. Ajouter des fiches aide.',
    pending: 'Demandes de relation en attente',
    pendingEmpty: 'Aucune demande en attente.',
    incoming: 'Souhaite se connecter avec vous',
    outgoing: 'Demande envoyée',
    awaiting: 'En attente de sa réponse',
    accept: 'Accepter',
    decline: 'Refuser',
    viewPassport: 'Voir le passeport professionnel',
    passportNotShared: 'Passeport professionnel non partagé avec vous',
    since: 'Depuis',
    reasonOrg: (o) => `Vous avez tous deux de l’expérience chez ${o}`,
    reasonSector: (s) => `Vous travaillez tous deux dans le secteur : ${s}`,
    relType: {
      supervisor_to_report: 'Supérieur',
      report_to_supervisor: 'Sous sa supervision',
      collaborator: 'Collaborateur',
      client_to_consultant: 'Client / consultant',
    },
    panel: {
      title: 'Se connecter et recommander',
      intro: 'Relations, validations de compétences et recommandations sont distinctes. Aucune ne vérifie une fiche.',
      connectTitle: 'Demander une connexion',
      connectHelp: 'La personne doit accepter avant que vous soyez connectés.',
      typeLabel: 'Comment vous vous connaissez',
      contextLabel: 'Contexte commun',
      contextRequired: 'Indiquez brièvement où vous avez travaillé ensemble.',
      send: 'Envoyer la demande de connexion',
      sent: 'Demande envoyée. Elle reste en attente jusqu’à sa réponse.',
      alreadyPending: 'Demande de connexion en attente',
      alreadyConnected: 'Vous êtes connectés',
      respondIncoming: 'Cette personne a demandé à se connecter avec vous.',
      endorseTitle: 'Valider une compétence',
      endorseHelp: 'Indiquez la compétence que vous avez vue à l’œuvre, et où. Une validation est votre observation, pas une vérification de fiche.',
      skillLabel: 'Compétence observée',
      observedLabel: 'Où vous l’avez observée',
      endorseSubmit: 'Ajouter la validation',
      endorseDone: 'Validation ajoutée.',
      endorseRequired: 'Choisissez une compétence et indiquez où vous l’avez observée.',
      endorseDuplicate: 'Vous avez déjà validé cette compétence pour cette personne.',
      recommendTitle: 'Écrire une recommandation',
      recommendHelp: 'Un avis personnel et volontaire. Ce n’est pas une vérification de fiche.',
      bodyLabel: 'Votre recommandation',
      recContextLabel: 'Contexte (par exemple le projet)',
      recommendSubmit: 'Ajouter la recommandation',
      recommendDone: 'Recommandation ajoutée.',
      recommendRequired: 'Rédigez une recommandation et son contexte.',
      visibilityLabel: 'Qui peut la voir sur son passeport',
      public: 'Public',
      private: 'Privé',
      distinct: 'Relation, validation de compétence, recommandation et vérification sont quatre choses différentes.',
      signedOut: 'Connectez-vous pour vous connecter, valider ou recommander.',
    },
  },
};
