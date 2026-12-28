import { Language } from '../domain';

/** Copy for the Work Passport refinement: pickers, visibility, evidence, certificate status, skills. */
const en = {
  date: { year: 'Year', month: 'Month', day: 'Day', monthUnknown: 'Month unknown', chooseYear: 'Year…', chooseMonth: 'Month…', chooseDay: 'Day…', ongoing: 'Ongoing' },
  vis: {
    public: 'Public', private: 'Private', for: (x: string) => `Visibility of ${x}`,
    alwaysPrivate: 'Always private',
    phoneWarn: 'A public telephone number can be read and copied by anyone, and used to call or message you.',
    dobWarn: 'A public date of birth can be copied and misused, for example for identity fraud or age discrimination.',
    ageShown: 'Show only my age', fullShown: 'Show my full date of birth', dobShowAs: 'What others see',
    inactive: 'Your passport is private, so nobody else can see these yet.',
  },
  photo: {
    label: 'Profile picture (optional)', note: 'Prototype: choose a fictional illustration. No file is uploaded or read from your device.',
    add: 'Add picture', replace: 'Replace picture', remove: 'Remove picture', preview: 'Your profile picture', choose: 'Fictional pictures', none: 'No picture', cancel: 'Cancel',
    alt: (n: string) => `Profile picture of ${n}`,
  },
  status: {
    self_declared: 'Self-declared', evidence_attached: 'Supporting evidence attached', document_supported: 'Document-supported',
    certificate_provided: 'Certificate provided', organisation_confirmed: 'Organisation-confirmed', supervisor_confirmed: 'Supervisor-confirmed',
    peer_confirmed: 'Peer-confirmed', certificate_verified: 'Certificate verified',
  },
  review: {
    byIssuer: (org: string, date: string) => `Confirmed with the issuer by an authorised reviewer at ${org} on ${date} (simulated review).`,
    byDocument: (org: string, date: string) => `Document looked at by ${org} on ${date}. Not confirmed with the issuer (simulated review).`,
    notConfirmed: (org: string, date: string) => `Reviewed by ${org} on ${date}. Result: the review did not confirm this (simulated review).`,
    removeResult: (org: string) => `Stop sharing with ${org} and remove its result`,
    scope: 'Scope',
    share: 'Share for review', shareWith: 'Authorised reviewer', shareNote: 'Only this one item is shared, with this organisation. Simulated review.',
    pending: (org: string) => `Shared with ${org}. Waiting for review.`, withdraw: 'Stop sharing',
    queueTitle: 'Certificate reviews shared with you', queueNote: 'Simulated authorised review. You see only the items their owners shared with your organisation.',
    method: 'What did you check?', methodDocument: 'I looked at the document only', methodIssuer: 'I confirmed it with the issuer',
    outcome: 'Outcome', confirmed: 'Confirmed', notConfirmedOpt: 'Not confirmed', scopeLabel: 'Scope of your check', scopePh: 'e.g. Award title, holder name and year',
    record: 'Record review', needScope: 'Describe what you checked.', reviewed: 'Review recorded',
  },
  ev: {
    title: 'Evidence (private)', none: 'No evidence attached.', add: 'Add evidence', addCert: 'Add certificate', replace: 'Replace', remove: 'Remove',
    name: 'Evidence name', kind: 'Type', file: 'Fictional file', chooseFile: 'No file', url: 'Link (URL)', certUrl: 'Certificate URL (optional)',
    save: 'Save evidence', cancel: 'Cancel',
    privacy: 'Files and links stay private. Others only see that something was provided, never the file or link. It does not confirm anything.',
    certNote: 'Choose a fictional file, enter a certificate URL, or both.',
    fileOrUrl: 'Choose a fictional file or enter a certificate URL.',
  },
  skills: {
    add: 'Add a skill', placeholder: 'Type to search skills', custom: (q: string) => `Add “${q}” as your own skill`,
    results: (n: number) => `${n} suggestions`, remove: (s: string) => `Remove ${s}`, selected: 'Selected skills',
    suggested: 'Suggested for you', from: (s: string) => `From: ${s}`, fromList: 'Already on your passport',
    neverAuto: 'Suggestions are only added when you select them.',
    qualification: 'Skills from this qualification (optional)',
    endorseSuggestions: 'Skills shown on this passport',
    related: 'Related skills',
  },
  publish: {
    button: 'Publish Work Passport', buttonPrivate: 'Activate Work Passport privately',
    modeLabel: 'Work Passport', modeHint: 'Public: your summary is in Discover and anyone can open the items marked Public. Private: your summary (name, photo, headline, location) is still in Discover, but you approve who opens more.',
    will: 'What will be visible', nothing: 'Nothing. Your passport stays private until you make it public.', never: 'Always private: account email, evidence files and certificate links.',
    intro: 'Check everything and set what others can see. Nothing is visible until you publish.',
    photo: 'Profile picture', name: 'Name',
  },
  discover: {
    confirmed: (n: number) => `${n} confirmed ${n === 1 ? 'record' : 'records'}`,
    selfDeclared: (n: number) => `${n} self-declared ${n === 1 ? 'record' : 'records'}`,
    allSelf: 'Self-declared', noClaims: 'No public claims yet',
    matched: { name: 'Name', headline: 'Headline', location: 'Location', skill: 'Skill', org: 'Organisation', role: 'Role', qualification: 'Qualification', evidence: 'Evidence' },
    contact: 'Telephone', birth: 'Date of birth', age: (n: number) => `Age ${n}`,
  },
  other: { title: 'Other skills', intro: 'Skills you saved earlier that are not on a record yet. Keep them, move them to a record, or remove them.', addTo: 'Move to a record', remove: 'Remove' },
  card: { records: (n: number) => `${n} public ${n === 1 ? 'record' : 'records'}`, months: (n: number) => `${n} ${n === 1 ? 'month' : 'months'} of work`, work: 'Work', study: 'Qualification', tags: 'Skills and focus' },
  manage: { title: 'Passport details and visibility', intro: 'Changes apply immediately to Discover, your public passport and shared views.', profile: 'Profile and languages', education: 'Education and qualifications', skills: 'Skills and languages' },
};

export type RefineCopy = typeof en;

const fr: RefineCopy = {
  date: { year: 'Année', month: 'Mois', day: 'Jour', monthUnknown: 'Mois inconnu', chooseYear: 'Année…', chooseMonth: 'Mois…', chooseDay: 'Jour…', ongoing: 'En cours' },
  vis: {
    public: 'Public', private: 'Privé', for: (x) => `Visibilité : ${x}`,
    alwaysPrivate: 'Toujours privé',
    phoneWarn: 'Un numéro de téléphone public peut être lu et copié par tout le monde, et utilisé pour vous appeler ou vous écrire.',
    dobWarn: 'Une date de naissance publique peut être copiée et détournée, par exemple pour usurper une identité ou discriminer selon l’âge.',
    ageShown: 'Montrer seulement mon âge', fullShown: 'Montrer ma date de naissance complète', dobShowAs: 'Ce que les autres voient',
    inactive: 'Votre passeport est privé : personne d’autre ne peut encore voir ces éléments.',
  },
  photo: {
    label: 'Photo de profil (facultative)', note: 'Prototype : choisissez une illustration fictive. Aucun fichier n’est envoyé ni lu depuis votre appareil.',
    add: 'Ajouter une image', replace: 'Remplacer l’image', remove: 'Retirer l’image', preview: 'Votre photo de profil', choose: 'Images fictives', none: 'Aucune image', cancel: 'Annuler',
    alt: (n) => `Photo de profil de ${n}`,
  },
  status: {
    self_declared: 'Déclaré par la personne', evidence_attached: 'Justificatif joint', document_supported: 'Appuyé par un document',
    certificate_provided: 'Certificat fourni', organisation_confirmed: 'Confirmé par l’organisation', supervisor_confirmed: 'Confirmé par un responsable',
    peer_confirmed: 'Confirmé par un collègue', certificate_verified: 'Certificat vérifié',
  },
  review: {
    byIssuer: (org, date) => `Confirmé auprès de l’émetteur par une personne habilitée de ${org} le ${date} (examen simulé).`,
    byDocument: (org, date) => `Document consulté par ${org} le ${date}. Non confirmé auprès de l’émetteur (examen simulé).`,
    notConfirmed: (org, date) => `Examiné par ${org} le ${date}. Résultat : l’examen ne l’a pas confirmé (examen simulé).`,
    removeResult: (org: string) => `Arrêter le partage avec ${org} et retirer son résultat`,
    scope: 'Portée',
    share: 'Partager pour examen', shareWith: 'Vérificateur habilité', shareNote: 'Seul cet élément est partagé, avec cette organisation. Examen simulé.',
    pending: (org) => `Partagé avec ${org}. En attente d’examen.`, withdraw: 'Arrêter le partage',
    queueTitle: 'Certificats partagés avec vous pour examen', queueNote: 'Examen habilité simulé. Vous ne voyez que les éléments partagés avec votre organisation par leur titulaire.',
    method: 'Qu’avez-vous vérifié ?', methodDocument: 'J’ai seulement consulté le document', methodIssuer: 'Je l’ai confirmé auprès de l’émetteur',
    outcome: 'Résultat', confirmed: 'Confirmé', notConfirmedOpt: 'Non confirmé', scopeLabel: 'Portée de votre vérification', scopePh: 'ex. intitulé, nom du titulaire et année',
    record: 'Enregistrer l’examen', needScope: 'Décrivez ce que vous avez vérifié.', reviewed: 'Examen enregistré',
  },
  ev: {
    title: 'Justificatifs (privés)', none: 'Aucun justificatif joint.', add: 'Ajouter un justificatif', addCert: 'Ajouter un certificat', replace: 'Remplacer', remove: 'Retirer',
    name: 'Nom du justificatif', kind: 'Type', file: 'Fichier fictif', chooseFile: 'Aucun fichier', url: 'Lien (URL)', certUrl: 'URL du certificat (facultative)',
    save: 'Enregistrer le justificatif', cancel: 'Annuler',
    privacy: 'Les fichiers et liens restent privés. Les autres voient seulement qu’un élément a été fourni, jamais le fichier ni le lien. Cela ne confirme rien.',
    certNote: 'Choisissez un fichier fictif, saisissez l’URL du certificat, ou les deux.',
    fileOrUrl: 'Choisissez un fichier fictif ou saisissez l’URL du certificat.',
  },
  skills: {
    add: 'Ajouter une compétence', placeholder: 'Saisissez pour chercher', custom: (q) => `Ajouter « ${q} » comme compétence personnelle`,
    results: (n) => `${n} suggestions`, remove: (s) => `Retirer ${s}`, selected: 'Compétences choisies',
    suggested: 'Suggestions pour vous', from: (s) => `D’après : ${s}`, fromList: 'Déjà sur votre passeport',
    neverAuto: 'Une suggestion n’est ajoutée que si vous la sélectionnez.',
    qualification: 'Compétences liées à cette qualification (facultatif)',
    endorseSuggestions: 'Compétences affichées sur ce passeport',
    related: 'Compétences proches',
  },
  publish: {
    button: 'Publier le passeport professionnel', buttonPrivate: 'Activer le passeport en privé',
    modeLabel: 'Passeport professionnel', modeHint: 'Public : votre résumé figure dans Découvrir et chacun peut ouvrir les éléments marqués Public. Privé : votre résumé (nom, photo, titre, lieu) reste dans Découvrir, mais vous approuvez qui peut en voir plus.',
    will: 'Ce qui sera visible', nothing: 'Rien. Votre passeport reste privé tant que vous ne le rendez pas public.', never: 'Toujours privés : e-mail du compte, fichiers justificatifs et liens de certificat.',
    intro: 'Vérifiez tout et choisissez ce que les autres peuvent voir. Rien n’est visible avant la publication.',
    photo: 'Photo de profil', name: 'Nom',
  },
  discover: {
    confirmed: (n) => `${n} élément${n === 1 ? '' : 's'} confirmé${n === 1 ? '' : 's'}`,
    selfDeclared: (n) => `${n} élément${n === 1 ? '' : 's'} déclaré${n === 1 ? '' : 's'}`,
    allSelf: 'Déclaré par la personne', noClaims: 'Aucune information publique pour l’instant',
    matched: { name: 'Nom', headline: 'Titre', location: 'Lieu', skill: 'Compétence', org: 'Organisation', role: 'Fonction', qualification: 'Qualification', evidence: 'Preuve' },
    contact: 'Téléphone', birth: 'Date de naissance', age: (n) => `${n} ans`,
  },
  other: { title: 'Autres compétences', intro: 'Compétences enregistrées plus tôt et pas encore liées à un élément. Gardez-les, déplacez-les vers un élément ou retirez-les.', addTo: 'Déplacer vers un élément', remove: 'Retirer' },
  card: { records: (n) => `${n} élément${n === 1 ? '' : 's'} public${n === 1 ? '' : 's'}`, months: (n) => `${n} mois d’expérience`, work: 'Travail', study: 'Qualification', tags: 'Compétences et domaine' },
  manage: { title: 'Détails du passeport et visibilité', intro: 'Les changements s’appliquent immédiatement à Découvrir, à votre passeport public et aux vues partagées.', profile: 'Profil et langues', education: 'Formation et qualifications', skills: 'Compétences et langues' },
};

export const REFINE_COPY: Record<Language, RefineCopy> = { en, fr };

/** "2018" stays "2018": an unknown month is never shown as January. */
export function formatPartialDate(value: string, lang: Language): string {
  if (!/^\d{4}(-\d{2}){0,2}$/.test(value)) return value;
  const [y, m, d] = value.split('-').map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: d ? 'numeric' : undefined,
    month: d ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Wording for an experience total. An incomplete total is a lower bound and says why. */
export function experienceText(months: number, incomplete: boolean, lang: Language): { total: string; note?: string } {
  const counted = REFINE_COPY[lang].card.months(months);
  if (!incomplete) return { total: counted };
  const fr = lang === 'fr';
  return {
    total: months > 0 ? `${fr ? 'Au moins' : 'At least'} ${counted}` : fr ? 'Total non calculé' : 'Total not calculated',
    note: fr
      ? 'Certaines dates n’indiquent que l’année : le total est incomplet.'
      : 'Some dates give only the year, so this total is incomplete.',
  };
}

export const presentLabel = (lang: Language): string => (lang === 'fr' ? 'Aujourd’hui' : 'Present');
