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

/** One line for a listed record. Beside an institution's standing, the period is marked as the holder's own. */
export const studyLine = (lang: Language, q: StudyDates & { studyStatus?: QualificationStatus; date?: string; standing?: string }): string => {
  const period = studyPeriod(lang, { startDate: q.startDate, endDate: q.endDate, status: q.studyStatus });
  const own = period && q.standing?.startsWith('institution_') ? ` (${lang === 'fr' ? 'période déclarée par le titulaire' : 'period declared by the holder'})` : '';
  return [period + own, awardedLine(lang, q.date)].filter(Boolean).join(' · ');
};

export const awardedLine = (lang: Language, awardDate?: string): string =>
  awardDate ? `${lang === 'fr' ? 'Obtenu le' : 'Awarded'} ${formatPartialDate(awardDate, lang)}` : '';
