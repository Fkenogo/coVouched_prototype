/**
 * Report and audit for a team evaluation: what is still outstanding, the report with its evidence
 * appendix, and approval by an authorised approver. An approved report is frozen and kept.
 */
import type { DemoState, PersonaId } from './types';
import type { AssignmentRecord, TeamReportRecord } from './evaluationTypes';
import { conflictBlock, findAssignment, getPanelMember, type EvaluationResult } from './evaluation';
import { hasInstitutionalPermission } from './institutional';
import { fieldLabel, roleLabel, sourceLabel } from './contribution';
import { getCandidateDashboard } from './candidateDashboard';
import { csv, exportTeamMatrix, getTeamMatrix, mdTable, memberAccess, putTeamAssignment, teamMembers, type TeamMatrix } from './teamEvaluation';
import { formatYears } from './teamTor';

export interface OutstandingItem {
  memberKey?: string;
  nameOrRole: string;
  /** vacant and pending_verification are shown; the others also block approval. */
  kind: 'vacant' | 'no_passport' | 'not_evaluated' | 'reassess' | 'undecided_mandatory' | 'pending_verification';
  detail: string;
}

export const OUTSTANDING_BLOCKS: OutstandingItem['kind'][] = ['not_evaluated', 'reassess', 'undecided_mandatory'];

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
      if (row.stale || row.changes.length) add('reassess');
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
  for (const { role, rows } of matrix.roles) {
    for (const row of rows) {
      const data = getCandidateDashboard(state, viewer, matrix.assignment.id, row.member.key, submissionId);
      if (!data) continue;
      for (const r of data.records) {
        evidence.push([
          row.member.name,
          role.titleEn,
          r.item.label,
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
  return { evidence, experience };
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

export function exportTeamReport(state: DemoState, viewer: PersonaId, assignmentId: string, format: 'csv' | 'markdown', submissionId?: string) {
  const base = exportTeamMatrix(state, viewer, assignmentId, format, submissionId);
  if (!base.ok) return base;
  const matrix = getTeamMatrix(state, viewer, assignmentId, submissionId);
  if (!matrix.authorized) return { ok: false, error: matrix.reason };
  const p = reviewProcess(state, matrix.assignment, matrix);
  const { evidence, experience } = appendix(state, viewer, matrix, submissionId);
  const sections: [string, string[], string[][]][] = [
    ['Outstanding requirements and verifications', ['Candidate or role', 'Status', 'Requirement'], p.outstanding],
    ['Reviewer assignments and conflict declarations', ['Reviewer', 'Role', 'Seat', 'Declaration', 'Recusal reason'], p.reviewers],
    ['Approvals', ['Report version', 'Date', 'Approver', 'Reason'], p.approvals],
    ['Candidate evidence and confirmation scope', EVIDENCE_HEADER, evidence],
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

export function approveTeamEvaluation(state: DemoState, actor: PersonaId, assignmentId: string, note: string, submissionId?: string): EvaluationResult {
  const blocked = approvalBlock(state, actor, assignmentId, submissionId);
  if (blocked) return { nextState: state, error: blocked };
  if (!note.trim()) return { nextState: state, error: 'approval_reason_required' };
  const report = exportTeamReport(state, actor, assignmentId, 'markdown', submissionId);
  if (!report.ok) return { nextState: state, error: report.error };
  const assignment = findAssignment(state, assignmentId)!;
  const record: TeamReportRecord = {
    version: (assignment.teamReports?.length ?? 0) + 1,
    approvedAt: state.currentReferenceDate,
    approvedBy: actor,
    note: note.trim(),
    submissionId,
    memberKeys: teamMembers(state, assignment, submissionId).map((m) => m.key),
    summary: report.content!.split('\n## Requirement detail')[0],
    detail: report.content!,
  };
  return {
    nextState: putTeamAssignment(state, { ...assignment, teamReports: [...(assignment.teamReports ?? []), record] }, actor, 'evaluation_approved', `Report v${record.version}: ${record.note}`),
  };
}

/**
 * An earlier approved report. Its results are kept as approved; its evidence detail is withheld
 * once any person in it has taken back permission.
 */
export function readApprovedReport(state: DemoState, viewer: PersonaId, assignmentId: string, version: number) {
  const matrix = getTeamMatrix(state, viewer, assignmentId);
  if (!matrix.authorized) return null;
  const record = matrix.assignment.teamReports?.find((r) => r.version === version);
  if (!record) return null;
  const members = teamMembers(state, matrix.assignment, record.submissionId);
  const restricted = record.memberKeys.some((key) => {
    const member = members.find((m) => m.key === key);
    if (!member) return true;
    const access = memberAccess(state, matrix.assignment, member);
    return access !== 'submitted' && access !== 'no_passport' && !['public', 'allowed', 'granted'].includes(access);
  });
  return { record, restricted, content: restricted ? record.summary : record.detail };
}
