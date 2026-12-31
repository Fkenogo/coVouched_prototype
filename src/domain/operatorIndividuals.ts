import type { Country, DemoState, PassportStatus, PersonaId, VisibilityLevel } from './types';
import { canOperate, getOperatorOperations } from './operator';
import {
  getExtendedOperations,
  isOperatorPersona,
  type CaseCategory,
  type CasePriority,
  type CaseStatus,
} from './operatorExtended';

/**
 * COU-OP-ALIGN-002-P3-REV-001 (D01–D06) & CORR-001
 *
 * Strictly separated, bounded, privacy-preserving domain contracts for the
 * search-first Individuals Directory, interactive aggregate population overview,
 * case-driven Needs Attention worklist, and compact Account Summary.
 *
 * Future production engineering requires:
 * - Indexed server-side account search (name tokens, account ref, hashed exact email/phone)
 * - Cursor-based pagination over stable sort keys
 * - On-demand single-account detail retrieval
 * - Precomputed aggregate statistics
 * - Full-result-set ambiguity detection (prototype `duplicateNameInPage` is page-scoped)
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
export const DEFAULT_NEEDS_ATTENTION_LIMIT = 10;
export const MAX_NEEDS_ATTENTION_LIMIT = 25;

export type IndividualPopulationMetricKey =
  | 'registered_individuals'
  | 'active_individuals_30d'
  | 'individuals_with_work_passport'
  | 'new_registrations_30d';

export interface AggregateBreakdownRowDTO {
  key: string;
  labelEn: string;
  labelFr: string;
  count: number;
}

export interface AggregateBreakdownGroupDTO {
  groupKey: string;
  titleEn: string;
  titleFr: string;
  rows: AggregateBreakdownRowDTO[];
}

export interface IndividualPopulationMetricDTO {
  key: IndividualPopulationMetricKey;
  available: boolean;
  value: number | null;
  detailEn: string;
  detailFr: string;
  unavailableReasonEn?: string;
  unavailableReasonFr?: string;
  breakdowns: AggregateBreakdownGroupDTO[];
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
  /** True when multiple matching rows share the same normalized full name or multiple hits exist. */
  ambiguousMatch: boolean;
  /**
   * Page-scoped duplicate-name detection inside the current bounded `pageSlice`.
   * Production server-side indexing must compute ambiguity across the full result set.
   */
  duplicateNameInPage: boolean;
  items: IndividualSearchResultDTO[];
}

export interface IndividualNeedsAttentionItemDTO {
  caseId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  country: Country;
  accountStatus: 'active' | 'suspended';
  reasonEn: string;
  reasonFr: string;
  category: CaseCategory;
  priority: CasePriority;
  status: CaseStatus;
  createdAt: string;
  daysWaiting: number;
}

export interface IndividualNeedsAttentionFilters {
  category?: CaseCategory | 'all';
  status?: CaseStatus | 'unresolved' | 'all';
  limit?: number;
}

export interface IndividualNeedsAttentionResponseDTO {
  permitted: boolean;
  totalMatching: number;
  totalUnresolvedAll: number;
  limit: number;
  hasMore: boolean;
  items: IndividualNeedsAttentionItemDTO[];
}

export interface IndividualSupportCaseRefDTO {
  id: string;
  titleEn: string;
  titleFr: string;
  category: CaseCategory;
  priority: CasePriority;
  status: CaseStatus;
  createdAt: string;
  daysWaiting: number;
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
  datesSource: 'synthetic_fixture_projection' | 'unavailable';
  openSupportCaseCount: number | null;
  supportCases: IndividualSupportCaseRefDTO[];
  adminHistory: IndividualAuditRefDTO[];
  permissions: {
    canSuspend: boolean;
    canViewSupport: boolean;
    canViewAudit: boolean;
  };
}

/**
 * Prototype-only deterministic synthetic activity & registration dates (CORR-04).
 * Never alters customer workspace schemas or claims live telemetry.
 * Offsets are relative to `currentReferenceDate` (default `2026-12-19`).
 */
const SYNTHETIC_OFFSETS_BY_ID: Record<string, { registeredDaysAgo: number; activeDaysAgo: number }> = {
  aline: { registeredDaysAgo: 210, activeDaysAgo: 2 },
  daniel: { registeredDaysAgo: 195, activeDaysAgo: 4 },
  grace: { registeredDaysAgo: 180, activeDaysAgo: 1 },
  kevin: { registeredDaysAgo: 145, activeDaysAgo: 12 },
  mariam: { registeredDaysAgo: 160, activeDaysAgo: 19 },
  samuel: { registeredDaysAgo: 240, activeDaysAgo: 6 },
  jeanne: { registeredDaysAgo: 14, activeDaysAgo: 3 },
  olivier: { registeredDaysAgo: 8, activeDaysAgo: 2 },
  esther: { registeredDaysAgo: 11, activeDaysAgo: 4 },
  amina: { registeredDaysAgo: 23, activeDaysAgo: 9 },
  peter: { registeredDaysAgo: 120, activeDaysAgo: 98 },
  claire: { registeredDaysAgo: 5, activeDaysAgo: 1 },
  buyer: { registeredDaysAgo: 205, activeDaysAgo: 3 },
  'buyer-evaluator': { registeredDaysAgo: 170, activeDaysAgo: 15 },
  'buyer-approver': { registeredDaysAgo: 165, activeDaysAgo: 22 },
  bidder: { registeredDaysAgo: 115, activeDaysAgo: 7 },
  'agency-admin': { registeredDaysAgo: 230, activeDaysAgo: 2 },
  'bank-admin': { registeredDaysAgo: 260, activeDaysAgo: 5 },
  'bank-verifier': { registeredDaysAgo: 190, activeDaysAgo: 14 },
  'bank-evaluator': { registeredDaysAgo: 85, activeDaysAgo: 41 },
  'academic-admin': { registeredDaysAgo: 250, activeDaysAgo: 6 },
  'academic-registrar': { registeredDaysAgo: 150, activeDaysAgo: 18 },
  'academic-staff': { registeredDaysAgo: 62, activeDaysAgo: 38 },
  'academic-dean': { registeredDaysAgo: 74, activeDaysAgo: 52 },
  hr: { registeredDaysAgo: 135, activeDaysAgo: 68 },
};

function parseDateMs(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`);
}

function shiftIsoDate(isoDate: string, daysDelta: number): string {
  const dt = new Date(parseDateMs(isoDate));
  dt.setUTCDate(dt.getUTCDate() + daysDelta);
  return dt.toISOString().slice(0, 10);
}

function daysBetween(startIso: string, endIso: string): number {
  const diff = Math.floor((parseDateMs(endIso) - parseDateMs(startIso)) / 86_400_000);
  return diff > 0 ? diff : 0;
}

function deterministicHash(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getSyntheticAccountDates(
  accountRef: string,
  referenceDate: string
): { registeredAt: string; lastActiveAt: string; registeredDaysAgo: number; activeDaysAgo: number } {
  const mapped = Object.prototype.hasOwnProperty.call(SYNTHETIC_OFFSETS_BY_ID, accountRef)
    ? SYNTHETIC_OFFSETS_BY_ID[accountRef]
    : undefined;
  const h = deterministicHash(accountRef);
  const registeredDaysAgo = mapped ? mapped.registeredDaysAgo : 25 + (h % 180);
  const activeDaysAgo = mapped ? mapped.activeDaysAgo : Math.min(registeredDaysAgo, 1 + (h % 110));
  return {
    registeredAt: shiftIsoDate(referenceDate, -registeredDaysAgo),
    lastActiveAt: shiftIsoDate(referenceDate, -activeDaysAgo),
    registeredDaysAgo,
    activeDaysAgo,
  };
}

function clampLimit(raw?: number, defaultVal = DEFAULT_INDIVIDUAL_SEARCH_LIMIT, maxVal = MAX_INDIVIDUAL_SEARCH_LIMIT): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return defaultVal;
  }
  const intVal = Math.floor(raw);
  if (intVal < 1) return 1;
  if (intVal > maxVal) return maxVal;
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
 * Contract 1: Population Summary Retrieval with Aggregate Breakdowns (D05, CORR-03, CORR-04)
 *
 * Permitted for `accounts.view` OR `analytics.view`.
 * Returns ONLY aggregate counts from the synthetic fixture — zero names, IDs, or PII.
 * Commercial operators holding `analytics.view` (without `accounts.view`) may explore
 * all four interactive breakdowns without gaining access to individual records.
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

  const refDate = state.currentReferenceDate;
  const suspendedSet = new Set(getOperatorOperations(state).suspended);
  const people = Object.values(state.people).filter((p) => !isOperatorPersona(p.id));
  const individualIds = new Set(people.map((p) => p.id));

  const passportByOwner = new Map<string, PassportStatus>();
  for (const passport of state.passports) {
    if (individualIds.has(passport.ownerId) && !passportByOwner.has(passport.ownerId)) {
      passportByOwner.set(passport.ownerId, passport.status);
    }
  }

  const countryCounts = new Map<string, number>();
  let activeAccounts = 0;
  let suspendedAccounts = 0;
  let active7d = 0;
  let active8to30d = 0;
  let active31to90d = 0;
  let inactiveOver90d = 0;
  let reg7d = 0;
  let reg8to30d = 0;
  let reg31to90d = 0;
  let regEarlier = 0;
  let newRegWithPassport = 0;

  for (const person of people) {
    countryCounts.set(person.country, (countryCounts.get(person.country) ?? 0) + 1);
    if (suspendedSet.has(person.id)) suspendedAccounts += 1;
    else activeAccounts += 1;

    const dates = getSyntheticAccountDates(person.id, refDate);
    if (dates.activeDaysAgo <= 7) active7d += 1;
    else if (dates.activeDaysAgo <= 30) active8to30d += 1;
    else if (dates.activeDaysAgo <= 90) active31to90d += 1;
    else inactiveOver90d += 1;

    if (dates.registeredDaysAgo <= 7) {
      reg7d += 1;
      if (passportByOwner.has(person.id)) newRegWithPassport += 1;
    } else if (dates.registeredDaysAgo <= 30) {
      reg8to30d += 1;
      if (passportByOwner.has(person.id)) newRegWithPassport += 1;
    } else if (dates.registeredDaysAgo <= 90) {
      reg31to90d += 1;
    } else {
      regEarlier += 1;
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

  const active30d = active7d + active8to30d;
  const newRegistrations30d = reg7d + reg8to30d;
  const noPassportCount = Math.max(0, people.length - passportByOwner.size);

  const countryRows: AggregateBreakdownRowDTO[] = Array.from(countryCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([country, count]) => ({
      key: country.toLowerCase(),
      labelEn: country,
      labelFr: country,
      count,
    }));

  return {
    permitted: true,
    source: 'synthetic_fixture',
    referenceDate: refDate,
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
        value: people.length,
        detailEn: `${activeAccounts} active · ${suspendedAccounts} suspended`,
        detailFr: `${activeAccounts} actifs · ${suspendedAccounts} suspendus`,
        breakdowns: [
          {
            groupKey: 'country',
            titleEn: 'By country',
            titleFr: 'Par pays',
            rows: countryRows,
          },
          {
            groupKey: 'account_status',
            titleEn: 'By account status',
            titleFr: 'Par état du compte',
            rows: [
              { key: 'active', labelEn: 'Active accounts', labelFr: 'Comptes actifs', count: activeAccounts },
              { key: 'suspended', labelEn: 'Suspended accounts', labelFr: 'Comptes suspendus', count: suspendedAccounts },
            ],
          },
          {
            groupKey: 'passport_adoption',
            titleEn: 'Work Passport adoption',
            titleFr: 'Adoption du passeport',
            rows: [
              { key: 'with_passport', labelEn: 'With Work Passport', labelFr: 'Avec passeport', count: passportByOwner.size },
              { key: 'no_passport', labelEn: 'No Work Passport yet', labelFr: 'Sans passeport', count: noPassportCount },
            ],
          },
        ],
      },
      {
        key: 'active_individuals_30d',
        available: true,
        value: active30d,
        detailEn: `${active7d} active in last 7 days`,
        detailFr: `${active7d} actifs sur 7 jours`,
        breakdowns: [
          {
            groupKey: 'activity_window',
            titleEn: 'Activity by period',
            titleFr: 'Activité par période',
            rows: [
              { key: 'last_7d', labelEn: 'Last 7 days', labelFr: '7 derniers jours', count: active7d },
              { key: 'd8_to_30', labelEn: '8–30 days ago', labelFr: '8 à 30 jours', count: active8to30d },
              { key: 'd31_to_90', labelEn: '31–90 days ago', labelFr: '31 à 90 jours', count: active31to90d },
              { key: 'over_90d', labelEn: 'Over 90 days ago', labelFr: 'Plus de 90 jours', count: inactiveOver90d },
            ],
          },
        ],
      },
      {
        key: 'individuals_with_work_passport',
        available: true,
        value: passportByOwner.size,
        detailEn: `${activePassports} active · ${inactivePassports} inactive · ${draftPassports} draft`,
        detailFr: `${activePassports} actifs · ${inactivePassports} inactifs · ${draftPassports} brouillons`,
        breakdowns: [
          {
            groupKey: 'passport_status',
            titleEn: 'By Work Passport status',
            titleFr: 'Par statut du passeport',
            rows: [
              { key: 'active', labelEn: 'Active / published', labelFr: 'Actifs / publiés', count: activePassports },
              { key: 'unclaimed_draft', labelEn: 'Unclaimed draft', labelFr: 'Brouillons non réclamés', count: draftPassports },
              { key: 'inactive', labelEn: 'Inactive', labelFr: 'Inactifs', count: inactivePassports },
            ],
          },
        ],
      },
      {
        key: 'new_registrations_30d',
        available: true,
        value: newRegistrations30d,
        detailEn: `${reg7d} in last 7 days · ${newRegWithPassport} with Passport`,
        detailFr: `${reg7d} sur 7 jours · ${newRegWithPassport} avec passeport`,
        breakdowns: [
          {
            groupKey: 'registration_window',
            titleEn: 'Registrations by period',
            titleFr: 'Inscriptions par période',
            rows: [
              { key: 'last_7d', labelEn: 'Last 7 days', labelFr: '7 derniers jours', count: reg7d },
              { key: 'd8_to_30', labelEn: '8–30 days ago', labelFr: '8 à 30 jours', count: reg8to30d },
              { key: 'd31_to_90', labelEn: '31–90 days ago', labelFr: '31 à 90 jours', count: reg31to90d },
              { key: 'earlier', labelEn: 'Earlier (>90 days)', labelFr: 'Plus ancien (>90 j)', count: regEarlier },
            ],
          },
          {
            groupKey: 'new_onboarding',
            titleEn: '30-day cohort onboarding',
            titleFr: 'Intégration (cohorte 30 j)',
            rows: [
              { key: 'started_passport', labelEn: 'With Work Passport record', labelFr: 'Avec passeport créé', count: newRegWithPassport },
              {
                key: 'pending_passport',
                labelEn: 'No Work Passport yet',
                labelFr: 'Sans passeport',
                count: Math.max(0, newRegistrations30d - newRegWithPassport),
              },
            ],
          },
        ],
      },
    ],
    noteEn: 'Synthetic demonstration figures only (projected dates relative to 2026-12-19). Not live production telemetry.',
    noteFr: 'Données synthétiques de démonstration (dates projetées au 2026-12-19). Aucune télémétrie réelle.',
  };
}

/**
 * Contract 2: Bounded Individual Account Search (D01, D06, CORR-01)
 *
 * Strictly requires `accounts.view`. Rejects empty queries, wildcard-only queries,
 * and single-character queries to prevent full-population enumeration.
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
 * Contract 3: Case-Driven Needs Attention Projection (D04, CORR-05)
 *
 * Uses existing `ext.cases` linked to non-operator individual accounts.
 * Requires `support.view` (Commercial sees denied state, zero case data).
 * Default status filter is `unresolved` so resolved cases never stay in the worklist.
 */
const PRIORITY_RANK: Record<CasePriority, number> = {
  high: 0,
  normal: 1,
  low: 2,
};

const STATUS_RANK: Record<CaseStatus, number> = {
  escalated: 0,
  investigating: 1,
  open: 2,
  resolved: 3,
};

export function projectIndividualNeedsAttention(
  state: DemoState,
  actor: PersonaId,
  filters: IndividualNeedsAttentionFilters = {}
): IndividualNeedsAttentionResponseDTO {
  const limit = clampLimit(filters.limit, DEFAULT_NEEDS_ATTENTION_LIMIT, MAX_NEEDS_ATTENTION_LIMIT);

  if (!canOperate(state, actor, 'support.view')) {
    return {
      permitted: false,
      totalMatching: 0,
      totalUnresolvedAll: 0,
      limit,
      hasMore: false,
      items: [],
    };
  }

  const ext = getExtendedOperations(state);
  const suspendedSet = new Set(getOperatorOperations(state).suspended);
  const categoryFilter = filters.category ?? 'all';
  const statusFilter = filters.status ?? 'unresolved';

  const individualCases = ext.cases.filter(
    (c): c is typeof c & { personId: Exclude<PersonaId, 'visitor'> } =>
      Boolean(c.personId) &&
      !isOperatorPersona(c.personId as PersonaId) &&
      Object.prototype.hasOwnProperty.call(state.people, c.personId as string)
  );

  const totalUnresolvedAll = individualCases.filter((c) => c.status !== 'resolved').length;

  const filtered = individualCases
    .filter((c) => (categoryFilter === 'all' ? true : c.category === categoryFilter))
    .filter((c) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'unresolved') return c.status !== 'resolved';
      return c.status === statusFilter;
    })
    .sort((a, b) => {
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pDiff !== 0) return pDiff;
      const sDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
      if (sDiff !== 0) return sDiff;
      return a.createdAt.localeCompare(b.createdAt);
    });

  const pageSlice = filtered.slice(0, limit);

  return {
    permitted: true,
    totalMatching: filtered.length,
    totalUnresolvedAll,
    limit,
    hasMore: filtered.length > limit,
    items: pageSlice.map((c) => {
      const person = state.people[c.personId];
      return {
        caseId: c.id,
        personId: c.personId,
        fullName: person.fullName,
        country: person.country,
        accountStatus: suspendedSet.has(c.personId) ? 'suspended' : 'active',
        reasonEn: c.titleEn,
        reasonFr: c.titleFr,
        category: c.category,
        priority: c.priority,
        status: c.status,
        createdAt: c.createdAt,
        daysWaiting: daysBetween(c.createdAt, state.currentReferenceDate),
      };
    }),
  };
}

/**
 * Contract 4: On-Demand Compact Account Summary (D02, D06)
 *
 * Strictly requires `accounts.view`. Retrieves one individual account on demand.
 * Uses explicit own-property validation (CORR-07).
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
      datesSource: 'unavailable',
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
      datesSource: 'unavailable',
      openSupportCaseCount: null,
      supportCases: [],
      adminHistory: [],
      permissions: { canSuspend, canViewSupport, canViewAudit },
    };
  }

  if (!Object.prototype.hasOwnProperty.call(state.people, accountRef)) {
    return {
      permitted: true,
      found: false,
      deniedReason: 'not_found',
      accountRef,
      registeredAt: null,
      lastActiveAt: null,
      datesSource: 'unavailable',
      openSupportCaseCount: null,
      supportCases: [],
      adminHistory: [],
      permissions: { canSuspend, canViewSupport, canViewAudit },
    };
  }

  const person = state.people[accountRef as Exclude<PersonaId, 'visitor'>];
  const ops = getOperatorOperations(state);
  const suspended = ops.suspended.includes(person.id);
  const passport = state.passports.find((p) => p.ownerId === person.id);
  const dates = getSyntheticAccountDates(person.id, state.currentReferenceDate);

  let supportCases: IndividualSupportCaseRefDTO[] = [];
  let openSupportCaseCount: number | null = null;
  if (canViewSupport) {
    const ext = getExtendedOperations(state);
    const linked = ext.cases.filter((c) => c.personId === person.id);
    openSupportCaseCount = linked.filter((c) => c.status !== 'resolved').length;
    supportCases = linked.map((c) => ({
      id: c.id,
      titleEn: c.titleEn,
      titleFr: c.titleFr,
      category: c.category,
      priority: c.priority,
      status: c.status,
      createdAt: c.createdAt,
      daysWaiting: daysBetween(c.createdAt, state.currentReferenceDate),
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
    registeredAt: dates.registeredAt,
    accountStatus: suspended ? 'suspended' : 'active',
    passportCreated: Boolean(passport),
    passportStatus: passport ? passport.status : 'none',
    passportVisibility: passport ? passport.visibility : 'none',
    lastActiveAt: dates.lastActiveAt,
    datesSource: 'synthetic_fixture_projection',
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
