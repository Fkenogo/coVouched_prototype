/** Labels and pieces both sides of an opportunity read. */
import React from 'react';
import {
  ARRANGEMENTS, ENGAGEMENT_OPTIONS, EVIDENCE_OPTIONS, OPPORTUNITY_TYPES, PROFICIENCIES, QUALIFICATION_LEVELS,
  REQUIREMENT_GROUPS, REQUIREMENT_KINDS, VERIFICATION_OPTIONS, groupOf, isActiveRequirement, needOf, optionLabel,
  type Language, type PostingInput, type PostingStanding, type PublicPosting, type Requirement, type RequirementMatch,
  type RequirementStatus,
} from '../../domain';
import { Badge, L, availabilityLabel, muted, type Tone } from '../bidder/ui';
import { norm } from '../../domain/textMatch';

export const pick = (lang: Language, list: [string, string, string][], id: string) => {
  const row = list.find((r) => r[0] === id);
  return row ? L(lang, row[1], row[2]) : id;
};

const proficiencyLabel = (lang: Language, value: string) => optionLabel(lang, PROFICIENCIES.map(([id, en, fr]) => [id, en, fr] as [string, string, string]), norm(value));

export const requirementValueText = (lang: Language, r: Pick<Requirement, 'kind' | 'value' | 'level'>) => {
  switch (r.kind) {
    case 'qualification': return pick(lang, QUALIFICATION_LEVELS, r.value);
    case 'availability': return availabilityLabel(lang, r.value);
    case 'experience': return L(lang, `${r.value} years or more`, `${r.value} ans ou plus`);
    case 'language': return `${r.value}${r.level ? ` (${proficiencyLabel(lang, r.level)})` : ''}`;
    case 'contribution_role': return pick(lang, [
      ['lead', 'Lead', 'Responsable'], ['supervisor', 'Supervisor', 'Superviseur'], ['specialist', 'Specialist', 'Spécialiste'],
      ['coordinator', 'Coordinator', 'Coordinateur'], ['advisor', 'Advisor', 'Conseiller'], ['collaborator', 'Collaborator', 'Collaborateur'],
      ['team_member', 'Team member', 'Membre d’équipe'], ['support', 'Support', 'Appui'], ['independent_contributor', 'Independent contributor', 'Contributeur indépendant'],
    ], r.value);
    case 'engagement': return pick(lang, ENGAGEMENT_OPTIONS, r.value);
    case 'evidence': return pick(lang, EVIDENCE_OPTIONS, r.value);
    case 'verification': return pick(lang, VERIFICATION_OPTIONS, r.value);
    default: return r.value;
  }
};

export const requirementText = (lang: Language, r: Requirement) => {
  const value = requirementValueText(lang, r);
  const kind = pick(lang, REQUIREMENT_KINDS, r.kind);
  return r.kind === 'language' ? `${kind}: ${r.value}${r.level ? ` · ${proficiencyLabel(lang, r.level)}` : ''}` : `${kind}: ${value}`;
};

export const requirementNeed = (lang: Language, r: Requirement) =>
  ({ not_specified: L(lang, 'Not specified', 'Non précisé'), mandatory: L(lang, 'Mandatory', 'Obligatoire'), desirable: L(lang, 'Desirable', 'Souhaitable') } as Record<string, string>)[needOf(r)];

export const standingBadge = (lang: Language, s: PostingStanding) => {
  const [tone, label] = ({
    draft: ['plain', L(lang, 'Draft', 'Brouillon')], open: ['good', L(lang, 'Open', 'Ouverte')],
    expired: ['warn', L(lang, 'Deadline passed', 'Date limite dépassée')], closed: ['bad', L(lang, 'Closed', 'Close')],
  } as Record<PostingStanding, [Tone, string]>)[s];
  return <Badge tone={tone}>{label}</Badge>;
};

export const placeLine = (lang: Language, p: Pick<PostingInput, 'city' | 'country' | 'arrangement' | 'type'>) =>
  [pick(lang, OPPORTUNITY_TYPES, p.type), [p.city, p.country].filter(Boolean).join(', '), pick(lang, ARRANGEMENTS, p.arrangement)].filter(Boolean).join(' · ');

export const publisherLine = (lang: Language, p: PublicPosting) => (
  <p className="text-xs">
    <strong>{p.publisherName}</strong>{' '}
    <Badge>{p.publisherType === 'agency' ? L(lang, 'Recruitment agency', 'Agence de recrutement') : L(lang, 'Direct employer', 'Employeur direct')}</Badge>{' '}
    {p.publisherType === 'agency' && (p.confidential ? L(lang, 'Hiring client: confidential', 'Client recruteur : confidentiel') : p.hiringClient ? L(lang, `Hiring client: ${p.hiringClient}`, `Client recruteur : ${p.hiringClient}`) : '')}
  </p>
);

export const MATCH_STATUS: Record<RequirementStatus, [Tone, string, string]> = {
  met: ['good', 'Met', 'Remplie'],
  not_met: ['bad', 'Not met', 'Non remplie'],
  not_established: ['plain', 'Not established', 'Non établi'],
  visibility_restricted: ['warn', 'Unavailable due to visibility', 'Indisponible (visibilité)'],
};

export const matchStatusLabel = (lang: Language, s: RequirementStatus) => L(lang, MATCH_STATUS[s][1], MATCH_STATUS[s][2]);

/**
 * Structured requirements grouped as in the shared form. Applicant views only receive ordinary
 * active rows; the publisher view sets `all` to include Not specified and unconfirmed suggestions.
 */
export const Requirements: React.FC<{
  lang: Language;
  requirements: Requirement[];
  status?: Record<string, RequirementStatus>;
  matches?: RequirementMatch[];
  all?: boolean;
}> = ({ lang, requirements, status, matches, all }) => {
  const rows = requirements.filter((r) => r.value.trim() && (all || isActiveRequirement(r)));
  const matchById = new Map((matches ?? []).map((m) => [m.requirement.id, m]));
  return (
    <div className="space-y-3" data-testid="requirements">
      {REQUIREMENT_GROUPS.map((g) => {
        const list = rows.filter((r) => groupOf(r) === g.id);
        if (!list.length) return null;
        return (
          <section key={g.id} data-testid="requirement-group" data-group={g.id}>
            <h3 className="text-sm font-semibold">{L(lang, g.en, g.fr)}</h3>
            <ul className="mt-1 space-y-1.5 text-xs">
              {list.map((r) => {
                const m = matchById.get(r.id);
                const st = m?.status ?? status?.[r.id];
                const need = needOf(r);
                return (
                  <li key={r.id} className="border-t border-[#D9E0E3] pt-1" data-testid="requirement-row" data-kind={r.kind} data-need={need}>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone={need === 'mandatory' ? 'warn' : 'plain'}>{requirementNeed(lang, r)}</Badge>
                      <span className="break-words">{requirementText(lang, r)}</span>
                      {r.unconfirmed && <Badge tone="warn">{L(lang, 'Unconfirmed suggestion', 'Suggestion non confirmée')}</Badge>}
                      {need === 'not_specified' && <span className={muted}>{L(lang, 'not used in matching', 'non utilisée pour la correspondance')}</span>}
                      {st && <Badge tone={MATCH_STATUS[st][0]}>{matchStatusLabel(lang, st)}</Badge>}
                    </div>
                    {r.unconfirmed && (
                      <p className="mt-0.5 text-[11px] text-[#8A4B00]">{L(lang, 'Review this extracted line, confirm a structured value and need level, or remove it before publishing.', 'Vérifiez cette ligne extraite, confirmez une valeur structurée et un niveau, ou retirez-la avant de publier.')}</p>
                    )}
                    {m?.explanation && (
                      <p className="mt-0.5 text-[11px] text-[#52616B]" data-testid="requirement-reason">{L(lang, m.explanation.en, m.explanation.fr)}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {rows.length === 0 && <p className={muted}>—</p>}
    </div>
  );
};
