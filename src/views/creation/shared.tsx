import React from 'react';
import { AlertCircle } from 'lucide-react';
import { DemoState, Language } from '../../domain';
import { CREATION_COPY, CreationCopy } from '../../i18n/passportCreation';

export type Apply = (fn: (s: DemoState) => DemoState) => void;

export interface StepProps {
  state: DemoState;
  lang: Language;
  c: CreationCopy;
  apply: Apply;
  t: (k: string) => string;
}

export const useCopy = (lang: Language) => CREATION_COPY[lang];

export const inputCls = (hasError?: boolean) =>
  `mt-1 min-h-[44px] w-full rounded border ${
    hasError ? 'border-[#B42318] bg-[#FEF2F2]' : 'border-[#D9E0E3] bg-white'
  } px-3 py-2 text-sm text-[#101820] focus:outline-none focus:ring-2 focus:ring-[#176480]`;

export const ErrorText: React.FC<{ id: string; message?: string }> = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="mt-1 flex items-start gap-1.5 text-xs font-medium text-[#B42318]">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  ) : null;

/** Label, optional hint and an error shown right beside the field. */
export const Field: React.FC<{
  id: string;
  label: string;
  hint?: string;
  error?: string;
  badge?: string;
  children: React.ReactNode;
}> = ({ id, label, hint, error, badge, children }) => (
  <div className="text-sm">
    <label htmlFor={id} className="flex flex-wrap items-center gap-2 font-medium text-[#101820]">
      <span>{label}</span>
      {badge && (
        <span className="rounded border border-[#D9E0E3] bg-[#F1F4F6] px-1.5 py-0.5 text-[11px] font-medium text-[#52616B]">
          {badge}
        </span>
      )}
    </label>
    {children}
    {hint && !error && (
      <p id={`${id}-hint`} className="mt-1 text-xs text-[#52616B]">
        {hint}
      </p>
    )}
    <ErrorText id={`${id}-error`} message={error} />
  </div>
);

export const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <section className={`rounded-xl border border-[#D9E0E3] bg-white p-4 md:p-5 ${className ?? ''}`}>{children}</section>
);

export const Chip: React.FC<{ tone?: 'neutral' | 'green' | 'blue' | 'amber'; children: React.ReactNode }> = ({
  tone = 'neutral',
  children,
}) => {
  const tones = {
    neutral: 'border-[#D9E0E3] bg-[#F1F4F6] text-[#52616B]',
    green: 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]',
    blue: 'border-[#BCD8E5] bg-[#EEF6FA] text-[#125066]',
    amber: 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]',
  } as const;
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
};

export const btnPrimary =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#176480] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125066] disabled:cursor-not-allowed disabled:bg-[#9DB7C2]';
export const btnSecondary =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#176480] bg-white px-5 py-2.5 text-sm font-semibold text-[#176480] hover:bg-[#EEF6FA]';
export const btnGhost =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]';
export const btnLink = 'inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-[#176480] underline underline-offset-2';

export const formatMonth = (ym: string, lang: Language): string => {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};
