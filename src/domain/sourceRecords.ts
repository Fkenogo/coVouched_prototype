/**
 * The Work Passport record behind a snapshot item. The snapshot is what was evaluated; the source is the
 * holder's record as it stands now, and is shown only as far as a fresh capture would show it today.
 */
import type { DemoState, PersonaId } from './types';
import type { EvidenceSnapshotField, EvidenceSnapshotItem } from './evaluationTypes';
import {
  captureInstitutionalSnapshot,
  contributionPermitted,
  findAssignment,
  getEvaluationState,
  getNomineeEvidence,
  snapshotRecordFields,
} from './evaluation';
import { canRead, evaluationsFor, getTeamMatrix, passportAccess, teamMembers } from './teamEvaluation';

/** Identifies the source of one snapshot item. A withheld one keeps no record identity or content. */
export interface SourceLink {
  /** Position of the item among the records of that snapshot. */
  item: number;
  snapshotVersion: number;
  snapshotDate: string;
  recordVersion?: number;
  status: 'current' | 'superseded' | 'withheld';
  itemKey?: string;
  recordId?: string;
  currentVersion?: number;
}

export interface SourceRecord extends SourceLink {
  status: 'current' | 'superseded';
  recordId: string;
  currentVersion: number;
  asOf: string;
  fields: EvidenceSnapshotField;
}

/** The fields of the live record this evaluation may read now, or nothing. */
function permittedNow(state: DemoState, assignmentId: string, memberKey: string, submissionId: string | undefined, item: EvidenceSnapshotItem): EvidenceSnapshotField | undefined {
  const assignment = findAssignment(state, assignmentId)!;
  const member = teamMembers(state, assignment, submissionId).find((m) => m.key === memberKey);
  const record = state.workRecords.find((r) => r.id === item.refId && r.ownerId === member?.personId);
  if (!member?.personId || !record) return undefined;
  if (member.submitted) {
    const nominee = getEvaluationState(state).submissions.find((s) => s.id === member.submissionId)?.nominees.find((n) => n.id === member.subjectId);
    if (!nominee || !getNomineeEvidence(state, assignmentId, nominee).records.some((r) => r.id === record.id)) return undefined;
    return snapshotRecordFields(state, record, contributionPermitted(state, assignmentId, member.personId, member.roleId, record.id));
  }
  const rubric = assignment.rubricVersions.at(-1);
  if (!rubric || !canRead(passportAccess(state, assignment, member.personId, member.roleId))) return undefined;
  return captureInstitutionalSnapshot(state, assignmentId, member.personId, rubric.id, member.roleId).items.find((i) => i.refId === record.id)?.fields;
}

function links(state: DemoState, viewerId: PersonaId, assignmentId: string, memberKey: string, submissionId?: string) {
  const matrix = getTeamMatrix(state, viewerId, assignmentId, submissionId);
  if (!matrix.authorized) return [];
  const row = matrix.roles.flatMap((r) => r.rows).find((r) => r.member.key === memberKey);
  const assignment = findAssignment(state, assignmentId);
  const run = assignment && row?.evaluation && evaluationsFor(assignment, memberKey).find((e) => e.version === row.evaluation!.version);
  if (!row || !run) return [];
  return run.snapshot.items
    .filter((i) => i.evidenceType === 'work_passport_record')
    .map((item, index) => {
      const record = state.workRecords.find((r) => r.id === item.refId);
      const base = { item: index + 1, snapshotVersion: run.version, snapshotDate: item.capturedAt, recordVersion: record?.versions.find((v) => v.versionId === item.versionId)?.versionNumber };
      const fields = row.withheldRefs.includes(item.refId) ? undefined : permittedNow(state, assignmentId, memberKey, submissionId, item);
      if (!record || !fields) return { link: { ...base, status: 'withheld' } as SourceLink, fields: undefined };
      const link: SourceLink = {
        ...base,
        status: item.versionId && record.activeVersionId !== item.versionId ? 'superseded' : 'current',
        itemKey: item.key,
        recordId: record.id,
        currentVersion: record.versions.find((v) => v.versionId === record.activeVersionId)?.versionNumber,
      };
      return { link, fields };
    });
}

export const sourceLinks = (state: DemoState, viewerId: PersonaId, assignmentId: string, memberKey: string, submissionId?: string): SourceLink[] =>
  links(state, viewerId, assignmentId, memberKey, submissionId).map((x) => x.link);

/** Opens one source record. Permission is checked at the time of opening, not when the link was drawn. */
export function openSourceRecord(state: DemoState, viewerId: PersonaId, assignmentId: string, memberKey: string, itemKey: string, submissionId?: string): SourceRecord | null {
  const found = links(state, viewerId, assignmentId, memberKey, submissionId).find((x) => x.link.itemKey === itemKey);
  return found?.fields ? ({ ...found.link, asOf: state.currentReferenceDate, fields: found.fields } as SourceRecord) : null;
}
