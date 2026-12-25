import React from 'react';
import { Language } from '../domain/types';

/** Legal attribution required for reusing both skill libraries (see docs/SKILL-TAXONOMY-NOTICE.md). */
export const TaxonomyNotice: React.FC<{ language: Language; className?: string }> = ({ language, className }) => (
  <p className={className} data-testid="taxonomy-notice">
    {language === 'fr'
      ? 'Les suggestions de compétences reprennent une sélection adaptée. This service uses the ESCO classification of the European Commission. (Ce service utilise la classification ESCO de la Commission européenne.) Il utilise aussi l’'
      : 'Skill suggestions are an adapted selection. This service uses the ESCO classification of the European Commission. It also uses the '}
    <a className="underline" href="https://github.com/tanova-ai/skills-taxonomy" target="_blank" rel="noreferrer">Open Skills Taxonomy by Tanova</a>
    {language === 'fr' ? ', sous licence ' : ', licensed under '}
    <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
    {language === 'fr' ? ', avec modifications.' : ', with changes.'}
  </p>
);
