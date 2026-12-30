import React, { useState } from 'react';
import {
  CREATION_COUNTRIES,
  DemoState,
  Language,
  setSummaryField,
  summaryShows,
  updateProfile,
  setPhotograph,
  AvailabilityStatus,
  Country,
} from '../domain';
import { ADMIN_COPY } from '../i18n/personalAdmin';
import { PhotoControls } from '../components/PhotoControls';
import { minimumSummary } from '../domain/privacy';
import { RecruitmentAgencies } from './RecruitmentAgenciesView';

const AVAILABILITY: AvailabilityStatus[] = ['open_to_consultancy', 'open_to_collaboration', 'open_to_roles', 'not_currently_seeking'];

export const ProfileView: React.FC<{
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  update: (s: DemoState) => void;
  notify: (m: string) => void;
  onOpenSettings: () => void;
}> = ({ state, lang, t, update, notify, onOpenSettings }) => {
  const me = state.activePersona as Exclude<DemoState['activePersona'], 'visitor'>;
  const person = state.people[me];
  const passport = state.passports.find((p) => p.ownerId === me);
  const c = ADMIN_COPY[lang].profile;
  const current = {
    headline: lang === 'fr' ? person.headlineFr : person.headlineEn,
    summary: lang === 'fr' ? person.bioFr : person.bioEn,
    city: person.city,
    country: person.country,
    availability: person.availability,
  };
  const [form, setForm] = useState(current);
  const draft = state.passportDraft?.ownerId === me ? state.passportDraft : undefined;
  const languages = draft?.languages.map((l) => l.name) ?? person.claimedLanguages ?? [];
  const input = 'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 text-sm text-[#101820]';
  const label = 'block text-xs font-medium text-[#52616B]';
  const card = 'space-y-3 rounded-lg border border-[#D9E0E3] bg-white p-4';

  return (
    <div className="space-y-4" data-testid="profile-view">
      <header className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#101820]">{c.title}</h1>
          <p className="text-sm text-[#52616B]">{c.intro}</p>
        </div>
      </header>

      <div className={card}>
        <PhotoControls lang={lang} name={person.fullName} photo={minimumSummary(state, me).photo} onSave={(data) => { update(setPhotograph(state, me, data)); notify(c.saved); }} />
      </div>

      <form className={card} onSubmit={(e) => { e.preventDefault(); update(updateProfile(state, me, form, lang)); notify(c.saved); }}>
        <p className="text-base font-semibold text-[#101820]" data-testid="profile-name">{person.fullName}</p>
        <label className={label}>{c.headline}<input data-testid="profile-headline" className={input} value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></label>
        <label className={label}>{c.summary}<textarea data-testid="profile-summary" className={`${input} py-2`} rows={3} maxLength={500} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={label}>{c.city}<input className={input} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
          <label className={label}>{c.country}
            <select className={input} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value as Country })}>
              {CREATION_COUNTRIES.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <label className={label}>{c.availability}
            <select data-testid="profile-availability" className={input} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value as AvailabilityStatus })}>
              {AVAILABILITY.map((x) => <option key={x} value={x}>{t(`availability.${x}`)}</option>)}
            </select>
          </label>
        </div>
        <p className="text-xs text-[#52616B]"><span className="font-medium text-[#101820]">{c.languages}: </span>{languages.join(', ') || c.none}</p>
        <button type="submit" data-testid="profile-save" className="min-h-[44px] rounded bg-[#176480] px-4 text-sm font-medium text-white">{c.save}</button>
      </form>

      <section className={card}>
        <h2 className="text-base font-semibold text-[#101820]">{c.account}</h2>
        <p className="break-all text-sm text-[#101820]">{person.privateEmail || c.notSet}</p>
        <p className="text-xs text-[#52616B]">{c.email}</p>
      </section>

      <RecruitmentAgencies part="representing" state={state} lang={lang} update={update} notify={notify} />
      {passport && (
        <div className={card}>
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-[#101820]">
            <input type="checkbox" data-testid="show-representation" className="h-5 w-5 accent-[#176480]" checked={summaryShows(passport, 'representation')} onChange={(e) => update(setSummaryField(state, me, 'representation', e.target.checked))} />
            {c.showRepresentation}
          </label>
          <button type="button" className="min-h-[40px] text-sm font-medium text-[#176480] underline" onClick={onOpenSettings}>{c.manage}</button>
        </div>
      )}
    </div>
  );
};
