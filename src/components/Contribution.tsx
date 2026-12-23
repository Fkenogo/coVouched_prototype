import React from 'react';
import {
  CONTRIBUTION_ROLES,
  ContributionRole,
  FieldStatus,
  Language,
  fieldStatusText,
  roleLabel,
  rolesOf,
  suggestContributionRoles,
} from '../domain';

export interface ContributionValue {
  contributionRole?: ContributionRole;
  additionalContributionRoles?: ContributionRole[];
  contributionDescription?: string;
}

const input = 'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]';

/** All optional. Suggested roles are only added when the holder presses one. */
export const ContributionFields: React.FC<{
  lang: Language;
  title: string;
  description: string;
  value: ContributionValue;
  onChange: (next: ContributionValue) => void;
}> = ({ lang, title, description, value, onChange }) => {
  const fr = lang === 'fr';
  const additional = value.additionalContributionRoles ?? [];
  const chosen = rolesOf(value);
  const suggestions = suggestContributionRoles(title, description).filter((r) => !chosen.includes(r));
  const toggle = (role: ContributionRole, on: boolean) =>
    onChange({ ...value, additionalContributionRoles: on ? [...additional, role] : additional.filter((r) => r !== role) });
  const add = (role: ContributionRole) => (value.contributionRole ? toggle(role, true) : onChange({ ...value, contributionRole: role }));

  return (
    <fieldset className="space-y-2 rounded border border-[#D9E0E3] p-3" data-testid="contribution-fields">
      <legend className="px-1 text-sm font-medium text-[#101820]">{fr ? 'Votre contribution (facultatif)' : 'Your contribution (optional)'}</legend>
      <label className="block text-sm">
        <span className="font-medium text-[#101820]">{fr ? 'Rôle de contribution principal' : 'Primary contribution role'}</span>
        <select
          className={input}
          value={value.contributionRole ?? ''}
          onChange={(e) => {
            const next = (e.target.value || undefined) as ContributionRole | undefined;
            onChange({ ...value, contributionRole: next, additionalContributionRoles: additional.filter((r) => r !== next) });
          }}
        >
          <option value="">{fr ? 'Non précisé' : 'Not specified'}</option>
          {CONTRIBUTION_ROLES.map((r) => (
            <option key={r} value={r}>{roleLabel(r, lang)}</option>
          ))}
        </select>
      </label>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#52616B]">{fr ? 'Suggestions à confirmer :' : 'Suggested, add if true:'}</span>
          {suggestions.map((r) => (
            <button key={r} type="button" onClick={() => add(r)} className="min-h-[32px] rounded-full border border-dashed border-[#176480] px-2.5 text-[#176480]">
              + {roleLabel(r, lang)}
            </button>
          ))}
        </div>
      )}
      <details>
        <summary className="cursor-pointer text-xs font-medium text-[#176480]">
          {fr ? 'Autres rôles sur ce travail' : 'Other roles on this work'}
          {additional.length > 0 && ` (${additional.length})`}
        </summary>
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          {CONTRIBUTION_ROLES.filter((r) => r !== value.contributionRole).map((r) => (
            <label key={r} className="inline-flex min-h-[32px] items-center gap-1.5">
              <input type="checkbox" checked={additional.includes(r)} onChange={(e) => toggle(r, e.target.checked)} />
              {roleLabel(r, lang)}
            </label>
          ))}
        </div>
      </details>
      <label className="block text-sm">
        <span className="font-medium text-[#101820]">{fr ? 'Ce que vous avez apporté (courte description)' : 'What you contributed (short description)'}</span>
        <textarea rows={2} maxLength={280} className={input} value={value.contributionDescription ?? ''} onChange={(e) => onChange({ ...value, contributionDescription: e.target.value })} />
      </label>
    </fieldset>
  );
};

export const ContributionSummary: React.FC<{ lang: Language; value: ContributionValue }> = ({ lang, value }) => {
  const roles = rolesOf(value);
  if (!roles.length && !value.contributionDescription) return null;
  return (
    <div className="mt-2 text-xs" data-testid="contribution-summary">
      <div className="flex flex-wrap gap-1.5">
        {roles.map((r, i) => (
          <span key={r} className="rounded-full border border-[#BCD8E5] bg-[#EEF6FA] px-2 py-0.5 font-medium text-[#125066]">
            {roleLabel(r, lang)}
            {i === 0 && value.contributionRole === r && roles.length > 1 ? (lang === 'fr' ? ' (principal)' : ' (primary)') : ''}
          </span>
        ))}
      </div>
      {value.contributionDescription && <p className="mt-1 text-[#52616B]">{value.contributionDescription}</p>}
    </div>
  );
};

/** Field by field, so that one confirmation never reads as confirming the whole record. */
export const FieldScopeList: React.FC<{ lang: Language; statuses: FieldStatus[]; documentSupplied?: boolean }> = ({ lang, statuses, documentSupplied }) => (
  <details className="mt-2 text-xs" data-testid="field-scope">
    <summary className="cursor-pointer font-medium text-[#176480]">
      {lang === 'fr' ? 'Ce qui est confirmé, champ par champ' : 'What is confirmed, field by field'} ({statuses.filter((s) => s.status === 'confirmed').length}/{statuses.length})
    </summary>
    <ul className="mt-1.5 space-y-0.5">
      {statuses.map((s) => (
        <li key={`${s.field}-${s.role ?? ''}`} className={s.status === 'confirmed' ? 'text-[#35642B]' : s.status === 'awaiting' ? 'text-[#8A4B00]' : 'text-[#52616B]'}>
          {fieldStatusText(s, lang)}
        </li>
      ))}
    </ul>
    {documentSupplied && (
      <p className="mt-1 text-[#52616B]">
        {lang === 'fr' ? 'Document fourni à l’appui. Il ne constitue pas une confirmation indépendante.' : 'Document supplied in support. It is not an independent confirmation.'}
      </p>
    )}
  </details>
);
