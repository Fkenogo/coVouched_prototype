import React, { useState } from 'react';
import { ImagePlus, Lock, Trash2 } from 'lucide-react';
import {
  CREATION_COUNTRIES,
  CREATION_OWNER,
  initialsOf,
  DraftProfile,
  FieldErrors,
  Language,
  PHOTO_FIXTURES,
  PassportField,
  ensurePassportDraft,
  photoSrc,
  setPhotograph,
  setFieldVisibility,
  setProfilePhoto,
  updateDraftProfile,
} from '../../domain';
import { DateOfBirthPicker } from '../../components/DatePickers';
import { VisibilityToggle } from '../../components/VisibilityToggle';
import { REFINE_COPY } from '../../i18n/passportRefine';
import { LanguagesCard } from './LanguagesCard';
import { Card, ErrorText, Field, StepProps, btnGhost, btnSecondary, inputCls } from './shared';

export const ProfileStep: React.FC<
  StepProps & { fullName: string; profile: DraftProfile; errors: FieldErrors; showErrors: boolean }
> = ({ state, lang, c, apply, t, fullName, profile, errors, showErrors }) => {
  const p = c.profile;
  const r = REFINE_COPY[lang];
  const draft = ensurePassportDraft(state).passportDraft!;
  const [choosing, setChoosing] = useState(false);
  const set = (patch: Partial<DraftProfile>) => apply((s) => updateDraftProfile(s, patch));
  const err = (k: string) => (showErrors && errors[k] ? c.errors[errors[k]] : undefined);
  const photo = state.people[CREATION_OWNER].photoData || photoSrc(profile.photoId);
  const dobError = err('dateOfBirth');
  const toggle = (field: PassportField, subject: string) => (
    <VisibilityToggle
      lang={lang}
      subject={subject}
      value={draft.fields[field]}
      onChange={(v) => apply((s) => setFieldVisibility(s, field, v))}
      testId={`vis-${field}`}
    />
  );
  const initials = initialsOf(state.people[CREATION_OWNER].fullName) || '?';

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="space-y-3" data-testid="photo-picker">
          <p className="text-sm font-medium text-[#101820]">{r.photo.label}</p>
          <div className="flex flex-wrap items-center gap-3">
            {photo ? (
              <img src={photo} alt={r.photo.preview} data-testid="photo-preview" className="h-20 w-20 rounded-full border border-[#D9E0E3] object-cover" />
            ) : (
              <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-[#E4EAED] text-xl font-semibold text-[#52616B]">
                {initials}
              </span>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setChoosing((x) => !x)} aria-expanded={choosing} className={btnSecondary} data-testid="photo-choose">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {photo ? r.photo.replace : r.photo.add}
              </button>
              {photo && (
                <button type="button" onClick={() => apply((s) => setPhotograph(s, CREATION_OWNER, ''))} className={btnGhost} data-testid="photo-remove">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {r.photo.remove}
                </button>
              )}
            </div>
            {photo && <p className="text-xs text-[#52616B]" data-testid="vis-photo">{lang === 'fr' ? 'Votre photo figure toujours dans votre résumé. Retirez-la pour ne pas la montrer.' : 'A photo is always part of your summary. Remove it if you do not want it shown.'}</p>}
          </div>
          {choosing && (
            <fieldset className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-3">
              <legend className="px-1 text-xs font-semibold text-[#52616B]">{r.photo.choose}</legend>
              <div className="flex flex-wrap gap-3">
                {PHOTO_FIXTURES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`photo-${f.id}`}
                    aria-label={f[lang]}
                    aria-pressed={profile.photoId === f.id}
                    onClick={() => {
                      apply((s) => setProfilePhoto(s, f.id));
                      setChoosing(false);
                    }}
                    className={`rounded-full border-2 p-0.5 ${profile.photoId === f.id ? 'border-[#176480]' : 'border-transparent hover:border-[#BCD8E5]'}`}
                  >
                    <img src={f.src} alt="" className="h-16 w-16 rounded-full" />
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#52616B]">{r.photo.note}</p>
            </fieldset>
          )}
        </div>

        <Field id="pf-name" label={p.fullName} hint={p.fullNameHint}>
          <input id="pf-name" value={fullName} readOnly className={`${inputCls()} bg-[#F1F4F6] text-[#52616B]`} />
        </Field>
        <Field id="pf-headline" label={p.headline} hint={p.headlineHint} error={err('headline')}>
          <input
            id="pf-headline"
            value={profile.headline}
            maxLength={140}
            aria-invalid={!!err('headline')}
            aria-describedby={err('headline') ? 'pf-headline-error' : 'pf-headline-hint'}
            onChange={(e) => set({ headline: e.target.value })}
            className={inputCls(!!err('headline'))}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="pf-country" label={p.country} error={err('country')}>
            <select
              id="pf-country"
              value={profile.country}
              aria-invalid={!!err('country')}
              onChange={(e) => set({ country: e.target.value as DraftProfile['country'] })}
              className={inputCls(!!err('country'))}
            >
              <option value="">{p.countryPh}</option>
              {CREATION_COUNTRIES.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </Field>
          <Field id="pf-city" label={p.city} error={err('city')}>
            <input
              id="pf-city"
              value={profile.city}
              aria-invalid={!!err('city')}
              onChange={(e) => set({ city: e.target.value })}
              className={inputCls(!!err('city'))}
            />
          </Field>
        </div>
        <Field id="pf-summary" label={p.summary} hint={p.summaryHint} error={err('summary')}>
          <textarea
            id="pf-summary"
            rows={4}
            value={profile.summary}
            aria-invalid={!!err('summary')}
            onChange={(e) => set({ summary: e.target.value })}
            className={inputCls(!!err('summary'))}
          />
          <p className="mt-1 text-right text-xs tabular-nums text-[#52616B]">{profile.summary.length}/500</p>
        </Field>
        <Field id="pf-lang" label={p.preferredLanguage} hint={p.preferredLanguageHint}>
          <select
            id="pf-lang"
            value={profile.preferredLanguage}
            onChange={(e) => set({ preferredLanguage: e.target.value as Language })}
            className={inputCls()}
          >
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        </Field>
      </Card>

      <LanguagesCard state={state} lang={lang} c={c} apply={apply} t={t} />

      <Card className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
            <Lock className="h-4 w-4 text-[#52616B]" aria-hidden="true" />
            {p.privateTitle}
          </h3>
          <p className="mt-1 text-xs text-[#52616B]">{p.privateIntro}</p>
        </div>

        <div className="space-y-2">
          <Field id="pf-tel" label={p.telephone} error={err('telephone')}>
            <input
              id="pf-tel"
              type="tel"
              inputMode="tel"
              value={profile.telephone}
              aria-invalid={!!err('telephone')}
              onChange={(e) => set({ telephone: e.target.value })}
              className={inputCls(!!err('telephone'))}
            />
          </Field>
          {toggle('telephone', p.telephone)}
          {draft.fields.telephone === 'public' && (
            <p role="note" className="text-xs font-medium text-[#8A4B00]" data-testid="phone-warning">{r.vis.phoneWarn}</p>
          )}
        </div>

        <div className="space-y-2 border-t border-[#EEF1F3] pt-4">
          <DateOfBirthPicker
            id="pf-dob"
            lang={lang}
            label={p.dob}
            value={profile.dateOfBirth}
            maxYear={Number(state.currentReferenceDate.slice(0, 4))}
            error={!!dobError}
            describedBy={dobError ? 'pf-dob-error' : undefined}
            onChange={(dateOfBirth) => set({ dateOfBirth })}
          />
          {!dobError && <p className="text-xs text-[#52616B]">{p.dobHint}</p>}
          <ErrorText id="pf-dob-error" message={dobError} />
          {toggle('dob', p.dob)}
          {draft.fields.dob === 'public' && (
            <div className="space-y-2">
              <p role="note" className="text-xs font-medium text-[#8A4B00]" data-testid="dob-warning">{r.vis.dobWarn}</p>
              <fieldset className="flex flex-wrap gap-x-4">
                <legend className="text-xs font-semibold text-[#52616B]">{r.vis.dobShowAs}</legend>
                {(['full', 'age'] as const).map((d) => (
                  <label key={d} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="dob-display"
                      checked={profile.dobDisplay === d}
                      onChange={() => set({ dobDisplay: d })}
                      className="h-4 w-4 accent-[#176480]"
                      data-testid={`dob-display-${d}`}
                    />
                    {d === 'full' ? r.vis.fullShown : r.vis.ageShown}
                  </label>
                ))}
              </fieldset>
            </div>
          )}
        </div>
      </Card>

      <div className="rounded-xl border border-[#C5DEC0] bg-[#EEF5EC] p-4 text-sm text-[#35642B]">
        <h3 className="font-semibold">{p.sharesTitle}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{p.shareCan}</li>
          <li>{p.shareNever}</li>
          <li>{p.shareNone}</li>
        </ul>
      </div>
    </div>
  );
};
