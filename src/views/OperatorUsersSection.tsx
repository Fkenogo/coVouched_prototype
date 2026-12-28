import { useState } from 'react';
import { canOperate } from '../domain';
import {
  WORKSPACE_CAPABILITY_LABELS,
  buildDirectoryRows,
  buildIndividual360,
  buildOrganisation360,
} from '../domain/operatorShell';
import type { WorkspaceCapability } from '../domain/operatorShell';
import { OperatorAccountsPanel } from './OperatorAccessPanels';
import { OperatorOrganisationsPanel, OperatorPartnersPanel } from './OperatorNetworkPanels';
import {
  btnSecondaryCls,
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

type UsersSubTab =
  | 'directory'
  | 'individual_360'
  | 'organisation_360'
  | 'accounts'
  | 'organisations'
  | 'partners';

export function OperatorUsersSection(props: PanelProps) {
  const { state, lang, actor } = props;
  const canAccounts = canOperate(state, actor, 'accounts.view');
  const canOrgs = canOperate(state, actor, 'organisations.view');
  const canPartners = canOperate(state, actor, 'partners.view');
  const canSupport = canOperate(state, actor, 'support.view');
  const canAudit = canOperate(state, actor, 'audit.view');
  const canCommercial = canOperate(state, actor, 'commercial.view');

  const tabs: { id: UsersSubTab; en: string; fr: string; allowed: boolean }[] = ([
    { id: 'directory', en: 'Directory', fr: 'Annuaire', allowed: canAccounts || canOrgs || canPartners },
    { id: 'individual_360', en: 'Individual 360', fr: 'Individu 360', allowed: canAccounts },
    { id: 'organisation_360', en: 'Organisation 360', fr: 'Organisation 360', allowed: canOrgs || canPartners },
    { id: 'accounts', en: 'Accounts (manage)', fr: 'Comptes (gestion)', allowed: canAccounts },
    { id: 'organisations', en: 'Organisations (manage)', fr: 'Organisations (gestion)', allowed: canOrgs },
    { id: 'partners', en: 'Partners (manage)', fr: 'Partenaires (gestion)', allowed: canPartners },
  ] as const).filter((t) => t.allowed);

  const [subTab, setSubTab] = useState<UsersSubTab>(tabs[0]?.id ?? 'directory');
  const activeTab: UsersSubTab = tabs.some((t) => t.id === subTab) ? subTab : tabs[0]?.id ?? 'directory';

  const [kindFilter, setKindFilter] = useState<'all' | 'individual' | 'organisation'>('all');
  const [capFilter, setCapFilter] = useState<'all' | WorkspaceCapability>('all');
  const [query, setQuery] = useState('');

  const directoryRows = buildDirectoryRows(state).filter((row) => {
    if (row.kind === 'individual') return canAccounts;
    return row.isPartnerWorkspace ? canPartners : canOrgs;
  });
  const filteredRows = directoryRows.filter((row) => {
    if (kindFilter !== 'all' && row.kind !== kindFilter) return false;
    if (capFilter !== 'all') {
      if (row.kind !== 'organisation') return false;
      if (!row.capabilities.includes(capFilter)) return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!row.name.toLowerCase().includes(q) && !row.country.toLowerCase().includes(q) && !row.id.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const individuals = directoryRows.filter((r) => r.kind === 'individual');
  const organisations = directoryRows.filter((r) => r.kind === 'organisation');
  const [selectedPersonId, setSelectedPersonId] = useState<string>(individuals[0]?.id ?? 'aline');
  const [selectedOrgId, setSelectedOrgId] = useState<string>(organisations[0]?.id ?? '');

  const ind360 = buildIndividual360(state, selectedPersonId, lang);
  const org360 = buildOrganisation360(state, selectedOrgId || organisations[0]?.id || '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Users sections', 'Sous-sections utilisateurs')}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] rounded border px-3 py-1.5 text-xs font-medium ${
              activeTab === t.id
                ? 'border-[#176480] bg-[#176480] text-white'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            {L(lang, t.en, t.fr)}
          </button>
        ))}
      </div>

      {activeTab === 'directory' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Consolidated user directory', 'Annuaire consolidé des utilisateurs')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Unified synthetic directory for individuals and organisations. An organisation appears once even when it participates in multiple workspace capabilities.',
              'Annuaire synthétique unifié des individus et organisations. Une organisation n’apparaît qu’une seule fois même lorsqu’elle utilise plusieurs capacités d’espace.'
            )}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <input
              className={`${inputCls} min-w-[200px] flex-1`}
              placeholder={L(lang, 'Search name, country or ID…', 'Rechercher nom, pays ou ID…')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label={L(lang, 'Entity type', 'Type d’entité')}
              className={inputCls}
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as 'all' | 'individual' | 'organisation')}
            >
              <option value="all">{L(lang, 'All types', 'Tous les types')}</option>
              <option value="individual">{L(lang, 'Individuals', 'Individus')}</option>
              <option value="organisation">{L(lang, 'Organisations', 'Organisations')}</option>
            </select>
            <select
              aria-label={L(lang, 'Workspace capability', 'Capacité d’espace')}
              className={inputCls}
              value={capFilter}
              onChange={(e) => setCapFilter(e.target.value as 'all' | WorkspaceCapability)}
            >
              <option value="all">{L(lang, 'All capabilities', 'Toutes les capacités')}</option>
              {(Object.keys(WORKSPACE_CAPABILITY_LABELS) as WorkspaceCapability[]).map((cap) => (
                <option key={cap} value={cap}>
                  {L(lang, WORKSPACE_CAPABILITY_LABELS[cap].en, WORKSPACE_CAPABILITY_LABELS[cap].fr)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#D9E0E3] text-xs uppercase text-[#52616B]">
                  <th className="py-2 pr-3">{L(lang, 'Name', 'Nom')}</th>
                  <th className="py-2 pr-3">{L(lang, 'Type', 'Type')}</th>
                  <th className="py-2 pr-3">{L(lang, 'Country', 'Pays')}</th>
                  <th className="py-2 pr-3">{L(lang, 'Capabilities / Passport', 'Capacités / Passeport')}</th>
                  <th className="py-2 pr-3">{L(lang, 'Status', 'Statut')}</th>
                  <th className="py-2">{L(lang, 'View', 'Voir')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F4]">
                {filteredRows.map((row) => (
                  <tr key={`${row.kind}-${row.id}`}>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{row.name}</td>
                    <td className="py-2.5 pr-3 text-[#52616B]">
                      {row.kind === 'individual' ? L(lang, 'Individual', 'Individu') : L(lang, 'Organisation', 'Organisation')}
                    </td>
                    <td className="py-2.5 pr-3 text-[#52616B]">{row.country}</td>
                    <td className="py-2.5 pr-3">
                      {row.kind === 'organisation' ? (
                        <div className="flex flex-wrap gap-1">
                          {row.capabilities.map((cap) => (
                            <StatusBadge key={cap} tone="neutral">
                              {L(lang, WORKSPACE_CAPABILITY_LABELS[cap].en, WORKSPACE_CAPABILITY_LABELS[cap].fr)}
                            </StatusBadge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[#52616B]">
                          {row.passportStatus} · {row.passportVisibility === 'private' ? L(lang, 'Private hidden', 'Privé masqué') : row.passportVisibility ?? '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge tone={row.status === 'active' || row.status === 'approved' ? 'ok' : row.status === 'suspended' || row.status === 'declined' ? 'danger' : 'warn'}>
                        {row.status}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5">
                      {((row.kind === 'individual' && canAccounts) ||
                        (row.kind === 'organisation' && (row.isPartnerWorkspace ? canPartners : canOrgs))) && (
                        <button
                          type="button"
                          className={btnSecondaryCls}
                          onClick={() => {
                            if (row.kind === 'individual' && canAccounts) {
                              setSelectedPersonId(row.id);
                              setSubTab('individual_360');
                            } else if (row.kind === 'organisation') {
                              setSelectedOrgId(row.id);
                              setSubTab('organisation_360');
                            }
                          }}
                        >
                          {row.kind === 'individual' ? L(lang, '360', '360') : L(lang, 'Org 360', 'Org 360')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!filteredRows.length && (
            <p className={`mt-3 ${mutedCls}`}>{L(lang, 'No matching synthetic entries.', 'Aucune entrée synthétique correspondante.')}</p>
          )}
          <p className={`mt-3 ${tinyCls}`}>
            {L(
              lang,
              `Showing ${filteredRows.length} of ${directoryRows.length} synthetic records. Private Work Passport contents and contact details are excluded.`,
              `Affichage de ${filteredRows.length} sur ${directoryRows.length} entrées synthétiques. Le contenu privé des passeports et coordonnées est exclu.`
            )}
          </p>
        </section>
      )}

      {activeTab === 'individual_360' && (
        <section className={panelCls}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={titleCls}>{L(lang, 'Individual 360 (read-only metadata)', 'Individu 360 (métadonnées en lecture seule)')}</h2>
              <p className={`mt-1 ${mutedCls}`}>
                {L(
                  lang,
                  'Anticipates account oversight without exposing private Work Passport contents, impersonation or production interventions.',
                  'Anticipe la supervision de compte sans exposer le contenu privé du passeport, ni usurpation ni intervention de production.'
                )}
              </p>
            </div>
            <label className="text-xs font-medium text-[#52616B]">
              {L(lang, 'Select individual', 'Choisir un individu')}
              <select
                className={`${inputCls} mt-1 block`}
                value={selectedPersonId}
                onChange={(e) => setSelectedPersonId(e.target.value)}
              >
                {individuals.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3">
            <Notice tone="warn">
              {L(
                lang,
                'Privacy boundary: Operators cannot read private record descriptions, private contact details or impersonate this individual.',
                'Frontière de confidentialité : les opérateurs ne peuvent pas lire les descriptions privées, coordonnées privées ni usurper l’identité.'
              )}
            </Notice>
          </div>

          {ind360 && (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Account information', 'Informations du compte')}</h3>
                <dl className="mt-2 space-y-1 text-sm text-[#52616B]">
                  <div><strong className="text-[#101820]">{L(lang, 'Name', 'Nom')}:</strong> {ind360.fullName}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Country', 'Pays')}:</strong> {ind360.country}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Headline', 'Titre')}:</strong> {ind360.headline}</div>
                  <div>
                    <strong className="text-[#101820]">{L(lang, 'Account access', 'Accès compte')}:</strong>{' '}
                    <StatusBadge tone={ind360.accountActive ? 'ok' : 'danger'}>
                      {ind360.accountActive ? L(lang, 'Active', 'Actif') : L(lang, 'Suspended', 'Suspendu')}
                    </StatusBadge>
                  </div>
                </dl>
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Work Passport & verification summary', 'Passeport professionnel et vérifications')}</h3>
                <dl className="mt-2 space-y-1 text-sm text-[#52616B]">
                  <div><strong className="text-[#101820]">{L(lang, 'Passport status', 'Statut du passeport')}:</strong> {ind360.passportStatus}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Visibility', 'Visibilité')}:</strong> {ind360.passportVisibility}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Work records (count)', 'Expériences (nombre)')}:</strong> {ind360.workRecordCount}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Confirmed records (count)', 'Expériences confirmées')}:</strong> {ind360.confirmedRecordCount}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Credentials (count)', 'Qualifications (nombre)')}:</strong> {ind360.credentialCount}</div>
                </dl>
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Support & reported issues', 'Assistance et signalements')}</h3>
                {canSupport ? (
                  ind360.supportCases.length ? (
                    <ul className="mt-2 space-y-1 text-sm text-[#52616B]">
                      {ind360.supportCases.map((c) => (
                        <li key={c.id}>{c.id}: {lang === 'fr' ? c.titleFr : c.titleEn} ({c.status})</li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-2 ${mutedCls}`}>{L(lang, 'No open support cases (synthetic).', 'Aucun dossier d’assistance ouvert (synthétique).')}</p>
                  )
                ) : (
                  <p className={`mt-2 ${mutedCls}`}>{L(lang, 'Requires support read permission.', 'Exige l’autorisation de lecture assistance.')}</p>
                )}
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Commercial activity & administrative history', 'Activité commerciale et historique')}</h3>
                {canCommercial && (
                  <p className="mt-2 text-sm text-[#52616B]">
                    {L(lang, 'Commercial requests', 'Demandes commerciales')}: <strong>{ind360.commercialRequestsCount}</strong> ({L(lang, 'Core Work Passport stays free', 'Le passeport de base reste gratuit')})
                  </p>
                )}
                {canAudit ? (
                  <p className="mt-1 text-sm text-[#52616B]">
                    {L(lang, 'Audit entries', 'Entrées d’audit')}: <strong>{ind360.auditEntries.length}</strong>
                  </p>
                ) : (
                  <p className={`mt-1 ${mutedCls}`}>{L(lang, 'Audit history requires audit read permission.', 'L’historique exige l’autorisation de lecture audit.')}</p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'organisation_360' && (
        <section className={panelCls}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={titleCls}>{L(lang, 'Organisation 360 (Klockit OP-0-07 reference)', 'Organisation 360 (référence Klockit OP-0-07)')}</h2>
              <p className={`mt-1 ${mutedCls}`}>
                {L(
                  lang,
                  'Operator-specific read model. Does not embed customer workspaces or duplicate institutional identity across capabilities.',
                  'Modèle de lecture spécifique opérateur. N’intègre pas l’espace client et ne duplique pas l’identité entre capacités.'
                )}
              </p>
            </div>
            <label className="text-xs font-medium text-[#52616B]">
              {L(lang, 'Select organisation', 'Choisir une organisation')}
              <select
                className={`${inputCls} mt-1 block`}
                value={org360?.id ?? ''}
                onChange={(e) => setSelectedOrgId(e.target.value)}
              >
                {organisations.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </label>
          </div>

          {org360 && (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Organisation information & claim status', 'Informations et statut de demande')}</h3>
                <dl className="mt-2 space-y-1 text-sm text-[#52616B]">
                  <div><strong className="text-[#101820]">{L(lang, 'Name', 'Nom')}:</strong> {org360.name}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Country', 'Pays')}:</strong> {org360.country}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Type', 'Type')}:</strong> {L(lang, org360.typeEn, org360.typeFr)}</div>
                  <div>
                    <strong className="text-[#101820]">{L(lang, 'Claim status', 'Statut de demande')}:</strong>{' '}
                    <StatusBadge tone={org360.claimStatus === 'approved' ? 'ok' : org360.claimStatus === 'declined' ? 'danger' : 'warn'}>
                      {org360.claimStatus}
                    </StatusBadge>
                  </div>
                  <div><strong className="text-[#101820]">{L(lang, 'Claim history events', 'Événements d’historique')}:</strong> {org360.claimHistoryCount}</div>
                </dl>
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Active workspace capabilities', 'Capacités d’espace actives')}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {org360.capabilities.map((cap) => (
                    <StatusBadge key={cap} tone="ok">
                      {L(lang, WORKSPACE_CAPABILITY_LABELS[cap].en, WORKSPACE_CAPABILITY_LABELS[cap].fr)}
                    </StatusBadge>
                  ))}
                </div>
                <p className={`mt-2 ${tinyCls}`}>
                  {L(
                    lang,
                    'One institutional identity holds all listed capabilities. Operational access is managed separately from directory approval.',
                    'Une seule identité institutionnelle porte toutes ces capacités. L’accès opérationnel est distinct de l’approbation d’annuaire.'
                  )}
                </p>
                {org360.operationalAccessSuspended && (
                  <div className="mt-2">
                    <StatusBadge tone="danger">{L(lang, 'Operational access suspended', 'Accès opérationnel suspendu')}</StatusBadge>
                  </div>
                )}
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Administrators & authorised representatives', 'Administrateurs et représentants autorisés')}</h3>
                <p className="mt-1 text-xs text-[#52616B]">
                  {L(lang, 'Active', 'Actifs')}: {org360.activeRepresentativesCount} · {L(lang, 'Suspended', 'Suspendus')}: {org360.suspendedRepresentativesCount} · {L(lang, 'Revoked', 'Révoqués')}: {org360.revokedRepresentativesCount}
                </p>
                {org360.representatives.length ? (
                  <ul className="mt-2 space-y-1 text-sm text-[#52616B]">
                    {org360.representatives.map((r) => (
                      <li key={r.personId}>
                        <strong className="text-[#101820]">{r.personName}</strong> — {r.roleTitle} ({r.authorityStatus})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={`mt-2 ${mutedCls}`}>{L(lang, 'No representatives recorded.', 'Aucun représentant enregistré.')}</p>
                )}
              </div>

              <div className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Activity, commercial position & history', 'Activité, position commerciale et historique')}</h3>
                <dl className="mt-2 space-y-1 text-sm text-[#52616B]">
                  <div><strong className="text-[#101820]">{L(lang, 'Enquiries (count)', 'Demandes (nombre)')}:</strong> {org360.enquiriesCount}</div>
                  <div><strong className="text-[#101820]">{L(lang, 'Invitations (count)', 'Invitations (nombre)')}:</strong> {org360.invitationsCount}</div>
                  {canCommercial && (
                    <div><strong className="text-[#101820]">{L(lang, 'Commercial requests', 'Demandes commerciales')}:</strong> {org360.commercialRequestsCount} ({L(lang, 'Proposal-only', 'Propositions uniquement')})</div>
                  )}
                  {canSupport && (
                    <div><strong className="text-[#101820]">{L(lang, 'Support cases', 'Dossiers d’assistance')}:</strong> {org360.supportCases.length}</div>
                  )}
                  {canAudit && (
                    <div><strong className="text-[#101820]">{L(lang, 'Audit entries', 'Entrées d’audit')}:</strong> {org360.auditEntries.length}</div>
                  )}
                </dl>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === 'accounts' && <OperatorAccountsPanel {...props} />}
      {activeTab === 'organisations' && <OperatorOrganisationsPanel {...props} />}
      {activeTab === 'partners' && <OperatorPartnersPanel {...props} />}
    </div>
  );
}
