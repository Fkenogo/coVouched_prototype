import type { Language, QualificationStatus } from '../domain';
import { CREATION_COPY } from './passportCreation';
import { REFINE_COPY, formatPartialDate } from './passportRefine';

export interface StudyDates {
  startDate?: string;
  endDate?: string;
  status?: QualificationStatus;
}

/** Says only what is known: a missing side is left out, never filled in or drawn as "…". */
export function studyPeriod(lang: Language, { startDate, endDate, status = 'completed' }: StudyDates): string {
  const fr = lang === 'fr';
  const f = (d: string) => formatPartialDate(d, lang);
  if (status === 'in_progress') return startDate ? `${f(startDate)} – ${REFINE_COPY[lang].date.ongoing}` : REFINE_COPY[lang].date.ongoing;
  const note = status === 'completed' ? '' : ` (${CREATION_COPY[lang].edu.statuses[status]})`;
  if (startDate && endDate) return `${f(startDate)} – ${f(endDate)}${note}`;
  if (startDate) return `${fr ? 'Début' : 'Started'} ${f(startDate)}${note}`;
  if (endDate) return `${fr ? 'Fin' : 'Ended'} ${f(endDate)}${note}`;
  return note.trim().replace(/^\(|\)$/g, '');
}

export const awardedLine = (lang: Language, awardDate?: string): string =>
  awardDate ? `${lang === 'fr' ? 'Obtenu le' : 'Awarded'} ${formatPartialDate(awardDate, lang)}` : '';
