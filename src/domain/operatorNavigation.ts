import type { DemoState, Language, PersonaId } from './types';
import { canOperate, type OperatorTab } from './operator';
import { getExtendedOperations, isOperatorPersona, type OperatorPermission } from './operatorExtended';
import { hasPartnerRelationship } from './organisationIdentity';
import { getPermittedTrustTabs, getPermittedTrustViewTabs, projectTrustRecords, type TrustTabId, type TrustViewTabId } from './operatorTrust';
import { getPermittedOpsTabs, getPermittedOpsViewTabs, type OpsViewTabId } from './operatorOps';
import { canViewCommercial, getPermittedCommercialTabs, type CommercialTabId } from './operatorCommercial';
import { getPermittedAdminTabs, getPermittedAdminViewTabs, projectAdminInvitations, projectAdminOperators, type AdminTabId, type AdminViewTabId } from './operatorAdmin';
import { getOperatorOperations } from './operator';

export type OperatorAreaId =
  | 'overview'
  | 'directory'
  | 'trust'
  | 'services'
  | 'commercial'
  | 'operations'
  | 'admin'
  | 'existing';

export type DirectorySegmentId = 'organisations' | 'partners' | 'individuals';

export type Organisation360TabId =
  | 'summary'
  | 'profile'
  | 'people'
  | 'activity'
  | 'history'
  | 'commercial';

export type Partner360TabId =
  | 'summary'
  | 'relationship'
  | 'datasets'
  | 'usage'
  | 'outcomes'
  | 'commercial'
  | 'history';

export interface OperatorAreaDef {
  id: OperatorAreaId;
  en: string;
  fr: string;
  phase1Active: boolean;
  /** Read permission required to access an active area, if any. */
  requiredPermission?: OperatorPermission;
  /** True for the transitional Existing tools bridge. */
  transitional?: boolean;
  /** Legacy tabs belonging to this future area (used only for descriptive mapping). */
  mappedLegacyTabs: OperatorTab[];
  deferredNoteEn?: string;
  deferredNoteFr?: string;
}

export const ALTERNATIVE_B_AREAS: OperatorAreaDef[] = [
  {
    id: 'overview',
    en: 'Overview',
    fr: 'Vue générale',
    phase1Active: true,
    requiredPermission: 'overview.view',
    mappedLegacyTabs: ['overview'],
  },
  {
    id: 'directory',
    en: 'Directory',
    fr: 'Annuaire',
    phase1Active: true,
    requiredPermission: 'organisations.view',
    mappedLegacyTabs: ['organisations', 'partners', 'accounts'],
  },
  {
    id: 'trust',
    en: 'Trust & Safety',
    fr: 'Confiance et sécurité',
    phase1Active: true,
    // Entry needs at least one permitted Trust tab (see getPermittedTrustTabs); no single permission.
    mappedLegacyTabs: ['organisations', 'support'],
  },
  {
    id: 'operations',
    en: 'Operations',
    fr: 'Opérations',
    phase1Active: true,
    // Entry needs at least one permitted Operations tab (see getPermittedOpsTabs); no single permission.
    mappedLegacyTabs: ['onboarding', 'support', 'health', 'usage', 'evaluations'],
  },
  {
    id: 'commercial',
    en: 'Commercial',
    fr: 'Commercial',
    phase1Active: true,
    requiredPermission: 'commercial.view',
    mappedLegacyTabs: ['catalogue'],
  },
  {
    id: 'admin',
    en: 'Administration',
    fr: 'Administration',
    phase1Active: true,
    // Entry needs at least one permitted Administration tab (see getPermittedAdminTabs); no single permission.
    mappedLegacyTabs: ['operators', 'configuration', 'audit'],
  },
  {
    id: 'existing',
    en: 'Existing tools',
    fr: 'Outils existants',
    phase1Active: true,
    transitional: true,
    mappedLegacyTabs: [
      'overview',
      'evaluations',
      'onboarding',
      'usage',
      'accounts',
      'operators',
      'organisations',
      'partners',
      'support',
      'catalogue',
      'health',
      'configuration',
      'audit',
    ],
  },
];

export interface DirectorySegmentDef {
  id: DirectorySegmentId;
  en: string;
  fr: string;
  phase1Active: boolean;
  requiredPermission: OperatorPermission;
  legacyTab: OperatorTab;
}

export const DIRECTORY_SEGMENTS: DirectorySegmentDef[] = [
  {
    id: 'organisations',
    en: 'Organisations',
    fr: 'Organisations',
    phase1Active: true,
    requiredPermission: 'organisations.view',
    legacyTab: 'organisations',
  },
  {
    id: 'partners',
    en: 'Partners',
    fr: 'Partenaires',
    phase1Active: true,
    requiredPermission: 'partners.view',
    legacyTab: 'partners',
  },
  {
    id: 'individuals',
    en: 'Individuals',
    fr: 'Personnes',
    phase1Active: true,
    // Aggregate-only entry is also intentionally permitted for `analytics.view` (D05);
    // individual search and compact Account Summary strictly require `accounts.view` (D06).
    requiredPermission: 'accounts.view',
    legacyTab: 'accounts',
  },
];

export interface Organisation360TabDef {
  id: Organisation360TabId;
  en: string;
  fr: string;
  requiredPermission?: OperatorPermission;
}

export const ORGANISATION_360_TABS: Organisation360TabDef[] = [
  { id: 'summary', en: 'Summary', fr: 'Résumé' },
  { id: 'profile', en: 'Profile & registration', fr: 'Profil et enregistrement' },
  { id: 'people', en: 'People & access', fr: 'Personnes et accès' },
  { id: 'activity', en: 'Activity & adoption', fr: 'Activité et adoption' },
  { id: 'history', en: 'History & notes', fr: 'Historique et notes' },
  { id: 'commercial', en: 'Commercial', fr: 'Commercial', requiredPermission: 'commercial.view' },
];

export interface Partner360TabDef {
  id: Partner360TabId;
  en: string;
  fr: string;
  requiredPermission?: OperatorPermission;
}

export const PARTNER_360_TABS: Partner360TabDef[] = [
  { id: 'summary', en: 'Summary', fr: 'Résumé' },
  { id: 'relationship', en: 'Relationship & contacts', fr: 'Relation et contacts' },
  { id: 'datasets', en: 'Datasets & onboarding', fr: 'Jeux de données et intégration' },
  { id: 'usage', en: 'Usage & adoption', fr: 'Utilisation et adoption' },
  { id: 'outcomes', en: 'Outcomes & value', fr: 'Résultats et valeur' },
  { id: 'commercial', en: 'Commercial relationship', fr: 'Relation commerciale', requiredPermission: 'commercial.view' },
  { id: 'history', en: 'History & notes', fr: 'Historique et notes' },
];

export const LEGACY_TAB_PERMISSIONS: Record<OperatorTab, OperatorPermission> = {
  overview: 'overview.view',
  evaluations: 'evaluations.view',
  onboarding: 'onboarding.view',
  usage: 'analytics.view',
  accounts: 'accounts.view',
  operators: 'operators.view',
  organisations: 'organisations.view',
  partners: 'partners.view',
  support: 'support.view',
  catalogue: 'commercial.view',
  health: 'health.view',
  configuration: 'configuration.view',
  audit: 'audit.view',
};

export interface OperatorRoute {
  area: OperatorAreaId;
  segment?: DirectorySegmentId;
  orgId?: string;
  orgTab?: Organisation360TabId;
  partnerOrgId?: string;
  partnerTab?: Partner360TabId;
  individualAccountRef?: string;
  legacyTab?: OperatorTab;
  legacyCaseId?: string;
  trustTab?: TrustViewTabId;
  trustRef?: string;
  opsTab?: OpsViewTabId;
  opsRef?: string;
  commercialTab?: CommercialTabId;
  commercialRef?: string;
  adminTab?: AdminViewTabId;
  adminRef?: string;
}

export type OperatorDeniedReason =
  | 'no_permissions'
  | 'area_denied'
  | 'deferred_area'
  | 'segment_deferred'
  | 'segment_denied'
  | 'unknown_organisation'
  | 'unknown_partner'
  | 'not_a_partner'
  | 'unknown_individual'
  | 'restricted_tab'
  | 'unknown_record'
  | 'legacy_tab_denied';

export interface ResolvedOperatorRoute {
  route: OperatorRoute;
  allowed: boolean;
  deniedReason?: OperatorDeniedReason;
  areaDef: OperatorAreaDef;
}

export function getAllowedLegacyTabs(state: DemoState, actor: PersonaId): OperatorTab[] {
  return (Object.keys(LEGACY_TAB_PERMISSIONS) as OperatorTab[]).filter((tab) =>
    canOperate(state, actor, LEGACY_TAB_PERMISSIONS[tab])
  );
}

export function getFirstPermittedDirectorySegment(
  state: DemoState,
  actor: PersonaId
): DirectorySegmentId | null {
  if (canOperate(state, actor, 'organisations.view')) return 'organisations';
  if (canOperate(state, actor, 'partners.view')) return 'partners';
  if (canOperate(state, actor, 'accounts.view') || canOperate(state, actor, 'analytics.view')) {
    return 'individuals';
  }
  return null;
}

export function getFirstPermittedArea(state: DemoState, actor: PersonaId): OperatorAreaId | null {
  if (canOperate(state, actor, 'overview.view')) return 'overview';
  if (getFirstPermittedDirectorySegment(state, actor) !== null) return 'directory';
  if (getAllowedLegacyTabs(state, actor).length > 0) return 'existing';
  return null;
}

export function resolveOperatorRoute(
  state: DemoState,
  actor: PersonaId,
  requested: OperatorRoute
): ResolvedOperatorRoute {
  const allowedLegacy = getAllowedLegacyTabs(state, actor);
  const requestedArea: OperatorAreaId = requested.area === 'services' ? 'operations' : requested.area;
  const areaDef =
    ALTERNATIVE_B_AREAS.find((a) => a.id === requestedArea) ?? ALTERNATIVE_B_AREAS[0];

  if (allowedLegacy.length === 0) {
    return {
      route: { area: 'overview' },
      allowed: false,
      deniedReason: 'no_permissions',
      areaDef,
    };
  }

  if (!areaDef.phase1Active) {
    return {
      route: { area: areaDef.id },
      allowed: false,
      deniedReason: 'deferred_area',
      areaDef,
    };
  }

  if (areaDef.id === 'existing') {
    const legacyTab = requested.legacyTab ?? allowedLegacy[0];
    if (!allowedLegacy.includes(legacyTab)) {
      return {
        route: { area: 'existing', legacyTab },
        allowed: false,
        deniedReason: 'legacy_tab_denied',
        areaDef,
      };
    }
    if (legacyTab === 'support' && typeof requested.legacyCaseId === 'string') {
      const candidateCaseId = requested.legacyCaseId.trim();
      const caseExists =
        candidateCaseId.length > 0 &&
        getExtendedOperations(state).cases.some((c) => c.id === candidateCaseId);
      if (caseExists) {
        return {
          route: { area: 'existing', legacyTab, legacyCaseId: candidateCaseId },
          allowed: true,
          areaDef,
        };
      }
    }
    return {
      route: { area: 'existing', legacyTab },
      allowed: true,
      areaDef,
    };
  }

  if (areaDef.requiredPermission && areaDef.id !== 'directory' && !canOperate(state, actor, areaDef.requiredPermission)) {
    return {
      route: { area: areaDef.id },
      allowed: false,
      deniedReason: 'area_denied',
      areaDef,
    };
  }

  if (areaDef.id === 'operations') {
    const opTabs = getPermittedOpsTabs(state, actor);
    const viewTabs = getPermittedOpsViewTabs(state, actor);
    if (!opTabs.length) {
      return {
        route: { area: 'operations', opsTab: requested.opsTab, opsRef: requested.opsRef },
        allowed: false,
        deniedReason: 'area_denied',
        areaDef,
      };
    }
    if (requested.opsTab && !viewTabs.includes(requested.opsTab)) {
      return {
        route: { area: 'operations', opsTab: requested.opsTab, opsRef: requested.opsRef },
        allowed: false,
        deniedReason: 'restricted_tab',
        areaDef,
      };
    }
    const opsTab: OpsViewTabId = requested.opsTab ?? viewTabs[0];
    return {
      route: { area: 'operations', opsTab, opsRef: opsTab === 'summary' ? undefined : requested.opsRef },
      allowed: true,
      areaDef,
    };
  }

  if (areaDef.id === 'commercial') {
    if (!canViewCommercial(state, actor)) {
      return {
        route: { area: 'commercial', commercialTab: requested.commercialTab, commercialRef: requested.commercialRef },
        allowed: false,
        deniedReason: 'area_denied',
        areaDef,
      };
    }
    const permittedTabs = getPermittedCommercialTabs(state, actor);
    const commercialTab: CommercialTabId =
      requested.commercialTab && permittedTabs.includes(requested.commercialTab)
        ? requested.commercialTab
        : 'summary';
    return {
      route: {
        area: 'commercial',
        commercialTab,
        commercialRef: commercialTab === 'summary' ? undefined : requested.commercialRef,
      },
      allowed: true,
      areaDef,
    };
  }

  if (areaDef.id === 'admin') {
    const opTabs = getPermittedAdminTabs(state, actor);
    const viewTabs = getPermittedAdminViewTabs(state, actor);
    const deny = (deniedReason: OperatorDeniedReason): ResolvedOperatorRoute => ({
      route: { area: 'admin', adminTab: requested.adminTab, adminRef: requested.adminRef },
      allowed: false,
      deniedReason,
      areaDef,
    });
    if (!opTabs.length) return deny('area_denied');
    if (requested.adminTab && !viewTabs.includes(requested.adminTab)) return deny('restricted_tab');
    const adminTab: AdminViewTabId = requested.adminTab ?? viewTabs[0];
    if (adminTab === 'summary') {
      if (requested.adminRef) return deny('unknown_record');
      return { route: { area: 'admin', adminTab: 'summary' }, allowed: true, areaDef };
    }
    if (requested.adminRef) {
      if (adminTab === 'team') {
        const exists =
          projectAdminOperators(state, actor).some((o) => o.id === requested.adminRef) ||
          projectAdminInvitations(state, actor).some((i) => i.id === requested.adminRef);
        if (!exists) return deny('unknown_record');
      } else if (adminTab === 'audit') {
        const exists = getOperatorOperations(state).audit.some((a) => a.id === requested.adminRef);
        if (!exists) return deny('unknown_record');
      } else if (adminTab === 'roles') {
        const exists = Object.prototype.hasOwnProperty.call(
          { admin: true, support: true, commercial: true },
          requested.adminRef
        );
        if (!exists) return deny('unknown_record');
      }
    }
    return {
      route: {
        area: 'admin',
        adminTab: adminTab as AdminTabId | 'summary',
        adminRef: requested.adminRef,
      },
      allowed: true,
      areaDef,
    };
  }

  if (areaDef.id === 'trust') {
    const opTabs = getPermittedTrustTabs(state, actor);
    const viewTabs = getPermittedTrustViewTabs(state, actor);
    const deny = (deniedReason: OperatorDeniedReason): ResolvedOperatorRoute => ({
      route: { area: 'trust', trustTab: requested.trustTab, trustRef: requested.trustRef },
      allowed: false,
      deniedReason,
      areaDef,
    });
    if (!opTabs.length) return deny('area_denied');
    if (requested.trustTab && !viewTabs.includes(requested.trustTab)) return deny('restricted_tab');
    const trustTab: TrustViewTabId = requested.trustTab ?? viewTabs[0];
    if (trustTab === 'summary') {
      if (requested.trustRef) return deny('unknown_record');
      return { route: { area: 'trust', trustTab: 'summary' }, allowed: true, areaDef };
    }
    if (
      requested.trustRef &&
      !projectTrustRecords(state, actor).some((r) => r.ref === requested.trustRef && r.tabs.includes(trustTab as TrustTabId))
    ) {
      return deny('unknown_record');
    }
    return { route: { area: 'trust', trustTab, trustRef: requested.trustRef }, allowed: true, areaDef };
  }

  if (areaDef.id === 'directory') {
    const segment = requested.segment ?? getFirstPermittedDirectorySegment(state, actor) ?? 'organisations';
    const segDef = DIRECTORY_SEGMENTS.find((s) => s.id === segment) ?? DIRECTORY_SEGMENTS[0];
    if (segDef.id === 'individuals') {
      const canViewAccounts = canOperate(state, actor, 'accounts.view');
      const canViewPopulation = canOperate(state, actor, 'analytics.view');
      if (!canViewAccounts && !canViewPopulation) {
        return {
          route: { area: 'directory', segment: 'individuals' },
          allowed: false,
          deniedReason: 'segment_denied',
          areaDef,
        };
      }
      if (requested.individualAccountRef) {
        if (!canViewAccounts) {
          return {
            route: {
              area: 'directory',
              segment: 'individuals',
              individualAccountRef: requested.individualAccountRef,
            },
            allowed: false,
            deniedReason: 'segment_denied',
            areaDef,
          };
        }
        const ref = requested.individualAccountRef;
        if (
          isOperatorPersona(ref as PersonaId) ||
          !Object.prototype.hasOwnProperty.call(state.people, ref)
        ) {
          return {
            route: { area: 'directory', segment: 'individuals', individualAccountRef: ref },
            allowed: false,
            deniedReason: 'unknown_individual',
            areaDef,
          };
        }
        return {
          route: { area: 'directory', segment: 'individuals', individualAccountRef: ref },
          allowed: true,
          areaDef,
        };
      }
      return {
        route: { area: 'directory', segment: 'individuals' },
        allowed: true,
        areaDef,
      };
    }
    if (!canOperate(state, actor, segDef.requiredPermission)) {
      return {
        route: { area: 'directory', segment: segDef.id },
        allowed: false,
        deniedReason: 'segment_denied',
        areaDef,
      };
    }
    if (!segDef.phase1Active) {
      return {
        route: { area: 'directory', segment: segDef.id },
        allowed: false,
        deniedReason: 'segment_deferred',
        areaDef,
      };
    }
    if (segDef.id === 'partners') {
      if (requested.partnerOrgId) {
        const org = state.organisations.find((o) => o.id === requested.partnerOrgId);
        if (!org) {
          return {
            route: { area: 'directory', segment: 'partners', partnerOrgId: requested.partnerOrgId },
            allowed: false,
            deniedReason: 'unknown_partner',
            areaDef,
          };
        }
        if (!hasPartnerRelationship(org)) {
          return {
            route: { area: 'directory', segment: 'partners', partnerOrgId: org.id },
            allowed: false,
            deniedReason: 'not_a_partner',
            areaDef,
          };
        }
        const partnerTab = requested.partnerTab ?? 'summary';
        const tabDef = PARTNER_360_TABS.find((t) => t.id === partnerTab);
        if (!tabDef) {
          return {
            route: { area: 'directory', segment: 'partners', partnerOrgId: org.id, partnerTab: 'summary' },
            allowed: false,
            deniedReason: 'restricted_tab',
            areaDef,
          };
        }
        if (tabDef.requiredPermission && !canOperate(state, actor, tabDef.requiredPermission)) {
          return {
            route: { area: 'directory', segment: 'partners', partnerOrgId: org.id, partnerTab: tabDef.id },
            allowed: false,
            deniedReason: 'restricted_tab',
            areaDef,
          };
        }
        return {
          route: { area: 'directory', segment: 'partners', partnerOrgId: org.id, partnerTab: tabDef.id },
          allowed: true,
          areaDef,
        };
      }
      return {
        route: { area: 'directory', segment: 'partners' },
        allowed: true,
        areaDef,
      };
    }
    if (requested.orgId) {
      const org = state.organisations.find((o) => o.id === requested.orgId);
      if (!org) {
        return {
          route: { area: 'directory', segment: 'organisations', orgId: requested.orgId },
          allowed: false,
          deniedReason: 'unknown_organisation',
          areaDef,
        };
      }
      const orgTab = requested.orgTab ?? 'summary';
      const tabDef = ORGANISATION_360_TABS.find((t) => t.id === orgTab);
      if (!tabDef) {
        return {
          route: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'summary' },
          allowed: false,
          deniedReason: 'restricted_tab',
          areaDef,
        };
      }
      if (tabDef.requiredPermission && !canOperate(state, actor, tabDef.requiredPermission)) {
        return {
          route: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: tabDef.id },
          allowed: false,
          deniedReason: 'restricted_tab',
          areaDef,
        };
      }
      return {
        route: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: tabDef.id },
        allowed: true,
        areaDef,
      };
    }
    return {
      route: { area: 'directory', segment: 'organisations' },
      allowed: true,
      areaDef,
    };
  }

  return {
    route: { area: areaDef.id },
    allowed: true,
    areaDef,
  };
}

export function formatAreaLabel(id: OperatorAreaId, lang: Language): string {
  const def = ALTERNATIVE_B_AREAS.find((a) => a.id === id);
  if (!def) return id;
  return lang === 'fr' ? def.fr : def.en;
}
