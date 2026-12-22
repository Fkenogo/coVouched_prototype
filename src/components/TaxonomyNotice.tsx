import React from 'react';
import { Language } from '../domain/types';

/** Legal attribution required for reusing the ESCO classification (see docs/SKILL-TAXONOMY-NOTICE.md). */
export const TaxonomyNotice: React.FC<{ language: Language; className?: string }> = ({ language, className }) => (
  <p className={className} data-testid="taxonomy-notice">
    {language === 'fr'
      ? 'Les suggestions de compétences reprennent une sélection adaptée. This service uses the ESCO classification of the European Commission. (Ce service utilise la classification ESCO de la Commission européenne.)'
      : 'Skill suggestions are an adapted selection. This service uses the ESCO classification of the European Commission.'}
  </p>
);
