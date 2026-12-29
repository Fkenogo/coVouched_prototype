/**
 * Structured opportunity requirements: groups, vocabularies, comparison rules and readable reasons.
 * Matching reads only an eligible public Work Passport projection. Nothing is inferred beyond what
 * the projection states, and an attribute the Work Passport does not store is never treated as met.
 */
import type { PublicPassportDetail } from './projections';
import type { PublicQualification } from './passportPublic';
import type { QualificationItem } from './qualificationList';
import { CONFIRMED_STATUSES } from './trustStatus';
import { has, norm } from './textMatch';
import { hasSkill } from './skills';
import type { Requirement, RequirementGroupId, RequirementKind, NeedLevel, VerificationKind } from './opportunityTypes';

export const NEED_LEVELS: [NeedLevel, string, string][] = [
  ['not_specified', 'Not specified', 'Non précisé'],
  ['mandatory', 'Mandatory', 'Obligatoire'],
  ['desirable', 'Desirable', 'Souhaitable'],
];

export interface RequirementGroupDef {
  id: RequirementGroupId;
  en: string;
  fr: string;
  noteEn: string;
  noteFr: string;
  kinds: RequirementKind[];
  locked?: boolean;
}

export const REQUIREMENT_GROUPS: RequirementGroupDef[] = [
  {
    id: 'experience', en: 'Professional experience', fr: 'Expérience professionnelle',
    noteEn: 'Years, roles, sectors and how the person contributed.', noteFr: 'Années, postes, secteurs et rôle de contribution.',
    kinds: ['experience', 'role', 'sector', 'contribution_role'],
  },
  {
    id: 'projects', en: 'Projects and assignments', fr: 'Projets et missions',
    noteEn: 'Project or assignment experience described in public Work Passport records.', noteFr: 'Expérience de projet ou de mission décrite dans les expériences publiques du Passeport.',
    kinds: ['project'],
  },
  {
    id: 'education', en: 'Education and qualifications', fr: 'Formation et qualifications',
    noteEn: 'Qualification level, field of study and professional certification.', noteFr: 'Niveau de qualification, domaine d’études et certification professionnelle.',
    kinds: ['qualification', 'field', 'certification'],
  },
  {
    id: 'skills_languages', en: 'Skills and languages', fr: 'Compétences et langues',
    noteEn: 'Skills selected from the shared taxonomy and languages with a required proficiency.', noteFr: 'Compétences choisies dans la taxonomie partagée et langues avec un niveau requis.',
    kinds: ['skill', 'language'],
  },
  {
    id: 'evidence', en: 'Supporting evidence and documents', fr: 'Justificatifs et documents',
    noteEn: 'Proof a candidate would need to make available. Supporting files are private and never part of public matching.', noteFr: 'Preuve que la personne devrait fournir. Les fichiers justificatifs sont privés et jamais utilisés pour la mise en correspondance publique.',
    kinds: ['evidence'],
  },
  {
    id: 'verification', en: 'Verification requirements', fr: 'Exigences de vérification',
    noteEn: 'Record-level confirmation only. No blanket trust score is created.', noteFr: 'Confirmation au niveau de l’élément uniquement. Aucun score de confiance global n’est créé.',
    kinds: ['verification'],
  },
  {
    id: 'availability', en: 'Availability and engagement preferences', fr: 'Disponibilité et préférences d’engagement',
    noteEn: 'Whether the person is open to this kind of engagement and when they could start.', noteFr: 'Ouverture de la personne à ce type d’engagement et date de disponibilité.',
    kinds: ['availability', 'engagement', 'available_from'],
  },
  {
    id: 'restricted_eligibility', en: 'Restricted personal eligibility', fr: 'Éligibilité personnelle restreinte',
    noteEn: 'Locked. Age, gender and similar personal attributes cannot be added or used for ordinary matching.', noteFr: 'Verrouillé. L’âge, le genre et d’autres attributs personnels similaires ne peuvent être ajoutés ni utilisés pour la mise en correspondance ordinaire.',
    kinds: [], locked: true,
  },
];

export const RESTRICTED_KINDS: RequirementKind[] = ['age', 'gender'];

export const REQUIREMENT_KIND_GROUP: Record<RequirementKind, RequirementGroupId> = {
  experience: 'experience', role: 'experience', sector: 'experience', contribution_role: 'experience',
  project: 'projects',
  qualification: 'education', field: 'education', certification: 'education',
  skill: 'skills_languages', language: 'skills_languages',
  evidence: 'evidence',
  verification: 'verification',
  availability: 'availability', engagement: 'availability', available_from: 'availability',
  other: 'experience',
  age: 'restricted_eligibility', gender: 'restricted_eligibility',
};

export const REQUIREMENT_KINDS: [RequirementKind, string, string][] = [
  ['qualification', 'Qualification level', 'Niveau de qualification'],
  ['field', 'Field of study', 'Domaine d’études'],
  ['certification', 'Professional certification', 'Certification professionnelle'],
  ['role', 'Relevant role', 'Poste pertinent'],
  ['experience', 'Minimum years of experience', 'Années d’expérience minimales'],
  ['sector', 'Industry sector', 'Secteur d’activité'],
  ['skill', 'Skill', 'Compétence'],
  ['language', 'Language', 'Langue'],
  ['project', 'Project or assignment experience', 'Expérience de projet ou de mission'],
  ['contribution_role', 'Contribution role', 'Rôle de contribution'],
  ['engagement', 'Engagement type', 'Type d’engagement'],
  ['availability', 'Availability', 'Disponibilité'],
  ['available_from', 'Available from (date)', 'Disponible à partir du (date)'],
  ['evidence', 'Supporting evidence', 'Justificatif à l’appui'],
  ['verification', 'Verification requirement', 'Exigence de vérification'],
  ['other', 'Other (needs review)', 'Autre (à vérifier)'],
  ['age', 'Age', 'Âge'],
  ['gender', 'Gender', 'Genre'],
];

export const QUALIFICATION_LEVELS: [string, string, string][] = [
  ['certificate', 'Certificate', 'Certificat'], ['diploma', 'Diploma', 'Diplôme'], ['bachelor', 'Bachelor’s degree', 'Licence'], ['master', 'Master’s degree', 'Master'], ['doctorate', 'Doctorate', 'Doctorat'],
];

export const AVAILABILITY_OPTIONS: [string, string, string][] = [
  ['open_to_consultancy', 'Open to consultancy', 'Ouvert aux missions de conseil'],
  ['open_to_collaboration', 'Open to collaboration', 'Ouvert à la collaboration'],
  ['open_to_roles', 'Open to roles', 'Ouvert aux postes'],
  ['not_currently_seeking', 'Not currently seeking', 'Ne recherche pas actuellement'],
];

export const ENGAGEMENT_OPTIONS: [string, string, string][] = [
  ['employment', 'Employment', 'Emploi'],
  ['contract', 'Contract', 'Contrat'],
  ['consultancy', 'Consultancy', 'Consultance'],
  ['freelance', 'Freelance', 'Indépendant'],
  ['project', 'Project', 'Projet'],
  ['internship', 'Internship', 'Stage'],
  ['volunteer', 'Volunteer', 'Bénévolat'],
  ['learning', 'Learning', 'Apprentissage'],
];

export const CONTRIBUTION_ROLE_OPTIONS: [string, string, string][] = [
  ['lead', 'Lead', 'Responsable'],
  ['supervisor', 'Supervisor', 'Superviseur'],
  ['specialist', 'Specialist', 'Spécialiste'],
  ['coordinator', 'Coordinator', 'Coordinateur'],
  ['advisor', 'Advisor', 'Conseiller'],
  ['collaborator', 'Collaborator', 'Collaborateur'],
  ['team_member', 'Team member', 'Membre d’équipe'],
  ['support', 'Support', 'Appui'],
  ['independent_contributor', 'Independent contributor', 'Contributeur indépendant'],
];

export const EVIDENCE_OPTIONS: [string, string, string][] = [
  ['certificate', 'Certificate', 'Certificat'],
  ['reference_letter', 'Reference letter', 'Lettre de référence'],
  ['completion_document', 'Completion document', 'Attestation de fin'],
  ['portfolio_link', 'Portfolio link', 'Lien vers un portfolio'],
];

export const VERIFICATION_OPTIONS: [VerificationKind, string, string][] = [
  ['confirmed_record', 'At least one record confirmed by an organisation', 'Au moins une expérience confirmée par une organisation'],
  ['confirmed_qualification', 'At least one qualification confirmed by an institution', 'Au moins une qualification confirmée par une institution'],
  ['institution_issued_credential', 'At least one valid institution-issued credential', 'Au moins un titre valide émis par une institution'],
];

export const PROFICIENCIES: [string, string, string, number][] = [
  ['basic', 'Basic', 'Notions', 1],
  ['conversational', 'Conversational', 'Conversationnel', 2],
  ['professional', 'Professional', 'Professionnel', 3],
  ['fluent', 'Fluent', 'Courant', 4],
  ['native', 'Native', 'Langue maternelle', 5],
];

export const LANGUAGE_OPTIONS = ['English', 'French', 'Kirundi', 'Kinyarwanda', 'Swahili', 'Arabic', 'Portuguese', 'Amharic'];
export const SECTOR_SUGGESTIONS = [
  'Public Health & Development Communications', 'Logistics & Programme Operations', 'Education & Community Outreach',
  'Information Design & Digital Products', 'Banking', 'Agriculture', 'Humanitarian Response', 'Monitoring and Evaluation',
];
export const ROLE_SUGGESTIONS = [
  'Communications Specialist', 'Project Coordinator', 'Monitoring and Evaluation Officer', 'Logistics Coordinator',
  'Programme Manager', 'Data Analyst', 'Community Engagement Officer', 'Grants and Reporting Lead',
];
export const FIELD_SUGGESTIONS = ['Communications', 'Public Health', 'Logistics', 'Information Design', 'Monitoring and Evaluation', 'Business Administration', 'Social Sciences'];
export const PROJECT_SUGGESTIONS = ['Community outreach campaign', 'Baseline survey', 'Donor reporting', 'Field operations', 'Digital product design'];

export const needOf = (r: Pick<Requirement, 'need' | 'mandatory'>): NeedLevel =>
  r.need ?? (r.mandatory ? 'mandatory' : 'desirable');

export const groupOf = (r: Pick<Requirement, 'group' | 'kind'>): RequirementGroupId =>
  r.group ?? REQUIREMENT_KIND_GROUP[r.kind] ?? 'experience';

export const isRestrictedKind = (kind: RequirementKind) => RESTRICTED_KINDS.includes(kind);

/** Only specified, ordinary requirements take part in display badges, matching and handover. */
export const isActiveRequirement = (r: Requirement) =>
  r.value.trim() !== '' && needOf(r) !== 'not_specified' && !isRestrictedKind(r.kind);

export const optionLabel = (lang: 'en' | 'fr', options: [string, string, string][], id: string) => {
  const row = options.find((o) => o[0] === id);
  return row ? (lang === 'fr' ? row[2] : row[1]) : id;
};

export type RequirementStatus = 'met' | 'not_met' | 'not_established' | 'visibility_restricted';
export type MatchBasis = 'confirmed' | 'declared' | 'inferred' | 'visibility' | 'none';

export interface RequirementMatch {
  requirement: Requirement;
  status: RequirementStatus;
  basis?: MatchBasis;
  confirmed?: boolean;
  evidence?: string;
  explanation: { en: string; fr: string };
}

const exp = (en: string, fr: string) => ({ en, fr });

const LEVELS: [string, RegExp][] = [
  ['doctorate', /\b(phd|doctorate|doctorat|doctor of)\b/i], ['master', /\b(master|msc|mba)\b/i],
  ['bachelor', /\b(bachelor|bsc|ba|licence)\b/i], ['diploma', /\b(diploma|diplome)\b/i], ['certificate', /\b(certificate|certificat)\b/i],
];
const LEVEL_RANK: Record<string, number> = { certificate: 1, diploma: 2, bachelor: 3, master: 4, doctorate: 5 };
const levelRank = (level: string | undefined) => (level ? LEVEL_RANK[level] ?? 0 : 0);
/** The passport records no level field: the level is inferred from the award title and always labelled so. */
export const levelOf = (title: string) => LEVELS.find(([, re]) => re.test(norm(title)))?.[0];

interface Award { title: string; field: string; professional: boolean; confirmed: boolean; status?: string; validity?: string }
const completedAwards = (view: PublicPassportDetail): Award[] => [
  ...view.credentials.filter((c: QualificationItem) => c.validity !== 'revoked' && c.validity !== 'expired' && c.studyStatus !== 'in_progress')
    .map((c) => ({ title: c.title, field: '', professional: c.category === 'professional', confirmed: c.standing?.startsWith('institution_') ?? false, status: c.studyStatus, validity: c.validity })),
  ...view.qualifications.filter((q: PublicQualification) => !q.validity && q.status !== 'in_progress')
    .map((q) => ({ title: q.title, field: q.field, professional: q.kind === 'professional', confirmed: q.trust === 'organisation_confirmed', status: q.status })),
];
const awarded = (awards: Award[]) => [...awards].sort((a, b) => Number(b.confirmed) - Number(a.confirmed))[0];

function matchAward(view: PublicPassportDetail, r: Requirement): RequirementMatch | null {
  const awards = completedAwards(view);
  const found = (a: Award, basis: MatchBasis, evidence: string, en: string, fr: string): RequirementMatch => ({
    requirement: r, status: 'met', basis, confirmed: a.confirmed, evidence, explanation: exp(en, fr),
  });
  const none = (en: string, fr: string): RequirementMatch => ({
    requirement: r, status: 'not_established', basis: 'none', explanation: exp(en, fr),
  });
  switch (r.kind) {
    case 'qualification': {
      const requiredRank = LEVEL_RANK[r.value];
      if (!requiredRank) return none('The required qualification level is not recognised, so it cannot be compared.', 'Le niveau de qualification requis n’est pas reconnu et ne peut donc pas être comparé.');
      const eligible = awards.filter((a) => !a.professional).map((a) => ({ a, level: levelOf(a.title) })).filter((x) => x.level);
      const best = [...eligible].sort((x, y) => Number(y.a.confirmed) - Number(x.a.confirmed) || levelRank(y.level) - levelRank(x.level))[0];
      if (best && levelRank(best.level) >= requiredRank) {
        return found(best.a, 'inferred', best.a.title, `Award title indicates ${best.level} level or higher (inferred from the title, not a stored level field).`, `L’intitulé du diplôme indique un niveau ${best.level} ou supérieur (déduit de l’intitulé, pas d’un champ de niveau enregistré).`);
      }
      if (best) return none(`Shown awards reach ${best.level} level at most; level is inferred from award titles and may be incomplete.`, `Les diplômes indiqués atteignent au plus le niveau ${best.level} ; le niveau est déduit des intitulés et peut être incomplet.`);
      return none('No completed award is shown on the public Work Passport.', 'Aucun diplôme terminé n’est indiqué sur le Passeport public.');
    }
    case 'field': {
      const a = awarded(awards.filter((x) => has(`${x.title} ${x.field}`, r.value)));
      return a
        ? found(a, a.confirmed ? 'confirmed' : 'declared', a.title, 'A shown qualification matches this field of study.', 'Une qualification indiquée correspond à ce domaine d’études.')
        : none('No public qualification shows this field of study.', 'Aucune qualification publique n’indique ce domaine d’études.');
    }
    case 'certification': {
      const a = awarded(awards.filter((x) => x.professional && has(x.title, r.value)));
      return a
        ? found(a, a.confirmed ? 'confirmed' : 'declared', a.title, 'A shown professional certification matches.', 'Une certification professionnelle indiquée correspond.')
        : none('No matching public professional certification is shown.', 'Aucune certification professionnelle publique correspondante n’est indiquée.');
    }
    default:
      return null;
  }
}

export function matchRequirement(view: PublicPassportDetail, r: Requirement): RequirementMatch {
  const met = (basis: MatchBasis, evidence: string, en: string, fr: string, confirmed = false): RequirementMatch => ({
    requirement: r, status: 'met', basis, confirmed, evidence, explanation: exp(en, fr),
  });
  const notMet = (en: string, fr: string, evidence?: string): RequirementMatch => ({
    requirement: r, status: 'not_met', basis: 'declared', evidence, explanation: exp(en, fr),
  });
  const notEstablished = (en: string, fr: string, basis: MatchBasis = 'none'): RequirementMatch => ({
    requirement: r, status: 'not_established', basis, explanation: exp(en, fr),
  });
  const restricted = (en: string, fr: string): RequirementMatch => ({
    requirement: r, status: 'visibility_restricted', basis: 'visibility', explanation: exp(en, fr),
  });

  if (r.kind === 'evidence') {
    const label = optionLabel('en', EVIDENCE_OPTIONS, r.value);
    return restricted(
      `Supporting documents (${label}) are private and are not part of a public Work Passport, so they cannot be assessed by public matching.`,
      `Les justificatifs (${optionLabel('fr', EVIDENCE_OPTIONS, r.value)}) sont privés et ne figurent pas dans un Passeport public ; la mise en correspondance publique ne peut donc pas les évaluer.`,
    );
  }
  if (r.kind === 'available_from') {
    return notEstablished(
      'Work Passports do not store an available-from date, so this date cannot be compared.',
      'Les Passeports de travail n’enregistrent pas de date de disponibilité ; cette date ne peut donc pas être comparée.',
    );
  }
  if (r.kind === 'other' || isRestrictedKind(r.kind)) {
    return notEstablished(
      'This attribute cannot be evaluated from a public Work Passport.',
      'Cet attribut ne peut pas être évalué à partir d’un Passeport public.',
    );
  }

  const awardMatch = matchAward(view, r);
  if (awardMatch) return awardMatch;

  switch (r.kind) {
    case 'skill': {
      const skill = view.skills.find((s) => hasSkill([s], r.value));
      return skill
        ? met('declared', skill, `Skill shown on the public Work Passport: ${skill}.`, `Compétence indiquée sur le Passeport public : ${skill}.`)
        : notEstablished('Skill not shown on the public Work Passport.', 'Compétence non indiquée sur le Passeport public.');
    }
    case 'role': {
      const versions = view.records.map((x) => ({ ...x.activeVersion, confirmed: x.trust === 'organisation_confirmed' }));
      const v = versions.find((x) => has(x.roleTitle, r.value));
      return v
        ? met(v.confirmed ? 'confirmed' : 'declared', v.roleTitle, `Role shown on a public record: ${v.roleTitle}.`, `Poste indiqué sur une expérience publique : ${v.roleTitle}.`, v.confirmed)
        : notEstablished('No public record shows this role.', 'Aucune expérience publique n’indique ce poste.');
    }
    case 'sector': {
      const versions = view.records.map((x) => ({ ...x.activeVersion, confirmed: x.trust === 'organisation_confirmed' }));
      const found = [view.sectorEn, view.sectorFr, ...versions.map((v) => v.sector)].find((s) => s && has(s, r.value));
      return found
        ? met('declared', found, `Sector shown on the public Work Passport: ${found}.`, `Secteur indiqué sur le Passeport public : ${found}.`)
        : notEstablished('No public profile or record shows this sector.', 'Aucun profil ni expérience publique n’indique ce secteur.');
    }
    case 'project': {
      const v = view.records.map((x) => ({ ...x.activeVersion, confirmed: x.trust === 'organisation_confirmed' }))
        .find((x) => has([x.roleTitle, x.organisationName, x.sector, x.description, ...x.skills].join(' '), r.value));
      return v
        ? met(v.confirmed ? 'confirmed' : 'declared', `${v.roleTitle}, ${v.organisationName}`, `Public record mentions this project or assignment: ${v.roleTitle}.`, `Une expérience publique mentionne ce projet ou cette mission : ${v.roleTitle}.`, v.confirmed)
        : notEstablished('No public record mentions this project or assignment.', 'Aucune expérience publique ne mentionne ce projet ou cette mission.');
    }
    case 'contribution_role': {
      const v = view.records.map((x) => ({ ...x.activeVersion, confirmed: x.trust === 'organisation_confirmed' }))
        .find((x) => x.contributionRole === r.value || x.additionalContributionRoles?.includes(r.value as never));
      return v
        ? met(v.confirmed ? 'confirmed' : 'declared', `${v.roleTitle}, ${v.organisationName}`, `Public record shows this contribution role: ${v.roleTitle}.`, `Une expérience publique indique ce rôle de contribution : ${v.roleTitle}.`, v.confirmed)
        : notEstablished('No public record states this contribution role.', 'Aucune expérience publique n’indique ce rôle de contribution.');
    }
    case 'engagement': {
      const v = view.records.find((x) => x.activeVersion.engagementType === r.value);
      return v
        ? met(v.trust === 'organisation_confirmed' ? 'confirmed' : 'declared', `${v.activeVersion.roleTitle}, ${v.activeVersion.organisationName}`, `Public record shows this engagement type: ${v.activeVersion.roleTitle}.`, `Une expérience publique indique ce type d’engagement : ${v.activeVersion.roleTitle}.`, v.trust === 'organisation_confirmed')
        : notEstablished('No public record shows this engagement type.', 'Aucune expérience publique n’indique ce type d’engagement.');
    }
    case 'language': {
      const l = view.languages.find((x) => norm(x.name) === norm(r.value));
      if (!l) return notEstablished('Language not shown on the public Work Passport.', 'Langue non indiquée sur le Passeport public.');
      const required = r.level ? PROFICIENCIES.find(([id]) => id === norm(r.level ?? '')) : undefined;
      if (!r.level || !required) {
        return met('declared', l.name, `Language shown on the public Work Passport: ${l.name}.`, `Langue indiquée sur le Passeport public : ${l.name}.`);
      }
      const have = l.proficiency ? PROFICIENCIES.find(([id]) => id === l.proficiency) : undefined;
      if (!have) return notEstablished(`Language shown without a stored proficiency; ${required[1]} or higher is required.`, `Langue indiquée sans niveau enregistré ; le niveau ${required[2]} ou supérieur est requis.`);
      if (have[3] < required[3]) {
        return notMet(`Shown proficiency (${have[1]}) is below the required ${required[1]}.`, `Le niveau indiqué (${have[2]}) est inférieur au niveau requis ${required[2]}.`, `${l.name} · ${l.proficiency}`);
      }
      return met('declared', `${l.name} · ${l.proficiency}`, `Shown proficiency (${have[1]}) meets the required ${required[1]}.`, `Le niveau indiqué (${have[2]}) atteint le niveau requis ${required[2]}.`);
    }
    case 'experience': {
      const wanted = Number(r.value);
      if (!Number.isFinite(wanted) || wanted <= 0) return notEstablished('No valid number of years is set for this requirement.', 'Aucun nombre d’années valide n’est défini pour cette exigence.');
      if (view.uniqueMonths >= wanted * 12) {
        const note = view.monthsIncomplete ? ' Some dates are year-only, so this is a lower bound.' : '';
        return met('declared', `${view.uniqueMonths}`, `Public records show at least ${Math.floor(view.uniqueMonths / 12)} year(s) of experience (${wanted} required).${note}`, `Les expériences publiques indiquent au moins ${Math.floor(view.uniqueMonths / 12)} an(s) d’expérience (${wanted} requis).${note ? ' Certaines dates sont à l’année seule : c’est un minimum.' : ''}`);
      }
      return notEstablished(
        `Public records show ${Math.floor(view.uniqueMonths / 12)} year(s); fewer public months never proves less experience because other records may be private or undated.`,
        `Les expériences publiques indiquent ${Math.floor(view.uniqueMonths / 12)} an(s) ; moins de mois publics ne prouve jamais une expérience inférieure, car d’autres expériences peuvent être privées ou sans date.`,
      );
    }
    case 'availability': {
      const legacyOpen = r.value === 'open_to_work';
      const okValue = legacyOpen ? view.availability.startsWith('open_to_') : view.availability === r.value;
      if (okValue) {
        return met('declared', view.availability, 'Public availability matches this preference.', 'La disponibilité publique correspond à cette préférence.');
      }
      return notMet('Public availability shows a different status.', 'La disponibilité publique indique un autre statut.', view.availability);
    }
    case 'verification': {
      if (r.value === 'confirmed_record') {
        const v = view.records.find((x) => CONFIRMED_STATUSES.includes(x.trust));
        return v
          ? met('confirmed', v.activeVersion.roleTitle, `A public record has record-level confirmation: ${v.activeVersion.roleTitle}.`, `Une expérience publique bénéficie d’une confirmation au niveau de l’élément : ${v.activeVersion.roleTitle}.`, true)
          : notEstablished('No public record currently shows a record-level confirmation. Other records may exist privately.', 'Aucune expérience publique ne montre actuellement de confirmation au niveau de l’élément. D’autres expériences peuvent exister en privé.');
      }
      if (r.value === 'confirmed_qualification') {
        const a = awarded(completedAwards(view).filter((x) => x.confirmed));
        return a
          ? met('confirmed', a.title, `A public qualification is confirmed by an institution: ${a.title}.`, `Une qualification publique est confirmée par une institution : ${a.title}.`, true)
          : notEstablished('No public qualification currently shows institutional confirmation.', 'Aucune qualification publique ne montre actuellement de confirmation institutionnelle.');
      }
      if (r.value === 'institution_issued_credential') {
        const c = view.credentials.find((x) => x.standing?.startsWith('institution_') && x.validity !== 'revoked' && x.validity !== 'expired');
        return c
          ? met('confirmed', c.title, `A valid institution-issued credential is public: ${c.title}.`, `Un titre valide émis par une institution est public : ${c.title}.`, true)
          : notEstablished('No valid public institution-issued credential is shown.', 'Aucun titre valide émis par une institution n’est indiqué publiquement.');
      }
      return notEstablished('Verification requirement cannot be evaluated from a public Work Passport.', 'L’exigence de vérification ne peut pas être évaluée à partir d’un Passeport public.');
    }
    default:
      return notEstablished('This requirement cannot be evaluated from a public Work Passport.', 'Cette exigence ne peut pas être évaluée à partir d’un Passeport public.');
  }
}
