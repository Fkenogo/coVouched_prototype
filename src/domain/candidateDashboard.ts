/**
 * The buyer's view of one candidate: the matrix row, the snapshot it was assessed on, and the
 * experience arithmetic behind each months requirement. It reads only what the matrix may read.
 * Nothing here changes a result or a score.
 */
import type { DemoState, ContributionRole, ScopeField, PersonaId, WorkRecord } from './types';
import type { EvidenceSnapshotItem, RubricCriterion, RubricRole, RelatedExperienceAcceptance } from './evaluationTypes';
import { hasImpreciseDates, getActiveVersion } from './evidence';
import { calculateQualifyingMonths, contributionPermitted, countsTowardsRequirement, snapshotItemToWorkRecordLike } from './evaluation';
import { SCOPE_FIELDS } from './contribution';
import { getTeamMatrix, type TeamCell, type TeamMatrixRow } from './teamEvaluation';

export interface DashboardRecord {
  item: EvidenceSnapshotItem;
  confirmed: ScopeField[];
  /** Fields with a value that nobody had confirmed. */
  selfDeclared: ScopeField[];
  roles: { role: ContributionRole; confirmed: boolean }[];
}

export interface ExperiencePeriod {
  record: DashboardRecord;
  /** relevant: counted. related: not matched, awaiting a reviewer. accepted: related and accepted with a reason. */
  kind: 'relevant' | 'related' | 'accepted';
  confirmed: boolean;
  /** Calendar months this record adds on its own; 0 when the dates give only a year. */
  months: number;
  /** Months it shares with another counted record. They count once. */
  overlapMonths: number;
  start?: string;
  end?: string;
  ongoing: boolean;
  yearOnly: boolean;
  acceptance?: RelatedExperienceAcceptance;
}

export interface ExperienceSummary {
  criterion: RubricCriterion;
  required: number;
  /** Matched records plus accepted related records, shared months once. */
  documented: number;
  fromMatched: number;
  confirmed: number;
  selfDeclaredOnly: number;
  relatedAwaiting: number;
  overlapping: number;
  outstanding: number;
  incomplete: boolean;
  periods: ExperiencePeriod[];
  assumptionsEn: string[];
  assumptionsFr: string[];
}

export interface ScoreBar {
  criterion: RubricCriterion;
  score: number | null;
  /** Share of the role score this requirement gives, in percentage points. */
  points: number | null;
}

export interface CandidateDashboard {
  row: TeamMatrixRow;
  role: RubricRole;
  assignmentTitleEn: string;
  assignmentTitleFr: string;
  reference: string;
  rubricVersion: number;
  records: DashboardRecord[];
  mandatory: TeamCell[];
  needsVerification: TeamCell[];
  /** Contribution the requirements of this position ask for. Empty: contribution never affects the score. */
  askedRoles: ContributionRole[];
  experience: ExperienceSummary[];
  scores: ScoreBar[];
  weighted: boolean;
}

const has = (item: EvidenceSnapshotItem, field: ScopeField): boolean => {
  const f = item.fields;
  if (field === 'dates') return Boolean(f.startDate);
  if (field === 'contributionRoles') return Boolean(f.contributionRoles?.length);
  if (field === 'skills') return Boolean(f.skills?.length);
  return Boolean(f[field]);
};

function describe(item: EvidenceSnapshotItem): DashboardRecord {
  const confirmed = item.fields.confirmedFields ?? [];
  return {
    item,
    confirmed,
    selfDeclared: SCOPE_FIELDS.filter((f) => f !== 'contributionRoles' && has(item, f) && !confirmed.includes(f)),
    roles: (item.fields.contributionRoles ?? []).map((role) => ({ role, confirmed: Boolean(item.fields.confirmedRoles?.includes(role)) })),
  };
}

const datesConfirmed = (item: EvidenceSnapshotItem) =>
  item.fields.confirmedFields ? item.fields.confirmedFields.includes('dates') : item.verificationSource === 'independently_confirmed';

function monthsOf(record: WorkRecord, refDate: string): Set<string> {
  const v = getActiveVersion(record);
  const exact = /^\d{4}-\d{2}$/;
  const set = new Set<string>();
  if (!exact.test(v.startDate)) return set;
  const ref = refDate.slice(0, 7);
  let end = v.isOngoing ? ref : v.endDate && exact.test(v.endDate) ? v.endDate : v.startDate;
  if (end > ref) end = ref;
  let [y, m] = v.startDate.split('-').map(Number);
  for (let guard = 0; guard < 600 && `${y}-${String(m).padStart(2, '0')}` <= end; guard += 1) {
    set.add(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return set;
}

function summarise(
  criterion: RubricCriterion,
  records: DashboardRecord[],
  accepted: RelatedExperienceAcceptance[],
  refDate: string
): ExperienceSummary {
  const likes = records
    .map((record) => ({ record, like: snapshotItemToWorkRecordLike(record.item) }))
    .filter((x): x is { record: DashboardRecord; like: WorkRecord } => x.like !== null)
    .map((x) => {
      const acceptance = accepted.find((a) => a.recordId === x.record.item.refId && a.versionId === x.record.item.versionId);
      const kind: ExperiencePeriod['kind'] = countsTowardsRequirement(criterion, x.like) ? 'relevant' : acceptance && criterion.allowRelatedExperience ? 'accepted' : 'related';
      // A contribution requirement is confirmed by the role itself, not by the record around it.
      const confirmed = criterion.contributionRoles?.length
        ? datesConfirmed(x.record.item) && x.record.roles.some((r) => r.confirmed && criterion.contributionRoles!.includes(r.role))
        : datesConfirmed(x.record.item);
      return { ...x, kind, confirmed, acceptance: kind === 'accepted' ? acceptance : undefined, months: monthsOf(x.like, refDate) };
    });
  const counted = likes.filter((x) => x.kind !== 'related');
  const total = (list: typeof likes) => calculateQualifyingMonths(list.map((x) => x.like), refDate).months;
  const union = new Set(counted.flatMap((x) => [...x.months]));
  const documented = total(counted);
  const confirmed = total(counted.filter((x) => x.confirmed));
  const calc = calculateQualifyingMonths(counted.map((x) => x.like), refDate);
  const required = criterion.minimumThresholdMonths ?? 0;
  return {
    criterion,
    required,
    documented,
    fromMatched: total(counted.filter((x) => x.kind === 'relevant')),
    confirmed,
    selfDeclaredOnly: documented - confirmed,
    relatedAwaiting: !criterion.allowRelatedExperience ? 0 : [...new Set(likes.filter((x) => x.kind === 'related').flatMap((x) => [...x.months]))].filter((m) => !union.has(m)).length,
    overlapping: counted.reduce((n, x) => n + x.months.size, 0) - union.size,
    outstanding: Math.max(0, required - documented),
    incomplete: calc.incomplete,
    assumptionsEn: calc.assumptionsEn,
    assumptionsFr: calc.assumptionsFr,
    periods: likes
      .map((x): ExperiencePeriod => {
        const v = getActiveVersion(x.like);
        const others = new Set(counted.filter((o) => o !== x).flatMap((o) => [...o.months]));
        return {
          record: x.record,
          kind: x.kind,
          confirmed: x.confirmed,
          months: x.months.size,
          overlapMonths: x.kind === 'related' ? 0 : [...x.months].filter((m) => others.has(m)).length,
          start: v.startDate,
          end: v.endDate,
          ongoing: v.isOngoing,
          yearOnly: hasImpreciseDates(v, refDate),
          acceptance: x.acceptance,
        };
      })
      .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? '')),
  };
}

export function getCandidateDashboard(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  memberKey: string,
  submissionId?: string
): CandidateDashboard | null {
  const matrix = getTeamMatrix(state, viewerId, assignmentId, submissionId);
  if (!matrix.authorized || !matrix.rubric) return null;
  const found = matrix.roles.find((r) => r.rows.some((row) => row.member.key === memberKey));
  if (!found) return null;
  const row = found.rows.find((r) => r.member.key === memberKey)!;
  const records = (row.evaluation?.snapshot.items ?? [])
    .filter((i) => i.evidenceType === 'work_passport_record' && !row.withheldRefs.includes(i.refId))
    .map((i) => {
      const { personId, roleId, submitted } = row.member;
      if (submitted || !personId || contributionPermitted(state, assignmentId, personId, roleId, i.refId)) return describe(i);
      const { contributionRoles: _r, confirmedRoles: _c, contributionDescription: _d, ...fields } = i.fields;
      const confirmedFields = fields.confirmedFields?.filter((f) => f !== 'contributionRoles' && f !== 'contributionDescription');
      return describe({ ...i, fields: { ...fields, confirmedFields } });
    });
  const criteria = row.cells.map((c) => c.criterion);
  const weighted = matrix.rubric.scoringMode !== 'compliance_only';
  const accepted = (matrix.assignment.relatedExperience ?? []).filter((a) => a.memberKey === memberKey);
  return {
    row,
    role: found.role,
    assignmentTitleEn: matrix.assignment.titleEn,
    assignmentTitleFr: matrix.assignment.titleFr,
    reference: matrix.assignment.reference,
    rubricVersion: matrix.rubric.version,
    records,
    mandatory: row.cells.filter((c) => c.criterion.mandatory),
    needsVerification: row.cells.filter((c) => c.status === 'pending_verification'),
    askedRoles: [...new Set(criteria.flatMap((c) => c.contributionRoles ?? []))],
    experience: row.evaluation
      ? criteria
          .filter((c) => c.minimumThresholdMonths)
          .map((c) => summarise(c, records, accepted.filter((a) => a.criterionId === c.id), row.evaluation!.snapshot.capturedAt || state.currentReferenceDate))
      : [],
    scores: weighted
      ? row.cells
          .filter((c) => c.criterion.weightPercent > 0)
          .map((c) => {
            const score = c.decision?.score ?? null;
            return { criterion: c.criterion, score, points: score === null ? null : (score / c.criterion.maxPoints) * c.criterion.weightPercent };
          })
      : [],
    weighted,
  };
}
