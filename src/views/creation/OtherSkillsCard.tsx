import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  CREATION_OWNER,
  associateStandaloneSkill,
  ensurePassportDraft,
  getActiveVersion,
  removeDraftSkill,
  setFieldVisibility,
} from '../../domain';
import { REFINE_COPY } from '../../i18n/passportRefine';
import { VisibilityToggle } from '../../components/VisibilityToggle';
import { Card, StepProps, btnGhost, inputCls } from './shared';

/**
 * Skills from an earlier draft that are not yet on a record. They are kept until the owner moves or
 * removes them; new skills are added inside work and education records.
 */
export const OtherSkillsCard: React.FC<StepProps> = ({ state, lang, apply }) => {
  const c = REFINE_COPY[lang].other;
  const draft = ensurePassportDraft(state).passportDraft!;
  if (draft.skills.length === 0) return null;
  const targets = [
    ...state.workRecords
      .filter((r) => r.ownerId === CREATION_OWNER)
      .map((r) => ({ value: `work_record:${r.id}`, label: getActiveVersion(r).roleTitle })),
    ...draft.qualifications.map((q) => ({ value: `qualification:${q.id}`, label: q.title })),
  ];
  return (
    <Card className="space-y-3">
      <div data-testid="other-skills" className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 basis-48">
            <h3 className="text-base font-semibold text-[#101820]">{c.title}</h3>
            <p className="mt-1 text-sm text-[#52616B]">{c.intro}</p>
          </div>
          <VisibilityToggle lang={lang} subject={c.title} value={draft.fields.skills} testId="vis-skills"
            onChange={(v) => apply((s) => setFieldVisibility(s, 'skills', v))} />
        </div>
        <ul className="space-y-2">
          {draft.skills.map((skill) => (
            <li key={skill} data-testid="other-skill" className="flex flex-wrap items-center gap-2 border-t border-[#EEF1F3] pt-2">
              <span className="min-w-0 flex-1 basis-32 break-words text-sm font-medium text-[#101820]">{skill}</span>
              {targets.length > 0 && (
                <select
                  aria-label={`${c.addTo}: ${skill}`}
                  value=""
                  onChange={(ev) => {
                    const [kind, id] = ev.target.value.split(':');
                    apply((s) => associateStandaloneSkill(s, skill, kind as 'work_record' | 'qualification', id));
                  }}
                  className={`${inputCls()} sm:w-64`}
                  data-testid="other-skill-target"
                >
                  <option value="">{c.addTo}</option>
                  {targets.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              )}
              <button type="button" className={btnGhost} onClick={() => apply((s) => removeDraftSkill(s, skill))} aria-label={`${c.remove}: ${skill}`}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {c.remove}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
};
