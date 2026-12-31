// COU-OP-TRUST-001: prototype-only Trust & Safety matters. Synthetic demonstration data;
// none of it is a production verification result, sanction or adjudication.
import type { TrustMatter } from './operatorTrust';

const t = (en: string, fr: string) => ({ en, fr });
const ev = (date: string, en: string, fr: string) => ({ date, text: t(en, fr) });

export const PROTOTYPE_TRUST_MATTERS: TrustMatter[] = [
  // Verification activity
  {
    ref: 'VER-021', tabs: ['verification'], category: t('Employment verification', 'Vérification d’emploi'),
    subject: t('Employment verification', 'Vérification d’emploi'), status: 'awaiting_response', priority: 'normal',
    raisedAt: '2026-12-04', personId: 'kevin',
    reason: t('No response from the intended verifier yet.', 'Aucune réponse du vérificateur désigné.'),
    history: [ev('2026-12-04', 'Verification requested.', 'Vérification demandée.')],
  },
  {
    ref: 'VER-024', tabs: ['verification'], category: t('Professional reference', 'Référence professionnelle'),
    subject: t('Professional reference', 'Référence professionnelle'), status: 'disputed', priority: 'high',
    raisedAt: '2026-12-07', personId: 'grace', relatedRefs: ['DSP-012'],
    reason: t('The holder disputes the reference. See the related dispute.', 'La personne titulaire conteste la référence. Voir le litige lié.'),
    history: [
      ev('2026-12-07', 'Reference requested.', 'Référence demandée.'),
      ev('2026-12-13', 'Response disputed by the holder.', 'Réponse contestée par la personne titulaire.'),
    ],
  },
  {
    ref: 'VER-028', tabs: ['verification'], category: t('Academic qualification', 'Qualification académique'),
    subject: t('Qualification verification', 'Vérification de qualification'), status: 'completed', priority: 'low',
    raisedAt: '2026-11-18', personId: 'aline', orgId: 'org-horizon',
    reason: t('Completed by the issuing institution.', 'Terminée par l’établissement émetteur.'),
    history: [
      ev('2026-11-18', 'Verification requested.', 'Vérification demandée.'),
      ev('2026-11-27', 'Completed by the institution.', 'Terminée par l’établissement.'),
    ],
  },
  {
    ref: 'VER-031', tabs: ['verification'], category: t('Professional credential', 'Titre professionnel'),
    subject: t('Credential verification', 'Vérification d’un titre'), status: 'unsuccessful', priority: 'normal',
    raisedAt: '2026-11-30', personId: 'esther', relatedRefs: ['CRD-012'],
    reason: t('The issuer could not match the certificate.', 'L’émetteur n’a pas pu rapprocher le certificat.'),
    history: [ev('2026-12-09', 'Issuer reported no match.', 'L’émetteur signale l’absence de correspondance.')],
  },

  // Credential integrity
  {
    ref: 'CRD-008', tabs: ['credentials'], category: t('Academic qualification', 'Qualification académique'),
    subject: t('Academic qualification', 'Qualification académique'), status: 'under_review', priority: 'high',
    raisedAt: '2026-12-09', orgId: 'org-horizon',
    reason: t('Award date on the submitted record differs from the institution’s register.', 'La date d’obtention diffère du registre de l’établissement.'),
    history: [ev('2026-12-09', 'Exception raised during verification.', 'Exception levée lors de la vérification.')],
  },
  {
    ref: 'CRD-012', tabs: ['credentials'], category: t('Professional credential', 'Titre professionnel'),
    subject: t('Professional certificate', 'Certificat professionnel'), status: 'issuer_query', priority: 'normal',
    raisedAt: '2026-12-09', issuerName: 'Rwanda Supply-Chain Practitioners Board (Fictional)', relatedRefs: ['VER-031'],
    reason: t('Waiting for the issuer to answer a query. The issuer has no directory record.', 'En attente de la réponse de l’émetteur, sans fiche d’annuaire.'),
    history: [ev('2026-12-09', 'Query sent to the issuer (simulated).', 'Question envoyée à l’émetteur (simulé).')],
  },
  {
    ref: 'CRD-016', tabs: ['credentials'], category: t('Academic award', 'Distinction académique'),
    subject: t('Academic award', 'Distinction académique'), status: 'resolved', priority: 'low',
    raisedAt: '2026-11-10', orgId: 'org-horizon',
    reason: t('Spelling difference confirmed harmless by the institution.', 'Différence d’orthographe jugée sans effet par l’établissement.'),
    history: [ev('2026-11-16', 'Resolved after institutional confirmation.', 'Résolu après confirmation de l’établissement.')],
  },
  {
    ref: 'CRD-018', tabs: ['credentials', 'disputes'], category: t('Reported fraudulent credential', 'Titre signalé frauduleux'),
    subject: t('Reported diploma', 'Diplôme signalé'), status: 'escalated', priority: 'high',
    raisedAt: '2026-12-15', orgId: 'org-horizon',
    reason: t('A report says this diploma was never awarded. Only the institution can confirm or withdraw an award.', 'Un signalement indique que ce diplôme n’a jamais été décerné. Seul l’établissement peut confirmer ou retirer une distinction.'),
    history: [ev('2026-12-15', 'Report received and escalated.', 'Signalement reçu et escaladé.')],
  },

  // Reports & disputes
  {
    ref: 'DSP-004', tabs: ['disputes'], category: t('Contested employment record', 'Dossier d’emploi contesté'),
    subject: t('Contested employment record', 'Dossier d’emploi contesté'), status: 'open', priority: 'normal',
    raisedAt: '2026-12-13', personId: 'kevin', orgId: 'org-cedar',
    reason: t('The organisation says the stated role dates are wrong.', 'L’organisation conteste les dates du poste indiqué.'),
    history: [ev('2026-12-13', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'DSP-009', tabs: ['disputes', 'claims'], category: t('Unauthorised representation', 'Représentation non autorisée'),
    subject: t('Unauthorised representation', 'Représentation non autorisée'), status: 'investigating', priority: 'high',
    raisedAt: '2026-12-11', orgId: 'org-cedar',
    reason: t('Someone outside the authorised representatives is said to be acting for the organisation.', 'Une personne hors des représentants autorisés agirait au nom de l’organisation.'),
    history: [ev('2026-12-11', 'Report received and triaged.', 'Signalement reçu et trié.')],
  },
  {
    ref: 'DSP-011', tabs: ['disputes'], category: t('Verification complaint', 'Plainte sur une vérification'),
    subject: t('Verification complaint', 'Plainte sur une vérification'), status: 'resolved', priority: 'low',
    raisedAt: '2026-11-12', personId: 'aline',
    reason: t('Explained that only the intended verifier can respond.', 'Il a été expliqué que seul le vérificateur désigné peut répondre.'),
    history: [ev('2026-11-19', 'Resolved with guidance; no record changed.', 'Résolu par des explications ; aucun dossier modifié.')],
  },
  {
    ref: 'DSP-012', tabs: ['disputes'], category: t('Disputed professional reference', 'Référence professionnelle contestée'),
    subject: t('Disputed professional reference', 'Référence professionnelle contestée'), status: 'open', priority: 'high',
    raisedAt: '2026-12-13', personId: 'grace', relatedRefs: ['VER-024'],
    reason: t('The holder says the referee did not supervise the work.', 'La personne titulaire indique que la référence n’a pas supervisé le travail.'),
    history: [ev('2026-12-13', 'Dispute received.', 'Contestation reçue.')],
  },
  {
    ref: 'DSP-013', tabs: ['disputes'], category: t('Identity complaint', 'Plainte sur l’identité'),
    subject: t('Identity-related complaint', 'Plainte liée à l’identité'), status: 'open', priority: 'high',
    raisedAt: '2026-12-16', personId: 'olivier',
    reason: t('A person says an account uses their name. Support does not re-verify identity.', 'Une personne indique qu’un compte utilise son nom. L’assistance ne revérifie pas l’identité.'),
    history: [ev('2026-12-16', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'DSP-014', tabs: ['disputes'], category: t('Inaccurate information', 'Information inexacte'),
    subject: t('Reported inaccurate information', 'Information signalée inexacte'), status: 'open', priority: 'normal',
    raisedAt: '2026-12-17', orgId: 'org-lakeview',
    reason: t('A public directory detail is reported as out of date.', 'Un détail public de l’annuaire est signalé comme périmé.'),
    history: [ev('2026-12-17', 'Report received.', 'Signalement reçu.')],
  },

  // Moderation
  {
    ref: 'MOD-003', tabs: ['moderation'], category: t('Reported job opportunity', 'Offre signalée'),
    subject: t('Reported job opportunity', 'Offre d’emploi signalée'), status: 'pending_review', priority: 'high',
    raisedAt: '2026-12-17', orgId: 'org-riftvalley', partnerOrgId: 'org-riftvalley',
    reason: t('Reported as fraudulent: applicants are said to be asked for a fee.', 'Signalée comme frauduleuse : des frais seraient demandés aux candidats.'),
    posting: {
      title: t('Field Logistics Assistant', 'Assistant logistique de terrain'),
      summary: t('Synthetic public posting text. Short-term logistics support in Nakuru.', 'Texte public synthétique. Appui logistique de courte durée à Nakuru.'),
    },
    history: [ev('2026-12-17', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'MOD-006', tabs: ['moderation'], category: t('Misleading opportunity information', 'Information d’offre trompeuse'),
    subject: t('Misleading opportunity information', 'Information d’offre trompeuse'), status: 'investigating', priority: 'normal',
    raisedAt: '2026-12-12', orgId: 'org-cedar',
    reason: t('The stated location is said not to match the role.', 'Le lieu indiqué ne correspondrait pas au poste.'),
    posting: {
      title: t('Communications Officer', 'Chargé de communication'),
      summary: t('Synthetic public posting text. Role advertised as based in Kigali.', 'Texte public synthétique. Poste annoncé à Kigali.'),
    },
    history: [ev('2026-12-12', 'Report received and triaged.', 'Signalement reçu et trié.')],
  },
  {
    ref: 'MOD-008', tabs: ['moderation'], category: t('Suspected account misuse', 'Usage abusif présumé d’un compte'),
    subject: t('Suspected platform misuse', 'Usage abusif présumé'), status: 'open', priority: 'high',
    raisedAt: '2026-12-16', personId: 'olivier',
    reason: t('Repeated unsolicited enquiries were reported.', 'Des demandes non sollicitées répétées ont été signalées.'),
    history: [ev('2026-12-16', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'MOD-009', tabs: ['moderation'], category: t('Inappropriate behaviour', 'Comportement inapproprié'),
    subject: t('Inappropriate messages', 'Messages inappropriés'), status: 'pending_review', priority: 'normal',
    raisedAt: '2026-12-18', personId: 'kevin',
    reason: t('A recipient reported the tone of a collaboration enquiry. Message contents are not shown here.', 'Un destinataire a signalé le ton d’une demande. Le contenu des messages n’est pas affiché.'),
    history: [ev('2026-12-18', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'MOD-011', tabs: ['moderation'], category: t('Partner access concern', 'Préoccupation sur un accès partenaire'),
    subject: t('Partner import conduct', 'Conduite d’import partenaire'), status: 'open', priority: 'normal',
    raisedAt: '2026-12-15', orgId: 'org-northfield', partnerOrgId: 'org-northfield',
    reason: t('Invitations were reported as repeated after a decline. Partner restriction stays on Partner 360.', 'Des invitations auraient été répétées après un refus. La restriction partenaire reste dans Partenaire 360.'),
    history: [ev('2026-12-15', 'Report received.', 'Signalement reçu.')],
  },
  {
    ref: 'MOD-012', tabs: ['moderation'], category: t('Appeal (prototype state)', 'Recours (état prototype)'),
    subject: t('Posting removal appeal', 'Recours contre un retrait d’offre'), status: 'resolved', priority: 'low',
    raisedAt: '2026-11-08', orgId: 'org-cedar',
    reason: t('Example of a recorded appeal outcome. No appeal authority or policy is approved.', 'Exemple d’issue de recours. Aucune autorité ni politique de recours n’est approuvée.'),
    history: [ev('2026-11-15', 'Recorded outcome: posting text corrected by the publisher.', 'Issue enregistrée : texte corrigé par l’auteur de l’offre.')],
  },
];
