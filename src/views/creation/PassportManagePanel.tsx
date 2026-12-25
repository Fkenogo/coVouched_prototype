import React from 'react';
import { CREATION_OWNER, DemoState, Language, ensurePassportDraft, validateProfile } from '../../domain';
import { CREATION_COPY } from '../../i18n/passportCreation';
import { REFINE_COPY } from '../../i18n/passportRefine';
import { EducationStep } from './EducationStep';
import { ProfileStep } from './ProfileStep';
import { OtherSkillsCard } from './OtherSkillsCard';
import { Apply } from './shared';
import { VisibilityList } from './VisibilityList';

/** Owner-only editing of the creation details and their visibility after publication. */
export const PassportManagePanel: React.FC<{
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  apply: Apply;
}> = ({ state, lang, t, apply }) => {
  const c = CREATION_COPY[lang];
  const m = REFINE_COPY[lang].manage;
  const draft = ensurePassportDraft(state).passportDraft!;
  const base = { state, lang, c, apply, t };
  const section = (testId: string, title: string, children: React.ReactNode) => (
    <details className="rounded-lg border border-[#D9E0E3] bg-[#F8F8F8]" data-testid={testId}>
      <summary className="flex min-h-[48px] cursor-pointer items-center px-3 text-sm font-semibold text-[#101820]">{title}</summary>
      <div className="p-2 md:p-3">{children}</div>
    </details>
  );
  return (
    <section className="space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-3 md:p-4" data-testid="manage-passport">
      <h2 className="text-base font-semibold text-[#101820]">{m.title}</h2>
      <p className="text-xs text-[#52616B]">{m.intro}</p>
      {section('manage-visibility', REFINE_COPY[lang].publish.will, <VisibilityList state={state} lang={lang} c={c} apply={apply} />)}
      {section(
        'manage-profile',
        m.profile,
        <ProfileStep
          {...base}
          fullName={state.people[CREATION_OWNER].fullName}
          profile={draft.profile}
          errors={validateProfile(draft.profile, state.currentReferenceDate)}
          showErrors
        />
      )}
      {section('manage-education', m.education, <EducationStep {...base} />)}
      {draft.skills.length > 0 && section('manage-skills', REFINE_COPY[lang].other.title, <OtherSkillsCard {...base} />)}
    </section>
  );
};
