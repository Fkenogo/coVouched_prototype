import React, { useState } from 'react';
import { NextStepsPanel } from '../components/NextStepsPanel';
import { ArrowRight, Mail, SlidersHorizontal } from 'lucide-react';
import {
  AvailabilityStatus,
  DemoState,
  Language,
  PersonaId,
  projectForYouSuggestions,
} from '../domain';

interface ForYouViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onOpenPassport: (passportId: string) => void;
  onNavigate: (target: 'my-passport' | 'requests' | 'discover' | 'share' | 'connections') => void;
  isNewlyActivated?: boolean;
  onTogglePersonalisation: (enabled: boolean, availability?: AvailabilityStatus) => void;
  onSendEnquiry: (
    toPersonId: Exclude<PersonaId, 'visitor'>,
    purpose: string,
    message: string
  ) => void;
}

export const ForYouView: React.FC<ForYouViewProps> = ({
  state,
  lang,
  t,
  onOpenPassport,
  onNavigate,
  isNewlyActivated,
  onTogglePersonalisation,
  onSendEnquiry,
}) => {
  const [enquiryTarget, setEnquiryTarget] = useState<{
    id: Exclude<PersonaId, 'visitor'>;
    name: string;
  } | null>(null);
  const [purpose, setPurpose] = useState('');
  const [message, setMessage] = useState('');
  const [sentDone, setSentDone] = useState(false);

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{t('forYou.title')}</h1>
        <p className="mt-1 text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Sélectionnez un profil signé (par exemple Grace Mutesi ou Kevin Mwangi) pour voir des suggestions personnalisées explicables.'
            : 'Switch to a signed-in persona (such as Grace Mutesi or Kevin Mwangi) to view explainable suggestions.'}
        </p>
      </div>
    );
  }

  const person = state.people[state.activePersona];
  const suggestions = projectForYouSuggestions(state, state.activePersona);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryTarget || !purpose.trim() || !message.trim()) return;
    onSendEnquiry(enquiryTarget.id, purpose, message);
    setEnquiryTarget(null);
    setPurpose('');
    setMessage('');
    setSentDone(true);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-[#101820]">{t('forYou.title')}</h1>
            <p className="mt-1 text-xs text-[#52616B]">{t('forYou.subtitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[#101820]">
              <input
                type="checkbox"
                checked={person.personalisationEnabled}
                onChange={(e) => onTogglePersonalisation(e.target.checked)}
                className="h-4 w-4 accent-[#176480]"
              />
              <span>{t('forYou.toggleLabel')}</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#52616B]" aria-hidden="true" />
              <select
                value={person.availability}
                onChange={(e) =>
                  onTogglePersonalisation(
                    person.personalisationEnabled,
                    e.target.value as AvailabilityStatus
                  )
                }
                aria-label={t('discover.filterAvailability')}
                className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="open_to_consultancy">{t('availability.open_to_consultancy')}</option>
                <option value="open_to_collaboration">{t('availability.open_to_collaboration')}</option>
                <option value="open_to_roles">{t('availability.open_to_roles')}</option>
                <option value="not_currently_seeking">{t('availability.not_currently_seeking')}</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <NextStepsPanel
        state={state}
        personId={state.activePersona}
        lang={lang}
        isNewlyActivated={!!isNewlyActivated}
        onNavigate={onNavigate}
      />

      <div id="suggestions" />

      {sentDone && (
        <div
          role="status"
          className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-4 py-2.5 text-sm font-medium text-[#35642B]"
        >
          {t('passport.enquirySent')}
        </div>
      )}

      {!person.personalisationEnabled ? (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-sm text-[#52616B]">
          {t('forYou.disabledNotice')}
        </div>
      ) : suggestions.length === 0 ? (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-sm text-[#52616B]">
          {t('discover.emptyTitle')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {suggestions.map((sug) => (
            <article
              key={sug.personId}
              className="flex flex-col justify-between rounded-lg border border-[#D9E0E3] bg-white p-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#101820]">{sug.fullName}</h2>
                    <p className="text-sm text-[#52616B]">
                      {lang === 'fr' ? sug.headlineFr : sug.headlineEn}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#176480]">
                    {t(`availability.${sug.availability}`)}
                  </span>
                </div>
                <p className="text-xs text-[#52616B]">
                  {[sug.city, sug.country].filter(Boolean).join(', ')}
                </p>
                <p className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs leading-relaxed text-[#101820]">
                  {lang === 'fr' ? sug.explanationFr : sug.explanationEn}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#D9E0E3] pt-3">
                <button
                  type="button"
                  onClick={() => onOpenPassport(sug.passportId)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820]"
                >
                  <span>{t('discover.viewPassport')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setEnquiryTarget({ id: sug.personId, name: sug.fullName })}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#176480] px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('forYou.enquire')}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {enquiryTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#101820]/45 md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-t-2xl border border-[#D9E0E3] bg-white p-5 md:rounded-xl space-y-4"
          >
            <h2 className="text-base font-semibold text-[#101820]">
              {t('term.collaborationEnquiry')} — {enquiryTarget.name}
            </h2>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('passport.enquiryPurpose')}</span>
              <input
                type="text"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] px-3 text-sm"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#101820]">{t('passport.enquiryMessage')}</span>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9E0E3] px-3 py-2 text-sm"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEnquiryTarget(null)}
                className="min-h-[44px] rounded border border-[#D9E0E3] px-4 py-2 text-sm"
              >
                {t('form.cancel')}
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white"
              >
                {t('passport.sendEnquiry')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
