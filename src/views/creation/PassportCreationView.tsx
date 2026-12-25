import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Save } from 'lucide-react';
import {
  CREATION_OWNER,
  CREATION_STEPS,
  CreationStep,
  DemoState,
  Language,
  ensurePassportDraft,
  markStepSkipped,
  saveCreationDraft,
  setCreationStep,
  validateProfile,
} from '../../domain';
import { EducationStep } from './EducationStep';
import { ExperienceStep } from './ExperienceStep';
import { ProfileStep } from './ProfileStep';
import { ReviewStep } from './ReviewStep';
import { Apply, btnGhost, btnPrimary, useCopy } from './shared';

interface Props {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  apply: Apply;
  onExit: () => void;
  onActivated: (mode: 'private' | 'public') => void;
  notify: (msg: string) => void;
  /** Opens the claim screen, which checks the invitation and who it was meant for. */
  onClaim: () => void;
}

export const PassportCreationView: React.FC<Props> = ({ state, lang, t, apply, onExit, onActivated, notify, onClaim }) => {
  const c = useCopy(lang);
  const topRef = useRef<HTMLDivElement>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saved, setSaved] = useState(false);

  // Resume: make sure a draft exists. An existing draft is never replaced.
  useEffect(() => {
    if (!state.passportDraft) apply((s) => ensurePassportDraft(s));
  }, [state.passportDraft, apply]);

  const draft = state.passportDraft;
  if (!draft) return null;

  const step = draft.currentStep;
  const index = CREATION_STEPS.indexOf(step);
  const meta = c.steps[index];
  const errors = validateProfile(draft.profile, state.currentReferenceDate);
  const profileOk = Object.keys(errors).length === 0;

  const hasContent = (s: CreationStep): boolean => {
    if (s === 'experience') return state.workRecords.some((r) => r.ownerId === CREATION_OWNER);
    if (s === 'education') return draft.qualifications.length > 0;
    return false;
  };

  const go = (next: CreationStep) => {
    setSaved(false);
    apply((s) => setCreationStep(s, next));
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: 'start' }));
  };

  const stepState = (s: CreationStep): 'done' | 'skipped' | 'current' | 'todo' => {
    if (s === step) return 'current';
    if (s === 'profile') return profileOk && draft.visited.length > 1 ? 'done' : 'todo';
    if (s === 'review') return 'todo';
    if (hasContent(s)) return 'done';
    if (draft.skipped.includes(s)) return 'skipped';
    return 'todo';
  };

  const canVisit = (s: CreationStep) => s === 'profile' || profileOk;

  const onContinue = () => {
    if (step === 'profile') {
      if (!profileOk) {
        setShowErrors(true);
        requestAnimationFrame(() => {
          const first = ['headline', 'country', 'city', 'summary', 'telephone', 'dateOfBirth'].find((k) => errors[k]);
          const id = first === 'dateOfBirth' ? 'pf-dob' : first === 'telephone' ? 'pf-tel' : `pf-${first}`;
          document.getElementById(id)?.focus();
        });
        return;
      }
    } else if (!hasContent(step)) {
      apply((s) => markStepSkipped(s, step));
    }
    go(CREATION_STEPS[index + 1]);
  };

  const onBack = () => go(CREATION_STEPS[Math.max(0, index - 1)]);

  const saveDraft = (exit: boolean) => {
    apply((s) => saveCreationDraft(s));
    if (exit) {
      notify(c.nav.saved);
      onExit();
    } else {
      setSaved(true);
    }
  };

  const base = { state, lang, c, apply, t };

  return (
    <div className="mx-auto max-w-3xl space-y-5" ref={topRef} data-testid="passport-creation">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#176480]">{c.eyebrow}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-[#101820]" data-testid="step-title">
            {meta.title}
          </h1>
          <p className="text-sm font-medium tabular-nums text-[#52616B]" data-testid="step-counter">
            {c.stepOf(index + 1, CREATION_STEPS.length)}
          </p>
        </div>
        <p className="text-sm text-[#52616B]">{meta.intro}</p>
        {!hasContent('experience') && (
          <button type="button" className={btnGhost} data-testid="claim-invite" onClick={onClaim}>
            {lang === 'fr' ? 'Réclamer une invitation de partenaire' : 'Claim a partner invitation'}
          </button>
        )}

        <nav aria-label={c.progressLabel}>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4EAED]"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={CREATION_STEPS.length}
            aria-valuenow={index + 1}
            aria-label={c.progressLabel}
          >
            <div className="h-full bg-[#176480] transition-all" style={{ width: `${((index + 1) / CREATION_STEPS.length) * 100}%` }} />
          </div>
          <ol className="mt-3 grid grid-cols-4 gap-1 sm:gap-2">
            {CREATION_STEPS.map((s, i) => {
              const st = stepState(s);
              const enabled = canVisit(s);
              return (
                <li key={s}>
                  <button
                    type="button"
                    disabled={!enabled}
                    onClick={() => go(s)}
                    aria-current={st === 'current' ? 'step' : undefined}
                    aria-label={`${c.steps[i].short}, ${c.stepState[st]}`}
                    data-testid={`step-chip-${s}`}
                    className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-center text-[11px] font-medium leading-tight sm:text-xs ${
                      st === 'current'
                        ? 'border-[#176480] bg-[#EEF6FA] text-[#125066]'
                        : st === 'done'
                          ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                          : st === 'skipped'
                            ? 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]'
                            : 'border-[#D9E0E3] bg-white text-[#52616B]'
                    } ${enabled ? 'hover:border-[#176480]' : 'cursor-not-allowed opacity-60'}`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                        st === 'done' ? 'bg-[#35642B] text-white' : st === 'current' ? 'bg-[#176480] text-white' : 'bg-[#E4EAED] text-[#52616B]'
                      }`}
                    >
                      {st === 'done' ? <Check className="h-3 w-3" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className="break-words">{c.steps[i].short}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <p className="text-xs text-[#52616B]">{c.nav.autosave}</p>

      {step === 'profile' && (
        <ProfileStep
          {...base}
          fullName={state.people[CREATION_OWNER].fullName}
          profile={draft.profile}
          errors={errors}
          showErrors={showErrors}
        />
      )}
      {step === 'experience' && <ExperienceStep {...base} notify={notify} />}
      {step === 'education' && <EducationStep {...base} />}
      {step === 'review' && <ReviewStep {...base} goTo={go} onActivated={onActivated} />}

      {showErrors && step === 'profile' && !profileOk && (
        <p role="alert" className="text-sm font-medium text-[#B42318]">
          {c.nav.fixErrors}
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm font-medium text-[#35642B]" data-testid="draft-saved">
          {c.nav.saved}
        </p>
      )}

      <footer className="flex flex-col gap-3 border-t border-[#D9E0E3] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {index > 0 && (
            <button type="button" onClick={onBack} className={btnGhost} data-testid="nav-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {c.nav.back}
            </button>
          )}
          <button type="button" onClick={() => saveDraft(false)} className={btnGhost} data-testid="save-draft">
            <Save className="h-4 w-4" aria-hidden="true" />
            {c.nav.saveDraft}
          </button>
          <button type="button" onClick={() => saveDraft(true)} className={btnGhost} data-testid="save-exit">
            {c.nav.saveExit}
          </button>
        </div>
        {step !== 'review' && (
          <div className="flex flex-wrap items-center gap-3">
            {step !== 'profile' && !hasContent(step) && (
              <button type="button" onClick={onContinue} className="min-h-[44px] text-sm font-medium text-[#176480] underline underline-offset-2" data-testid="nav-skip">
                {c.nav.skip}
              </button>
            )}
            <button type="button" onClick={onContinue} className={btnPrimary} data-testid="nav-continue">
              {c.nav.continue}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
