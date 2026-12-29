/** Labels and pieces both sides of an opportunity read. */
import React from 'react';
import {
  ARRANGEMENTS, OPPORTUNITY_TYPES, QUALIFICATION_LEVELS, REQUIREMENT_KINDS,
  type Language, type PostingInput, type PostingStanding, type PublicPosting, type Requirement, type RequirementStatus,
} from '../../domain';
import { Badge, L, availabilityLabel, muted, type Tone } from '../bidder/ui';

export const pick = (lang: Language, list: [string, string, string][], id: string) => {
  const row = list.find((r) => r[0] === id);
  return row ? L(lang, row[1], row[2]) : id;
};

export const requirementText = (lang: Language, r: Requirement) => {
  const value = r.kind === 'qualification' ? pick(lang, QUALIFICATION_LEVELS, r.value)
    : r.kind === 'availability' ? availabilityLabel(lang, r.value)
    : r.kind === 'experience' ? L(lang, `${r.value} years or more`, `${r.value} ans ou plus`)
    : r.value;
  return `${pick(lang, REQUIREMENT_KINDS, r.kind)}: ${value}${r.kind === 'language' && r.level ? ` (${r.level})` : ''}`;
};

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

const STATUS: Record<RequirementStatus, [Tone, string, string]> = {
  confirmed: ['good', 'Shown · confirmed', 'Indiqué · confirmé'],
  declared: ['warn', 'Shown · self-declared', 'Indiqué · déclaré'],
  unknown: ['plain', 'Not shown · unknown', 'Non indiqué · inconnu'],
};

/** Mandatory and desirable requirements, with what the reader's own public passport shows where known. */
export const Requirements: React.FC<{ lang: Language; requirements: Requirement[]; status?: Record<string, RequirementStatus> }> = ({ lang, requirements, status }) => (
  <div className="grid gap-3 sm:grid-cols-2" data-testid="requirements">
    {[true, false].map((must) => {
      const list = requirements.filter((r) => r.mandatory === must);
      return (
        <div key={String(must)}>
          <h3 className="text-sm font-semibold">{must ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Desirable', 'Souhaitable')}</h3>
          {list.length === 0 && <p className={muted}>—</p>}
          <ul className="space-y-1 text-xs">
            {list.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-1">
                <span className="break-words">{requirementText(lang, r)}</span>
                {status && <Badge tone={STATUS[status[r.id]][0]}>{L(lang, STATUS[status[r.id]][1], STATUS[status[r.id]][2])}</Badge>}
              </li>
            ))}
          </ul>
        </div>
      );
    })}
  </div>
);
