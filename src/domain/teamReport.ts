import { hasInstitutionalPermissionRaw } from './evaluation';
import { isRecruitmentAgency } from './permissions';
/**
 * Report and audit for a team evaluation: what is still outstanding, the report with its evidence
 * appendix, and approval by an authorised approver. An approved report is frozen and kept.
 */
import type { DemoState, PersonaId } from './types';
import type { AssignmentRecord, ReportPerson, TeamReportRecord } from './evaluationTypes';
import { assignmentMutationBlock, WITHHELD, textWithheld, dependencyReadable, captureInstitutionalSnapshot, conflictBlock, contributionPermitted, dependency, retiredDependencies, detectEvidenceChanges, findAssignment, getPanelMember, type EvaluationResult, isWithdrawn } from './evaluation';
import { hasInstitutionalPermission } from './institutional';
import { fieldLabel, roleLabel, sourceLabel } from './contribution';
import { getCandidateDashboard } from './candidateDashboard';
import { csv, onlyRuleHold, exportTeamMatrix, canRead, getTeamMatrix, evidenceNotice, mdTable, passportAccess, putTeamAssignment, teamMembers, type TeamMatrix } from './teamEvaluation';
import { formatYears } from './teamTor';

export interface OutstandingItem {
  memberKey?: string;
  nameOrRole: string;
  /** vacant and pending_verification are shown; the others also block approval. */
  kind: 'vacant' | 'no_passport' | 'not_evaluated' | 'reassess' | 'earlier_rules' | 'unknown_history' | 'undecided_mandatory' | 'pending_verification';
  detail: string;
}

export const OUTSTANDING_BLOCKS: OutstandingItem['kind'][] = ['not_evaluated', 'reassess', 'earlier_rules', 'unknown_history', 'undecided_mandatory'];

export function outstandingItems(matrix: TeamMatrix): OutstandingItem[] {
  const items: OutstandingItem[] = [];
  for (const { role, rows } of matrix.roles) {
    if (!rows.length) items.push({ nameOrRole: role.titleEn, kind: 'vacant', detail: '' });
    for (const row of rows) {
      const add = (kind: OutstandingItem['kind'], detail = '') => items.push({ memberKey: row.member.key, nameOrRole: `${row.member.name} — ${role.titleEn}`, kind, detail });
      if (row.access === 'no_passport') {
        add('no_passport');
        continue;
      }
      if (onlyRuleHold(row.changes)) add(row.changes.includes('history_unknown') ? 'unknown_history' : 'earlier_rules');
      else if (row.stale || row.changes.length) add('reassess');
      else if (!row.evaluation) add('not_evaluated');
      else {
        for (const c of row.cells) {
          if (c.criterion.mandatory && !c.decided) add('undecided_mandatory', c.criterion.titleEn);
          if (c.status === 'pending_verification') add('pending_verification', c.criterion.titleEn);
        }
      }
    }
  }
  return items;
}

const EVIDENCE_HEADER = ['Candidate', 'Role', 'Passport record', 'Sources', 'Confirmed fields', 'Self-declared fields', 'Contribution'];
const EXPERIENCE_HEADER = ['Candidate', 'Requirement', 'Required', 'Documented qualifying', 'Outstanding', 'Confirmed', 'Self-declared only', 'Related awaiting review', 'Overlap counted once', 'Accepted related experience'];

/** The appendix lists only evidence the viewer may read now. */
function appendix(state: DemoState, viewer: PersonaId, matrix: TeamMatrix, submissionId?: string) {
  const evidence: string[][] = [];
  const experience: string[][] = [];
  let fromCv = false;
  for (const { role, rows } of matrix.roles) {
    for (const row of rows) {
      const data = getCandidateDashboard(state, viewer, matrix.assignment.id, row.member.key, submissionId);
      if (!data) continue;
      fromCv ||= data.fromCv;
      for (const r of data.records) {
        evidence.push([
          row.member.name,
          role.titleEn,
          data.fromCv ? `${r.item.label} [extracted from a CV; not a Work Passport]` : r.item.label,
          (r.item.fields.sources ?? []).map((s) => sourceLabel(s, 'en')).join(', ') || 'Self-declared',
          r.confirmed.filter((f) => f !== 'contributionRoles').map((f) => fieldLabel(f, 'en')).join(', '),
          r.selfDeclared.map((f) => fieldLabel(f, 'en')).join(', '),
          r.roles.map((x) => `${roleLabel(x.role, 'en')}: ${x.confirmed ? 'confirmed' : 'self-declared'}`).join('; '),
        ]);
      }
      for (const e of data.experience) {
        const y = (n: number) => formatYears(n, 'en');
        experience.push([
          row.member.name,
          e.criterion.titleEn,
          y(e.required),
          y(e.documented),
          y(e.outstanding),
          y(e.confirmed),
          y(e.selfDeclaredOnly),
          y(e.relatedAwaiting),
          y(e.overlapping),
          e.periods.filter((p) => p.acceptance).map((p) => `${p.record.item.label}: ${p.acceptance!.reason}`).join(' | '),
        ]);
      }
    }
  }
  return { evidence, experience, fromCv };
}

function reviewProcess(state: DemoState, assignment: AssignmentRecord, matrix: TeamMatrix) {
  const name = (id: string) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;
  return {
    outstanding: outstandingItems(matrix).map((i) => [i.nameOrRole, i.kind.replace(/_/g, ' '), i.detail]),
    reviewers: assignment.panel.map((p) => [
      name(p.personId),
      p.panelRole,
      p.status,
      p.conflictDeclaration ? (p.conflictDeclaration.hasConflict ? `conflict declared: ${p.conflictDeclaration.note}` : 'no conflict declared') : 'declaration pending',
      p.recusalReason ?? '',
    ]),
    approvals: (assignment.teamReports ?? []).map((r) => [`v${r.version}`, r.approvedAt, name(r.approvedBy), r.note]),
  };
}

/** The draft report on screen. Creating it is its own permission; downloading still needs export. */
export const previewTeamReport = (state: DemoState, viewer: PersonaId, assignmentId: string, submissionId?: string) =>
  exportTeamReport(state, viewer, assignmentId, 'markdown', submissionId, ['report.create', 'report.export']);

export function exportTeamReport(state: DemoState, viewer: PersonaId, assignmentId: string, format: 'csv' | 'markdown', submissionId?: string, allowed?: string[]) {
  const base = exportTeamMatrix(state, viewer, assignmentId, format, submissionId, allowed);
  if (!base.ok) return base;
  const matrix = getTeamMatrix(state, viewer, assignmentId, submissionId);
  // In an agency, taking a report away also needs permission to read reports.
  if (matrix.authorized && isRecruitmentAgency(state, matrix.assignment.buyerOrgId) && !hasInstitutionalPermissionRaw(state, viewer, matrix.assignment.buyerOrgId, 'reports.view')) {
    return { ok: false, error: 'report_permission_required' };
  }
  if (!matrix.authorized) return { ok: false, error: matrix.reason };
  const p = reviewProcess(state, matrix.assignment, matrix);
  const { evidence, experience, fromCv } = appendix(state, viewer, matrix, submissionId);
  const sections: [string, string[], string[][]][] = [
    ['Outstanding requirements and verifications', ['Candidate or role', 'Status', 'Requirement'], p.outstanding],
    ['Reviewer assignments and conflict declarations', ['Reviewer', 'Role', 'Seat', 'Declaration', 'Recusal reason'], p.reviewers],
    ['Approvals', ['Report version', 'Date', 'Approver', 'Reason'], p.approvals],
    fromCv
      ? ['Candidate evidence and confirmation scope (extracted from CVs received outside coVouched; not Work Passports)', EVIDENCE_HEADER.map((h) => (h === 'Passport record' ? 'CV extract' : h)), evidence]
      : ['Candidate evidence and confirmation scope', EVIDENCE_HEADER, evidence],
    ['Experience', EXPERIENCE_HEADER, experience],
  ];
  const extra =
    format === 'csv'
      ? sections.map(([title, header, rows]) => [[title], header, ...rows].map((l) => l.map(csv).join(',')).join('\n')).join('\n\n')
      : sections.map(([title, header, rows]) => `## ${title}\n${rows.length ? mdTable(header, rows) : 'None.'}`).join('\n\n');
  return { ...base, content: `${base.content}\n\n${extra}` };
}

/** Why this person cannot approve now; null when they can. */
export function approvalBlock(state: DemoState, actor: PersonaId, assignmentId: string, submissionId?: string): string | null {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return conflicted;
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return 'assignment_not_found';
  const mutationBlock = assignmentMutationBlock(state, assignment);
  if (mutationBlock) return mutationBlock;
  const seat = getPanelMember(assignment, actor);
  if (!seat || seat.status !== 'assigned' || seat.panelRole !== 'approver' || !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'report.approve')) {
    return 'approver_required';
  }
  if (!seat.conflictDeclaration) return 'conflict_declaration_required';
  const matrix = getTeamMatrix(state, actor, assignmentId, submissionId);
  if (!matrix.authorized) return matrix.reason;
  if (!matrix.rubric) return 'approved_rubric_required';
  if (!matrix.roles.some((r) => r.rows.some((row) => row.evaluation))) return 'evaluate_first';
  return outstandingItems(matrix).some((i) => OUTSTANDING_BLOCKS.includes(i.kind)) ? 'evaluation_incomplete' : null;
}

export function approveTeamEvaluation(state: DemoState, actor: PersonaId, assignmentId: string, note: string, submissionId?: string, acknowledged?: string): EvaluationResult {
  const blocked = approvalBlock(state, actor, assignmentId, submissionId);
  if (blocked) return { nextState: state, error: blocked };
  if (!note.trim()) return { nextState: state, error: 'approval_reason_required' };
  // The approval note speaks for the whole evaluation, so anything affected anywhere in it counts.
  const notice = evidenceNotice(state, assignmentId);
  if (notice && notice.token !== acknowledged) return { nextState: state, error: 'evidence_acknowledgement_required' };
  const report = exportTeamReport(state, actor, assignmentId, 'markdown', submissionId);
  if (!report.ok) return { nextState: state, error: report.error };
  const assignment = findAssignment(state, assignmentId)!;
  const matrix = getTeamMatrix(state, actor, assignmentId, submissionId);
  if (!matrix.authorized) return { nextState: state, error: matrix.reason };
  const people: ReportPerson[] = matrix.roles.flatMap((r) => r.rows).flatMap(({ member, evaluation }) => {
    if (!member.personId || !evaluation) return [];
    const data = getCandidateDashboard(state, actor, assignmentId, member.key, submissionId);
    const withContribution = new Set(data?.records.filter((x) => x.roles.length || x.item.fields.contributionDescription).map((x) => x.item.refId));
    return [{
      personId: member.personId,
      roleId: member.roleId,
      nomineeId: member.submitted ? member.subjectId : undefined,
      rubricVersionId: evaluation.rubricVersionId,
      refs: evaluation.snapshot.items.map((i) => ({ refId: i.refId, contribution: withContribution.has(i.refId) })),
    }];
  });
  const dependsOn = [
    ...matrix.roles.flatMap((r) => r.rows).flatMap(({ member, evaluation }) =>
      member.personId && evaluation ? evaluation.snapshot.items.map((i) => dependency(i, member.personId!, member.roleId, !member.submitted)) : []
    ),
    ...retiredDependencies(state, assignmentId),
  ];
  const record: TeamReportRecord = {
    version: (assignment.teamReports?.length ?? 0) + 1,
    approvedAt: state.currentReferenceDate,
    approvedBy: actor,
    note: note.trim(),
    dependsOn,
    // What the report text could rest on. Text about evidence already unreadable was left out above.
    detailDependsOn: dependsOn.filter((d) => dependencyReadable(state, assignmentId, d)),
    submissionId: submissionId ?? teamMembers(state, assignment, submissionId).find((m) => m.submitted)?.submissionId,
    memberKeys: teamMembers(state, assignment, submissionId).map((m) => m.key),
    people,
    summary: report.content!.split('\n## Requirement detail')[0],
    detail: report.content!,
  };
  return {
    nextState: putTeamAssignment(state, { ...assignment, teamReports: [...(assignment.teamReports ?? []), record] }, actor, 'evaluation_approved', `Report v${record.version}: ${record.note}`, record.dependsOn, notice),
  };
}

/** Whether every piece of this person's evidence in a report may still be read for that position. */
function stillPermitted(state: DemoState, assignment: AssignmentRecord, submissionId: string | undefined, p: ReportPerson): boolean {
  if (p.nomineeId) {
    const gone = detectEvidenceChanges(state, submissionId!).filter(
      (c) => c.key.startsWith(`${p.nomineeId}:`) && isWithdrawn(c)
    );
    return (
      !gone.some((c) => p.refs.some((r) => r.refId === c.recordId)) &&
      p.refs.every((r) => !r.contribution || contributionPermitted(state, assignment.id, p.personId, p.roleId, r.refId))
    );
  }
  if (!canRead(passportAccess(state, assignment, p.personId, p.roleId))) return false;
  const now = new Set(captureInstitutionalSnapshot(state, assignment.id, p.personId, p.rubricVersionId!, p.roleId).items.map((i) => i.refId));
  return p.refs.every((r) => now.has(r.refId) && (!r.contribution || contributionPermitted(state, assignment.id, p.personId, p.roleId, r.refId)));
}

/**
 * An earlier approved report. Its results are kept as approved; its evidence detail is withheld
 * once any of its evidence may no longer be read.
 */
export function readApprovedReport(state: DemoState, viewer: PersonaId, assignmentId: string, version: number) {
  const matrix = getTeamMatrix(state, viewer, assignmentId);
  if (!matrix.authorized) return null;
  // The matrix carries no report content; it is read from the record only after the checks below.
  const record = findAssignment(state, assignmentId)?.teamReports?.find((r) => r.version === version);
  if (!record) return null;
  if (!hasInstitutionalPermission(state, viewer, matrix.assignment.buyerOrgId, 'reports.view') || conflictBlock(state, viewer, assignmentId)) return null;
  // A report that did not record whose evidence it used cannot be re-checked.
  const restricted =
    !record.people ||
    record.people.some((p) => !stillPermitted(state, matrix.assignment, record.submissionId, p)) ||
    // The text also carries history about people no longer in the team.
    textWithheld(state, assignmentId, record.detailDependsOn ?? record.dependsOn, () => true);
  if (!restricted) return { record, restricted, content: record.detail };
  return { record: { ...record, detail: '', note: WITHHELD, dependsOn: undefined, detailDependsOn: undefined }, restricted, content: record.summary };
}
