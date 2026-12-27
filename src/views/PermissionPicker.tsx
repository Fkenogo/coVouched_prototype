/**
 * Choosing what a member may do, grouped by function. Used to edit a member and to invite one.
 * It decides nothing: the domain operations refuse anything the person saving may not give.
 */
import React from 'react';
import {
  PERMISSION_GROUPS,
  PERMISSION_PRESETS,
  permissionDefinition,
  permissionName,
  permissionsFor,
  type InstitutionalPermission,
  type InstitutionWorkspaceType,
  type Language,
  type PermissionGroup,
  type PermissionKind,
} from '../domain';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const button = 'min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]';
const muted = 'text-xs text-[#52616B]';
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176480]';

export const KINDS: Record<PermissionKind, [string, string]> = {
  view: ['Can view', 'Peut consulter'],
  act: ['Can do', 'Peut agir'],
  admin: ['Administers', 'Administre'],
};

/** The resulting access in plain words, viewing kept apart from acting and administering. */
export const AccessSummary: React.FC<{ lang: Language; permissions: InstitutionalPermission[]; employer?: boolean }> = ({ lang, permissions, employer = false }) => (
  <dl className="space-y-1">
    {(Object.keys(KINDS) as PermissionKind[]).map((kind) => {
      const held = permissions.map(permissionDefinition).filter((d) => d && d.kind === kind && d.types.length);
      return (
        <div key={kind} className="flex flex-wrap gap-x-1">
          <dt className="font-semibold">{L(lang, ...KINDS[kind])}{lang === 'fr' ? ' :' : ':'}</dt>
          <dd>{held.map((d) => L(lang, ...permissionName(d!, employer))).join(', ') || L(lang, 'nothing', 'rien')}</dd>
        </div>
      );
    })}
  </dl>
);

interface Props {
  lang: Language;
  type: InstitutionWorkspaceType;
  value: InstitutionalPermission[];
  /** What the person saving may add or remove. Everything else is shown locked. */
  delegable: InstitutionalPermission[];
  onChange: (next: InstitutionalPermission[]) => void;
  employer?: boolean;
}

export const PermissionPicker: React.FC<Props> = ({ lang, type, value, delegable, onChange, employer = false }) => {
  const applicable = permissionsFor(type);
  const toggle = (id: InstitutionalPermission, on: boolean) => onChange(on ? [...value, id] : value.filter((p) => p !== id));
  const locked = applicable.some((d) => !delegable.includes(d.id));
  return (
    <div className="space-y-2">
      <div role="group" aria-label={L(lang, 'Starting presets', 'Modèles de départ')} className="flex flex-wrap items-center gap-1">
        <span className={muted}>{L(lang, 'Start from:', 'Partir de :')}</span>
        {PERMISSION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`${button} ${focus}`}
            // A preset only changes what this person may change.
            onClick={() => onChange([...value.filter((p) => !delegable.includes(p)), ...preset.permissions.filter((p) => delegable.includes(p))])}
          >
            {L(lang, preset.en, preset.fr)}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(PERMISSION_GROUPS) as PermissionGroup[]).map((group) => {
          const items = applicable.filter((d) => d.group === group);
          if (!items.length) return null;
          return (
            <fieldset key={group} className="min-w-0 rounded border border-[#D9E0E3] bg-white p-2">
              <legend className="px-1 text-xs font-semibold">{L(lang, ...PERMISSION_GROUPS[group])}</legend>
              {items.map((d) => (
                <label key={d.id} className="flex min-h-[32px] items-start gap-2 py-1">
                  <input
                    type="checkbox"
                    data-permission={d.id}
                    className={`mt-0.5 h-4 w-4 shrink-0 ${focus}`}
                    checked={value.includes(d.id)}
                    disabled={!delegable.includes(d.id)}
                    onChange={(e) => toggle(d.id, e.target.checked)}
                  />
                  <span className="min-w-0 break-words">
                    {L(lang, ...permissionName(d, employer))}
                    <span className={muted}> · {d.kind === 'view' ? L(lang, 'view', 'consultation') : d.kind === 'admin' ? L(lang, 'administration', 'administration') : L(lang, 'action', 'action')}{d.noScreen && ` · ${L(lang, 'not on current screens yet', 'pas encore dans les écrans actuels')}`}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
      {locked && <p className={muted}>{L(lang, 'Greyed choices are beyond your own access, so you cannot change them.', 'Les choix grisés dépassent vos propres accès : vous ne pouvez pas les modifier.')}</p>}
    </div>
  );
};
