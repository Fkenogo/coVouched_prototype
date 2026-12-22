import React, { useState } from 'react';
import { PencilLine, Trash2 } from 'lucide-react';
import {
  CREATION_OWNER,
  FieldErrors,
  LANGUAGE_LEVELS,
  LanguageProficiency,
  addDraftSkill,
  addLanguage,
  ensurePassportDraft,
  getActiveVersion,
  hasSkill,
  ownerSkillSuggestions,
  removeDraftSkill,
  removeLanguage,
  setRecordSkillLink,
  updateLanguage,
} from '../../domain';
import { SkillCombobox } from '../../components/SkillCombobox';
import { Card, Field, StepProps, btnGhost, btnPrimary, inputCls } from './shared';

export const SkillsStep: React.FC<StepProps> = ({ state, lang, c, apply }) => {
  const e = c.skills;
  const draft = ensurePassportDraft(state).passportDraft!;
  const [skillErr, setSkillErr] = useState<string | undefined>();
  const [langName, setLangName] = useState('');
  const [langLevel, setLangLevel] = useState<LanguageProficiency | ''>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [langErr, setLangErr] = useState<FieldErrors>({});

  const records = state.workRecords.filter((r) => r.ownerId === CREATION_OWNER);

  const addSkill = (label: string) => {
    const res = addDraftSkill(state, label);
    setSkillErr(res.error);
    if (!res.error) apply(() => res.nextState);
  };

  const submitLang = (ev: React.FormEvent) => {
    ev.preventDefault();
    const res = editingId ? updateLanguage(state, editingId, langName, langLevel) : addLanguage(state, langName, langLevel);
    if (res.errors) {
      setLangErr(res.errors);
      return;
    }
    apply(() => res.nextState);
    setLangName('');
    setLangLevel('');
    setEditingId(null);
    setLangErr({});
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#101820]">{e.skillsTitle}</h3>
          <p className="mt-1 text-sm text-[#52616B]">{e.skillsIntro}</p>
        </div>
        <SkillCombobox
          id="sk-input"
          lang={lang}
          label={e.skillsTitle}
          selected={draft.skills}
          onAdd={addSkill}
          onRemove={(sk) => {
            setSkillErr(undefined);
            apply((st) => removeDraftSkill(st, sk));
          }}
          suggestions={ownerSkillSuggestions(state, CREATION_OWNER, lang, draft.skills)}
          error={skillErr ? c.errors[skillErr] : undefined}
        />
        {draft.skills.length === 0 && <p className="text-sm text-[#52616B]">{e.skillEmpty}</p>}
      </Card>

      <Card className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-[#101820]">{e.linkTitle}</h3>
          <p className="text-sm text-[#52616B]">{e.linkBody}</p>
        </div>
        {records.length === 0 ? (
          <p className="text-sm text-[#52616B]">{e.linkNone}</p>
        ) : draft.skills.length === 0 ? (
          <p className="text-sm text-[#52616B]">{e.noSkillToLink}</p>
        ) : (
          <ul className="space-y-3">
            {records.map((r) => {
              const v = getActiveVersion(r);
              return (
                <li key={r.id} className="rounded-xl border border-[#D9E0E3] p-3" data-testid="skill-link-record">
                  <p className="text-sm font-semibold text-[#101820]">{v.roleTitle}</p>
                  <fieldset className="mt-2 flex flex-wrap gap-2">
                    <legend className="sr-only">{v.roleTitle}</legend>
                    {draft.skills.map((s) => {
                      const on = hasSkill(v.skills, s);
                      return (
                        <label
                          key={s}
                          className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-3 text-sm ${
                            on ? 'border-[#176480] bg-[#EEF6FA] text-[#125066]' : 'border-[#D9E0E3] bg-white text-[#3A4953]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={(ev) => apply((st) => setRecordSkillLink(st, r.id, s, ev.target.checked))}
                            className="h-4 w-4 accent-[#176480]"
                          />
                          {s}
                        </label>
                      );
                    })}
                  </fieldset>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#101820]">{e.langTitle}</h3>
          <p className="mt-1 text-sm text-[#52616B]">{e.langIntro}</p>
        </div>
        {draft.languages.length === 0 ? (
          <p className="text-sm text-[#52616B]">{e.langEmpty}</p>
        ) : (
          <ul className="space-y-2" data-testid="language-list">
            {draft.languages.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9E0E3] bg-[#F8F8F8] p-3">
                <p className="text-sm">
                  <span className="font-semibold text-[#101820]">{l.name}</span>
                  <span className="text-[#52616B]"> · {e.levels[l.proficiency]} · {e.selfDescribed}</span>
                </p>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => {
                      setEditingId(l.id);
                      setLangName(l.name);
                      setLangLevel(l.proficiency);
                      setLangErr({});
                    }}
                  >
                    <PencilLine className="h-4 w-4" aria-hidden="true" />
                    {e.edit}
                  </button>
                  <button type="button" className={btnGhost} onClick={() => apply((st) => removeLanguage(st, l.id))}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {e.remove}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submitLang} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
          <Field id="lg-name" label={e.langName} error={langErr.name ? c.errors[langErr.name] : undefined}>
            <input
              id="lg-name"
              value={langName}
              placeholder={e.langPh}
              aria-invalid={!!langErr.name}
              onChange={(ev) => setLangName(ev.target.value)}
              className={inputCls(!!langErr.name)}
            />
          </Field>
          <Field id="lg-level" label={e.langLevel} error={langErr.proficiency ? c.errors[langErr.proficiency] : undefined}>
            <select
              id="lg-level"
              value={langLevel}
              aria-invalid={!!langErr.proficiency}
              onChange={(ev) => setLangLevel(ev.target.value as LanguageProficiency | '')}
              className={inputCls(!!langErr.proficiency)}
            >
              <option value="">{e.levelPh}</option>
              {LANGUAGE_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {e.levels[lv]}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex gap-2 sm:mt-6">
            <button type="submit" className={btnPrimary} data-testid="add-language">
              {editingId ? e.langSave : e.langAdd}
            </button>
            {editingId && (
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setEditingId(null);
                  setLangName('');
                  setLangLevel('');
                  setLangErr({});
                }}
              >
                {e.langCancel}
              </button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
};
