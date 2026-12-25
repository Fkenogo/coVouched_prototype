import React, { useState } from 'react';
import { PencilLine, Trash2 } from 'lucide-react';
import {
  FieldErrors,
  LANGUAGE_LEVELS,
  LanguageProficiency,
  addLanguage,
  ensurePassportDraft,
  removeLanguage,
  updateLanguage,
} from '../../domain';
import { Card, Field, StepProps, btnGhost, btnPrimary, inputCls } from './shared';

/** Languages the person speaks, part of Personal profile. Separate from the preferred interface language. */
export const LanguagesCard: React.FC<StepProps> = ({ state, c, apply }) => {
  const e = c.skills;
  const draft = ensurePassportDraft(state).passportDraft!;
  const [langName, setLangName] = useState('');
  const [langLevel, setLangLevel] = useState<LanguageProficiency | ''>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [langErr, setLangErr] = useState<FieldErrors>({});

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
  );
};
