import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CreationStep, passportVisibilityChoice, publishCreatedPassport, reviewCreation } from '../../domain';
import { REFINE_COPY } from '../../i18n/passportRefine';
import { StepProps, btnGhost, btnPrimary } from './shared';
import { VisibilityList, visibleItems } from './VisibilityList';

export const ReviewStep: React.FC<
  StepProps & { goTo: (s: CreationStep) => void; onActivated: (mode: 'private' | 'public') => void }
> = ({ state, lang, c, apply, goTo, onActivated }) => {
  const r = c.review;
  const t = REFINE_COPY[lang].publish;
  const [error, setError] = useState<string | null>(null);
  const review = reviewCreation(state);
  const isPublic = passportVisibilityChoice(state) === 'public';
  const visible = visibleItems(state, lang, c);

  const publish = () => {
    const res = publishCreatedPassport(state);
    if (res.ok === false) {
      setError(res.error === 'profile_incomplete' ? r.incompleteProfile : r.doneFail);
      return;
    }
    setError(null);
    apply(() => res.nextState);
    onActivated(res.mode);
  };

  return (
    <div className="space-y-4">
      {!review.profileComplete && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-sm text-[#8A4B00]">
          <span>{r.incompleteProfile}</span>
          <button type="button" onClick={() => goTo('profile')} className={btnGhost}>
            {r.fixProfile}
          </button>
        </div>
      )}
      <p className="rounded-xl border border-[#BCD8E5] bg-[#EEF6FA] p-3 text-sm text-[#125066]">{t.intro}</p>

      <VisibilityList state={state} lang={lang} c={c} apply={apply} goTo={goTo} />

      <section className="space-y-3 rounded-xl border border-[#D9E0E3] bg-white p-4 md:p-5">
        <div className="rounded-xl border border-[#C5DEC0] bg-[#EEF5EC] p-3 text-sm text-[#35642B]" data-testid="visibility-explainer" aria-live="polite">
          <p className="font-semibold">{t.will}</p>
          {isPublic ? (
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {visible.map((x, i) => (
                <li key={`${x}-${i}`}>{x}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1">{t.nothing}</p>
          )}
        </div>
        <p className="text-xs text-[#52616B]">{t.never}</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-[#B42318]">
            {error}
          </p>
        )}
        <button type="button" onClick={publish} className={`${btnPrimary} w-full sm:w-auto`} data-testid="publish-passport">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {isPublic ? t.button : t.buttonPrivate}
        </button>
      </section>
    </div>
  );
};
