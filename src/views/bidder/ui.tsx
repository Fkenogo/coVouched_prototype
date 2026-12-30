import { isEmployer, isRecruitmentAgency } from '../../domain';
import type { SubmissionWindow } from '../../domain';
import React from 'react';
import type { CandidateMatch, DemoState, EngagementStatus, Language, PersonaId, RankedCandidate, RequestKind, RolePlan } from '../../domain';
import { teamMessage } from '../TeamEvaluationWorkspace';

export const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

/** Shared screens say "firm"; a recruitment agency reads "agency". */
export type Audience = boolean | 'employer';
export const audience = (state: DemoState, orgId: string): Audience => (isEmployer(state, orgId) ? 'employer' : isRecruitmentAgency(state, orgId));
export const own = (agency: Audience, text: string) =>
  agency === 'employer'
    ? text.replace(/\bfirm’s\b/g, 'organisation’s').replace(/\bfirm\b/g, 'organisation').replace(/\bteam requirements\b/g, 'job requirements').replace(/exigences de l’équipe/g, 'exigences du poste').replace(/votre cabinet/g, 'votre organisation').replace(/Votre cabinet/g, 'Votre organisation').replace(/du cabinet/g, 'de l’organisation').replace(/au cabinet/g, 'à l’organisation').replace(/[Ll]e cabinet/g, 'l’organisation')
    : agency
    ? text.replace(/\bfirm’s\b/g, 'agency’s').replace(/\bfirm\b/g, 'agency').replace(/\bteam requirements\b/g, 'job requirements').replace(/exigences de l’équipe/g, 'exigences du poste').replace(/votre cabinet/g, 'votre agence').replace(/Votre cabinet/g, 'Votre agence').replace(/de votre cabinet/g, 'de votre agence').replace(/du cabinet/g, 'de l’agence').replace(/au cabinet/g, 'à l’agence').replace(/le cabinet/g, 'l’agence')
    : text;

export const card = 'rounded-lg border border-[#D9E0E3] bg-white p-4';
export const input = 'min-h-[40px] w-full min-w-0 rounded border border-[#D9E0E3] bg-white px-2 text-sm text-[#101820]';
export const primary = 'min-h-[40px] rounded bg-[#176480] px-3 text-xs font-medium text-white disabled:opacity-40';
export const secondary = 'min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] disabled:opacity-40';
export const muted = 'text-xs text-[#52616B]';
const tones = {
  good: 'bg-[#ECFDF3] text-[#067647]',
  warn: 'bg-[#FFFAEB] text-[#93370D]',
  bad: 'bg-[#FEF2F2] text-[#B42318]',
  plain: 'bg-[#F2F4F7] text-[#344054]',
};
export type Tone = keyof typeof tones;

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode }> = ({ tone = 'plain', children }) => (
  <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>
);

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block min-w-0">
    <span className={muted}>{label}</span>
    {children}
  </label>
);

export const Heading: React.FC<{ title: string; note?: string; children?: React.ReactNode }> = ({ title, note, children }) => (
  <header className="flex flex-wrap items-start justify-between gap-2 border-b border-[#D9E0E3] pb-3">
    <div className="min-w-0">
      <h1 className="break-words text-xl font-semibold text-[#101820]">{title}</h1>
      {note && <p className={muted}>{note}</p>}
    </div>
    {children}
  </header>
);

const MESSAGES: Record<string, [string, string]> = {
  assignment_client_mismatch: ['That assignment serves a different client.', 'Cette mission concerne un autre client.'],
  applicant_declined_access: ['An applicant has already refused or withdrawn access for that assignment. Choose another.', 'Une personne a déjà refusé ou retiré l’accès pour cette mission. Choisissez-en une autre.'],
  posting_title_required: ['Enter a title.', 'Saisissez un intitulé.'],
  posting_names_client: ['The title or description names a confidential client. Remove the name.', 'L’intitulé ou la description nomme un client confidentiel. Retirez le nom.'],
  posting_restricted_requirement: ['Age, gender and similar restricted personal attributes cannot be added as requirements or used for matching.', 'L’âge, le genre et d’autres attributs personnels restreints ne peuvent être ajoutés comme exigences ni utilisés pour la correspondance.'],
  posting_unconfirmed_requirement: ['An extracted suggestion is still unconfirmed. Confirm it with a structured value and need level, or remove it, before publishing.', 'Une suggestion extraite n’est pas encore confirmée. Confirmez-la avec une valeur structurée et un niveau de besoin, ou retirez-la, avant de publier.'],
  handover_review_required: ['Review the structured requirements, versions, publisher, client and applicants, then tick approval before activating evaluation.', 'Vérifiez les exigences structurées, versions, publieur, client et candidatures, puis cochez l’approbation avant d’activer l’évaluation.'],
  posting_requirements_changed: ['The requirements changed after an approved handover. This assignment is not rewritten silently: create a new assignment to hand over the new version.', 'Les exigences ont changé après une remise approuvée. Cette mission n’est pas réécrite silencieusement : créez une nouvelle mission pour remettre la nouvelle version.'],
  posting_fields_required: ['Complete the title, description, country, city (unless remote) and closing date.', 'Complétez l’intitulé, la description, le pays, la ville (sauf à distance) et la date limite.'],
  posting_requirement_required: ['Add at least one requirement, each with a value.', 'Ajoutez au moins une exigence, chacune avec une valeur.'],
  posting_closing_passed: ['The closing date has passed.', 'La date limite est dépassée.'],
  posting_client_required: ['Choose the hiring client.', 'Choisissez le client recruteur.'],
  posting_client_authorisation_required: ['Confirm the client has authorised this opportunity.', 'Confirmez que le client a autorisé cette opportunité.'],
  posting_closed: ['This opportunity is closed.', 'Cette opportunité est close.'],
  posting_not_available: ['This opportunity is not available.', 'Cette opportunité n’est pas accessible.'],
  application_passport_required: ['Activate your Work Passport first.', 'Activez d’abord votre Passeport de travail.'],
  application_own_organisation: ['You cannot apply to your own organisation’s opportunity.', 'Vous ne pouvez pas postuler chez votre propre organisation.'],
  application_consent_required: ['Confirm what you agree to share.', 'Confirmez ce que vous acceptez de partager.'],
  already_applied: ['You have already applied.', 'Vous avez déjà postulé.'],
  application_owner_only: ['Only the applicant can do this.', 'Seule la personne candidate peut le faire.'],
  invitation_not_permitted: ['This person cannot be invited. Only saved public Work Passports can be.', 'Cette personne ne peut pas être invitée. Seuls les passeports publics enregistrés le peuvent.'],
  nothing_to_evaluate: ['Shortlist at least one applicant first.', 'Présélectionnez d’abord au moins une personne.'],
  assignment_fields_required: ['Enter a title and a client name.', 'Saisissez un intitulé et un nom de client.'],
  assignment_closed: ['This assignment is closed and can only be read.', 'Cette mission est close et ne peut plus qu’être consultée.'],
  assignment_already_linked: ['This buyer assignment is already in your list.', 'Cette mission d’acheteur figure déjà dans votre liste.'],
  passport_not_available: ['This Work Passport is not available to your firm.', 'Ce Passeport de travail n’est pas accessible à votre cabinet.'],
  already_saved: ['Already in your saved Work Passports.', 'Déjà dans vos Passeports de travail enregistrés.'],
  possible_duplicate: ['A published Work Passport may be the same person. Review it before saving.', 'Un Passeport de travail publié pourrait être la même personne. Vérifiez avant d’enregistrer.'],
  draft_already_exists: ['Your firm already holds a draft for this person.', 'Votre cabinet détient déjà un brouillon pour cette personne.'],
  draft_not_editable: ['This draft belongs to the individual now, or was declined.', 'Ce brouillon appartient désormais à la personne, ou a été refusé.'],
  email_required: ['An email address is needed to send the invitation.', 'Une adresse électronique est nécessaire pour envoyer l’invitation.'],
  preference_reason_required: ['Give a reason for changing the order.', 'Indiquez pourquoi vous modifiez l’ordre.'],
  preference_requires_suitable: ['Only candidates who meet, or may still meet, the mandatory requirements can be preferred.', 'Seuls les candidats qui remplissent, ou peuvent encore remplir, les exigences obligatoires peuvent être préférés.'],
  request_fields_required: ['Choose what you are asking and write a message.', 'Choisissez l’objet de la demande et rédigez un message.'],
  shortlist_first: ['Shortlist this person for the role first.', 'Présélectionnez d’abord cette personne pour le rôle.'],
  candidate_has_declined: ['This person has declined or is unavailable.', 'Cette personne a refusé ou n’est pas disponible.'],
  nominees_not_confirmed: ['The submission names someone who is not a confirmed team member. Bring the confirmed team into the submission again.', 'La soumission désigne une personne qui n’est pas un membre confirmé. Reprenez l’équipe confirmée dans la soumission.'],
  candidate_must_answer: ['This person has an account: only their own answer under Requests counts as interest.', 'Cette personne a un compte : seule sa réponse dans Demandes vaut intérêt.'],
  interest_required_before_confirmation: ['Record that the person is interested before confirming them.', 'Consignez l’intérêt de la personne avant de la confirmer.'],
  role_already_confirmed: ['Someone is already confirmed for this role.', 'Une personne est déjà confirmée pour ce rôle.'],
  candidate_not_eligible: ['Evaluate the person first. Someone who does not meet a mandatory requirement cannot be confirmed.', 'Évaluez d’abord la personne. Une personne qui ne remplit pas une exigence obligatoire ne peut pas être confirmée.'],
  submit_through_buyer_snapshot: ['Submit this one with the authorised snapshot below.', 'Soumettez cette mission avec l’instantané autorisé ci-dessous.'],
  nominees_required: ['Confirm at least one team member first.', 'Confirmez d’abord au moins un membre de l’équipe.'],
  stage_not_allowed: ['That change is not available.', 'Ce changement n’est pas possible.'],
  claim_not_found: ['No pending claim matches that reference and email address.', 'Aucune revendication en attente ne correspond à cette référence et à cette adresse.'],
  invite_password_weak: ['Use a stronger password: at least 8 characters with letters and numbers.', 'Choisissez un mot de passe plus robuste : au moins 8 caractères, avec lettres et chiffres.'],
  invite_email_in_use: ['That email address already has an account here. The draft stays private to the firm and is not merged.', 'Cette adresse possède déjà un compte ici. Le brouillon reste privé au cabinet et n’est pas fusionné.'],
  approved_rubric_required: ['Approve the team requirements first.', 'Approuvez d’abord les exigences de l’équipe.'],
  already_in_team: ['Already shortlisted for that role.', 'Déjà présélectionnée pour ce rôle.'],
  representation_exists: ['A representation request or relationship already exists.', 'Une demande ou une représentation existe déjà.'],
  representation_required: ['Only people you currently represent can be offered opportunities.', 'Seules les personnes représentées peuvent recevoir des opportunités.'],
  claim_required: ['This person must claim their Work Passport first.', 'La personne doit d’abord revendiquer son Passeport.'],
  already_requested: ['Permission has already been requested.', 'L’autorisation a déjà été demandée.'],
  nothing_presentable: ['No recommended candidate has permitted presentation yet.', 'Aucun candidat recommandé n’a encore autorisé sa présentation.'],
  permission_withdrawn: ['Someone in this report no longer permits presentation. Prepare a new report.', 'Une personne n’autorise plus sa présentation. Préparez un nouveau rapport.'],
  outcome_reason_required: ['Give a reason for the outcome.', 'Indiquez le motif du résultat.'],
  outcome_needs_applicant: ['Choose an applicant on this vacancy.', 'Choisissez une candidature à ce poste.'],
  nominee_not_member: ['Only an active member can be nominated.', 'Seul un membre actif peut être proposé.'],
  org_admin_required: ['Only an organisation administrator can do this.', 'Seul un administrateur de l’organisation peut le faire.'],
  org_own_access: ['You cannot change your own access.', 'Vous ne pouvez pas modifier votre propre accès.'],
  representative_suspended: ['This person’s authority is suspended. Asking again does not lift it.', 'L’habilitation de cette personne est suspendue. Une nouvelle demande ne la rétablit pas.'],
  report_out_of_date: ['A record in this report changed. Prepare a new report.', 'Un élément de ce rapport a changé. Préparez un nouveau rapport.'],
  client_exists: ['This client is already recorded.', 'Ce client figure déjà.'],
  name_required: ['Enter a name.', 'Saisissez un nom.'],
  import_empty: ['Nothing is selected.', 'Aucune sélection.'],
  example_already_loaded: ['The example is already loaded.', 'L’exemple est déjà chargé.'],
  institutional_permission_required: ['Your access does not allow this action.', 'Vos accès ne permettent pas cette action.'],
  assignment_not_receiving_submissions: ['The buyer is no longer receiving submissions.', 'L’acheteur ne reçoit plus de soumissions.'],
  late_submission_not_allowed: ['The submission deadline has passed.', 'La date limite de soumission est dépassée.'],
};

export const message = (lang: Language, code: string) => (MESSAGES[code] ? L(lang, ...MESSAGES[code]) : teamMessage(lang, code));

/** Applies a command result: shows the refusal next to the work, or saves and announces it. */
export function useRun(lang: Language, update: (s: DemoState) => void, notify: (m: string) => void) {
  const [error, setError] = React.useState<string | null>(null);
  const [agency, setAgency] = React.useState<Audience>(false);
  const run = (res: { nextState: DemoState; error?: string }, done?: string) => {
    if (res.error) {
      setError(res.error);
      const next = res.nextState;
      const mine = (next.institutional?.memberships ?? []).filter((m) => m.personId === next.activePersona);
      setAgency(mine.some((m) => isRecruitmentAgency(next, m.orgId)) || (mine.some((m) => isEmployer(next, m.orgId)) && 'employer'));
      return false;
    }
    setError(null);
    update(res.nextState);
    if (done) notify(done);
    return true;
  };
  const alert = error && (
    <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">
      {own(agency, message(lang, error))}
    </div>
  );
  return { run, alert, setError };
}

export interface ScreenProps {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
}

export function download(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const sourceLabel = (lang: Language, source: CandidateMatch['source']) =>
  ({
    public: L(lang, 'Public Work Passport', 'Passeport de travail public'),
    shared: L(lang, 'Shared with your firm', 'Partagé avec votre cabinet'),
    cv: L(lang, 'Private CV draft · unclaimed', 'Brouillon privé issu d’un CV · non revendiqué'),
  })[source];

const AVAILABILITY: Record<string, [string, string]> = {
  open_to_work: ['Open to work', 'Ouvert aux offres'],
  open_to_consultancy: ['Open to consultancy', 'Ouvert aux missions de conseil'],
  open_to_collaboration: ['Open to collaboration', 'Ouvert à la collaboration'],
  open_to_partnership: ['Open to partnership', 'Ouvert aux partenariats'],
  not_currently_seeking: ['Not currently seeking', 'Ne recherche pas actuellement'],
};
export const availabilityLabel = (lang: Language, a: string | null) =>
  a ? L(lang, ...(AVAILABILITY[a] ?? [a.replace(/_/g, ' '), a.replace(/_/g, ' ')])) : L(lang, 'Availability unknown', 'Disponibilité inconnue');

export const matchLabel = (lang: Language, s: CandidateMatch['matches'][number]['status']): [Tone, string] =>
  ({
    met: ['good', L(lang, 'Met', 'Remplie')],
    not_met: ['bad', L(lang, 'Not met', 'Non remplie')],
    missing: ['plain', L(lang, 'Evidence missing', 'Preuve manquante')],
    unverified: ['warn', L(lang, 'Evidence unverified', 'Preuve non vérifiée')],
  })[s] as [Tone, string];

export const eligibilityLabel = (lang: Language, e: RankedCandidate['eligibility']): [Tone, string] =>
  ({
    eligible: ['good', L(lang, 'Eligible', 'Admissible')],
    provisional: ['warn', L(lang, 'Provisional', 'Provisoire')],
    ineligible: ['bad', L(lang, 'Mandatory requirement not met', 'Exigence obligatoire non remplie')],
    not_evaluated: ['plain', L(lang, 'Not evaluated', 'Non évalué')],
  })[e] as [Tone, string];

export const responseLabel = (lang: Language, s: EngagementStatus): [Tone, string] =>
  ({
    not_contacted: ['plain', L(lang, 'Not contacted', 'Non contacté')],
    awaiting: ['warn', L(lang, 'Awaiting response', 'Réponse attendue')],
    interested: ['good', L(lang, 'Interested', 'Intéressé')],
    confirmed: ['good', L(lang, 'Confirmed', 'Confirmé')],
    declined: ['bad', L(lang, 'Declined', 'Refusé')],
    unavailable: ['bad', L(lang, 'Unavailable', 'Indisponible')],
  })[s] as [Tone, string];

export const REQUEST_KINDS: [RequestKind, string, string][] = [
  ['participation', 'Willingness to participate', 'Volonté de participer'],
  ['availability', 'Availability', 'Disponibilité'],
  ['interest', 'Interest in the assignment', 'Intérêt pour la mission'],
  ['evidence', 'Missing supporting evidence', 'Justificatifs manquants'],
  ['clarification', 'Clarification', 'Précision'],
];

export const stageLabel = (lang: Language, s: RolePlan['stage']): [Tone, string] =>
  ({
    vacant: ['bad', L(lang, 'Vacant', 'Vacant')],
    identified: ['plain', L(lang, 'Candidate identified', 'Candidat identifié')],
    evaluated: ['warn', L(lang, 'Evaluated, none eligible yet', 'Évalués, aucun admissible')],
    eligible: ['warn', L(lang, 'Eligible, not confirmed', 'Admissible, non confirmé')],
    confirmed: ['warn', L(lang, 'Confirmed, requirements outstanding', 'Confirmé, exigences en attente')],
    ready: ['good', L(lang, 'Role ready', 'Rôle prêt')],
  })[s] as [Tone, string];

/** One wording for both sides of a submission. */
export const windowLabel = (lang: Language, w: SubmissionWindow) =>
  w === 'open' ? L(lang, 'Submissions open', 'Réception ouverte')
  : w === 'open_late' ? L(lang, 'Open to late submissions', 'Ouverte aux offres tardives')
  : w === 'not_open' ? L(lang, 'Submissions not yet open', 'Réception pas encore ouverte')
  : w === 'closed' ? L(lang, 'Submissions closed', 'Réception close')
  : L(lang, 'Deadline passed: submissions closed', 'Date limite dépassée : réception close');
