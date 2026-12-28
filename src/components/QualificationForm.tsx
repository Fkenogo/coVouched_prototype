/** One add/edit form for a qualification held on an existing Work Passport. */
import React, { useState } from 'react';
import type { AcademicKind, DeclaredQualificationInput, Language } from '../domain';
import { studyPeriod, awardedLine } from '../i18n/studyPeriod';
import { MonthYearPicker } from './DatePickers';
import { Field, L, input, muted, primary, secondary } from '../views/bidder/ui';
import { KIND, pick } from '../views/academic/labels';

export const QualificationForm: React.FC<{
  id: string;
  lang: Language;
  maxYear: number;
  institutions: string[];
  initial?: DeclaredQualificationInput;
  submitLabel: string;
  /** Returns true when accepted. */
  onSubmit: (value: DeclaredQualificationInput) => boolean;
  onCancel?: () => void;
  onMissingType: () => void;
  /** Guided entries record a field of study for degrees and diplomas. */
  withField?: boolean;
}> = ({ id, lang, maxYear, institutions, initial, submitLabel, onSubmit, onCancel, onMissingType, withField }) => {
  const blank: DeclaredQualificationInput = { title: '', institutionName: '', awardedDate: '' };
  const [value, setValue] = useState<DeclaredQualificationInput>(initial ?? blank);
  const set = (patch: Partial<DeclaredQualificationInput>) => setValue((v) => ({ ...v, ...patch }));
  const studied = value.kind !== 'professional';
  const list = `${id}-institutions`;
  const preview = [studied ? studyPeriod(lang, { startDate: value.startDate, endDate: value.endDate, status: value.ongoing ? 'in_progress' : 'completed' }) : '', value.ongoing ? '' : awardedLine(lang, value.awardedDate)].filter(Boolean).join(' · ');
  return (
    <form noValidate data-testid={`${id}-form`} className="mt-2 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!value.kind) return onMissingType(); if (onSubmit(value) && !initial) setValue(blank); }}>
      <Field label={L(lang, 'Type of record', 'Type d’élément')}>
        <select className={input} name="kind" data-testid={`${id}-kind`} value={value.kind ?? ''} onChange={(e) => set({ kind: (e.target.value || undefined) as AcademicKind | undefined })}>
          <option value="">{L(lang, 'Choose…', 'Choisir…')}</option>
          {(Object.keys(KIND) as AcademicKind[]).map((k) => <option key={k} value={k}>{pick(lang, KIND[k])}</option>)}
        </select>
      </Field>
      <Field label={L(lang, 'Qualification', 'Qualification')}><input className={input} name="qualification" value={value.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label={L(lang, 'Awarding institution', 'Établissement qui délivre')}><input className={input} name="institution" list={list} value={value.institutionName} onChange={(e) => set({ institutionName: e.target.value })} /></Field>
      {withField && (value.kind === 'degree' || value.kind === 'diploma') && (
        <Field label={L(lang, 'Field of study', 'Domaine d’études')}><input className={input} name="field" value={value.field ?? ''} onChange={(e) => set({ field: e.target.value })} /></Field>
      )}
      <datalist id={list}>{institutions.map((n) => <option key={n} value={n} />)}</datalist>

      {studied && (
        <div className="space-y-2 sm:col-span-2" data-testid={`${id}-period`}>
          <p className="text-sm font-semibold text-[#101820]">{L(lang, 'Period of study', 'Période d’études')}</p>
          <label className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" data-testid={`${id}-ongoing`} className="h-4 w-4 accent-[#176480]" checked={Boolean(value.ongoing)} onChange={(e) => set({ ongoing: e.target.checked })} />
            {L(lang, 'I am still studying', 'Études en cours')}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <MonthYearPicker id={`${id}-start`} lang={lang} label={L(lang, 'Start (month optional)', 'Début (mois facultatif)')} value={value.startDate ?? ''} maxYear={maxYear} onChange={(v) => set({ startDate: v })} />
            {!value.ongoing && <MonthYearPicker id={`${id}-end`} lang={lang} label={L(lang, 'End (month optional)', 'Fin (mois facultatif)')} value={value.endDate ?? ''} maxYear={maxYear} onChange={(v) => set({ endDate: v })} />}
          </div>
        </div>
      )}
      {!value.ongoing && (
        <Field label={studied ? L(lang, 'Award date (if known)', 'Date d’obtention (si connue)') : L(lang, 'Award date', 'Date d’obtention')}>
          <input className={input} name="awarded" type="date" value={value.awardedDate} onChange={(e) => set({ awardedDate: e.target.value })} />
        </Field>
      )}
      {(value.title || preview) && (
        <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 sm:col-span-2" data-testid={`${id}-preview`}>
          <p className={muted}>{L(lang, 'Record preview', 'Aperçu')}</p>
          <p className="font-semibold">{value.title}</p>
          <p className="text-sm">{value.institutionName}</p>
          <p className="text-sm tabular-nums">{preview}</p>
          <p className={muted}>{value.kind ? `${pick(lang, KIND[value.kind])} · ` : ''}{L(lang, 'Self-declared', 'Déclaré par vous')}</p>
        </div>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className={primary} data-testid={id === 'declare' ? 'declare' : `${id}-save`}>{submitLabel}</button>
        {onCancel && <button type="button" className={secondary} onClick={onCancel}>{L(lang, 'Cancel', 'Annuler')}</button>}
      </div>
    </form>
  );
};
