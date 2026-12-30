import type { Country, DemoState, PassportStatus, PersonaId, VisibilityLevel } from './types';
import { canOperate, getOperatorOperations } from './operator';
import { getExtendedOperations, isOperatorPersona, type CaseCategory, type CaseStatus } from './operatorExtended';

/**
 * COU-OP-ALIGN-002-P3-REV-001 (D01–D06)
 *
 * Strictly separated, bounded, privacy-preserving domain contracts for the
 * search-first Individuals Directory and compact Account Summary.
 *
 * Future production engineering requires:
 * - Indexed server-side account search (name tokens, account ref, hashed exact email/phone)
 * - Cursor-based pagination over stable sort keys
 * - On-demand single-account detail retrieval
 * - Precomputed aggregate statistics
 * - Search rate limiting & anti-enumeration controls
 * - Access auditing for lookups and summary views
 * - Privacy-preserving aggregation (k-anonymity / minimum cell thresholds)
 * - Restricted bulk extraction (no routine bulk export)
 * - Production-scale performance qualification
 */

export const DEFAULT_INDIVIDUAL_SEARCH_LIMIT = 10;
export const MAX_INDIVIDUAL_SEARCH_LIMIT = 25;
export const MIN_INDIVIDUAL_QUERY_LENGTH = 2;
export const MIN_PHONE_DIGITS_FOR_EXACT_MATCH = 6;
export const POPULATION_WINDOW_DAYS = 30;

export type IndividualPopulationMetricKey =
  | 'registered_individuals'
  | 'active_individuals_30d'
  | 'individuals_with_work_passport'
  | 'new_registrations_30d';

export interface IndividualPopulationMetricDTO {
  key: IndividualPopulationMetricKey;
  available: boolean;
  value: number | null;
  detailEn: string;
  detailFr: string;
  unavailableReasonEn?: string;
  unavailableReasonFr?: string;
}

export interface IndividualPopulationSummaryDTO {
  permitted: boolean;
  source: 'synthetic_fixture';
  referenceDate: string;
  windowDays: number;
  metrics: IndividualPopulationMetricDTO[];
  passportBreakdown: {
    active: number;
    inactive: number;
    unclaimedDraft: number;
  } | null;
  noteEn: string;
  noteFr: string;
}

export type IndividualSearchMatchField = 'name' | 'account_ref' | 'email_exact' | 'phone_exact';

export type IndividualSearchStatus =
  | 'denied'
  | 'empty_query'
  | 'invalid_query'
  | 'ok'
  | 'no_results';

export interface IndividualSearchRequest {
  query: string;
  limit?: number;
  cursor?: string | null;
}

/**
 * Minimum-necessary search projection (D06).
 * Explicitly omits: privateEmail, privatePhone, bio, headline, skills, interests,
 * workRecords, credentials, applications, documents, photoData, roleSummary.
 */
export interface IndividualSearchResultDTO {
  accountRef: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  country: Country;
  accountStatus: 'active' | 'suspended';
  passportStatus: PassportStatus | 'none';
  matchedBy: IndividualSearchMatchField;
}

export interface IndividualSearchResponseDTO {
  permitted: boolean;
  status: IndividualSearchStatus;
  normalizedQueryType: 'empty' | 'wildcard_blocked' | 'too_short' | 'email' | 'phone' | 'text';
  limit: number;
  cursor: string | null;
  nextCursor: string | null;
  hasMore: boolean;
  /** Number of matches returned in this bounded page. */
  returnedCount: number;
  /** True when multiple matching rows share the same normalized full name or multiple name hits exist. */
  ambiguousMatch: boolean;
  /** Exact duplicate-name groups detected within the returned page. */
  duplicateNameInPage: boolean;
  items: IndividualSearchResultDTO[];
}

export interface IndividualSupportCaseRefDTO {
  id: string;
  category: CaseCategory;
  status: CaseStatus;
  createdAt: string;
}

export interface IndividualAuditRefDTO {
  id: string;
  action: string;
  date: string;
  time: string;
  reason: string;
  outcome: 'completed';
}

/**
 * Compact Account Summary projection (D02).
 * Does NOT reproduce Work Passport contents, employment, education, skills,
 * qualifications, documents, applications, or private contact details.
 */
export interface IndividualAccountSummaryDTO {
  permitted: boolean;
  found: boolean;
  deniedReason?: 'denied' | 'not_found' | 'operator_account';
  accountRef: string;
  fullName?: string;
  country?: Country;
  registeredAt: string | null;
  accountStatus?: 'active' | 'suspended';
  passportCreated?: boolean;
  passportStatus?: PassportStatus | 'none';
  passportVisibility?: VisibilityLevel | 'none';
  lastActiveAt: string | null;
  openSupportCaseCount: number | null;
  supportCases: IndividualSupportCaseRefDTO[];
  adminHistory: IndividualAuditRefDTO[];
  permissions: {
    canSuspend: boolean;
    canViewSupport: boolean;
    canViewAudit: boolean;
  };
}

function clampLimit(raw?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return DEFAULT_INDIVIDUAL_SEARCH_LIMIT;
  }
  const intVal = Math.floor(raw);
  if (intVal < 1) return 1;
  if (intVal > MAX_INDIVIDUAL_SEARCH_LIMIT) return MAX_INDIVIDUAL_SEARCH_LIMIT;
  return intVal;
}

function normalizePhone(value: string): string {
  return value.replace(/[^\d]/g, '');
}

function looksLikeEmail(value: string): boolean {
  return value.includes('@') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function looksLikePhone(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[\d+\s().-]+$/.test(trimmed)) return false;
  return normalizePhone(trimmed).length >= MIN_PHONE_DIGITS_FOR_EXACT_MATCH;
}

function isWildcardOnlyQuery(value: string): boolean {
  const stripped = value.replace(/[\s*%?._\-]/g, '');
  return stripped.length === 0;
}

function encodeCursor(nameKey: string, id: string): string {
  const payload = JSON.stringify({ k: nameKey, i: id });
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(payload)));
  }
  return Buffer.from(payload, 'utf8').toString('base64');
}

function decodeCursor(cursor: string | null | undefined): { k: string; i: string } | null {
  if (!cursor || typeof cursor !== 'string') return null;
  try {
    const raw =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(cursor)))
        : Buffer.from(cursor, 'base64').toString('utf8');
    const parsed = JSON.parse(raw) as { k?: unknown; i?: unknown };
    if (typeof parsed.k === 'string' && typeof parsed.i === 'string') {
      return { k: parsed.k, i: parsed.i };
    }
    return null;
  } catch {
    return null;
  }
}

function compareSortKeys(aName: string, aId: string, bName: string, bId: string): number {
  const cmp = aName.localeCompare(bName);
  if (cmp !== 0) return cmp;
  return aId.localeCompare(bId);
}

function buildPassportStatusMap(state: DemoState): Map<string, PassportStatus> {
  const map = new Map<string, PassportStatus>();
  for (const passport of state.passports) {
    if (!map.has(passport.ownerId)) {
      map.set(passport.ownerId, passport.status);
    }
  }
  return map;
}

/**
 * Contract 1: Population Summary Retrieval (D05)
 *
 * Permitted for `accounts.view` OR `analytics.view`.
 * Returns ONLY aggregate counts from the synthetic fixture — zero names, IDs, or records.
 * Commercial operators holding `analytics.view` (without `accounts.view`) may view these
 * aggregate indicators without gaining access to individual search or account summaries.
 */
export function projectIndividualPopulationSummary(
  state: DemoState,
  actor: PersonaId
): IndividualPopulationSummaryDTO {
  const permitted =
    canOperate(state, actor, 'accounts.view') || canOperate(state, actor, 'analytics.view');

  if (!permitted) {
    return {
      permitted: false,
      source: 'synthetic_fixture',
      referenceDate: state.currentReferenceDate,
      windowDays: POPULATION_WINDOW_DAYS,
      metrics: [],
      passportBreakdown: null,
      noteEn: 'Population indicators require analytics.view or accounts.view permission.',
      noteFr: 'Les indicateurs de population requièrent l’autorisation analytics.view ou accounts.view.',
    };
  }

  const individualIds = new Set<string>();
  for (const person of Object.values(state.people)) {
    if (!isOperatorPersona(person.id)) {
      individualIds.add(person.id);
    }
  }

  const passportByOwner = new Map<string, PassportStatus>();
  for (const passport of state.passports) {
    if (individualIds.has(passport.ownerId) && !passportByOwner.has(passport.ownerId)) {
      passportByOwner.set(passport.ownerId, passport.status);
    }
  }

  let activePassports = 0;
  let inactivePassports = 0;
  let draftPassports = 0;
  for (const status of passportByOwner.values()) {
    if (status === 'active') activePassports += 1;
    else if (status === 'inactive') inactivePassports += 1;
    else draftPassports += 1;
  }

  return {
    permitted: true,
    source: 'synthetic_fixture',
    referenceDate: state.currentReferenceDate,
    windowDays: POPULATION_WINDOW_DAYS,
    passportBreakdown: {
      active: activePassports,
      inactive: inactivePassports,
      unclaimedDraft: draftPassports,
    },
    metrics: [
      {
        key: 'registered_individuals',
        available: true,
        value: individualIds.size,
        detailEn: 'Non-operator accounts in synthetic fixture',
        detailFr: 'Comptes non-opérateurs dans les données synthétiques',
      },
      {
        key: 'active_individuals_30d',
        available: false,
        value: null,
        detailEn: `Last ${POPULATION_WINDOW_DAYS} days`,
        detailFr: `${POPULATION_WINDOW_DAYS} derniers jours`,
        unavailableReasonEn: 'Unavailable: no last-active timestamp in prototype schema',
        unavailableReasonFr: 'Indisponible : aucun horodatage de dernière activité dans le prototype',
      },
      {
        key: 'individuals_with_work_passport',
        available: true,
        value: passportByOwner.size,
        detailEn: `${activePassports} active · ${inactivePassports} inactive · ${draftPassports} draft`,
        detailFr: `${activePassports} actifs · ${inactivePassports} inactifs · ${draftPassports} brouillons`,
      },
      {
        key: 'new_registrations_30d',
        available: false,
        value: null,
        detailEn: `Last ${POPULATION_WINDOW_DAYS} days`,
        detailFr: `${POPULATION_WINDOW_DAYS} derniers jours`,
        unavailableReasonEn: 'Unavailable: no account registration date in prototype schema',
        unavailableReasonFr: 'Indisponible : aucune date d’inscription dans le prototype',
      },
    ],
    noteEn: 'Aggregate snapshot from synthetic prototype fixtures only. Not live production telemetry.',
    noteFr: 'Synthèse agrégée issue uniquement des données synthétiques du prototype. Aucune télémétrie réelle.',
  };
}

/**
 * Contract 2: Bounded Individual Account Search (D01, D06)
 *
 * Strictly requires `accounts.view`. Rejects empty queries, wildcard-only queries,
 * and single-character queries to prevent full-population enumeration.
 * Supports:
 * - Name substring match (case-insensitive, min 2 chars)
 * - Unique account reference exact or prefix match (min 2 chars)
 * - Exact-match email or phone lookup (never substring, never returned in DTO)
 * Bounded to `limit` (clamped 1..25) with stable cursor continuation.
 */
export function searchIndividualAccounts(
  state: DemoState,
  actor: PersonaId,
  request: IndividualSearchRequest
): IndividualSearchResponseDTO {
  const limit = clampLimit(request.limit);
  const baseFail = {
    permitted: false,
    status: 'denied' as IndividualSearchStatus,
    normalizedQueryType: 'empty' as const,
    limit,
    cursor: request.cursor ?? null,
    nextCursor: null,
    hasMore: false,
    returnedCount: 0,
    ambiguousMatch: false,
    duplicateNameInPage: false,
    items: [],
  };

  if (!canOperate(state, actor, 'accounts.view')) {
    return baseFail;
  }

  const trimmed = (request.query ?? '').trim();
  if (!trimmed) {
    return {
      ...baseFail,
      permitted: true,
      status: 'empty_query',
      normalizedQueryType: 'empty',
    };
  }

  if (isWildcardOnlyQuery(trimmed)) {
    return {
      ...baseFail,
      permitted: true,
      status: 'invalid_query',
      normalizedQueryType: 'wildcard_blocked',
    };
  }

  const isEmail = looksLikeEmail(trimmed);
  const isPhone = !isEmail && looksLikePhone(trimmed);

  if (!isEmail && !isPhone && trimmed.length < MIN_INDIVIDUAL_QUERY_LENGTH) {
    return {
      ...baseFail,
      permitted: true,
      status: 'invalid_query',
      normalizedQueryType: 'too_short',
    };
  }

  const queryType = isEmail ? 'email' : isPhone ? 'phone' : 'text';
  const needleLower = trimmed.toLowerCase();
  const needlePhone = isPhone ? normalizePhone(trimmed) : '';
  const cursorObj = decodeCursor(request.cursor);
  const suspendedSet = new Set(getOperatorOperations(state).suspended);
  const passportStatusMap = buildPassportStatusMap(state);

  const matched: Array<{
    nameKey: string;
    id: Exclude<PersonaId, 'visitor'>;
    dto: IndividualSearchResultDTO;
  }> = [];

  for (const person of Object.values(state.people)) {
    if (isOperatorPersona(person.id)) continue;

    let matchedBy: IndividualSearchMatchField | null = null;
    if (isEmail) {
      if (person.privateEmail && person.privateEmail.trim().toLowerCase() === needleLower) {
        matchedBy = 'email_exact';
      }
    } else if (isPhone) {
      const personPhoneNorm = person.privatePhone ? normalizePhone(person.privatePhone) : '';
      if (personPhoneNorm && personPhoneNorm === needlePhone) {
        matchedBy = 'phone_exact';
      }
    } else {
      const idLower = person.id.toLowerCase();
      const nameLower = person.fullName.toLowerCase();
      if (idLower === needleLower || idLower.startsWith(needleLower)) {
        matchedBy = 'account_ref';
      } else if (nameLower.includes(needleLower)) {
        matchedBy = 'name';
      }
    }

    if (!matchedBy) continue;

    matched.push({
      nameKey: person.fullName.toLowerCase(),
      id: person.id,
      dto: {
        accountRef: person.id,
        fullName: person.fullName,
        country: person.country,
        accountStatus: suspendedSet.has(person.id) ? 'suspended' : 'active',
        passportStatus: passportStatusMap.get(person.id) ?? 'none',
        matchedBy,
      },
    });
  }

  matched.sort((a, b) => compareSortKeys(a.nameKey, a.id, b.nameKey, b.id));

  const afterCursor = cursorObj
    ? matched.filter((entry) => compareSortKeys(entry.nameKey, entry.id, cursorObj.k, cursorObj.i) > 0)
    : matched;

  const pageSlice = afterCursor.slice(0, limit);
  const hasMore = afterCursor.length > limit;
  const lastItem = pageSlice[pageSlice.length - 1];
  const nextCursor = hasMore && lastItem ? encodeCursor(lastItem.nameKey, lastItem.id) : null;

  const nameCounts = new Map<string, number>();
  for (const row of pageSlice) {
    nameCounts.set(row.nameKey, (nameCounts.get(row.nameKey) ?? 0) + 1);
  }
  const duplicateNameInPage = Array.from(nameCounts.values()).some((c) => c > 1);
  const ambiguousMatch = pageSlice.length > 1 || hasMore;

  return {
    permitted: true,
    status: pageSlice.length > 0 ? 'ok' : 'no_results',
    normalizedQueryType: queryType,
    limit,
    cursor: request.cursor ?? null,
    nextCursor,
    hasMore,
    returnedCount: pageSlice.length,
    ambiguousMatch,
    duplicateNameInPage,
    items: pageSlice.map((entry) => entry.dto),
  };
}

/**
 * Contract 3: On-Demand Compact Account Summary (D02, D06)
 *
 * Strictly requires `accounts.view`. Retrieves one individual account on demand.
 * Fails closed for unauthorised actors, unknown IDs, and operator personas.
 * Omits all Work Passport contents, skills, employment, credentials, documents,
 * applications, and private contact details.
 */
export function projectIndividualAccountSummary(
  state: DemoState,
  actor: PersonaId,
  accountRef: string
): IndividualAccountSummaryDTO {
  const canSuspend = canOperate(state, actor, 'accounts.suspend');
  const canViewSupport = canOperate(state, actor, 'support.view');
  const canViewAudit = canOperate(state, actor, 'audit.view');

  if (!canOperate(state, actor, 'accounts.view')) {
    return {
      permitted: false,
      found: false,
      deniedReason: 'denied',
      accountRef,
      registeredAt: null,
      lastActiveAt: null,
      openSupportCaseCount: null,
      supportCases: [],
      adminHistory: [],
      permissions: { canSuspend: false, canViewSupport: false, canViewAudit: false },
    };
  }

  if (isOperatorPersona(accountRef as PersonaId)) {
    return {
      permitted: true,
      found: false,
      deniedReason: 'operator_account',
      accountRef,
      registeredAt: null,
      lastActiveAt: null,
      openSupportCaseCount: null,
      supportCases: [],
      adminHistory: [],
      permissions: { canSuspend, canViewSupport, canViewAudit },
    };
  }

  const person = (state.people as Record<string, (typeof state.people)[keyof typeof state.people] | undefined>)[accountRef];
  if (!person) {
    return {
      permitted: true,
      found: false,
      deniedReason: 'not_found',
      accountRef,
      registeredAt: null,
      lastActiveAt: null,
      openSupportCaseCount: null,
      supportCases: [],
      adminHistory: [],
      permissions: { canSuspend, canViewSupport, canViewAudit },
    };
  }

  const ops = getOperatorOperations(state);
  const suspended = ops.suspended.includes(person.id);
  const passport = state.passports.find((p) => p.ownerId === person.id);

  let supportCases: IndividualSupportCaseRefDTO[] = [];
  let openSupportCaseCount: number | null = null;
  if (canViewSupport) {
    const ext = getExtendedOperations(state);
    const linked = ext.cases.filter((c) => c.personId === person.id);
    openSupportCaseCount = linked.filter((c) => c.status !== 'resolved').length;
    supportCases = linked.map((c) => ({
      id: c.id,
      category: c.category,
      status: c.status,
      createdAt: c.createdAt,
    }));
  }

  const adminHistory: IndividualAuditRefDTO[] = canViewAudit
    ? ops.audit
        .filter((entry) => entry.target === person.id)
        .slice(0, 10)
        .map((entry) => ({
          id: entry.id,
          action: entry.action,
          date: entry.date,
          time: entry.time,
          reason: entry.reason,
          outcome: entry.outcome,
        }))
    : [];

  return {
    permitted: true,
    found: true,
    accountRef: person.id,
    fullName: person.fullName,
    country: person.country,
    registeredAt: null,
    accountStatus: suspended ? 'suspended' : 'active',
    passportCreated: Boolean(passport),
    passportStatus: passport ? passport.status : 'none',
    passportVisibility: passport ? passport.visibility : 'none',
    lastActiveAt: null,
    openSupportCaseCount,
    supportCases,
    adminHistory,
    permissions: {
      canSuspend,
      canViewSupport,
      canViewAudit,
    },
  };
}
