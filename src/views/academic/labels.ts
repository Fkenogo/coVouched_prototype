import type { QualificationStatus } from '../../domain';
import { awardedLine, studyPeriod } from '../../i18n/studyPeriod';
import type { AcademicKind, AcademicRecordStatus, DemoState, EnquiryTopic, Language, QualificationStanding } from '../../domain';
import { recordExpired } from '../../domain';
import type { Tone } from '../bidder/ui';

type Pair = [string, string];
export const pick = (lang: Language, p: Pair) => (lang === 'fr' ? p[1] : p[0]);

export const KIND: Record<AcademicKind, Pair> = {
  degree: ['Degree', 'Diplôme universitaire'], diploma: ['Diploma', 'Diplôme'], professional: ['Professional qualification', 'Qualification professionnelle'],
  certificate: ['Training certificate', 'Certificat de formation'], other: ['Other achievement', 'Autre réalisation'],
};

export const STATUS: Record<AcademicRecordStatus | 'expired', [Pair, Tone]> = {
  draft: [['Draft, not issued', 'Brouillon, non émis'], 'plain'], approved: [['Approved for issuance', 'Approuvé pour émission'], 'plain'],
  issued: [['Issued, awaiting claim', 'Émis, en attente'], 'warn'], claimed: [['Held by the individual', 'Détenu par la personne'], 'good'],
  declined: [['Declined or removed', 'Refusé ou retiré'], 'plain'], revoked: [['Revoked (kept on record)', 'Révoqué (conservé)'], 'warn'],
  expired: [['Expired', 'Expiré'], 'warn'],
};

export const statusOf = (state: DemoState, r: { status: AcademicRecordStatus; expiryDate?: string }) =>
  STATUS[(r.status === 'issued' || r.status === 'claimed') && recordExpired(state, r) ? 'expired' : r.status];

export const STANDING: Record<QualificationStanding, [Pair, Tone]> = {
  declared: [['Declared by the individual', 'Déclaré par la personne'], 'plain'],
  institution_confirmed: [['Confirmed by the institution', 'Confirmé par l’établissement'], 'good'],
  institution_issued: [['Issued by the institution', 'Délivré par l’établissement'], 'good'],
  document_reviewed: [['Supporting document reviewed', 'Pièce justificative examinée'], 'plain'],
};

export const TOPIC: Record<EnquiryTopic, Pair> = {
  clarification: ['Qualification clarification', 'Précision sur une qualification'], missing_evidence: ['Missing academic evidence', 'Justificatif manquant'],
  correction: ['Record correction', 'Correction de dossier'], onboarding: ['Graduate onboarding', 'Intégration des diplômés'], partnership: ['Partnership', 'Partenariat'],
};

const ERRORS: Record<string, Pair> = {
  academic_authority_required: ['Official confirmation and issuance need established representative authority and the delegated permission.', 'La confirmation et l’émission officielles exigent une autorité de représentation établie et la permission déléguée.'],
  academic_permission_required: ['Your access does not include this.', 'Vos accès ne le comprennent pas.'],
  credential_not_linkable: ['That entry is revoked or already confirmed by someone else. Add it as a new entry instead.', 'Cette qualification est révoquée ou déjà confirmée par un autre établissement. Ajoutez-la comme nouvelle.'],
  academic_own_record: ['You cannot confirm, issue or change your own record.', 'Vous ne pouvez ni confirmer, ni émettre, ni modifier votre propre dossier.'],
  study_dates_order: ['The dates are out of order: the end and award date cannot come before the start.', 'Les dates sont incohérentes : la fin et l’obtention ne peuvent précéder le début.'],
  academic_record_fields_required: ['Complete every required field.', 'Remplissez tous les champs obligatoires.'],
  record_incomplete: ['This record is incomplete: a name, email, qualification and award date are needed.', 'Dossier incomplet : nom, adresse, qualification et date sont nécessaires.'],
  record_duplicate: ['This looks like a record already in the register.', 'Ce dossier semble déjà figurer au registre.'],
  record_not_approved: ['Approve the record before issuing it.', 'Approuvez le dossier avant de l’émettre.'],
  record_not_issued: ['Issue the record before inviting.', 'Émettez le dossier avant d’inviter.'],
  review_note_required: ['Write a short note or reason.', 'Rédigez une courte note ou un motif.'],
  qualification_not_completed: ['This can be confirmed once the study is completed.', 'La confirmation sera possible une fois les études terminées.'],
  already_requested: ['This has already been sent.', 'Cet envoi a déjà été fait.'],
  cohort_fields_required: ['Enter the programme name, qualification programme and period.', 'Saisissez le nom, la formation et la période.'],
  import_empty: ['No rows to import.', 'Aucune ligne à importer.'],
  nothing_eligible: ['Nothing is ready for this step.', 'Rien n’est prêt pour cette étape.'],
  partnership_scope_required: ['Enter the partner and the purpose.', 'Saisissez le partenaire et l’objet.'],
  invite_not_found: ['No open invitation matches that reference and email address.', 'Aucune invitation ouverte ne correspond à cette référence et à cette adresse.'],
  invite_password_weak: ['Use at least 8 characters with letters and numbers.', 'Au moins 8 caractères, avec lettres et chiffres.'],
  invite_email_in_use: ['That email already has an account. Sign in to accept the record.', 'Cette adresse a déjà un compte. Connectez-vous pour accepter le dossier.'],
  unchanged: ['Nothing to change.', 'Rien à modifier.'],
  not_awarding_institution: ['An institution can only confirm qualifications it awarded.', 'Un établissement ne peut confirmer que les qualifications qu’il a délivrées.'],
};

export const errorText = (lang: Language, code: string) => pick(lang, ERRORS[code] ?? ['That action is not available.', 'Cette action n’est pas possible.']);

/** What the individual's entry claims, shown to whoever is asked to confirm it. */
export const declared = (lang: Language, c?: { issuerName: string; issuedDate: string; expiryDate?: string; startDate?: string; endDate?: string; studyStatus?: QualificationStatus }) =>
  c ? [
    `${lang === 'fr' ? 'Établissement déclaré' : 'Stated institution'}: ${c.issuerName}`,
    studyPeriod(lang, { startDate: c.startDate, endDate: c.endDate, status: c.studyStatus }),
    awardedLine(lang, c.issuedDate),
    c.expiryDate ? `${lang === 'fr' ? 'expire le' : 'expires'} ${c.expiryDate}` : '',
  ].filter(Boolean).join(' · ') : '';

/** Shown where a request reached an institution that did not make the award. */
export const notOurAward = (lang: Language, institution: string) =>
  lang === 'fr'
    ? `${institution} n’a pas délivré cette qualification et ne peut ni la confirmer ni l’examiner. Renvoyez la demande : la personne doit s’adresser à l’établissement qui l’a délivrée.`
    : `${institution} did not award this qualification, so it cannot confirm or review it. Return the request: the individual needs the institution that awarded it.`;
