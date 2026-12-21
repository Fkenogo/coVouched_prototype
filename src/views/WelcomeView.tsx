import React, { useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { Language } from '../domain';
import { AUTH_COPY } from '../i18n/auth';

/**
 * Dashboard for a signed-in account that has not started a Work Passport.
 * It has no charts, suggestions or counts that would need a completed passport.
 */
export const WelcomeView: React.FC<{
  lang: Language;
  name: string;
  onStart: () => void;
}> = ({ lang, name, onStart }) => {
  const w = AUTH_COPY[lang].welcome;
  const [showHow, setShowHow] = useState(false);
  const first = name.trim().split(/\s+/)[0] || name;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rounded-2xl border border-[#D9E0E3] bg-white p-6 md:p-8">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-1 text-xs font-semibold text-[#35642B]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {w.accountReady}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#101820] md:text-4xl">{w.title(first)}</h1>
        <p className="mt-3 text-base leading-relaxed text-[#3A4953]">{w.body}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            className="min-h-[52px] rounded-lg bg-[#176480] px-6 py-3 text-base font-semibold text-white hover:bg-[#125066]"
          >
            {w.primary}
          </button>
          <button
            type="button"
            onClick={() => setShowHow((v) => !v)}
            aria-expanded={showHow}
            aria-controls="welcome-how"
            className="min-h-[52px] rounded-lg border border-[#176480] bg-white px-6 py-3 text-base font-semibold text-[#176480] hover:bg-[#EEF6FA]"
          >
            {w.secondary}
          </button>
        </div>
        <p className="mt-4 flex items-start gap-2 text-sm text-[#52616B]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {w.notCreated}
        </p>
      </section>

      {showHow && (
        <section id="welcome-how" className="space-y-5 rounded-2xl border border-[#D9E0E3] bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#101820]">{w.howIntroTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3A4953]">{w.howIntro}</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {w.areas.map((a, i) => (
              <li key={a.title} className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-4">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF6FA] text-sm font-semibold text-[#125066]">
                  {i + 1}
                </span>
                <span className="mt-2 block text-sm font-semibold text-[#101820]">{a.title}</span>
                <span className="mt-1 block text-sm text-[#52616B]">{a.body}</span>
              </li>
            ))}
          </ol>
          <div className="rounded-xl border border-[#C5DEC0] bg-[#EEF5EC] p-4">
            <h3 className="text-sm font-semibold text-[#35642B]">{w.defaultsTitle}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#35642B]">
              {w.defaults.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <p className="text-center text-xs text-[#52616B]">{w.privacy}</p>
    </div>
  );
};
