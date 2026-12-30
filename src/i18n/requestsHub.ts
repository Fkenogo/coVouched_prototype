import type { Language, RequestType } from '../domain';

const types: Record<RequestType, string> = {
  work_verification: 'Work verification',
  qualification_confirmation: 'Qualification confirmation',
  institution_record: 'Institution-issued record',
  correction: 'Academic correction or enquiry',
  representation: 'Recruitment representation',
  opportunity: 'Opportunity',
  presentation: 'Permission to present you',
  connection: 'Connection',
  enquiry: 'Collaboration enquiry',
  participation: 'Assignment participation',
  candidate_evidence: 'Candidate evidence sharing',
  access: 'Private passport access',
};

const en = {
  title: 'Requests',
  intro: 'Every request has its own answer. Accepting one never gives another permission.',
  tabs: { received: 'Received', sent: 'Sent', history: 'History' },
  typeLabel: 'Type', allTypes: 'All types', empty: 'Nothing here.', types,
  sentLabel: 'Sent by you', receivedLabel: 'Received',
  status: {} as Record<string, string>,
  accept: 'Accept', approve: 'Approve access', decline: 'Decline', withdraw: 'Withdraw access', cancel: 'Cancel request',
  claimHint: 'Invited by an organisation or institution to claim a draft?', claimAction: 'Enter an invitation',
};

const fr: typeof en = {
  title: 'Demandes',
  intro: 'Chaque demande a sa propre réponse. En accepter une ne donne aucune autre autorisation.',
  tabs: { received: 'Reçues', sent: 'Envoyées', history: 'Historique' },
  typeLabel: 'Type', allTypes: 'Tous les types', empty: 'Rien ici.',
  types: {
    work_verification: 'Vérification d’expérience',
    qualification_confirmation: 'Confirmation de qualification',
    institution_record: 'Dossier délivré par un établissement',
    correction: 'Correction ou question académique',
    representation: 'Représentation en recrutement',
    opportunity: 'Opportunité',
    presentation: 'Autorisation de vous présenter',
    connection: 'Mise en relation',
    enquiry: 'Demande de collaboration',
    participation: 'Participation à une mission',
    candidate_evidence: 'Partage de justificatifs de candidature',
    access: 'Accès à un passeport privé',
  },
  sentLabel: 'Envoyée par vous', receivedLabel: 'Reçue',
  status: {
    pending: 'en attente', accepted: 'acceptée', declined: 'refusée', approved: 'approuvée', withdrawn: 'retirée', cancelled: 'annulée',
    confirmed: 'confirmée', verified: 'confirmée', rejected: 'refusée', clarification_requested: 'précision demandée', active: 'active',
    ended: 'terminée', awaiting: 'en attente', interested: 'intéressé', granted: 'accordée', requested: 'demandée', responded: 'répondue',
    revoked: 'révoquée', claimed: 'acceptée', issued: 'en attente', open: 'ouverte', answered: 'répondue', closed: 'close', ignored: 'ignorée',
    expired: 'expirée', not_awarding_institution: 'renvoyée',
  },
  accept: 'Accepter', approve: 'Autoriser l’accès', decline: 'Refuser', withdraw: 'Retirer l’accès', cancel: 'Annuler la demande',
  claimHint: 'Une organisation ou un établissement vous invite à revendiquer un brouillon ?', claimAction: 'Saisir une invitation',
};

export const REQUEST_COPY: Record<Language, typeof en> = { en, fr };
