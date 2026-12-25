/**
 * The members list on the Organization page: search, status filter and a read-only
 * reading of each membership. It decides no access; the domain operations do.
 */
import React, { useState } from 'react';
import {
  accessSummary,
  isPartnerAccessSuspended,
  isPlatformAccountActive,
  ORG_ADMIN,
  type DemoState,
  type InstitutionalPermission,
  type InstitutionMembership,
  type Language,
  type PersonaId,
} from '../domain';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);
const button = 'min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480]';
const muted = 'text-xs text-[#52616B]';
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176480]';
const good = 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]';
const warn = 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]';

type Group = 'organisation' | 'evaluation' | 'assessment' | 'decision' | 'records';

const GROUPS: Record<Group, [string, string]> = {
  organisation: ['Organisation', 'Organisation'],
  evaluation: ['Evaluation setup', 'Préparation des évaluations'],
  assessment: ['Candidates and assessment', 'Candidats et évaluation'],
  decision: ['Decisions and reports', 'Décisions et rapports'],
  records: ['Records', 'Dossiers'],
};

/** Display labels only. Grouping has no effect on what a permission allows. */
const PERMISSIONS: Record<InstitutionalPermission, [Group, string, string]> = {
  'manage.representatives': ['organisation', 'Manage members and organisation', 'Gérer les membres et l’organisation'],
  'partnerships.manage': ['organisation', 'Manage partnerships', 'Gérer les partenariats'],
  'assignments.manage': ['evaluation', 'Manage assignments', 'Gérer les missions'],
  'tor.manage': ['evaluation', 'Manage terms of reference', 'Gérer les termes de référence'],
  'rubric.edit': ['evaluation', 'Edit rubrics', 'Modifier les grilles d’évaluation'],
  'rubric.approve': ['evaluation', 'Approve rubrics', 'Approuver les grilles d’évaluation'],
  'panel.manage': ['evaluation', 'Manage evaluation panels', 'Gérer les panels d’évaluation'],
  'discovery.search': ['assessment', 'Search for candidates', 'Rechercher des candidats'],
  'shortlist.manage': ['assessment', 'Manage shortlists', 'Gérer les présélections'],
  'evidence.review': ['assessment', 'Review evidence', 'Examiner les justificatifs'],
  'assessment.record': ['assessment', 'Record assessments', 'Consigner des évaluations'],
  'clarification.request': ['assessment', 'Request clarifications', 'Demander des clarifications'],
  'clarification.manage': ['assessment', 'Manage clarifications', 'Gérer les clarifications'],
  'readiness.view': ['assessment', 'View readiness', 'Consulter l’état de préparation'],
  'bid.prepare': ['assessment', 'Prepare bids', 'Préparer des offres'],
  'share.client': ['assessment', 'Share with clients', 'Partager avec les clients'],
  'decision.record': ['decision', 'Record decisions', 'Consigner des décisions'],
  'report.create': ['decision', 'Create reports', 'Créer des rapports'],
  'report.approve': ['decision', 'Approve reports', 'Approuver des rapports'],
  'report.export': ['decision', 'Export reports', 'Exporter des rapports'],
  'reports.view': ['decision', 'View reports', 'Consulter les rapports'],
  'reassess.manage': ['decision', 'Manage reassessments', 'Gérer les réévaluations'],
  'verify.records': ['records', 'Verify records', 'Vérifier des dossiers'],
  'issue.records': ['records', 'Issue records', 'Délivrer des titres et attestations'],
  'academic.review': ['records', 'Review academic records', 'Examiner les dossiers académiques'],
  'academic.issue': ['records', 'Issue academic records', 'Délivrer des titres académiques'],
};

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
}

export const MemberDirectory: React.FC<Props> = ({ state, lang, actor, members, onChangeAccess }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const nameOf = (m: InstitutionMembership) => state.people[m.personId]?.fullName ?? m.personId;
  const roleOf = (m: InstitutionMembership) => (lang === 'fr' ? m.roleTitleFr : m.roleTitleEn);
  const needle = fold(query.trim());
  // Name and role title only: contact details are never searched.
  const shown = members.filter(
    (m) => (filter === 'all' || m.authorityStatus === filter) && (fold(nameOf(m)).includes(needle) || fold(roleOf(m)).includes(needle))
  );

  return (
    <div className="space-y-2">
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
      {shown.map((m) => {
        const own = m.personId === actor;
        const suspended = m.authorityStatus !== 'active';
        const isAdmin = m.permissions.includes(ORG_ADMIN);
        // These mirror the refusals in hasInstitutionalPermission, so the text matches what is evaluated.
        const accountActive = isPlatformAccountActive(state, m.personId);
        const partnerSuspended = m.workspaceType === 'recruitment' && isPartnerAccessSuspended(state, m.orgId);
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
                  {L(lang, 'Access', 'Accès')}: {effective ? accessSummary(m.permissions, lang) : `${L(lang, 'None while', 'Aucun tant que')} ${blocked.join(L(lang, ' and ', ' et que '))}`}
                </p>
              </div>
              {own ? (
                <span className={muted}>{L(lang, 'You', 'Vous')}</span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${button} ${focus}`} onClick={() => onChangeAccess(m.id, { suspended: !suspended })}>
                    {suspended ? L(lang, 'Restore access', 'Rétablir l’accès') : L(lang, 'Suspend', 'Suspendre')}
                  </button>
                  <button type="button" className={`${button} ${focus}`} onClick={() => onChangeAccess(m.id, { admin: !isAdmin })}>
                    {isAdmin ? L(lang, 'Remove administrator', 'Retirer l’administration') : L(lang, 'Make administrator', 'Nommer administrateur')}
                  </button>
                </div>
              )}
            </div>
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
                    [L(lang, 'Permissions in effect', 'Autorisations en vigueur'), effective ? L(lang, 'Yes', 'Oui') : `${L(lang, 'No: ', 'Non : ')}${blocked.join(', ')}`],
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
                    {effective ? L(lang, 'Permissions', 'Autorisations') : L(lang, 'Stored permissions (not in effect)', 'Autorisations enregistrées (sans effet actuellement)')}
                  </p>
                  {m.permissions.length === 0 && <p className={muted}>{L(lang, 'No permissions are stored.', 'Aucune autorisation n’est enregistrée.')}</p>}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(Object.keys(GROUPS) as Group[]).map((group) => {
                      const held = m.permissions.filter((p) => PERMISSIONS[p]?.[0] === group);
                      if (held.length === 0) return null;
                      return (
                        <div key={group}>
                          <p className={muted}>{L(lang, ...GROUPS[group])}</p>
                          <ul className="list-disc pl-4">
                            {held.map((p) => (
                              <li key={p}>{L(lang, PERMISSIONS[p][1], PERMISSIONS[p][2])}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <p className={muted}>{L(lang, 'The role title is a description. Access comes from the permissions listed here, not from the title.', 'La fonction est un libellé descriptif. L’accès découle des autorisations listées ici, et non de la fonction.')}</p>
              </div>
            </details>
          </div>
        );
      })}
    </div>
  );
};
