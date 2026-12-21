import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, PencilLine, ShieldCheck } from 'lucide-react';
import {
  ActivationChoice,
  CREATION_OWNER,
  CreationStep,
  EMPTY_ACTIVATION_CHOICE,
  RecordStanding,
  activateCreatedPassport,
  ensurePassportDraft,
  getActiveVersion,
  previewVisibility,
  qualificationStanding,
  reviewCreation,
  workRecordStanding,
} from '../../domain';
import { Card, Chip, StepProps, btnPrimary, btnGhost, formatMonth } from './shared';

export const ReviewStep: React.FC<
  StepProps & { goTo: (s: CreationStep) => void; onActivated: (mode: 'private' | 'public') => void }
> = ({ state, lang, c, apply, goTo, onActivated }) => {
  const r = c.review;
  const draft = ensurePassportDraft(state).passportDraft!;
  const review = reviewCreation(state);
  const [choice, setChoice] = useState<ActivationChoice>(EMPTY_ACTIVATION_CHOICE);
  const [error, setError] = useState<string | null>(null);
  const records = review.records;
  const isPublic = choice.mode === 'public';
  const preview = previewVisibility(state, choice);

  const toggle = (key: 'publicRecordIds' | 'publicQualificationIds' | 'publicLanguageIds', id: string) =>
    setChoice((ch) => ({ ...ch, [key]: ch[key].includes(id) ? ch[key].filter((x) => x !== id) : [...ch[key], id] }));

  const standingChip = (s: RecordStanding) =>
    s === 'confirmed' ? (
      <Chip tone="green">{r.badge.confirmed}</Chip>
    ) : s === 'evidence_attached' ? (
      <Chip tone="blue">{r.badge.evidence}</Chip>
    ) : (
      <Chip tone="neutral">{r.badge.self}</Chip>
    );
  const visChip = (on: boolean) =>
    on ? (
      <Chip tone="green">
        <Eye className="mr-1 h-3 w-3" aria-hidden="true" />
        {r.badge.public}
      </Chip>
    ) : (
      <Chip tone="neutral">
        <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
        {r.badge.private}
      </Chip>
    );

  const activate = () => {
    if (!choice.mode) {
      setError(r.chooseFirst);
      document.getElementById('activation-choice')?.scrollIntoView({ block: 'center' });
      return;
    }
    const res = activateCreatedPassport(state, choice);
    if (!res.ok) {
      setError(res.error === 'profile_incomplete' ? r.incompleteProfile : r.doneFail);
      return;
    }
    setError(null);
    apply(() => res.nextState);
    onActivated(choice.mode);
  };

  const Head: React.FC<{ title: string; step: CreationStep }> = ({ title, step }) => (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-base font-semibold text-[#101820]">{title}</h3>
      <button type="button" onClick={() => goTo(step)} className={btnGhost} data-testid={`edit-${step}`}>
        <PencilLine className="h-4 w-4" aria-hidden="true" />
        {r.editSection}
      </button>
    </div>
  );
  const Row: React.FC<{ k: string; children: React.ReactNode; badge?: React.ReactNode }> = ({ k, children, badge }) => (
    <div className="flex flex-wrap items-start justify-between gap-2 border-t border-[#EEF1F3] py-2 text-sm first:border-t-0">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#52616B]">{k}</p>
        <p className="break-words text-[#101820]">{children}</p>
      </div>
      {badge}
    </div>
  );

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

      <details className="rounded-xl border border-[#D9E0E3] bg-white px-4 py-1 text-sm" open>
        <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold text-[#101820]">
          <ShieldCheck className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          {r.legendTitle}
        </summary>
        <ul className="space-y-1 pb-3 text-[#3A4953]">
          <li>{r.legend.public}</li>
          <li>{r.legend.private}</li>
          <li>{r.legend.self}</li>
          <li>{r.legend.evidence}</li>
          <li>{r.legend.confirmed}</li>
        </ul>
      </details>

      <Card>
        <Head title={r.profileTitle} step="profile" />
        <div className="mt-2">
          <Row k={c.profile.fullName}>{state.people[CREATION_OWNER].fullName}</Row>
          <Row k={r.headline} badge={visChip(true)}>{draft.profile.headline || r.notProvided}</Row>
          <Row k={r.location} badge={visChip(true)}>
            {[draft.profile.city, draft.profile.country].filter(Boolean).join(', ') || r.notProvided}
          </Row>
          <Row k={r.summary} badge={visChip(preview.showSummary)}>{draft.profile.summary || r.notProvided}</Row>
          <Row k={r.telephone} badge={<Chip tone="neutral"><Lock className="mr-1 h-3 w-3" aria-hidden="true" />{r.alwaysPrivate}</Chip>}>
            {draft.profile.telephone || r.notProvided}
          </Row>
          <Row k={r.dob} badge={<Chip tone="neutral"><Lock className="mr-1 h-3 w-3" aria-hidden="true" />{r.alwaysPrivate}</Chip>}>
            {draft.profile.dateOfBirth || r.notProvided}
          </Row>
          <Row k={r.email} badge={<Chip tone="neutral"><Lock className="mr-1 h-3 w-3" aria-hidden="true" />{r.alwaysPrivate}</Chip>}>
            {state.registrant?.email ?? state.people[CREATION_OWNER].privateEmail}
          </Row>
        </div>
        <p className="mt-1 text-xs text-[#52616B]">{c.profile.sharesTitle}: {c.profile.shareCan}</p>
      </Card>

      <Card>
        <Head title={`${r.workTitle} (${records.length})`} step="experience" />
        {records.length === 0 ? (
          <p className="mt-2 text-sm text-[#52616B]">{draft.skipped.includes('experience') ? r.skipped : r.none}</p>
        ) : (
          <ul className="mt-2" data-testid="review-work">
            {records.map((rec) => {
              const v = getActiveVersion(rec);
              return (
                <li key={rec.id} className="flex flex-wrap items-start justify-between gap-2 border-t border-[#EEF1F3] py-2 text-sm first:border-t-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101820]">{v.roleTitle}</p>
                    <p className="text-[#3A4953]">{v.organisationName || c.exp.independent}</p>
                    <p className="text-xs tabular-nums text-[#52616B]">
                      {formatMonth(v.startDate, lang)} – {v.isOngoing ? c.exp.ongoing : formatMonth(v.endDate ?? '', lang)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {standingChip(workRecordStanding(state, rec.id))}
                    {visChip(preview.records.some((x) => x.id === rec.id))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <Head title={`${r.eduTitle} (${draft.qualifications.length})`} step="education" />
        {draft.qualifications.length === 0 ? (
          <p className="mt-2 text-sm text-[#52616B]">{draft.skipped.includes('education') ? r.skipped : r.none}</p>
        ) : (
          <ul className="mt-2" data-testid="review-edu">
            {draft.qualifications.map((q) => (
              <li key={q.id} className="flex flex-wrap items-start justify-between gap-2 border-t border-[#EEF1F3] py-2 text-sm first:border-t-0">
                <div className="min-w-0">
                  <p className="font-semibold text-[#101820]">{q.title}</p>
                  <p className="text-[#3A4953]">{q.institutionName} · {c.edu.kinds[q.kind]} · {c.edu.statuses[q.status]}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {standingChip(qualificationStanding(state, q.id))}
                  {visChip(preview.qualifications.some((x) => x.id === q.id))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <Head title={r.skillsTitle} step="skills" />
        <div className="mt-2">
          <Row k={r.skills} badge={visChip(preview.showSkills)}>
            {draft.skills.length ? draft.skills.join(', ') : draft.skipped.includes('skills') ? r.skipped : r.none}
          </Row>
          <Row k={r.languages} badge={visChip(preview.languages.length > 0)}>
            {draft.languages.length
              ? draft.languages.map((l) => `${l.name} (${c.skills.levels[l.proficiency]})`).join(', ')
              : r.none}
          </Row>
        </div>
      </Card>

      <Card>
        <Head title={r.evidenceTitle} step="evidence" />
        <p className="mt-2 text-sm text-[#3A4953]">
          {draft.evidence.length === 0
            ? draft.skipped.includes('evidence') ? r.skipped : r.none
            : r.evSummary(draft.evidence.length, new Set(draft.evidence.map((x) => x.linkedId)).size)}
        </p>
        <p className="mt-1 text-xs text-[#52616B]">{r.selfNote}</p>
      </Card>

      <Card className="space-y-4" >
        <div id="activation-choice" tabIndex={-1}>
          <h3 className="text-base font-semibold text-[#101820]">{r.decideTitle}</h3>
          <p className="mt-1 text-sm text-[#52616B]">{r.decideIntro}</p>
        </div>
        <fieldset className="grid gap-3 md:grid-cols-2" aria-describedby={error ? 'activation-error' : undefined}>
          <legend className="sr-only">{r.decideTitle}</legend>
          {([
            ['private', r.privateOpt, r.privateBody, EyeOff],
            ['public', r.publicOpt, r.publicBody, Eye],
          ] as const).map(([mode, title, body, Icon]) => (
            <label
              key={mode}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                choice.mode === mode ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white hover:border-[#176480]'
              }`}
            >
              <input
                type="radio"
                name="activation-mode"
                value={mode}
                checked={choice.mode === mode}
                onChange={() => {
                  setChoice((ch) => ({ ...ch, mode }));
                  setError(null);
                }}
                className="mt-1 h-4 w-4 accent-[#176480]"
                data-testid={`mode-${mode}`}
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[#101820]">
                  <Icon className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                  {title}
                </span>
                <span className="mt-1 block text-sm text-[#52616B]">{body}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && (
          <p id="activation-error" role="alert" className="text-sm font-medium text-[#B42318]">
            {error}
          </p>
        )}

        {isPublic && (
          <div className="space-y-3 rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-4" data-testid="public-picker">
            <h4 className="text-sm font-semibold text-[#101820]">{r.pickTitle}</h4>
            <p className="text-xs text-[#52616B]">{r.pickAlways}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex min-h-[44px] items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={choice.showSummary}
                  disabled={!draft.profile.summary.trim()}
                  onChange={(e) => setChoice((ch) => ({ ...ch, showSummary: e.target.checked }))}
                  className="h-4 w-4 accent-[#176480]"
                  data-testid="pick-summary"
                />
                {r.pickSummary}
              </label>
              <label className="flex min-h-[44px] items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={choice.showSkills}
                  disabled={draft.skills.length === 0}
                  onChange={(e) => setChoice((ch) => ({ ...ch, showSkills: e.target.checked }))}
                  className="h-4 w-4 accent-[#176480]"
                  data-testid="pick-skills"
                />
                {r.pickSkills}
              </label>
            </div>
            {records.length > 0 && (
              <fieldset>
                <legend className="text-xs font-semibold text-[#52616B]">{r.pickWork}</legend>
                {records.map((rec) => (
                  <label key={rec.id} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={choice.publicRecordIds.includes(rec.id)}
                      onChange={() => toggle('publicRecordIds', rec.id)}
                      className="h-4 w-4 accent-[#176480]"
                      data-testid="pick-record"
                    />
                    <span>{getActiveVersion(rec).roleTitle}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {draft.qualifications.length > 0 && (
              <fieldset>
                <legend className="text-xs font-semibold text-[#52616B]">{r.pickEdu}</legend>
                {draft.qualifications.map((q) => (
                  <label key={q.id} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={choice.publicQualificationIds.includes(q.id)}
                      onChange={() => toggle('publicQualificationIds', q.id)}
                      className="h-4 w-4 accent-[#176480]"
                      data-testid="pick-qualification"
                    />
                    <span>{q.title}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {draft.languages.length > 0 && (
              <fieldset>
                <legend className="text-xs font-semibold text-[#52616B]">{r.pickLang}</legend>
                {draft.languages.map((l) => (
                  <label key={l.id} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={choice.publicLanguageIds.includes(l.id)}
                      onChange={() => toggle('publicLanguageIds', l.id)}
                      className="h-4 w-4 accent-[#176480]"
                      data-testid="pick-language"
                    />
                    <span>{l.name}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {preview.records.length + preview.qualifications.length + preview.languages.length === 0 &&
              !preview.showSummary &&
              !preview.showSkills && <p className="text-xs font-medium text-[#8A4B00]">{r.pickNothing}</p>}
          </div>
        )}

        {choice.mode && (
          <div className="grid gap-3 md:grid-cols-2" data-testid="visibility-explainer">
            <div className="rounded-xl border border-[#C5DEC0] bg-[#EEF5EC] p-3 text-sm text-[#35642B]">
              <p className="font-semibold">{r.willShowTitle}</p>
              {isPublic ? (
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  <li>{c.profile.fullName}, {r.headline.toLowerCase()}, {r.location.toLowerCase()}</li>
                  {preview.showSummary && <li>{r.summary}</li>}
                  {preview.showSkills && <li>{r.skills}</li>}
                  {preview.records.map((x) => <li key={x.id}>{getActiveVersion(x).roleTitle}</li>)}
                  {preview.qualifications.map((x) => <li key={x.id}>{x.title}</li>)}
                  {preview.languages.map((x) => <li key={x.id}>{x.name}</li>)}
                </ul>
              ) : (
                <p className="mt-1">{r.willShowPrivate}</p>
              )}
            </div>
            <div className="rounded-xl border border-[#D9E0E3] bg-white p-3 text-sm text-[#3A4953]">
              <p className="font-semibold">{r.willHideTitle}</p>
              <p className="mt-1">{r.willHide}</p>
            </div>
          </div>
        )}

        <button type="button" onClick={activate} className={`${btnPrimary} w-full sm:w-auto`} data-testid="activate-passport">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {r.activate}
        </button>
      </Card>
    </div>
  );
};
