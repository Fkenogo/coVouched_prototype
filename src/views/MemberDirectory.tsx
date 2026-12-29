/**
 * The members list on the Organization page: search, status filter, each membership's access and
 * its editor. It decides no access; the domain operations do.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  accessSummary,
  delegablePermissions,
  permissionDefinition,
  permissionName,
  isEmployer,
  PERMISSION_GROUPS,
  type PermissionGroup,
  isPartnerOperationalAccessBlocked,
  isPlatformAccountActive,
  ORG_ADMIN,
  type DemoState,
  type InstitutionalPermission,
  type InstitutionMembership,
  type Language,
  type PersonaId,
} from '../domain';
import { AccessSummary, PermissionPicker } from './PermissionPicker';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const button = 'min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]';
const muted = 'text-xs text-[#52616B]';
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176480]';
const good = 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]';
const warn = 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]';

const STATUS: Record<InstitutionMembership['authorityStatus'], [string, string]> = {
  active: ['Active', 'Actif'],
  suspended: ['Suspended', 'Suspendu'],
  revoked: ['Revoked', 'Révoqué'],
};

type Filter = 'all' | 'active' | 'suspended';
const FILTERS: [Filter, string, string][] = [
  ['all', 'All', 'Tous'],
  ['active', 'Active', 'Actifs'],
  ['suspended', 'Suspended', 'Suspendus'],
];

/** Ignores case and accents, so "evaluateur" finds "Évaluateur". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  members: InstitutionMembership[];
  onChangeAccess: (membershipId: string, change: { suspended?: boolean; admin?: boolean }) => void;
  /** Returns the refusal, if the save was refused. */
  onSaveAccess: (membershipId: string, change: { roleTitle: string; permissions: InstitutionalPermission[] }) => string | undefined;
}

const Editor: React.FC<{
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  member: InstitutionMembership;
  onSave: Props['onSaveAccess'];
  onClose: () => void;
}> = ({ state, lang, actor, member, onSave, onClose }) => {
  const current = lang === 'fr' ? member.roleTitleFr : member.roleTitleEn;
  const [roleTitle, setRoleTitle] = useState(current);
  const [permissions, setPermissions] = useState(member.permissions);
  return (
    <form
      noValidate
      data-testid="access-editor"
      aria-label={`${L(lang, 'Edit access for', 'Modifier les accès de')} ${state.people[member.personId]?.fullName ?? member.personId}`}
      className="space-y-2 rounded border border-[#176480] bg-[#F8F8F8] p-3 text-xs"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      onSubmit={(e) => {
        e.preventDefault();
        // An untouched title is not rewritten in the other language.
        if (!onSave(member.id, { roleTitle, permissions })) onClose();
      }}
    >
      <label className="block">
        <span className={muted}>{L(lang, 'Role title (a description; it grants nothing)', 'Fonction (libellé descriptif ; n’accorde rien)')}</span>
        <input autoFocus className={`min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-sm ${focus}`} value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />
      </label>
      <PermissionPicker lang={lang} type={member.workspaceType} value={permissions} delegable={delegablePermissions(state, actor, member.orgId, member.workspaceType, member.personId)} onChange={setPermissions} employer={isEmployer(state, member.orgId)} />
      <div role="status" data-testid="access-summary" className="rounded border border-[#D9E0E3] bg-white p-2">
        <p className={muted}>{L(lang, 'Resulting access once saved', 'Accès obtenu après enregistrement')}</p>
        <AccessSummary lang={lang} permissions={permissions} employer={isEmployer(state, member.orgId)} />
        {member.authorityStatus !== 'active' && <p>{L(lang, 'This membership is suspended: saving does not restore access.', 'Cette adhésion est suspendue : l’enregistrement ne rétablit pas l’accès.')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={`${button} ${focus}`}>{L(lang, 'Save access', 'Enregistrer les accès')}</button>
        <button type="button" className={`${button} ${focus}`} onClick={onClose}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </form>
  );
};

export const MemberDirectory: React.FC<Props> = ({ state, lang, actor, members, onChangeAccess, onSaveAccess }) => {
  const [editing, setEditing] = useState<string | null>(null);
  const closeEditor = (id: string) => {
    setEditing(null);
    // After the editor is gone, return to the control that opened it.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-testid="member-${id}"] [data-edit-access]`)?.focus());
  };
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const nameOf = (m: InstitutionMembership) => state.people[m.personId]?.fullName ?? m.personId;
  const roleOf = (m: InstitutionMembership) => (lang === 'fr' ? m.roleTitleFr : m.roleTitleEn);
  const needle = fold(query.trim());
  const list = useRef<HTMLDivElement>(null);
  /** Where the member whose status is being changed sat in the list. */
  const changing = useRef<{ id: string; index: number } | null>(null);
  // Name and role title only: contact details are never searched.
  const shown = members.filter(
    (m) => (filter === 'all' || m.authorityStatus === filter) && (fold(nameOf(m)).includes(needle) || fold(roleOf(m)).includes(needle))
  );

  // A status change can filter the member out, taking the focused button with it.
  useLayoutEffect(() => {
    const changed = changing.current;
    changing.current = null;
    if (!changed || shown.some((m) => m.id === changed.id)) return;
    const next = shown[changed.index];
    const target = next
      ? list.current?.querySelector<HTMLElement>(`[data-testid="member-${next.id}"] :is([data-status-action], summary)`)
      : list.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    target?.focus();
  }, [members]);

  return (
    <div ref={list} className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 basis-48">
          <span className={muted}>{L(lang, 'Search by name or role', 'Rechercher par nom ou fonction')}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className={`min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-sm ${focus}`} />
        </label>
        <div role="group" aria-label={L(lang, 'Filter by membership status', 'Filtrer par statut d’adhésion')} className="flex flex-wrap gap-1">
          {FILTERS.map(([key, en, fr]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`min-h-[38px] rounded border px-3 text-xs font-medium ${focus} ${filter === key ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]' : 'border-[#D9E0E3] bg-white text-[#52616B]'}`}
            >
              {L(lang, en, fr)}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className={muted}>
        {L(lang, `Showing ${shown.length} of ${members.length} members`, `${shown.length} membre(s) affiché(s) sur ${members.length}`)}
      </p>
      {shown.length === 0 && <p className={muted}>{L(lang, 'No member matches this search and filter.', 'Aucun membre ne correspond à cette recherche et à ce filtre.')}</p>}
      {shown.map((m, index) => {
        const own = m.personId === actor;
        const suspended = m.authorityStatus !== 'active';
        const isAdmin = m.permissions.includes(ORG_ADMIN);
        // These mirror the refusals in hasInstitutionalPermission, so the text matches what is evaluated.
        const accountActive = isPlatformAccountActive(state, m.personId);
        const partnerSuspended = m.workspaceType === 'recruitment' && isPartnerOperationalAccessBlocked(state, m.orgId);
        const blocked = [
          !accountActive && L(lang, 'the platform account is suspended', 'le compte plateforme est suspendu'),
          suspended && (m.authorityStatus === 'revoked' ? L(lang, 'the membership is revoked', 'l’adhésion est révoquée') : L(lang, 'the membership is suspended', 'l’adhésion est suspendue')),
          partnerSuspended && L(lang, 'partner access is suspended for this organisation', 'l’accès partenaire de cette organisation est suspendu'),
        ].filter(Boolean);
        const effective = blocked.length === 0;
        return (
          <div key={m.id} data-testid={`member-${m.id}`} className="space-y-1 border-t border-[#D9E0E3] py-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 space-y-0.5 break-words">
                <p className="flex flex-wrap items-center gap-2">
                  <strong>{nameOf(m)}</strong>
                  <span className={`rounded border px-1.5 ${suspended ? warn : good}`}>{L(lang, ...STATUS[m.authorityStatus])}</span>
                  {!accountActive && <span className={`rounded border px-1.5 ${warn}`}>{L(lang, 'Account suspended', 'Compte suspendu')}</span>}
                </p>
                <p className="text-[#52616B]">
                  {roleOf(m)}
                  {isAdmin && ` · ${L(lang, 'Administrator', 'Administrateur')}`}
                </p>
                <p className="text-[#52616B]">
                  {effective
                    ? `${L(lang, 'Recorded access areas', 'Domaines d’accès enregistrés')}: ${accessSummary(m.permissions, lang)}`
                    : `${L(lang, 'Access blocked while', 'Accès bloqué tant que')} ${blocked.join(L(lang, ' and ', ' et que '))}`}
                </p>
              </div>
              {own ? (
                <span className={muted}>{L(lang, 'You', 'Vous')}</span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {m.authorityStatus !== 'revoked' && (
                    <button type="button" data-edit-access aria-expanded={editing === m.id} className={`${button} ${focus}`} onClick={() => setEditing(editing === m.id ? null : m.id)}>
                      {L(lang, 'Edit access', 'Modifier les accès')}
                      <span className="sr-only"> {L(lang, 'for', 'de')} {nameOf(m)}</span>
                    </button>
                  )}
                  {m.authorityStatus !== 'revoked' && <button
                    type="button"
                    data-status-action
                    className={`${button} ${focus}`}
                    // Focus can move to the next member, so a held Enter must not act again there.
                    onKeyDown={(e) => e.key === 'Enter' && e.repeat && e.preventDefault()}
                    onClick={() => {
                      changing.current = { id: m.id, index };
                      onChangeAccess(m.id, { suspended: !suspended });
                    }}
                  >
                    {suspended ? L(lang, 'Restore access', 'Rétablir l’accès') : L(lang, 'Suspend', 'Suspendre')}
                  </button>}
                  {m.authorityStatus !== 'revoked' && <button type="button" className={`${button} ${focus}`} onClick={() => {
                      setEditing(null);
                      onChangeAccess(m.id, { admin: !isAdmin });
                    }}>
                    {isAdmin ? L(lang, 'Remove administrator', 'Retirer l’administration') : L(lang, 'Make administrator', 'Nommer administrateur')}
                  </button>}
                </div>
              )}
            </div>
            {editing === m.id && !own && <Editor state={state} lang={lang} actor={actor} member={m} onSave={onSaveAccess} onClose={() => closeEditor(m.id)} />}
            <details>
              <summary className={`w-fit cursor-pointer rounded py-1 font-medium text-[#176480] ${focus}`}>
                {L(lang, 'View access details', 'Voir le détail des accès')}
                <span className="sr-only"> {L(lang, 'for', 'de')} {nameOf(m)}</span>
              </summary>
              <div className="mt-1 space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 break-words">
                <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {[
                    [L(lang, 'Role title', 'Fonction'), roleOf(m)],
                    [L(lang, 'Membership status', 'Statut de l’adhésion'), L(lang, ...STATUS[m.authorityStatus])],
                    [L(lang, 'Platform account', 'Compte plateforme'), L(lang, ...STATUS[accountActive ? 'active' : 'suspended'])],
                    [L(lang, 'Access blocked by a status', 'Accès bloqué par un statut'), effective ? L(lang, 'No', 'Non') : `${L(lang, 'Yes: ', 'Oui : ')}${blocked.join(', ')}`],
                  ].map(([term, value]) => (
                    <div key={term}>
                      <dt className={muted}>{term}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div>
                  <p className={muted}>{L(lang, 'Scope note', 'Note de périmètre')}</p>
                  <p>{lang === 'fr' ? m.scopeNoteFr : m.scopeNoteEn}</p>
                </div>
                <div>
                  <p className="font-semibold">
                    {L(lang, 'Permissions recorded on this demo membership', 'Autorisations enregistrées sur cette adhésion de démonstration')}
                    {!effective && L(lang, ' (currently blocked)', ' (actuellement bloquées)')}
                  </p>
                  {m.permissions.length === 0 && <p className={muted}>{L(lang, 'No permissions are stored.', 'Aucune autorisation n’est enregistrée.')}</p>}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(Object.keys(PERMISSION_GROUPS) as PermissionGroup[]).map((group) => {
                      const held = m.permissions.map(permissionDefinition).filter((d) => d?.group === group);
                      if (held.length === 0) return null;
                      return (
                        <div key={group}>
                          <p className={muted}>{L(lang, ...PERMISSION_GROUPS[group])}</p>
                          <ul className="list-disc pl-4">
                            {held.map((d) => (
                              <li key={d!.id}>
                                {L(lang, ...permissionName(d!, isEmployer(state, m.orgId)))}
                                {!d!.types.length && <span className={muted}> — {L(lang, 'recorded only; no action checks it', 'enregistrée seulement ; aucune action ne la vérifie')}</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2"><AccessSummary lang={lang} permissions={m.permissions} employer={isEmployer(state, m.orgId)} /></div>
                </div>
                <p className={muted}>{L(lang, 'A recorded permission does not by itself make an action available: an action may also require an assignment role or other conditions. The role title is a description and grants nothing.', 'Une autorisation enregistrée ne suffit pas à rendre une action disponible : celle-ci peut aussi exiger un rôle dans la mission ou d’autres conditions. La fonction est un libellé descriptif et n’accorde rien.')}</p>
              </div>
            </details>
          </div>
        );
      })}
    </div>
  );
};
