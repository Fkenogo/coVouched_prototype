import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CREATION_STEPS, CreationStep, Language } from '../../domain';
import { CREATION_COPY } from '../../i18n/passportCreation';
import { btnPrimary } from './shared';

/** Shown on the dashboard while a saved passport draft exists, so a returning user can resume. */
export const ResumeCreationCard: React.FC<{ lang: Language; step: CreationStep; onResume: () => void }> = ({
  lang,
  step,
  onResume,
}) => {
  const c = CREATION_COPY[lang];
  const label = c.steps[Math.max(0, CREATION_STEPS.indexOf(step))].title;
  return (
    <section
      className="mb-4 flex flex-col gap-3 rounded-xl border border-[#BCD8E5] bg-[#EEF6FA] p-4 sm:flex-row sm:items-center sm:justify-between"
      data-testid="resume-creation"
    >
      <div>
        <h2 className="text-base font-semibold text-[#101820]">{c.resume.title}</h2>
        <p className="mt-1 text-sm text-[#3A4953]">{c.resume.body(label)}</p>
      </div>
      <button type="button" onClick={onResume} className={btnPrimary} data-testid="resume-draft">
        {c.resume.cta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
};
