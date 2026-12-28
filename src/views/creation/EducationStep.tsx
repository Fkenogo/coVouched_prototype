import React, { useState } from 'react';
import { GraduationCap, PencilLine, Plus, Trash2 } from 'lucide-react';
import {
  DraftQualification,
  FieldErrors,
  QUALIFICATION_KINDS,
  QUALIFICATION_STATUSES,
  QualificationInput,
  QualificationKind,
  QualificationStatus,
  CREATION_OWNER,
  addQualification,
  ensurePassportDraft,
  ownerSkillSuggestions,
  qualificationTrust,
  uniqueSkills,
  removeQualification,
  updateQualification,
} from '../../domain';
import { OrganisationPicker } from '../../components/OrganisationPicker';
import { MonthYearPicker } from '../../components/DatePickers';
import { EvidenceBlock } from '../../components/EvidenceBlock';
import { SkillCombobox } from '../../components/SkillCombobox';
import { ReviewLine, TrustChip } from '../../components/TrustChip';
import { awardedLine, studyPeriod } from '../../i18n/studyPeriod';
import { REFINE_COPY } from '../../i18n/passportRefine';
import { Card, ErrorText, Field, StepProps, btnGhost, btnPrimary, btnSecondary, inputCls } from './shared';

const blank = (): QualificationInput => ({
  kind: 'degree',
  institutionName: '',
  institutionId: undefined,
  title: '',
  field: '',
  startDate: '',
  endDate: '',
  status: 'completed',
  skills: [],
});

export const EducationStep: React.FC<StepProps> = ({ state, lang, c, apply }) => {
  const e = c.edu;
  const draft = ensurePassportDraft(state).passportDraft!;
  const [editing, setEditing] = useState<null | 'new' | string>(null);
  const [form, setForm] = useState<QualificationInput>(blank());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const er = (k: string) => (errors[k] ? c.errors[errors[k]] : undefined);

  const open = (q?: DraftQualification) => {
    setErrors({});
    if (q) {
      setForm({
        kind: q.kind,
        institutionId: q.institutionId,
        institutionName: q.institutionName,
        title: q.title,
        field: q.field,
        startDate: q.startDate,
        endDate: q.endDate,
        awardDate: q.awardDate,
        status: q.status,
        skills: q.skills ?? [],
      });
      setEditing(q.id);
    } else {
      setForm(blank());
      setEditing('new');
    }
  };

  const save = (ev: React.FormEvent) => {
    ev.preventDefault();
    const input = form.status === 'in_progress' ? { ...form, endDate: '' } : form;
    const res = editing === 'new' ? addQualification(state, input) : updateQualification(state, editing as string, input);
    if (res.errors) {
      setErrors(res.errors);
      const first = Object.keys(res.errors)[0];
      setTimeout(() => document.getElementById(`q-${first}`)?.focus(), 0);
      return;
    }
    apply(() => res.nextState);
    setEditing(null);
  };

  const set = <K extends keyof QualificationInput>(k: K, v: QualificationInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#BCD8E5] bg-[#EEF6FA] p-3 text-sm text-[#125066]">{e.selfDeclaredNote}</div>

      {draft.qualifications.length === 0 && editing === null ? (
        <Card className="text-center">
          <GraduationCap className="mx-auto h-7 w-7 text-[#176480]" aria-hidden="true" />
          <h3 className="mt-2 text-base font-semibold text-[#101820]">{e.emptyTitle}</h3>
          <p className="mt-1 text-sm text-[#52616B]">{e.emptyBody}</p>
          <button type="button" onClick={() => open()} className={`${btnPrimary} mt-4`} data-testid="add-qualification">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {e.add}
          </button>
        </Card>
      ) : (
        <>
          <ul className="space-y-3">
            {draft.qualifications.map((q) => (
              <li key={q.id} data-testid="qualification-item" className="rounded-xl border border-[#D9E0E3] bg-white p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101820]">{q.title}</p>
                    <p className="text-sm text-[#3A4953]">
                      {q.institutionName}
                      {q.field ? ` · ${q.field}` : ''}
                    </p>
                    <p className="text-xs tabular-nums text-[#52616B]" data-testid="qualification-dates">
                      {e.kinds[q.kind]} · {e.statuses[q.status]}
                      {[studyPeriod(lang, q), awardedLine(lang, q.awardDate)].filter(Boolean).map((d) => ` · ${d}`).join('')}
                    </p>
                    {(q.skills ?? []).length > 0 && <p className="mt-1 text-xs text-[#3A4953]">{q.skills.join(' · ')}</p>}
                  </div>
                  <TrustChip lang={lang} status={qualificationTrust(state, q.id).trust} />
                </div>
                <EvidenceBlock state={state} lang={lang} apply={apply} linkedType="qualification" linkedId={q.id} />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => open(q)} className={btnGhost}>
                    <PencilLine className="h-4 w-4" aria-hidden="true" />
                    {e.edit}
                  </button>
                  {confirmId === q.id ? (
                    <span className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium text-[#B42318]">{e.removeConfirm}</span>
                      <button
                        type="button"
                        onClick={() => {
                          apply((s) => removeQualification(s, q.id));
                          setConfirmId(null);
                        }}
                        className="min-h-[44px] rounded-lg bg-[#B42318] px-3 py-2 text-sm font-semibold text-white"
                      >
                        {e.removeYes}
                      </button>
                      <button type="button" onClick={() => setConfirmId(null)} className={btnGhost}>
                        {e.removeNo}
                      </button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(q.id)} className={btnGhost}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {e.remove}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {editing === null && (
            <button type="button" onClick={() => open()} className={btnSecondary} data-testid="add-qualification">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {e.add}
            </button>
          )}
        </>
      )}

      {editing !== null && (
        <Card className="space-y-4" >
          <form onSubmit={save} noValidate className="space-y-4" data-testid="qualification-form">
            <h3 className="text-base font-semibold text-[#101820]">{editing === 'new' ? e.addTitle : e.editTitle}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="q-kind" label={e.kind} error={er('kind')}>
                <select
                  id="q-kind"
                  value={form.kind}
                  onChange={(ev) => set('kind', ev.target.value as QualificationKind)}
                  className={inputCls(!!er('kind'))}
                >
                  {QUALIFICATION_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {e.kinds[k]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="q-status" label={e.status}>
                <select
                  id="q-status"
                  value={form.status}
                  onChange={(ev) => set('status', ev.target.value as QualificationStatus)}
                  className={inputCls()}
                >
                  {QUALIFICATION_STATUSES.map((k) => (
                    <option key={k} value={k}>
                      {e.statuses[k]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div>
              <OrganisationPicker
                lang={lang}
                organisations={state.organisations}
                label={e.institution}
                value={form.institutionName}
                selectedId={form.institutionId}
                onChange={(name, id) => setForm((f) => ({ ...f, institutionName: name, institutionId: id }))}
                inputClassName={inputCls(!!er('institutionName'))}
              />
              {er('institutionName') && (
                <p id="q-institutionName" tabIndex={-1} role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
                  {er('institutionName')}
                </p>
              )}
            </div>
            <Field id="q-title" label={e.title} error={er('title')}>
              <input
                id="q-title"
                value={form.title}
                aria-invalid={!!er('title')}
                onChange={(ev) => set('title', ev.target.value)}
                className={inputCls(!!er('title'))}
              />
            </Field>
            <Field
              id="q-field"
              label={form.kind === 'degree' || form.kind === 'diploma' ? e.field : e.fieldOptional}
              error={er('field')}
            >
              <input
                id="q-field"
                value={form.field}
                aria-invalid={!!er('field')}
                onChange={(ev) => set('field', ev.target.value)}
                className={inputCls(!!er('field'))}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <MonthYearPicker
                  id="q-startDate"
                  lang={lang}
                  label={e.start}
                  value={form.startDate}
                  maxYear={Number(state.currentReferenceDate.slice(0, 4))}
                  error={!!er('startDate')}
                  onChange={(v) => set('startDate', v)}
                />
                <ErrorText id="q-startDate-error" message={er('startDate')} />
              </div>
              <div>
                {form.status === 'in_progress' ? (
                  <p className="text-sm font-medium text-[#101820]" data-testid="q-ongoing">
                    {e.end}
                    <span className="mt-1 block font-normal text-[#52616B]">{REFINE_COPY[lang].date.ongoing}</span>
                  </p>
                ) : (
                  <MonthYearPicker
                    id="q-endDate"
                    lang={lang}
                    label={e.end}
                    value={form.endDate}
                    maxYear={Number(state.currentReferenceDate.slice(0, 4))}
                    error={!!er('endDate')}
                    onChange={(v) => set('endDate', v)}
                  />
                )}
                <ErrorText id="q-endDate-error" message={er('endDate')} />
              </div>
            </div>
            {form.status !== 'in_progress' && (
              <Field id="q-awardDate" label={lang === 'fr' ? 'Date d’obtention (si connue)' : 'Award date (if known)'}>
                <input type="date" data-testid="q-awardDate" value={form.awardDate ?? ''} onChange={(ev) => set('awardDate', ev.target.value)} className={inputCls(!!er('awardDate'))} />
                <ErrorText id="q-awardDate-error" message={er('awardDate')} />
              </Field>
            )}
            <SkillCombobox
              id="q-skills"
              lang={lang}
              label={REFINE_COPY[lang].skills.qualification}
              selected={form.skills ?? []}
              onAdd={(sk) => setForm((f) => ({ ...f, skills: uniqueSkills([...(f.skills ?? []), sk]) }))}
              onRemove={(sk) => setForm((f) => ({ ...f, skills: (f.skills ?? []).filter((x) => x !== sk) }))}
              suggestions={ownerSkillSuggestions(state, CREATION_OWNER, lang, form.skills ?? [], 6)}
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={btnPrimary} data-testid="save-qualification">
                {editing === 'new' ? e.save : e.saveChanges}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={btnGhost}>
                {e.cancel}
              </button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};
