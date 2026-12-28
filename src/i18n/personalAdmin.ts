import type { Language, SummaryField } from '../domain';

const fields: Record<SummaryField, string> = {
  summary: 'Professional summary', skills: 'Skills', availability: 'Availability', recentWork: 'Recent work experience',
  records: 'Public record and confirmation summary', representation: 'Recruitment representation',
};

const en = {
  profile: {
    title: 'Profile', intro: 'Who you are on coVouched. What others see is set in Settings.',
    name: 'Name', headline: 'Professional headline', summary: 'Professional summary', city: 'City', country: 'Country', notSet: 'Not set',
    languages: 'Languages', none: 'None added', availability: 'Availability', save: 'Save profile', saved: 'Profile saved.',
    account: 'Account information', email: 'Account email (never shown to others)',
    showRepresentation: 'Show my active representation on my summary card', manage: 'Who sees what',
  },
  settings: {
    privacy: 'Privacy and permissions', sharing: 'Sharing and access', personalisation: 'Personalisation', language: 'Language',
    notifications: 'Notifications', account: 'Account and security', app: 'App and device',
    discoverability: 'Public summary visibility', discoverabilityNote: 'Every active Work Passport has a summary card. Name, photograph, professional headline, city and country are always shown where you supplied them.',
    visible: 'Visible', fields, fixed: ['Name', 'Profile photograph', 'Professional headline', 'City and country'],
    preview: 'Summary card preview',
    passportAccess: 'Passport access', visibility: 'Work Passport', public: 'Public: anyone can open the items you marked public',
    private: 'Private: you approve who opens more than the summary', allowRequests: 'Allow people to request access',
    approved: 'People with access', noApproved: 'Nobody has approved access.', withdraw: 'Withdraw',
    records: 'Record visibility', recordsNote: 'Each record and qualification has its own Public or Private control in My Passport.', openPassport: 'Open My Passport',
    engagement: 'Engagement permissions', engagementNote: 'Seeing your passport never permits presenting you, assessing you or adding you to an assignment.',
    evaluation: 'I permit evaluation of my public records',
    evaluationNote: 'When on, a procuring institution may evaluate your public records when you are proposed for a team, without asking again. Private records are never included, and a private passport needs your agreement each time.',
    firmUses: 'may use the records you reviewed when claiming.', stop: 'Stop sharing', stopped: 'Sharing stopped.',
    personalisationLabel: 'Personalised suggestions', personalisationNote: 'Turning this off hides suggestions only. Your activity, requests and passport tools stay.',
    notificationsNote: 'This prototype sends no email, SMS or push messages. Pending items appear under Requests.',
    accountNote: 'Password, sign-in and device security are not simulated here. Use Sign out in the account menu.',
  },
};

const fr: typeof en = {
  profile: {
    title: 'Profil', intro: 'Qui vous êtes sur coVouched. Ce que les autres voient se règle dans Paramètres.',
    name: 'Nom', headline: 'Titre professionnel', summary: 'Résumé professionnel', city: 'Ville', country: 'Pays', notSet: 'Non renseigné',
    languages: 'Langues', none: 'Aucune', availability: 'Disponibilité', save: 'Enregistrer le profil', saved: 'Profil enregistré.',
    account: 'Informations du compte', email: 'Adresse du compte (jamais montrée)',
    showRepresentation: 'Afficher ma représentation active sur ma fiche résumée', manage: 'Qui voit quoi',
  },
  settings: {
    privacy: 'Confidentialité et autorisations', sharing: 'Partage et accès', personalisation: 'Personnalisation', language: 'Langue',
    notifications: 'Notifications', account: 'Compte et sécurité', app: 'Application et appareil',
    discoverability: 'Visibilité du résumé public', discoverabilityNote: 'Chaque Work Passport actif a une fiche résumée. Nom, photo, titre professionnel, ville et pays sont toujours affichés lorsque vous les avez renseignés.',
    visible: 'Visible',
    fields: {
      summary: 'Résumé professionnel', skills: 'Compétences', availability: 'Disponibilité', recentWork: 'Expérience récente',
      records: 'Résumé des éléments publics et confirmations', representation: 'Représentation en recrutement',
    },
    fixed: ['Nom', 'Photo de profil', 'Titre professionnel', 'Ville et pays'],
    preview: 'Aperçu de la fiche',
    passportAccess: 'Accès au passeport', visibility: 'Work Passport', public: 'Public : chacun peut ouvrir les éléments marqués publics',
    private: 'Privé : vous approuvez qui voit plus que le résumé', allowRequests: 'Autoriser les demandes d’accès',
    approved: 'Personnes autorisées', noApproved: 'Aucun accès approuvé.', withdraw: 'Retirer',
    records: 'Visibilité des éléments', recordsNote: 'Chaque expérience et qualification a son propre réglage Public ou Privé dans Mon passeport.', openPassport: 'Ouvrir Mon passeport',
    engagement: 'Autorisations d’engagement', engagementNote: 'Voir votre passeport ne permet jamais de vous présenter, de vous évaluer ou de vous ajouter à une mission.',
    evaluation: 'J’autorise l’évaluation de mes éléments publics',
    evaluationNote: 'Si activé, une institution acheteuse peut évaluer vos éléments publics lorsque vous êtes proposé dans une équipe, sans redemander. Les éléments privés ne sont jamais inclus, et un passeport privé exige votre accord à chaque fois.',
    firmUses: 'peut utiliser les éléments que vous avez vérifiés à la revendication.', stop: 'Arrêter le partage', stopped: 'Partage arrêté.',
    personalisationLabel: 'Suggestions personnalisées', personalisationNote: 'Désactiver masque seulement les suggestions. Activité, demandes et outils du passeport restent.',
    notificationsNote: 'Ce prototype n’envoie ni e-mail, ni SMS, ni notification. Les éléments en attente sont dans Demandes.',
    accountNote: 'Mot de passe, connexion et sécurité de l’appareil ne sont pas simulés ici. Déconnectez-vous depuis le menu du compte.',
  },
};

export const ADMIN_COPY: Record<Language, typeof en> = { en, fr };
