import React from 'react';
import { Language } from '../domain';
import { REFINE_COPY } from '../i18n/passportRefine';

const selectCls = (error?: boolean) =>
  `mt-1 min-h-[44px] w-full rounded border ${error ? 'border-[#B42318] bg-[#FEF2F2]' : 'border-[#D9E0E3] bg-white'} px-2 py-2 text-sm text-[#101820] focus:outline-none focus:ring-2 focus:ring-[#176480] disabled:bg-[#F1F4F6]`;

const monthName = (m: number, lang: Language) =>
  new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', timeZone: 'UTC' });

const pad = (n: number) => String(n).padStart(2, '0');
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const Part: React.FC<{
  id: string;
  label: string;
  value: string;
  placeholder: string;
  options: [string, string][];
  disabled?: boolean;
  error?: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
}> = ({ id, label, value, placeholder, options, disabled, error, describedBy, onChange }) => (
  <label className="block text-xs font-medium text-[#52616B]" htmlFor={id}>
    {label}
    <select
      id={id}
      data-testid={id}
      value={value}
      disabled={disabled}
      aria-invalid={error || undefined}
      aria-describedby={describedBy}
      onChange={(e) => onChange(e.target.value)}
      className={selectCls(error)}
    >
      <option value="">{placeholder}</option>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  </label>
);

/** Year, month, day. Days follow the month and year, so 29 February exists only in leap years. */
export const DateOfBirthPicker: React.FC<{
  id: string;
  lang: Language;
  label: React.ReactNode;
  value: string;
  maxYear: number;
  error?: boolean;
  describedBy?: string;
  onChange: (v: string) => void;
}> = ({ id, lang, label, value, maxYear, error, describedBy, onChange }) => {
  const c = REFINE_COPY[lang].date;
  const [y = '', m = '', d = ''] = value.split('-');
  const days = m ? new Date(Date.UTC(Number(y || 2000), Number(m), 0)).getUTCDate() : 31;
  const set = (ny: string, nm: string, nd: string) => {
    const max = nm ? new Date(Date.UTC(Number(ny || 2000), Number(nm), 0)).getUTCDate() : 31;
    const day = nd && Number(nd) > max ? '' : nd;
    onChange(ny || nm || day ? `${ny}-${nm}-${day}` : '');
  };
  return (
    <fieldset>
      <legend className="text-sm font-medium text-[#101820]">{label}</legend>
      <div className="grid grid-cols-[1.1fr_1.4fr_0.8fr] gap-2">
        <Part id={id} label={c.year} value={y} placeholder={c.chooseYear} error={error} describedBy={describedBy}
          options={range(maxYear - 100, maxYear).reverse().map((n) => [String(n), String(n)])} onChange={(v) => set(v, m, d)} />
        <Part id={`${id}-month`} label={c.month} value={m} placeholder={c.chooseMonth} error={error}
          options={range(1, 12).map((n) => [pad(n), monthName(n, lang)])} onChange={(v) => set(y, v, d)} />
        <Part id={`${id}-day`} label={c.day} value={d} placeholder={c.chooseDay} error={error}
          options={range(1, days).map((n) => [pad(n), String(n)])} onChange={(v) => set(y, m, v)} />
      </div>
    </fieldset>
  );
};

/** Value is '', 'YYYY' (month unknown), 'YYYY-MM', or '-MM' while the year is still missing. */
export const MonthYearPicker: React.FC<{
  id: string;
  lang: Language;
  label: string;
  value: string;
  maxYear: number;
  disabled?: boolean;
  error?: boolean;
  onChange: (v: string) => void;
}> = ({ id, lang, label, value, maxYear, disabled, error, onChange }) => {
  const c = REFINE_COPY[lang].date;
  const [y = '', m = ''] = value.split('-');
  const set = (ny: string, nm: string) => onChange(nm ? `${ny}-${nm}` : ny);
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-medium text-[#101820]">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <Part id={id} label={c.year} value={y} placeholder={c.chooseYear} disabled={disabled} error={error}
          options={range(maxYear - 70, maxYear + 6).reverse().map((n) => [String(n), String(n)])} onChange={(v) => set(v, m)} />
        <Part id={`${id}-month`} label={c.month} value={m} placeholder={c.monthUnknown} disabled={disabled} error={error}
          options={range(1, 12).map((n) => [pad(n), monthName(n, lang)])} onChange={(v) => set(y, v)} />
      </div>
    </fieldset>
  );
};

/**
 * Ongoing control followed by the end date, for every work-record form.
 * While ongoing the record carries no end date; the typed one is kept here so unticking restores it.
 */
export const EndDateField: React.FC<{
  id: string;
  lang: Language;
  label: string;
  endDate: string;
  isOngoing: boolean;
  maxYear: number;
  error?: boolean;
  onChange: (next: { isOngoing: boolean; endDate: string | undefined }) => void;
}> = ({ id, lang, label, endDate, isOngoing, maxYear, error, onChange }) => {
  const kept = React.useRef(endDate);
  const fr = lang === 'fr';
  return (
    <div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#101820]">
        <input
          type="checkbox"
          data-testid={`${id}-ongoing`}
          checked={isOngoing}
          onChange={(e) => {
            if (e.target.checked) kept.current = endDate;
            onChange({ isOngoing: e.target.checked, endDate: e.target.checked ? undefined : kept.current });
          }}
          className="h-4 w-4 accent-[#176480]"
        />
        <span>{fr ? 'Engagement en cours' : 'Ongoing engagement'}</span>
      </label>
      {isOngoing ? (
        <p data-testid={`${id}-continues`} className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]">
          {fr ? 'Ce travail se poursuit. Il sera affiché « Aujourd’hui ».' : 'This work is continuing. It will show as “Present”.'}
        </p>
      ) : (
        <MonthYearPicker id={id} lang={lang} label={label} value={endDate} maxYear={maxYear} error={error} onChange={(v) => onChange({ isOngoing: false, endDate: v })} />
      )}
    </div>
  );
};
