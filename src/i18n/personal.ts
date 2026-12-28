import type { Language } from '../domain';

/** Personal workspace copy added by COU-WS-PER-001. */
const en = {
  card: {
    pending: 'Access requested', open: 'Open Work Passport',
    private: 'Private Work Passport',
    request: 'Request access',
    controlled: 'Additional information is controlled by the passport holder.',
    representedBy: (names: string) => `Recruitment representation: ${names}`,
    work: 'Recent work',
    study: 'Qualification',
  },
  access: {
    title: 'Private Work Passport',
    body: 'The holder decides who sees more than this summary. Approval shows only the records they have marked visible.',
    purpose: 'Why are you asking?',
    send: 'Request access',
    sent: 'Your request is with the passport holder. Nothing more is shown until they approve it.',
    cancel: 'Cancel request',
    declined: 'The holder declined your earlier request. You may ask again with a new purpose.',
    closed: 'The holder is not accepting access requests.',
    signIn: 'Sign in to request access.',
    notPermission: 'Access to a passport does not permit evaluation, presentation to a client or participation in an assignment.',
    signInFirst: 'Sign in to request access.',
    unavailable: 'Access cannot be requested for this passport.',
    duplicate: 'You already have a request for this passport.',
    purposeRequired: 'Say why you are asking.',
  },
};

const fr: typeof en = {
  card: {
    pending: 'Accès demandé', open: 'Ouvrir le Work Passport',
    private: 'Work Passport privé',
    request: 'Demander l’accès',
    controlled: 'Les informations complémentaires sont contrôlées par le titulaire.',
    representedBy: (names) => `Représentation en recrutement : ${names}`,
    work: 'Expérience récente',
    study: 'Qualification',
  },
  access: {
    title: 'Work Passport privé',
    body: 'Le titulaire décide qui voit plus que ce résumé. Une autorisation ne montre que les éléments qu’il a rendus visibles.',
    purpose: 'Pourquoi demandez-vous l’accès ?',
    send: 'Demander l’accès',
    sent: 'Votre demande est auprès du titulaire. Rien de plus n’est affiché tant qu’il ne l’a pas approuvée.',
    cancel: 'Annuler la demande',
    declined: 'Le titulaire a refusé votre demande précédente. Vous pouvez en envoyer une autre avec un nouveau motif.',
    closed: 'Le titulaire n’accepte pas les demandes d’accès.',
    signIn: 'Connectez-vous pour demander l’accès.',
    notPermission: 'L’accès à un passeport n’autorise ni évaluation, ni présentation à un client, ni participation à une mission.',
    signInFirst: 'Connectez-vous pour demander l’accès.',
    unavailable: 'L’accès à ce passeport ne peut pas être demandé.',
    duplicate: 'Vous avez déjà une demande pour ce passeport.',
    purposeRequired: 'Indiquez le motif de votre demande.',
  },
};

export const PERSONAL_COPY: Record<Language, typeof en> = { en, fr };
