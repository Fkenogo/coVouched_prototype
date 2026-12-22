import React from 'react';
import { Language } from '../domain';
import { experienceText } from '../i18n/passportRefine';

/** An experience total, with the reason beside it when year-only dates make it incomplete. */
export const ExperienceTotal: React.FC<{ months: number; incomplete: boolean; lang: Language }> = ({ months, incomplete, lang }) => {
  const { total, note } = experienceText(months, incomplete, lang);
  return (
    <span data-testid="experience-total">
      {total}
      {note && (
        <span data-testid="experience-incomplete" className="block text-[11px] font-normal text-[#8A4B00]">
          {note}
        </span>
      )}
    </span>
  );
};
