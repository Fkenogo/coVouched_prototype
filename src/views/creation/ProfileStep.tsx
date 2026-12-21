import React from 'react';
import { Lock } from 'lucide-react';
import { CREATION_COUNTRIES, DraftProfile, FieldErrors, Language, updateDraftProfile } from '../../domain';
import { Card, Field, StepProps, inputCls } from './shared';

export const ProfileStep: React.FC<
  StepProps & { fullName: string; profile: DraftProfile; errors: FieldErrors; showErrors: boolean }
> = ({ c, apply, fullName, profile, errors, showErrors }) => {
  const p = c.profile;
  const set = (patch: Partial<DraftProfile>) => apply((s) => updateDraftProfile(s, patch));
  const err = (k: string) => (showErrors && errors[k] ? c.errors[errors[k]] : undefined);
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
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

      <Card className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
            <Lock className="h-4 w-4 text-[#52616B]" aria-hidden="true" />
            {p.privateTitle}
          </h3>
          <p className="mt-1 text-xs text-[#52616B]">{p.privateIntro}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="pf-tel" label={p.telephone} badge={p.privateBadge} error={err('telephone')}>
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
          <Field id="pf-dob" label={p.dob} badge={p.privateBadge} hint={p.dobHint} error={err('dateOfBirth')}>
            <input
              id="pf-dob"
              inputMode="numeric"
              placeholder="1990-05-21"
              value={profile.dateOfBirth}
              aria-invalid={!!err('dateOfBirth')}
              onChange={(e) => set({ dateOfBirth: e.target.value })}
              className={inputCls(!!err('dateOfBirth'))}
            />
          </Field>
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
