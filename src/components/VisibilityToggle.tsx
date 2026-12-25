import React from 'react';
import { Eye, Lock } from 'lucide-react';
import { Language, VisibilityLevel } from '../domain';
import { REFINE_COPY } from '../i18n/passportRefine';

export const VisibilityToggle: React.FC<{
  lang: Language;
  /** What is being shown or hidden, for screen readers. */
  subject: string;
  value: VisibilityLevel;
  onChange: (v: VisibilityLevel) => void;
  testId: string;
}> = ({ lang, subject, value, onChange, testId }) => {
  const c = REFINE_COPY[lang].vis;
  return (
    <div role="group" aria-label={c.for(subject)} data-testid={testId} className="inline-flex shrink-0 overflow-hidden rounded-lg border border-[#D9E0E3] bg-white">
      {(['public', 'private'] as const).map((v) => {
        const on = value === v;
        const Icon = v === 'public' ? Eye : Lock;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            data-testid={`${testId}-${v}`}
            onClick={() => onChange(v)}
            className={`inline-flex min-h-[44px] items-center gap-1 px-3 text-xs font-semibold ${
              on ? (v === 'public' ? 'bg-[#35642B] text-white' : 'bg-[#52616B] text-white') : 'text-[#52616B] hover:bg-[#F1F4F6]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {c[v]}
          </button>
        );
      })}
    </div>
  );
};
