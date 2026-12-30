import { useState } from 'react';
import {
  ALL_OPERATOR_PERMISSIONS,
  OPERATOR_PERMISSION_GROUPS,
  OperatorPermission,
  ROLE_PERMISSIONS,
  StaffId,
  StaffRole,
  canOperate,
  getExtendedOperations,
  getOperatorOperations,
  getOrganisationClassification,
  getOrganisationClassificationLabel,
  hasPartnerRelationship,
  isLastAdministrator,
  isOperatorPersona,
  isPartnerOperationalAccessBlocked,
  isPlatformAccountActive,
  operatorPermissions,
  Passport,
  Person,
} from '../domain';
import {
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  ConfirmCheckbox,
  inputCls,
  L,
  mutedCls,
  Notice,
  panelCls,
  PanelProps,
  StatusBadge,
  tinyCls,
  titleCls,
} from './OperatorShared';

const PAGE_SIZE = 4;

const PASSPORT_LABEL: Record<string, [string, string]> = {
  active: ['Active', 'Actif'],
  inactive: ['Inactive', 'Inactif'],
  unclaimed_draft: ['Unclaimed draft', 'Brouillon non réclamé'],
};

const ROLE_LABEL: Record<StaffRole, [string, string]> = {
  admin: ['Administrator', 'Administrateur'],
  support: ['Support', 'Assistance'],
  commercial: ['Commercial', 'Commercial'],
};

const AREA_LABEL: Record<string, [string, string]> = {
  overview: ['Overview', 'Vue générale'],
  accounts: ['Platform accounts', 'Comptes plateforme'],
  operators: ['Operator directory', 'Annuaire opérateurs'],
  organisations: ['Organisations', 'Organisations'],
  partners: ['Partners', 'Partenaires'],
  onboarding: ['Onboarding', 'Intégration'],
  analytics: ['Analytics', 'Analyses'],
  evaluations: ['Evaluations (metadata)', 'Évaluations (métadonnées)'],
  support: ['Support', 'Assistance'],
  commercial: ['Commercial', 'Commercial'],
  health: ['Health & release', 'Santé et version'],
  audit: ['Audit', 'Audit'],
  configuration: ['Configuration', 'Configuration'],
};

const PERMISSION_LABEL: Record<OperatorPermission, [string, string]> = {
  'overview.view': ['View overview', 'Voir la vue générale'],
  'accounts.view': ['View platform accounts', 'Voir les comptes plateforme'],
  'accounts.suspend': ['Suspend and restore accounts', 'Suspendre et rétablir des comptes'],
  'operators.view': ['View operator directory', 'Voir l’annuaire opérateurs'],
  'operators.manage': ['Manage operator roles and permissions', 'Gérer rôles et autorisations opérateur'],
  'organisations.view': ['View organisations', 'Voir les organisations'],
  'organisations.review': ['Review organisation claims', 'Examiner les demandes d’organisation'],
  'organisations.authority': ['Manage representative authority', 'Gérer l’autorité des représentants'],
  'partners.view': ['View partners', 'Voir les partenaires'],
  'partners.access': ['Manage partner operational access', 'Gérer l’accès opérationnel partenaire'],
  'onboarding.view': ['View onboarding readiness', 'Voir l’état de l’intégration'],
  'onboarding.assist': ['Create assisted onboarding cases', 'Créer des dossiers d’aide à l’intégration'],
  'analytics.view': ['View synthetic analytics', 'Voir les analyses synthétiques'],
  'evaluations.view': ['View evaluation metadata', 'Voir les métadonnées d’évaluation'],
  'evaluations.flag': ['Flag evaluations for review', 'Signaler des évaluations pour revue'],
  'support.view': ['View support cases', 'Voir les dossiers d’assistance'],
  'support.manage': ['Manage support cases', 'Gérer les dossiers d’assistance'],
  'commercial.view': ['View commercial proposals', 'Voir les propositions commerciales'],
  'commercial.propose': ['Edit service proposals', 'Modifier les propositions de service'],
  'commercial.decide': ['Decide commercial requests', 'Décider des demandes commerciales'],
  'health.view': ['View health and release', 'Voir la santé et la version'],
  'health.manage': ['Update incidents and simulate release', 'Mettre à jour les incidents et simuler la version'],
  'audit.view': ['View audit history', 'Voir le journal d’audit'],
  'configuration.view': ['View configuration', 'Voir la configuration'],
  'configuration.manage': ['Change configuration', 'Modifier la configuration'],
};

function passportStatusText(passport: Passport | undefined, lang: Parameters<typeof L>[0]): string {
  if (!passport) return L(lang, 'No passport record', 'Aucun passeport');
  const base = L(lang, ...PASSPORT_LABEL[passport.status]);
  const vis = passport.visibility === 'public' ? L(lang, 'Public', 'Public') : L(lang, 'Private contents hidden', 'Contenu privé masqué');
  return `${base} · ${vis}`;
}

function accountMatchesPassportFilter(passport: Passport | undefined, filter: string): boolean {
  if (filter === 'all') return true;
  if (filter === 'none') return !passport;
  if (!passport) return false;
  if (filter === 'active_public') return passport.status === 'active' && passport.visibility === 'public';
  if (filter === 'active_private') return passport.status === 'active' && passport.visibility === 'private';
  return passport.status === filter;
}

export function OperatorAccountsPanel({ state, lang, actor, execute }: PanelProps) {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('all');
  const [status, setStatus] = useState('all');
  const [passportFilter, setPassportFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>('aline');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const accounts = Object.values(state.people).filter((p) => !isOperatorPersona(p.id));
  const countries = Array.from(new Set(accounts.map((a) => a.country))).sort();
  const passportFor = (id: string) => state.passports.find((p) => p.ownerId === id);
  const q = query.trim().toLowerCase();
  const filtered = accounts
    .filter((p) => {
      if (!q) return true;
      return [p.fullName, p.headlineEn, p.headlineFr, p.city, p.country, p.sectorEn, p.sectorFr, p.roleSummaryEn, p.roleSummaryFr]
        .join(' ')
        .toLowerCase()
        .includes(q);
    })
    .filter((p) => country === 'all' || p.country === country)
    .filter((p) => {
      if (status === 'all') return true;
      const active = isPlatformAccountActive(state, p.id);
      return status === 'active' ? active : !active;
    })
    .filter((p) => accountMatchesPassportFilter(passportFor(p.id), passportFilter))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selected: Person | undefined = accounts.find((p) => p.id === selectedId);
  const suspended = selected ? !isPlatformAccountActive(state, selected.id) : false;
  const selectedPassport = selected ? passportFor(selected.id) : undefined;
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  const orgAssociations = selected
    ? state.organisations.flatMap((org) => {
        const rep = org.representatives.find((r) => r.personId === selected.id);
        return rep ? [{ org, rep }] : [];
      })
    : [];
  const partnerOrg = selected?.partnerOrgId
    ? state.organisations.find((o) => o.id === selected!.partnerOrgId)
    : undefined;
  const relatedCases = selected ? ext.cases.filter((c) => c.personId === selected.id) : [];
  const relatedAudit = selected ? ops.audit.filter((a) => a.target === selected.id).slice(0, 5) : [];
  const canSuspend = canOperate(state, actor, 'accounts.suspend');

  const selectAccount = (id: string) => {
    setSelectedId(id);
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  const applyStatusChange = () => {
    if (!selected) return;
    const ok = execute({ kind: 'account', personId: selected.id, suspended: !suspended, reason });
    if (ok) {
      setConfirmOpen(false);
      setReason('');
      setConfirmed(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <section className={panelCls}>
        <h2 className={titleCls}>{L(lang, 'Platform accounts', 'Comptes plateforme')}</h2>
        <p className={`mt-1 ${mutedCls}`}>
          {L(
            lang,
            'Search and filter platform accounts. Suspension and restoration are separate from operator access and organisation authority.',
            'Recherchez et filtrez les comptes plateforme. La suspension et le rétablissement sont distincts des accès opérateur et de l’autorité des organisations.'
          )}
        </p>
        <div className="mt-3 space-y-2">
          <label className="block text-sm">
            {L(lang, 'Search accounts', 'Rechercher des comptes')}
            <input
              className={`${inputCls} mt-1 block w-full`}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={L(lang, 'Name, role, city, sector…', 'Nom, rôle, ville, secteur…')}
            />
          </label>
          <div className="grid gap-2">
            <label className="block text-xs text-[#52616B]">
              {L(lang, 'Country', 'Pays')}
              <select
                className={`${inputCls} mt-1 block w-full`}
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">{L(lang, 'All countries', 'Tous les pays')}</option>
                {countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs text-[#52616B]">
              {L(lang, 'Account status', 'État du compte')}
              <select
                className={`${inputCls} mt-1 block w-full`}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">{L(lang, 'All statuses', 'Tous les états')}</option>
                <option value="active">{L(lang, 'Active', 'Actif')}</option>
                <option value="suspended">{L(lang, 'Suspended', 'Suspendu')}</option>
              </select>
            </label>
            <label className="block text-xs text-[#52616B]">
              {L(lang, 'Passport state', 'État du passeport')}
              <select
                className={`${inputCls} mt-1 block w-full`}
                value={passportFilter}
                onChange={(e) => {
                  setPassportFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">{L(lang, 'All passport states', 'Tous les états')}</option>
                <option value="active_public">{L(lang, 'Active public', 'Actif public')}</option>
                <option value="active_private">{L(lang, 'Active private', 'Actif privé')}</option>
                <option value="inactive">{L(lang, 'Inactive', 'Inactif')}</option>
                <option value="unclaimed_draft">{L(lang, 'Unclaimed draft', 'Brouillon non réclamé')}</option>
                <option value="none">{L(lang, 'No passport record', 'Aucun passeport')}</option>
              </select>
            </label>
          </div>
        </div>

        <p className={`mt-3 ${tinyCls}`}>
          {L(lang, 'Showing', 'Affichage')} {(safePage - 1) * PAGE_SIZE + (pageItems.length ? 1 : 0)}–{(safePage - 1) * PAGE_SIZE + pageItems.length} / {filtered.length}
        </p>
        <div className="mt-1 divide-y divide-[#D9E0E3] border-y border-[#D9E0E3]">
          {pageItems.map((p) => {
            const active = isPlatformAccountActive(state, p.id);
            const selectedRow = p.id === selectedId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectAccount(p.id)}
                className={`flex w-full flex-wrap items-center justify-between gap-2 px-2 py-3 text-left ${selectedRow ? 'bg-[#EEF6FA]' : 'hover:bg-[#F8F8F8]'}`}
              >
                <span className="min-w-0">
                  <strong className="block text-sm text-[#101820]">{p.fullName}</strong>
                  <span className="block text-xs text-[#52616B]">
                    {p.country} · {p.city} · {L(lang, p.headlineEn, p.headlineFr)}
                  </span>
                </span>
                <span className="flex flex-wrap gap-1">
                  <StatusBadge tone={active ? 'ok' : 'danger'}>{active ? L(lang, 'Active', 'Actif') : L(lang, 'Suspended', 'Suspendu')}</StatusBadge>
                  <StatusBadge tone="neutral">{passportStatusText(passportFor(p.id), lang)}</StatusBadge>
                </span>
              </button>
            );
          })}
          {!pageItems.length && (
            <p className="py-4 text-sm text-[#52616B]">{L(lang, 'No platform accounts match these filters.', 'Aucun compte plateforme ne correspond à ces filtres.')}</p>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" className={btnSecondaryCls} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
            {L(lang, 'Previous', 'Précédent')}
          </button>
          <span className={tinyCls}>{L(lang, 'Page', 'Page')} {safePage} / {totalPages}</span>
          <button type="button" className={btnSecondaryCls} disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
            {L(lang, 'Next', 'Suivant')}
          </button>
        </div>
      </section>

      <section className={panelCls}>
        {!selected && (
          <p className={mutedCls}>{L(lang, 'Select an account to view its detail.', 'Sélectionnez un compte pour afficher son détail.')}</p>
        )}
        {selected && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#176480]">{L(lang, 'Platform account detail', 'Détail du compte plateforme')}</p>
              <h2 className="mt-1 text-xl font-semibold text-[#101820]">{selected.fullName}</h2>
              <p className="text-sm text-[#52616B]">
                {L(lang, selected.headlineEn, selected.headlineFr)} · {selected.city}, {selected.country}
              </p>
              <p className="text-xs text-[#52616B]">
                {L(lang, selected.sectorEn, selected.sectorFr)}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge tone={suspended ? 'danger' : 'ok'}>
                  {suspended ? L(lang, 'Account suspended', 'Compte suspendu') : L(lang, 'Account active', 'Compte actif')}
                </StatusBadge>
                <StatusBadge tone={selectedPassport?.status === 'active' ? 'ok' : 'neutral'}>
                  {passportStatusText(selectedPassport, lang)}
                </StatusBadge>
              </div>
              <p className={`mt-2 ${tinyCls}`}>
                {L(
                  lang,
                  'Private email, phone, passport contents and confidential evidence are intentionally hidden from operator views.',
                  'L’e-mail privé, le téléphone, le contenu du passeport et les preuves confidentielles sont volontairement masqués des vues opérateur.'
                )}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[#101820]">{L(lang, 'Workspace associations', 'Associations d’espace')}</h3>
              {!orgAssociations.length && !partnerOrg && (
                <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No organisation or partner workspace association.', 'Aucune association à un espace organisation ou partenaire.')}</p>
              )}
              <div className="mt-2 space-y-2">
                {orgAssociations.map(({ org, rep }) => (
                  <div key={org.id} className="rounded border border-[#D9E0E3] p-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{org.name}</strong>
                      <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
                        {rep.authorityStatus === 'active'
                          ? L(lang, 'Authority active', 'Autorité active')
                          : rep.authorityStatus === 'suspended'
                            ? L(lang, 'Authority suspended', 'Autorité suspendue')
                            : L(lang, 'Authority revoked', 'Autorité révoquée')}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-[#52616B]">{rep.roleTitle} · {rep.scopeNote}</p>
                    <p className="mt-1 text-xs text-[#52616B]">
                      {L(lang, 'Scope', 'Portée')}: {rep.canVerifyRecords ? L(lang, 'verify records', 'vérifier') : '—'} · {rep.canIssueOffers ? L(lang, 'issue offers', 'émettre des offres') : '—'}
                    </p>
                  </div>
                ))}
                {partnerOrg && hasPartnerRelationship(partnerOrg) && (
                  <div className="rounded border border-[#D9E0E3] p-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{partnerOrg.name}</strong>
                      <StatusBadge tone={isPartnerOperationalAccessBlocked(state, partnerOrg.id) ? 'danger' : 'ok'}>
                        {isPartnerOperationalAccessBlocked(state, partnerOrg.id)
                          ? L(lang, 'Operational access suspended', 'Accès opérationnel suspendu')
                          : L(lang, 'Operational access active', 'Accès opérationnel actif')}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-[#52616B]">
                      {getOrganisationClassificationLabel(getOrganisationClassification(partnerOrg), lang)} · {L(lang, 'Partner relationship', 'Relation partenaire')}
                    </p>
                  </div>
                )}
                {partnerOrg && !hasPartnerRelationship(partnerOrg) && (
                  <div className="rounded border border-[#D9E0E3] p-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{partnerOrg.name}</strong>
                      <StatusBadge tone="neutral">
                        {getOrganisationClassificationLabel(getOrganisationClassification(partnerOrg), lang)}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-[#52616B]">{L(lang, 'No partner relationship', 'Aucune relation partenaire')}</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-[#101820]">{L(lang, 'Related support cases', 'Dossiers d’assistance liés')}</h3>
              {!relatedCases.length && (
                <p className={`mt-1 ${mutedCls}`}>{L(lang, 'No related support cases.', 'Aucun dossier d’assistance lié.')}</p>
              )}
              <ul className="mt-1 space-y-1 text-sm">
                {relatedCases.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9E0E3] py-2">
                    <span>{c.id} · {L(lang, c.titleEn, c.titleFr)}</span>
                    <StatusBadge tone={c.status === 'resolved' ? 'ok' : c.status === 'escalated' ? 'danger' : 'warn'}>{c.status}</StatusBadge>
                  </li>
                ))}
              </ul>
            </div>

            {!!relatedAudit.length && (
              <div>
                <h3 className="font-semibold text-[#101820]">{L(lang, 'Recent account audit', 'Audit récent du compte')}</h3>
                <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
                  {relatedAudit.map((a) => (
                    <li key={a.id} className="border-t border-[#D9E0E3] py-1.5">
                      <strong className="text-[#101820]">{a.action}</strong> · {a.date} {a.time} · {a.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-t border-[#D9E0E3] pt-3">
              <h3 className="font-semibold text-[#101820]">{L(lang, 'Account access action', 'Action d’accès au compte')}</h3>
              {!canSuspend && (
                <div className="mt-2">
                  <Notice tone="neutral">
                    {L(lang, 'Your operator permissions allow read-only account access. Suspension and restoration require the account action permission.', 'Vos autorisations offrent un accès en lecture seule aux comptes. La suspension et le rétablissement exigent l’autorisation d’action.')}
                  </Notice>
                </div>
              )}
              {canSuspend && !confirmOpen && (
                <>
                  <p className={`mt-1 ${mutedCls}`}>
                    {suspended
                      ? L(lang, 'Restoration returns public discovery, share links and workspace access in this demo. It does not alter verification evidence.', 'Le rétablissement rend la découverte publique, les liens de partage et les accès aux espaces dans cette démo. Les preuves de vérification ne changent pas.')
                      : L(lang, 'Suspension removes public discovery, share links and workspace access in this demo. It preserves records and does not alter verification evidence.', 'La suspension retire la découverte publique, les liens de partage et les accès aux espaces dans cette démo. Elle conserve les données et ne modifie pas les preuves.')}
                  </p>
                  <button
                    type="button"
                    className={`${suspended ? btnCls : btnDangerCls} mt-2`}
                    onClick={() => setConfirmOpen(true)}
                  >
                    {suspended ? L(lang, 'Restore account access…', 'Rétablir l’accès au compte…') : L(lang, 'Suspend account access…', 'Suspendre l’accès au compte…')}
                  </button>
                </>
              )}
              {canSuspend && confirmOpen && (
                <div className="mt-2 space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
                  <p className="text-sm font-medium text-[#8A4B00]">
                    {suspended
                      ? L(lang, `Confirm restoration of ${selected.fullName}.`, `Confirmer le rétablissement de ${selected.fullName}.`)
                      : L(lang, `Confirm suspension of ${selected.fullName}.`, `Confirmer la suspension de ${selected.fullName}.`)}
                  </p>
                  <p className={tinyCls}>
                    {suspended
                      ? L(lang, 'Effect: discovery, share links and workspace access become active again in this demo.', 'Effet : découverte, liens de partage et accès aux espaces redeviennent actifs dans cette démo.')
                      : L(lang, 'Effect: discovery, share links and workspace access stop for this account in this demo.', 'Effet : découverte, liens de partage et accès aux espaces s’arrêtent pour ce compte dans cette démo.')}
                  </p>
                  <label className="block text-sm">
                    {L(lang, 'Reason (required, recorded in audit)', 'Motif (requis, enregistré dans l’audit)')}
                    <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
                  </label>
                  <ConfirmCheckbox
                    checked={confirmed}
                    onChange={setConfirmed}
                    label={L(lang, 'I confirm this account access change.', 'Je confirme cette modification d’accès au compte.')}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={suspended ? btnCls : btnDangerCls}
                      disabled={!reason.trim() || !confirmed}
                      onClick={applyStatusChange}
                    >
                      {suspended ? L(lang, 'Confirm restoration', 'Confirmer le rétablissement') : L(lang, 'Confirm suspension', 'Confirmer la suspension')}
                    </button>
                    <button
                      type="button"
                      className={btnSecondaryCls}
                      onClick={() => {
                        setConfirmOpen(false);
                        setReason('');
                        setConfirmed(false);
                      }}
                    >
                      {L(lang, 'Cancel', 'Annuler')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function OperatorDetail({
  selected,
  state,
  lang,
  actor,
  execute,
}: PanelProps & { selected: ReturnType<typeof getExtendedOperations>['staff'][number] }) {
  const canManage = canOperate(state, actor, 'operators.manage');
  const isSelf = selected.id === actor;
  const editable = canManage && !isSelf;
  const lastAdmin = isLastAdministrator(state, selected.id);
  const [roleDraft, setRoleDraft] = useState<StaffRole>(selected.role);
  const [enabledDraft, setEnabledDraft] = useState(selected.enabled);
  const [permsDraft, setPermsDraft] = useState<OperatorPermission[]>([...selected.permissions]);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const changed =
    roleDraft !== selected.role ||
    enabledDraft !== selected.enabled ||
    permsDraft.length !== selected.permissions.length ||
    selected.permissions.some((p) => !permsDraft.includes(p));
  const ops = getOperatorOperations(state);
  const history = ops.audit.filter((a) => a.target === selected.id).slice(0, 6);

  const togglePermission = (permission: OperatorPermission) => {
    setPermsDraft((prev) =>
      prev.includes(permission) ? prev.filter((p) => p !== permission) : [...prev, permission]
    );
  };

  const save = () => {
    const ordered = ALL_OPERATOR_PERMISSIONS.filter((p) => permsDraft.includes(p));
    const ok = execute({
      kind: 'staff',
      id: selected.id,
      role: roleDraft,
      enabled: enabledDraft,
      permissions: ordered,
      reason,
    });
    if (ok) {
      setReason('');
      setConfirmed(false);
    }
  };

  return (
    <section className={panelCls}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#176480]">{L(lang, 'Operator account detail', 'Détail du compte opérateur')}</p>
          <h2 className="mt-1 text-xl font-semibold text-[#101820]">{state.people[selected.id]?.fullName ?? selected.id}</h2>
          <p className="text-sm text-[#52616B]">
            {L(lang, state.people[selected.id]?.headlineEn ?? '', state.people[selected.id]?.headlineFr ?? '')} · {selected.id}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge tone={selected.enabled ? 'ok' : 'danger'}>
            {selected.enabled ? L(lang, 'Enabled', 'Actif') : L(lang, 'Disabled', 'Désactivé')}
          </StatusBadge>
          <StatusBadge tone="neutral">{L(lang, ...ROLE_LABEL[selected.role])}</StatusBadge>
          {ROLE_PERMISSIONS[selected.role].length === selected.permissions.length &&
          ROLE_PERMISSIONS[selected.role].every((p) => selected.permissions.includes(p)) ? (
            <StatusBadge tone="neutral">{L(lang, 'Role template', 'Modèle de rôle')}</StatusBadge>
          ) : (
            <StatusBadge tone="warn">{L(lang, 'Delegated permissions', 'Autorisations déléguées')}</StatusBadge>
          )}
        </div>
      </div>

      <p className={`mt-2 ${tinyCls}`}>
        {L(
          lang,
          'Operator roles and permissions are separate from platform accounts. Operator accounts cannot use Personal, Organisation or Partner workspaces. Permission changes require a reason and are recorded in audit.',
          'Les rôles et autorisations opérateur sont distincts des comptes plateforme. Les comptes opérateur ne peuvent pas utiliser les espaces personnel, organisation ou partenaire. Chaque changement exige un motif et est enregistré dans l’audit.'
        )}
      </p>
      {selected.updatedAt && (
        <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Last updated', 'Dernière mise à jour')}: {selected.updatedAt}</p>
      )}

      {isSelf && (
        <div className="mt-3">
          <Notice tone="warn">
            {L(lang, 'Self-escalation protection: you cannot change your own role, status or permissions. Another authorised administrator must make this change.', 'Protection contre l’auto-élévation : vous ne pouvez pas modifier votre propre rôle, statut ou autorisations. Un autre administrateur autorisé doit effectuer ce changement.')}
          </Notice>
        </div>
      )}
      {lastAdmin && (
        <div className="mt-3">
          <Notice tone="warn">
            {L(lang, 'Last administrator protection: this is the only enabled operator with permission-management access. It cannot be disabled or have that permission removed.', 'Protection du dernier administrateur : c’est le seul opérateur actif autorisé à gérer les autorisations. Il ne peut être désactivé ni privé de cette autorisation.')}
          </Notice>
        </div>
      )}
      {!canManage && !isSelf && (
        <div className="mt-3">
          <Notice tone="neutral">
            {L(lang, 'Read-only operator directory. Changing roles or permissions requires the permission-management action.', 'Annuaire opérateur en lecture seule. Modifier les rôles ou autorisations exige l’autorisation de gestion.')}
          </Notice>
        </div>
      )}

      <div className="mt-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block text-sm">
            {L(lang, 'Role template', 'Modèle de rôle')}
            <select
              className={`${inputCls} mt-1 block w-full`}
              value={roleDraft}
              disabled={!editable}
              onChange={(e) => {
                const nextRole = e.target.value as StaffRole;
                setRoleDraft(nextRole);
                setPermsDraft([...ROLE_PERMISSIONS[nextRole]]);
              }}
            >
              <option value="admin">{L(lang, 'Administrator', 'Administrateur')}</option>
              <option value="support">{L(lang, 'Support', 'Assistance')}</option>
              <option value="commercial">{L(lang, 'Commercial', 'Commercial')}</option>
            </select>
          </label>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={enabledDraft}
                disabled={!editable}
                onChange={(e) => setEnabledDraft(e.target.checked)}
              />
              {L(lang, 'Operator account enabled', 'Compte opérateur actif')}
            </label>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-[#101820]">{L(lang, 'Delegated console permissions', 'Autorisations déléguées de console')}</p>
          <p className={`${tinyCls}`}>
            {L(lang, 'Read permissions allow viewing a function. Action permissions allow changes and are audited.', 'Les autorisations de lecture permettent de consulter une fonction. Les autorisations d’action permettent des modifications auditées.')}
          </p>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {OPERATOR_PERMISSION_GROUPS.map((group) => (
              <fieldset key={group.area} className="rounded border border-[#D9E0E3] p-2.5">
                <legend className="px-1 text-xs font-semibold text-[#101820]">{L(lang, ...AREA_LABEL[group.area])}</legend>
                <div className="space-y-1.5">
                  {group.read.map((permission) => (
                    <label key={permission} className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4"
                        checked={permsDraft.includes(permission)}
                        disabled={!editable}
                        onChange={() => togglePermission(permission)}
                      />
                      <span>
                        <span className="font-medium text-[#176480]">{L(lang, 'Read', 'Lecture')}</span> · {L(lang, ...PERMISSION_LABEL[permission])}
                      </span>
                    </label>
                  ))}
                  {group.action.map((permission) => (
                    <label key={permission} className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4"
                        checked={permsDraft.includes(permission)}
                        disabled={!editable}
                        onChange={() => togglePermission(permission)}
                      />
                      <span>
                        <span className="font-medium text-[#8A4B00]">{L(lang, 'Action', 'Action')}</span> · {L(lang, ...PERMISSION_LABEL[permission])}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        {editable && (
          <div className="space-y-2 rounded border border-[#D9E0E3] p-3">
            <label className="block text-sm">
              {L(lang, 'Permission change reason (required)', 'Motif du changement d’autorisation (requis)')}
              <input className={`${inputCls} mt-1 block w-full`} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <ConfirmCheckbox
              checked={confirmed}
              onChange={setConfirmed}
              label={L(lang, 'I confirm this operator access change.', 'Je confirme cette modification d’accès opérateur.')}
            />
            <button type="button" className={btnCls} disabled={!reason.trim() || !confirmed || !changed} onClick={save}>
              {L(lang, 'Save operator permissions', 'Enregistrer les autorisations')}
            </button>
            {!changed && <p className={tinyCls}>{L(lang, 'No permission change is pending.', 'Aucun changement d’autorisation en attente.')}</p>}
          </div>
        )}

        {!!history.length && (
          <div>
            <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Recent operator audit', 'Audit opérateur récent')}</h3>
            <ul className="mt-1 space-y-1 text-xs text-[#52616B]">
              {history.map((a) => (
                <li key={a.id} className="border-t border-[#D9E0E3] py-1.5">
                  <strong className="text-[#101820]">{a.action}</strong> · {a.date} {a.time} · {a.reason}
                  {a.detail && <span className="block">{a.detail}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function OperatorOperatorsPanel(props: PanelProps) {
  const { state, lang, actor } = props;
  const ext = getExtendedOperations(state);
  const staff = [...ext.staff].sort((a, b) => a.id.localeCompare(b.id));
  const [selectedId, setSelectedId] = useState<StaffId>(() => {
    return staff.find((s) => s.id !== actor)?.id ?? 'operator';
  });
  const selected = staff.find((s) => s.id === selectedId) ?? staff[0];
  const actorPerms = operatorPermissions(state, actor).length;

  return (
    <div className="space-y-4">
      <Notice tone="neutral">
        {L(
          lang,
          'Operator directory and account detail. You currently hold {n} delegated permissions. Operator access is separate from platform accounts and organisation representative authority.',
          'Annuaire et détail des comptes opérateurs. Vous détenez actuellement {n} autorisations déléguées. L’accès opérateur est distinct des comptes plateforme et de l’autorité des représentants d’organisation.'
        ).replace('{n}', String(actorPerms))}
      </Notice>
      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Operator directory', 'Annuaire opérateurs')}</h2>
          <p className={`mt-1 ${tinyCls}`}>{L(lang, 'Select an operator to inspect role, status and delegated permissions.', 'Sélectionnez un opérateur pour consulter son rôle, son statut et ses autorisations déléguées.')}</p>
          <div className="mt-2 space-y-1.5">
            {staff.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full rounded border p-2.5 text-left ${selected?.id === s.id ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'}`}
              >
                <span className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="text-sm text-[#101820]">{state.people[s.id]?.fullName ?? s.id}</strong>
                  <StatusBadge tone={s.enabled ? 'ok' : 'danger'}>{s.enabled ? L(lang, 'Enabled', 'Actif') : L(lang, 'Disabled', 'Désactivé')}</StatusBadge>
                </span>
                <span className="mt-1 block text-xs text-[#52616B]">
                  {L(lang, ...ROLE_LABEL[s.role])} · {s.permissions.length} {L(lang, 'permissions', 'autorisations')}
                </span>
              </button>
            ))}
          </div>
        </section>
        {selected && (
          <OperatorDetail
            key={`${selected.id}-${selected.role}-${selected.enabled}-${selected.permissions.join('|')}-${selected.updatedAt ?? ''}`}
            {...props}
            selected={selected}
          />
        )}
      </div>
    </div>
  );
}
