import React, { useState } from 'react';
import { FileCheck2, Link2, Lock, Paperclip, Trash2 } from 'lucide-react';
import {
  CREATION_OWNER,
  EVIDENCE_KINDS,
  EvidenceInput,
  EvidenceKind,
  FieldErrors,
  SAMPLE_EVIDENCE_FILES,
  addEvidence,
  ensurePassportDraft,
  getActiveVersion,
  removeEvidence,
} from '../../domain';
import { Card, Chip, Field, StepProps, btnGhost, btnPrimary, inputCls } from './shared';

const blank = (): EvidenceInput & { link: string } => ({
  kind: 'certificate',
  name: '',
  fileLabel: '',
  url: '',
  linkedType: 'work_record',
  linkedId: '',
  link: '',
});

export const EvidenceStep: React.FC<StepProps> = ({ state, c, apply }) => {
  const e = c.ev;
  const draft = ensurePassportDraft(state).passportDraft!;
  const records = state.workRecords.filter((r) => r.ownerId === CREATION_OWNER);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<FieldErrors>({});
  const er = (k: string) => (errors[k] ? c.errors[errors[k]] : undefined);
  const nothing = records.length === 0 && draft.qualifications.length === 0;

  const recordLabel = (type: 'work_record' | 'qualification', id: string): string => {
    if (type === 'work_record') {
      const r = records.find((x) => x.id === id);
      if (!r) return e.recordGone;
      const v = getActiveVersion(r);
      return `${v.roleTitle}${v.organisationName ? ` · ${v.organisationName}` : ''}`;
    }
    const q = draft.qualifications.find((x) => x.id === id);
    return q ? `${q.title} · ${q.institutionName}` : e.recordGone;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const input: EvidenceInput = {
      kind: form.kind,
      name: form.name,
      fileLabel: form.fileLabel,
      url: form.url,
      linkedType: form.linkedType,
      linkedId: form.linkedId,
    };
    const res = addEvidence(state, input);
    if (res.errors) {
      setErrors(res.errors);
      const first = Object.keys(res.errors)[0];
      setTimeout(() => document.getElementById(`ev-${first}`)?.focus(), 0);
      return;
    }
    apply(() => res.nextState);
    setForm(blank());
    setErrors({});
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#BCD8E5] bg-[#EEF6FA] p-3 text-sm text-[#125066]">
        <p>{e.intro}</p>
        <p className="mt-1 font-medium">{e.simulation}</p>
      </div>

      {nothing ? (
        <Card className="text-sm text-[#52616B]">{e.nothingToLink}</Card>
      ) : (
        <Card>
          <form onSubmit={submit} noValidate className="space-y-4" data-testid="evidence-form">
            <h3 className="text-base font-semibold text-[#101820]">{e.addTitle}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="ev-kind" label={e.kind} error={er('kind')}>
                <select
                  id="ev-kind"
                  value={form.kind}
                  onChange={(ev) => setForm((f) => ({ ...f, kind: ev.target.value as EvidenceKind, fileLabel: '', url: '' }))}
                  className={inputCls(!!er('kind'))}
                >
                  {EVIDENCE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {e.kinds[k]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="ev-name" label={e.name} error={er('name')}>
                <input
                  id="ev-name"
                  value={form.name}
                  placeholder={e.namePh}
                  aria-invalid={!!er('name')}
                  onChange={(ev) => setForm((f) => ({ ...f, name: ev.target.value }))}
                  className={inputCls(!!er('name'))}
                />
              </Field>
            </div>
            <Field id="ev-linkedId" label={e.linked} error={er('linkedId')}>
              <select
                id="ev-linkedId"
                value={form.link}
                aria-invalid={!!er('linkedId')}
                onChange={(ev) => {
                  const v = ev.target.value;
                  const [type, id] = v ? v.split(':') : ['work_record', ''];
                  setForm((f) => ({ ...f, link: v, linkedType: type as EvidenceInput['linkedType'], linkedId: id ?? '' }));
                }}
                className={inputCls(!!er('linkedId'))}
              >
                <option value="">{e.linkedPh}</option>
                {records.length > 0 && (
                  <optgroup label={e.groupWork}>
                    {records.map((r) => (
                      <option key={r.id} value={`work_record:${r.id}`}>
                        {recordLabel('work_record', r.id)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {draft.qualifications.length > 0 && (
                  <optgroup label={e.groupEdu}>
                    {draft.qualifications.map((q) => (
                      <option key={q.id} value={`qualification:${q.id}`}>
                        {recordLabel('qualification', q.id)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </Field>
            {form.kind === 'portfolio_link' ? (
              <Field id="ev-url" label={e.url} error={er('url')}>
                <input
                  id="ev-url"
                  value={form.url}
                  placeholder={e.urlPh}
                  inputMode="url"
                  aria-invalid={!!er('url')}
                  onChange={(ev) => setForm((f) => ({ ...f, url: ev.target.value }))}
                  className={inputCls(!!er('url'))}
                />
              </Field>
            ) : (
              <Field id="ev-fileLabel" label={e.sampleFile} error={er('fileLabel')}>
                <select
                  id="ev-fileLabel"
                  value={form.fileLabel}
                  aria-invalid={!!er('fileLabel')}
                  onChange={(ev) => setForm((f) => ({ ...f, fileLabel: ev.target.value }))}
                  className={inputCls(!!er('fileLabel'))}
                >
                  <option value="">{e.samplePh}</option>
                  {SAMPLE_EVIDENCE_FILES.map((f) => (
                    <option key={f.id} value={f.label}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <button type="submit" className={btnPrimary} data-testid="add-evidence">
              <Paperclip className="h-4 w-4" aria-hidden="true" />
              {e.add}
            </button>
          </form>
        </Card>
      )}

      <Card className="space-y-3">
        <h3 className="text-base font-semibold text-[#101820]">{e.listTitle(draft.evidence.length)}</h3>
        {draft.evidence.length === 0 ? (
          <p className="text-sm text-[#52616B]">{e.empty}</p>
        ) : (
          <ul className="space-y-2" data-testid="evidence-list">
            {draft.evidence.map((x) => (
              <li key={x.id} className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    <p className="flex items-center gap-1.5 font-semibold text-[#101820]">
                      {x.kind === 'portfolio_link' ? (
                        <Link2 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      ) : (
                        <FileCheck2 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      )}
                      {x.name}
                    </p>
                    <p className="text-[#3A4953]">
                      {e.kinds[x.kind]} · {x.kind === 'portfolio_link' ? x.url : x.fileLabel}
                    </p>
                    <p className="text-xs text-[#52616B]">
                      {e.forRecord}: {recordLabel(x.linkedType, x.linkedId)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip tone="neutral">
                      <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                      {e.privateBadge}
                    </Chip>
                    <Chip tone="amber">{e.notConfirmed}</Chip>
                    <Chip tone="blue">{e.simulated}</Chip>
                  </div>
                </div>
                <button type="button" onClick={() => apply((s) => removeEvidence(s, x.id))} className={`${btnGhost} mt-2`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {e.remove}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
