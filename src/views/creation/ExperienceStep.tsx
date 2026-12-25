import { ContributionSummary } from '../../components/Contribution';
import React, { useState } from 'react';
import { CheckCircle2, FileText, Lock, PencilLine, Plus, Trash2, Upload } from 'lucide-react';
import {
  CREATION_OWNER,
  WorkRecord,
  WorkRecordInput,
  addDraftWorkRecord,
  findDuplicateWorkRecord,
  getActiveVersion,
  importCvRecords,
  ownerSkillSuggestions,
  recordTrust,
  removeDraftWorkRecord,
  updateDraftWorkRecord,
} from '../../domain';
import { WorkRecordFormModal } from '../../components/WorkRecordFormModal';
import { CvImportView } from '../CvImportView';
import { EvidenceBlock } from '../../components/EvidenceBlock';
import { TrustChip } from '../../components/TrustChip';
import { Card, Chip, StepProps, btnGhost, btnPrimary, btnSecondary, formatMonth } from './shared';

export const ExperienceStep: React.FC<StepProps & { notify: (msg: string) => void }> = ({
  state,
  lang,
  c,
  apply,
  t,
  notify,
}) => {
  const e = c.exp;
  const [mode, setMode] = useState<'list' | 'import'>('list');
  const [form, setForm] = useState<null | 'new' | WorkRecord>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const records = state.workRecords.filter((r) => r.ownerId === CREATION_OWNER);

  if (mode === 'import') {
    return (
      <CvImportView
        lang={lang}
        organisations={state.organisations}
        t={t}
        onSaveDraftRecords={(inputs, headline) => {
          const res = importCvRecords(state, CREATION_OWNER, inputs, headline);
          apply(() => res.nextState);
          setNotice(e.importedToast(res.added, res.skipped));
          setMode('list');
        }}
        onBackToPassport={() => setMode('list')}
      />
    );
  }

  const submit = (input: WorkRecordInput) => {
    if (form === 'new') {
      apply((s) => addDraftWorkRecord(s, CREATION_OWNER, input, 'manual').nextState);
    } else if (form) {
      const id = form.id;
      apply((s) => updateDraftWorkRecord(s, id, input).nextState);
    }
    setForm(null);
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-[#C5DEC0] bg-[#EEF5EC] p-3 text-sm text-[#35642B]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {blocked && (
        <div role="alert" className="rounded-xl border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-sm text-[#8A4B00]">
          {e.removeBlocked}
        </div>
      )}

      {records.length === 0 ? (
        <Card className="space-y-4">
          <h3 className="text-base font-semibold text-[#101820]">{e.chooseTitle}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('import')}
              data-testid="choose-import"
              className="rounded-xl border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480] hover:bg-[#EEF6FA]"
            >
              <Upload className="h-5 w-5 text-[#176480]" aria-hidden="true" />
              <span className="mt-2 block text-sm font-semibold text-[#101820]">{e.importTitle}</span>
              <span className="mt-1 block text-sm text-[#52616B]">{e.importBody}</span>
            </button>
            <button
              type="button"
              onClick={() => setForm('new')}
              data-testid="choose-manual"
              className="rounded-xl border border-[#D9E0E3] bg-white p-4 text-left hover:border-[#176480] hover:bg-[#EEF6FA]"
            >
              <PencilLine className="h-5 w-5 text-[#176480]" aria-hidden="true" />
              <span className="mt-2 block text-sm font-semibold text-[#101820]">{e.manualTitle}</span>
              <span className="mt-1 block text-sm text-[#52616B]">{e.manualBody}</span>
            </button>
          </div>
          <p className="text-xs text-[#52616B]">{e.empty}</p>
        </Card>
      ) : (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#101820]">{e.yourEntries(records.length)}</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setForm('new')} className={btnSecondary} data-testid="add-experience">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {e.addAnother}
              </button>
              <button type="button" onClick={() => setMode('import')} className={btnGhost} data-testid="import-another">
                <FileText className="h-4 w-4" aria-hidden="true" />
                {e.importAnother}
              </button>
            </div>
          </div>
          <ul className="space-y-3">
            {records.map((r) => {
              const v = getActiveVersion(r);
              return (
                <li key={r.id} data-testid="experience-item" className="rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101820]">{v.roleTitle}</p>
                      <p className="text-sm text-[#3A4953]">
                        {v.organisationName && !/^(independent|indépendant)/i.test(v.organisationName)
                          ? v.organisationName
                          : e.independent}
                        {' · '}
                        {t(`engagement.${v.engagementType}`)}
                      </p>
                      <p className="text-xs tabular-nums text-[#52616B]">
                        {formatMonth(v.startDate, lang)} – {v.isOngoing ? e.ongoing : formatMonth(v.endDate ?? '', lang)}
                        {v.location ? ` · ${v.location}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Chip tone="neutral">
                        <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                        {e.draftBadge}
                      </Chip>
                      <Chip tone="blue">{r.sourceOrigin === 'cv_import' ? e.fromCv : e.manual}</Chip>
                      <TrustChip lang={lang} status={recordTrust(state, r.id)} />
                    </div>
                  </div>
                  <ContributionSummary lang={lang} value={v} />
                  {v.skills.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {v.skills.map((sk) => (
                        <span key={sk} className="rounded-full border border-[#D9E0E3] bg-white px-2 py-0.5 text-xs text-[#3A4953]">
                          {sk}
                        </span>
                      ))}
                    </p>
                  )}
                  <EvidenceBlock state={state} lang={lang} apply={apply} linkedType="work_record" linkedId={r.id} />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setForm(r)} className={btnGhost}>
                      <PencilLine className="h-4 w-4" aria-hidden="true" />
                      {e.edit}
                    </button>
                    {confirmId === r.id ? (
                      <span className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium text-[#B42318]">{e.removeConfirm}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const res = removeDraftWorkRecord(state, r.id);
                            setBlocked(!!res.error);
                            if (!res.error) apply(() => res.nextState);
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
                      <button type="button" onClick={() => setConfirmId(r.id)} className={btnGhost}>
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        {e.remove}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-[#52616B]">{e.duplicateNote}</p>
          <p className="text-xs text-[#52616B]">{e.orgNote}</p>
        </Card>
      )}

      {form && (
        <WorkRecordFormModal
          title={form === 'new' ? e.addTitle : e.editTitle}
          initialValue={form === 'new' ? undefined : { ...getActiveVersion(form), visibility: 'private' }}
          isEditing={false}
          hideVisibility
          organisations={state.organisations}
          lang={lang}
          t={t}
          skillSuggestions={ownerSkillSuggestions(state, CREATION_OWNER, lang)}
          checkDuplicate={(input) =>
            !!findDuplicateWorkRecord(state, CREATION_OWNER, input, form === 'new' ? undefined : form.id)
          }
          onSubmit={submit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
};
